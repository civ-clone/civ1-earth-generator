"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.earthGeneratorId = exports.civ5EarthGeneratorId = exports.Civ5Earth = exports.Earth = void 0;
const Arctic_1 = require("@civ-clone/base-terrain-arctic/Arctic");
const Desert_1 = require("@civ-clone/base-terrain-desert/Desert");
const EarthMap_1 = require("./EarthMap");
Object.defineProperty(exports, "civ5EarthGeneratorId", { enumerable: true, get: function () { return EarthMap_1.civ5EarthGeneratorId; } });
Object.defineProperty(exports, "earthGeneratorId", { enumerable: true, get: function () { return EarthMap_1.earthGeneratorId; } });
const TerrainConverterRegistry_1 = require("@civ-clone/core-terrain-layers/TerrainConverterRegistry");
const Civ1TerrainConverter_1 = require("./Civ1TerrainConverter");
const LayeredMap_1 = require("@civ-clone/core-terrain-layers/LayeredMap");
const HexEarthMaps_1 = require("./HexEarthMaps");
const Forest_1 = require("@civ-clone/base-terrain-forest/Forest");
const Generator_1 = require("@civ-clone/core-world-generator/Generator");
const EarthMaps_1 = require("./EarthMaps");
const Grassland_1 = require("@civ-clone/base-terrain-grassland/Grassland");
const Hills_1 = require("@civ-clone/base-terrain-hills/Hills");
const Jungle_1 = require("@civ-clone/base-terrain-jungle/Jungle");
const Mountains_1 = require("@civ-clone/base-terrain-mountains/Mountains");
const Ocean_1 = require("@civ-clone/base-terrain-ocean/Ocean");
const Plains_1 = require("@civ-clone/base-terrain-plains/Plains");
const River_1 = require("@civ-clone/base-terrain-river/River");
const Swamp_1 = require("@civ-clone/base-terrain-swamp/Swamp");
const Tundra_1 = require("@civ-clone/base-terrain-tundra/Tundra");
const terrainLookup = {
    A: Arctic_1.default,
    D: Desert_1.default,
    F: Forest_1.default,
    G: Grassland_1.default,
    H: Hills_1.default,
    J: Jungle_1.default,
    M: Mountains_1.default,
    O: Ocean_1.default,
    P: Plains_1.default,
    R: River_1.default,
    S: Swamp_1.default,
    T: Tundra_1.default,
};
/**
 * The Earth, in each size `earthMaps` has on the square grid, and in Civilization V's sizes on the hexagonal grid
 *  (`hexEarthMaps`): the grid is the `topology` or `topologyId` option, as for any `Generator`. A size without a map of
 *  its own gets the original 80 x 50 map on the square grid and the Standard 80 x 52 on the hexagonal grid, so
 *  `width()` and `height()` report the size actually generated.
 *
 * The hexagonal maps are in layers that belong to no rule set (`@civ-clone/core-terrain-layers`): the active
 *  `TerrainConverter` (`TerrainConverterRegistry`) turns them into terrain, or Civilization's (`Civ1TerrainConverter`)
 *  when none is registered. A `Generator` only makes terrain, so any features a converter gives are left out.
 */
class Earth extends Generator_1.default {
    /**
     * What a world made by this generator records (`World#generatorId()`), and which of the Earths it lays out:
     *  `id()` says the same.
     */
    static generatorId() {
        return EarthMap_1.earthGeneratorId;
    }
    constructor(height = 50, width = 80, options = {}, terrainConverterRegistry = TerrainConverterRegistry_1.instance) {
        var _a, _b, _c;
        // A topology from an older core-world may not say its id, so `topologyId` must say it.
        if (options.topology !== undefined &&
            typeof options.topology.id !== 'function' &&
            options.topologyId === undefined) {
            throw new TypeError("Earth: the topology given doesn't say its id, so the 'topologyId' option must.");
        }
        const topologyId = (_c = (_b = (typeof ((_a = options.topology) === null || _a === void 0 ? void 0 : _a.id) === 'function'
            ? options.topology.id()
            : undefined)) !== null && _b !== void 0 ? _b : options.topologyId) !== null && _c !== void 0 ? _c : 'square', generatorId = new.target.generatorId(), map = Earth.mapFor(topologyId, generatorId, width, height), [mapWidth, mapHeight] = 'terrain' in map
            ? [map.width, map.height]
            : [map.map.width, map.map.height];
        // A topology given is used as it is, and can't say its size, so the size asked for must be one the Earth has: one
        //  it falls back from would leave the topology the wrong size for the map.
        if (options.topology !== undefined &&
            (width !== mapWidth || height !== mapHeight)) {
            throw new TypeError(`Earth: a topology is given for ${width} x ${height}, but the Earth there is ${mapWidth} x ${mapHeight}.`);
        }
        super(mapHeight, mapWidth, options);
        this._map = map;
        this._terrainConverterRegistry = terrainConverterRegistry;
    }
    static mapFor(topologyId, generatorId, width, height) {
        if (topologyId === 'hex-odd-r') {
            return (0, HexEarthMaps_1.getHexEarthMap)(generatorId, width, height);
        }
        if (topologyId === 'square' && generatorId === EarthMap_1.earthGeneratorId) {
            return (0, EarthMaps_1.getEarthMap)(width, height);
        }
        throw new TypeError(`Earth: there's no ${generatorId === EarthMap_1.civ5EarthGeneratorId ? "Civilization V's " : ''}Earth ('${generatorId}') on the '${topologyId}' grid.`);
    }
    id() {
        return this.constructor.generatorId();
    }
    async generate() {
        const map = this._map;
        if ('terrain' in map) {
            return Array.from(map.terrain.replace(/\n/g, '')).map((terrainId) => new terrainLookup[terrainId]());
        }
        const topology = this.topology(), converted = this._terrainConverterRegistry.active() === null
            ? new Civ1TerrainConverter_1.default().convert(map.map, (0, LayeredMap_1.decodeLayeredMap)(map.map, topology), topology)
            : this._terrainConverterRegistry.convert(map.map, topology);
        return converted.map(({ terrain }) => terrain);
    }
}
exports.Earth = Earth;
/** Civilization V's Earth, on the hexagonal grid only, in its own sizes (`hexEarthMaps`). */
class Civ5Earth extends Earth {
    static generatorId() {
        return EarthMap_1.civ5EarthGeneratorId;
    }
}
exports.Civ5Earth = Civ5Earth;
exports.default = Earth;
//# sourceMappingURL=Earth.js.map