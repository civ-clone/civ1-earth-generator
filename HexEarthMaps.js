"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHexEarthMap = exports.hexEarthMaps = void 0;
const Civ5Earth104x64_1 = require("./Maps/Hex/Civ5Earth104x64");
const Civ5Earth128x80_1 = require("./Maps/Hex/Civ5Earth128x80");
const Civ5Earth56x36_1 = require("./Maps/Hex/Civ5Earth56x36");
const Civ5Earth66x42_1 = require("./Maps/Hex/Civ5Earth66x42");
const Civ5Earth80x52_1 = require("./Maps/Hex/Civ5Earth80x52");
const CivilizationEarth104x64_1 = require("./Maps/Hex/CivilizationEarth104x64");
const CivilizationEarth128x80_1 = require("./Maps/Hex/CivilizationEarth128x80");
const CivilizationEarth56x36_1 = require("./Maps/Hex/CivilizationEarth56x36");
const CivilizationEarth66x42_1 = require("./Maps/Hex/CivilizationEarth66x42");
const CivilizationEarth80x52_1 = require("./Maps/Hex/CivilizationEarth80x52");
/**
 * Every hexagonal Earth, in Civilization V's sizes (Tiny 56 x 36, Small 66 x 42, Standard 80 x 52, Large 104 x 64 and
 *  Huge 128 x 80): Civilization's own Earth, then Civilization V's.
 */
exports.hexEarthMaps = [
    CivilizationEarth56x36_1.default,
    CivilizationEarth66x42_1.default,
    CivilizationEarth80x52_1.default,
    CivilizationEarth104x64_1.default,
    CivilizationEarth128x80_1.default,
    Civ5Earth56x36_1.default,
    Civ5Earth66x42_1.default,
    Civ5Earth80x52_1.default,
    Civ5Earth104x64_1.default,
    Civ5Earth128x80_1.default,
];
/** The hexagonal Earth `generatorId` lays out (`Earth#id()`), for the requested size, or its Standard 80 x 52 when there isn't one. */
const getHexEarthMap = (generatorId, width, height) => {
    var _a;
    const maps = exports.hexEarthMaps.filter((map) => map.generatorId === generatorId);
    if (maps.length === 0) {
        throw new TypeError(`getHexEarthMap: there's no hexagonal Earth for '${generatorId}'.`);
    }
    return ((_a = maps.find((map) => map.map.width === width && map.map.height === height)) !== null && _a !== void 0 ? _a : maps.find((map) => map.map.width === 80 && map.map.height === 52));
};
exports.getHexEarthMap = getHexEarthMap;
exports.default = exports.hexEarthMaps;
//# sourceMappingURL=HexEarthMaps.js.map