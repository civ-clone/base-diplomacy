import {
  IInteraction,
  Interaction,
} from '@civ-clone/core-diplomacy/Interaction';
import Deal from '@civ-clone/core-deal/Deal';
import { DealFailureReason } from '@civ-clone/core-deal/settle';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';

/** What became of an offer. */
export type OfferOutcome = 'accepted' | 'declined' | 'lapsed';

/** Why one lapsed: what kept its deal from being made, or that its turn went by without an answer. */
export type OfferLapse = DealFailureReason | 'unanswered';

export interface IOffer extends IInteraction {
  by(): Player;
  deal(): Deal;
  forced(): boolean;
  isPut(): boolean;
  isStanding(): boolean;
  lapse(): OfferLapse | null;
  outcome(): OfferOutcome | null;
  to(): Player;
}

/**
 * A deal one player offers another outside any meeting (civ-clone/web-renderer#1835): sent on one's turn and answered on
 *  the other's, with nothing waiting on it. It's kept in the `InteractionRegistry`, so it's saved, until the player who
 *  sent it has been told what became of it. `lib/offers` makes, answers and ends them.
 *
 * It isn't a `Negotiation`, so it never counts as the two having met.
 */
export class Offer extends Interaction implements IOffer {
  private _by: Player;
  private _deal: Deal;
  private _forced: boolean = false;
  private _lapse: OfferLapse | null = null;
  private _outcome: OfferOutcome | null = null;
  private _put: boolean = false;
  private _to: Player;

  constructor(deal: Deal, ...args: (RuleRegistry | Turn)[]) {
    super(deal.by(), deal.other(), ...args);

    this._by = deal.by();
    this._deal = deal;
    this._to = deal.other();

    this.addKey('by', 'deal', 'forced', 'lapse', 'outcome', 'to');
  }

  /** The player who sent it. */
  by(): Player {
    return this._by;
  }

  deal(): Deal {
    return this._deal;
  }

  /** Ends it, once. `forced` when a rule accepted it for its player, not the player (`OfferBinds`). */
  end(
    outcome: OfferOutcome,
    {
      forced = false,
      lapse = null,
    }: { forced?: boolean; lapse?: OfferLapse | null } = {}
  ): void {
    if (!this.isStanding()) {
      throw new TypeError('An offer is answered once.');
    }

    this._forced = forced;
    this._lapse = lapse;
    this._outcome = outcome;
  }

  /** Whether it was accepted for its player, who had no say. */
  forced(): boolean {
    return this._forced;
  }

  /** Whether a turn of the player it's to has started since it was sent: it lapses as that turn ends. */
  isPut(): boolean {
    return this._put;
  }

  isStanding(): boolean {
    return this._outcome === null;
  }

  lapse(): OfferLapse | null {
    return this._lapse;
  }

  outcome(): OfferOutcome | null {
    return this._outcome;
  }

  put(): void {
    this._put = true;
  }

  /** The player it's to. */
  to(): Player {
    return this._to;
  }
}

export default Offer;
