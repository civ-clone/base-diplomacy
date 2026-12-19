"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TermOffered = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * Whether the giver may put `term` on an offer (`lib/offers`): they may when at least one rule answers and every answer is
 *  `true`, so a game's players can offer each other no more than it says. An add-on adds what else they may.
 */
class TermOffered extends Rule_1.default {
}
exports.TermOffered = TermOffered;
exports.default = TermOffered;
//# sourceMappingURL=TermOffered.js.map