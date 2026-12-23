"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerCivilizationAllowed = exports.distanceOn = exports.startOn = exports.isEarthMap = exports.tooClose = void 0;
const EarthStartTileRegistry_1 = require("./EarthStartTileRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const CivilizationAllowed_1 = require("@civ-clone/core-world-generator/Rules/CivilizationAllowed");
const EarthMap_1 = require("./EarthMap");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const EarthStartTile_1 = require("./EarthStartTile");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const HexOddRTopology_1 = require("@civ-clone/core-world/HexOddRTopology");
/**
 * How near two civilizations' fixed starts on an Earth map can be before they can't both play there, in Civilization's
 *  own measure of distance (civ1-world's `civ1Distance`): 4 or less, which leaves their capitals working most of the
 *  same squares (civ-clone/web-renderer#2298).
 */
exports.tooClose = 4;
/** Whether `map` is one of Civilization's Earth maps, on either grid. */
const isEarthMap = (map) => map.topologyId === 'square'
    ? map.generatorId === 'earth'
    : map.topologyId === 'hex-odd-r' && (0, EarthMap_1.isEarthGeneratorId)(map.generatorId);
exports.isEarthMap = isEarthMap;
/**
 * `CivilizationType`'s own start on `map`, one of the Earth maps, from the start tiles registered for it there: `null`
 *  where it has none of its own (it starts by place, or anywhere). On the square grid, a size the Earth has no map for
 *  is played on the original 80 x 50 map, so its start there is the one, as `EarthStartTile#startTileForMapOrNull`
 *  has it.
 */
const startOn = (CivilizationType, map, earthStartTileRegistry = EarthStartTileRegistry_1.instance) => {
    var _a;
    const key = (0, EarthMap_1.earthMapKey)(map.topologyId, map.generatorId, map.width, map.height), startTile = earthStartTileRegistry
        .registered()
        .find((startTile) => startTile instanceof EarthStartTile_1.default &&
        startTile.civilizationType() === CivilizationType);
    if (startTile === undefined) {
        return null;
    }
    return ((_a = startTile.startTiles()[key]) !== null && _a !== void 0 ? _a : (map.topologyId === 'square' ? startTile.startTile() : null));
};
exports.startOn = startOn;
/**
 * The distance from `from` to `to` on `map`, as Civilization measures it: the longer axis plus half the shorter, each
 *  the short way round, on the square grid, and the fewest steps on the hexagonal one (civ1-world's `civ1Distance`).
 */
const distanceOn = (map, from, to) => {
    if (map.topologyId === 'hex-odd-r') {
        return new HexOddRTopology_1.default(map.width, map.height).distance(from.x, from.y, to.x, to.y);
    }
    const dx = Math.abs(from.x - to.x), dy = Math.abs(from.y - to.y), x = Math.min(dx, map.width - dx), y = Math.min(dy, map.height - dy);
    return Math.max(x, y) + Math.floor(Math.min(x, y) / 2);
};
exports.distanceOn = distanceOn;
/**
 * On Civilization's Earth maps, a civilization can't play beside one whose fixed start there is `tooClose` to its own,
 *  where at least one of the two is one of `civilizations`, those an add-on brought. It works both ways: one of
 *  Civilization's own 14 can't play beside an added civilization already chosen too near, so whichever is chosen first
 *  plays. Two of Civilization's own keep the starts the game gives them, however near. Random maps, and civilizations
 *  with no fixed start, are left alone.
 *
 * Nothing here registers it: Civilization's own civilizations need no such rule. Each add-on's glue does, for its own, and
 *  as every `CivilizationAllowed` rule has to agree, two add-ons' work together.
 */
const registerCivilizationAllowed = (civilizations, ruleRegistry = RuleRegistry_1.instance, earthStartTileRegistry = EarthStartTileRegistry_1.instance) => ruleRegistry.register(new CivilizationAllowed_1.default(new Criterion_1.default((CivilizationType, chosen, map) => (0, exports.isEarthMap)(map)), new Effect_1.default((CivilizationType, chosen, map) => {
    const start = (0, exports.startOn)(CivilizationType, map, earthStartTileRegistry);
    if (start === null) {
        return true;
    }
    return !chosen.some((Other) => {
        if (Other === CivilizationType ||
            !(civilizations.includes(CivilizationType) ||
                civilizations.includes(Other))) {
            return false;
        }
        const other = (0, exports.startOn)(Other, map, earthStartTileRegistry);
        return other !== null && (0, exports.distanceOn)(map, start, other) <= exports.tooClose;
    });
})));
exports.registerCivilizationAllowed = registerCivilizationAllowed;
exports.default = exports.registerCivilizationAllowed;
//# sourceMappingURL=registerCivilizationAllowed.js.map