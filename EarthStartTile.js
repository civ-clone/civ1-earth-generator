"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EarthStartTile = void 0;
const CivilizationStartTile_1 = require("./CivilizationStartTile");
const Earth_1 = require("./Earth");
const EarthMap_1 = require("./EarthMap");
class EarthStartTile extends CivilizationStartTile_1.default {
    constructor(CivilizationType, startTiles) {
        super(CivilizationType, Earth_1.default, startTiles[(0, EarthMap_1.sizeKey)(80, 50)]);
        this._startTiles = startTiles;
    }
    startTiles() {
        return this._startTiles;
    }
    /**
     * The start `Tile` on `world`'s map. On the square grid, a size without one of its own falls back to the original
     *  80 x 50 map's; on another grid, where that would be anywhere, it throws a `TypeError`.
     */
    startTileForMap(world) {
        var _a;
        const topologyId = world.topologyId(), key = (0, EarthMap_1.earthMapKey)(topologyId, world.generatorId(), world.width(), world.height()), coordinates = (_a = this._startTiles[key]) !== null && _a !== void 0 ? _a : (topologyId === 'square' ? this.startTile() : undefined);
        if (coordinates === undefined) {
            throw new TypeError(`${this.civilizationType().name} has no start tile on the Earth's '${key}' map.`);
        }
        return world.get(coordinates.x, coordinates.y);
    }
}
exports.EarthStartTile = EarthStartTile;
exports.default = EarthStartTile;
//# sourceMappingURL=EarthStartTile.js.map