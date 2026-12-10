"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.instance = exports.EarthStartTileRegistry = void 0;
const EarthStartPlaceRegistry_1 = require("@civ-clone/core-world-generator/EarthStartPlaceRegistry");
const CivilizationStartTileRegistry_1 = require("./CivilizationStartTileRegistry");
const Earth_1 = require("./Earth");
const EarthStartTile_1 = require("./EarthStartTile");
const EarthStartTileByPlace_1 = require("./EarthStartTileByPlace");
/**
 * The start tiles on the Earth: each civilization's registered here, and then, for a civilization with none, its start
 *  by place (`EarthStartPlace`, registered with `earthStartPlaces`, @civ-clone/core-world-generator's), as an
 *  `EarthStartTileByPlace`. With no place registered, it's exactly the start tiles registered.
 */
class EarthStartTileRegistry extends CivilizationStartTileRegistry_1.default {
    constructor(earthStartPlaces = EarthStartPlaceRegistry_1.instance) {
        super();
        this._byPlace = new WeakMap();
        this._earthStartPlaces = earthStartPlaces;
    }
    /** The start tiles registered here, on the Earth. */
    registered() {
        return super
            .entries()
            .filter((startTile) => startTile.mapGenerator() === Earth_1.default);
    }
    /** The start tiles by place, for each civilization registered with a place and no start tile here, in order. */
    byPlace() {
        const registered = this.registered().map((startTile) => startTile.civilizationType()), seen = new Set();
        return this._earthStartPlaces
            .entries()
            .reverse()
            .filter((place) => {
            const CivilizationType = place.civilizationType();
            if (registered.includes(CivilizationType) ||
                seen.has(CivilizationType)) {
                return false;
            }
            seen.add(CivilizationType);
            return true;
        })
            .reverse()
            .map((place) => this.startTileForPlace(place));
    }
    /** Every start tile on the Earth: those registered, then those by place (`byPlace`). */
    entries() {
        return [...this.registered(), ...this.byPlace()];
    }
    getByCivilization(CivilizationType) {
        try {
            return super.getByCivilization(CivilizationType);
        }
        catch (e) {
            const startTile = this.byPlace().find((startTile) => startTile.civilizationType() === CivilizationType);
            if (startTile === undefined) {
                throw e;
            }
            return startTile;
        }
    }
    startTileForPlace(place) {
        let startTile = this._byPlace.get(place);
        if (startTile === undefined) {
            // Kept away from every start tile registered and every start by place before it.
            startTile = new EarthStartTileByPlace_1.default(place, (world) => {
                const byPlace = this.byPlace(), before = byPlace.slice(0, byPlace.indexOf(startTile));
                return [...this.registered(), ...before]
                    .map((other) => other instanceof EarthStartTile_1.default
                    ? other.startTileForMapOrNull(world)
                    : world.topologyId() === 'square'
                        ? other.startTileForMap(world)
                        : null)
                    .filter((tile) => tile !== null);
            });
            this._byPlace.set(place, startTile);
        }
        return startTile;
    }
}
exports.EarthStartTileRegistry = EarthStartTileRegistry;
exports.instance = new EarthStartTileRegistry();
exports.default = EarthStartTileRegistry;
//# sourceMappingURL=EarthStartTileRegistry.js.map