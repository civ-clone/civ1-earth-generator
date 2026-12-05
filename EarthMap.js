"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.earthMapKey = exports.sizeKey = exports.isEarthGeneratorId = exports.earthGeneratorIds = exports.civ5EarthGeneratorId = exports.earthGeneratorId = void 0;
/**
 * What `Earth#id()` says, and so what a world made from it records (`World#generatorId()`): how a rule tells a game on
 *  the Earth, before or after a load.
 */
exports.earthGeneratorId = 'earth';
/** What `Civ5Earth#id()` says: a world on Civilization V's Earth, which is only on the hexagonal grid. */
exports.civ5EarthGeneratorId = 'earth-civ5';
/** Every id a world on one of this package's Earths records. */
exports.earthGeneratorIds = Object.freeze([
    exports.earthGeneratorId,
    exports.civ5EarthGeneratorId,
]);
/** Whether a world that records `generatorId` (`World#generatorId()`) is on one of this package's Earths. */
const isEarthGeneratorId = (generatorId) => generatorId !== null && exports.earthGeneratorIds.includes(generatorId);
exports.isEarthGeneratorId = isEarthGeneratorId;
const sizeKey = (width, height) => `${width}x${height}`;
exports.sizeKey = sizeKey;
/**
 * The key a start tile is kept under for one of the Earth's maps: its size on the square grid (`'80x50'`), and the
 *  grid, which Earth and its size on another (`'hex-odd-r/civilization/80x52'`, `'hex-odd-r/civ5/80x52'`).
 */
const earthMapKey = (topologyId, generatorId, width, height) => topologyId === 'square'
    ? (0, exports.sizeKey)(width, height)
    : `${topologyId}/${generatorId === exports.civ5EarthGeneratorId ? 'civ5' : 'civilization'}/${(0, exports.sizeKey)(width, height)}`;
exports.earthMapKey = earthMapKey;
//# sourceMappingURL=EarthMap.js.map