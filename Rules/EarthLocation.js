"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const EarthLocation_1 = require("@civ-clone/core-world-generator/Rules/EarthLocation");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const earthLocation_1 = require("../lib/earthLocation");
/**
 * The square at a latitude and longitude on this package's Earths, on every grid and in every size
 *  (`lib/earthLocation`), and `null` on any other world. `registerRules` registers it when the package is imported.
 */
const getRules = () => [
    new EarthLocation_1.default('civ1-earth-generator:earth-location', new Effect_1.default((world, latitude, longitude) => {
        const coordinates = (0, earthLocation_1.default)(world.topologyId(), world.generatorId(), world.width(), world.height(), latitude, longitude);
        return coordinates === null
            ? null
            : world.get(coordinates.x, coordinates.y);
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=EarthLocation.js.map