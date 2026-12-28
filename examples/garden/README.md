# Pure Light

A garden made of light and water, drawn live in the browser. Nothing in it is a painted picture: the ground, trees, water and
sound are worked out from the forces that shape them, and every colour from the light that reaches it.

## Open it

From this folder, run `python3 -m http.server 8000` and open `http://localhost:8000`. A page opened as a plain file cannot read the
lands beside it. Name a land in the address to start there, such as `http://localhost:8000/#watergarden`:
`isle`, `forest`, `grassland`, `wetland`, `watergarden`, `steppe`, `tundra`, `tropics`, `wetvolcano`, `dryvolcano`, `redisle`,
`chalkisle` and `arccoast`.

It needs a browser with WebGL 2 and a real graphics chip. The first opening takes half a minute or more. The whole folder is about
135 MB; a visit loads one land and the shared files.

## What is in it

- `index.html` starts `ui.js` and `world.js`, which loads one land. `view.js` draws, `effects.js` lists what each land has,
  `air.js` and `storm.js` are the weather, `sound.js` the sound.
- `lands/` holds each land's solved ground, plants and climate; `worlds/` the pictures of the lands.
- `church/` is the cathedral in the water garden, built stone by stone after Notre-Dame. Its carved figures are left out: the
  niches stand empty and the bands over the doors are plain.

Lettering: Google Sans and Google Sans Flex, from Google Fonts (SIL Open Font License 1.1). It comes from the internet; offline the
page uses the computer's own font.
