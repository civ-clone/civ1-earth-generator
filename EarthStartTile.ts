import CivilizationStartTile, { Coordinates } from './CivilizationStartTile';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Earth from './Earth';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import { earthMapKey, sizeKey } from './EarthMap';

/**
 * Start `Tile`s keyed by map, as `earthMapKey` gives it: by size on the square grid (`'80x50'`), and by grid, Earth and
 *  size on another (`'hex-odd-r/civ5/80x52'`).
 */
export type StartTilesBySize = { [size: string]: Coordinates };

export class EarthStartTile extends CivilizationStartTile {
  private _startTiles: StartTilesBySize;

  constructor(
    CivilizationType: typeof Civilization,
    startTiles: StartTilesBySize
  ) {
    super(CivilizationType, Earth, startTiles[sizeKey(80, 50)]);

    this._startTiles = startTiles;
  }

  startTiles(): StartTilesBySize {
    return this._startTiles;
  }

  /**
   * The start `Tile` on `world`'s map, or `null` when there isn't one. On the square grid, a size without one of its
   *  own falls back to the original 80 x 50 map's; on another grid, where that would be anywhere, there's none.
   */
  startTileForMapOrNull(world: World): Tile | null {
    const topologyId = world.topologyId(),
      coordinates =
        this._startTiles[
          earthMapKey(
            topologyId,
            world.generatorId(),
            world.width(),
            world.height()
          )
        ] ?? (topologyId === 'square' ? this.startTile() : undefined);

    return coordinates === undefined
      ? null
      : world.get(coordinates.x, coordinates.y);
  }

  /** The start `Tile` on `world`'s map (`startTileForMapOrNull`), throwing a `TypeError` when there isn't one. */
  startTileForMap(world: World): Tile {
    const tile = this.startTileForMapOrNull(world);

    if (tile === null) {
      throw new TypeError(
        `${
          this.civilizationType().name
        } has no start tile on the Earth's '${earthMapKey(
          world.topologyId(),
          world.generatorId(),
          world.width(),
          world.height()
        )}' map.`
      );
    }

    return tile;
  }
}

export default EarthStartTile;
