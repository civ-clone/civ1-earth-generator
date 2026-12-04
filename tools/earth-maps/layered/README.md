# Layered Earth maps (prototype, civ-clone/web-renderer#1555)

This is a work in progress, not part of the package. Each tile is described in layers that no rule set owns: base,
relief, cover, rivers and extras (`layers.py`). A rule set's converter then turns those layers into its own terrain
(`to_civ1`).

- `roundtrip.py`: converting Civ1's three Earth maps into layers and back changes nothing.
- `build.py <Standard|Large|Huge>`: builds three Civ1-terrain hex maps and writes a preview and stats.
  - Civ5's Earth, every hill kept.
  - Civ5's Earth, hills thinned to 7% of the land.
  - Our square Earth sampled at hex centres (`hexify.py`), with landmasses kept apart.

The Civ5 maps are read from a local Civ5 install (`civ5.py`, `parse.py`). Nothing derived from them is committed, and
the previews and `civ1-hex-*.txt` stay local (`.gitignore`).

Rows follow core-world's `HexOddRTopology`: y = 0 at the top, and odd rows sit half a hex to the right. Civ5 puts y = 0
at the south, so `civ5.py` flips the rows and moves one polar row to keep its shifted rows odd.
