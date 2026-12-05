# civ1-earth-generator

An Earth map `Generator` using `MAP.PIC` data from the original Civilization.

- **On the square grid,** `Earth` lays out Civilization's own 80 x 50 Earth, or one scaled up to 104 x 65 or
  128 x 80 (`earthMaps`).
- **On the hexagonal grid** (the `topologyId` option `'hex-odd-r'`), `Earth` lays out Civilization's Earth and
  `Civ5Earth` Civilization V's, each in Civilization V's sizes, 56 x 36 to 128 x 80 (`hexEarthMaps`). These maps are
  in layers that belong to no rule set (`@civ-clone/core-terrain-layers`), which the rule set's `TerrainConverter`
  turns into its terrain: `Civ1TerrainConverter`, Civilization's, when none is registered.

A world records which Earth it's on (`World#generatorId()`: `earthGeneratorId`, `civ5EarthGeneratorId`,
`isEarthGeneratorId`), and `EarthStartTileRegistry` has Civilization's 14 civilizations' start tiles on every map (civ1-world-civilizations
registers its own 12, from `tools/earth-maps/world-civilizations-hex.json` on the hexagonal grid).

`tools/earth-maps` has how the maps are made.
