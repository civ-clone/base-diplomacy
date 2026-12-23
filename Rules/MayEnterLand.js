"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MayEnterLand = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * Whether `unit` may move onto `tile`, the land of `partner`, whom its player has a treaty with, without breaking it: it
 *  may when any rule answers `true` (`mayEnterLand`). With no such rule it breaks the treaty, wherever the rule set says
 *  walking onto a partner's land does. Pillaging the land isn't asked about here: that breaks the treaty all the same.
 */
class MayEnterLand extends Rule_1.default {
}
exports.MayEnterLand = MayEnterLand;
exports.default = MayEnterLand;
//# sourceMappingURL=MayEnterLand.js.map