import { DealFailure, checkSide, settle } from '@civ-clone/core-deal/settle';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from './Dependencies';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import MayOffer from '../Rules/MayOffer';
import Offer, { OfferOutcome } from '../Offer';
import OfferBinds from '../Rules/OfferBinds';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import { carryOut } from '@civ-clone/core-deal/carryOut';

// Offers between players outside any meeting (civ-clone/web-renderer#1835). Whoever runs the game's turns calls these:
//  `startTurn` as any player's turn starts, after the `TurnStart` rules, and `endTurn` as it ends, and the rest for a
//  player's orders. Those are taken at their word: that an offer is the player's to answer or withdraw is for the caller
//  to check.
//
// An offer lapses at the end of the first turn of the player it's to that starts after it was sent, so it's always
//  answered or over before the player who sent it plays again. What became of it stays until they're told (`takeNews`).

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
export class OfferRefused {
  readonly failure: DealFailure | null;
  readonly reason: OfferRefusal;

  constructor(reason: OfferRefusal, failure: DealFailure | null = null) {
    this.failure = failure;
    this.reason = reason;
  }
}

const isOffer = (interaction: unknown): interaction is Offer =>
    interaction instanceof Offer,
  // Answers are carried out one after another, as two at once could spend the same thing (civ-clone/core-deal#2).
  answering = new WeakMap<InteractionRegistry, Promise<unknown>>(),
  beingAnswered = new WeakSet<Offer>(),
  inTurn = <T>(
    registry: InteractionRegistry,
    run: () => Promise<T>
  ): Promise<T> => {
    const answer = (answering.get(registry) ?? Promise.resolve()).then(
      run,
      run
    );

    answering.set(registry, answer);

    return answer;
  };

/** Whether `player` may send `other` offers at all: at least one `MayOffer` rule answers, and every answer is `true`. */
export const mayOffer = (
  { ruleRegistry }: Pick<Dependencies, 'ruleRegistry'>,
  player: Player,
  other: Player
): boolean => {
  if (player === other) {
    return false;
  }

  const answers = ruleRegistry.process(MayOffer, player, other);

  return answers.length > 0 && answers.every((answer) => answer);
};

/** Every offer `player` has sent or been sent that is still kept, oldest first. */
export const offersOf = (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
): Offer[] => interactionRegistry.getByPlayer(player).filter(isOffer);

/** The offer `by` has standing with `to`, if there is one. One stands at a time, each way. */
export const standingOffer = (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  by: Player,
  to: Player
): Offer | null =>
  interactionRegistry
    .getByPlayers(by, to)
    .filter(isOffer)
    .find((offer) => offer.by() === by && offer.isStanding()) ?? null;

/** The offers waiting on `player`'s answer: those put to them this turn. */
export const offersPutTo = (
  dependencies: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
): Offer[] =>
  offersOf(dependencies, player).filter(
    (offer) => offer.to() === player && offer.isStanding() && offer.isPut()
  );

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
export const makeOffer = (
  { interactionRegistry, ruleRegistry, turn }: OfferDependencies,
  deal: Deal,
  make: MakesOffer = (...args) => new Offer(...args)
): Offer | OfferRefused => {
  if (!mayOffer({ ruleRegistry }, deal.by(), deal.other())) {
    return new OfferRefused('may-not-offer');
  }

  if (deal.terms().length === 0) {
    return new OfferRefused('empty');
  }

  const offer = make(deal, ruleRegistry, turn),
    failure = checkSide(deal, deal.by(), ruleRegistry, offer);

  if (failure !== null) {
    return new OfferRefused('deal', failure);
  }

  const replaced = standingOffer(
    { interactionRegistry },
    deal.by(),
    deal.other()
  );

  if (replaced !== null && beingAnswered.has(replaced)) {
    return new OfferRefused('being-answered');
  }

  if (replaced !== null) {
    withdrawOffer({ interactionRegistry }, replaced);
  }

  interactionRegistry.register(offer);

  return offer;
};

/** Takes back an offer that still stands, leaving nothing behind. Throws if it doesn't. */
export const withdrawOffer = (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  offer: Offer
): void => {
  if (
    !offer.isStanding() ||
    beingAnswered.has(offer) ||
    !interactionRegistry.entries().includes(offer)
  ) {
    throw new TypeError('That offer no longer stands.');
  }

  interactionRegistry.unregister(offer);
};

/** Whether a rule accepts `offer` for the player it's to, who has no say (`OfferBinds`). */
const isBound = (ruleRegistry: RuleRegistry, offer: Offer): boolean =>
    ruleRegistry.process(OfferBinds, offer).some((answer) => answer),
  // Accepts an offer already among those `beingAnswered`, once any before it are done.
  accept = (
    { interactionRegistry, ruleRegistry }: OfferDependencies,
    offer: Offer,
    forced: boolean
  ): Promise<OfferOutcome> =>
    inTurn(interactionRegistry, async (): Promise<OfferOutcome> => {
      try {
        // Whoever sent it may be gone by now, or out of reach.
        const settled =
          mayOffer({ ruleRegistry }, offer.by(), offer.to()) &&
          interactionRegistry.entries().includes(offer)
            ? await settle(offer.deal(), ruleRegistry, offer)
            : new DealFailure('unavailable');

        if (settled instanceof DealFailure) {
          offer.end('lapsed', { lapse: settled.reason });

          return 'lapsed';
        }

        // Before it's carried out, so that a rule which throws part way can't have it given again.
        offer.end('accepted', { forced });

        await carryOut(settled, ruleRegistry, offer);

        return 'accepted';
      } catch (error) {
        // One that can't be looked at is over, rather than left to be answered out of turn.
        if (offer.isStanding()) {
          offer.end('lapsed', { lapse: 'invalid' });
        }

        throw error;
      } finally {
        beingAnswered.delete(offer);
      }
    });

/**
 * Answers an offer, and carries out its deal if it's accepted and can still be made; if it can't, it lapses. One that a
 *  rule accepts for its player (`OfferBinds`) is accepted whatever they answer. Rejects if it isn't waiting on an answer.
 */
export const answerOffer = async (
  dependencies: OfferDependencies,
  offer: Offer,
  accepted: boolean
): Promise<OfferOutcome> => {
  if (
    !offer.isStanding() ||
    !offer.isPut() ||
    beingAnswered.has(offer) ||
    !dependencies.interactionRegistry.entries().includes(offer)
  ) {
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

/**
 * As `player`'s turn starts: each offer to them is put to them. Where `isPlayed`, it's theirs to answer, and any a rule
 *  accepts for them (`OfferBinds`) is accepted now; a turn the computer is minding for someone who is away accepts
 *  nothing. Answers those a rule accepted, any of which may have lapsed instead, as its deal could no longer be made.
 *
 * Anything they sent on an earlier turn that still stands never had one to be answered in, and lapses.
 */
export const startTurn = async (
  dependencies: OfferDependencies,
  player: Player,
  { isPlayed = true }: { isPlayed?: boolean } = {}
): Promise<Offer[]> => {
  const offers = offersOf(dependencies, player).filter(
    (offer) => offer.isStanding() && !beingAnswered.has(offer)
  );

  offers
    .filter(
      (offer) =>
        // Not one sent this turn, as a saved game may be taken up part way through one.
        offer.by() === player && offer.when() < dependencies.turn.value()
    )
    .forEach((offer) => offer.end('lapsed', { lapse: 'unanswered' }));

  offers
    .filter((offer) => offer.to() === player)
    .forEach((offer) => offer.put());

  if (!isPlayed) {
    return [];
  }

  const bound = offersPutTo(dependencies, player).filter(
    (offer) =>
      !beingAnswered.has(offer) && isBound(dependencies.ruleRegistry, offer)
  );

  // All at once, so that none can be answered another way while the ones before it are carried out.
  bound.forEach((offer) => beingAnswered.add(offer));

  const answers = await Promise.allSettled(
      bound.map((offer) => accept(dependencies, offer, true))
    ),
    failed = answers.find(
      (answer): answer is PromiseRejectedResult => answer.status === 'rejected'
    );

  // Said once the rest are done.
  if (failed !== undefined) {
    throw failed.reason;
  }

  return bound;
};

/** Drops every offer `player` has sent or been sent, as they're out of the game. */
export const dropOffers = (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
): void =>
  offersOf({ interactionRegistry }, player).forEach((offer) =>
    interactionRegistry.unregister(offer)
  );

/** As `player`'s turn ends: what was put to them and not answered lapses. */
export const endTurn = (
  dependencies: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
): void =>
  offersPutTo(dependencies, player)
    .filter((offer) => !beingAnswered.has(offer))
    .forEach((offer) => offer.end('lapsed', { lapse: 'unanswered' }));

/** What became of the offers `player` sent, once: each is forgotten as it's told. */
export const takeNews = (
  { interactionRegistry }: Pick<Dependencies, 'interactionRegistry'>,
  player: Player
): Offer[] => {
  const over = offersOf({ interactionRegistry }, player).filter(
    (offer) =>
      offer.by() === player &&
      !offer.isStanding() &&
      // Accepted, and still being carried out.
      !beingAnswered.has(offer)
  );

  over.forEach((offer) => interactionRegistry.unregister(offer));

  return over;
};
