import { Coordinates } from '../CivilizationStartTile';
/**
 * The hex whose centre is nearest (`x`, `y`), on an odd-r map `width` hexes wide (core-world's `HexOddRTopology`), `x`
 *  and `y` in hex widths: hex (column, row)'s centre is at (column + 0.5, plus 0.5 on an odd row, (row + 0.5) *
 *  sqrt(3) / 2). The short way round east to west, and the first found of two as near.
 */
export declare const nearestHex: (
  x: number,
  y: number,
  width: number,
  height: number
) => Coordinates;
/**
 * Where `latitude` and `longitude` are on this package's Earth map of the grid `topologyId`, made by `generatorId`, and
 *  `width` x `height`: `null` for any other map, a size without a map of its own included (the generator falls back to
 *  another size, so a world that size isn't one of the Earths).
 *
 * - **Civilization's Earth** on the square grid, in every size, and on the hexagonal grid (`'earth'`): through the warp
 *   fitted to the original 80 x 50 map (`Maps/Locations`' `civilizationEarth`), scaled to the map as the larger maps
 *   are scaled from it.
 * - **Civilization V's Earth** (`'earth-civ5'`): through its own warp for each size.
 */
export declare const locateOnEarthMap: (
  topologyId: string,
  generatorId: string | null,
  width: number,
  height: number,
  latitude: number,
  longitude: number
) => Coordinates | null;
export default locateOnEarthMap;
