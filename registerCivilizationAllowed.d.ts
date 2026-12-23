import { EarthStartTileRegistry } from './EarthStartTileRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { MapToPlay } from '@civ-clone/core-world-generator/Rules/CivilizationAllowed';
import Civilization from '@civ-clone/core-civilization/Civilization';
import { Coordinates } from './CivilizationStartTile';
/**
 * How near two civilizations' fixed starts on an Earth map can be before they can't both play there, in Civilization's
 *  own measure of distance (civ1-world's `civ1Distance`): 4 or less, which leaves their capitals working most of the
 *  same squares (civ-clone/web-renderer#2298).
 */
export declare const tooClose = 4;
/** Whether `map` is one of Civilization's Earth maps, on either grid. */
export declare const isEarthMap: (map: MapToPlay) => boolean;
/**
 * `CivilizationType`'s own start on `map`, one of the Earth maps, from the start tiles registered for it there: `null`
 *  where it has none of its own (it starts by place, or anywhere). On the square grid, a size the Earth has no map for
 *  is played on the original 80 x 50 map, so its start there is the one, as `EarthStartTile#startTileForMapOrNull`
 *  has it.
 */
export declare const startOn: (
  CivilizationType: typeof Civilization,
  map: MapToPlay,
  earthStartTileRegistry?: EarthStartTileRegistry
) => Coordinates | null;
/**
 * The distance from `from` to `to` on `map`, as Civilization measures it: the longer axis plus half the shorter, each
 *  the short way round, on the square grid, and the fewest steps on the hexagonal one (civ1-world's `civ1Distance`).
 */
export declare const distanceOn: (
  map: MapToPlay,
  from: Coordinates,
  to: Coordinates
) => number;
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
export declare const registerCivilizationAllowed: (
  civilizations: readonly (typeof Civilization)[],
  ruleRegistry?: RuleRegistry,
  earthStartTileRegistry?: EarthStartTileRegistry
) => void;
export default registerCivilizationAllowed;
