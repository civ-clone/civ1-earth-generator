# Layered Earth maps (prototype, civ-clone/web-renderer#1555)

This is a work in progress, not part of the package. Each tile is described in layers that no rule set owns: base,
relief, cover, rivers and extras (`layers.py`). A rule set's converter then turns those layers into its own terrain
(`to_civ1`).

- `roundtrip.py`: converting Civ1's three Earth maps into layers and back changes nothing.
- `build.py <Standard|Large|Huge>` (the first pass, at the renderer's hex sizes): builds three Civ1-terrain hex maps and writes a preview and stats.
  - Civ5's Earth, every hill kept.
  - Civ5's Earth, hills thinned to 7% of the land.
  - Our square Earth sampled at hex centres (`hexify.py`), with landmasses kept apart.

The Civ5 maps are read from a local Civ5 install (`civ5.py`, `parse.py`). Nothing derived from them is committed, and
the previews and `civ1-hex-*.txt` stay local (`.gitignore`).

Rows follow core-world's `HexOddRTopology`: y = 0 at the top, and odd rows sit half a hex to the right. Civ5 also shifts
its odd rows (`parity.py`), but puts y = 0 at the south, so once flipped its even rows are the shifted ones. `civ5.py`
moves the whole map half a hex left, so each odd row moves one column left on the cylinder and no tile is lost.

- Civ5 plot river bits 1, 2 and 4 put a river on the plot's east, south-east and south-west edges, in Civ5's frame.
  `riverbits.py` checks this: that assignment joins the edges into chains (56 ends, against 205 or more for the others).
  It matches `CvWorldBuilderMapLoader`'s `W_OF_RIVER`, `NW_OF_RIVER` and `NE_OF_RIVER`.
- The Civ1 converter leaves sea ice as ocean. As Arctic it would join the Americas to Eurasia over the pole (`checks.py`).
- `build2.py [Tiny|Small|Standard|Large|Huge]` builds both hex Earths at Civ5's sizes, with all 26 starts placed
  (`hexstarts.py`, measured in hex distance). Our Earth is run through the generator at twice the size, then sampled at
  hex centres. Civ5's capitals come from a Mercator fit to Natural Earth's land (58° S to 71° N, from 168° W).
