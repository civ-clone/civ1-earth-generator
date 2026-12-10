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

type Read = { centres: number[]; x: number[]; y: number[] };

const read = new WeakMap<Projection, Read>(),
  numbers = (text: string): number[] =>
    text
      .trim()
      .split(/\s+/)
      .map((value) => Number(value)),
  readOf = (projection: Projection): Read => {
    let numbersOf = read.get(projection);

    if (numbersOf === undefined) {
      numbersOf = {
        centres: numbers(projection.centres),
        x: numbers(projection.x),
        y: numbers(projection.y),
      };

      if (
        numbersOf.centres.length % 2 !== 0 ||
        numbersOf.x.length !== numbersOf.centres.length / 2 + 3 ||
        numbersOf.y.length !== numbersOf.x.length ||
        [...numbersOf.centres, ...numbersOf.x, ...numbersOf.y].some(
          (value) => !Number.isFinite(value)
        )
      ) {
        throw new TypeError('projection: the numbers given are malformed.');
      }

      read.set(projection, numbersOf);
    }

    return numbersOf;
  };

/** The Mercator projection's y for `latitude`, in degrees, as far as 85 degrees north or south. */
export const mercator = (latitude: number): number =>
  (Math.log(
    Math.tan(
      Math.PI / 4 + (Math.max(-85, Math.min(85, latitude)) * Math.PI) / 360
    )
  ) *
    180) /
  Math.PI;

/** Where `latitude` and `longitude`, in degrees, are on the map `projection` is for. */
export const project = (
  projection: Projection,
  latitude: number,
  longitude: number
): [number, number] => {
  const { centres, x, y } = readOf(projection),
    a = ((((longitude - projection.seam) % 360) + 360) % 360) + projection.seam,
    b = projection.latitude === 'mercator' ? mercator(latitude) : latitude,
    count = centres.length / 2;
  let X = x[count] + x[count + 1] * a + x[count + 2] * b,
    Y = y[count] + y[count + 1] * a + y[count + 2] * b;

  for (let i = 0; i < count; i++) {
    const r2 = (a - centres[i * 2]) ** 2 + (b - centres[i * 2 + 1]) ** 2,
      u = r2 <= 0 ? 0 : r2 * Math.log(r2) * 0.5;

    X += x[i] * u;
    Y += y[i] * u;
  }

  return [X, Y];
};

export default Projection;
