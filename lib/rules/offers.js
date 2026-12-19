"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const MayOffer_1 = require("../../Rules/MayOffer");
const Offer_1 = require("../../Offer");
const OfferBinds_1 = require("../../Rules/OfferBinds");
const PeaceTerm_1 = require("@civ-clone/base-deal-term-peace/PeaceTerm");
const TermAvailable_1 = require("@civ-clone/core-deal/Rules/TermAvailable");
const standing_1 = require("../standing");
/**
 * What two players may offer each other outside a meeting (`lib/offers`): peace, while they aren't at peace, once they've
 *  met. A Senate accepts it for its player.
 */
const getRules = (prefix, dependencies, { senateAccepts }) => [
    new MayOffer_1.default(`${prefix}:may-offer/have-met`, new Effect_1.default((player, other) => (0, standing_1.haveMet)(dependencies, player, other))),
    new TermAvailable_1.default(`${prefix}:term/available/offered`, new Criterion_1.default((term, deal, putAs) => putAs instanceof Offer_1.default), new Effect_1.default((term) => term instanceof PeaceTerm_1.default &&
        !(0, standing_1.atPeace)(dependencies, term.from(), term.to()))),
    new OfferBinds_1.default(`${prefix}:offer-binds/senate-accepts-peace`, new Criterion_1.default((offer) => offer
        .deal()
        .terms()
        .some((term) => term instanceof PeaceTerm_1.default)), new Effect_1.default((offer) => senateAccepts(offer.to(), offer.by()))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=offers.js.map