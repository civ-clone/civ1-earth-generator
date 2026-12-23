import {
  EarthStartTileRegistry,
  instance as earthStartTileRegistryInstance,
} from './EarthStartTileRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import CivilizationAllowed, {
  MapToPlay,
} from '@civ-clone/core-world-generator/Rules/CivilizationAllowed';
import { earthMapKey, isEarthGeneratorId } from './EarthMap';
import Civilization from '@civ-clone/core-civilization/Civilization';
import { Coordinates } from './CivilizationStartTile';
import Criterion from '@civ-clone/core-rule/Criterion';
import EarthStartTile from './EarthStartTile';
import Effect from '@civ-clone/core-rule/Effect';
import HexOddRTopology from '@civ-clone/core-world/HexOddRTopology';

/**
 * How near two civilizations' fixed starts on an Earth map can be before they can't both play there, in Civilization's
 *  own measure of distance (civ1-world's `civ1Distance`): 4 or less, which leaves their capitals working most of the
 *  same squares (civ-clone/web-renderer#2298).
 */
export const tooClose = 4;

/** Whether `map` is one of Civilization's Earth maps, on either grid. */
export const isEarthMap = (map: MapToPlay): boolean =>
  map.topologyId === 'square'
    ? map.generatorId === 'earth'
    : map.topologyId === 'hex-odd-r' && isEarthGeneratorId(map.generatorId);

/**
 * `CivilizationType`'s own start on `map`, one of the Earth maps, from the start tiles registered for it there: `null`
 *  where it has none of its own (it starts by place, or anywhere). On the square grid, a size the Earth has no map for
 *  is played on the original 80 x 50 map, so its start there is the one, as `EarthStartTile#startTileForMapOrNull`
 *  has it.
 */
export const startOn = (
  CivilizationType: typeof Civilization,
  map: MapToPlay,
  earthStartTileRegistry: EarthStartTileRegistry = earthStartTileRegistryInstance
): Coordinates | null => {
  const key = earthMapKey(
      map.topologyId,
      map.generatorId,
      map.width,
      map.height
    ),
    startTile = earthStartTileRegistry
      .registered()
      .find(
        (startTile): startTile is EarthStartTile =>
          startTile instanceof EarthStartTile &&
          startTile.civilizationType() === CivilizationType
      );

  if (startTile === undefined) {
    return null;
  }

  return (
    startTile.startTiles()[key] ??
    (map.topologyId === 'square' ? startTile.startTile() : null)
  );
};

/**
 * The distance from `from` to `to` on `map`, as Civilization measures it: the longer axis plus half the shorter, each
 *  the short way round, on the square grid, and the fewest steps on the hexagonal one (civ1-world's `civ1Distance`).
 */
export const distanceOn = (
  map: MapToPlay,
  from: Coordinates,
  to: Coordinates
): number => {
  if (map.topologyId === 'hex-odd-r') {
    return new HexOddRTopology(map.width, map.height).distance(
      from.x,
      from.y,
      to.x,
      to.y
    );
  }

  const dx = Math.abs(from.x - to.x),
    dy = Math.abs(from.y - to.y),
    x = Math.min(dx, map.width - dx),
    y = Math.min(dy, map.height - dy);

  return Math.max(x, y) + Math.floor(Math.min(x, y) / 2);
};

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
export const registerCivilizationAllowed: (
  civilizations: readonly (typeof Civilization)[],
  ruleRegistry?: RuleRegistry,
  earthStartTileRegistry?: EarthStartTileRegistry
) => void = (
  civilizations: readonly (typeof Civilization)[],
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  earthStartTileRegistry: EarthStartTileRegistry = earthStartTileRegistryInstance
): void =>
  ruleRegistry.register(
    new CivilizationAllowed(
      new Criterion(
        (
          CivilizationType: typeof Civilization,
          chosen: readonly (typeof Civilization)[],
          map: MapToPlay
        ): boolean => isEarthMap(map)
      ),
      new Effect(
        (
          CivilizationType: typeof Civilization,
          chosen: readonly (typeof Civilization)[],
          map: MapToPlay
        ): boolean => {
          const start = startOn(CivilizationType, map, earthStartTileRegistry);

          if (start === null) {
            return true;
          }

          return !chosen.some((Other: typeof Civilization): boolean => {
            if (
              Other === CivilizationType ||
              !(
                civilizations.includes(CivilizationType) ||
                civilizations.includes(Other)
              )
            ) {
              return false;
            }

            const other = startOn(Other, map, earthStartTileRegistry);

            return other !== null && distanceOn(map, start, other) <= tooClose;
          });
        }
      )
    )
  );

export default registerCivilizationAllowed;
