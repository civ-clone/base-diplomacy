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
export declare class Offer extends Interaction implements IOffer {
  private _by;
  private _deal;
  private _forced;
  private _lapse;
  private _outcome;
  private _put;
  private _to;
  constructor(deal: Deal, ...args: (RuleRegistry | Turn)[]);
  /** The player who sent it. */
  by(): Player;
  deal(): Deal;
  /** Ends it, once. `forced` when a rule accepted it for its player, not the player (`OfferBinds`). */
  end(
    outcome: OfferOutcome,
    {
      forced,
      lapse,
    }?: {
      forced?: boolean;
      lapse?: OfferLapse | null;
    }
  ): void;
  /** Whether it was accepted for its player, who had no say. */
  forced(): boolean;
  /** Whether a turn of the player it's to has started since it was sent: it lapses as that turn ends. */
  isPut(): boolean;
  isStanding(): boolean;
  lapse(): OfferLapse | null;
  outcome(): OfferOutcome | null;
  put(): void;
  /** The player it's to. */
  to(): Player;
}
export default Offer;
