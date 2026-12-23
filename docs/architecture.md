# Purelight architecture for software engineers

23 December 2026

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

All of these are in the library’s core module.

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

A soft rubber seal presses against a stiffer door, and the two overlap by 4.2 mm before either gives way. How hard do they push on each other? The numbers are made up to keep the arithmetic easy, but the code is real and runs against the library.

```python
import tempfile
import numpy as np
# core is the library's core module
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
- **Port checks** hold a part moved onto the library to the output of its original code, usually with zero difference allowed.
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

The five rules still hold. A value typed in by hand stays graded as a failure while the bend is in place, so a bend allows an experiment and does not allow a release. Fitting to a photo is not an ordinary bend, because it uses up the test data. It needs explicit approval.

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
| Does the order of two steps now matter? | Run A then B, then B then A, and compare | Built |
| How much does the other side push back? | The one-sided answer against the joint answer | Built: `shortcut_error`, used only in tests |
| Is the effect broad or local? | The same difference split by size, from the whole object to fine detail | Partly built: some tools split by scale, but there is no common report |

In the seal example, the bend is “treat the door as rigid”. Its distortion is 20 N on 400 N, or 5 %. With the softer door the same bend costs 70 N on 350 N, or 20 %. The bend didn’t change, but the distortion did, so it has to be measured again whenever a neighbouring part changes.

### Relaxing a contract on purpose: a ray tracer

Our ray tracer draws a landscape by following rays of light. Following every ray in every picture is too slow for a tablet, so while you move it deliberately does less than its contracts promise. At the big waterfall this cut the work from 6.1 to 1.9 rays per dot.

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

## Procedural generation and the tracer: one world, known by its light

Procedural generation means making content from rules instead of by hand. The usual way is to shape random noise until it looks right. Here the rules are physics, and the look is whatever they produce:

```text
world = solve(seed, causes, laws)
```

| Part | What it holds | Example |
| --- | --- | --- |
| **Seed** | The few choices nothing else decides | Where the coast starts, how the rock beds lie |
| **Causes** | What acts on the world, and when | Eruptions, rain, a plate pushing in |
| **Laws** | The solvers, shared by every world | Water runs downhill, soil creeps, light bounces |
| **World** | The result, which can always be made again | Valleys, forests, a picture |

In the terms used above, a seed and its causes are `Input`s, each law is a `Solver` with its stages, and the world is a set of `Field`s. Four rules follow.

1. **Only the seed and the causes are kept.** Everything else is cache. Delete it and it grows back the same. We solved the isle in Case 1 twice, and the two results matched to the last bit (measured).
2. **A new world is a new seed or a new cause, never new code.** The isle and Japan run on the same land solver with different causes.
3. **Constraints compose.** Adding one is adding a part with ports. If its effect commutes with the others, it can go in anywhere. If not, the order or a joint solve is part of the design.
4. **Structure comes from the solve.** The start is bland on purpose. If a valley or a pattern had to be typed in, a cause is missing.

A generator is then built in the same order every time:

1. Start bland, with the least that nothing else can decide.
2. Add one cause and solve.
3. Swap its order with the causes it touches, and measure the difference.
4. Compare with the real thing, only now.
5. Read the gap as the next missing cause, and go back to step 2.

### How small can a seed be?

We tested this on an earlier island generator of ours, by changing its seed numbers and solving again (measured):

- **Which island you get takes many numbers.** The smallest seed we found holds 1,093 numbers, about 1.8 KB. It keeps 96 to 100 % of the big rivers on three islands. Small valleys still move.
- **What kind of island you get takes few.** One number, the hardness of the rock just above the sea, mostly sets how high the land stands (correlation 0.92 over 12 seeds).
- **A hidden seed is easy to miss.** That solver works on scattered points. Drawing the points again kept only 24 % of the big rivers, so the points belong to the seed too.

The last result is a warning for rule 1. Anything random inside a solver must be fixed or counted as part of the seed, or the world can’t be made again.

### Why the generator and the tracer must be coupled

The generator grows the world. The tracer follows light through it to a viewer. Each needs something only the other has, so the two are defined together:

```text
world   = grow(seed, causes, laws, light, detail)
light   = trace(world, sun and sky)
picture = read(light, viewer)
detail  = the size one dot of the picture covers, at each place
```

`light` appears on both sides. The world shapes the light, and the light shapes the world, so neither line can be finished first.

| What crosses | Which way | Why it can’t be left out |
| --- | --- | --- |
| **Shape and material** | Generator to tracer | Without them there is nothing for light to land on |
| **Light at each place** | Tracer to generator | Plants grow by it. Leaves cast the shade that decides where the next leaf can live |
| **Detail needed** | Picture to generator | A leaf a metre away needs its veins. A forest on the horizon needs only its average |

**What “only with light” means.** Light is all that reaches a viewer. Two worlds that send out the same light look the same from everywhere, so for a picture they are the same world. That gives one test for every part: *what does it do to light?* A leaf is how much light it reflects, passes on and takes away, and in which directions. Anything that can’t change the light at a dot doesn’t have to be grown at that size.

A description by light can then be complete only if the two are coupled:

- **Without the tracer, the generator doesn’t know what matters.** It must guess the light that plants grow by, and guess how fine to go.
- **Without the generator, the tracer has only surfaces.** It can show a leaf, but not say why it is there or what lies between two samples when the viewer steps closer.
- **With two separate descriptions, they drift apart.** Growth would follow one light and the picture would show another.

We have met both kinds of failure (measured):

- **Guessed light.** Reeds were first grown with a typed-in guess of how open their place was. Neighbouring patches then disagreed, and the sunlight on their leaves differed by 13 %. Grown in the pond’s own light, they differ by 9 %, and each clump reads as one plant mass.
- **Two descriptions.** The tracer had its own rule for drawing willow leaves. It drew nearly half of the leaf area as single round leaves as big as a whole spray, and the tree looked like pale slabs. The tree itself had been grown correctly.

Two rules keep the coupling honest. Finer detail must average back to the coarser version, or the world changes as you walk toward it. And looking never changes the world: a viewer decides how finely it is worked out, not what is there.

**Where the idea stops.** Light describes the world, but it doesn’t cause all of it. Rock, rain, roots and plates act in the dark. They stay in the generator as causes, and light is how we judge the result.

**What exists today.** The coupling is partial. Plants do grow by light, and the tracer reads the grown world. But the growth uses its own simpler model of light, which leaves out what the water mirrors upward. The picture doesn’t yet tell the generator how fine to grow, and the loop between them isn’t solved as one.

The three cases below use this formulation. They differ only in what the causes are.

## Worked examples: how the argument developed

The rules came out of building things, and three cases shaped them most:

1. **An isle and Japan** show how physics is composed, one constraint at a time.
2. **Water lilies** add light, and the person who looks at it.
3. **Meadows** add living things, over years and over generations.

Each case shows how it is put together. Then it gives the claim we made, the evidence for it, the evidence against it, and what we changed. The work was done on 22 and 23 December 2026.

Each number carries a label where it matters:

- **Measured:** one computed result compared with another, or with a published measurement.
- **Slow machine:** a time taken on a computer with no graphics chip. Only the ratio is useful.
- **Estimated:** it depends on an input we inferred or guessed.

We ran the isle and Japan again for this document. The other figures were recorded as the work was done.

### Case 1: an isle and Japan

#### How the isle is solved

The isle starts as a smooth cone with no valleys and no noise. Each step of 10,000 years does the same few things in turn: lava arrives, rain runs downhill and gathers, streams cut and drop their load, soil creeps, and the sea ends it all. The valleys come from the water finding its own way.

| Constraint added | What it does | How it joins | Highest point |
| --- | --- | --- | --- |
| Rain on a finished cone | Cuts valleys from the centre out | Two-way: water shapes the ground, and the ground steers the water | 1,920 m |
| Eruptions | Builds the cone while rain cuts it | Two-way: lava follows the valleys, and fills them | 2,641 m |
| Slides and a sinking summit | Two flanks fall away and the middle drops | One-way: we set when and where, and the solver finds how much | 1,268 m |

![Four shaded maps: the isle cut by rain alone, with eruptions added, with slides and sinking added, and the real island as a check](images/isle.jpg)

The isle as constraints are added, and the real island it was compared with afterwards.

The full run covers 1.4 million years in 140 steps and takes about 25 s. The two slides carried off 375 and 346 km³, against published estimates of about 300 and 450 for the island we compared with. One valley drains the crater, as on the real island.

#### How Japan is built by adding constraints

Japan uses the same solver and the same laws of rain and rock. Only the causes differ. The start is a strip of crust lying level with the sea. With no plates and no volcanoes, almost nothing stays above water.

The lines of the trenches, the plate edges and the distance of the volcanoes behind each trench are **given**, from published maps and measurements. They carry much of the outline. Which parts become land, how high they rise and where the mountains stand are solved.

| Constraints in the run | Land, thousand km² | Mean height | Highest point | Land shared with the real map | Highest fifth in the right place |
| --- | --- | --- | --- | --- | --- |
| 1. Trenches, plate pressure and rain | 546 | 367 m | 1,481 m | 49 % | 53 % |
| 2. Volcanoes, crust worn from below, a stretched south | 506 | 368 m | 1,932 m | 51 % | 56 % |
| 3. The Izu arc pushing in from the south | 577 | 522 m | 2,880 m | 55 % | 72 % |
| 4. Room above the sinking plate, the dent Izu made, a push from the north | 468 | 553 m | 3,309 m | 57 % | 68 % |
| 5. Deep crust that flows, and thinner crust at the edges | 438 | 434 m | 2,821 m | 56 % | 76 % |
| The real land | 366 | 392 m | 2,747 m | 100 % | 100 % |

Each row keeps everything above it. “Land shared” is the area that is land in both maps, divided by the area that is land in either. By chance, 20 % of the highest fifth would fall in the right place.

![Six maps: Japan solved with one more group of constraints in each of five maps, with the real coast in red, and the real land](images/japan.jpg)

Japan as constraints are added, one map for each row of the table. The red line is the real coast, drawn on afterwards.

How the constraints join:

- **Most plate causes add up.** Each one thickens or thins the crust, and they all write to one thickness map. Their order doesn’t matter there.
- **Room and flow come after.** Both need the total. Piled-up rock can only lie where the sinking plate leaves space, and deep crust flows away from the highest ground.
- **Rain, rock and height go two ways.** Eruptions build while rain cuts, and the plate bends under new rock and rises where rock is lost. These take turns within every step.

#### The argument from this case

**Claim we started with.** Connected parts should be solved together, and a poor match calls for better settings.

**Evidence.**

- **A missing cause beats any setting.** Changing the settings one at a time left Japan’s overlap at 48 to 49 %. Adding the Izu arc made the central mountains.
- **Causes correct each other.** Row 4 gave a better coast with mountains that were too high. Letting deep crust flow in row 5 cost a point of overlap and corrected the heights, so we kept it.
- **Few effects need a joint solve.** We took each effect in the wider landscape away in turn and recorded what changed in the others. Of 148 pairs that meet, 96 can run in any order, 52 run one way, and none has to be solved together (measured).
- **The same lesson holds for small things.** A waterfall’s strands looked as even as a comb, and two rounds of tuning barely helped. The river solver already knew how water parts round each stone at the edge, and the fall ignored it. Connecting the two fixed the spacing.

**Evidence against it.**

- **The shapes are still wrong in places.** The real isle has a few great valleys, and ours has many small ones. Its five largest river basins hold 31 % of the land, and ours hold 15 %. Its middle slope is 15 degrees, and ours is 6.
- **Japan is still a fifth too large.** Slopes are about half the real ones, and the plain around Tokyo stands about 600 m too high. The Inland Sea and the northern straits don’t open. The gains in the table also depend on the order in which we added the causes.
- **Time changes the answer.** Moss and a river cutting its valley differ by 3 % in height when their order is swapped over 1,000 years, and by 16 % over 100,000 (estimated). Taking turns more often closes the gap.
- **A missing law counts as no effect.** The count of 148 uses only the laws we have written.

**What it changed.** We measure how much each side pushes back, over the time that matters, and join only the pairs that need it. After two weak rounds of tuning we stop, and list the causes we left out.

### Case 2: water lilies

#### How the pond is composed

A picture has one more part to compose, which is the person looking. We studied human sight on a lily pond, because its surface holds two scenes at once: leaves lying on the water, and sky and willows mirrored in it.

![Water lilies on a pond with willows and sky mirrored between the leaves](images/pond-lilies.jpg)

The lily pond, traced from the bank on a July morning. The view is clear of near reeds.

**The pond doesn’t change when someone looks.** That makes the eye a one-way join, so it comes last. The light passed between sun, sky, leaves, petals and water is solved once, with no viewpoint. The eye then reads it:

> What the eye sees = the light stored on the pond + the mirror’s share × what the mirror shows

![Two flat views of the same pond from above: stored light with dark water, and the same pond with blue sky and stretched leaf reflections](images/pond-stored-and-read.jpg)

The pond laid flat. On the left is the stored light, which no one is looking at. On the right is the same light read by someone standing on the left bank: the blue and the long streaks exist only for them.

#### What two eyes do

With eyes 63 mm apart, geometry gives these results:

- **Leaf and reflection sit at different depths.** To look at a leaf 3 m away, the eyes turn in by 1.2 degrees. For a willow mirrored from 20 m away, they turn in by 0.2. They can’t settle on both, so one is always slightly doubled.
- **A near reed nearly vanishes.** While the gaze rests 12 m out, a stem 1.5 m away lands about 2 degrees apart in the two eyes. What it hides from one eye, the other sees.
- **Focus does little by day.** The pupil is about 2 mm wide, so the same stem blurs by only 4 arcminutes.

![The lily pond behind reeds, seen by one eye and as the average of two eyes, where near stems become faint pairs](images/pond-one-eye-two-eyes.jpg)

The same pond from behind reeds. With both eyes, a lone near stem splits into two faint copies, and the lilies and willow run on behind it.

A flat picture gives both eyes the same stem, so nothing can cancel it. The renderer therefore keeps the view clear of anything nearer than about 3 m. It traces light through a pupil of the real size, adds the glare measured inside human eyes, and averages detail over each dot before drawing it.

#### The argument from this case

**Claim.** Work that doesn’t depend on the viewer should be done once, and any shortcut needs an exact version beside it.

**Evidence.**

- **The split holds.** It agrees with a separate full trace of the same view to 3.6 % on leaves, 2.4 % on petals and 1.5 % on water (measured). A picture took 0.94 s instead of 1.23 s (slow machine).
- **Stored light saves work elsewhere too.** Remembering the light at each place in the landscape cut the rays for a 4 m step from 20.3 to 4.8 million. The gap to a full trace was 2.3 %, against 2.1 % for tracing everything afresh (measured).
- **A contract can be relaxed if the error is watched.** Rays per dot at a big waterfall fell from 6.1 to 1.9, and an exact version measured the cost each time.
- **Two versions find what one can’t.** The fast tracer and the slow reference disagreed about the pool under that waterfall. The reference was wrong: it drew the sea a second time inside the pool, which made it a third to a half too bright (measured).

**Evidence against it.**

- **“This stays the same” can be false.** We assumed that a river’s picture could be carried along with its current. That gave a 21 % error after four frames, against 4.6 % for holding the picture still (measured). The visible waves stand in place while the water runs through them.
- **Fixing half a fault can make it worse.** The formula for white water was off by 0.104. Correcting only the scattering raised that to 0.164. Treating bubbles, surface and bed as one layer brought it to 0.023 (measured).
- **The pictures aren’t sight.** The two-eye picture is a plain average, and real sight favours the stronger edge. The ripples in the stored-light picture are too regular, because that water had only a few waves.
- **No viewer has tested them.** The numbers about eyes come from published measurements.

**What it changed.** Every picture is now split into what the scene holds and what the viewer adds. A reference is something to test, not the truth. “This stays the same” is a claim to measure before anything is built on it.

### Case 3: meadows

#### How a meadow is composed

Living things compose in the same way. Plants share light, water and ground. Insects share nectar and carry pollen. Nobody places a species: it stays where it can pay its costs.

**Ecology** runs over years. We added a pond to a meadow and changed nothing else (sixth year, averages of three gardens, estimated):

|  | Meadow alone | With a pond |
| --- | --- | --- |
| Clover plants | 1,138 | 455 |
| Evenness of the mix (higher is more even) | 4.4 | 6.1 |

![The same meadow in its sixth year, covered in clover without a pond, and more mixed with one](images/meadow-and-pond.jpg)

The same meadow on the same August day, without and with the pond.

**Evolution** runs over generations. New kinds appear as small random changes to old ones. There is no score to aim for: a kind lasts if the food it gathers covers the cost of its body.

![Five stages of a flower and its visitor over 53 million simulated years, and a chart of flower depth and bill length closing on each other](images/flower-and-visitor.png)

An early run of flower and visitor evolving together. Trust the order of events more than the dates, because the pace of change is a guess.

#### The argument from this case

**Claim.** The rules that compose rock and water also compose living things. State the food and the physics, and the forms follow.

**Evidence.**

- **Adding one part at a time finds the cause.** The pond’s water didn’t thin the clover, because a bare pond left 1,055 plants. The flowers on its wet rim did. They drew the bees in late summer, so clover set fewer seeds even far from the water.
- **Flower and visitor come to fit.** The visitor’s bill ended within about 0.4 mm of the flower’s depth. The depth itself was chance.
- **Size came out right without being asked for.** In 11 of 12 runs the flower visitors settled between 30 and 620 mg. A honeybee weighs about 100 mg.
- **A new race formed.** After two million years, plants on the wet rim, where the mower can’t go, came to flower in August. About 30 % of their seeds still have a father from the meadow, so it isn’t a separate species.
- **Commuting holds here too.** In a warm animal, gut, fat, legs and body heat can act in any order with exactly the same result. In a cool animal, the weather speeds and slows everything, and swapping two of them changes the result by up to 30 % (estimated).

**Evidence against it.**

- **Some of the fit is built in.** We let pollen stick only when the visitor has to push in close.
- **Wrong costs gave absurd bodies.** Grazers reached a tonne, and later 277 tonnes. Each time a cost was missing or wrong.
- **Hunters evolve but don’t last.** The longest stretch was 192 years.
- **Most food amounts and the pace of change are estimates.** Trust the direction of each result more than its size.

**What it changed.** An absurd body is now read as a missing cost, the way a missing mountain is read as a missing cause. Eating multiplies two populations, so it always stays its own step.

### What the cases don’t show yet

- **The general joint solve is untested,** because it isn’t written. Case 1 suggests that fewer parts need it than we expected.
- **Speed on real graphics chips is almost unknown.** Apart from two tablet readings, every time comes from the slow machine.
- **Most limits are still guesses,** including the 5 % and 10 % used to decide whether two parts must be joined.
- **Some solves break their own budget.** One land stage takes 38 s and a valley-carving run takes 59 s, against 30 s (slow machine).

## Where it stands today

Purelight is implemented as a solver library. This describes the library as it stood on 23 December 2026. Everything in it is still marked experimental.

### Built and working

- **The library core:** stages, caching, checks, budgets, ports and the two-sided solve in the example. All 75 of its tests pass.
- **Thirteen part classes** written on it.
- **Exact ports.** We re-ran two of the parts moved onto the library, and both match their original code with zero difference.
- **A register of joins** that lists 19 ports and who sets which value.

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
| Nothing runs the tests automatically | No automated checks run when the code changes, and no file lists the Python packages the tests need. |

## When something won’t agree

Look for the cause in this order:

1. An input that is wrong, or was never checked against its source.
2. The same quantity entered twice.
3. A missing constraint, or a missing piece such as a layer of material.
4. Two parts solved separately that are really one.

## Future work

### The same form as Schrödinger’s equation

Some of our parts can be written in the form of the equation at the centre of quantum mechanics. Take a part that moves a little around its resting shape, loses no energy and doesn’t change its properties over time. With mass `M`, stiffness `K` and movement `u`, it obeys:

```text
M u'' + K u = 0
```

Call the square root of `K` divided by `M` the matrix `W`, so that `W² = M⁻¹K`. Then pack position and speed into one complex number for each unknown:

```text
z = W u + i u'      which gives      i z' = W z
```

That last line has the form of Schrödinger’s equation, with `W` in the place of the energy operator. Its solution is a sum of fixed shapes, each turning at its own steady rate:

```text
z(x, t) = sum over k of  c_k · shape_k(x) · e^(-i w_k t)
```

We checked this on a chain of 40 unequal masses and springs. The two forms agree to 13 digits, and the squared length of `z`, weighted by mass, stays equal to twice the energy (measured). With light damping added to the real chain, the loss-free form was 61 % off by the end of the run, when 37 % of the energy was left.

The likeness is in the mathematics, and it stops at four places:

- **Meaning.** Here `z` is a real position and speed. It isn’t a probability, and looking at it changes nothing.
- **Joining parts.** Two of our parts joined at a port add their unknowns. Two quantum systems multiply theirs.
- **Loss and damage.** Damping, sliding, contact and tearing break the simple form.
- **Large movement.** The form holds near rest, where stiffness is steady.

**The work:** go through the parts one by one and test which of them are linear, free of loss and steady enough. Solve those by their shapes and rates instead of step by step, and compare speed and error with the present solver.

### Resolving singularities and tears

Everything above assumes that a part stays in one piece and changes smoothly. A **singularity** is a place where that stops: a value grows without limit, or one smooth map can no longer describe the shape. This design has no general rule for them yet, and more work is needed on each kind:

| What happens | Why the smooth form fails | What a solver would need |
| --- | --- | --- |
| **Tear:** one surface becomes two | Points that were neighbours no longer are | The energy it takes to make a new edge, and two new boundaries with their own ports |
| **Break-up:** a sheet of water becomes strands and drops | The neck thins toward zero width | A smallest width, set by surface tension and not by the grid |
| **Fold:** a surface lies over itself | One place on the map has several heights | More than one sheet, with contact between them |
| **Sharp point:** stress at the tip of a crack | The computed stress grows as the grid gets finer | Failure judged by energy, not by the highest stress |
| **Tie:** a river can take either of two valleys | A tiny change flips the answer | A report that the choice was close, instead of one confident result |

Two of these already show in our own results. In the isle, we set when and where the flanks slide, because no solver decides when they break. In the earlier island generator, rounding the seed numbers to five decimals moved the land by about 1.5 m on average, because some rivers were almost tied.

**The work:**

1. **Detect it.** Solve on two grids. If the answer keeps changing as the grid gets finer, stop and name the place.
2. **Add the missing law.** The smallest width or the toughness must be a measured property of the material, never the size of a grid cell.
3. **Change the parts.** After a tear, one part has become two. The new edges need ports, and energy has to balance across the moment of breaking.
4. **Test the order again.** Two effects that commute before a tear may not commute after it.

It counts as solved when a flank slides, a sheet of water breaks up or a cloth rips at the same place and time on both grids, with nothing typed in to choose where.

### Finding out why it works so well

Most pairs of parts turned out to need no joint solve. We don’t know why yet. These are guesses, each with a test that could prove it wrong:

| Possible reason | How to test it | Where it should fail |
| --- | --- | --- |
| Most fields are smooth and near rest, so a few shapes carry almost all of the energy | Count the shapes needed for 99 % of the energy in each part | Folds, tears and sharp contact |
| Parts meet through one force and one motion, so a single port is enough | Add a second port to each join and see whether the result moves | Wide contact, and joins that twist and slide at once |
| Properties are steady and losses are small, so shapes keep their identity | Raise the damping, or let a property drift, and watch the order start to matter | Cool animals in changing weather, and wet or tearing material |
| Slow and fast parts are far apart in time, so they hardly notice each other | Bring the two speeds together and repeat the swap test | Moss and a river over 100,000 years |
| We only wrote the laws that compose easily | Add laws we left out and count the pairs again | Anywhere, which is why this test comes first |

### Exploring deeper meaning

This is an open direction, and we have questions here, not claims:

- **Is commuting a fact about nature, or about where we cut?** Cut the same landscape into different parts and repeat the swap test. If the same effects still commute, it is more than our bookkeeping.
- **What does the leftover measure?** When two parts don’t commute, the difference between the two orders has a size and a shape. It may show exactly what passes between them.
- **Why does one basis serve such different things?** Rock, water, light and living things all fitted the same few rules. We want to know whether energy is the common thread, since every port carries it.
- **What is the eye in this picture?** On the pond, the light is one state and each viewer is one way of reading it. We want to see how far that idea reaches.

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

The difficulty is seldom in the joining. It is in finding what each part really says: a missing cause, a number typed in by hand, or a connection nobody had noticed. The lists marked “Evidence against it” above are where that work is still open.
