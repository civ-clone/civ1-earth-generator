import EarthLocation from '@civ-clone/core-world-generator/Rules/EarthLocation';
/**
 * The square at a latitude and longitude on this package's Earths, on every grid and in every size
 *  (`lib/earthLocation`), and `null` on any other world. `registerRules` registers it when the package is imported.
 */
export declare const getRules: () => EarthLocation[];
export default getRules;
