# Pure Light

A garden made of light and water, drawn live in the browser. Nothing in it is a painted picture: the ground, trees, water and
sound are worked out from the forces that shape them, and every colour from the light that reaches it.

## Open it

From the top of the repository, run `python3 -m http.server 8000` and open `http://localhost:8000/examples/garden/`. A page opened as a plain file cannot read the
lands beside it. Name a land in the address to start there, such as `http://localhost:8000/examples/garden/#watergarden`:
`isle`, `forest`, `grassland`, `wetland`, `watergarden`, `steppe`, `tundra`, `tropics`, `wetvolcano`, `dryvolcano`, `redisle`,
`chalkisle` and `arccoast`.

It needs a browser with WebGL 2 and a real graphics chip. The first opening takes half a minute or more. The whole folder is about
140 MB; a visit loads one land and the shared files.

## What is in it

- `index.html` is the page. Its code is in [`core/garden`](../../core/README.md).
- `lands/` holds each land's solved ground, plants and climate; `worlds/` the pictures of the lands;
  `traced/` two lands laid out for the WebGPU ray tracer.

Lettering: Google Sans and Google Sans Flex, from Google Fonts (SIL Open Font License 1.1). It comes from the internet; offline the
page uses the computer's own font.
