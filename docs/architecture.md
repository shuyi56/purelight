# Purelight architecture for software engineers

23 December 2026

Purelight is a way to compute how physical things behave when they are joined together. Each thing is described by its measurements and material properties, and a program works out the rest. Nobody shapes the result by hand.

The architecture in one sentence: **describe each part in its own words, agree on what passes between the parts, and don’t type in anything the program can work out.**

The motivation comes first, then the design. Section 1 applies it to procedural generation. Section 2 shows how the same formulas found links between materials that look nothing alike.

## Motivation: a system you can hand off

**Can we build a system that you can hand off to an AI to work with, in the language it wants to speak?**

That is the question behind this project. The AI should be able to work in the system, extend it, and be checked while it does. Everything else in the design serves that.

An AI can write a solver quickly. It can also write one that looks right and is wrong, and it does so with the same confidence. It starts each job without the last one’s memory, and it can’t ask a colleague what a strange number in the code was for. People joining a project have the same trouble, only more slowly.

So what matters has to live in the system itself, where it can be read and tested. Nothing important can stay in somebody’s head.

### In the language it wants to speak

We began in the language of shapes: move this point, make that curve rounder. It worked badly. An AI can’t feel a curve under its hand, a shape doesn’t say why it is the way it is, and fixing one place spoiled another.

It went better in the language of equations, operators, ports and symmetries. An AI can read a law, derive from it, turn it into code and test it. Two people, or two AIs, can also check the same line and get the same answer.

| Said in shapes | Said in the language of the design |
| --- | --- |
| Make the mountains in the middle higher | Which cause is missing there? Add the Izu arc and solve again |
| Smooth out that pucker | Two edges differ in length. Which one is wrong? |
| Make the water look more natural | Bubbles, surface and bed are one layer. Solve them together |

It is also the language the physics is written in. That is why one description can serve the person, the AI and the solver, with nothing lost in translation between them. The person’s side of it is to learn to ask for causes instead of shapes.

### How each point of the design answers the question

The points are in the order the design presents them.

**The five rules**

| Design point | How it helps an AI work in the system |
| --- | --- |
| **1. A thing has a shape it wants and a place it’s held** | It can describe any new part by filling in the same two things, so it never starts from a blank page. |
| **2. Parts meet at doorways** | It can work on one part and read only that part and its ports. The rest needn’t fit in its memory. |
| **3. Where two views overlap, they must agree** | It gets a second opinion on its own work, from a route it didn’t write. |
| **4. Solve only what’s left free** | It has fewer numbers to invent, and so fewer places to be wrong and still look right. |
| **5. Check against reality afterwards** | It can’t make a result look good by copying the answer. |

**The pieces**

| Design point | How it helps an AI work in the system |
| --- | --- |
| **Ports have no caller** | It doesn’t have to guess who goes first. The order test tells it. |
| **A small set of types** | Every part has the same form, so having read one, it can read the next. A type also says what a number means: a motion or a force, and its unit. |
| **One owner per value** | It can ask where a number came from and get an answer from the code. |
| **Cached stages** | It can try many changes, because each one rebuilds only what depends on it. |
| **Limits on time and memory** | It learns early that a model is wrong, before it spends hours tuning it. |
| **Four kinds of test** | It is told that it is wrong, by how much and where, without a person reading the code. |
| **Declared scaffolds** | It can take a shortcut openly, and the next AI can see it, size it and remove it. |
| **An order for finding causes** | When something fails, it has a list to work down, so it doesn’t patch. |
| **One shared basis** | It speaks one language for rock, light, plants and cloth, and what it learns on one can carry to the next. |

Physics suits this well. A balance either closes or it doesn’t, whoever wrote the code, so an AI can be told that it is wrong without a person reading every line.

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

![Every input is a chain that ends at a port (how two parts are built, joined and checked)](images/how-the-pieces-fit.png)

Material: rubber · Its mix, layers, heat and wear\
Derived: softness · Owner: an earlier stage\
Material: sheet steel · Its grain, coating and thickness\
Derived: bending stiffness · Owner: an earlier stage\
One chain for each input. · Each link has one owner · and a source of its own.\
Part: rubber seal · Rest state: nothing pushing · Cached stages, run in order · Checks on its own output\
Port: door edge · motion: position, mm · force: push, N\
Part: door · Rest state: nothing pushing · Cached stages, run in order · Checks on its own output\
Solve both sides together · Unknowns: only what is still free\
Result, stored as cache\
Compare with reality · Reports a gap, changes nothing\
Test data · Photos, published figures\
No arrow leads from here\
back into the solve.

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
| `Input` | The last link of a chain: a value the part reads, with its owner. | A config entry with provenance |
| `Ideal` | A real-world measurement to compare with after the run. | A held-out test case |

### Inputs are chains

An input isn’t a number in a settings file. It is a chain that starts at a source, passes through one derivation after another, and ends as a value at a port. Each link has one owner, and reads only the links before it.

```text
rubber's mix, layers, heat and wear      what the material is
  -> 50 N squashes a sample 0.5 mm       measured on that rubber
  -> softness 0.010 mm per N             derived: 0.5 / 50
  -> how far this seal gives             derived by the seal
  -> push 400 N, position 4.0 mm         found at the port, with the door
```

The numbers are those of the example below, and are made up. Three things follow from writing inputs this way:

- **A wrong value can be traced.** Walk back along the chain until a link disagrees with its source.
- **A change travels by itself.** A new squash test rebuilds every link after it, and nothing before it.
- **A number with no chain stands out.** If nobody can name the link before it, it was typed in by hand.

### A material is not one thing

“Rubber”, “skin” and “wool” are names, and a name has no stiffness. A material is a chain of its own: what it is made of, how that is layered and in which direction, how much water it holds, how old it is and what has happened to it. Each property comes out of that chain, with its own source.

| Material | What it really is | What comes out |
| --- | --- | --- |
| Bark | Ten layers of different ages, each with its own resting length | Where it cracks |
| Skin | A sheet renewed in about a day, laid down already stretched, more in one direction than the other | Why it stays whole and slightly tight |
| Wool cloth | Threads in two directions | It is 45 % stiffer to bend along one than along the other |
| Willow wood | Shoots of different ages, thicknesses and lengths | A young shoot stands, and an old branch hangs |
| White water | Bubbles, a surface and a bed, seen together | How bright it looks |

So a part never asks for “the stiffness of skin”. It asks for the stiffness of this layer, in this direction, in this state. When a result is wrong, the first question is which layer or which history was left out.

### One owner per value

Every link in a chain names its owner: the shared model, the material table, an earlier stage, or another part through a port. A number typed in by hand is allowed only as a recorded failure, together with the name of whatever should be supplying it.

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

You can’t break a rule without breaking the system. Do it silently, and every result built on it is wrong with nothing to say so. The only safe way is to declare it: name the break, make sure it can be switched off, and measure the error it causes. We call that a **bend**. A **scaffold** is a bend that holds something up while the real piece is being built, much like a mock or a feature flag.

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

| Question | Measurement |
| --- | --- |
| Do two parts still agree on what they share? | The difference at their overlap |
| Does a closed chain still close, such as a linkage that returns to its start? | The leftover gap round the loop |
| Does the order of two steps now matter? | Run A then B, then B then A, and compare |
| How much does the other side push back? | The one-sided answer against the joint answer |
| Is the effect broad or local? | The same difference split by size, from the whole object to fine detail |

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

The reference needs checking too. The slow tracer once drew that same pool a third to a half too bright, and the fast one exposed the fault because it had been written independently.

### What we have learned from bending

- **Releasing a rule can find the faulty one.** When a solver can’t match a measurement, release one group of rules at a time and see which release closes the gap. In one solver, releasing a single rule cut the gap from 11.4° to 1.2°, which showed where to look.
- **A bend can help for the wrong reason.** In the same solver, releasing a different rule cut the gap to 1.4°, but only by letting a part slide through the surface it should rest on. Always look at how the result moved as well as how far.
- **Exact removal is achievable.** A recent model change sits behind a switch. With the switch off, the build matches the previous version to the last bit.

## When something won’t agree

Look for the cause in this order:

1. An input that is wrong, or was never checked against its source.
2. The same quantity entered twice.
3. A missing constraint, or a missing piece such as a layer of material.
4. Two parts solved separately that are really one.

## Section 1. Procedural generation: one application of the design

The design above says nothing about landscapes. This section applies it to one use, growing worlds from rules, and everything we learned there sits inside it: the claims, the basis, three worked examples and the program as it runs.

### The idea: grow a land, survey it, draw its map

**The generator makes the territory. The renderer makes the map.** Between them stands a surveyor, who takes sights across the land with light and carries them to a camera or an eye.

```text
territory = generate(seed, causes, laws)   the land itself
survey    = sight(territory, light)        the light at each place
map       = project(survey, camera)        the flat picture, to scale
seen      = read(map, eye)                 what a person sees in it
```

Mapmakers solved the same problem long ago: how to put a land too large to hold onto a sheet that a person can read, and know how wrong the sheet is. Each of their habits has its place here.

| The surveyor’s habit | What it becomes here |
| --- | --- |
| **Fix a few control points first,** and hang everything else on them | The seed and the causes. All the rest is derived from them |
| **Work from the whole to the part.** Set the wide network, then fill in between | Solve the large land first, then the ground near the viewer inside it, so small errors can’t add up to a large one |
| **Take a sight** from a station along a straight line | A ray, followed from the camera back to the light |
| **Choose the projection,** and say what it distorts | The camera. It keeps directions and gives up distance |
| **Sight from two stations** to find how far away a thing is | Two eyes. The small difference between their views gives depth |
| **Draw to a scale.** Leave out what the reader couldn’t see | Detail follows the eye. A sharp eye separates about 3 cm at 100 m, so anything finer there is wasted |
| **Close the traverse.** Walk round, return to the start, and measure the gap | Swap the order of two steps, or add up the rock, water and light, and measure what is left over |
| **Print the error on the map** | Each picture is compared with a slower, exact one, and the difference is stated |

Three rules follow for the software:

1. **The map never changes the land.** If a picture looks wrong, either the survey is wrong or the land is. Nobody retouches the sheet.
2. **One land has many maps.** A new camera, a second eye or another hour needs a new survey or a new sheet, and never a new land.
3. **The map may ask for more survey.** The view can say where finer detail is needed. The laws alone decide what is found there.

The rest of this section fills in the idea: first the land and its light, then the claims, the cases, and the whole program.

### Procedural generation and the tracer: one world, known by its light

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

Each law is a **solver**, a program that works out one kind of physics. Two solvers meet at a **port**, which passes one matched pair between them: a motion and a force. Four rules follow.

1. **Only the seed and the causes are kept.** Everything else is cache. Delete it and it grows back the same. We solved the isle in Case 1 twice, and the two results matched to the last bit (measured).
2. **A new world is a new seed or a new cause, never new code.** The volcanic isle and Japan run on the same land solver with different causes.
3. **Constraints compose.** Adding one is adding a part with ports. If its effect commutes with the others, meaning the order makes no difference, it can go in anywhere. If not, the order or a joint solve is part of the design.
4. **Structure comes from the solve.** The start is bland on purpose. If a valley or a pattern had to be typed in, a cause is missing.

A generator is then built in the same order every time:

1. Start bland, with the least that nothing else can decide.
2. Add one cause and solve.
3. Swap its order with the causes it touches, and measure the difference.
4. Compare with the real thing, only now.
5. Read the gap as the next missing cause, and go back to step 2.

#### How small can a seed be?

We tested this on an earlier island generator of ours, by changing its seed numbers and solving again (measured):

- **Which island you get takes many numbers.** The smallest seed we found holds 1,093 numbers, about 1.8 KB. It keeps 96 to 100 % of the big rivers on three islands. Small valleys still move.
- **What kind of island you get takes few.** One number, the hardness of the rock just above the sea, mostly sets how high the land stands (correlation 0.92 over 12 seeds).
- **A hidden seed is easy to miss.** That solver works on scattered points. Drawing the points again kept only 24 % of the big rivers, so the points belong to the seed too.

The last result is a warning for rule 1. Anything random inside a solver must be fixed or counted as part of the seed, or the world can’t be made again.

#### Why the generator and the tracer must be coupled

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

### Claims and evidence

The rules came out of building things, and three cases shaped them most:

1. **Two isles and Japan** show how physics is composed, one constraint at a time.
2. **Water lilies** add light, and the person who looks at it.
3. **Meadows** add living things, over years and over generations.

Before the cases come the consequences for software, and the basis all three share. Each case then shows how it is put together, its equations, and what emerged. It ends with the claim we made, the evidence for and against it, and what we changed. The work was done on 22 and 23 December 2026.

Each number carries a label where it matters:

- **Measured:** one computed result compared with another, or with a published measurement.
- **Slow machine:** a time taken on a computer with no graphics chip. Only the ratio is useful.
- **Estimated:** it depends on an input we inferred or guessed.

We ran the volcanic isle, Japan and the checks on light in the basis section again for this document. The other figures were recorded as the work was done.

#### The six claims, answered by each example

Every example answers every claim. **Shown** means we ran it and measured it. **Partly** means that some of it was run, or that some of it was set by us. **Not shown** means the example gives no support.

| Claim | Isles and Japan | Water lilies | Meadows |
| --- | --- | --- | --- |
| **1. Physics is easy to compose** once every part has the same form. | **Shown.** Joining eruptions to rain added one term to one equation. Salt added one to the sea. | **Shown.** The surface splits light into two shares that add up to 1. No new law was needed. | **Shown.** Shade and wet ground multiply. No new law was needed. |
| **2. The order test says how to join two parts.** | **Shown.** Of 148 pairs, 96 can run in any order and 52 run one way. The pushes on the sea need one joint solve. | **Partly.** The eye can come last, but the eye’s own steps have a fixed order. | **Partly.** Shade and wet can swap. Eating can’t, so each day is split into eight turns. |
| **3. Structure comes from causes,** and nobody draws it. | **Shown** for the valleys, the central mountains and the sea’s seam and eddies. Japan’s arc is set by us. | **Partly.** Far blue, near dark and long streaks came out. We set where the lilies stand. | **Partly.** A late-flowering race came out. We chose the eight kinds of plant. |
| **4. A wrong result means a missing cause,** not a wrong setting. | **Shown.** Tuning moved Japan’s overlap by a point at most. Adding the Izu arc made its central mountains. In the sea, loops that wouldn’t balance pointed to the water’s own height. | **Shown.** Correcting one part of white water made it worse. Treating three parts as one cut the error from 0.104 to 0.023. | **Partly.** Grazers of 277 tonnes pointed to a missing cost. Hunters still die out, and we don’t know why. |
| **5. It reads and runs like ordinary software:** typed, modular, parallel. | **Partly.** One solver makes both lands. It isn’t on the typed library, and commuting pairs don’t run in parallel yet. | **Partly.** Stored light and the viewer are separate modules, and rays run in parallel. Light has no port. | **Not shown.** Each solver is its own program, and the two aren’t joined. |
| **6. Much physics is hidden in craft,** and the engine can turn it into laws. | **Partly.** Landscapers and moss gardeners showed how the ground is covered. The rock came from geology alone. | **Shown.** Growers’ rules set the pond, and their leaf size agrees with a law that never saw it. | **Partly.** The haymaker’s date splits a plant kind in two. The pace of that is guessed. |

#### Why craft holds physics

A craft is a long experiment. People tried things on real material for generations and kept what worked. They wrote the result down as a rule for the hand: sweep the leaves, plant at this depth, cut in July. The rule seldom says why.

We use the engine to recover the reason, in three steps:

1. **Read the rule as a cause.** “Sweep the leaves” says that fallen leaves act on moss.
2. **Write the cause as a term** in a law, with a measured constant where one exists.
3. **Solve, and compare** with what the craft reports. The craft’s numbers stay out of the solve wherever they serve as the check.

This is how it solves real problems: a craft names the cause that a wrong result was missing. Each example below gives the insights that mattered most, and Section 2 adds four more crafts. The evidence is a handful of cases, all chosen by us.

### What this means for software

The design makes physics look like ordinary well-built software: typed interfaces, separate modules and functions applied in a chain. Some of that runs today, and some only follows from the design:

| Implication | In the code today | Follows from the design |
| --- | --- | --- |
| **Type checks** | A value must be marked as a motion or a force. A part that needs a partner refuses to run alone | Refusing a wrong unit or a mismatched basis |
| **Modularity** | Parts were moved onto the library one at a time, and two still match their original code exactly | Swapping one engine for another at a port |
| **Readability** | Each part lists its inputs, stages, ports and checks in one place | Reading a whole world as one short chain |
| **Parallel physics** | Rays, and separate pieces of one problem, run on several processor cores | Running parts that commute at the same time |
| **Chains of operators** | Stages run in order and are stored one by one | Reordering or merging steps automatically |

#### Type checks

A number in a physics program usually carries no meaning. Here it carries three things:

```text
Field(basis, kind, unit)        kind is "motion" or "force"

motion × force = work           allowed at a port
motion × motion                 no meaning at a port
```

That turns some physics mistakes into type errors, which can be caught before anything is solved. The library checks the kind today. It records the basis and the unit but doesn’t compare them yet, so a wrong unit still gets through.

#### Modularity

A part knows its own physics and its ports, and nothing about what is on the other side. The volcanic isle and Japan show the benefit: they share one land solver, and only the causes differ. A change also stays local. Each stage is stored under a key made from its settings, its code and the stages before it, so changing one stage never rebuilds the ones before it.

#### Readability

The physics can be read off the program, because each law is one step with a name:

```text
land = steps(build, drain, cut and lay, creep)
```

A reader can ask of each step what it takes in, what it changes and what it must keep constant. When a result is wrong, there is a short list of places to look.

#### Parallel physics

Commuting is also a rule for parallel work. If A then B gives the same result as B then A, neither needs to wait for the other’s result. Their changes can be worked out side by side and combined.

In the landscape, 96 of 148 pairs passed that test, so about two thirds of the pairs set no order. **We haven’t used this yet.** The library still runs one stage after another. What does run in parallel is simpler: independent rays, separate pieces of cloth, and the same land under different climates.

#### Composition as a chain of operators

An **operator** is a step that takes a state and returns a new one. Composing physics means applying one after another:

```text
state after one step  =  creep( cut( build( state )))
A and B commute when     A(B(state)) = B(A(state))
```

The gap between the two sides of the second line is what the swap test measures. When the gap is small, taking shorter turns shrinks it further. Case 1 works this out with numbers.

A chain can be written for any steps. The stronger tools, such as merging many steps into one or solving by fixed shapes, need steps that are linear. Rivers, lava and living things aren’t.

#### Why it works: the timepiece

A mechanical watch is made from parts that are cut separately. They fit because everyone agrees beforehand on the shape and spacing of the teeth. The design works for the same reason:

| In a watch | In Purelight |
| --- | --- |
| The agreed size and spacing of the teeth | The shared form: amounts of patterns, and a motion paired with a force |
| Two wheels meshing | Two parts joined at a port |
| The mainspring | The causes, which put energy in |
| The train of wheels | The chain of operators |
| Setting the watch against a trusted clock | Checking against the real thing, after it is built |

Three things follow from the agreed teeth:

- **The number of agreements stays small.** Each part fits one standard, not every other part.
- **What passes between parts can be counted.** Motion times force is work, so energy lost or made up at a join shows.
- **Most parts hardly push back.** A joint solve is needed only where both sides push, and in the landscape no pair of the 148 did strongly enough.

A watch also shows what goes wrong. Moving the hands to the right time doesn’t mend a slow watch, and tuning a result until it matches doesn’t mend a missing cause.

The likeness ends at the order of assembly. Every wheel in a watch must turn with its neighbours, while many of our parts can be run in any order, or left out to see what changes.

### The basis the cases share

A **basis** is a set of patterns that a part uses to describe itself. Its state is a list of amounts, one for each pattern:

```text
u = c_1 · pattern_1 + c_2 · pattern_2 + c_3 · pattern_3 + ...
```

For a drum, the patterns are the ways its skin can ring. For land, they can be as plain as one point of a grid: 1 there and 0 everywhere else. The solver works on the amounts `c`, and the patterns stay fixed.

“One basis” does **not** mean that rock, water and light use the same patterns:

| Shared by every part | Each part’s own |
| --- | --- |
| The form: a state is amounts times patterns | Which patterns, and how many |
| The port: a motion paired with a force, whose product is work | The material that links its force to its motion |
| The test: swap the order and compare | What its patterns do at the port |

This is also where commuting comes from. If two effects only make the same patterns larger or smaller, their order can’t matter. If one effect turns a pattern into a mix of others, it can.

#### Why it matters to light

**Light adds.** Light from the sun and light from the sky pass through each other unchanged. Each source can be solved alone, and the results are summed. In our check, the sum and the joint solve agree to 15 digits (measured).

**A few patterns can carry a lot of light.** We described the light a clear sky sends to a matt surface with a short list of patterns over direction (measured, against the full sum over the sky):

| Patterns used | Typical error, for a low to a high sun |
| --- | --- |
| 1 | 49 to 51 % |
| 4 | 13 to 5 % |
| 9 | 1.2 to 0.4 % |

**The size of a dot splits the patterns in two.** Patterns broader than one dot of the picture have to be drawn. Finer ones can’t be seen one by one, so only their average counts. The average can be taken in steps: averaging over 3 dots and then 4 matches averaging over 5 in one go, to 0.004 % (measured). The average must be taken on the light itself, before the eye or the screen bends it, because after that the sum no longer holds.

**One reader works both ways.** The renderer turns amounts into a picture. Run backwards, the same step turns a picture into amounts, so a photo can be compared with a result pattern by pattern. In a made-up test, every amount the camera could see came back to 15 digits (measured). Patterns it can’t see are reported as blind spots, not guessed.

#### Where it stops

- **Hard shadows need many patterns.** A sharp edge isn’t a sum of a few smooth ones, so the tracer still follows a ray to the sun.
- **Leaves tie place and viewer together.** Beyond about 10 m, one stored pattern was enough as the viewer moved. Around a single tree it took about three, because leaves cover and uncover each other (measured).
- **The backward reader is narrow.** It exists for fine strands on a curved surface. On a drawn picture instead of exact numbers, it was 16 degrees off on average. Nothing reads a photo of a landscape this way yet.
- **Light has no two-way port yet.** In the code, the tracer only reads the other parts. Nothing passes back through a port, which is the coupling still missing above.
- **The code names each basis but doesn’t compare them.** Two parts could exchange numbers on different grids, and the library wouldn’t stop them.

### Case 1: Turtle Island, a volcanic isle and Japan

#### How Turtle Island is solved

Turtle Island is small enough to walk across, with a waterfall, a sand spit and several rivers. It got its name from the picture below, which nobody drew as a turtle.

Its sea used to be separate pieces: one for the height of the waves, one for their crests, one for the level of the tide, and random eddies offshore. None of them moved the water along the shore. Now one equation does all of it. Waves, wind, tide, rivers, salt, the height of the water and the ocean outside all push on the same current.

![Turtle Island from above: grey hills in a blue sea of fine flow lines, with gold river water along the shore, a spit and bay at the left, and lines meeting in a seam at the right](images/turtle-island.jpg)

Turtle Island from above on a common day, with north at the top. Every line follows the solved current. Blue is sea, gold is river water, and brighter means faster. No tide is in this picture.

**One equation.** `u` is the current, `h` the depth, `η` the height of the surface, and `F` how thick a layer of river water floats on the salt:

```text
change in u + u carried by itself + the earth's turning
    = − g ∇η                             the slope of the surface
      + (waves + wind − bed) / (ρ h)     pushes, less bed drag
      + g ε (1 − F/h) ∇F                 light river water on heavy sea
      + stirring sideways

change in η + ∇·(h u) = rivers           no water is lost
change in F + ∇·(F u) = rivers + spreading + stirring
```

The tide and the ocean outside come in at the edge of the map. River water is 2.6 % lighter than the sea, which is the `ε`.

**Walk it once round the island.** A slope that takes you up must bring you back down by the time you are where you started. So round any closed loop the slope of the surface adds up to nothing, and what is left is short:

```text
waves + wind + tide + salt = drag + carried across + change in time
```

“Carried across” is the motion that the current itself brings over the loop. The turning of the water round a loop can only change by what pushes along the way. This law isn’t ours. Kelvin showed in 1869 that the turning lasts when nothing pushes, and Bjerknes added in 1898 what happens when the water isn’t equally heavy everywhere. What we do is use it twice: once to solve, because the loop round the island fixes how much water passes on each side, and once to check, because every other loop has to balance too.

**Why it has to be one solve.** We took each push away in turn and measured the current within 120 m of the shore (measured on a coarse early version, before salt and tide):

| Taken away | The current near shore changes by |
| --- | --- |
| Wind | 71 % |
| Waves | 62 % |
| The main river | 26 % |
| None, but each push solved alone and the results added | 50 % |

**How missing causes showed themselves.** A loop that doesn’t balance says that something is pushing which we left out:

| What was missing | What gave it away | After adding it |
| --- | --- | --- |
| The water’s own height | Loops stayed open through the tide, and a flooded river ran out at 3.4 times the speed of a long wave | The worst gap round the island on a common day fell from 17 % to 2 % |
| The ocean’s own motion outside | The answer kept changing from one round to the next | The change per round in a flood fell from 21 % to 6 %, and a solve without tide from 31 s to 13 s |
| Salt | The slope cancels only if all the water weighs the same, and river water doesn’t | The current near shore changed by about 15 % on a common day and 30 to 40 % in a flood |

Salt is the odd one. The loops looked closed without it, and we found it by asking what the loop law takes for granted.

**What appeared by itself:**

- **The sea parts and meets.** It divides off the north-west shore, passes on both sides, and joins again in a seam off the east shore.
- **Two small eddies** sit just behind the meeting point and turn opposite ways.
- **The main river splits at its mouth.** One arm runs north along the spit at 1.7 m/s and curls round its tip into the bay. The other turns south into an eddy about 130 m across.
- **River water hugs the shore** as a thin gold band.

Parting and meeting isn’t special to this shore. On six other islands and a plain round one, the current parted once and met once in all 64 cases we checked. How much more water turns one way than the other grows with how long the island is for its width: 1 % for the round one, 13 % for Turtle Island, and 31 % for one nearly four times as long as it is wide.

**A first test on a real sea.** We gave a simpler form of the equation the measured sea bed off Japan’s Pacific coast, and the tide’s height along the open edge as satellites see it. It carries the tide alone, without the water’s own momentum, and adds the moon’s direct pull and the weight of the ocean’s own tide. Seven harbour gauges were read only after the solve:

| Height of the tide | Miss at Choshi | Miss at the other six harbours |
| --- | --- | --- |
| The equation | 0.8 cm | 0.8 to 2.7 cm |
| The edge tide spread inward, with no equation | 3.0 cm | 1.8 to 4.9 cm |
| The equation, with the earth not turning | 3.4 cm | Not compared |

The equation came closer at all seven. The earth’s turning does the work here, by holding the tide against the coast. The match at Choshi is good to about 1 cm, which is how far it moves when the map is made larger or smaller.

One guess showed itself here too. With the moon’s direct pull added, Choshi got worse, from 0.5 to 1.5 cm on a coarser map. The cause was the ocean’s own weight, which we had entered as a guessed 9 %. Added up from the whole ocean’s tide instead, it brought Choshi to 0.8 cm, and the seven harbours came closer on average than with neither.

**How far to trust it.** Through a common day’s tide, every loop closes to 3 % or better in all twelve hours. The current still shifts by 1 to 4 % each half hour, because the eddies move. Limitations lists what is guessed and what is still open.

#### How a volcanic isle is grown

This is another isle, and a much bigger one. It starts as a smooth cone with no valleys and no noise. Each step of 10,000 years does the same few things in turn: lava arrives, rain runs downhill and gathers, streams cut and drop their load, soil creeps, and the sea ends it all. The valleys come from the water finding its own way.

| Constraint added | What it does | How it joins | Highest point |
| --- | --- | --- | --- |
| Rain on a finished cone | Cuts valleys from the centre out | Two-way: water shapes the ground, and the ground steers the water | 1,920 m |
| Eruptions | Builds the cone while rain cuts it | Two-way: lava follows the valleys, and fills them | 2,641 m |
| Slides and a sinking summit | Two flanks fall away and the middle drops | One-way: we set when and where, and the solver finds how much | 1,268 m |

![Four shaded maps: the isle cut by rain alone, with eruptions added, with slides and sinking added, and the real island as a check](images/isle.jpg)

The isle as constraints are added, and the real island it was compared with afterwards.

The full run covers 1.4 million years in 140 steps and takes about 25 s. The two slides carried off 375 and 346 km³, against published estimates of about 300 and 450 for the island we compared with. One valley drains the crater, as on the real island.

#### How Japan is built by adding constraints

Japan uses the volcanic isle’s solver and the same laws of rain and rock. Only the causes differ. The start is a strip of crust lying level with the sea. With no plates and no volcanoes, almost nothing stays above water.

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

#### The equations

**Each law alone.** These are the laws the land solver runs. `z` is the height of a place, `A` the area that drains through it, and `S` the slope to its lowest neighbour.

| Law | Equation |
| --- | --- |
| Streams cut | `dz/dt = −K (√A − √A₀) S`, with no cutting where `A` is below `A₀` |
| Water gathers | `A = own area + sum of A from every place that drains here` |
| Streams drop their load | `rise = 1.6 × (rock brought from upstream) / A` |
| Soil creeps | `flow = c × (height difference) / (1 − (S/1.2)²)` |
| Lava stops | `thickness = strength / (weight × S)`, at most 60 m |
| The plate bends | `z falls by 0.85 × (new rock, spread over the bending width)` |

For the volcanic isle, `K` is 1.2 millionths a year with its rain, and `A₀` is 17,301 m². The 1.2 in the creep law is the steepest slope that soil can hold.

**Joining rain and eruptions.** Take one place at height `z` and its lower neighbour at `z_r`, a distance `l` away, over a step of `Δt` years:

```text
rain alone         z' = (z + g z_r) / (1 + g)
eruption alone     z' = z + b

joined             z' = (z + b + g z_r) / (1 + g)

where              g = K Δt (√A − √A₀) / l
```

One term, `b`, was added. The streams’ deposit goes in the same way, as one more height beside `b`.

**With numbers** (worked by hand, with a made-up eruption). A place at 500 m drains 10 km². Its neighbour is 370 m away and stands at 460 m. One step is 10,000 years, so `g` is 0.098:

| What acts | Height after one step |
| --- | --- |
| Rain alone | 496.4 m |
| An eruption that adds 5 m, then rain | 501.0 m |
| Rain, then the same eruption | 501.4 m |

The two orders differ by 0.45 m, so rain and eruptions don’t commute. Split the same step into ten turns and the gap is 0.047 m, and with a hundred it is 0.005 m. Short turns replace a joint solve.

The joined equation also says when the land stops rising. That happens when the drop to the neighbour is `b / g`, which is 51 m here. Neither law says that alone.

**Japan adds thickness, not new laws of rain.** Every plate cause writes to one number, the thickness of the crust `H` in km:

```text
H = H_start + squeeze + Izu's crust + melt from below − wear from below + flow

z = 0.15 (H − 30) km      where the crust is thicker than 30 km
z = 0.22 (H − 30) km      where it is thinner, under the sea
```

The 0.15 is what floating gives for crust of 2,800 kg/m³ on rock of 3,300. It explains why the Izu arc mattered so much. A mountain of 3 km needs 20 km of extra crust, and squeezing alone never supplied it. The result then goes into the same rain equation as `b`.

Two laws read the total and so must come after the sum:

```text
room      piled-up rock ≤ depth of the sinking plate − crust already there
flow      flux = weight × h³ / (12 × stiffness) × S
```

Here `h` is the depth of crust below 20 km, and `stiffness` is how slowly that crust flows.

**Where joining wasn’t simple:**

- **Cutting and dropping depend on each other** all the way down a river, so each step goes over them eight times.
- **Lava changes where water goes.** The drainage is worked out again at every step, because `A` depends on the land and the land depends on `A`.
- **Room is found by search.** Rock with nowhere to lie is passed to its neighbours, up to 400 times.
- **Slides aren’t joined at all.** When and where a flank fails is typed in.

**The check.** With rain alone, the volcanic isle lost 72,254,838,330 m³ of rock, and the sea received 72,254,838,330 m³ (measured).

#### Emergence and findings

We call something **emergent** when no input states it. What we put in doesn’t count, however good it looks.

| What came out | Emergent, or set by us? | How it compares |
| --- | --- | --- |
| The sea parts, passes round Turtle Island and meets in a seam, with two eddies behind it | Emergent. We set the wind, the waves and the rivers | Parted once and met once in all 64 cases on other islands. No comparison with a real shore yet |
| The main river splits at its mouth | Emergent | No comparison yet |
| A branching network of valleys on a smooth cone | Emergent | Too many small valleys and too few large ones |
| Longer rivers drain larger areas by a steady rule: length grows as area to the power 0.70 | Emergent | Real rivers are usually near 0.6 |
| One valley drains the crater | Emergent | As on the real island |
| How much rock the two slides carried, 375 and 346 km³ | Emergent, but we set when and where | Estimates of about 300 and 450 km³ |
| Japan’s central mountains | Emergent, from Izu’s crust arriving. We set its path and speed | Highest fifth in the right place: 56 % without Izu, 72 % with it |
| Japan’s longest river, 275 km | Emergent | 254 km when the real land is measured the same way |
| Japan’s arc shape and its rows of volcanoes | Set by us, through the trench lines | Not evidence |

**What we found:**

- **The pattern comes from feedback.** Water cuts most where most water runs, which draws in more water. A smooth cone can’t stay smooth.
- **Which valley wins is chance. That valleys form isn’t.** Moving the solver’s scattered points on an earlier island kept only 24 % of its big rivers.
- **The middle of Japan is a collision.** Rain, squeeze and volcanoes together reached 1,932 m. Adding Izu took the highest point to 2,880 m.
- **The river length is weaker evidence than it looks.** The version without Izu or volcanoes gave 293 km, so the width of the land may set most of it.

#### The key insights from craft: the landscaper and the moss gardener

Geology gave the isles and Japan their rock. Landscaping gave them ground you can walk on.

**The landscaper’s insight.** Ground is one cover, made of layers. Grass, low herbs, fallen leaves and shrubs close over the soil together, and the cover thins gradually toward sand, rock and deep shade. Bare gaps and hard edges are signs that something is wrong underneath.

**What it changed.** Turtle Island’s grass had stood in separate tufts on bare sand and soil. Read as a landscaper would, the patches pointed to five faults. In each, a second rule disagreed with the plants’ own solve:

- Sand wiped out grass that was growing on it.
- Shade was counted twice.
- Clover, daisies and other low herbs held ground, but their leaves were never drawn.
- The grass ended in a wall at the beach. Now it creeps out and thins over a few metres.
- Distant tufts were drawn as a few fat clumps.

With the five removed, the cover closed from the beach up under the trees. Three rules followed. Grass on thin soil is limited by how many of its roots fit. Grass starts where the highest storm wash ends. Shrubs are sown with the trees, and light, water and soil decide where they stand: 89 came up round the river mouth, none placed by hand.

The piece of Japan’s coast that you can walk on was cut from the solved land, and the same ground rules cover it.

**The moss gardener’s insight.** Gardeners who keep moss hardly plant it. They sweep fallen leaves by hand, pull the grass, and keep the trees that shade it. Moss is what remains when its rivals are taken away.

**What it changed.** We read their work as a list of causes: leaf fall, grass, and light through the crowns. Turtle Island’s ground cover is now solved with all three. On dry soil under full grass, moss could hold 15 % of bare ground. Shade alone left 13 %, fallen blades 12 % and rain caught by the grass 9 %. All three together left none.

**How strong it is.** Partly shown. The closed cover was judged by eye, and we haven’t compared it with measured ground. How far grass creeps is inferred, and the way fallen blades lie on moss is guessed. Deep in the wood, our tree trunks carry 0 to 2 % moss, where 31 % was measured on real beeches. We haven’t checked the ground rules on Japan’s coast by themselves. The valleys and mountains came from geology alone, with no craft behind them.

#### A photograph: cherry trees by the stream

![A clear stream between green banks, lined with cherry trees in full white blossom under a blue sky](images/sakura.jpg)

The walkable piece of Japan’s coast in our renderer, at 10 in the morning on day 85 of the year. The frame is cropped along the bottom edge and not otherwise retouched.

This scene adds one more craft to Japan. The trees are Somei-yoshino, the cherry planted along streets and rivers, and an arborist’s rules grew them:

- **Planting:** on both banks, 9 m apart, in full sun.
- **Shape:** a clear trunk, a few strong limbs, and winter pruning of crowded shoots.
- **Flowers:** where a cherry grower expects them, on short spurs that form in a shoot’s second year.
- **Opening day:** set by a published law of spring warmth.

One tree was grown for 45 years and planted 22 times, turned and scaled, because every Somei-yoshino is a copy of the same tree. No photograph went into the build.

**What it shows about composing.** The blossom is one new part, added to a finished world. It reads the warmth, light and ground that were already there.

**What surprised us.** The arborist hardly changes the tree’s size. With nobody pruning, its height, girth, leaf and flowers stay within 2 %, because shade inside the crown sheds the same shoots. Pruning matters for headroom and for the first limbs.

**How strong it is.** We compared the trees with 183 measured street trees after the build. At 45 years ours are 9.0 m tall against 9.5 m, and 11.0 m wide against 12.4 m. Their trunks are 22 % too thin. Fallen petals vanish instead of drifting, and the grass still grows as if the wild trees we cleared were standing.

#### The argument from this case

**Claim we started with.** Connected parts should be solved together, and a poor match calls for better settings.

**Evidence.**

- **A missing cause beats any setting.** Changing the settings one at a time left Japan’s overlap at 48 to 49 %. Adding the Izu arc made the central mountains.
- **Causes correct each other.** Row 4 gave a better coast with mountains that were too high. Letting deep crust flow in row 5 cost a point of overlap and corrected the heights, so we kept it.
- **On land, few effects need a joint solve.** We took each effect in the wider landscape away in turn and recorded what changed in the others. Of 148 pairs that meet, 96 can run in any order, 52 run one way, and none has to be solved together (measured).
- **The sea does need one.** Waves, wind and river solved alone and added up miss Turtle Island’s current by 50 %. Joined in one equation, their loops balance.
- **The same lesson holds for small things.** A waterfall’s strands looked as even as a comb, and two rounds of tuning barely helped. The river solver already knew how water parts round each stone at the edge, and the fall ignored it. Connecting the two fixed the spacing.

**Evidence against it.**

- **The shapes are still wrong in places.** The real isle has a few great valleys, and ours has many small ones. Its five largest river basins hold 31 % of the land, and ours hold 15 %. Its middle slope is 15 degrees, and ours is 6.
- **Japan is still a fifth too large.** Slopes are about half the real ones, and the plain around Tokyo stands about 600 m too high. The Inland Sea and the northern straits don’t open. The gains in the table also depend on the order in which we added the causes.
- **Time changes the answer.** Moss and a river cutting its valley differ by 3 % in height when their order is swapped over 1,000 years, and by 16 % over 100,000 (estimated). Taking turns more often closes the gap.
- **A missing law counts as no effect.** The count of 148 uses only the laws we had written. The current round Turtle Island wasn’t one of them, and once we wrote it, its pushes had to be solved together.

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

#### The equations

**Each law alone.** These are the laws the slow, exact tracer runs, where light travels in straight lines between events:

| Law | Equation |
| --- | --- |
| A water surface mirrors a share `F` | `F = ½ ((q−c)/(q+c))² × (1 + ((c(q+c)−1)/(c(q−c)+1))²)`, with `q = √(1.333² − 1 + c²)` |
| Water swallows light | `left after s metres = e^(−a s)`, with its own `a` for red, green and blue |
| Murk turns light aside | `chance of no turn in s metres = e^(−b s)` |
| A leaf sends light on | `out = R × (light on this side) + T × (light on the far side)` |
| Haze hides what is far | `left after s metres = e^(−3.912 s / sight)` |

Here `c` is the cosine of the angle between the line of sight and straight down, so `c` is 1 looking straight down and near 0 along the water.

**Joining the surface and what lies below it:**

```text
seen = F × (what the mirror shows)  +  (1 − F) × (what comes up from below)

from below = e^(−(a+b)s) × bed  +  sum over depth t of  b e^(−(a+b)t) × light at t
```

Nothing new was needed. The surface splits the light into two shares that add up to 1, and along the way the losses multiply.

**With numbers** (worked by hand). The eye is 1.6 m above the water. Where the pond is dark below, at 0.02, and the sky it mirrors is 0.5:

| Looking at water | Mirror’s share `F` | Seen |
| --- | --- | --- |
| Straight down | 2 % | 0.03 |
| 3 m away | 7 % | 0.05 |
| 5 m away | 16 % | 0.10 |
| 12 m away | 44 % | 0.23 |

That is why the pond is dark at your feet and turns to sky farther out.

**Joining everything that light touches.** A leaf lights the water, and the water lights the leaf. That sounds as if it needs a joint solve, and it has one, written as a chain. Let `M` be one bounce, taking the light on every surface to the light it sends to every other:

```text
light = e + M light
      = e + M e + M(M e) + M(M(M e)) + ...
```

Here `e` is the light straight from sun and sky. Light is linear, so the chain gives exactly the joint answer. Each bounce is weaker than the last, and the tracer follows a ray until so little is left that it stops by chance, with the rest weighted to keep the average right.

**Adding the person.** The eye comes last and changes nothing in the scene:

```text
picture   = screen( glare( average over the pupil and one dot ( light )))

pupil     = 7.75 − 5.75 x / (x + 2) mm,     x = (brightness × field / 846)^0.41
blur      = pupil × |1/d₁ − 1/d₂|
doubling  = 63 mm × |1/d₁ − 1/d₂|
```

`d₁` is the distance the eyes rest on and `d₂` is the other object’s. The glare step replaces each dot by a small dot with a wide faint halo, using a published measurement of the human eye.

The last two lines are one equation with two sizes in it. For a stem at 1.5 m and a gaze at 12 m, the 2.2 mm pupil gives 4 arcminutes of blur, and the 63 mm between the eyes gives 2.1 degrees of doubling. By day, two eyes matter almost 30 times as much as focus.

**Where joining wasn’t simple:**

- **The steps of the eye don’t commute.** The screen bends bright values, so averaging after it gives the wrong brightness. The averages must come first.
- **Two eyes aren’t in the tracer.** The two-eye picture is `½ (left + right)`, made from two traces. That is a rule of thumb, since real sight favours the stronger edge.
- **The fast picture is an approximation.** It stores the light at each place and treats leaves as sending it equally in all directions. The errors under “Evidence” below are the cost.
- **Ripples tilt the mirror.** They are built from 360 separate waves that follow the wind. With 32 waves the water looked woven.

#### Emergence and findings

| What came out | Emergent, or set by us? | How it compares |
| --- | --- | --- |
| Blue water far out and dark water near | Emergent. No colour was given to the surface | What anyone sees at a pond |
| Long streaks under the willows | Emergent, from tilted ripples | They look too regular when there are few waves |
| A near stem that almost vanishes | Emergent, from the distance between the eyes | The geometry is certain. No viewer has tested the picture |
| White lily flowers | Emergent. All 8 runs began with a random colour and ended white | White, as in common wild water lilies |
| Strong scent in every run | Partly set by us, through a guessed reach of 2 m | Such lilies are fragrant |
| Flowers 6.5 cm wide | Emergent | Too small: real ones are 8 to 15 cm |
| Leaves of 34 cm radius | Emergent | Wrong: real ones are about 12.6 cm |
| The lilies’ places in the pictures | Set by us, through the pond’s own growth rules | Not evidence about light |

The flower and leaf rows come from a separate solver that lets a lily evolve. Its results aren’t used in the pictures.

**What we found:**

- **Colour can come from a missing fact about an eye.** The first lily runs gave dark purple flowers. From far off, a bee sees by brightness and not by colour, and a dark flower is lost against dark water. With that added, every run went white. We already knew that real ones are white, so this is a weaker test than it looks.
- **Flower size follows scent, not visitors.** With bees at a fifth, half or five times their number, the width stayed at 6.5 cm. Changing the reach of the scent from 0 to 4 m moved it from 10.8 to 4.2 cm.
- **The leaf is a finding too.** It came out almost three times too large, so some cost of a large leaf is missing from the laws.

#### The key insight from craft: the water gardener

**The insight.** A lily pond with open water is kept, not found. Growers set each plant under about 0.6 m of water, give it a circle 1.7 m wide, leave about half the surface open, and take out leaves as they yellow.

**What it changed.** Our rule for wild lilies let them spread in rafts down to 2.3 m of water. The pond now follows the growers: one plant every 2.1 m, at their depth, with old leaves removed. The open half is what lets the water mirror the sky.

**How strong it is.** Shown, on one point. Our law for wild lilies gives a leaf 18.6 cm wide at that depth. Growers list 14 to 20 cm, and that number was kept out of the build. This isn’t the evolving lily in the table above, whose leaves come out far too large.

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

#### The equations

**Each law alone.** The first four run in the meadow solver, year by year. The rest run in the solver where bodies and flowers evolve.

| Law | Equation |
| --- | --- |
| Leaves above take light | `light = sun × e^(−0.5 × leaf area above)`, where its own kind counts four times |
| A plant earns by light | `v = (1 − need/light) / (1 − need)`, and 0 when `light` is below `need` |
| Ground can be too wet or too dry | `w = e^(−½ ((wetness − best)/1.7)²)`, and 0 in open water |
| Plants survive the year | `chance = keep × (0.35 + 0.65 × min(1, v/0.5))` |
| Visits set seed | `set = 0.02 + 0.98 (1 − e^(−good visits))` |
| A visitor touches the pollen | `touch = 1 / (1 + e^((bill − depth) / (0.1 depth + 0.3 mm)))` |
| Animals are born and die | `n → n × e^(0.4 tanh(r/6))`, with `r = (births − starved)/deaths − 1` |

**Joining light and water.** The two shares multiply, and the product takes the place of `v`:

```text
shade alone     chance = keep × (0.35 + 0.65 × min(1, v / 0.5))

joined          chance = keep × (0.35 + 0.65 × min(1, w v / 0.5))
```

The wetness law was the whole change. The survival law stayed as it was.

**With numbers** (worked by hand). A grown clover plant with a leaf area of 1.7 above it gets 43 % of the sun and earns 43 % of its best. Clover grows best at wetness 5:

| Where it stands | `w` | Chance to live through the year |
| --- | --- | --- |
| On ground that suits it | 1 | 54 % |
| On a wet rim, at wetness 8 | 0.21 | 28 % |

Multiplying makes the order free. Shade then water gives the same number as water then shade. The same holds within shade: two leaves in a row take `e^(−a) × e^(−b) = e^(−(a+b))`, whichever is on top.

**Joining flower and visitor.** Both laws of the visit go into one line, and evolution adds a second:

```text
good visits   =  visits × touch × (share of the visitor's round spent on this kind)

share next    =  share × √( (set / cost) / average of (set / cost) )
```

A flower kind spreads when it sets more seed for what it costs than the average kind does. A new kind is an old one with a small random change. Nothing in either line names a goal.

**Where joining wasn’t simple:**

- **Eating multiplies two populations.** Food eaten depends on both, so the day is split into eight turns and the food is counted again after each.
- **Plants shade each other.** Each one’s light depends on all its neighbours, so the bed is gone over four times a year until it settles.
- **Chance events commute only as shares.** A storm that kills a share of the animals can come before or after another. One that kills a fixed number can’t.
- **The two solvers aren’t joined.** The meadow uses fixed kinds of plant. Evolved flowers don’t grow in it yet.
- **Hunting is written and joined, but fails.** Hunters appear and then die out.

Several constants here are guesses, including the 0.35, the 1.7 and the 0.02.

#### Emergence and findings

| What came out | Emergent, or set by us? | How sure |
| --- | --- | --- |
| Less clover across the meadow once a pond is added, 1,138 plants to 455 | Emergent | Average of three gardens, with estimated inputs |
| Plants on the wet rim that flower in August, as a race of their own | Emergent. We set the mowing date, which gives late flowers a safe place | Dates depend on a guessed pace of change |
| Flower visitors between 30 and 620 mg | Emergent, in 11 of 12 runs | A honeybee weighs about 100 mg |
| How deep the flower is | Emergent, and mostly chance | It differs from run to run |
| Bill and flower matching to 0.4 mm | Partly set by us, since the touch law rewards a close fit | Shows that the law works, not that nature does this |
| Which plants grow in the meadow | Set by us, as a list of eight kinds | Not evidence |

**What we found:**

- **Effects travel through a third party.** The pond thinned clover far from the water. Its rim flowers drew the bees away in late summer, and no law links pond and clover directly.
- **One rule can split a kind in two.** Mowing on one date was enough to pull the rim and the meadow apart in time. About 30 % of the rim’s seeds still have a meadow father, so the split isn’t complete.
- **Bodies show missing costs.** Grazers of 277 tonnes came from a cost we had left out. We learned more from that than from the runs that looked right.
- **Lasting hunters did not emerge.** Either a law is missing or a guessed amount is wrong, and we don’t know which.

#### The key insight from craft: the haymaker

**The insight.** A meadow is made by its cut. Haymakers mow on a date, and that date decides which plants get to set seed. Without the cut, a meadow turns into wood.

**What it changed.** The cut went in as a force with a date and a place. On the wet rim, where the mower can’t go, a late-flowering race formed by itself. On our flood plain, a run without the hay cut gave willow two fifths of the plain.

**How strong it is.** Partly shown. Both effects came out of runs, but the pace of evolution is guessed and we have no measured meadow to compare with.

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

### Emergence at large: light, sound, time and weather

The emergent results above each belong to one case. The biggest four belong to all of them. Ray tracing, sound that carries through the air, a clock that runs and live weather are usually four separate engines. Here they are four ways of asking one world a question.

|  | What we put in | What came out without being asked for |
| --- | --- | --- |
| **Ray tracing** | A line that meets the nearest thing, and what each surface does to light | Shadows, mirrored sky, bent light under water, colour thrown from leaf to leaf, and shade under trees. None is a separate effect |
| **Sound** | Wind, leaves, rain, the river’s lost power and lightning, each heard from where you stand | Thunder that cracks nearby and rumbles far off, and a river that is silent where it takes in no air |
| **Time** | A date and an hour | Low light, bare trees, snow, spring flowers and a quieter winter wood, all from the same two numbers |
| **Weather** | Sun on land, damp air, and slow rising air at the edge of the box | Fair-weather cloud over warm land by day, and storms that grow, rain, flash and die |

#### Why ray tracing comes free

A world that is already solved has places, surfaces and light. A ray only asks what it meets next. So the tracer needs no list of effects. A place is in shadow because a line toward the sun met a leaf first, and the pond shows a willow because the mirrored line met one. The same grown land gives both the everyday picture and the traced one, with nothing drawn again.

#### Why light and sound commute

**They only read.** Seeing the world doesn’t change it, and neither does hearing it. Two readers of one world can go in any order.

**We tested it.** At one spot in a forest we stepped through six moments, from January to November and from 6 in the morning to 9 at night, with changing wind and rain. One run drew the picture and then listened. The other listened first. All six pictures matched dot for dot, and all six sets of sound readings matched to the last digit (measured).

**The test also found a fault.** On the first try, three of the six sounds differed. The step that brings the season up to date was hidden inside the drawing step, so whoever listened first heard the last moment’s leaves. With the season settled first, the difference was gone. Light and sound commute with each other, but neither commutes with time: the world moves first, and then anyone may read it.

**Air treats them alike.** Over a distance `s`, air takes a share of each colour and of each pitch by the same law:

```text
what is left = what set out × e^(−a s)      a: one per colour or pitch
```

Each colour and each pitch loses only its own share and never turns into another. That makes the losses multiply, so the order of two stretches of air makes no difference. It is also why far hills go pale and far thunder goes dull. After 5 km, the air has left 89 % of a rumble at 63 Hz, and about 1 % of a tone at 1,000 Hz (from published losses).

#### One cause, read twice

The clearest sign of one system is a single cause that shows up in several readings:

- **Bubbles.** Air pulled under by the river turns the water white. The same bubbles, at the same sizes, set its pitch: a bubble of radius `r` metres rings at `3.26 / r` hertz.
- **A lightning stroke.** One stroke lights the land at once, and is heard about 3 seconds later for each kilometre.
- **A gust.** The wind that sways the trees is the wind you hear in their leaves.
- **Leaf fall.** When the leaves drop, more light reaches the ground and the wood grows quieter.
- **Rain with sun.** Following light through a round drop gives a rainbow at 42.1 degrees for red and 40.9 for blue. Textbooks give 42.4 for red and 40.7 for violet. No angle or colour was typed in.

#### Bees decide what the birds get

White-eyes, bulbuls, sparrows and honeybees now visit the 22 cherry trees of our Japan. No rule links a bee to a bird. All four kinds only drink from one shared store of nectar, and each spends its time where the food pays best.

**What emerged.** The number of honeybees sets how many birds come. We changed the bees and touched nothing else:

| Honeybees within reach | Nectar left in a flower at 9 in the morning | White-eyes | Bulbuls | Sparrows |
| --- | --- | --- | --- | --- |
| None | 0.46 mg of sugar | 10.1 | 3.0 | 1.4 |
| 700, as built | 0.21 mg | 6.9 | 1.7 | 0.8 |
| 2,100 | 0.09 mg | 4.2 | 0.9 | 0.4 |

Birds are averages in the whole row of trees. The link runs one way. Birds take under 5 % of the nectar, so the bees hardly notice them. It is the pond and the clover again: an effect that travels through a third party.

**What we compared it with.** Sparrows bite whole flowers off to reach the nectar. The model says they drop 0.15 % of all flowers. A count in a park in Hakodate found 0.19 to 0.49 %, so the model is a little low, and we left it that way.

**What we set by hand.** The biting itself is an input, taken from field reports, so it isn’t emergent. The 700 bees, the number of white-eyes and bulbuls living nearby, and the seconds a bird spends on a flower are guesses. Trust the direction of the result more than its size.

#### What weather and time showed

- **The land starts the storms.** With no land in the box, seven hours gave only light, even rain and no storm. With the island there, the first rain came between 12:00 and 12:30 in every box size we tried (measured).
- **An hour jumped is an hour watched.** Stepping the air through one hour in a single go, or in 120 pieces with a look at each, gave the same air to the last digit. Going back and running it again did too. We repeated both checks for this document.
- **The order is short.** Across seven worlds one order works: season, weather, sunlight, then land, water and plants. The picture and the sound come last, side by side.

Together these make the strongest case for the approach. Nobody joined light to sound, or weather to the clock. Each was joined to the world, and that was enough.

### What the cases don’t show yet

- **The general joint solve is untested,** because it isn’t written. Case 1 suggests that few parts on land need it. Turtle Island’s sea does, and is solved together by a program of its own.
- **Speed on real graphics chips is almost unknown.** Apart from two tablet readings, every time comes from the slow machine.
- **Most limits are still guesses,** including the 5 % and 10 % used to decide whether two parts must be joined.
- **Some solves break their own budget.** One land stage takes 38 s, a valley-carving run 59 s and a common day’s tide round Turtle Island 45 s, against 30 s (slow machine).

### The whole system as pseudocode

This was read from the code as it ran on 23 December 2026, not from its descriptions. It follows the walkable island, which runs from a seed to a picture on the screen. Lines marked `DESIGN ONLY` don’t exist in code. Numbers are the ones in use, and many of them are guesses.

One fact matters before reading it: **the system is still three programs.** The generator makes a world and writes files, the tracer reads those files, and the solver library runs its own parts. They follow the same rules, but the generator’s solvers haven’t been moved onto the library.

#### The top level

```text
run(world, seed):
    land    = keep("grow",    grow_land_and_plants, seed, climate, rock)
    others  = keep("climate", same land under other rain and warmth)
    trees   = keep("scene",   trees, colours, open sky)
    near    = keep("near",    finish_ground, land, others, trees)
    files   = export(near), made small

    scene   = build_boxes(files)          on the viewer's device, about 0.5 s
    repeat for every picture:  draw(scene, eye)

    DESIGN ONLY   the picture tells the generator how fine to grow
    DESIGN ONLY   the tracer's light goes back to the plants

keep(name, make, inputs):
    key = hash(inputs, and the code that make depends on)
    if a stored result has this key:  return it
    result = make(inputs);  store it with the key;  return it
```

#### Generation: the land and its plants

Its state is a set of scattered points. Each holds a height, the water passing through it, its light and its leaf area.

```text
grow_land_and_plants(seed, climate, rock):
    for spacing in 48, 24, 12, 6 metres:              whole to part
        keep every point so far, add random ones between, join into triangles
        rivers already large enough keep their course

        for sea level in 6 steps down, on the first spacing only:
            find_rivers()
        find_rivers()
        settle()

find_rivers():
    repeat until no river changes its course, at most 200 times:
        slope[i]  = min( uplift[i] × hardness[i] / √water[i],  steepest rock can stand )
        height    = lowest way up from the sea, climbing at those slopes
        water     = rain, less what plants use, summed from the top down

settle():                              land, light, plants and water agree
    repeat, at most 60 times:
        height  = river beds from the lowest way up;  creep between them
        light   = 8 positions of the sun, with shade from the hills
        air     = wind and rain over this shape
        crowns  = tallest tree each place can carry
        repeat once or twice:
            light under neighbours -> leaf area -> water used
        water   = summed again from the top down
        stop when every stream point agrees with the last round to 5 %
        otherwise move toward agreement, using the last few rounds

    the island runs this twice: with bare rock and rain, then with plants,
    holding the land still the second time
```

`settle` is a real two-way solve. Water shapes the plants and the plants take water, so the rounds go on until both agree. It uses its own code, not the library’s.

#### Generation: the ground near the viewer

```text
finish_ground(land, others, trees):     a square of 224 m, a height every 0.5 m
    choose the square: on the waterfall, or else on the largest stream
    cut the stream beds: width from the flow, depth from the water's drag
    let gentle streams wander
    shape the fall's lip and the pool's outlet, then its cliff and pool
    run a hundred-year flood over the bed;  lay stones by the storm's force
    soil depth = made from rock − shed by the slope
    replant every tree on soil it can hold to;  then ferns, bushes, grass
    write heights, water, plants, colours, light, climates
```

These steps run in order and are one-way. Later ones don’t change earlier ones.

#### The solver library: parts, ports and joins

```text
Field  = (name, basis, motion or force, unit)
Stage  = (settings, code, stages it reads, checks, run)
Port   = (this part, other part, motion field, force field, relation,
          push-back or "not measured")

run_part(part):
    if a stage needs a partner that isn't being solved with it:  refuse
    for stage in part.stages:
        key    = hash(part, stage, settings, code, keys of the stages it reads)
        value  = stored value with this key, or run the stage and store it
        record the fields, the checks and what was left unsolved
        if a check fails:  print STOP and carry on
    return the declared outputs

join_two(a, b):                         a linear join, solved at once
    load     = (give_a + give_b)⁻¹ (position_b − position_a)
    position = position_a + give_a × load

touch_two(a, b):                        contact
    find pressure ≥ 0 and gap ≥ 0 with pressure × gap = 0
    written and tested, but no part calls it

plan(parts):
    group the parts whose ports need each other
    a group is "joint" unless every push-back is measured and under 5 %
    DESIGN ONLY   run_joint(group), which would solve a whole group
    DESIGN ONLY   comparing basis and unit across a port
    DESIGN ONLY   stopping the run when a check fails
```

Here `give` is how far a side moves for one unit of load.

#### The tracer: one picture

This is the version that runs on a graphics chip. It has two memories: one of places on the land, which outlives the picture, and one of the dots in the last picture.

```text
draw(scene, eye):
    resting = the eye has stood still for 0.35 s
    dots    = as many as fit in 30 ms, or 90 ms when resting with no fall in view

    carry:   move every dot of the last picture to where this eye sees its place
             where two land on one dot, the nearer wins
    choose:  put a dot on the list with the chance given below
    trace:   for each dot on the list, in parallel:  new = look(eye, dot)
             mix new into what the dot already had
    blend:   smooth the dots that have too few looks
    show:    exposure, then the screen's curve

chance of looking again:
    resting, and nothing is known here              always
    moving, and nothing is known;  or falling water every other dot, by turns
    a settled dot, eye moving                       1 / (4 × looks)
    a settled dot, eye resting                      1 / looks, or 3 / looks below 12
    never under 1/64;  at least 1/4 for mirrors while the eye travels
```

#### The tracer: one line of sight

```text
look(eye, dot):
    aim   = the dot, moved by chance over a bell half a dot wide
    time  = any moment within 1/24 s
    share = 1                              what reaches the eye from here on
    seen  = 0

    follow the line, up to 160 events:
        hit = nearest of land, plants, grass, falls, hills, water, sea
        in air:     seen += share × what the haze sends in
                    share *= e^(−3.912 × distance / sight)
        in water:   share *= e^(−a × distance)

        nothing hit    seen += share × sky;  end this line
        water or sea   F = mirror's share
                       go on below with share × (1 − F)
                       keep the mirrored line with share × F, follow it after
        whole fall     mirror or pass, like two flat faces of water
        broken fall, or bubbles
                       remember the veil as a place;  the rest goes through
        dull place     seen += share × light_from(place);  end this line
    return seen

light_from(place):
    name = hash(cube two dots wide, way it faces, wet or dry, sun side)
    slot = the place's entry, or a new one
           if its 8 slots are full, the one unseen for longest is given away
    want = 12 rays, or 48 for falls and bubbles
    if it has fewer than want:        send one ray
    otherwise:                        send one with chance ½ × want / rays
    add each ray to this place, to the one half as wide, and to the one twice as wide
    return the mean of its rays
           under 32 rays, the wider place counts too, as up to 8 rays

one ray from a place:
    light = 0;  share = 1
    repeat:
        look for a random spot on the sun;  if it is free:
            light += share × colour × sunlight × cosine
        turn in a random direction:  back off the face, or through a leaf
        share *= colour;  stop by chance as share falls, and weight the rest up
        go to the next thing hit
        if it is the sky:                       light += share × sky;  stop
        if it is land already known by 16 rays: light += share × its light;  stop
    return light
```

The last test is the chain of bounces from Case 2, cut short: a ray that lands where the answer is already written down needn’t go on.

#### The tracer: mixing and blending

```text
mix(new, old, looks):
    place changed                    old counts as half a look at most
    leaves, or a changing distance   old is kept, as 8 looks at most, while moving
    mirrors and falling water        old counts for a few looks
    colour = (old × looks + new) / (looks + 1);   looks at most 255

blend(dot):
    needed = 4 for still ground, 12 for leaves and grass,
             24 for mirrors and new places, 40 for falling water
    if looks < needed:
        fill the rest from neighbours, by nearness and by their own looks
        only from those about as far away, except among leaves
        along the fall for falling water
        bright neighbours weigh 1 / (1 + brightness)
    the blended picture is shown;  the unblended one is kept

show(light):
    x = light × exposure
    screen = ( x (2.51x + 0.03) / (x (2.43x + 0.59) + 0.14) ) ^ (1/2.2)
```

#### Where the other versions differ

| Version | What it does differently |
| --- | --- |
| The garden page people use today | It draws triangles instead of following rays. Shadows come from a picture taken from the sun, and light under trees was worked out beforehand. It also has weather, seasons, night and sound, which the tracer above lacks |
| The slow, exact tracer | It follows many rays for each dot and stores nothing between pictures unless asked. It adds the size of the pupil, glare in the eye, murky water, water lilies and reeds. It is the check for the fast one |
| The large land solver of Case 1 | It steps through time with eruptions and plates, as in its equations. The island above is solved straight for its settled shape |
| The evolution solver of Case 3 | It runs alone, and nothing it evolves is planted on the walkable island |

In the tracer above only falling water moves. Trees, grass and waves stand still, and the hour is fixed.

## Section 2. Insights from like materials

Two materials are alike when one formula covers both and only the numbers differ. They need not look alike. Bark cracks and skin doesn’t. Hair hangs and a waterfall falls. This section gives two examples of finding such a link and says what each one is worth.

The two links were found in different ways. For bark and skin, the formula came first and predicted something about skin that we then built. For hair and willows, we saw the likeness by eye, and the formula confirmed it and corrected it.

### Example 1: bark and human skin, as one formula

Bark and skin do the same job. Each is a sheet, made from below, that has to keep covering something that grows. So each can be written as **a stack of layers on a growing core**. These four lines are the whole law, for each layer `j` and each direction:

```text
stretch    e_j = l / L_j − 1
renewal    L_j ← (1 − p) L_j + p L_(j−1),   L_0 = l / (1 + e_b)
balance    d/dx ( Σ h_j w_j E e_j ) = hold(u),   |hold| ≤ hold_max
breaking   w_j falls once e_j passes e_break

l      present length              L_j   length the layer rests at
p      share renewed per step      e_b   stretch when laid down
h_j    thickness                   w_j   1 whole, 0 broken
E      stiffness                   u     slip over the layer beneath
hold   grip of the living layer beneath
```

Thickness and wholeness are renewed in the same way as length, and new material arrives whole. Bark and skin differ only in the settings:

| Setting | Bark | Skin |
| --- | --- | --- |
| Layers | 10 | 1 |
| Renewal | Whole layers move outward in turn, and the oldest is shed | A little at a time, all through, in about a day |
| Stretch when laid down | 0 | 0.099 along its tension lines, 0.053 across them |
| Stretch at which it breaks | 0.063 | 0.43 |
| Growth while a layer lasts | The stem grows 2.5 times wider | Almost none |
| Result | It has to crack | It stays whole, and always slightly tight |

**One comparison decides which it is:** the stretch a layer is born with, plus the growth during its life, against the stretch at which it breaks. Bark keeps its old layers while the stem outgrows them. Skin replaces itself before growth can catch up.

#### What we checked

We wrote the four lines as one small program and gave it each set of numbers.

| Check | Result |
| --- | --- |
| Bark settings against our bark solver, on one ring round a trunk | 96 cracks in both, in the same places |
| The same on a limb and on a twig | 64 and 64 cracks, then 41 and 41, in the same places |
| Skin settings against our skin law | Resting stretch 0.0990 and 0.0528 in both, with no cracks |
| Skin with its renewal switched off | It cracks once the core has grown 1.3 times |
| Bark whose layers last through only 6 % of growth | It stays whole. From 7 % it cracks |

The last two rows matter most. Change one number and skin cracks like bark, or bark stays whole like skin.

#### How the link was found

We solved bark first. Its law said that a covering cracks when its rest size stays fixed while the core grows. Read the other way, it predicted that a covering which stays whole must keep renewing its rest size, and must therefore always be slightly stretched. Our skin model had no such stretch.

We added it, and the skin of a closing eyelid improved. The share lying slack outside the fold fell from 35 % to 0.8 % with the eye open, and from 34 % to 1.4 % with it shut. The resting stress came out at 62 and 80 kPa, inside the measured range of 28 to 92. The exact joint form above was written later, for this document.

#### The key insight from craft: the tailor

**The insight.** A tailor reads a pucker as two edges of unequal length that were joined. The cure is to change the length, by cutting or by shrinking with the iron. Pressing the pucker flat cures nothing.

**What it changed.** We stopped smoothing the eyelid’s pleats and measured lengths instead. Rows cut to the length they cover lost their pleats, but the spare length then gathered at the fold. That made rest length something to solve for, which is what the renewal line does. We have no craft on record for bark.

#### What the one formula doesn’t cover

- **Folding.** Slack skin folds. The formula has no bending term, so it can say that skin has gone slack but not what shape it then takes. This is the main missing term.
- **Pressing inward.** A tight sheet on a curved surface presses on what lies under it. Only the skin solver has this.
- **Narrowing.** Skin gets narrower as it’s pulled longer. Bark is written as if it doesn’t.
- **Drying, and pull between directions.** The bark solver has both. We left them out of the joint test.
- **Healing.** Neither solver has it.

The running code is still two solvers. The eyelid still puckers at its outer corner and opens small holes halfway through a blink. In a place where skin carries weight, the new stretch made the pressure ten times too high, so it is left out there. We suspect a missing layer that holds the skin down.

### Example 2: cloth, hair, willows and waterfalls

All four are long, thin things that gravity pulls into shape. For a line of weight `μ g` per metre that moves along itself at speed `v`, one balance covers them:

```text
d/ds [ (T − μ v²) t + Q n ] + μ g = 0

s      distance along the line
t, n   directions along and across it
T      tension
Q      sideways force from bending, set by the stiffness B
```

| Material | What moves | What resists | What the balance becomes |
| --- | --- | --- | --- |
| Hair, willow, grass, vine | Nothing, once it hangs | Tension and bending | A hanging, bending rod |
| Cloth | Nothing, once it hangs | Tension and bending, per metre of width | The same, for each strip of cloth |
| Waterfall | Water, along its own path | Nothing | The path of a thrown stone |

For the three that hang, one length does most of the work: the **bending length**, `(B / weight per metre)^(1/3)`. It is roughly how far the thing can hold itself out before gravity wins. What counts is how many bending lengths long it is.

| Material | Length | Bending length | Ratio | How it behaves |
| --- | --- | --- | --- | --- |
| Hair | 30 cm | 4.1 cm | 7.3 | Hangs |
| Grass blade | 45 cm | 8.2 cm | 5.5 | Arches over |
| Willow branch, several years old | 6 m | 76 cm | 7.9 | Hangs like hair |
| Willow shoot, one year old | 1.5 m | 120 cm | 1.3 | Stands |
| Wool cloth | Any | 1.5 to 1.7 cm | Large in most garments | Drapes |

An upright rod can’t stand at all past a ratio of 1.99.

#### What we checked

- **Hair and plants share one piece of code.** Over 800 locks of hair, the shared code gave exactly the same shapes as the old one.
- **Solving a few strands is enough.** With 9 solved and the rest filled in, the error is 0.04 % for hair, 0.06 % for grass and about 1.6 % for a vine, and the work runs 20 to 30 times faster. A young willow shoot is off by 7.4 %, because near a ratio of 2 a small change makes it stand or fall.
- **Falling water fits the balance.** With no tension and no stiffness, a free-fall path satisfies the equation, by hand and in numbers.
- **Filling in works less well for water.** With 9 solved lines a river’s depth is off by 8.8 %, and with 17 by 5 %. Water has no root and no stiffness, neighbours share one level, and none of it may be lost. Its lines have to be solved together.

#### How the link was found

Here the eye came first. A willow looks like hair, so we asked whether hair’s solver would carry over. The formula said yes and then corrected us twice. A willow’s first-year shoot isn’t like hair at all, and only branches several years old are. Hair’s own bending length was also 4.1 cm, where we had used 5.

The step to cloth and water came last, while writing this document. The cloth uses the same bending length, but its code isn’t joined to the strand code. The waterfall has the balance on paper only.

#### The key insight from craft

- **Cloth, from the tailor.** Cut the edge to the path it has to lie on. The lowest back row of a coat was 6 mm longer than that path, and it rippled. Recut to length, the ripple went, and the worst stretch there fell from 3.0 % to 1.9 %.
- **Hair, from the stylist.** To move a lock, give it something to rest on, and never turn its root. The root’s direction became a fixed condition in the solver.
- **Willows, from the arborist.** Pruning doesn’t make a tree weep. The habit belongs to the variety, which doesn’t turn its shoots back up. With the two upward-turning causes removed, 52 % of our tree’s shoots hang. With both put back, 1 % do.
- **Waterfalls, from dam engineers.** A fall’s rhythm most likely starts at its lip. Our strands of water came from eleven fixed waves and looked like a comb. In a trial copy they now start where the river parts round the stones at the lip. The version in use hasn’t been changed.

#### What the one formula doesn’t cover

It describes free hanging and falling. Wind, contact between strands, cloth pulled in two directions at once, and spray all need terms of their own. No single program runs all four materials.

### Both examples against the six claims

| Claim | Bark and skin | Cloth, hair, willows and waterfalls |
| --- | --- | --- |
| **1. Physics is easy to compose** | **Partly.** One small program does both. The full solvers aren’t joined. | **Partly.** Hair and plants share code. Cloth and water share only the formula. |
| **2. The order test says how to join** | **Not shown.** We haven’t swapped growth, renewal and breaking. | **Not shown.** We haven’t run the test here. |
| **3. Structure comes from causes** | **Shown.** Nobody places a crack. Each opens where the stretch passes the limit. | **Partly.** Weeping comes from causes. The fall in use still has fixed waves. |
| **4. A wrong result means a missing cause** | **Shown.** Slack skin pointed to a missing resting stretch. | **Partly.** Comb-like water pointed to the stones at the lip, in a trial copy. |
| **5. It reads and runs like ordinary software** | **Partly.** One law, but still two solvers. | **Partly.** One module serves hair, grass, willow and vine. |
| **6. Much physics is hidden in craft** | **Partly.** The tailor’s pucker led to rest length. Bark has no craft on record. | **Shown** for cloth and willows, with numbers before and after. |

The practical gain is a question to ask of any new material: which of our formulas already covers it, and with what numbers? If one does, its solver, its checks and its known faults come with it.

## Other applications and generalizability

### What has been shown to carry over

These come from our own runs:

| What carried over | From | To |
| --- | --- | --- |
| The land solver, with only its causes changed | An isle in a map 120 km wide | Japan in a map 2,200 km wide |
| The swap test | Rock and water | Plants, animals and the working of one body |
| Reading a bad result as a missing cause | A missing mountain | An animal of 277 tonnes |
| The split between what is there and what a viewer sees | A lily pond | A view over a whole landscape |
| The exact tracer | A river mouth | A lily pond, once murk and ripples were added |

Two limits apply. The same people built all of these, and nobody else has tried the method. The cases are also alike in kind: slow change, mostly smooth, seen from outside.

### Where it could be used, untested

| Use | Why it might fit | What stands in the way |
| --- | --- | --- |
| Worlds for games and film | A small seed, and a reason for every hill | Speed on real graphics chips |
| Teaching how landscapes and habitats work | Each cause can be switched off to see what it did | Little. This is the nearest use |
| Asking “what if” about a river, a garden or a habitat | A new cause can be added without new code | Errors are too large to decide anything by |
| Test pictures for robots and cameras | The true shape and light behind every picture are known | No comparison with real photos yet |
| Joining engines that already exist | The port is a common language | The adapters aren’t written |

It shouldn’t be used to judge floods, slopes, buildings or anything else where a wrong answer can hurt someone. The isle’s slopes come out less than half as steep as the real ones.

### What a new subject has to supply

1. **Its state,** as amounts of patterns. A plain grid counts.
2. **Its laws, with constants from measurements.** Each constant is marked as measured, inferred or guessed.
3. **Its ports.** For each neighbour, name the motion and the force that cross.
4. **Its causes,** and a start that is as plain as possible.
5. **What it must keep constant,** such as rock, energy or light.
6. **A measurement kept aside** that no solver has seen.

Then run the swap test on every pair that meets.

**When it is a poor fit:** the laws aren’t known, everything pushes back on everything at once, sudden breaks and contact decide the outcome, or an answer is needed in a fraction of a second.

## Best practices

These are all our working rules, condensed. An example follows where this document has one. Limitations says where we fall short of them.

**If you remember only four:** study the craft before the physics, find the hidden symmetry before you optimise, look for the missing cause before you tune, and measure before you claim.

### Model: decide what to solve

| Practice | What to do |
| --- | --- |
| **Start with the craft** | Read how skilled people really do it, and what beginners get wrong. Moss gardeners named the causes that keep moss alive. |
| **Follow the lines** | A form already shows its structure in its lines: grain, contour, fold, flow and growth. Trace them first, and lay the model along them. A coat’s back edge stopped rippling once it was cut to the path it lies on. |
| **Read growth and making together** | How a thing grows and how a maker shapes it often follow one rule: large forms first, then planes, then detail. Where the two disagree, suspect an input. |
| **Build from the material** | Set the material, the structure and the forces, and let the shape follow. Never start from the shape you want. |
| **Write every material in the shared basis** | Say what it does to each pattern by itself, without mixing patterns or adding a private time or length. Bark’s crack width still breaks this rule. |
| **Give each piece its own material settings** | Direction, layers and the way it gets its shape come before any solver setting. |
| **Reduce the free parameters** | Derive every value the model can supply. If one still seems free, look for the relation that sets it. A value typed in by hand is a failure. Bark and skin came down to one comparison: stretch at birth plus growth, against the stretch at which it breaks. |
| **Label every assumption** | Mark each one measured, inferred or guessed. Do the same for an algorithm you borrow, before you use it. |
| **Work backwards too** | Ask which inputs and forces would produce the result you hope for. A difference from yours is a clue to a wrong input, and never a target to fit. |
| **Start bland when you look for new physics** | Begin smooth, ask which pattern grows fastest, and treat the starting state and the speed of switching on as inputs. |
| **Begin pictures with the eye** | Study how human sight handles the problem before changing the renderer. The lily pond began this way. |
| **Paint nothing** | Use no noise for looks. Every colour and pattern has a measured source or a solved cause. Eleven fixed waves made our waterfall look like a comb. |

### Solve: make it small, then make it fast

| Practice | What to do |
| --- | --- |
| **Find the hidden symmetries** | Look for what can change without changing the answer: mirror, shift, turn, scale, order, or one fact written twice. Solve only the part that is left, and use each symmetry as a check. One solver stated a constraint three times and failed. Stated once, it solved in 2.3 seconds. |
| **Correct a symmetry that almost holds** | If a law fits everywhere but one place, don’t drop it or add a special case. A term is missing, so find it. |
| **Treat a slow solve as a wrong model** | Look first for an unused symmetry, then for a missing link between parts. Only then tune. |
| **Solve linked parts together** | Run one side first only if the push-back is measured under 5 %. White water came right once its three parts were solved as one. |
| **Cut only at a port** | Each direction takes a motion or a force from the far side, never both and never neither. Energy must balance across the cut, and the cut answer must match the whole one. |
| **Keep one chain for everything that moves** | Anything the chain can work out is an output. Each link added must leave fewer unknowns. An animation is a solved path through time, and its keyframes are samples of it. |
| **Try it in 2D first** | Say what the flat version can’t show, measure that difference, and use 3D only for it. |
| **Add to what has settled** | Keep the finished lower layer, build the new one on it, and solve both again only if a check asks for it. |
| **Write heavy code in a fast language from the start** | Don’t write a slow version to port later. Keep a slow one only as a reference. |
| **Cache every stage from the first version** | Changing one stage must not rebuild the ones before it. Everything a stage depends on goes into its key. |
| **Set limits before you run** | Ours are 2 minutes for any job, 30 seconds and 512 MB for a stage, and 1 MB for a stored file. Past a limit, rethink the model. |

### Verify: find out whether it is true

| Practice | What to do |
| --- | --- |
| **Compare with reality last** | Photos and measurements check a result and never enter the solve. Growers’ leaf sizes were kept out of the lily build, so their agreement means something. |
| **Compare through the same view** | Read a photo through the renderer’s own camera and light, and say what that view can’t show. Fitting is the last resort, and needs approval. |
| **Give every join its own limits** | Say what is checked, where it warns, where it fails, and where each number came from. A failure names the join. |
| **Test the order** | Run A then B, then B then A. On the isle, 96 of 148 pairs can run in any order. |
| **Find the cause, and don’t patch** | Reread the craft and check every input against its source first. Then check the material, then the shape, and the solver last. Tuning moved Japan by a point, and the missing Izu arc made its mountains. |
| **Read a pucker as a message** | A fold, dart or sawtooth means two edges of different length were joined. Measure both before you smooth anything. The eyelid’s pleats came from this. |
| **Stop when the last join needs a clever fix** | If a nearly finished model needs a patch to close, two parts are probably one, or an input should be an output. |
| **Never bend a rule silently** | Name the bend, make it possible to switch off, and measure its error. That is how we know one pool is 9 % too bright. |
| **Probe with one small change** | If everything moves, you have found a global link. If nothing moves, that value doesn’t matter there. |
| **End every sweep with a finding** | Say what each setting changed, which did nothing, and what that pattern hints at. |
| **Look at plain outlines before finished pictures** | Shading hides what an outline shows. Give each part a flat colour first, so that parts can be told apart. |
| **Check the worst spot, and keep an exact reference** | The tracer’s average was within 4 % and hid the bright pool. |

### Organise: keep many parts one system

| Practice | What to do |
| --- | --- |
| **Keep one shared model** | Everyone builds on the same current best. A change is proposed with its measurements, replaces it only if it is better overall, and the old one is kept. |
| **Keep one library of solvers** | A part supplies its unknowns, ports and symmetries. A private copy of a solver is a failure. |
| **Change the design before the code** | Check each change against the design’s rules. If the design itself must change, change it first and tell everyone affected. |
| **Name one owner for global questions** | The design, the shared model and the limits have one owner. Everything else is settled by the parts it touches. |
| **Pass findings along the chain** | What one part learns goes to every part linked to it, in a log that is only added to. New work starts by reading that log. |
| **Collect the goals first** | Gather the measurements and patterns that define success, and what links them to the model. Use the same ones as the final test. |
| **Log long runs as they go** | Record progress, the largest error and memory at each step. A run that stalls should say why. |
| **Know when to stop** | Stop after two rounds with little gain, when the same flaw returns, or after five rounds. Report what each round tried. |
| **Use blocked time** | Work on the relations, the solvers or the reading until the block clears. |
| **Write down what you learned** | Record what failed and why, which checks caught it, and the evidence against your own claim. |

## Limitations

The motivation and the design describe an ideal. This section says how far we are from it, and what the approach can’t do.

### Where it stands today

Purelight is implemented as a solver library. This describes the library as it stood on 23 December 2026. Everything in it is still marked experimental.

#### Built and working

- **The library core:** stages, caching, checks, budgets, ports, and solving both sides of a join together. All 75 of its tests pass.
- **Thirteen part classes** written on it.
- **Exact ports.** We re-ran two of the parts moved onto the library, and both match their original code with zero difference.
- **A register of joins** that lists 19 ports and who sets which value.

#### Designed but not built

- **The general joint solve.** The library can work out which parts must be solved together, but no function then solves them. The code mentions one called `run_joint`, and it doesn’t exist.
- **Shared solvers in use.** A common Newton solver and contact solver are written and tested, but no part calls them. All 13 force solves in the project’s register still use private code.
- **Named bends**: breaking a rule on purpose, with the break declared and its effect measured against a run without it.
- **A live log for long solves**, which would report progress at each step.

**The chains are only partly recorded.** The library knows who owns each input a part reads, and which stages came before it. Earlier links, such as how a material’s constant was derived, are mostly written in notes. The material table is still largely a list of named constants, each with a source, and not the layered materials that the design asks for. Skin, for example, still lacks a fibrous layer, and our model makes its wrinkles 3 to 10 times too far apart.

### It can’t be done fast

A solve is quick: the volcanic isle takes 25 seconds. Finding out what to solve isn’t. Each cause has to be found, written, measured and tested against its neighbours, and a missing one shows only when the result comes out wrong. Japan took five rounds of causes, and it still puts a fifth too much land above the sea.

There is no useful shortcut. Tuning the settings moved Japan’s overlap by one point at most. The cases were quick to write up only because their solvers and laws had been built before.

### You can’t break a rule without breaking the system

The rules hold each other up. A port is only worth trusting if both sides obey it, and a total only if every part keeps its books. So a broken rule doesn’t stay where it was broken. When one constraint was stated three times, the whole solve failed. When one part of white water was corrected without the two it depends on, the picture got worse.

**A rule broken silently breaks the system,** and the result can still look right. This is the worst case, because everything built on it is wrong too, with nothing to say so.

**A declared scaffold is the only safe bend.** The rule is still broken, and the result is still wrong by some amount. The difference is that the break has a name, can be switched off, and has an error that we measured. Our tracer works this way: it takes shortcuts, a slower exact tracer checks it, and we know that one pool comes out 9 % too bright. That is a known fault with a size. It isn’t permission, and the scaffold has to come down or be given an agreed limit before the work counts as finished.

### The survey isn’t closed

Section 1 describes the generator and renderer as a land, a survey and a map. Four parts of that are still an ideal:

- **The map can’t ask for more survey.** The picture doesn’t tell the generator how fine to grow.
- **Not every control point is a cause.** We drew Japan’s trench lines and rows of volcanoes in by hand.
- **The second eye is simple.** Our two-eye picture is a plain average of two views, and real sight does more.
- **The error isn’t printed on every map.** The fast pictures were compared with the exact tracer at a few places only.

### Light, sound, time and weather still run in two programs

The design has one world and many readers. Today there are two programs that read the same grown land:

|  | The everyday page | The ray tracer |
| --- | --- | --- |
| Picture | Triangles, with shadows and stored light added by separate steps | Every line of sight is followed |
| Time | Hour and season run | The hour is fixed, and only falling water moves |
| Weather | Live cloud, rain and lightning | None |
| Sound | Live | None |

So ray tracing hasn’t yet been run together with the other three, and the order test above used the everyday picture. Five more things fall short:

- **Sound isn’t traced.** Each source is heard along a straight line, with losses for distance, air, hills and leaves. There are no echoes. Only thunder and the river carry a full account of what lies between.
- **Some loudness is guessed:** the sea, bare twigs, and the share of the river’s power that turns into sound.
- **Weather needs a push.** Passing fronts come in from the edge of the box, and clouds have no fine billows. In cold air almost every flash reaches the ground, where about 40 % should.
- **Time runs for a day and a year, not for growth.** Grass, flowers, leaves, snow and rivers follow the date. Trees and rock keep the age they were made with. Jumping to an afternoon can also give different weather from living through the morning, because the air is started only two hours earlier.
- **The rainbow is built and checked, but no world uses it yet.**

### Turtle Island’s sea isn’t finished

- **The flood doesn’t fully settle.** With the rivers in flood and a tide running, nine of the twelve hours close. The other three are still open by 17 to 81 %. Without a tide, the flood shifts by about 10 % each half hour.
- **Japan’s once-a-day tide is missing.** The solver knows only the tide that comes twice a day. On Japan’s Pacific coast the once-a-day part is about as large.
- **Only the tide’s height has met a real sea.** That test used a simpler form, not the full solver, whose tide hasn’t run on that coast yet. At one harbour the moon’s part is 3.6 cm too low, and we can’t explain it. We found no measured current to compare with, so currents, waves, rivers and salt are untested.
- **Some inputs are guessed:** the speed and direction of the tidal current offshore, and how deep the surf stirs river water into the sea. The second matters most. It changes the current near shore by 23 to 51 %.
- **The waves don’t feel the current.** They push it, but it doesn’t yet bend or stop them.
- **It isn’t in the walkable world yet.** The picture is a map of the solve.

### Other limits

| Limit | What it means |
| --- | --- |
| Contact | A shared contact solver is written, but no part uses it. Touching and sliding still run on private code |
| Tears, folds and breaks | There is no general rule. Where a flank slides is typed in |
| Joins that push back both ways | The general joint solve isn’t written. Short turns stand in for it, except in Turtle Island’s sea, which has a joint solver of its own |
| One-way links | Many are one-way because we wrote them so. A push-back that nobody measured is counted as none |
| Stored results | A stored result is as good as its key. If something it depends on isn’t in the key, it goes stale and nothing says so |
| Inputs | Many constants are estimates, above all in the meadows |
| Outside tests | It hasn’t been compared with a digital twin, or tried by anyone else |
| Choice of cases | We chose the cases and wrote the laws, so they may favour what composes easily |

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

### Collecting more measurements

Many inputs above are estimates, and a result can’t be firmer than what goes into it. These gaps matter most:

| What to measure | What it would settle |
| --- | --- |
| Food in a flower, and what a body costs to run | Whether the sizes and shapes that evolved can be trusted |
| The pace of change over generations | The dates in the flower and visitor run, not only their order |
| How fast rivers cut and soil creeps, on more islands | Why our valleys are too many and our slopes too gentle |
| What people see at a real pond, with one eye and with two | Whether the eye model matches sight, since no viewer has tested it |
| The push-back at each port | Which joins need solving together, in place of the guessed 5 % and 10 % limits |
| Drawing time on real graphics chips | Whether the tracer is fast enough to use |

**The work:** measure first where a small change in the input moves the result most. Record each value with its error range, and keep some measurements aside that no solver has seen, so there is always a fair test.

### Comparing results with modern digital twins

A **digital twin** is a computer model of one real thing, such as a river basin or a city, kept in step with it by a stream of measurements. We haven’t compared Purelight with one yet. The two use measurements differently:

|  | Digital twin | Purelight |
| --- | --- | --- |
| Starts from | The real thing as measured | A bland start and its causes |
| Uses new measurements to | Correct the model as it runs | Check the result afterwards |
| Should be best at | Matching one place today | Explaining how a place came to be, and making new ones |

**The work:** choose one place that has both a twin and open measurements. Give both models the same inputs, hold back the same measurements, and compare four things:

1. **Error** on the measurements held back.
2. **Inputs needed:** how many numbers each model had to be given.
3. **A change neither has seen,** such as a new lake or a much wetter century.
4. **Time and memory** on the same machine.

We expect the twin to win on the first test, because it is corrected as it goes. The third is the real test of building from causes. If Purelight loses there too, a cause is missing or wrong.

### Writing adapters so physics engines and twins share a language

Physics engines and digital twins each have their own units, grids, time steps and names, so joining two of them usually means custom code for that pair. An **adapter** is a thin layer that translates one engine into the shared language of ports and back. With ten engines, joining every pair takes 45 translators. With a shared language it takes ten adapters.

Each adapter would have to translate five things:

| What differs | What the adapter does |
| --- | --- |
| Units and directions | Converts both, and refuses a value that has no unit |
| Grids | Carries values from one grid to the other without losing mass or energy |
| Time steps | Agrees on the moments when the two sides exchange values |
| What is exchanged | Pairs each motion with its force, so the energy crossing the join can be counted |
| Hidden corrections | Reports when an engine or a twin has adjusted its own state, because that adds or removes energy |

An adapter only translates. If it needs a tuning number to make two engines agree, one of them has a wrong or missing cause.

**The work:** start with two engines that solve the same simple problem, then join a different one to each side of a port. An adapter passes three tests:

1. **Round trip.** A value sent across and back returns unchanged, within a stated error.
2. **Energy balance.** What leaves one side arrives at the other.
3. **Swap.** Replacing one engine with another that solves the same physics changes the result by no more than the two engines differ on their own.

The hard case is an engine that shows only its final positions and hides its forces. It can be compared with others, but it can’t be joined both ways until it reports what it pushes with. None of these adapters is written yet.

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

**When you let things connect, and force them all to agree, you get something greater than the sum of its parts.**

Both halves of that matter. Parts that never meet can only be added up. Parts that meet without having to agree drift apart, and each tells its own story. Once they have to agree, each one limits what the others can do, and a result appears that is in none of them.

| What connected | What came out that no part contains |
| --- | --- |
| Rain and a smooth volcano | A branching network of valleys |
| Waves, wind, rivers and salt round Turtle Island | A sea that parts, passes on both sides and meets again in a seam |
| Two pieces of crust, with rain and volcanoes | The high mountains of central Japan |
| Water, sky, ripples and two eyes | A pond that is blue far out and dark at your feet, with reeds that almost vanish |
| A pond, a meadow and the bees that visit both | Less than half the clover, far from the water, though no law links pond and clover |
| Grass, shade, fallen blades and caught rain | Ground without moss, which no one of them could clear alone |

Nobody drew any of these. Each appeared when the last connection was made, as the time appears on a watch when the last wheel meshes.

### The consequence: physics is easy to compose

If the whole comes from the agreement, nobody has to build the whole. The valleys, the mountains and the blue water don’t have to be put in. All that is left to do is connect the parts and make them agree, and that takes two things:

- **A common language,** so that two parts can be compared at all. That is the one basis.
- **A test of agreement,** which says how two parts have to be joined. That is asking how they commute.

**So physics is essentially easy to compose, if you let each part speak in one basis and ask how it must commute.**

One basis means that every part describes itself in the same form, as amounts of its own patterns, and meets the others through the same pair at a port. Two parts commute when their order makes no difference. Once they share a basis, that is a question you can answer by running A then B, then B then A, and comparing.

The answer says how to put the parts together:

| What the comparison shows | How to compose them |
| --- | --- |
| The order makes no difference | Run them in any order |
| Only one of them affects the other | Run that one first |
| Each affects the other | Solve them together, or take turns short enough that the order stops mattering |

In the landscape, 148 of 148 pairs fell into the first two rows. Moss and the river fell into the third, and short turns brought them back to one answer. The sea round Turtle Island fell into it too, and there one equation carries all the pushes. White water came right once bubbles, surface and bed were written as one layer.

### What agreement gives you

Agreement also shows what is missing. When every part has to fit, a gap is much harder to hide. The mountain that wasn’t there led to the Izu arc, and slack skin led to a resting stretch. The hard work is seldom in the joining. It is in finding what each part really says, and crafts are the best place we have found to look.

It reaches across materials too. Bark’s law, once written in the shared form, turned out to speak for skin.

And it is why the system can be handed on. A person, an AI and a craft can each bring a part that the others don’t have. If all of them connect through the same ports and have to agree, what they build together is more than any of them could have made alone.
