import EarthLocation from '@civ-clone/core-world-generator/Rules/EarthLocation';
import Effect from '@civ-clone/core-rule/Effect';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import locateOnEarthMap from '../lib/earthLocation';

/**
 * The square at a latitude and longitude on this package's Earths, on every grid and in every size
 *  (`lib/earthLocation`), and `null` on any other world. `registerRules` registers it when the package is imported.
 */
export const getRules = (): EarthLocation[] => [
  new EarthLocation(
    'civ1-earth-generator:earth-location',
    new Effect(
      (world: World, latitude: number, longitude: number): Tile | null => {
        const coordinates = locateOnEarthMap(
          world.topologyId(),
          world.generatorId(),
          world.width(),
          world.height(),
          latitude,
          longitude
        );

        return coordinates === null
          ? null
          : world.get(coordinates.x, coordinates.y);
      }
    )
  ),
];

export default getRules;
