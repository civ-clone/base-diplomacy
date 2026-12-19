import { DealFailure } from '@civ-clone/core-deal/settle';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from './Dependencies';
import Offer, { OfferOutcome } from '../Offer';
import Player from '@civ-clone/core-player/Player';
type OfferDependencies = Pick<
  Dependencies,
  'interactionRegistry' | 'ruleRegistry' | 'turn'
>;
/** Why an offer can't be sent: the two can't reach each other, it has nothing on it, or its deal can't be made. */
export declare class OfferRefused {
  readonly failure: DealFailure | null;
  readonly reason: 'deal' | 'empty' | 'may-not-offer';
  constructor(
    reason: 'deal' | 'empty' | 'may-not-offer',
    failure?: DealFailure | null
  );
}
/** Whether `player` may send `other` offers at all: at least one `MayOffer` rule answers, and every answer is `true`. */
export declare const mayOffer: (
  { ruleRegistry }: Pick<Dependencies, 'ruleRegistry'>,
  player: Player,
  other: Player
) => boolean;
/** Every offer `player` has sent or been sent that is still kept, oldest first. */
export declare const offersOf: (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
) => Offer[];
/** The offer `by` has standing with `to`, if there is one. One stands at a time, each way. */
export declare const standingOffer: (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  by: Player,
  to: Player
) => Offer | null;
/** The offers waiting on `player`'s answer: those put to them this turn. */
export declare const offersPutTo: (
  dependencies: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
) => Offer[];
/**
 * Sends `deal`, in place of any other its player has standing with the same one. Only what they give is checked
 *  (`checkSide`): the rest is when it's accepted, as refusing it now would tell them what the other has.
 */
export declare const makeOffer: (
  { interactionRegistry, ruleRegistry, turn }: OfferDependencies,
  deal: Deal
) => Offer | OfferRefused;
/** Takes back an offer that still stands, leaving nothing behind. Throws if it doesn't. */
export declare const withdrawOffer: (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  offer: Offer
) => void;
/**
 * Answers an offer, and carries out its deal if it's accepted and can still be made; if it can't, it lapses. Throws if it
 *  isn't waiting on an answer.
 */
export declare const answerOffer: (
  { interactionRegistry, ruleRegistry }: OfferDependencies,
  offer: Offer,
  accept: boolean,
  {
    forced,
  }?: {
    forced?: boolean | undefined;
  }
) => Promise<OfferOutcome>;
/**
 * As `player`'s turn starts: each offer to them is put to them. Where `isPlayed`, it's theirs to answer, and any a rule
 *  accepts for them (`OfferBinds`) is accepted now; a turn the computer is minding for someone who is away accepts
 *  nothing. Answers those that were.
 *
 * Anything they sent that still stands never had a turn to be answered in, and lapses.
 */
export declare const startTurn: (
  dependencies: OfferDependencies,
  player: Player,
  {
    isPlayed,
  }?: {
    isPlayed?: boolean | undefined;
  }
) => Promise<Offer[]>;
/**
 * Accepts what a rule accepts for `player` of the offers put to them: for a player who takes over a turn the computer
 *  began for them, as `startTurn` does at the start of one.
 */
export declare const bindOffers: (
  dependencies: OfferDependencies,
  player: Player
) => Promise<Offer[]>;
/** As `player`'s turn ends: what was put to them and not answered lapses. */
export declare const endTurn: (
  dependencies: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
) => void;
/** What became of the offers `player` sent, once: each is forgotten as it's told. */
export declare const takeNews: (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
) => Offer[];
export {};
