# Purelight architecture for software engineers

Purelight is a way to compute how physical things behave when they are joined together. Each thing is described by its measurements and material properties, and a program works out the rest.

**Describe each part in its own words, agree on what passes between the parts, and don’t type in anything the program can work out.**

- [The five rules](#the-five-rules) and [how the pieces fit](#how-the-pieces-fit)
- [Procedural generation](#procedural-generation), with three worked cases and the program as pseudocode
- [One formula, several materials](#one-formula-several-materials)
- [A new subject](#a-new-subject), [best practices](#best-practices), [limitations](#limitations) and [future work](#future-work)

## Why it is built this way

The system is meant to be handed on, to a person or to an AI. Either should be able to read it, extend it and be checked while doing so, without asking what a strange number in the code was for. So everything that matters is written down in the system itself: each part’s laws, where each number came from, and the checks on each result.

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

A constraint is also written once. Stated twice, it gives the solver equations that hold no new facts, and the solve can fail.

### Overlaps are compared

When two parts work out the same quantity by different routes, a check on their shared port compares them, with a warning limit and a failure limit.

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

## Bent rules

You can’t break a rule without breaking the system. Do it silently, and every result built on it is wrong with nothing to say so. The only safe way is to declare it: name the break, make sure it can be switched off, and measure the error it causes. We call that a **bend**. A **scaffold** is a bend that holds something up while the real piece is being built, much like a mock or a feature flag.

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

Our ray tracer draws a landscape by following rays of light. Following every ray in every picture is too slow for a tablet, so while you move it deliberately does less than its contracts promise.

| The full contract | What it does instead | It goes back to full work when |
| --- | --- | --- |
| Compute the light at every place in every picture | Reuses light it already worked out for that place | The place is new, or something else now stands there |
| Follow each ray to its end | Stops at the first ground, wood or stone whose light is already known | That place has fewer than 16 rays behind it |
| Look at every dot in every picture | Rechecks still places only now and then | You stop moving, or the dot shows moving water |
| Show each dot exactly as computed | Blends dots that can’t settle with their neighbours, from sharp to smooth | The dot has enough looks of its own: 4 for still ground, 40 for falling water |

A separate, slow tracer takes none of these shortcuts and is the check for the fast one.

The pattern works for any part:

1. **Keep an exact reference.** Write it separately and let it be slow. If the fast version is the only one, nobody can say how wrong it is.
2. **Name the contract you relax.** Relax one at a time where you can, so each error has a cause.
3. **State the error you accept, and measure the worst spot.** An average can hide it.
4. **Write down when it tightens again.** The condition must be something the code can test, such as a count of looks.
5. **Keep the approximation out of the stored data.** The tracer blends only the picture it shows. The stored picture stays unblended, so blur never builds up.

The reference needs checking too, so the two are written independently.

## When something won’t agree

Look for the cause in this order:

1. An input that is wrong, or was never checked against its source.
2. The same quantity entered twice.
3. A missing constraint, or a missing piece such as a layer of material.
4. Two parts solved separately that are really one.

## Procedural generation

This section applies the design to one use: growing worlds from rules.

### The idea: grow a land, survey it, draw its map

**The generator makes the territory. The renderer makes the map.** Between them stands a surveyor, who takes sights across the land with light and carries them to a camera or an eye.

```text
territory = generate(seed, causes, laws)   the land itself
survey    = sight(territory, light)        the light at each place
map       = project(survey, camera)        the flat picture, to scale
seen      = read(map, eye)                 what a person sees in it
```

Three rules follow for the software:

1. **The map never changes the land.** If a picture looks wrong, either the survey is wrong or the land is. Nobody retouches the sheet.
2. **One land has many maps.** A new camera, a second eye or another hour needs a new survey or a new sheet, and never a new land.
3. **The map may ask for more survey.** The view can say where finer detail is needed. The laws alone decide what is found there.

### The seed, the causes and the laws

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

1. **Only the seed and the causes are kept.** Everything else is cache. Delete it and it grows back the same. Anything random inside a solver must be fixed, or counted as part of the seed.
2. **A new world is a new seed or a new cause, never new code.** The volcanic isle and Japan run on the same land solver with different causes.
3. **Constraints compose.** Adding one is adding a part with ports. If its effect commutes with the others, meaning the order makes no difference, it can go in anywhere. If not, the order or a joint solve is part of the design.
4. **Structure comes from the solve.** The start is bland on purpose. If a valley or a pattern had to be typed in, a cause is missing.

A generator is then built in the same order every time:

1. Start bland, with the least that nothing else can decide.
2. Add one cause and solve.
3. Swap its order with the causes it touches, and measure the difference.
4. Compare with the real thing, only now.
5. Read the gap as the next missing cause, and go back to step 2.

### The generator and the tracer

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

Two rules keep the coupling honest. Finer detail must average back to the coarser version, or the world changes as you walk toward it. And looking never changes the world: a viewer decides how finely it is worked out, not what is there.

**Where the idea stops.** Light describes the world, but it doesn’t cause all of it. Rock, rain, roots and plates act in the dark. They stay in the generator as causes, and light is how we judge the result.

**What exists today.** The coupling is partial. Plants do grow by light, and the tracer reads the grown world. But the growth uses its own simpler model of light, which leaves out what the water mirrors upward. The picture doesn’t yet tell the generator how fine to grow, and the loop between them isn’t solved as one.

### Parts as software

#### Type checks

A number in a physics program usually carries no meaning. Here it carries three things:

```text
Field(basis, kind, unit)        kind is "motion" or "force"

motion × force = work           allowed at a port
motion × motion                 no meaning at a port
```

That turns some physics mistakes into type errors, which can be caught before anything is solved. The library checks the kind today. It records the basis and the unit but doesn’t compare them yet, so a wrong unit still gets through.

#### Modularity

A part knows its own physics and its ports, and nothing about what is on the other side. The volcanic isle and Japan share one land solver, and only the causes differ. A change also stays local. Each stage is stored under a key made from its settings, its code and the stages before it, so changing one stage never rebuilds the ones before it.

#### Parallel physics

Commuting is also a rule for parallel work. If A then B gives the same result as B then A, neither needs to wait for the other’s result. Their changes can be worked out side by side and combined.

The library doesn’t use this yet: it runs one stage after another. What does run in parallel is simpler, such as independent rays and separate pieces of cloth.

#### Joining parts: the swap test

An **operator** is a step that takes a state and returns a new one. Composing physics means applying one after another:

```text
state after one step  =  creep( cut( build( state )))
A and B commute when     A(B(state)) = B(A(state))
```

The gap between the two sides of the second line is what the swap test measures. When the gap is small, taking shorter turns shrinks it further. [Case 1](#the-equations) works this out with numbers.

What the comparison shows decides how two parts are joined:

| What the comparison shows | How to join them |
| --- | --- |
| The order makes no difference | Run them in any order |
| Only one of them affects the other | Run that one first |
| Each affects the other | Solve them together, or take turns short enough that the order stops mattering |

### The shared basis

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

#### Light in the shared basis

- **Light adds.** Each source can be solved alone, and the results are summed.
- **The size of a dot splits the patterns in two.** Patterns broader than one dot of the picture have to be drawn. Of finer ones only the average counts. It must be taken on the light itself, before the eye or the screen bends it.
- **One reader works both ways.** The renderer turns amounts into a picture. Run backwards, the same step turns a picture into amounts, so a photo can be compared with a result pattern by pattern. Patterns the camera can’t see are reported as blind spots.
- **Hard shadows need many patterns,** so the tracer follows a ray to the sun instead.

### Case 1: Turtle Island, a volcanic isle and Japan

#### How Turtle Island is solved

Turtle Island is small enough to walk across, with a waterfall, a sand spit and several rivers.

One equation moves its sea. Waves, wind, tide, rivers, salt, the height of the water and the ocean outside all push on the same current.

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

“Carried across” is the motion that the current itself brings over the loop. The turning of the water round a loop can only change by what pushes along the way. This is the circulation law of Kelvin (1869) and Bjerknes (1898). It is used twice: once to solve, because the loop round the island fixes how much water passes on each side, and once to check, because every other loop has to balance too. A loop that doesn’t balance says that a push was left out.

The pushes are solved together. Each depends on the current that the others make, so solving them one by one and adding the results gives a different answer.

#### How a volcanic isle is grown

This is another isle, and a much bigger one. It starts as a smooth cone with no valleys and no noise. Each step of 10,000 years does the same few things in turn: lava arrives, rain runs downhill and gathers, streams cut and drop their load, soil creeps, and the sea ends it all. The valleys come from the water finding its own way.

| Constraint added | What it does | How it joins | Highest point |
| --- | --- | --- | --- |
| Rain on a finished cone | Cuts valleys from the centre out | Two-way: water shapes the ground, and the ground steers the water | 1,920 m |
| Eruptions | Builds the cone while rain cuts it | Two-way: lava follows the valleys, and fills them | 2,641 m |
| Slides and a sinking summit | Two flanks fall away and the middle drops | One-way: we set when and where, and the solver finds how much | 1,268 m |

![Four shaded maps: the isle cut by rain alone, with eruptions added, with slides and sinking added, and the real island as a check](images/isle.jpg)

The isle as constraints are added, and the real island it was compared with afterwards.

The full run covers 1.4 million years in 140 steps.

#### How Japan is built by adding constraints

Japan uses the volcanic isle’s solver and the same laws of rain and rock. Only the causes differ. The start is a strip of crust lying level with the sea. With no plates and no volcanoes, almost nothing stays above water.

The lines of the trenches, the plate edges and the distance of the volcanoes behind each trench are **given**, from published maps and measurements. They carry much of the outline. Which parts become land, how high they rise and where the mountains stand are solved.

The constraints are added in this order, each on top of the ones before:

1. Trenches, plate pressure and rain
2. Volcanoes, crust worn from below, a stretched south
3. The Izu arc pushing in from the south
4. Room above the sinking plate, the dent Izu made, a push from the north
5. Deep crust that flows, and thinner crust at the edges

![Six maps: Japan solved with one more group of constraints in each of five maps, with the real coast in red, and the real land](images/japan.jpg)

Japan as constraints are added, one map for each step. The red line is the real coast, drawn on afterwards.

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

The 0.15 is what floating gives for crust of 2,800 kg/m³ on rock of 3,300. The result then goes into the same rain equation as `b`.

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

**The check.** The rock lost by the land must equal the rock received by the sea.

#### The ground cover

Two crafts supply its rules.

- **Landscaping.** Ground is one cover made of layers: grass, low herbs, fallen leaves and shrubs. It closes over the soil and thins gradually toward sand, rock and deep shade. Grass on thin soil is limited by how many of its roots fit, and it starts where the highest storm wash ends. Shrubs are sown with the trees, and light, water and soil decide where they stand.
- **Moss gardening.** Gardeners sweep fallen leaves, pull the grass and keep the trees that shade the moss. So moss is solved against its rivals: leaf fall, grass, and the light through the crowns.

#### The cherry trees

The trees by the stream are Somei-yoshino, grown by an arborist’s rules. They stand on both banks, 9 m apart, with a clear trunk, a few strong limbs and winter pruning. Flowers sit on short spurs that form in a shoot’s second year, and a published law of spring warmth sets the day they open. One tree is grown for 45 years and planted 22 times, turned and scaled, because every Somei-yoshino is a copy of the same tree.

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
- **The fast picture is an approximation.** It stores the light at each place and treats leaves as sending it equally in all directions.
- **Ripples tilt the mirror.** They are built from 360 separate waves that follow the wind.

#### The planting

Growers set each lily under about 0.6 m of water, leave about half the surface open and take out leaves as they yellow. The pond follows them, with one plant every 2.1 m. The open half is what lets the water mirror the sky.

### Case 3: meadows

#### How a meadow is composed

Living things compose in the same way. Plants share light, water and ground. Insects share nectar and carry pollen. Nobody places a species: it stays where it can pay its costs.

**Ecology** runs over years.

![The same meadow in its sixth year, covered in clover without a pond, and more mixed with one](images/meadow-and-pond.jpg)

The same meadow on the same August day, without and with a pond.

**Evolution** runs over generations. New kinds appear as small random changes to old ones. There is no score to aim for: a kind lasts if the food it gathers covers the cost of its body.

![Five stages of a flower and its visitor over 53 million simulated years, and a chart of flower depth and bill length closing on each other](images/flower-and-visitor.png)

An early run of flower and visitor evolving together. The pace of change is a guess.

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

#### The mowing

The hay cut is a force with a date and a place. The date decides which plants get to set seed, and the wet rim of the pond, where the mower can’t go, is left uncut. Without the cut, a meadow turns into wood.

### Light, sound, time and weather

These four read one world. Time moves it first, and then the picture and the sound can be taken in either order, because seeing and hearing change nothing. The order is season, weather, sunlight, then land, water and plants, then picture and sound.

|  | What goes in |
| --- | --- |
| **Light** | A line that meets the nearest thing, and what each surface does to light |
| **Sound** | Wind, leaves, rain, the river’s lost power and lightning, each heard from where you stand |
| **Time** | A date and an hour |
| **Weather** | Sun on land, damp air, and slow rising air at the edge of the box |

**Air treats them alike.** Over a distance `s`, air takes a share of each colour and of each pitch by the same law:

```text
what is left = what set out × e^(−a s)      a: one per colour or pitch
```

Each colour and each pitch loses only its own share and never turns into another.

One cause can be read in several ways:

- **Bubbles.** Air pulled under by the river turns the water white. The same bubbles, at the same sizes, set its pitch: a bubble of radius `r` metres rings at `3.26 / r` hertz.
- **A lightning stroke.** One stroke lights the land at once, and is heard about 3 seconds later for each kilometre.
- **A gust.** The wind that sways the trees is the wind you hear in their leaves.
- **Leaf fall.** When the leaves drop, more light reaches the ground and the wood grows quieter.

**Birds and bees.** White-eyes, bulbuls, sparrows and honeybees visit the cherry trees. They all drink from one shared store of nectar, and each spends its time where the food pays best. The number of bees and birds living nearby, and the seconds a bird spends on a flower, are guesses.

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

## One formula, several materials

Two materials are alike when one formula covers both and only the numbers differ. They need not look alike.

### Bark and human skin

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

#### What the bark and skin formula leaves out

- **Folding.** Slack skin folds. The formula has no bending term, so it can say that skin has gone slack but not what shape it then takes. This is the main missing term.
- **Pressing inward.** A tight sheet on a curved surface presses on what lies under it. Only the skin solver has this.
- **Narrowing.** Skin gets narrower as it’s pulled longer. Bark is written as if it doesn’t.
- **Drying, and pull between directions.** The bark solver has both. The shared formula leaves them out.
- **Healing.** Neither solver has it.

The running code is still two solvers. The eyelid still puckers at its outer corner and opens small holes halfway through a blink. In a place where skin carries weight, the new stretch made the pressure ten times too high, so it is left out there. We suspect a missing layer that holds the skin down.

### Cloth, hair, willows and waterfalls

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

#### What the hanging formula leaves out

It describes free hanging and falling. Wind, contact between strands, cloth pulled in two directions at once, and spray all need terms of their own. No single program runs all four materials.

## A new subject

A new subject has to supply:

1. **Its state,** as amounts of patterns. A plain grid counts.
2. **Its laws, with constants from measurements.** Each constant is marked as measured, inferred or guessed.
3. **Its ports.** For each neighbour, name the motion and the force that cross.
4. **Its causes,** and a start that is as plain as possible.
5. **What it must keep constant,** such as rock, energy or light.
6. **A measurement kept aside** that no solver has seen.

Then run the swap test on every pair that meets.

**When it is a poor fit:** the laws aren’t known, everything pushes back on everything at once, sudden breaks and contact decide the outcome, or an answer is needed in a fraction of a second.

Purelight shouldn’t be used to judge floods, slopes, buildings or anything else where a wrong answer can hurt someone.

## Best practices

**If you remember only four:** study the craft before the physics, find the hidden symmetry before you optimise, look for the missing cause before you tune, and measure before you conclude.

### Model: decide what to solve

| Practice | What to do |
| --- | --- |
| **Start with the craft** | Read how skilled people really do it, and what beginners get wrong. |
| **Follow the lines** | A form already shows its structure in its lines: grain, contour, fold, flow and growth. Trace them first, and lay the model along them. |
| **Read growth and making together** | How a thing grows and how a maker shapes it often follow one rule: large forms first, then planes, then detail. Where the two disagree, suspect an input. |
| **Build from the material** | Set the material, the structure and the forces, and let the shape follow. Never start from the shape you want. |
| **Write every material in the shared basis** | Say what it does to each pattern by itself, without mixing patterns or adding a private time or length. |
| **Give each piece its own material settings** | Direction, layers and the way it gets its shape come before any solver setting. |
| **Reduce the free parameters** | Derive every value the model can supply. If one still seems free, look for the relation that sets it. A value typed in by hand is a failure. |
| **Label every assumption** | Mark each one measured, inferred or guessed. Do the same for an algorithm you borrow, before you use it. |
| **Work backwards too** | Ask which inputs and forces would produce the result you hope for. A difference from yours is a clue to a wrong input, and never a target to fit. |
| **Start bland when you look for new physics** | Begin smooth, ask which pattern grows fastest, and treat the starting state and the speed of switching on as inputs. |
| **Begin pictures with the eye** | Study how human sight handles the problem before changing the renderer. |
| **Paint nothing** | Use no noise for looks. Every colour and pattern has a measured source or a solved cause. |

### Solve: make it small, then make it fast

| Practice | What to do |
| --- | --- |
| **Find the hidden symmetries** | Look for what can change without changing the answer: mirror, shift, turn, scale, order, or one fact written twice. Solve only the part that is left, and use each symmetry as a check. |
| **Correct a symmetry that almost holds** | If a law fits everywhere but one place, don’t drop it or add a special case. A term is missing, so find it. |
| **Treat a slow solve as a wrong model** | Look first for an unused symmetry, then for a missing link between parts. Only then tune. |
| **Solve linked parts together** | Run one side first only if the push-back is measured under 5 %. |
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
| **Compare with reality last** | Photos and measurements check a result and never enter the solve. |
| **Compare through the same view** | Read a photo through the renderer’s own camera and light, and say what that view can’t show. Fitting is the last resort, and needs approval. |
| **Give every join its own limits** | Say what is checked, where it warns, where it fails, and where each number came from. A failure names the join. |
| **Test the order** | Run A then B, then B then A. |
| **Find the cause, and don’t patch** | Reread the craft and check every input against its source first. Then check the material, then the shape, and the solver last. |
| **Read a pucker as a message** | A fold, dart or sawtooth means two edges of different length were joined. Measure both before you smooth anything. |
| **Stop when the last join needs a clever fix** | If a nearly finished model needs a patch to close, two parts are probably one, or an input should be an output. |
| **Never bend a rule silently** | Name the bend, make it possible to switch off, and measure its error. |
| **Probe with one small change** | If everything moves, you have found a global link. If nothing moves, that value doesn’t matter there. |
| **End every sweep with a finding** | Say what each setting changed, which did nothing, and what that pattern hints at. |
| **Look at plain outlines before finished pictures** | Shading hides what an outline shows. Give each part a flat colour first, so that parts can be told apart. |
| **Check the worst spot, and keep an exact reference** | A good average can hide one bad place. |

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
| **Write down what you learned** | Record what failed and why, which checks caught it, and what speaks against your conclusion. |

## Limitations

The library is experimental. This describes it as it stood on 23 December 2026.

### Designed but not built

- **The general joint solve.** The library can work out which parts must be solved together, but no function then solves them. The code mentions one called `run_joint`, and it doesn’t exist.
- **Shared solvers in use.** A common Newton solver and contact solver are written and tested, but no part calls them. All 13 force solves in the project’s register still use private code.
- **Named bends**: breaking a rule on purpose, with the break declared and its effect measured against a run without it.
- **A live log for long solves**, which would report progress at each step.

**The chains are only partly recorded.** The library knows who owns each input a part reads, and which stages came before it. Earlier links, such as how a material’s constant was derived, are mostly written in notes. The material table is still largely a list of named constants, each with a source, and not the layered materials that the design asks for. Skin, for example, still lacks a fibrous layer, and our model makes its wrinkles 3 to 10 times too far apart.

### The generator and the renderer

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

Also:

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

### The cases

- **The volcanic isle** has too many small valleys and too few large ones, and its slopes are less than half as steep as the real ones.
- **Japan** has a fifth too much land, and the plain around Tokyo stands too high. The trench lines and the rows of volcanoes are drawn in by hand.
- **A separate solver that lets a lily evolve** gives it leaves almost three times too wide and flowers that are too small.
- **Hunters** in the meadow appear and then die out. The pace of evolution is guessed.

### Other limits

| Limit | What it means |
| --- | --- |
| Contact | A shared contact solver is written, but no part uses it. Touching and sliding still run on private code |
| Tears, folds and breaks | There is no general rule. Where a flank slides is typed in |
| Joins that push back both ways | The general joint solve isn’t written. Short turns stand in for it, except in Turtle Island’s sea, which has a joint solver of its own |
| One-way links | Many are one-way because we wrote them so. A push-back that nobody measured is counted as none |
| Stored results | A stored result is as good as its key. If something it depends on isn’t in the key, it goes stale and nothing says so |
| The fast tracer | Brightness is within about 4 % of the exact tracer at the two places compared, but the pool under the big waterfall is about 9 % too bright |
| Speed | Drawing time on real graphics chips is almost unknown. Some solves pass the 30 s limit |
| Inputs | Many constants are estimates, above all in the meadows |
| Outside tests | It hasn’t been compared with a digital twin, or tried by anyone else |
| Choice of cases | We chose the cases and wrote the laws, so they may favour what composes easily |

## Future work

- **Solve by shapes and rates.** A part that stays near rest and loses no energy can be written in the form of Schrödinger’s equation, and then solved by its own shapes instead of step by step. Find which parts qualify.
- **Tears, folds and break-up.** Detect where a smooth solve stops working by comparing two grids, add the missing law with a measured size or toughness, and give the new edges ports.
- **More measurements.** Food in a flower and the cost of a body, how fast rivers cut and soil creeps, what people see at a real pond, the push-back at each port, and drawing time on real graphics chips.
- **A comparison with a digital twin,** on one place, with the same inputs and the same measurements held back.
- **Adapters for other physics engines.** Each would translate units, grids, time steps and exchanged forces into ports, and would be tested by a round trip, an energy balance and a swap of engines.
