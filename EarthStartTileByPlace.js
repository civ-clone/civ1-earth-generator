"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EarthStartTileByPlace = exports.spacings = exports.reach = void 0;
const EarthStartPlace_1 = require("@civ-clone/core-world-generator/EarthStartPlace");
const Arctic_1 = require("@civ-clone/base-terrain-arctic/Arctic");
const EarthStartTile_1 = require("./EarthStartTile");
const earthLocation_1 = require("./lib/earthLocation");
/** How far from the place a start is looked for, in steps on the world's grid. */
exports.reach = 6;
/** How far from every other start it's kept, in steps, if it can be: then less, but never on one. */
exports.spacings = [4, 3, 2, 1];
/**
 * A civilization's start on this package's Earths from where it is on the real Earth (`EarthStartPlace`, from
 *  @civ-clone/core-world-generator), for a civilization with no start tile of its own on the map
 *  (`EarthStartTileRegistry`, which works out every start by place on a world together, in order, and remembers them).
 *
 * On each map (`findOn`): the place's override for it, unless that's off the map or on another start; or else the land
 *  nearest the place (`lib/earthLocation`), not Arctic or a polar row, at least 4 steps from every other start, then 3,
 *  2 or 1, within 6 steps: nearest first, then the shortest distance, then the grid's order. No random number is drawn,
 *  so a world always gives the same start. `null` when the world isn't one of the Earths, or there's no land free
 *  within reach.
 */
class EarthStartTileByPlace extends EarthStartTile_1.default {
    /**
     * @param place
     * @param resolve gives this start on a world: the registry's `startTileByPlaceOn`.
     */
    constructor(place, resolve) {
        super(place.civilizationType(), {});
        this._place = place;
        this._resolve = resolve;
    }
    place() {
        return this._place;
    }
    startTileForMapOrNull(world) {
        return this._resolve(this, world);
    }
    /** The start on `world`, kept away from `others`, as described above. */
    findOn(world, others) {
        const topologyId = world.topologyId(), generatorId = world.generatorId(), width = world.width(), height = world.height(), centre = (0, earthLocation_1.default)(topologyId, generatorId, width, height, this._place.latitude(), this._place.longitude());
        if (centre === null) {
            return null;
        }
        const override = this._place.override((0, EarthStartPlace_1.earthMapKey)(topologyId, generatorId, width, height));
        if (override !== null &&
            Number.isInteger(override.x) &&
            Number.isInteger(override.y) &&
            override.x >= 0 &&
            override.x < width &&
            override.y >= 0 &&
            override.y < height &&
            others.every((other) => other.x() !== override.x || other.y() !== override.y)) {
            return world.get(override.x, override.y);
        }
        const topology = world.topology(), candidates = topology
            .area(centre.x, centre.y, exports.reach)
            .map(([x, y], index) => ({
            index,
            steps: topology.steps(centre.x, centre.y, x, y),
            distance: topology.distance(centre.x, centre.y, x, y),
            tile: world.get(x, y),
        }))
            .filter(({ steps, tile }) => steps <= exports.reach &&
            tile.isLand() &&
            // Not the ice: Arctic, or the polar rows.
            !(tile.terrain() instanceof Arctic_1.default) &&
            tile.y() > 0 &&
            tile.y() < height - 1)
            .sort((a, b) => a.steps - b.steps || a.distance - b.distance || a.index - b.index)
            .map(({ tile }) => tile);
        for (const spacing of exports.spacings) {
            const found = candidates.find((tile) => others.every((other) => topology.steps(tile.x(), tile.y(), other.x(), other.y()) >= spacing));
            if (found !== undefined) {
                return found;
            }
        }
        return null;
    }
}
exports.EarthStartTileByPlace = EarthStartTileByPlace;
exports.default = EarthStartTileByPlace;
//# sourceMappingURL=EarthStartTileByPlace.js.map