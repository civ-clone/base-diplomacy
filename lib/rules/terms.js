"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const declareWar_1 = require("../declareWar");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const EndTreatyTerm_1 = require("@civ-clone/base-deal-term-end-treaty/EndTreatyTerm");
const PeaceTerm_1 = require("@civ-clone/base-deal-term-peace/PeaceTerm");
const TermCarriedOut_1 = require("@civ-clone/core-deal/Rules/TermCarriedOut");
const criteria_1 = require("@civ-clone/core-deal/criteria");
/** What gives the terms that change a treaty, whose own packages don't say: peace made, and a treaty ended by its giver. */
const getRules = (prefix, dependencies) => [
    new TermCarriedOut_1.default(`${prefix}:term/carried-out/peace`, (0, criteria_1.termIs)(PeaceTerm_1.default), new Effect_1.default((term, deal) => (0, declareWar_1.makePeace)(dependencies, deal.by(), deal.other()))),
    new TermCarriedOut_1.default(`${prefix}:term/carried-out/end-treaty`, (0, criteria_1.termIs)(EndTreatyTerm_1.default), new Effect_1.default((term) => {
        const ending = term;
        (0, declareWar_1.activeDeclarations)(dependencies, ending.treaty(), ending.from(), ending.with()).forEach((treaty) => treaty.expire(ending.from()));
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=terms.js.map