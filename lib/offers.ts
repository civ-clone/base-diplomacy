import {
  DealFailure,
  checkDeal,
  checkSide,
  settle,
} from '@civ-clone/core-deal/settle';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from './Dependencies';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import MayOffer from '../Rules/MayOffer';
import Offer, { OfferOutcome } from '../Offer';
import OfferBinds from '../Rules/OfferBinds';
import Player from '@civ-clone/core-player/Player';
import { carryOut } from '@civ-clone/core-deal/carryOut';

// Offers between players outside any meeting (civ-clone/web-renderer#1835). Whoever runs the game's turns calls these:
//  `startTurn` and `endTurn` as any player's turn does, and the rest for a player's orders.
//
// An offer lapses at the end of the first turn of the player it's to that starts after it was sent, so it's always
//  answered or over before the player who sent it plays again. What became of it stays until they're told (`takeNews`).

type OfferDependencies = Pick<
  Dependencies,
  'interactionRegistry' | 'ruleRegistry' | 'turn'
>;

/** Why an offer can't be sent: the two can't reach each other, it has nothing on it, or its deal can't be made. */
export class OfferRefused {
  readonly failure: DealFailure | null;
  readonly reason: 'deal' | 'empty' | 'may-not-offer';

  constructor(
    reason: 'deal' | 'empty' | 'may-not-offer',
    failure: DealFailure | null = null
  ) {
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
 * Sends `deal`, in place of any other its player has standing with the same one. Only what they give is checked
 *  (`checkSide`): the rest is when it's accepted, as refusing it now would tell them what the other has.
 */
export const makeOffer = (
  { interactionRegistry, ruleRegistry, turn }: OfferDependencies,
  deal: Deal
): Offer | OfferRefused => {
  if (!mayOffer({ ruleRegistry }, deal.by(), deal.other())) {
    return new OfferRefused('may-not-offer');
  }

  if (deal.terms().length === 0) {
    return new OfferRefused('empty');
  }

  const offer = new Offer(deal, ruleRegistry, turn),
    failure = checkSide(deal, deal.by(), ruleRegistry, offer);

  if (failure !== null) {
    return new OfferRefused('deal', failure);
  }

  const replaced = standingOffer(
    { interactionRegistry },
    deal.by(),
    deal.other()
  );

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
  if (!offer.isStanding() || beingAnswered.has(offer)) {
    throw new TypeError('That offer no longer stands.');
  }

  interactionRegistry.unregister(offer);
};

/**
 * Answers an offer, and carries out its deal if it's accepted and can still be made; if it can't, it lapses. Throws if it
 *  isn't waiting on an answer.
 */
export const answerOffer = (
  { interactionRegistry, ruleRegistry }: OfferDependencies,
  offer: Offer,
  accept: boolean,
  { forced = false }: { forced?: boolean } = {}
): Promise<OfferOutcome> => {
  if (
    !offer.isStanding() ||
    !offer.isPut() ||
    beingAnswered.has(offer) ||
    !interactionRegistry.entries().includes(offer)
  ) {
    throw new TypeError('That offer isn’t waiting on an answer.');
  }

  if (!accept) {
    offer.end('declined');

    return Promise.resolve('declined' as OfferOutcome);
  }

  beingAnswered.add(offer);

  return inTurn(interactionRegistry, async (): Promise<OfferOutcome> => {
    try {
      const settled = await settle(offer.deal(), ruleRegistry, offer),
        // Filling in an open term waits on a player, and something may have changed by then.
        failure =
          settled instanceof DealFailure
            ? settled
            : checkDeal(settled, ruleRegistry, offer);

      if (failure !== null) {
        offer.end('lapsed', { lapse: failure.reason });

        return 'lapsed';
      }

      // Before it's carried out, so that a rule which throws part way can't have it given again.
      offer.end('accepted', { forced });

      await carryOut(settled as Deal, ruleRegistry, offer);

      return 'accepted';
    } finally {
      beingAnswered.delete(offer);
    }
  });
};

/**
 * As `player`'s turn starts: each offer to them is put to them. Where `isPlayed`, it's theirs to answer, and any a rule
 *  accepts for them (`OfferBinds`) is accepted now; a turn the computer is minding for someone who is away accepts
 *  nothing. Answers those that were.
 *
 * Anything they sent that still stands never had a turn to be answered in, and lapses.
 */
export const startTurn = async (
  dependencies: OfferDependencies,
  player: Player,
  { isPlayed = true }: { isPlayed?: boolean } = {}
): Promise<Offer[]> => {
  const offers = offersOf(dependencies, player).filter((offer) =>
    offer.isStanding()
  );

  offers
    .filter((offer) => offer.by() === player)
    .forEach((offer) => offer.end('lapsed', { lapse: 'unanswered' }));

  offers
    .filter((offer) => offer.to() === player)
    .forEach((offer) => offer.put());

  return isPlayed ? bindOffers(dependencies, player) : [];
};

/**
 * Accepts what a rule accepts for `player` of the offers put to them: for a player who takes over a turn the computer
 *  began for them, as `startTurn` does at the start of one.
 */
export const bindOffers = async (
  dependencies: OfferDependencies,
  player: Player
): Promise<Offer[]> => {
  const bound = offersPutTo(dependencies, player).filter((offer) =>
    dependencies.ruleRegistry
      .process(OfferBinds, offer)
      .some((answer) => answer)
  );

  for (const offer of bound) {
    await answerOffer(dependencies, offer, true, { forced: true });
  }

  return bound;
};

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
