import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { calm, knownMeeting, meetingFor, MeetingRules } from '../lib/meeting';
import {
  MeetingStepNumbers,
  MeetingStepRules,
  meetingSteps,
} from '../lib/meetingSteps';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Criterion from '@civ-clone/core-rule/Criterion';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Effect from '@civ-clone/core-rule/Effect';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import { Stance } from '../lib/stance';
import Step from '@civ-clone/core-diplomacy/Rules/Negotiation/Step';
import { expect } from 'chai';
import position from './lib/position';
import OpenedTalks from '../OpenedTalks';
import { takenBy } from '../lib/exchanged';

const calmStance = (): Stance => ({
  atPeace: false,
  enemyAtPeaceWithOther: null,
  fear: 0,
  hostile: false,
  mode: 1,
  sham: false,
  tribute: 0,
  ultimatum: false,
  wasHostile: false,
});

const setup = (humanOther: boolean, war: boolean, senate = false) => {
  const built = position([{ senate }, { human: humanOther }]),
    calls = { stance: 0, wouldGoToWar: 0 },
    rules: MeetingRules = {
      isHuman: built.readers.isHuman,
      hasSenate: built.readers.hasSenate,
      wouldGoToWar: () => (calls.wouldGoToWar++, war),
      stance: () => (calls.stance++, { ...calmStance(), hostile: true }),
      changeGovernment: () => {},
    };

  return { ...built, calls, rules };
};

const numbers: MeetingStepNumbers = {
  openKnowledge: 6,
  provokingTribute: 50,
  goldUnit: 50,
  advanceGiftFear: 4,
  goldGift: (fear: number): number => 2 * fear - 4,
};

describe('meetingFor', (): void => {
  it('is worked out once per negotiation', (): void => {
    const { calls, dependencies, players, rules, ruleRegistry } = setup(
        false,
        true
      ),
      negotiation = new Negotiation(players[0], players[1], ruleRegistry);

    expect(knownMeeting(negotiation)).null;

    const meeting = meetingFor(dependencies, rules, negotiation, () => 0);

    expect(meetingFor(dependencies, rules, negotiation, () => 0)).equal(
      meeting
    );
    expect(knownMeeting(negotiation)).equal(meeting);
    expect(calls.stance).equal(1);
    expect(meeting.firstContact).true;
    expect(meeting.computer).equal('war');
  });

  it('is still the first where a person asked for talks before it', (): void => {
    const { dependencies, players, rules, ruleRegistry } = setup(true, false),
      [computer, person] = players,
      opened = new OpenedTalks(person, computer, ruleRegistry),
      first = new Negotiation(computer, person, ruleRegistry),
      second = new Negotiation(computer, person, ruleRegistry),
      isFirst = (negotiation: Negotiation): boolean =>
        meetingFor(dependencies, rules, negotiation, () => 0).firstContact;

    dependencies.interactionRegistry.register(opened);
    expect(isFirst(first)).true;
    dependencies.interactionRegistry.register(first);
    expect(isFirst(second)).false;
  });

  it('decides peace between computer players unless one would go to war, and nothing for a person', (): void => {
    const peaceful = setup(false, false),
      senate = setup(false, true, true),
      person = setup(true, true),
      decide = ({ dependencies, players, rules, ruleRegistry }: any) =>
        meetingFor(
          dependencies,
          rules,
          new Negotiation(players[0], players[1], ruleRegistry),
          () => 0
        ).computer;

    expect(decide(peaceful)).equal('peace');
    // The second player would go to war too, and has no senate.
    expect(decide(senate)).equal('war');
    expect(decide(person)).null;

    // A senate is asked about the player it would keep its side from war with.
    const asked: Player[][] = [],
      { dependencies, players, rules, ruleRegistry } = setup(false, true);

    meetingFor(
      dependencies,
      {
        ...rules,
        hasSenate: (player: Player, other: Player): boolean => {
          asked.push([player, other]);

          return false;
        },
      },
      new Negotiation(players[0], players[1], ruleRegistry),
      () => 0
    );

    expect(asked).eql([[players[0], players[1]]]);
  });

  it('is calmed by what the other player gives', (): void => {
    const { dependencies, players, rules, ruleRegistry } = setup(true, false),
      negotiation = new Negotiation(players[0], players[1], ruleRegistry),
      meeting = meetingFor(dependencies, rules, negotiation, () => 0);

    expect(meeting.stance.hostile).true;

    calm({ by: () => players[0], negotiation: () => negotiation } as any);

    expect(meeting.stance.hostile).false;
  });
});

describe('meetingSteps', (): void => {
  const run = (
    humanOther: boolean,
    hostile: boolean,
    {
      stance = {},
      extraRules = {},
      extraNumbers = {},
      prefer = [],
    }: {
      stance?: Partial<Stance>;
      extraRules?: Partial<MeetingStepRules>;
      extraNumbers?: Partial<MeetingStepNumbers>;
      // The other player's answers, taken in turn when offered, in place of the first answer on offer.
      prefer?: string[];
    } = {}
  ): string[] => {
    const { dependencies, players, rules, ruleRegistry } = setup(
        humanOther,
        false
      ),
      steps = meetingSteps(
        dependencies,
        {
          meeting: (negotiation: Negotiation) =>
            meetingFor(
              dependencies,
              {
                ...rules,
                stance: () => ({ ...calmStance(), hostile, ...stance }),
              },
              negotiation,
              () => 0
            ),
          hasSenate: rules.hasSenate,
          advanceTaken: () => {
            throw new Error('Nothing is exchanged here.');
          },
          takenBy,
          ...extraRules,
        },
        { ...numbers, ...extraNumbers }
      ),
      log: string[] = [],
      wanted = [...prefer];

    ruleRegistry.register(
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
      const offered = negotiation.nextSteps(),
        preferred = offered.find((step) => step.constructor.name === wanted[0]),
        chosen = preferred ?? offered[0];

      if (preferred) {
        wanted.shift();
      }

      log.push(
        chosen instanceof Dialogue
          ? `${chosen.constructor.name}:${chosen.key()}`
          : chosen.constructor.name
      );

      negotiation.proceed(chosen);
    }

    return log;
  };

  it('has two computer players meet and decide', (): void => {
    expect(run(false, false)).eql([
      'Initiate',
      'Accept',
      'Dialogue:computer.peace',
      'Acknowledge',
      'Terminate',
    ]);
  });

  it('offers a person peace, or declares war at first contact', (): void => {
    expect(run(true, false)).eql([
      'Initiate',
      'Accept',
      'Dialogue:welcome.no-peace',
      'Acknowledge',
      'OfferPeace',
      'Accept',
      'Dialogue:accept-peace.neutral',
      'Acknowledge',
      'Terminate',
    ]);
    expect(run(true, true)).eql([
      'Initiate',
      'Accept',
      'Dialogue:welcome.no-peace',
      'Acknowledge',
      'Dialogue:declare-war.first-contact',
      'Acknowledge',
      'Terminate',
    ]);
  });

  // The hand-over at peace, the other player demanding tribute the computer player can't pay.
  const handover = [
    'Initiate',
    'Accept',
    'Dialogue:welcome.peace',
    'Acknowledge',
    'Dialogue:handover',
  ];

  it('takes a demand for nothing as a provocation from a leader that came hostile (#1789)', (): void => {
    expect(
      run(true, false, {
        stance: { atPeace: true, wasHostile: true },
        prefer: ['DemandTribute'],
      })
    ).eql([
      ...handover,
      'DemandTribute',
      'Dialogue:declare-war.provoked',
      'Acknowledge',
      'Terminate',
    ]);
    expect(
      run(true, false, {
        stance: { atPeace: true },
        prefer: ['DemandTribute'],
      })
    ).eql([...handover, 'DemandTribute', 'Decline', 'Terminate']);
  });

  it('offers no demand where the ruleset says none may be made (#1790)', (): void => {
    expect(
      run(true, false, {
        stance: { atPeace: true },
        extraRules: { mayDemand: () => false },
        prefer: ['DemandTribute'],
      })
    ).eql([...handover, 'Terminate']);
  });

  it('has a leader at peace that fears enough welcome and hand over at a border meeting, asking for nothing (#1797, #1938)', (): void => {
    const quiet = {
        stance: { atPeace: true, fear: 3 },
        extraNumbers: { quietFear: 2 },
      },
      // An enemy at peace with the other, whom a leader that isn't quiet asks it to break with.
      enemy = { enemyAtPeaceWithOther: new Player(new RuleRegistry()) };

    expect(run(true, false, quiet)).eql([...handover, 'Terminate']);
    // The hand-over is the other player's to demand tribute at, the reason it is given (#1938).
    expect(run(true, false, { ...quiet, prefer: ['DemandTribute'] })).eql([
      ...handover,
      'DemandTribute',
      'Decline',
      'Terminate',
    ]);
    expect(
      run(true, false, { ...quiet, stance: { ...quiet.stance, ...enemy } })
    ).eql([...handover, 'Terminate']);
    expect(
      run(true, false, {
        ...quiet,
        stance: { ...quiet.stance, ...enemy, fear: 2 },
      })
    ).to.include('CancelTreaty');
    expect(
      run(true, false, { ...quiet, stance: { atPeace: true, fear: 2 } })
    ).eql([...handover, 'Terminate']);
    expect(
      run(true, false, { ...quiet, extraRules: { envoyAudience: () => true } })
    ).to.include('Dialogue:welcome.peace');
  });
});

describe('a call to war (civ-clone/web-renderer#1788)', (): void => {
  // The answer that costs the other player nothing comes first: receiving the emissary, then refusing the call.
  // What the meeting's own rows offer at each step, the other player's answers taken in turn, and the first offered
  //  otherwise. Read from the rows rather than `nextSteps()`, whose own `Terminate` when nothing applies would hide a
  //  missing row.
  const call = (gift: Gold | null, answers: string[]): string[][] => {
    const { dependencies, players, rules, ruleRegistry } = setup(true, false),
      third = new Player(ruleRegistry),
      steps = meetingSteps(
        dependencies,
        {
          // No stance is worked out for a call to war.
          meeting: (): never => {
            throw new Error('A call to war has no stance.');
          },
          hasSenate: rules.hasSenate,
          advanceTaken: () => {
            throw new Error('Nothing is exchanged here.');
          },
          takenBy,
          warCall: () => ({ against: third, gift }),
        },
        numbers
      ),
      negotiation = new Negotiation(players[0], players[1], ruleRegistry),
      log: string[][] = [],
      wanted = [...answers];

    for (let i = 0; i < 10 && !negotiation.terminated(); i++) {
      const offered = steps
        .filter(
          ([applies, next]) =>
            applies(negotiation) && next(negotiation) !== null
        )
        .map(([, next]) => next(negotiation)!);

      log.push(offered.map((step) => step.constructor.name));

      if (offered.length === 0) {
        break;
      }

      const preferred = offered.find(
          (step) => step.constructor.name === wanted[0]
        ),
        chosen = preferred ?? offered[0];

      if (preferred) {
        wanted.shift();
      }

      expect(chosen.by()).equal(
        chosen instanceof Accept || chosen instanceof Decline
          ? players[1]
          : players[0]
      );

      negotiation.proceed(chosen);
    }

    return log;
  };

  it('asks for gold offered, refusal first, and ends with the answer, either way', (): void => {
    (['Accept', 'Decline'] as const).forEach((answer) =>
      expect(call(new Gold(150), ['Accept', answer])).eql([
        ['Initiate'],
        ['Accept', 'Decline'],
        ['JoinWarWithGift'],
        ['Decline', 'Accept'],
        ['Terminate'],
      ])
    );
  });

  it('asks with no gold as a plain call to war', (): void => {
    expect(call(null, ['Accept', 'Accept'])).eql([
      ['Initiate'],
      ['Accept', 'Decline'],
      ['JoinWar'],
      ['Decline', 'Accept'],
      ['Terminate'],
    ]);
  });

  // Even from a leader that would declare war at a meeting it opened: no stance is worked out.
  it('goes without a word when the emissary is turned away', (): void => {
    expect(call(null, ['Decline'])).eql([
      ['Initiate'],
      ['Accept', 'Decline'],
      ['Terminate'],
    ]);
  });
});
