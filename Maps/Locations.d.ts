import Projection from '../lib/projection';
/** Civilization's Earth: to the original 80 x 50 map, a square wide, which every other size scales. */
export declare const civilizationEarth: Projection;
/** Civilization V's Earth, by size: to the hexagonal map, a hex wide, rows sqrt(3) / 2 apart. */
export declare const civ5Earth: {
  [size: string]: Projection;
};
