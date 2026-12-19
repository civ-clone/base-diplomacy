"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MayOpenTalks = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * Whether `player` may open talks with `other`, in a meeting they lead (`personMeetingSteps`): they may when at least
 *  one rule answers and every answer is `true` (`mayOpenTalks`). A rule set in which only computer players open talks has
 *  no such rule, and an add-on can give it one.
 */
class MayOpenTalks extends Rule_1.default {
}
exports.MayOpenTalks = MayOpenTalks;
exports.default = MayOpenTalks;
//# sourceMappingURL=MayOpenTalks.js.map