"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Offer = void 0;
const Interaction_1 = require("@civ-clone/core-diplomacy/Interaction");
/**
 * A deal one player offers another outside any meeting (civ-clone/web-renderer#1835): sent on one's turn and answered on
 *  the other's, with nothing waiting on it. It's kept in the `InteractionRegistry`, so it's saved, until the player who
 *  sent it has been told what became of it. `lib/offers` makes, answers and ends them.
 *
 * It isn't a `Negotiation`, so it never counts as the two having met.
 */
class Offer extends Interaction_1.Interaction {
    constructor(deal, ...args) {
        super(deal.by(), deal.other(), ...args);
        this._forced = false;
        this._lapse = null;
        this._outcome = null;
        this._put = false;
        this._by = deal.by();
        this._deal = deal;
        this._to = deal.other();
        this.addKey('by', 'deal', 'forced', 'lapse', 'outcome', 'to');
    }
    /** The player who sent it. */
    by() {
        return this._by;
    }
    deal() {
        return this._deal;
    }
    /** Ends it, once. `forced` when a rule accepted it for its player, not the player (`OfferBinds`). */
    end(outcome, { forced = false, lapse = null, } = {}) {
        if (!this.isStanding()) {
            throw new TypeError('An offer is answered once.');
        }
        this._forced = forced;
        this._lapse = lapse;
        this._outcome = outcome;
    }
    /** Whether it was accepted for its player, who had no say. */
    forced() {
        return this._forced;
    }
    /** Whether a turn of the player it's to has started since it was sent: it lapses as that turn ends. */
    isPut() {
        return this._put;
    }
    isStanding() {
        return this._outcome === null;
    }
    lapse() {
        return this._lapse;
    }
    outcome() {
        return this._outcome;
    }
    put() {
        this._put = true;
    }
    /** The player it's to. */
    to() {
        return this._to;
    }
}
exports.Offer = Offer;
exports.default = Offer;
//# sourceMappingURL=Offer.js.map