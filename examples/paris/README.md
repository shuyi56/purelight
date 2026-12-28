# Miniature France, with Paris and its cathedral

A small model of France in the browser. Paris stands on it 100 times life size: the island in the Seine, its two banks, 2,270 houses,
12 bridges and 2,369 trees, with the cathedral on its own site, built stone by stone after Notre-Dame. You can go inside. Its carved figures
are left out: the niches stand empty and the bands over the doors are plain.

From this folder's parent, run `python3 -m http.server 8000` and open `http://localhost:8000/paris/#paris`. Without `#paris` it opens on
the whole of France. It needs a browser with WebGL 2.

## Sources

"Sources" at the foot of the page lists every source, what was measured and what was guessed. Data under a licence that asks for credit:

- IGN laser survey, BD TOPO and air photos: Licence Ouverte 2.0.
- Trees, parks, pavements and planted beds of the City of Paris, and the lines of the cathedral's bays from © OpenStreetMap
  contributors: Open Database License (ODbL). The files made from them, `trees.json`, `trees.bin.png`, `lawn.webp`, `square.json`,
  `square.webp` and `site.json`, are offered under the same licence.
- Rocks: BRGM geological map through Macrostrat, CC BY 4.0, changed.
- Plants: CORINE Land Cover 2018, European Union, Copernicus Land Monitoring Service, changed.
- Relief: Mapzen terrain tiles (SRTM and other surveys; EU-DEM produced using Copernicus data, European Union), averaged to 1 km.
- Colour from space: NASA Blue Marble Next Generation.
