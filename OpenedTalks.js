"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenedTalks = void 0;
const Negotiation_1 = require("@civ-clone/core-diplomacy/Negotiation");
/**
 * Talks a person opened with a computer player where the rule set has only computer players open them, because a
 *  `MayOpenTalks` rule lets them. The first of its players is the person.
 *
 * It's a kind of its own, and saved as one, so that a rule set can tell it from its own meetings: who came first doesn't
 *  say, as a person's units start meetings too while the game plays for them, and who is a person may change when a game
 *  is loaded.
 */
class OpenedTalks extends Negotiation_1.default {
}
exports.OpenedTalks = OpenedTalks;
exports.default = OpenedTalks;
//# sourceMappingURL=OpenedTalks.js.map