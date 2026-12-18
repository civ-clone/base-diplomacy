"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.meetingDeals = exports.giftTerm = void 0;
const AdvanceTerm_1 = require("@civ-clone/base-deal-term-advance/AdvanceTerm");
const Deal_1 = require("@civ-clone/core-deal/Deal");
const EndTreatyTerm_1 = require("@civ-clone/base-deal-term-end-treaty/EndTreatyTerm");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const GoldTerm_1 = require("@civ-clone/base-deal-term-gold/GoldTerm");
const OpenTerm_1 = require("@civ-clone/core-deal/OpenTerm");
const Peace_1 = require("@civ-clone/base-diplomacy-declaration-peace/Peace");
const PeaceTerm_1 = require("@civ-clone/base-deal-term-peace/PeaceTerm");
const terms_1 = require("@civ-clone/core-deal/terms");
/** A deal's term for gold, or an advance, that `from` gives `to`. */
const giftTerm = (gift, from, to) => gift instanceof Gold_1.default
    ? new GoldTerm_1.default(from, to, gift.value())
    : new AdvanceTerm_1.default(from, to, gift.sourceClass());
exports.giftTerm = giftTerm;
/** Those deals, each `null` where the game doesn't have every kind of term in it (`TermInRules`). */
const meetingDeals = ({ ruleRegistry, }) => {
    // An open term is in the rules with the kinds it can be filled in with.
    const kindsOf = (term) => term instanceof OpenTerm_1.default
        ? term.kinds()
        : [term.sourceClass()], deal = (by, other, ...terms) => terms.flatMap(kindsOf).every((kind) => (0, terms_1.inRules)(kind, ruleRegistry))
        ? new Deal_1.default(by, other, ...terms)
        : null;
    return {
        cancelTreaty: (by, other, enemy) => deal(by, other, new EndTreatyTerm_1.default(other, by, enemy, Peace_1.default)),
        exchange: (by, other) => deal(by, other, new OpenTerm_1.default(by, other, [AdvanceTerm_1.default], other), new OpenTerm_1.default(other, by, [AdvanceTerm_1.default], by)),
        joinWar: (by, other, enemy, gift) => deal(by, other, ...(gift === null ? [] : [(0, exports.giftTerm)(gift, by, other)]), new PeaceTerm_1.default(by, other), new PeaceTerm_1.default(other, by), new EndTreatyTerm_1.default(other, by, enemy, Peace_1.default)),
        peace: (by, other, gifts = []) => deal(by, other, ...gifts.map((gift) => (0, exports.giftTerm)(gift, by, other)), new PeaceTerm_1.default(by, other), new PeaceTerm_1.default(other, by)),
        tribute: (by, other, tribute) => deal(by, other, (0, exports.giftTerm)(tribute, other, by)),
    };
};
exports.meetingDeals = meetingDeals;
exports.default = exports.meetingDeals;
//# sourceMappingURL=meetingDeals.js.map