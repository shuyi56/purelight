# Garden

This is the live garden as one web page: thirteen lands to walk through, with the hour, the season, the weather and the sound all computed as you move. It is the page as it stood on the afternoon of 23 December 2026, with the cherry trees in `arccoast`, and with one change that came after it: every floor plant grows in eight shapes instead of one ([why](../../docs/two-eyes-and-repeats.md)).

## Open it

The page has to be served, because a browser won't let a page opened as a plain file read the lands beside it. From this folder, run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The tab on the left names the land and slides out to change it. You can also name one in the address, such as `http://localhost:8000/#watergarden`.

The lands are `isle`, `forest`, `grassland`, `wetland`, `watergarden`, `steppe`, `tundra`, `tropics`, `wetvolcano`, `dryvolcano`, `redisle`, `chalkisle` and `arccoast`.

It needs a browser with WebGL2 and a real graphics chip to run smoothly.

## What is in it

- `index.html` is the page. It starts `ui.js` and `world.js`, and `world.js` loads one land and then the rest.
- `view.js` draws, `air.js` and `storm.js` are the weather, and `sound.js` is the sound.
- `lands/` holds the solved ground, plants and climate of each land. The files at the top are shared by all of them.
- `checks/floor-shapes.cjs` regrows the lands' floor plants and compares them with the stored ones. `checks/step.cjs` runs the page one frame at a time, for pictures and timings that repeat.

The whole folder is about 78 MB. A visit loads one land, at 4 to 10 MB, and the shared files.

## Known gaps

- **Some finer rock and hill files aren't published.** `arccoast` asks for four of them, and `grassland`, `wetland` and `watergarden` for one each. The lands open without them, and the browser's console shows them as not found.
- **The lettering comes from the internet.** Offline, the page uses the computer's own font.
