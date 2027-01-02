"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.takeNews = exports.endTurn = exports.dropOffers = exports.startTurn = exports.answerOffer = exports.withdrawOffer = exports.makeOffer = exports.offersPutTo = exports.standingOffer = exports.offersOf = exports.mayOffer = exports.OfferRefused = void 0;
const settle_1 = require("@civ-clone/core-deal/settle");
const MayOffer_1 = require("../Rules/MayOffer");
const Offer_1 = require("../Offer");
const OfferBinds_1 = require("../Rules/OfferBinds");
const carryOut_1 = require("@civ-clone/core-deal/carryOut");
/**
 * Why an offer can't be sent: the two can't reach each other, it has nothing on it, its deal can't be made, or the one it
 *  would replace is being answered.
 */
class OfferRefused {
    constructor(reason, failure = null) {
        this.failure = failure;
        this.reason = reason;
    }
}
exports.OfferRefused = OfferRefused;
const isOffer = (interaction) => interaction instanceof Offer_1.default, 
// Answers are carried out one after another, as two at once could spend the same thing (civ-clone/core-deal#2).
answering = new WeakMap(), beingAnswered = new WeakSet(), inTurn = (registry, run) => {
    var _a;
    const answer = ((_a = answering.get(registry)) !== null && _a !== void 0 ? _a : Promise.resolve()).then(run, run);
    answering.set(registry, answer);
    return answer;
};
/** Whether `player` may send `other` offers at all: at least one `MayOffer` rule answers, and every answer is `true`. */
const mayOffer = ({ ruleRegistry }, player, other) => {
    if (player === other) {
        return false;
    }
    const answers = ruleRegistry.process(MayOffer_1.default, player, other);
    return answers.length > 0 && answers.every((answer) => answer);
};
exports.mayOffer = mayOffer;
/** Every offer `player` has sent or been sent that is still kept, oldest first. */
const offersOf = ({ interactionRegistry }, player) => interactionRegistry.getByPlayer(player).filter(isOffer);
exports.offersOf = offersOf;
/** The offer `by` has standing with `to`, if there is one. One stands at a time, each way. */
const standingOffer = ({ interactionRegistry }, by, to) => {
    var _a;
    return (_a = interactionRegistry
        .getByPlayers(by, to)
        .filter(isOffer)
        .find((offer) => offer.by() === by && offer.isStanding())) !== null && _a !== void 0 ? _a : null;
};
exports.standingOffer = standingOffer;
/** The offers waiting on `player`'s answer: those put to them this turn. */
const offersPutTo = (dependencies, player) => (0, exports.offersOf)(dependencies, player).filter((offer) => offer.to() === player && offer.isStanding() && offer.isPut());
exports.offersPutTo = offersPutTo;
/**
 * Sends `deal`, in place of any other its player has standing with the same one. Only what they give is checked
 *  (`checkSide`): the rest is when it's accepted, as refusing it now would tell them what the other has.
 */
const makeOffer = ({ interactionRegistry, ruleRegistry, turn }, deal, make = (...args) => new Offer_1.default(...args)) => {
    if (!(0, exports.mayOffer)({ ruleRegistry }, deal.by(), deal.other())) {
        return new OfferRefused('may-not-offer');
    }
    if (deal.terms().length === 0) {
        return new OfferRefused('empty');
    }
    const offer = make(deal, ruleRegistry, turn), failure = (0, settle_1.checkSide)(deal, deal.by(), ruleRegistry, offer);
    if (failure !== null) {
        return new OfferRefused('deal', failure);
    }
    const replaced = (0, exports.standingOffer)({ interactionRegistry }, deal.by(), deal.other());
    if (replaced !== null && beingAnswered.has(replaced)) {
        return new OfferRefused('being-answered');
    }
    if (replaced !== null) {
        (0, exports.withdrawOffer)({ interactionRegistry }, replaced);
    }
    interactionRegistry.register(offer);
    return offer;
};
exports.makeOffer = makeOffer;
/** Takes back an offer that still stands, leaving nothing behind. Throws if it doesn't. */
const withdrawOffer = ({ interactionRegistry }, offer) => {
    if (!offer.isStanding() ||
        beingAnswered.has(offer) ||
        !interactionRegistry.entries().includes(offer)) {
        throw new TypeError('That offer no longer stands.');
    }
    interactionRegistry.unregister(offer);
};
exports.withdrawOffer = withdrawOffer;
/** Whether a rule accepts `offer` for the player it's to, who has no say (`OfferBinds`). */
const isBound = (ruleRegistry, offer) => ruleRegistry.process(OfferBinds_1.default, offer).some((answer) => answer), 
// Accepts an offer already among those `beingAnswered`, once any before it are done.
accept = ({ interactionRegistry, ruleRegistry }, offer, forced) => inTurn(interactionRegistry, async () => {
    try {
        // Whoever sent it may be gone by now, or out of reach.
        const settled = (0, exports.mayOffer)({ ruleRegistry }, offer.by(), offer.to()) &&
            interactionRegistry.entries().includes(offer)
            ? await (0, settle_1.settle)(offer.deal(), ruleRegistry, offer)
            : new settle_1.DealFailure('unavailable');
        if (settled instanceof settle_1.DealFailure) {
            offer.end('lapsed', { lapse: settled.reason });
            return 'lapsed';
        }
        // Before it's carried out, so that a rule which throws part way can't have it given again.
        offer.end('accepted', { forced });
        await (0, carryOut_1.carryOut)(settled, ruleRegistry, offer);
        return 'accepted';
    }
    catch (error) {
        // One that can't be looked at is over, rather than left to be answered out of turn.
        if (offer.isStanding()) {
            offer.end('lapsed', { lapse: 'invalid' });
        }
        throw error;
    }
    finally {
        beingAnswered.delete(offer);
    }
});
/**
 * Answers an offer, and carries out its deal if it's accepted and can still be made; if it can't, it lapses. One that a
 *  rule accepts for its player (`OfferBinds`) is accepted whatever they answer. Rejects if it isn't waiting on an answer.
 */
const answerOffer = async (dependencies, offer, accepted) => {
    if (!offer.isStanding() ||
        !offer.isPut() ||
        beingAnswered.has(offer) ||
        !dependencies.interactionRegistry.entries().includes(offer)) {
        throw new TypeError('That offer isn’t waiting on an answer.');
    }
    const forced = isBound(dependencies.ruleRegistry, offer);
    if (!accepted && !forced) {
        offer.end('declined');
        return 'declined';
    }
    beingAnswered.add(offer);
    return accept(dependencies, offer, forced);
};
exports.answerOffer = answerOffer;
/**
 * As `player`'s turn starts: each offer to them is put to them. Where `isPlayed`, it's theirs to answer, and any a rule
 *  accepts for them (`OfferBinds`) is accepted now; a turn the computer is minding for someone who is away accepts
 *  nothing. Answers those a rule accepted, any of which may have lapsed instead, as its deal could no longer be made.
 *
 * Anything they sent on an earlier turn that still stands never had one to be answered in, and lapses.
 */
const startTurn = async (dependencies, player, { isPlayed = true } = {}) => {
    const offers = (0, exports.offersOf)(dependencies, player).filter((offer) => offer.isStanding() && !beingAnswered.has(offer));
    offers
        .filter((offer) => 
    // Not one sent this turn, as a saved game may be taken up part way through one.
    offer.by() === player && offer.when() < dependencies.turn.value())
        .forEach((offer) => offer.end('lapsed', { lapse: 'unanswered' }));
    offers
        .filter((offer) => offer.to() === player)
        .forEach((offer) => offer.put());
    if (!isPlayed) {
        return [];
    }
    const bound = (0, exports.offersPutTo)(dependencies, player).filter((offer) => !beingAnswered.has(offer) && isBound(dependencies.ruleRegistry, offer));
    // All at once, so that none can be answered another way while the ones before it are carried out.
    bound.forEach((offer) => beingAnswered.add(offer));
    const answers = await Promise.allSettled(bound.map((offer) => accept(dependencies, offer, true))), failed = answers.find((answer) => answer.status === 'rejected');
    // Said once the rest are done.
    if (failed !== undefined) {
        throw failed.reason;
    }
    return bound;
};
exports.startTurn = startTurn;
/** Drops every offer `player` has sent or been sent, as they're out of the game. */
const dropOffers = ({ interactionRegistry }, player) => (0, exports.offersOf)({ interactionRegistry }, player).forEach((offer) => interactionRegistry.unregister(offer));
exports.dropOffers = dropOffers;
/** As `player`'s turn ends: what was put to them and not answered lapses. */
const endTurn = (dependencies, player) => (0, exports.offersPutTo)(dependencies, player)
    .filter((offer) => !beingAnswered.has(offer))
    .forEach((offer) => offer.end('lapsed', { lapse: 'unanswered' }));
exports.endTurn = endTurn;
/** What became of the offers `player` sent, once: each is forgotten as it's told. */
const takeNews = ({ interactionRegistry }, player) => {
    const over = (0, exports.offersOf)({ interactionRegistry }, player).filter((offer) => offer.by() === player &&
        !offer.isStanding() &&
        // Accepted, and still being carried out.
        !beingAnswered.has(offer));
    over.forEach((offer) => interactionRegistry.unregister(offer));
    return over;
};
exports.takeNews = takeNews;
//# sourceMappingURL=offers.js.map