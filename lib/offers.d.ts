import { DealFailure } from '@civ-clone/core-deal/settle';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from './Dependencies';
import Offer, { OfferOutcome } from '../Offer';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
type OfferDependencies = Pick<
  Dependencies,
  'interactionRegistry' | 'ruleRegistry' | 'turn'
>;
export type OfferRefusal =
  | 'being-answered'
  | 'deal'
  | 'empty'
  | 'may-not-offer';
/**
 * Why an offer can't be sent: the two can't reach each other, it has nothing on it, its deal can't be made, or the one it
 *  would replace is being answered.
 */
export declare class OfferRefused {
  readonly failure: DealFailure | null;
  readonly reason: OfferRefusal;
  constructor(reason: OfferRefusal, failure?: DealFailure | null);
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
 * What makes an offer of a deal: a game may have offers of its own kind, which say why they're made, say. It passes on the
 *  rules and the turn it's given, which is when the offer was made. Its class has to be registered with the game's
 *  classes, or a game saved while one stands can't be loaded.
 */
export type MakesOffer = (
  deal: Deal,
  ruleRegistry: RuleRegistry,
  turn: Turn
) => Offer;
/**
 * Sends `deal`, in place of any other its player has standing with the same one. Only what they give is checked
 *  (`checkSide`): the rest is when it's accepted, as refusing it now would tell them what the other has.
 */
export declare const makeOffer: (
  { interactionRegistry, ruleRegistry, turn }: OfferDependencies,
  deal: Deal,
  make?: MakesOffer
) => Offer | OfferRefused;
/** Takes back an offer that still stands, leaving nothing behind. Throws if it doesn't. */
export declare const withdrawOffer: (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  offer: Offer
) => void;
/**
 * Answers an offer, and carries out its deal if it's accepted and can still be made; if it can't, it lapses. One that a
 *  rule accepts for its player (`OfferBinds`) is accepted whatever they answer. Rejects if it isn't waiting on an answer.
 */
export declare const answerOffer: (
  dependencies: OfferDependencies,
  offer: Offer,
  accepted: boolean
) => Promise<OfferOutcome>;
/**
 * As `player`'s turn starts: each offer to them is put to them. Where `isPlayed`, it's theirs to answer, and any a rule
 *  accepts for them (`OfferBinds`) is accepted now; a turn the computer is minding for someone who is away accepts
 *  nothing. Answers those a rule accepted, any of which may have lapsed instead, as its deal could no longer be made.
 *
 * Anything they sent on an earlier turn that still stands never had one to be answered in, and lapses.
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
/** Drops every offer `player` has sent or been sent, as they're out of the game. */
export declare const dropOffers: (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
) => void;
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
