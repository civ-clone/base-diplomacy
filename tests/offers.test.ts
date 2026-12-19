import Offer, { OfferOutcome } from '../Offer';
import {
  OfferRefused,
  answerOffer,
  bindOffers,
  endTurn,
  makeOffer,
  mayOffer,
  offersPutTo,
  standingOffer,
  startTurn,
  takeNews,
  withdrawOffer,
} from '../lib/offers';
import { kindIs, termIs } from '@civ-clone/core-deal/criteria';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import MayOffer from '../Rules/MayOffer';
import OfferBinds from '../Rules/OfferBinds';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Term from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermOrder from '@civ-clone/core-deal/Rules/TermOrder';
import TermValid from '@civ-clone/core-deal/Rules/TermValid';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import { expect } from 'chai';

class CoinTerm extends Term {}

describe('offers between players', (): void => {
  const setUp = () => {
    const ruleRegistry = new RuleRegistry(),
      interactionRegistry = new InteractionRegistry(),
      turn = new Turn(ruleRegistry),
      dependencies = { interactionRegistry, ruleRegistry, turn },
      [a, b, c] = [1, 2, 3].map(() => new Player(ruleRegistry)),
      given: string[] = [],
      // Whoever has no coin left to give.
      broke = new Set<Player>(),
      coin = (from: Player, to: Player) => new CoinTerm(from, to),
      peace = (by: Player, to: Player) =>
        new Deal(by, to, new PeaceTerm(by, to), new PeaceTerm(to, by)),
      sent = (deal: Deal): Offer => {
        const offer = makeOffer(dependencies, deal);

        if (offer instanceof OfferRefused) {
          throw new Error(`${offer.reason} ${offer.failure?.reason}`);
        }

        return offer;
      },
      kept = (): number => interactionRegistry.length;

    [CoinTerm, PeaceTerm].forEach((kind) =>
      ruleRegistry.register(
        new TermInRules(kindIs(kind as any), new Effect((): boolean => true)),
        new TermCarriedOut(
          `test:${kind.name}`,
          termIs(kind as any),
          new Effect((term: Term): void => {
            given.push(`${term.from() === a ? 'a' : 'b'} ${kind.name}`);
          })
        )
      )
    );
    ruleRegistry.register(
      new MayOffer(
        new Effect((player: Player, other: Player): boolean =>
          [player, other].every((one) => one !== c)
        )
      ),
      new TermValid(
        termIs(CoinTerm as any),
        new Effect((term: Term): boolean => !broke.has(term.from()))
      )
    );

    return {
      a,
      b,
      broke,
      c,
      coin,
      dependencies,
      given,
      kept,
      peace,
      ruleRegistry,
      sent,
    };
  };

  it('should carry out a deal accepted on the other’s turn, and tell the sender once', async (): Promise<void> => {
    const { a, b, dependencies, given, kept, peace, sent } = setUp(),
      offer = sent(peace(a, b));

    expect(standingOffer(dependencies, a, b)).equal(offer);
    expect(standingOffer(dependencies, b, a)).null;
    expect(offersPutTo(dependencies, b)).eql([]);
    expect(() => answerOffer(dependencies, offer, true)).throw(TypeError);

    endTurn(dependencies, a);
    expect(await startTurn(dependencies, b)).eql([]);
    expect(offersPutTo(dependencies, b)).eql([offer]);
    expect(offersPutTo(dependencies, a)).eql([]);

    expect(await answerOffer(dependencies, offer, true)).equal('accepted');
    // A treaty is made once, though both sign it.
    expect(given).eql(['a PeaceTerm']);
    expect([offer.outcome(), offer.forced(), offer.lapse()]).eql([
      'accepted',
      false,
      null,
    ]);
    expect(() => answerOffer(dependencies, offer, false)).throw(TypeError);

    endTurn(dependencies, b);
    expect(takeNews(dependencies, b)).eql([]);
    expect(takeNews(dependencies, a)).eql([offer]);
    expect(takeNews(dependencies, a)).eql([]);
    expect(kept()).equal(0);
  });

  it('should give nothing when declined, or left alone to the end of their turn', async (): Promise<void> => {
    const { a, b, dependencies, given, peace, sent } = setUp(),
      declined = sent(peace(a, b));

    await startTurn(dependencies, b);
    expect(await answerOffer(dependencies, declined, false)).equal('declined');

    const ignored = sent(peace(a, b));

    // Sent since their turn started, so it waits for their next.
    endTurn(dependencies, b);
    expect(ignored.isStanding()).true;
    await startTurn(dependencies, b);
    endTurn(dependencies, b);
    expect([ignored.outcome(), ignored.lapse()]).eql(['lapsed', 'unanswered']);
    expect(takeNews(dependencies, a)).eql([declined, ignored]);
    expect(given).eql([]);
  });

  it('should have one stand each way, with nothing left of one replaced or withdrawn', async (): Promise<void> => {
    const { a, b, dependencies, kept, peace, sent } = setUp(),
      first = sent(peace(a, b)),
      second = sent(peace(a, b)),
      back = sent(peace(b, a));

    expect(standingOffer(dependencies, a, b)).equal(second);
    expect(standingOffer(dependencies, b, a)).equal(back);
    expect(kept()).equal(2);

    withdrawOffer(dependencies, second);
    withdrawOffer(dependencies, back);
    expect(kept()).equal(0);

    await startTurn(dependencies, b);
    expect(() => answerOffer(dependencies, first, true)).throw(TypeError);

    const third = sent(peace(a, b));

    await startTurn(dependencies, b);
    await answerOffer(dependencies, third, false);
    expect(() => withdrawOffer(dependencies, third)).throw(TypeError);
  });

  it('should say nothing of what the other has as it’s sent, and lapse when they can’t give it', async (): Promise<void> => {
    const { a, b, broke, coin, dependencies, given, sent } = setUp();

    broke.add(b);

    const offer = sent(new Deal(a, b, coin(a, b), coin(b, a)));

    await startTurn(dependencies, b);
    expect(await answerOffer(dependencies, offer, true)).equal('lapsed');
    expect(offer.lapse()).equal('invalid');
    expect(given).eql([]);

    broke.add(a);

    const refused = makeOffer(dependencies, new Deal(a, b, coin(a, b)));

    expect(
      refused instanceof OfferRefused && [
        refused.reason,
        refused.failure!.reason,
      ]
    ).eql(['deal', 'invalid']);
  });

  it('should be refused to a player who can’t be sent any, with nothing on it, or of what may not be offered, changing nothing', (): void => {
    const { a, b, c, dependencies, kept, peace, ruleRegistry, sent } = setUp(),
      why = (deal: Deal) => {
        const offer = makeOffer(dependencies, deal);

        return offer instanceof OfferRefused ? offer.reason : null;
      };

    expect([mayOffer(dependencies, a, b), mayOffer(dependencies, a, a)]).eql([
      true,
      false,
    ]);
    expect(why(peace(a, c))).equal('may-not-offer');
    expect(why(new Deal(a, b))).equal('empty');

    const standing = sent(peace(a, b));

    ruleRegistry.register(
      new TermAvailable(
        new Criterion(
          (term: Term, deal: Deal, putAs: unknown): boolean =>
            putAs instanceof Offer
        ),
        new Effect((): boolean => false)
      )
    );
    expect(why(peace(a, b))).equal('deal');
    // The one before it isn't replaced by one that can't be sent.
    expect(standingOffer(dependencies, a, b)).equal(standing);
    expect(kept()).equal(1);
    expect(mayOffer({ ruleRegistry: new RuleRegistry() }, a, b)).false;
  });

  it('should be accepted for a player a rule binds, as it’s put to them, but not while the computer minds their seat', async (): Promise<void> => {
    const { a, b, dependencies, given, peace, ruleRegistry, sent } = setUp();

    ruleRegistry.register(
      new OfferBinds(new Effect((offer: Offer): boolean => offer.to() === b))
    );

    const minded = sent(peace(a, b));

    expect(await startTurn(dependencies, b, { isPlayed: false })).eql([]);
    expect(minded.isStanding()).true;
    // Back part way through the turn.
    expect(await bindOffers(dependencies, b)).eql([minded]);
    expect([minded.outcome(), minded.forced()]).eql(['accepted', true]);
    expect(given.length).equal(1);

    const bound = sent(peace(a, b));

    expect(await startTurn(dependencies, b)).eql([bound]);
    expect(() => answerOffer(dependencies, bound, false)).throw(TypeError);
  });

  it('should carry out two accepted together one after the other, so nothing is given twice', async (): Promise<void> => {
    const { a, b, broke, coin, dependencies, given, ruleRegistry } = setUp(),
      d = new Player(ruleRegistry);

    // One coin, spent as it's given.
    ruleRegistry.register(
      new TermCarriedOut(
        'test:spent',
        termIs(CoinTerm as any),
        new Effect((term: Term): void => {
          broke.add(term.from());
        })
      )
    );

    const offers = [a, d].map(
      (by) => makeOffer(dependencies, new Deal(by, b, coin(b, by))) as Offer
    );

    await startTurn(dependencies, b);

    const answers = offers.map((offer) =>
      answerOffer(dependencies, offer, true)
    );

    // Under way: not to be answered again, withdrawn, or ended with the turn.
    expect(() => answerOffer(dependencies, offers[0], false)).throw(TypeError);
    expect(() => withdrawOffer(dependencies, offers[0])).throw(TypeError);
    endTurn(dependencies, b);
    expect(await Promise.all(answers)).eql([
      'accepted',
      'lapsed',
    ] as OfferOutcome[]);
    expect(given).eql(['b CoinTerm']);
  });

  it('should finish one before the next is looked at, however long its terms take', async (): Promise<void> => {
    const { a, b, broke, coin, dependencies, given, ruleRegistry } = setUp(),
      d = new Player(ruleRegistry);

    class SlowTerm extends Term {}

    ruleRegistry.register(
      new TermInRules(kindIs(SlowTerm), new Effect((): boolean => true)),
      new TermOrder(termIs(SlowTerm), new Effect((): number => 0)),
      new TermCarriedOut(
        'test:slow',
        termIs(SlowTerm),
        new Effect(
          (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 1))
        )
      ),
      new TermCarriedOut(
        'test:spent',
        termIs(CoinTerm as any),
        new Effect((term: Term): void => {
          broke.add(term.from());
        })
      )
    );

    const [slow, quick] = [
      new Deal(a, b, new SlowTerm(b, a), coin(b, a)),
      new Deal(d, b, coin(b, d)),
    ].map((deal) => makeOffer(dependencies, deal) as Offer);

    await startTurn(dependencies, b);

    const answers = [slow, quick].map((offer) =>
      answerOffer(dependencies, offer, true)
    );

    while (slow.isStanding()) {
      await Promise.resolve();
    }

    // Accepted, but not yet all given.
    expect(takeNews(dependencies, a)).eql([]);
    expect(await Promise.all(answers)).eql([
      'accepted',
      'lapsed',
    ] as OfferOutcome[]);
    expect(given).eql(['b CoinTerm']);
    expect(takeNews(dependencies, a)).eql([slow]);
  });

  it('should lapse where the other never had a turn to answer it in', async (): Promise<void> => {
    const { a, b, dependencies, peace, sent } = setUp(),
      offer = sent(peace(a, b));

    await startTurn(dependencies, a);
    expect(offer.lapse()).equal('unanswered');
    expect(takeNews(dependencies, a)).eql([offer]);
  });
});
