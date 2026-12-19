"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MayOffer = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * Whether `player` may send `other` offers (`lib/offers`): they may when at least one rule answers and every answer is
 *  `true`. A rule set says when two players can reach each other, and whoever runs the game which of them are people.
 */
class MayOffer extends Rule_1.default {
}
exports.MayOffer = MayOffer;
exports.default = MayOffer;
//# sourceMappingURL=MayOffer.js.map