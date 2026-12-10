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

## Real places

This package answers @civ-clone/core-world-generator's `EarthLocation` rule for its Earths, on every grid and in every
size (`Rules/EarthLocation`, registered when the package is imported, or with `registerRules`). A plugin asks
`locateOnEarth(world, latitude, longitude)` or `nearestOnEarth(...)` from core-world-generator's `lib/earthLocation`.
Any other world, including a square world of a size with no Earth map of its own, gets `null`. `lib/earthLocation`'s
`locateOnEarthMap` gives the same answer without a world.

The maps are drawn by hand, so each is reached through a warp, a thin-plate spline from longitude and latitude to the
map, written to `Maps/Locations.ts` by `tools/earth-maps/locate.py`:

- **Civilization's Earth**, square and hexagonal: one warp to the original 80 x 50 map, fitted through the ~150 places
  `tools/earth-maps/control.py` pairs with it. Every other size is scaled from that map, as it was made.
- **Civilization V's Earth**: a Mercator projection for each size, refined by matching the map's land with the real
  land, as Civilization V's Earth is drawn freely in places.

A place lands within a square or two of where the map has it. To find land, or the sea off a coast, use
`nearestOnEarth`. `tests/EarthLocation.test.ts` gives how far each map's start tiles are from their capitals, and
where Mount Fuji, Uluru, the Great Barrier Reef, Krakatoa, Kilimanjaro, Old Faithful, Mount Sinai, Mount Kailash and Sri
Pada land on each map.

### Start tiles by place

`EarthStartTileRegistry` also gives a start for a civilization with no start tile of its own on the map, from where a
plugin places it on the real Earth (core-world-generator's `EarthStartPlace`, registered with its
`EarthStartPlaceRegistry`), as an `EarthStartTileByPlace`. On each map, that's the place's override for the map if it
has one, unless it's off the map or on another start. Otherwise it's the land nearest the place within 6 steps, not
Arctic or a polar row, that's at least 4 steps from every other start (then 3, 2 or 1). It looks first on the land joined to
the nearest land (through the ice too), at 4 then 3 steps, preferring there Grassland, Plains or River with room around
it over nearer, poorer land; then across the sea at 4 or 3 steps; and only then 2 or 1 step away, in the same order. Starts by place are worked out
in the order the places were registered, each kept away from those before it, so registering another place can move a
later one. Nothing random is drawn, so a seeded game seats the same. With no place registered, the start tiles are
exactly as registered.
