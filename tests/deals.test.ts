import { Bronze, position } from './lib/position';
import { MeetingDeals, meetingDeals } from '../lib/meetingDeals';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Lapsed from '@civ-clone/core-diplomacy/Proposal/Lapsed';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Step from '@civ-clone/core-diplomacy/Rules/Negotiation/Step';
import Term, { TermType } from '@civ-clone/core-deal/Term';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermValid from '@civ-clone/core-deal/Rules/TermValid';
import { activeDeclarations } from '../lib/declareWar';
import answer from '@civ-clone/core-diplomacy/Negotiation/answer';
import { carryOut } from '@civ-clone/core-deal/carryOut';
import { expect } from 'chai';
import { kindIs } from '@civ-clone/core-deal/criteria';
import { meetingFor } from '../lib/meeting';
import { meetingSteps } from '../lib/meetingSteps';
import { takenBy } from '../lib/exchanged';
import termRules from '../lib/rules/terms';

const everyKind: TermType[] = [AdvanceTerm, EndTreatyTerm, GoldTerm, PeaceTerm],
  setUp = (kinds: TermType[] = everyKind) => {
    const built = position([{}, { human: true }, {}]);

    built.ruleRegistry.register(
      ...kinds.map(
        (kind) => new TermInRules(kindIs(kind), new Effect(() => true))
      )
    );

    return { ...built, deals: meetingDeals(built.dependencies) };
  };

describe('meetingDeals', (): void => {
  // Each term as its kind, who gives it, and what it says.
  const read = (players: Player[], deal: Deal | null): string[] | null =>
      deal === null
        ? null
        : deal.terms().map((term: Term): string => {
            const what =
              term instanceof GoldTerm
                ? ` ${term.amount()}`
                : term instanceof AdvanceTerm
                ? ` ${term.advance().name}`
                : term instanceof EndTreatyTerm
                ? ` ${term.treaty().name} with ${players.indexOf(term.with())}`
                : term instanceof OpenTerm
                ? ` ${term
                    .kinds()
                    .map(({ name }) => name)} by ${players.indexOf(
                    term.filledBy()
                  )}`
                : '';

            return `${players.indexOf(term.from())}: ${
              term.constructor.name
            }${what}`;
          }),
    bronze = { sourceClass: () => Bronze } as any,
    each: [
      string,
      (deals: MeetingDeals, players: Player[]) => Deal | null,
      string[],
      TermType[]
    ][] = [
      [
        'an exchange of knowledge, each picking what they learn',
        (deals, [by, other]) => deals.exchange(by, other),
        ['0: OpenTerm AdvanceTerm by 1', '1: OpenTerm AdvanceTerm by 0'],
        [AdvanceTerm],
      ],
      [
        'a call to cancel a treaty',
        (deals, [by, other, enemy]) => deals.cancelTreaty(by, other, enemy),
        ['1: EndTreatyTerm Peace with 2'],
        [EndTreatyTerm],
      ],
      [
        'tribute in gold',
        (deals, [by, other]) => deals.tribute(by, other, new Gold(100)),
        ['1: GoldTerm 100'],
        [GoldTerm],
      ],
      [
        'tribute of an advance',
        (deals, [by, other]) => deals.tribute(by, other, bronze),
        ['1: AdvanceTerm Bronze'],
        [AdvanceTerm],
      ],
      [
        'peace',
        (deals, [by, other]) => deals.peace(by, other),
        ['0: PeaceTerm', '1: PeaceTerm'],
        [PeaceTerm],
      ],
      [
        'peace with gifts, in the order they are given',
        (deals, [by, other]) => deals.peace(by, other, [bronze, new Gold(50)]),
        [
          '0: AdvanceTerm Bronze',
          '0: GoldTerm 50',
          '0: PeaceTerm',
          '1: PeaceTerm',
        ],
        [AdvanceTerm, GoldTerm, PeaceTerm],
      ],
      [
        'a call to war',
        (deals, [by, other, enemy]) => deals.joinWar(by, other, enemy, null),
        ['0: PeaceTerm', '1: PeaceTerm', '1: EndTreatyTerm Peace with 2'],
        [PeaceTerm, EndTreatyTerm],
      ],
      [
        'a call to war with gold',
        (deals, [by, other, enemy]) =>
          deals.joinWar(by, other, enemy, new Gold(150)),
        [
          '0: GoldTerm 150',
          '0: PeaceTerm',
          '1: PeaceTerm',
          '1: EndTreatyTerm Peace with 2',
        ],
        [GoldTerm, PeaceTerm, EndTreatyTerm],
      ],
    ];

  each.forEach(([name, put, terms, needs]): void => {
    it(`has ${name}`, (): void => {
      const { deals, players } = setUp(),
        deal = put(deals, players);

      expect(read(players, deal)).eql(terms);
      expect(deal!.by() === players[0]).true;
    });

    needs.forEach((kind): void => {
      it(`puts no deal for ${name} in a game without ${kind.name}`, (): void => {
        const { deals, players } = setUp(
          everyKind.filter((each) => each !== kind)
        );

        expect(put(deals, players)).null;
      });
    });
  });
});

describe('the terms that change a treaty', (): void => {
  it('make the one peace of the two, and end only the treaty named, by whoever gives it', async (): Promise<void> => {
    const { deals, dependencies, interactionRegistry, players, ruleRegistry } =
        setUp(),
      [by, other, enemy] = players,
      peace = (one: Player, two: Player): Peace[] =>
        activeDeclarations(dependencies, Peace, one, two) as Peace[],
      ended = new Peace(other, enemy, new Never(), ruleRegistry),
      kept = new Peace(by, enemy, new Never(), ruleRegistry);

    ruleRegistry.register(...termRules('x', dependencies));
    interactionRegistry.register(ended, kept);

    await carryOut(deals.joinWar(by, other, enemy, null)!, ruleRegistry);

    expect(peace(by, other)).length(1);
    expect(peace(other, enemy)).length(0);
    expect(ended.expired()).true;
    expect(peace(by, enemy)).length(1);

    // Already at peace: there is still the one.
    await carryOut(deals.peace(other, by)!, ruleRegistry);

    expect(peace(by, other)).length(1);
  });
});

describe('meetingSteps with deals', (): void => {
  const meet = async (valid: boolean): Promise<Negotiation> => {
    const { dependencies, deals, players, readers, ruleRegistry } = setUp(),
      steps = meetingSteps(
        dependencies,
        {
          meeting: (negotiation: Negotiation) =>
            meetingFor(
              dependencies,
              {
                isHuman: readers.isHuman,
                hasSenate: readers.hasSenate,
                wouldGoToWar: () => false,
                stance: () => ({
                  atPeace: false,
                  enemyAtPeaceWithOther: null,
                  fear: 0,
                  hostile: false,
                  mode: 1,
                  sham: false,
                  tribute: 0,
                  ultimatum: false,
                  wasHostile: false,
                }),
                changeGovernment: () => {},
              },
              negotiation,
              () => 0
            ),
          hasSenate: readers.hasSenate,
          deals,
          advanceTaken: () => {
            throw new Error('Nothing is exchanged here.');
          },
          takenBy,
        },
        {
          openKnowledge: 6,
          provokingTribute: 50,
          goldUnit: 50,
          advanceGiftFear: 4,
          goldGift: () => 0,
        }
      );

    ruleRegistry.register(
      ...termRules('x', dependencies),
      new TermValid(new Effect(() => valid)),
      ...steps.map(
        ([applies, next]) =>
          new Step(
            new Criterion(
              (negotiation: Negotiation): boolean =>
                applies(negotiation) && next(negotiation) !== null
            ),
            new Effect(
              (negotiation: Negotiation): IAction => next(negotiation)!
            )
          )
      )
    );

    const negotiation = new Negotiation(players[0], players[1], ruleRegistry);

    for (let i = 0; i < 20 && !negotiation.terminated(); i++) {
      const [step] = negotiation.nextSteps();

      if (step instanceof Resolution) {
        await answer(step, ruleRegistry);
      } else {
        negotiation.proceed(step);
      }
    }

    return negotiation;
  };

  it('puts the deal with the proposal, and it is given as the proposal is accepted', async (): Promise<void> => {
    const negotiation = await meet(true),
      offer = negotiation
        .interactions()
        .find((action): action is OfferPeace => action instanceof OfferPeace)!;

    expect(offer.deal()!.terms()).length(2);
    expect(offer.settled()).not.null;
    expect(offer.resolution()).instanceof(Accept);
    expect(negotiation.terminated()).true;
  });

  it('ends the meeting, and puts nothing again, when a deal agreed to can’t be carried out', async (): Promise<void> => {
    const names = (await meet(false))
      .interactions()
      .map((action) => action.constructor.name);

    expect(names.slice(-3)).eql(['OfferPeace', Lapsed.name, 'Terminate']);
    expect(names.filter((name) => name === 'OfferPeace')).length(1);
  });
});
