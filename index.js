"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("./registerEarthStartTiles");
const registerRules_1 = require("./registerRules");
// The plugin loader imports this for its side effects: until it passes a game of its own, the rules go into the module
//  registry, which is the default game's.
(0, registerRules_1.default)();
//# sourceMappingURL=index.js.map