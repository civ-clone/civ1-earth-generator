"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerRules = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const EarthLocation_1 = require("./Rules/EarthLocation");
/** This package's rules, into `ruleRegistry`: the square at a real place on its Earths (`Rules/EarthLocation`). */
const registerRules = (ruleRegistry = RuleRegistry_1.instance) => ruleRegistry.register(...(0, EarthLocation_1.default)());
exports.registerRules = registerRules;
exports.default = exports.registerRules;
//# sourceMappingURL=registerRules.js.map