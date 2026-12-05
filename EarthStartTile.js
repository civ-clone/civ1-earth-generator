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
     * The start `Tile` on `world`'s map, or `null` when there isn't one. On the square grid, a size without one of its
     *  own falls back to the original 80 x 50 map's. On another grid, where that would be anywhere, there's none, and
     *  none on a world there that isn't on one of the Earths.
     */
    startTileForMapOrNull(world) {
        var _a;
        const topologyId = world.topologyId(), generatorId = world.generatorId();
        if (topologyId !== 'square' && !(0, EarthMap_1.isEarthGeneratorId)(generatorId)) {
            return null;
        }
        const coordinates = (_a = this._startTiles[(0, EarthMap_1.earthMapKey)(topologyId, generatorId, world.width(), world.height())]) !== null && _a !== void 0 ? _a : (topologyId === 'square' ? this.startTile() : undefined);
        return coordinates === undefined
            ? null
            : world.get(coordinates.x, coordinates.y);
    }
    /** The start `Tile` on `world`'s map (`startTileForMapOrNull`), throwing a `TypeError` when there isn't one. */
    startTileForMap(world) {
        const tile = this.startTileForMapOrNull(world);
        if (tile === null) {
            throw new TypeError(`${this.civilizationType().name} has no start tile on the ${world.width()} x ${world.height()} '${world.topologyId()}' map made by '${world.generatorId()}'.`);
        }
        return tile;
    }
}
exports.EarthStartTile = EarthStartTile;
exports.default = EarthStartTile;
//# sourceMappingURL=EarthStartTile.js.map