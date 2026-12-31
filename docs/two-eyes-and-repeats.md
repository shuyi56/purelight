# Two eyes that disagree, and what it means for repeated plants

How the eyes settle two views that differ, why a picture on a screen shows every copy of a plant, and what we did about it in [the garden](../examples/garden/README.md). Written on 23 December 2026. EXPERIMENTAL.

M is measured by the source, I is inferred (our calculation), G is guessed.

**In short.** The eye's own merging rule saves frames in open lands but not in the forest, and it was not kept. What removed the visible copies was growing eight shapes of every floor plant.

## How the eyes settle a disagreement

| The two views | What is seen | Kind, source |
|---|---|---|
| Thin lines up to about 7 arcminutes apart | One line | M [1] |
| Blurred edges | Merge over a wider gap: about 2.5 blurs when very blurred, 5 when sharp; only light-to-dark with light-to-dark | M [2] |
| Lines tilted 10 to 20 degrees apart | One line at the middle angle, or nearer the eye with more contrast | M [3] |
| Unequal contrast | About as strong as the stronger eye alone; 1.15 times when equal. Not the average of the two | M [4] |
| Edges too far apart to merge | Two edges, or the fainter is hidden | M [2] |
| Crossed patterns | Look merged up to about .15 s, then take turns | M, cited in [5] |
| Size won whole by one eye | Up to 8.1 arcminutes across, 95 % of the time; larger areas break into a patchwork | M, cited in [6] |
| A repeating pattern off by over half its spacing | After some seconds it can match the neighbouring copy and jump in depth | M [7] |

Causes of double vision, 160 clinic patients: 94 % two-eye kind (vessel disease 29 % of those, injury 25 %, a hidden squint that gives way 12 %), 6 % one-eye kind [8].

## Why the renderer shows it

1. **One picture for both eyes.** The page draws from one camera, so the two eyes never disagree and there is nothing for them to merge. In life, looking at a leaf 3 m away, only things from about 2.7 to 3.3 m fall inside the 7 arcminutes
   (I, eyes 63 mm apart); copies nearer and farther are doubled or hidden. On the screen every copy is single and clear at once.
2. **One shape a species for the larger floor plants, before the change below.** Counted in the land files: the forest had 2660 male ferns, 713 bilberries, 242 ivies and 175 brambles, and the arc coast 1356 ferns and 1178 sedges, each species one shape,
   turned, and sized within about 15 %. The low flowers' leaves are set by one number a plant.
3. **It is not a repeating tile.** On the picture that raised the question, a gauge for tiling finds no shift that brings the plants back on themselves: .10, where .30 is a fault. The shapes repeat, their places do not.

## The rule tried, and its cost

This rule is not in the garden.

One whole plant in each patch of 8.1 arcminutes, 5.2 dots on a 24-inch 1080 screen at 60 cm. Plants closer together than that merge into one with the same leaf area. Today's page merges by distance only: beyond 3 m, d/3 plants become one.

Triangles of ground plants in view, one view a land:

| | Today | Rule, picture 500 dots tall | Rule, picture 1080 dots tall (counted with the patch 2.16 times smaller) |
|---|---|---|---|
| Grassland | 2.08 M | 1.05 M (-50 %) | 3.06 M (+47 %) |
| Isle | 1.80 M | 1.23 M (-32 %) | 3.14 M (+74 %) |
| Forest | .89 M | .96 M (+7 %) | 1.41 M (+58 %) |

Frame time walking, 720 x 500, software renderer, today and rule by turns over the same steps:

| | Rounds | Today | Rule | Middle ratio (quartiles) |
|---|---|---|---|---|
| Grassland | 6 | 1799 ms | 1445 ms | .85 (.75 to .90) |
| Isle | 5 | 2162 ms | 1868 ms | .88 (.74 to .98) |
| Forest | 6 | 1853 ms | 1905 ms | 1.04 (.77 to 1.23) |

- An earlier run without fixed steps gave .93 (9 rounds), .91 (6) and 1.22 (9).
- With no ground plants at all: grassland 1516 to 801 ms, isle 1758 to 1236, forest 1475 to 1184. So 47, 30 and 20 % of a frame is the most any trick on these plants could save there (4 to 8 frames each).
- Half the dots over the whole picture: isle 1758 to 1301 ms, -26 % (4 frames). Its loss of sharpness was not judged.
- Not timed on a graphics card, and no frame was timed at 1080 tall.

**Picture.** Against all plants drawn, contrast by size, the first run favoured the rule on the isle (today 16 % too strong at 4 dots, rule 2 % too weak). With the order of the pictures swapped that was gone (1 % and 8 % too weak).
In the forest both stay within 5 %. On the grassland the rule was closer in both orders at 8 dots (today 13 and 20 % too strong, rule 1 % too weak and 4 % too strong). One land of three, one view: a hint, not a proof.

A leaf arrangement of its own for each low plant was also tried, with guessed spreads: no clear difference in the one view looked at.

## What was kept: eight shapes of every floor plant

![Five views of floor plants in four lands, one shape a species on the left and eight on the right](images/floor-plants-one-and-eight-shapes.jpg)

On the left, one shape a species. On the right, eight.

Each floor plant now grows in eight shapes by the rule that grew the first one, with seven more seeds: male fern, pendulous sedge, chee grass, soft rush, bilberry, bramble, dewberry, ivy and butterbur. No new number was entered.

| What was checked | Result |
|---|---|
| The rule regrows the shapes stored in the lands | All 29 plants in 7 lands on 23 December, and all 24 in the lands of 28 December, to 1.6 mm at the joints and 2.3 mm at the leaves. Run `examples/garden/checks/floor-shapes.cjs` |
| Neighbours that share a shape | At most 10 %, where before it was all of them |
| A frame in the forest, 17 random places, software renderer | 2.45 s, where before it was 2.39 s (+2.5 %) |
| The slowest single place | +43 %, beside bilberries. The rule that thins near twigs works in steps of 20 % in size, and a shape can fall on either side of one |
| The first frame in the forest | 2.66 s, where before it was 2.36 s |
| Memory on the graphics chip | 14 MB more |

Each shape needs its own map of the sky seen through its leaves. The first try let all eight read the first shape's map, and the ferns came out pale and flat.

## Where the eye's trick does save

- With a headset, a published method blurs one eye and sharpens the other. Its authors work out about half the samples; they did not time it [9].
- In our slow tracer in the browser, blending dots that cannot settle already cut rays a dot from .9 to .7 at the beach and 2.6 to 1.9 at the big fall (our measurement).

## Sources

1. Kulikowski 1978. <https://www.nature.com/articles/275126a0.pdf>
2. Georgeson and Wallis 2014. <https://pmc.ncbi.nlm.nih.gov/articles/PMC4312971>
3. Yehezkel and others 2016. <https://pmc.ncbi.nlm.nih.gov/articles/PMC5180139>
4. Contrast and phase combination in binocular vision. <https://pmc.ncbi.nlm.nih.gov/articles/PMC3000330/>
5. Paffen and others 2011, citing Wolfe 1983 and Liu, Tyler and Schor 1992. <https://pmc.ncbi.nlm.nih.gov/articles/PMC3089734>
6. Paffen and others 2008, citing Blake, O'Shea and Mueller. <https://pmc.ncbi.nlm.nih.gov/articles/PMC2396287>
7. McKee and others 2007, The wallpaper illusion explained. <https://pmc.ncbi.nlm.nih.gov/articles/PMC2365498>
8. Causes of double vision in 160 patients. <https://pmc.ncbi.nlm.nih.gov/articles/PMC8312586>
9. Dichoptic Foveation. <https://arxiv.org/pdf/2609.16385>

Sources were read through a page reader's summaries, not line by line.
