# Miniature France, with Paris and its cathedral

A small model of France in the browser. Paris stands on it 100 times life size: the island in the Seine, its two banks, 2,270 houses,
12 bridges and 2,378 trees, with the cathedral on its own site, built stone by stone after Notre-Dame. You can go inside, light the candles,
hear the choir and the organ, and climb the west towers. Its robed figures are left out: the niches stand empty and the bands over the doors are
plain. The kings over the doors and the Virgin before the rose are our own carving, with no scan or photograph behind them.

From the top of the repository, run `python3 -m http.server 8000` and open `http://localhost:8000/examples/paris/#paris`. Without `#paris` it opens on
the whole of France. It needs a browser with WebGL 2.
The page's code is in [`core/paris`](../../core/README.md); this folder holds the page and its data.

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
- Weather of past days, `wx-*.bin.png`: [Weather data by Open-Meteo.com](https://open-meteo.com/), from ECMWF, CC BY 4.0, packed smaller here.
- The square, its garden and the streets follow the City of Paris's site plan of December 2024 (Bureau Bas Smets, GRAU, Neufville-Gayet).

## Music

No recordings: every voice, pipe, string and drum is worked out, and so is the nave's echo. The works are old and free of copyright. Their notes come from:

- Editions out of copyright, read from their pages: Lacrimosa and Dies irae (Mozart, 1800 and 1877), Ode to Joy (Beethoven), Dona nobis pacem (Bach, Novello 1908),
  Kommt, ihr Toechter (Bach, Schirmer 1905 and Novello 1911), Bridal Chorus (Wagner, Schirmer 1897), Passacaille (Handel, Preston, about 1810), Violin Concerto
  (Mendelssohn, Schirmer), Greensleeves (Chilesotti 1891).
- Public domain files of the [Mutopia Project](https://www.mutopiaproject.org/): Toccata in D minor and Prelude in C (Bach), Kreutzer Sonata (Beethoven), Prelude (Chopin), Stille Nacht.
- Auld Lang Syne: our own setting of the old tune.
- Under Creative Commons, so these sounds are offered under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) too, changed: `song-hochzeit.mp3` (Mendelssohn, Dubois's
  transcription, typeset by Alexander Brock, Mutopia 2017/10/24-2198, CC BY-SA 4.0); `song-altjahr.mp3` (Bach, typeset by Gérard Gréco, Mutopia 2006/10/12-849, CC BY-SA 2.5);
  `song-freude.mp3` (Bach, typeset by Urs Metzger, Mutopia 2007/11/04-1088, CC BY-SA 3.0); `song-adeste.mp3`, `song-ros.mp3`, `song-hark.mp3`, `song-dulci.mp3` and `song-haupt.mp3` (scores on
  Wikipedia's articles about them, CC BY-SA 4.0). The lists of their notes in `pipes.json` go under the same licence.
