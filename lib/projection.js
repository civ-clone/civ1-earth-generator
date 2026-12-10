"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.project = exports.mercator = void 0;
const read = new WeakMap(), numbers = (text) => text
    .trim()
    .split(/\s+/)
    .map((value) => Number(value)), readOf = (projection) => {
    let numbersOf = read.get(projection);
    if (numbersOf === undefined) {
        numbersOf = {
            centres: numbers(projection.centres),
            x: numbers(projection.x),
            y: numbers(projection.y),
        };
        if (numbersOf.centres.length % 2 !== 0 ||
            numbersOf.x.length !== numbersOf.centres.length / 2 + 3 ||
            numbersOf.y.length !== numbersOf.x.length ||
            [...numbersOf.centres, ...numbersOf.x, ...numbersOf.y].some((value) => !Number.isFinite(value))) {
            throw new TypeError('projection: the numbers given are malformed.');
        }
        read.set(projection, numbersOf);
    }
    return numbersOf;
};
/** The Mercator projection's y for `latitude`, in degrees, as far as 85 degrees north or south. */
const mercator = (latitude) => (Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, latitude)) * Math.PI) / 360)) *
    180) /
    Math.PI;
exports.mercator = mercator;
/** Where `latitude` and `longitude`, in degrees, are on the map `projection` is for. */
const project = (projection, latitude, longitude) => {
    const { centres, x, y } = readOf(projection), a = ((((longitude - projection.seam) % 360) + 360) % 360) + projection.seam, b = projection.latitude === 'mercator' ? (0, exports.mercator)(latitude) : latitude, count = centres.length / 2;
    let X = x[count] + x[count + 1] * a + x[count + 2] * b, Y = y[count] + y[count + 1] * a + y[count + 2] * b;
    for (let i = 0; i < count; i++) {
        const r2 = (a - centres[i * 2]) ** 2 + (b - centres[i * 2 + 1]) ** 2, u = r2 <= 0 ? 0 : r2 * Math.log(r2) * 0.5;
        X += x[i] * u;
        Y += y[i] * u;
    }
    return [X, Y];
};
exports.project = project;
//# sourceMappingURL=projection.js.map