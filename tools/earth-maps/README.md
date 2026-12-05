# Earth maps

`generate.py` scales Civilization's own 80 x 50 Earth (`Maps/Earth80x50.ts`) up to the larger sizes New Game offers,
writes `Maps/Earth104x65.ts` and `Maps/Earth128x80.ts`, and places every civilization's start tile on all three maps.
It needs Python 3 and nothing else.

```sh
cd tools/earth-maps
curl -L -o ne_50m_land.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson
python3 generate.py
cd ../.. && npm run build
```

It also writes `preview.png`: the original map and each new one, with the start tiles marked (Civilization's own in
red, civ1-world-civilizations' in orange).

## How it works

The original map sets the shape and the terrain. Real coastlines only refine the coast.

- `control.py` pairs about 150 tiles of the original map with where they are on the real Earth (capes, straits,
  capitals), and `tps.py` fits a smooth warp (a thin-plate spline) through them. Civilization's map is not a regular
  projection: the Pacific is a few tiles wide and Africa reaches further south than South America.
- `land.py` turns [Natural Earth](https://www.naturalearthdata.com/)'s 1:50m land polygons (public domain) into a
  0.1° grid, and `realfield.py` looks up any point of the original map on it through the warp.
- `upscale.py` builds each larger map:
  - **Land:** a smooth version of the original's land, with the real coastline moving the coast by up to a part of a
    tile. Water the original has and the real map doesn't (its lakes, Hudson Bay, Baltic) stays water.
  - **Landmasses stay apart:** each tile belongs to one of the original's landmasses, and land that would join two of
    them (Britain and France) goes back to sea.
  - **Terrain:** from the nearest tile of the original, wobbled with a little smooth noise so the edges between
    regions aren't stretched blocks. Rivers are drawn again as connected lines.
  - **Islands the original leaves out** (`OMISSIONS`: Sri Lanka, New Zealand, Ireland, Sicily...) are shaped from the
    real coastline and moved into open sea if they would touch other land.
- `generate.py` applies hand edits (`OVERRIDES`) on top and writes the maps.
- `starts.py` places the start tiles of all 26 civilizations with an Earth start together on each map: Civilization's
  own 14, and the 12 of civ1-world-civilizations (civ-clone/web-renderer#466). Each starts from its real capital
  (`CAPITALS`), found on the original map through the warp, and moves to a Grassland, Plains or River tile nearby
  that keeps every start at least 5 tiles from every other, so no two capitals share a city tile. It moves little,
  trading a tile or two for good land around the city. The 14 are written
  to `Maps/*.ts`; the 12 to `world-civilizations.json`, which civ1-world-civilizations' start tiles are copied from.
  Placing them together means the 14 are spread out with or without the plugin.

## The hexagonal Earths

`hex/generate_hex.py` writes the Earths on the hexagonal grid (civ-clone/web-renderer#1555) to `Maps/Hex/*.ts`, in
Civilization V's sizes (Tiny 56 x 36, Small 66 x 42, Standard 80 x 52, Large 104 x 64 and Huge 128 x 80), two of each:

- **Civilization's Earth** (`civilization`): the square generator above, run at twice the width, then sampled at the
  centre of each hex (`hexify.py`). Land is where at least half a hex is land, River where a fifth of its land is,
  and land that would join two landmasses goes back to sea, as on the square maps.
- **Civilization V's Earth** (`civ5`): read from Civilization V's own `Earth_*.Civ5Map` files (`parse.py`, `civ5.py`),
  flipped north up and moved half a hex so its rows are core-world's odd-r rows, without losing a tile. It needs
  Civilization V installed (`civ5.MAPS`).

Each is in layers that belong to no rule set (`@civ-clone/core-terrain-layers`): the land or water beneath, hills and
mountains, what grows there, rivers on a tile (Civilization's) and along edges (Civilization V's), and sea ice, oases
and flood plains. A rule set's `TerrainConverter` turns them into its own terrain; `Civ1TerrainConverter` is
Civilization's, and `layers.py`'s `to_civ1` is the same in Python, which the start tiles are placed with.

`hexstarts.py` places all 26 civilizations' starts on each map, as `starts.py` does on the square ones, from their real
capitals (on Civilization V's Earth through its Mercator projection, `civ5.civ5_xy`): at least 5 hexes apart, or 4 on
Civilization V's Tiny Earth, which is too small for more. The Chukchi may start on Tundra or Forest, as Chukotka has no
Grassland, Plains or River near it on Civilization V's larger maps. Civilization's 14 are written to `Maps/Hex/*.ts`, and the 12
of civ1-world-civilizations to `world-civilizations-hex.json`, keyed `hex-odd-r/<generator id>/<width>x<height>` (`earth` or `earth-civ5`).

```sh
cd tools/earth-maps
python3 hex/generate_hex.py            # every size
python3 hex/generate_hex.py Standard   # one
cd ../.. && npm run build
```

It also writes `hex/preview-hex.png`, each map as Civilization has it, with the start tiles marked, and prints how
much of each is land, good land, hills and so on.

The rest of `hex/` checks what the maps are built on: `parity.py` and `checks.py` which of Civilization V's rows are
shifted, `riverbits.py` which edge each of its river bits is, and `roundtrip.py` that the square maps survive being
turned into layers and back.
