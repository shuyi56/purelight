# Purelight architecture for software engineers

23 December 2026 · [Living version with comments](https://claude.ai/artifact/Up6GLmLjnEGzKphrQrfqB9)

Purelight is a way to compute how physical things behave when they are joined together. Each thing is described by its measurements and material properties, and a program works out the rest. Nobody shapes the result by hand.

The architecture in one sentence: **describe each part in its own words, agree on what passes between the parts, and don’t type in anything the program can work out.**

The building blocks exist and run. The general step that solves any set of connected parts together is not written, and most parts still carry their own private solver.

## The five rules

| Rule | What it means in code |
| --- | --- |
| 1. A thing has a shape it wants and a place it’s held. | Each part is a module with a rest state (its shape when nothing pushes on it) and declared points where it touches other parts. |
| 2. Parts meet at doorways, trading a push for a motion. | Parts connect only through a typed interface called a port. A port carries one matched pair: a motion and a force. |
| 3. Where two views overlap, they must agree. | If two parts compute the same quantity, a check compares them, with a warning limit and a failure limit. |
| 4. Solve only what’s left free. | Everything that can be derived is derived. The solver’s unknowns are what remains, and each constraint is written once. |
| 5. Check against reality afterwards, and never fit to it. | Photos and published measurements are test data. No solver may read them as input. |

When a check fails, we don’t add a correction to hide the gap. We look for the missing input, missing constraint or duplicated value that caused it, and the failed check says which part or port to look at.

## How the pieces fit

![Two parts, a rubber seal and a door, each with a rest state, cached stages and checks on their own output. They meet only at the door edge port, which carries a position in mm and a push in N. Both sides are solved together, the result is stored, and it is compared with photos and published figures. No arrow leads from that comparison back into the solve.](images/how-the-pieces-fit.png)

Each part knows its own material and nothing about its neighbour’s internals. The port is the only thing they share.

### Ports have no caller

In most APIs, one side calls and the other answers. A port has no such order. Take a rubber seal pressed against a door. How hard the seal pushes depends on how far the door gives, and how far the door gives depends on how hard the seal pushes. Both values have to be found at once.

Running one side first is allowed as an optimisation when the other side barely moves. The library measures this as the stiffer side’s share of the total movement. Under 5 % the shortcut is acceptable, and over 10 % it is a failure. Both limits are our own guesses.

### The main types

All of these are in `homo_digitalis/solver/core.py`.

| Type | Role | Closest familiar idea |
| --- | --- | --- |
| `Solver` | One part. Subclasses declare stages, ports, inputs and checks; the base class runs and caches them. | A service with a declared contract |
| `Stage` | One step inside a part, with its parameters and the stages it depends on. | A target in a build system |
| `Field` | A named value with a unit, a coordinate description, and a tag saying whether it is a motion or a force. | A typed schema field |
| `Port` | The interface to one other part: the motion, the force, how much this side gives, and the checks at the join. | An interface contract |
| `Promise` and `Tolerance` | A check on the part’s own output, with a warning limit, a failure limit and the source of each number. | An assertion with two severity levels |
| `Input` | A value the part reads, with its owner. | A config entry with provenance |
| `Ideal` | A real-world measurement to compare with after the run. | A held-out test case |

### One owner per value

Every input names its owner: the shared model, the material table, an earlier stage, or another part through a port. A number typed in by hand is allowed only as a recorded failure, together with the name of whatever should be supplying it.

This rule finds real bugs. One solver stated the same constraint three times, so 35 equations held only 31 independent facts and the solver failed. Written once, it is 25 equations and 25 facts, and that solve finished in 2.3 seconds.

### Overlaps are compared

Two solvers in the library each work out the same mass by different routes. A check on their shared port compares the two, with a warning at 2 % and a failure at 10 %. When it was last recorded they agreed to 0.36 %. The longer-term fix is a single function that both parts call.

## A small example: a seal and a door

A soft rubber seal presses against a stiffer door, and the two overlap by 4.2 mm before either gives way. How hard do they push on each other? The numbers are made up to keep the arithmetic easy, but the code is real. It runs from the root of the emberwood repository, where the library lives.

```python
import sys, tempfile
import numpy as np
sys.path.insert(0, "homo_digitalis/solver")
from core import (Basis, Field, Port, Promise, Solver, Stage, Tolerance,
                  couple_dual, port_eps)

EDGE = Basis("door edge", "one point, across the gap")

class Seal(Solver):
    name = "seal"

    def __init__(self, cache, softness):            # mm of squash per newton
        super().__init__(cache)
        self.softness = softness

    def stages(self):                               # cached steps
        return [
            Stage("rest", (), "v1", lambda up: np.array([0.0])),
            Stage("give", (self.softness,), "v1",
                  lambda up: np.array([[self.softness]]), after=("rest",)),
        ]

    def write(self, values):                        # the public result
        return {"rest": values["rest"], "give": values["give"]}

    def promises(self):                             # checks on our own output
        limit = Tolerance("softness", 1e-3, 1e-4, "mm/N", ">=", "GUESSED", "example")
        return [Promise("softer than steel", limit, lambda r: r.fields["give"][0, 0])]

    def ports(self):                                # the interface to the door
        return [Port("edge", "door",
                     primal=Field("position", EDGE, "primal", "mm"),
                     dual=Field("push", EDGE, "dual", "N"),
                     compliance=lambda r: r.fields["give"])]

seal = Seal(tempfile.mkdtemp(), softness=0.010).run()
door_give, door_rest = np.array([[0.0005]]), np.array([4.2])

push, position = couple_dual(seal.fields["give"], door_give, seal.fields["rest"], door_rest)
share, stiff_side = port_eps(seal.fields["give"], door_give)
print(push, position, round(share, 3), stiff_side)  # [400.] [4.] 0.048 b
```

In the code, `primal` marks a motion, `dual` marks a force, and `compliance` is how much a side gives per newton.

The answer is 400 N. The seal squashes 4.0 mm and the door gives 0.2 mm, which together close the 4.2 mm.

The shortcut treats the door as rigid and gets 420 N, which is 5 % too high. The door supplies 4.8 % of the movement, just inside the 5 % limit. Make the door four times softer and the true push falls to 350 N, while the shortcut still says 420 N. The door’s share is then 16.7 %, so the library grades the shortcut a failure.

## Caching, budgets and tests

### Caching works like a build system

Each stage’s result is saved under a hash of its name, its parameters, its code and the hashes of the stages it depends on. Changing one stage rebuilds that stage and everything after it, and nothing before it. In the example, changing `softness` reloads `rest` from disk and rebuilds only `give`.

The author of a stage writes its code key by hand, usually as a hash of one source file. If that file calls a helper in another file and the author leaves the helper out, an edit to the helper won’t trigger a rebuild. This is the easiest way to get a stale result.

### Budgets are design limits

| Resource | Limit |
| --- | --- |
| Time per stage | 30 s |
| Memory per stage | 512 MB |
| One stored file | 1 MB |
| One part’s cache folder | 200 MB |

A stage over any limit, or one that hasn’t converged, is marked `REDESIGN`. We read that as a sign that the model is wrong, for example a duplicated constraint or an input that should have been computed. Buying more time is not the fix.

### Four kinds of test

- **Unit tests** cover the library itself.
- **Port checks** (`check_port.py`) hold a part moved onto the library to the output of its original code, usually with zero difference allowed.
- **Run-time checks** are the promises and port checks, graded OK, warning (`WARN`) or failure (`STOP`) on every run.
- **Reality checks** compare the finished result with published measurements. They report a gap and change nothing.

## Scaffolds and bent rules

You may break a rule on purpose if you name the break, can switch it off, and measure what it changed. We call that a **bend**. A **scaffold** is a bend that holds something up while the real piece is being built, much like a mock or a feature flag.

The measuring tools below are partly built. A named bend as a type in the library is a proposal, and nothing in the code implements it yet.

### How a bend differs from a patch

|  | Hidden patch | Declared bend |
| --- | --- | --- |
| Purpose | Make the result look right | Learn what a rule does, or keep working while a piece is missing |
| Visible in the result | No | Yes, by name and size |
| Switched off | Often can’t be | Gives back the unbent result exactly |
| Effect | Unknown | Measured against the unbent run |
| Accepted as finished | It slips through | Only once it is removed, or an error limit has been agreed for it |

The standing rules still hold. A value typed in by hand stays graded as a failure while the bend is in place, so a bend allows an experiment and does not allow a release. Fitting to a photo is not an ordinary bend, because it uses up the test data. It needs explicit approval.

### What a declaration would hold

This is a sketch of the proposed type:

```python
Bend(
    name="rigid door",
    changes="port edge: door compliance",   # the one rule or value being bent
    size=1.0,                               # 0 means unbent
    reason="the door panel is not modelled yet",
    owner="door",
    remove_when="the door reports its own compliance",
)
```

The size would be part of the cache key, so bent and unbent results could never be confused. Every result built on a bend would carry its name.

### Measuring the distortion

Run once with the bend and once without, and compare. If the unbent version can’t run yet, run two sizes of the bend and see how the result moves between them.

| Question | Measurement | Today |
| --- | --- | --- |
| Do two parts still agree on what they share? | The difference at their overlap | Built: checks on each port |
| Does a closed chain still close, such as a linkage that returns to its start? | The leftover gap round the loop | Built for one solver only |
| Does the order of two steps now matter? | Run A then B, then B then A, and compare | Built: `tools/core/commute.py` |
| How much does the other side push back? | The one-sided answer against the joint answer | Built: `shortcut_error`, used only in tests |
| Is the effect broad or local? | The same difference split by size, from the whole object to fine detail | Partly built: some tools split by scale, but there is no common report |

In the seal example, the bend is “treat the door as rigid”. Its distortion is 20 N on 400 N, or 5 %. With the softer door the same bend costs 70 N on 350 N, or 20 %. The bend didn’t change, but the distortion did, so it has to be measured again whenever a neighbouring part changes.

### Relaxing a contract on purpose: the garden tracer

The garden tracer draws a scene by following rays of light. Following every ray in every picture is too slow for a tablet, so while you move it deliberately does less than its contracts promise. At the big waterfall this cut the work from 6.1 to 1.9 rays per dot.

| The full contract | What it does instead | It goes back to full work when |
| --- | --- | --- |
| Compute the light at every place in every picture | Reuses light it already worked out for that place | The place is new, or something else now stands there |
| Follow each ray to its end | Stops at the first ground, wood or stone whose light is already known | That place has fewer than 16 rays behind it |
| Look at every dot in every picture | Rechecks still places only now and then | You stop moving, or the dot shows moving water |
| Show each dot exactly as computed | Blends dots that can’t settle with their neighbours, from sharp to smooth | The dot has enough looks of its own: 4 for still ground, 40 for falling water |

All of it is measured against a separate, slow tracer that takes none of these shortcuts. Average brightness is within about 4 % at the big waterfall and on a grassy bank. The pool under the fall is about 9 % too bright and still has to be fixed. Those figures cover the first three rows together. Blending came later, and we have measured its effect on speckle but not on brightness.

The pattern works for any part:

1. **Keep an exact reference.** Write it separately and let it be slow. If the fast version is the only one, nobody can say how wrong it is.
2. **Name the contract you relax.** Relax one at a time where you can, so each error has a cause.
3. **State the error you accept, and measure the worst spot.** The average hid the pool.
4. **Write down when it tightens again.** The condition must be something the code can test, such as a count of looks.
5. **Keep the approximation out of the stored data.** The tracer blends only the picture it shows. The stored picture stays unblended, so blur never builds up.

The tracer meets points 1, 2, 4 and 5. On point 3 it has measured errors but no agreed limit, and most of its thresholds are guesses.

The reference needs checking too. The slow tracer once drew that same pool a third to a half too bright, and the fast one exposed the fault because it had been written independently.

### What we have learned from bending

- **Releasing a rule can find the faulty one.** When a solver can’t match a measurement, release one group of rules at a time and see which release closes the gap. In one solver, releasing a single rule cut the gap from 11.4° to 1.2°, which showed where to look.
- **A bend can help for the wrong reason.** In the same solver, releasing a different rule cut the gap to 1.4°, but only by letting a part slide through the surface it should rest on. Always look at how the result moved as well as how far.
- **Exact removal is achievable.** A recent model change sits behind a switch. With the switch off, the build matches the previous version to the last bit.

## How the argument developed

The rules were tested on 22 and 23 December 2026 on a simulated landscape and its renderer: land, rivers, waterfalls, moss, trees and light. Some evidence supported a rule, and some changed it.

Each number carries a label:

- **Measured:** one computed result compared with another, or with a published measurement.
- **Slow machine:** a time taken on a computer with no graphics chip. Only the ratio is useful.
- **Estimated:** it depends on an input we inferred or guessed.

The figures come from the threads and pull requests under Sources. We did not run them again for this document.

### 1. Two independent versions find what one can’t

**Claim.** A fast version can only be trusted next to an exact one that was written separately.

**Evidence.** The fast tracer and the slow reference disagreed about the pool under the waterfall. The reference was wrong: it drew the sea a second time inside the pool, which made the pool a third to a half too bright, depending on the colour (measured). The live page, a third program, had the same kind of fault in the same pool. The reference in turn showed that the page drew trees in front of hills that should hide them.

**What it changed.** A reference is now something to test, not the truth. It has had other faults since, including a far sea that was too bright.

### 2. Most of the work was repeated work

**Claim.** What hasn’t changed shouldn’t be computed again.

**Evidence.**

- Moving the landscape on by one summer day took 15.5 s, because every tree was redrawn. Redrawing only trees whose leaves had changed took 2.9 s (slow machine). The pictures were identical to the last bit on the six days checked.
- Remembering the light at each place cut the rays for a 4 m step from 20.3 to 4.8 million. The gap to a full trace was 2.3 %, against 2.1 % for tracing everything afresh (measured).

**Against it.** On days when leaves open or turn, the first change saves nothing. We also assumed that a river’s picture could be carried along with its current. In one landscape that gave a 21 % error after four frames, against 4.6 % for holding the picture still (measured). The visible waves stand in place while the water runs through them.

**What it changed.** “This stays the same” is a claim to measure before anything is built on it.

### 3. A contract can be relaxed if the error is watched

**Claim.** Doing less than the full contract is safe when an exact version measures the cost.

**Evidence.** Rays per dot at the big waterfall fell from 6.1 to 2.6, and then to 1.9 with blending. Speckle fell from 0.065 to 0.045 in that last step (measured). A tablet showed 15 pictures a second at first, but the page’s counter read too high. The next reading was 23, at a larger picture size and before the last cut in rays.

**Against it.** The pool is still 9 % too bright. An earlier rule let each place decide from its own few rays whether it needed more. Places that happened to get dark rays stopped asking, and the whole picture came out too dark. The spread among a place’s neighbours now decides.

**What it changed.** This is where the five points under “Relaxing a contract on purpose” come from.

### 4. Joining everything is not the answer either

**Claim we started with.** Connected parts should be solved together.

**Evidence.** We took each effect in the landscape away in turn and recorded what changed in the others. Of 148 pairs that meet, 96 can run in any order, 52 run one way, and none has to be solved together (measured). Moss changes the water that grass drinks by at most 4 %, so grass is solved first (estimated).

**Against it.** Time changes the answer. Moss and a river cutting its valley differ by 3 % in height when their order is swapped over 1,000 years, and by 16 % over 100,000 (estimated). Taking turns more often closes the gap. The count of 148 also uses only the laws we have written, so a missing law counts as no effect.

**What it changed.** The default is now to measure how much each side pushes back, over the time that matters, and to join only the pairs that need it.

### 5. When tuning barely helps, a connection is missing

**Claim.** A fault that survives tuning has its cause somewhere else.

**Evidence.**

- The waterfall’s strands looked as even as a comb. They came from eleven waves with sizes typed into the code. Two rounds of tuning cut their share of the pattern only from 56 to 48 % in April, and from 40 to 38 % in July (measured). The river solver already knew how water parts round each stone at the edge, and the fall ignored it. Connecting the two made the spacing uneven, as the stones set it.
- Moss covered 96 % of the rock. The main cause was one guessed input, a thin film of water laid evenly over the rock. The present law, without that film, gives 22 %, with a range of 16 to 38 % (estimated).

**Against it.** The first version of the waterfall connection lost nearly half the water in July. It now holds to within 9 %, and it is still a trial. Our first repair of the moss law wrongly left the tundra bare, because it averaged over whole days. Solving hour by hour fixed that.

**What it changed.** We stop tuning after two weak rounds and look for the missing connection or the typed-in number.

### 6. Faults that belong together must be fixed together

**Claim.** Correcting one half of a joined fault can make the result worse.

**Evidence.** The page’s old formula for white water was off by 0.104 from an exact trace of light through bubbles, over 48 cases. Correcting only the scattering made it worse, 0.164. Treating bubbles, water surface and bed as one layer brought it to 0.023 (measured).

**Against it.** The new law is too white where the bubbles are thin: 0.071 against 0.029 in one case. The live page doesn’t use it yet.

### 7. Reality shows what is missing, not which knob to turn

**Claim.** Compare with the real thing last, and read the gap as a clue.

**Evidence.** We grew the islands of Japan from plate movements, eruptions and rain, and compared the coast only afterwards. The first run shared 49 % of the combined land area with the real map. Changing the settings one at a time left that at 48 to 49 %. Adding missing causes, such as an arc of light crust pushing in from the south, raised it to 57 % (measured, with some estimated inputs). River stones went better: their sizes, worked out from storm flow, averaged 0.92 of the measured size on six real streams.

**Against it.** The overlap has stayed at 57 to 58 % since the fifth round. Heights hardly match, slopes are about half the real ones, and one added cause made the match slightly worse. On beech trunks our moss law gives 0 to 2 % cover, against 31 % measured.

**What it changed.** When no setting moves a gap, we stop adjusting settings and list the causes we left out.

### What this doesn’t show yet

- **The general joint solve is untested,** because it isn’t written. Step 4 suggests that fewer parts need it than we expected.
- **Speed on real graphics chips is almost unknown.** Apart from the tablet readings, every time comes from the slow machine.
- **Most limits are still guesses,** including the 5 % and 10 % used to decide whether two parts must be joined.
- **Some solves break their own budget.** One land stage takes 38 s and a valley-carving run takes 59 s, against 30 s (slow machine).

## Where it stands today

Purelight is implemented as a solver library in the emberwood repository. This describes its main branch at commit `59e53a28`, checked on 23 December 2026. Everything in the library is still marked experimental.

### Built and working

- **The library core:** stages, caching, checks, budgets, ports and the two-sided solve in the example. All 75 of its tests pass.
- **Thirteen part classes** written on it.
- **Exact ports.** We re-ran two of the parts moved onto the library, and both match their original code with zero difference.
- **A register of joins** (`couplings.json`) that lists 19 ports and who sets which value.

### Designed but not built

- **The general joint solve.** The library can work out which parts must be solved together, but no function then solves them. The code mentions one called `run_joint`, and it doesn’t exist.
- **Shared solvers in use.** A common Newton solver and contact solver are written and tested, but no part calls them. All 13 force solves in the project’s register still use private code.
- **Named bends**, as described above.
- **A live log for long solves**, which would report progress at each step.

### Failing or weaker than the design

| Gap | What happens today |
| --- | --- |
| A failed check doesn’t stop the run | The library prints `STOP`, saves the result and carries on, by an earlier decision to warn and not block. Only a missing partner part raises an error, and the port checker switches that off too. |
| Contracts aren’t enforced | A part can declare one output and return another. Units and coordinates are recorded, but nothing compares them. |
| The one-sided shortcut is approved too easily | The rule asks for a measured error as well as a small share. The code tests only the share. |
| Most joins are unmeasured | 2 of the 19 ports have a measured share. Of the 30 values a port should set, 15 are connected. |
| Hand-typed inputs remain | One of the parts we re-ran still has two, and the library flags both. |
| One solver isn’t fully determined | The last recorded check found 32 of its 81 unknowns held by no constraint. Its saved result no longer satisfies its constraints and needs solving again. |
| Some results miss reality | In that same solver the peak force is about 1.3 times the measured value, and the cause is still open. |
| One moved part doesn’t match its original code | It matched on older inputs. A draft fix repairs the original’s solve, and one difference in the inputs remains. |
| Files are over budget | One stored mesh is 7.9 MB against a 1 MB limit. |
| Nothing runs the tests automatically | The repository has no automated checks on a push, and no file lists the Python packages the tests need. |

## When something won’t agree

Look for the cause in this order:

1. An input that is wrong, or was never checked against its source.
2. The same quantity entered twice.
3. A missing constraint, or a missing piece such as a layer of material.
4. Two parts solved separately that are really one.

## Conclusion

**Physics is essentially easy to compose, if you let each part speak in one basis and ask how it must commute.**

One basis means that every part describes itself in the same terms, so what one part says, another can read without translation. Two parts commute when their order makes no difference. Once they share a basis, that is a question you can answer by running A then B, then B then A, and comparing.

The answer says how to put the parts together:

| What the comparison shows | How to compose them |
| --- | --- |
| The order makes no difference | Run them in any order |
| Only one of them affects the other | Run that one first |
| Each affects the other | Solve them together, or take turns short enough that the order stops mattering |

In the landscape, 148 of 148 pairs fell into the first two rows. Moss and the river fell into the third, and short turns brought them back to one answer. White water came right once bubbles, surface and bed were written as one layer.

The difficulty is seldom in the joining. It is in finding what each part really says: a missing cause, a number typed in by hand, or a connection nobody had noticed. The cases marked “Against it” above are where that work is still open.

## Sources

- The [solver library](https://github.com/shuyi56/emberwood/tree/main/homo_digitalis/solver) and its README, for the solver, port and timing figures.
- The garden tracer in [PR 263](https://github.com/shuyi56/emberwood/pull/263), still a draft, for the relaxed contracts.

Threads and pull requests behind “How the argument developed”:

- Steps 1 to 3: [the fast tracer](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nBAhPy9iAwdoAK5iLkKvGmve) ([PR 263](https://github.com/shuyi56/emberwood/pull/263)), and [the slow reference and the list of speed-ups](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nBLtffE8T2NccrTjxn7Znagi) ([PR 257](https://github.com/shuyi56/emberwood/pull/257)).
- Step 4: [pairs of effects](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nB691LkYmeHMikTmQvVs2waP) ([PR 247](https://github.com/shuyi56/emberwood/pull/247)), and [moss with rivers and grass](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nB7LPoPfJqq6N6yvJ6ZBKqfr) ([PR 241](https://github.com/shuyi56/emberwood/pull/241)).
- Step 5: [the waterfall](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nBEsxU2x4ycJz4AXTvyYkDso) ([PR 253](https://github.com/shuyi56/emberwood/pull/253)), and the moss thread above.
- Step 6: [white water](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nBHj22DDPSQASTEjyF4cU2D3) ([PR 255](https://github.com/shuyi56/emberwood/pull/255)).
- Step 7: [Japan from its causes](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nBL1S7fbAzUjbbNUGxtA18R7) ([PR 261](https://github.com/shuyi56/emberwood/pull/261)), [river stones and land budgets](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nBMxxmHi4vxQWZTqFY9sZdXU) ([PR 231](https://github.com/shuyi56/emberwood/pull/231)), and [bark and moss on trunks](https://claude.ai/code/project/chan_01CnnKqGvuWEUi2G9X9cb9nB?thread=cmsg_01CnnKqGvuWEUi2G9X9cb9nBFcdPzLdvPjwPDnjgP6PDtV) ([PR 259](https://github.com/shuyi56/emberwood/pull/259)).
