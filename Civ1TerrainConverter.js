"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Civ1TerrainConverter = void 0;
const TerrainConverter_1 = require("@civ-clone/core-terrain-layers/TerrainConverter");
const Layers_1 = require("@civ-clone/core-terrain-layers/Layers");
const Arctic_1 = require("@civ-clone/base-terrain-arctic/Arctic");
const Desert_1 = require("@civ-clone/base-terrain-desert/Desert");
const Forest_1 = require("@civ-clone/base-terrain-forest/Forest");
const Grassland_1 = require("@civ-clone/base-terrain-grassland/Grassland");
const Hills_1 = require("@civ-clone/base-terrain-hills/Hills");
const Jungle_1 = require("@civ-clone/base-terrain-jungle/Jungle");
const LayeredMap_1 = require("@civ-clone/core-terrain-layers/LayeredMap");
const Mountains_1 = require("@civ-clone/base-terrain-mountains/Mountains");
const Ocean_1 = require("@civ-clone/base-terrain-ocean/Ocean");
const Plains_1 = require("@civ-clone/base-terrain-plains/Plains");
const River_1 = require("@civ-clone/base-terrain-river/River");
const Swamp_1 = require("@civ-clone/base-terrain-swamp/Swamp");
const Tundra_1 = require("@civ-clone/base-terrain-tundra/Tundra");
/**
 * A river along an edge has a bank on each side, but Civilization's River is a whole tile, so only one bank becomes
 *  River: the tile whose edge it is in one of these directions, which picks one tile per edge with no gaps along a
 *  river.
 */
const riverBanks = {
    square: ['n', 'e'],
    'staggered-iso': ['ne', 'nw'],
    'hex-odd-r': ['e', 'ne', 'nw'],
};
const bases = {
    grassland: Grassland_1.default,
    plains: Plains_1.default,
    desert: Desert_1.default,
    tundra: Tundra_1.default,
    snow: Arctic_1.default,
};
/**
 * Civilization's terrain for layered tiles, one terrain per tile and no features: mountains, then hills, then what
 *  grows there, then a river on grassland, plains or desert, then the land beneath. Sea ice stays sea, as Arctic it
 *  would join the Americas to Eurasia over the pole.
 *
 * Hills grow little in Civilization, so only the share of land in `hillsKept` stays hills (7% by default, about the
 *  share the original Earth has), the hills with the most mountains and hills around them first; the rest are the
 *  land beneath them.
 */
class Civ1TerrainConverter extends TerrainConverter_1.default {
    constructor(hillsKept = 0.07) {
        super();
        this._hillsKept = hillsKept;
    }
    convert(map, tiles, topology) {
        var _a;
        const banks = (_a = riverBanks[map.topologyId]) !== null && _a !== void 0 ? _a : [], hills = this.hills(map, tiles, topology);
        return tiles.map((tile, index) => ({
            terrain: new (this.terrain(tile, hills.has(index), banks))(),
            features: [],
        }));
    }
    /** The tiles, by index, that stay hills. */
    hills(map, tiles, topology) {
        const land = tiles.filter((tile) => !(0, Layers_1.isWater)(tile)).length, score = (index) => {
            const [x, y] = (0, LayeredMap_1.tileCoordinates)(index, map.width);
            return topology.directions().reduce((total, direction) => {
                const neighbour = topology.neighbour(x, y, direction);
                if (neighbour === null) {
                    return total;
                }
                const [nx, ny] = neighbour, { relief } = tiles[ny * map.width + nx];
                return (total + (relief === 'mountains' ? 3 : relief === 'hills' ? 1 : 0));
            }, 0);
        }, ranked = tiles
            .map((tile, index) => [tile, index])
            .filter(([tile]) => tile.relief === 'hills')
            .map(([, index]) => [index, score(index)])
            .sort(([a, scoreA], [b, scoreB]) => scoreB - scoreA || a - b);
        return new Set(ranked
            .slice(0, Math.round(this._hillsKept * land))
            .map(([index]) => index));
    }
    terrain(tile, keepHills, banks) {
        if ((0, Layers_1.isWater)(tile)) {
            return Ocean_1.default;
        }
        if (tile.relief === 'mountains') {
            return Mountains_1.default;
        }
        if (tile.relief === 'hills' && keepHills) {
            return Hills_1.default;
        }
        if (tile.cover !== 'none') {
            return { forest: Forest_1.default, jungle: Jungle_1.default, marsh: Swamp_1.default }[tile.cover];
        }
        if ((tile.river ||
            tile.riverEdges.some((direction) => banks.includes(direction))) &&
            ['grassland', 'plains', 'desert'].includes(tile.base)) {
            return River_1.default;
        }
        return bases[tile.base];
    }
}
exports.Civ1TerrainConverter = Civ1TerrainConverter;
exports.default = Civ1TerrainConverter;
//# sourceMappingURL=Civ1TerrainConverter.js.map