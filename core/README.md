# Core

The code behind the examples. An example is a page and its data; the scripts the page runs are here. Much of the data was
solved beforehand by programs that are not in this repository.

- `garden/`: the engine of the [garden](../examples/garden/README.md). `world.js` picks a land and loads the rest. `view.js` solves and draws it,
  `effects.js` lists what each land has, `air.js`, `storm.js` and `eddies.js` are the weather and the moving water, `sound.js` the sound,
  `ui.js` and `worlds.js` the controls and the choice of lands.
- `tracer/`: the WebGPU ray tracer that the garden can draw with. `core.js` is its door, `scene.js` lays a land out for the graphics chip,
  `eye.js` draws, `light.js` mixes the solved light. The `.json` files are its shaders.
- `paris/`: the engine of [miniature France and Paris](../examples/paris/README.md). `land.js` runs it, `site.js` builds the city, and `church/` the cathedral.

## How a page finds things

Scripts are found from the script that loads them; data is found from the page. So a page may stand in any folder: it keeps its data beside
itself and names the scripts here in its `<script src>`. Serve from the top of the repository, so that both can be reached.

There is no build step. The scripts are plain files, loaded as they are.
