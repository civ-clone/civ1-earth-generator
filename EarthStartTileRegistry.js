"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.instance = exports.EarthStartTileRegistry = void 0;
const EarthStartPlaceRegistry_1 = require("@civ-clone/core-world-generator/EarthStartPlaceRegistry");
const CivilizationStartTileRegistry_1 = require("./CivilizationStartTileRegistry");
const Earth_1 = require("./Earth");
const EarthStartTile_1 = require("./EarthStartTile");
const EarthStartTileByPlace_1 = require("./EarthStartTileByPlace");
const sameEntries = (a, b) => a.length === b.length && a.every((entry, index) => entry === b[index]);
/**
 * The start tiles on the Earth: each civilization's registered here, and then a start by place (`EarthStartPlace`,
 *  registered with `earthStartPlaces`, @civ-clone/core-world-generator's) for each civilization with one, as an
 *  `EarthStartTileByPlace`. A civilization's start by place is used on a map where it has no start tile of its own.
 *  With no place registered, it's exactly the start tiles registered.
 */
class EarthStartTileRegistry extends CivilizationStartTileRegistry_1.default {
    constructor(earthStartPlaces = EarthStartPlaceRegistry_1.instance) {
        super();
        this._byPlace = new WeakMap();
        this._startsByPlace = new WeakMap();
        this._earthStartPlaces = earthStartPlaces;
    }
    /** The start tiles registered here, on the Earth. */
    registered() {
        return super
            .entries()
            .filter((startTile) => startTile.mapGenerator() === Earth_1.default);
    }
    /** The start tiles by place, one for each civilization with a place (the last registered for it), in order. */
    byPlace() {
        const seen = new Set();
        return this._earthStartPlaces
            .entries()
            .reverse()
            .filter((place) => {
            const CivilizationType = place.civilizationType();
            if (seen.has(CivilizationType)) {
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
    /** The civilization's own start tile on `world`, or else its start by place there. */
    getStartTileByCivilizationAndWorld(CivilizationType, world) {
        var _a;
        try {
            return super.getStartTileByCivilizationAndWorld(CivilizationType, world);
        }
        catch (e) {
            const startTile = this.byPlace().find((startTile) => startTile.civilizationType() === CivilizationType), tile = (_a = startTile === null || startTile === void 0 ? void 0 : startTile.startTileForMapOrNull(world)) !== null && _a !== void 0 ? _a : null;
            if (tile === null) {
                throw e;
            }
            return tile;
        }
    }
    /**
     * `startTile`'s start on `world`: none where its civilization has a start tile of its own; otherwise its override,
     *  kept off every start tile registered and every override before it, or else its search, kept away from those and
     *  every start by place searched before it. They're worked out together for a world, once for
     *  each change to either registry.
     */
    startTileByPlaceOn(startTile, world) {
        var _a;
        const registered = this.registered(), byPlace = this.byPlace();
        let starts = this._startsByPlace.get(world);
        if (starts === undefined ||
            !sameEntries(starts.registered, registered) ||
            !sameEntries(starts.byPlace, byPlace)) {
            const own = new Map(), others = [], tiles = new Map();
            registered.forEach((other) => {
                const tile = other instanceof EarthStartTile_1.default
                    ? other.startTileForMapOrNull(world)
                    : world.topologyId() === 'square'
                        ? other.startTileForMap(world)
                        : null;
                if (tile !== null) {
                    if (!own.has(other.civilizationType())) {
                        own.set(other.civilizationType(), tile);
                    }
                    others.push(tile);
                }
            });
            const placed = byPlace.filter((byPlaceStartTile) => !own.has(byPlaceStartTile.civilizationType()));
            // The overrides first, so an earlier place's search never takes a later one's override; then the searches.
            placed.forEach((byPlaceStartTile) => {
                const tile = byPlaceStartTile.overrideOn(world, others);
                if (tile !== null) {
                    others.push(tile);
                    tiles.set(byPlaceStartTile, tile);
                }
            });
            placed
                .filter((byPlaceStartTile) => !tiles.has(byPlaceStartTile))
                .forEach((byPlaceStartTile) => {
                const tile = byPlaceStartTile.searchOn(world, others);
                if (tile !== null) {
                    others.push(tile);
                }
                tiles.set(byPlaceStartTile, tile);
            });
            starts = { registered, byPlace, tiles };
            this._startsByPlace.set(world, starts);
        }
        return (_a = starts.tiles.get(startTile)) !== null && _a !== void 0 ? _a : null;
    }
    startTileForPlace(place) {
        let startTile = this._byPlace.get(place);
        if (startTile === undefined) {
            startTile = new EarthStartTileByPlace_1.default(place, (startTile, world) => this.startTileByPlaceOn(startTile, world));
            this._byPlace.set(place, startTile);
        }
        return startTile;
    }
}
exports.EarthStartTileRegistry = EarthStartTileRegistry;
exports.instance = new EarthStartTileRegistry();
exports.default = EarthStartTileRegistry;
//# sourceMappingURL=EarthStartTileRegistry.js.map