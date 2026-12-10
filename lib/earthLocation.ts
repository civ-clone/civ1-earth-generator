import { civ5Earth, civilizationEarth } from '../Maps/Locations';
import { civ5EarthGeneratorId, earthGeneratorId } from '../EarthMap';
import { Coordinates } from '../CivilizationStartTile';
import { earthMaps } from '../EarthMaps';
import { hexEarthMaps } from '../HexEarthMaps';
import { project } from './projection';

// Rows of hexes are this far apart, in hex widths.
const rowHeight = Math.sqrt(3) / 2;

/** The square whose centre is nearest (`x`, `y`), on a square map `width` wide, `x` and `y` in squares. */
const nearestSquare = (
  x: number,
  y: number,
  width: number,
  height: number
): Coordinates => ({
  x: ((Math.floor(x) % width) + width) % width,
  y: Math.max(0, Math.min(height - 1, Math.floor(y))),
});

/**
 * The hex whose centre is nearest (`x`, `y`), on an odd-r map `width` hexes wide (core-world's `HexOddRTopology`), `x`
 *  and `y` in hex widths: hex (column, row)'s centre is at (column + 0.5, plus 0.5 on an odd row, (row + 0.5) *
 *  sqrt(3) / 2). The short way round east to west, and the first found of two as near.
 */
export const nearestHex = (
  x: number,
  y: number,
  width: number,
  height: number
): Coordinates => {
  const row = Math.floor(y / rowHeight);
  let best: { distance: number; x: number; y: number } | null = null;

  for (let candidateY = row - 1; candidateY <= row + 1; candidateY++) {
    const clampedY = Math.max(0, Math.min(height - 1, candidateY)),
      offset = 0.5 + (clampedY & 1 ? 0.5 : 0);

    for (
      let candidateX = Math.floor(x - offset) - 1;
      candidateX <= Math.floor(x - offset) + 2;
      candidateX++
    ) {
      const dx =
          ((((candidateX + offset - x + width / 2) % width) + width) % width) -
          width / 2,
        dy = (clampedY + 0.5) * rowHeight - y,
        distance = dx * dx + dy * dy;

      if (best === null || distance < best.distance - 1e-9) {
        best = {
          distance,
          x: ((candidateX % width) + width) % width,
          y: clampedY,
        };
      }
    }
  }

  return { x: best!.x, y: best!.y };
};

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
export const locateOnEarthMap = (
  topologyId: string,
  generatorId: string | null,
  width: number,
  height: number,
  latitude: number,
  longitude: number
): Coordinates | null => {
  if (
    topologyId === 'square' &&
    generatorId === earthGeneratorId &&
    earthMaps.some((map) => map.width === width && map.height === height)
  ) {
    const [u, v] = project(civilizationEarth, latitude, longitude);

    return nearestSquare((u * width) / 80, (v * height) / 50, width, height);
  }

  if (
    topologyId !== 'hex-odd-r' ||
    !hexEarthMaps.some(
      (map) =>
        map.generatorId === generatorId &&
        map.map.width === width &&
        map.map.height === height
    )
  ) {
    return null;
  }

  if (generatorId === civ5EarthGeneratorId) {
    const [x, y] = project(
      civ5Earth[`${width}x${height}`],
      latitude,
      longitude
    );

    return nearestHex(x, y, width, height);
  }

  const [u, v] = project(civilizationEarth, latitude, longitude);

  return nearestHex(
    (u * width) / 80,
    ((v * height) / 50) * rowHeight,
    width,
    height
  );
};

export default locateOnEarthMap;
