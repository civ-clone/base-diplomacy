import Offer, { OfferOutcome } from '../Offer';
import {
  OfferRefused,
  answerOffer,
  dropOffers,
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
import TermOffered from '../Rules/TermOffered';
import { expect } from 'chai';
import offerRules from '../lib/rules/offers';

class CoinTerm extends Term {}

class SlowTerm extends Term {}

const rejected = async (answer: Promise<unknown>): Promise<string | null> =>
  answer.then(
    () => null,
    (error) => error.constructor.name
  );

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
    expect(await rejected(answerOffer(dependencies, offer, true))).equal(
      'TypeError'
    );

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
    expect(await rejected(answerOffer(dependencies, offer, false))).equal(
      'TypeError'
    );

    endTurn(dependencies, b);
    expect(takeNews(dependencies, b)).eql([]);
    expect(takeNews(dependencies, a)).eql([offer]);
    expect(takeNews(dependencies, a)).eql([]);
    expect(kept()).equal(0);
  });

  it('should make a game’s own kind of offer, answered as any other', async (): Promise<void> => {
    class Demand extends Offer {
      readonly why: string;

      constructor(
        deal: Deal,
        ruleRegistry: RuleRegistry,
        turn: Turn,
        why: string
      ) {
        super(deal, ruleRegistry, turn);

        this.why = why;
      }
    }

    const { a, b, coin, dependencies, given, kept, peace, sent } = setUp(),
      demanded = (): Demand =>
        makeOffer(
          dependencies,
          new Deal(a, b, coin(b, a)),
          (deal, ruleRegistry, turn) =>
            new Demand(deal, ruleRegistry, turn, 'tribute')
        ) as Demand;

    dependencies.turn.increment();
    demanded();
    sent(peace(a, b));

    // Each in the place of the one before, whatever kind it is.
    const offer = demanded();

    expect(kept()).equal(1);
    expect(offer).instanceOf(Demand);
    expect(offer.when()).equal(dependencies.turn.value());
    expect(standingOffer(dependencies, a, b)).equal(offer);
    await startTurn(dependencies, b);
    expect(await answerOffer(dependencies, offer, true)).equal('accepted');
    expect(given).eql(['b CoinTerm']);
    expect(takeNews(dependencies, a).map((news) => (news as Demand).why)).eql([
      'tribute',
    ]);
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
    expect(await rejected(answerOffer(dependencies, first, true))).equal(
      'TypeError'
    );

    const third = sent(peace(a, b));

    await startTurn(dependencies, b);
    await answerOffer(dependencies, third, false);
    expect(() => withdrawOffer(dependencies, third)).throw(TypeError);

    // One put to them, and then taken back.
    const fourth = sent(peace(a, b));

    await startTurn(dependencies, b);
    withdrawOffer(dependencies, fourth);
    expect(() => withdrawOffer(dependencies, fourth)).throw(TypeError);
    expect(await rejected(answerOffer(dependencies, fourth, true))).equal(
      'TypeError'
    );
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
    // Back part way through the turn: their answer is their Senate's.
    expect(await answerOffer(dependencies, minded, false)).equal('accepted');
    expect([minded.outcome(), minded.forced()]).eql(['accepted', true]);
    expect(given.length).equal(1);

    const bound = sent(peace(a, b));

    expect(await startTurn(dependencies, b)).eql([bound]);
    expect(await rejected(answerOffer(dependencies, bound, false))).equal(
      'TypeError'
    );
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
      ),
      again = rejected(answerOffer(dependencies, offers[0], false)),
      instead = makeOffer(dependencies, new Deal(a, b, coin(a, b)));

    // Under way: not to be answered again, replaced, withdrawn, or ended with the turn.
    expect((instead as OfferRefused).reason).equal('being-answered');
    expect(() => withdrawOffer(dependencies, offers[0])).throw(TypeError);
    endTurn(dependencies, b);
    expect(await again).equal('TypeError');
    expect(await Promise.all(answers)).eql([
      'accepted',
      'lapsed',
    ] as OfferOutcome[]);
    expect(given).eql(['b CoinTerm']);
  });

  it('should finish one before the next is looked at, however long its terms take', async (): Promise<void> => {
    const { a, b, broke, coin, dependencies, given, ruleRegistry } = setUp(),
      d = new Player(ruleRegistry);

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

    for (let i = 0; i < 1000 && slow.isStanding(); i++) {
      await Promise.resolve();
    }

    expect(slow.isStanding()).false;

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
      { turn } = dependencies;

    turn.set(7);

    const offer = sent(peace(a, b));

    expect(offer.when()).equal(7);
    // A saved game taken up again in the same turn.
    await startTurn(dependencies, a);
    expect(offer.isStanding()).true;

    turn.set(8);
    await startTurn(dependencies, a);
    expect(offer.lapse()).equal('unanswered');
    // Not told yet, as where the computer played that turn.
    await startTurn(dependencies, a);
    expect(takeNews(dependencies, a)).eql([offer]);
  });

  /** Takes a while to give, or never can be where it `throws`. */
  const slowly = (
    { ruleRegistry }: ReturnType<typeof setUp>,
    throws: boolean = false
  ): void =>
    ruleRegistry.register(
      new TermInRules(kindIs(SlowTerm), new Effect((): boolean => true)),
      new TermCarriedOut(
        'test:slow',
        termIs(SlowTerm),
        new Effect(async (): Promise<void> => {
          await new Promise((resolve) => setTimeout(resolve, 1));

          if (throws) {
            throw new RangeError('It broke.');
          }
        })
      )
    );

  it('should still be carried out where the next turn starts before it has been', async (): Promise<void> => {
    const set = setUp(),
      { a, b, coin, dependencies, given, ruleRegistry } = set,
      d = new Player(ruleRegistry);

    slowly(set);

    const [first, second] = [
      new Deal(d, b, new SlowTerm(b, d)),
      new Deal(a, b, coin(b, a)),
    ].map((deal) => makeOffer(dependencies, deal) as Offer);

    await startTurn(dependencies, b);

    const answers = [first, second].map((offer) =>
      answerOffer(dependencies, offer, true)
    );

    endTurn(dependencies, b);
    dependencies.turn.set(9);
    await startTurn(dependencies, a);
    expect(second.isStanding()).true;
    expect(await Promise.all(answers)).eql(['accepted', 'accepted']);
    expect(given).eql(['b CoinTerm']);
  });

  it('should accept all that a rule binds, whatever becomes of one of them, and then say what went wrong', async (): Promise<void> => {
    const set = setUp(),
      { a, b, coin, dependencies, given, ruleRegistry } = set,
      d = new Player(ruleRegistry);

    slowly(set, true);
    ruleRegistry.register(new OfferBinds(new Effect((): boolean => true)));

    const [broken, other] = [
        new Deal(d, b, new SlowTerm(b, d)),
        new Deal(a, b, coin(b, a)),
      ].map((deal) => makeOffer(dependencies, deal) as Offer),
      starting = rejected(startTurn(dependencies, b));

    // None can be got out of while the first is carried out.
    expect(() => withdrawOffer(dependencies, other)).throw(TypeError);
    expect(await rejected(answerOffer(dependencies, other, false))).equal(
      'TypeError'
    );
    expect(await starting).equal('RangeError');
    expect([broken.outcome(), other.outcome()]).eql(['accepted', 'accepted']);
    expect(given).eql(['b CoinTerm']);
  });

  it('should be over when its deal can’t be looked at, and hold up none after it', async (): Promise<void> => {
    const { a, b, coin, dependencies, peace, ruleRegistry, sent } = setUp();
    let breaks = false;

    ruleRegistry.register(
      new TermValid(
        termIs(CoinTerm as any),
        new Effect((): boolean => {
          if (breaks) {
            throw new RangeError('It broke.');
          }

          return true;
        })
      )
    );

    const offer = sent(new Deal(a, b, coin(a, b)));

    await startTurn(dependencies, b);
    breaks = true;
    expect(await rejected(answerOffer(dependencies, offer, true))).equal(
      'RangeError'
    );
    expect(offer.outcome()).equal('lapsed');

    const next = sent(peace(a, b));

    await startTurn(dependencies, b);
    expect(await answerOffer(dependencies, next, true)).equal('accepted');
  });

  it('should lapse where whoever sent it can’t be dealt with any more', async (): Promise<void> => {
    const { a, b, dependencies, given, kept, peace, ruleRegistry, sent } =
        setUp(),
      offer = sent(peace(a, b));
    let gone = false;

    ruleRegistry.register(
      // One rule saying no is enough.
      new MayOffer(new Effect((player: Player): boolean => !gone))
    );
    await startTurn(dependencies, b);
    gone = true;
    expect(mayOffer(dependencies, a, b)).false;
    expect(await answerOffer(dependencies, offer, true)).equal('lapsed');
    expect(offer.lapse()).equal('unavailable');
    expect(given).eql([]);

    gone = false;
    sent(peace(a, b));
    sent(peace(b, a));
    dropOffers(dependencies, a);
    expect(kept()).equal(0);
  });

  it('should let an add-on say what else may be on one, as a rule set has only peace', async (): Promise<void> => {
    const { a, b, coin, dependencies, given, peace, ruleRegistry, sent } =
        setUp(),
      refused = (deal: Deal): string | null => {
        const offer = makeOffer(dependencies, deal);

        return offer instanceof OfferRefused
          ? offer.failure?.reason ?? null
          : 'sent';
      };

    ruleRegistry.register(
      ...(offerRules('test', dependencies as any, {
        senateAccepts: () => false,
      }).filter(
        (rule) => rule instanceof TermAvailable || rule instanceof TermOffered
      ) as any[])
    );
    expect(refused(new Deal(a, b, coin(a, b)))).equal('unavailable');
    expect(refused(peace(a, b))).equal('sent');

    ruleRegistry.register(
      new TermOffered(
        termIs(CoinTerm as any) as any,
        new Effect((term: Term, deal: Deal, offer: Offer) => offer.by() === a)
      )
    );
    // Whoever is to give it is asked about as it's sent, and both as it's accepted.
    expect(refused(new Deal(b, a, coin(b, a)))).equal('unavailable');

    const offer = sent(new Deal(a, b, coin(a, b), coin(b, a)));

    await startTurn(dependencies, b);
    expect(await answerOffer(dependencies, offer, true)).equal('accepted');
    expect(given).eql(['a CoinTerm', 'b CoinTerm']);
  });
});
