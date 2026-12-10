"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.locateOnEarthMap = exports.nearestHex = void 0;
const Locations_1 = require("../Maps/Locations");
const EarthMap_1 = require("../EarthMap");
const EarthMaps_1 = require("../EarthMaps");
const HexEarthMaps_1 = require("../HexEarthMaps");
const projection_1 = require("./projection");
// Rows of hexes are this far apart, in hex widths.
const rowHeight = Math.sqrt(3) / 2;
/** The square whose centre is nearest (`x`, `y`), on a square map `width` wide, `x` and `y` in squares. */
const nearestSquare = (x, y, width, height) => ({
    x: ((Math.floor(x) % width) + width) % width,
    y: Math.max(0, Math.min(height - 1, Math.floor(y))),
});
/**
 * The hex whose centre is nearest (`x`, `y`), on an odd-r map `width` hexes wide (core-world's `HexOddRTopology`), `x`
 *  and `y` in hex widths: hex (column, row)'s centre is at (column + 0.5, plus 0.5 on an odd row, (row + 0.5) *
 *  sqrt(3) / 2). The short way round east to west, and the first found of two as near.
 */
const nearestHex = (x, y, width, height) => {
    const row = Math.floor(y / rowHeight);
    let best = null;
    for (let candidateY = row - 1; candidateY <= row + 1; candidateY++) {
        const clampedY = Math.max(0, Math.min(height - 1, candidateY)), offset = 0.5 + (clampedY & 1 ? 0.5 : 0);
        for (let candidateX = Math.floor(x - offset) - 1; candidateX <= Math.floor(x - offset) + 2; candidateX++) {
            const dx = ((((candidateX + offset - x + width / 2) % width) + width) % width) -
                width / 2, dy = (clampedY + 0.5) * rowHeight - y, distance = dx * dx + dy * dy;
            if (best === null || distance < best.distance - 1e-9) {
                best = {
                    distance,
                    x: ((candidateX % width) + width) % width,
                    y: clampedY,
                };
            }
        }
    }
    return { x: best.x, y: best.y };
};
exports.nearestHex = nearestHex;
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
const locateOnEarthMap = (topologyId, generatorId, width, height, latitude, longitude) => {
    if (topologyId === 'square' &&
        generatorId === EarthMap_1.earthGeneratorId &&
        EarthMaps_1.earthMaps.some((map) => map.width === width && map.height === height)) {
        const [u, v] = (0, projection_1.project)(Locations_1.civilizationEarth, latitude, longitude);
        return nearestSquare((u * width) / 80, (v * height) / 50, width, height);
    }
    if (topologyId !== 'hex-odd-r' ||
        !HexEarthMaps_1.hexEarthMaps.some((map) => map.generatorId === generatorId &&
            map.map.width === width &&
            map.map.height === height)) {
        return null;
    }
    if (generatorId === EarthMap_1.civ5EarthGeneratorId) {
        const [x, y] = (0, projection_1.project)(Locations_1.civ5Earth[`${width}x${height}`], latitude, longitude);
        return (0, exports.nearestHex)(x, y, width, height);
    }
    const [u, v] = (0, projection_1.project)(Locations_1.civilizationEarth, latitude, longitude);
    return (0, exports.nearestHex)((u * width) / 80, ((v * height) / 50) * rowHeight, width, height);
};
exports.locateOnEarthMap = locateOnEarthMap;
exports.default = exports.locateOnEarthMap;
//# sourceMappingURL=earthLocation.js.map