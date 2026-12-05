import Civilization from '@civ-clone/core-civilization/Civilization';
import { Coordinates } from './CivilizationStartTile';
/**
 * One size of the Earth map. `terrain` is one letter per `Tile`, a line per row: `A`rctic, `D`esert, `F`orest,
 * `G`rassland, `H`ills, `J`ungle, `M`ountains, `O`cean, `P`lains, `R`iver, `S`wamp and `T`undra.
 */
export interface EarthMap {
  width: number;
  height: number;
  startTiles: [typeof Civilization, Coordinates][];
  terrain: string;
}
/**
 * What `Earth#id()` says, and so what a world made from it records (`World#generatorId()`): how a rule tells a game on
 *  the Earth, before or after a load.
 */
export declare const earthGeneratorId = 'earth';
/** What `Civ5Earth#id()` says: a world on Civilization V's Earth, which is only on the hexagonal grid. */
export declare const civ5EarthGeneratorId = 'earth-civ5';
/** Every id a world on one of this package's Earths records. */
export declare const earthGeneratorIds: readonly string[];
/** Whether a world that records `generatorId` (`World#generatorId()`) is on one of this package's Earths. */
export declare const isEarthGeneratorId: (
  generatorId: string | null
) => boolean;
export declare const sizeKey: (width: number, height: number) => string;
/**
 * The key a start tile is kept under for one of the Earth's maps: its size on the square grid (`'80x50'`), and the
 *  grid, the Earth (its generator's id, `World#generatorId()`) and the size on another (`'hex-odd-r/earth/80x52'`,
 *  `'hex-odd-r/earth-civ5/80x52'`). Throws a `TypeError` for another grid's world that isn't on one of the Earths.
 */
export declare const earthMapKey: (
  topologyId: string,
  generatorId: string | null,
  width: number,
  height: number
) => string;
export default EarthMap;
