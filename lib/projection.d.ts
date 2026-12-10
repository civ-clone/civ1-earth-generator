/**
 * Where a latitude and longitude is on a map: a warp (a thin-plate spline) from the longitude, unwrapped eastwards from
 *  `seam`, and the latitude, or its Mercator equivalent in degrees (`latitude: 'mercator'`), to a position on the map.
 *  Written by `tools/earth-maps/locate.py`, with its numbers in strings, which are read the first time they're needed.
 *
 * `centres` are the warp's points, a longitude and a latitude each; `x` and `y` are each point's weight, then the
 *  constant, then the longitude's and the latitude's.
 */
export interface Projection {
  seam: number;
  latitude: 'linear' | 'mercator';
  centres: string;
  x: string;
  y: string;
}
/** The Mercator projection's y for `latitude`, in degrees, as far as 85 degrees north or south. */
export declare const mercator: (latitude: number) => number;
/** Where `latitude` and `longitude`, in degrees, are on the map `projection` is for. */
export declare const project: (
  projection: Projection,
  latitude: number,
  longitude: number
) => [number, number];
export default Projection;
