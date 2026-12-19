"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Defeated_1 = require("@civ-clone/core-player/Rules/Defeated");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const MayOffer_1 = require("../../Rules/MayOffer");
const Offer_1 = require("../../Offer");
const OfferBinds_1 = require("../../Rules/OfferBinds");
const PeaceTerm_1 = require("@civ-clone/base-deal-term-peace/PeaceTerm");
const TermAvailable_1 = require("@civ-clone/core-deal/Rules/TermAvailable");
const TermOffered_1 = require("../../Rules/TermOffered");
const standing_1 = require("../standing");
const criteria_1 = require("@civ-clone/core-deal/criteria");
const offers_1 = require("../offers");
/**
 * What two players may offer each other outside a meeting (`lib/offers`): peace, while they aren't at peace, once they've
 *  met. A Senate accepts it for its player, where it's all there is on the offer. Another package adds what else they may
 *  with `TermOffered` rules of its own.
 *
 * Nothing here knows who is a person. Whoever runs a game with people and computer players has to say who may send whom
 *  one, with a `MayOffer` rule of its own, as a computer player would be sent peace without its leader being asked.
 */
const getRules = (prefix, dependencies, { senateAccepts }) => [
    new Defeated_1.default(`${prefix}:player/defeated/drop-offers`, new Effect_1.default((player) => (0, offers_1.dropOffers)(dependencies, player))),
    new MayOffer_1.default(`${prefix}:may-offer/have-met`, new Effect_1.default((player, other) => (0, standing_1.haveMet)(dependencies, player, other))),
    new TermAvailable_1.default(`${prefix}:term/available/offered`, new Criterion_1.default((term, deal, putAs) => putAs instanceof Offer_1.default), new Effect_1.default((term, deal, putAs) => {
        const answers = dependencies.ruleRegistry.process(TermOffered_1.default, term, deal, putAs);
        return answers.length > 0 && answers.every((answer) => answer);
    })),
    new TermOffered_1.default(`${prefix}:term/offered/peace`, (0, criteria_1.termIs)(PeaceTerm_1.default), new Effect_1.default((term) => !(0, standing_1.atPeace)(dependencies, term.from(), term.to()))),
    new OfferBinds_1.default(`${prefix}:offer-binds/senate-accepts-peace`, new Criterion_1.default((offer) => offer
        .deal()
        .terms()
        .every((term) => term instanceof PeaceTerm_1.default)), new Effect_1.default((offer) => senateAccepts(offer.to(), offer.by()))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=offers.js.map