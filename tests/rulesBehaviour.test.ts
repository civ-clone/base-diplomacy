import { Alphabet, Bronze, Wheel, position } from './lib/position';
import { MeetingRules, knownMeeting, meetingFor } from '../lib/meeting';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Acknowledge from '@civ-clone/core-diplomacy/Proposal/Acknowledge';
import CancelTreaty from '@civ-clone/library-diplomacy/Proposals/CancelTreaty';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import { MeetingStepNumbers } from '../lib/meetingSteps';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import { Peace, Vendetta } from '@civ-clone/library-diplomacy/Declarations';
import Player from '@civ-clone/core-player/Player';
import { Stance } from '../lib/stance';
import Advance from '@civ-clone/core-science/Advance';
import { expect } from 'chai';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import { heldBy } from '@civ-clone/library-diplomacy/lib/holds';
import interactionRules from '../lib/rules/interaction';
import resolvedRules from '../lib/rules/resolved';
import stepRules from '../lib/rules/step';

class Pottery extends Advance {}

// The lifted `resolvedRules` and `stepRules` at work, beyond their shapes (`rules.test.ts`).

const stance = (overrides: Partial<Stance> = {}): Stance => ({
  atPeace: false,
  enemyAtPeaceWithOther: null,
  fear: 0,
  hostile: false,
  mode: 1,
  sham: false,
  tribute: 0,
  ultimatum: false,
  wasHostile: false,
  ...overrides,
});

const numbers: MeetingStepNumbers = {
  openKnowledge: 6,
  provokingTribute: 50,
  goldUnit: 50,
  advanceGiftFear: 4,
  goldGift: (fear: number): number => 2 * fear - 4,
};

const rulesFor = (
  built: ReturnType<typeof position>,
  meetingStance: Stance
): MeetingRules => ({
  isHuman: built.readers.isHuman,
  hasSenate: built.readers.hasSenate,
  wouldGoToWar: () => false,
  stance: () => meetingStance,
  changeGovernment: () => {},
});

describe('resolvedRules', (): void => {
  const cancelTreaty = async (random: number, waiveTribute: number) => {
    const built = position([{}, { human: true }, {}]),
      { dependencies, players, ruleRegistry } = built,
      [computer, person, enemy] = players,
      negotiation = new Negotiation(computer, person, ruleRegistry);

    meetingFor(
      dependencies,
      rulesFor(built, stance({ tribute: 100 })),
      negotiation,
      () => 0
    );

    const proposal = new CancelTreaty(
        enemy,
        computer,
        negotiation,
        ruleRegistry
      ),
      accept = new Accept(person, proposal, ruleRegistry),
      rule = resolvedRules('x', dependencies, () => random, waiveTribute).find(
        (rule) => rule.id() === 'x:proposal/resolved/cancel-treaty'
      )!;

    expect(rule.validate(accept, proposal)).true;

    await rule.process(accept, proposal);

    return knownMeeting(negotiation)!.stance.tribute;
  };

  it("waives the tribute after a cancelled treaty with the ruleset's chance", async (): Promise<void> => {
    expect(await cancelTreaty(0.4, 0.3)).equal(100);
    expect(await cancelTreaty(0.2, 0.3)).equal(0);
    expect(await cancelTreaty(0.6, 0.7)).equal(0);
  });

  it('has two computer players at peace each give the other the last advance it lacks', async (): Promise<void> => {
    const built = position([
        { advances: [Alphabet, Pottery] },
        { advances: [Bronze, Wheel] },
      ]),
      { advances, players, ruleRegistry, dependencies } = built,
      [first, second] = players,
      negotiation = new Negotiation(first, second, ruleRegistry),
      dialogue = new Dialogue(
        first,
        'computer.peace',
        negotiation,
        ruleRegistry
      ),
      acknowledge = new Acknowledge(second, dialogue, ruleRegistry),
      rule = resolvedRules('x', dependencies, () => 0.5, 0.5).find(
        (rule) => rule.id() === 'x:proposal/resolved/computer-peace'
      )!;

    expect(rule.validate(acknowledge, dialogue)).true;

    await rule.process(acknowledge, dialogue);

    // Each takes the other's last: the first Wheel, not Bronze; the second Pottery, not Alphabet.
    expect(advances.get(first)).eql([Alphabet, Pottery, Wheel]);
    expect(advances.get(second)).eql([Bronze, Wheel, Pottery]);
  });

  // civ-clone/web-renderer#133
  it('makes peace between the two once the overruled player has acknowledged it', async (): Promise<void> => {
    const built = position([{}, { human: true }, {}]),
      { dependencies, interactionRegistry, players, ruleRegistry } = built,
      [computer, person, bystander] = players,
      negotiation = new Negotiation(computer, person, ruleRegistry),
      dialogue = new Dialogue(computer, 'overruled', negotiation, ruleRegistry),
      acknowledge = new Acknowledge(person, dialogue, ruleRegistry),
      rule = resolvedRules('x', dependencies, () => 0.5, 0.5).find(
        (rule) => rule.id() === 'x:proposal/resolved/overruled'
      )!,
      atPeace = (a: typeof computer, b: typeof computer): boolean =>
        interactionRegistry
          .getByPlayers(a, b)
          .some((interaction) => interaction instanceof Peace);

    expect(rule.validate(acknowledge, dialogue)).true;
    // Not for another dialogue's acknowledgement.
    expect(
      rule.validate(
        acknowledge,
        new Dialogue(computer, 'farewell.war', negotiation, ruleRegistry)
      )
    ).false;
    expect(atPeace(computer, person)).false;

    await rule.process(acknowledge, dialogue);

    expect(atPeace(computer, person)).true;
    expect(atPeace(computer, bystander)).false;
    expect(atPeace(person, bystander)).false;
  });
});

// A meeting in which the person refuses the peace offered, played to its end: what was said, and how many steps were
//  offered after the refusal. `overruled` is the ruleset's own, given the two players of each question it is asked.
const refusedPeace = (
  overruled?: (player: Player, other: Player, players: Player[]) => boolean,
  // Whether the ruleset has the meeting carry on after a peace, and whether the person takes the peace instead.
  carriesOnAfterPeace?: boolean,
  accepts = false,
  // How the computer player comes to it and what it has, whether it holds a grudge, and whether the person takes a
  //  sweetened peace.
  {
    fear = 0,
    gold = 0,
    vendetta = false,
    acceptsGift = false,
    atPeace = false,
    hostile = false,
    envoy = undefined,
    peaceMade = false,
    met = false,
  }: {
    fear?: number;
    gold?: number;
    vendetta?: boolean;
    acceptsGift?: boolean;
    // Whether the two are at peace already and the computer player hostile, and whether the ruleset says the
    //  person's envoy asked for the audience.
    atPeace?: boolean;
    hostile?: boolean;
    envoy?: boolean;
    // A peace made in the meeting by a deal of an add-on's, before it would offer one.
    peaceMade?: boolean;
    // Whether the two have met before.
    met?: boolean;
  } = {}
) => {
  const built = position([{ gold }, { human: true }]),
    { dependencies, players, ruleRegistry } = built,
    rules = rulesFor(built, stance({ atPeace, fear, hostile })),
    asked: [Player, Player][] = [],
    offered: string[][] = [];

  if (met) {
    dependencies.interactionRegistry.register(
      new Negotiation(players[0], players[1], ruleRegistry)
    );
  }

  if (vendetta) {
    dependencies.interactionRegistry.register(
      new Vendetta(players[0], players[1], new Never(), ruleRegistry)
    );
  }

  ruleRegistry.register(
    ...stepRules(
      dependencies,
      {
        meeting: (negotiation: Negotiation) =>
          meetingFor(dependencies, rules, negotiation, () => 0),
        hasSenate: rules.hasSenate,
        ...(overruled
          ? {
              overruled: (player: Player, other: Player): boolean => {
                asked.push([player, other]);

                return overruled(player, other, players);
              },
            }
          : {}),
        ...(carriesOnAfterPeace === undefined ? {} : { carriesOnAfterPeace }),
        ...(envoy === undefined ? {} : { envoyAudience: () => envoy }),
      },
      numbers
    )
  );

  const negotiation = new Negotiation(players[0], players[1], ruleRegistry),
    log: string[] = [];
  let afterRefusal = 0;

  for (let i = 0; i < 20 && !negotiation.terminated(); i++) {
    const next = negotiation.nextSteps(),
      // Refuses the peace, and nothing else.
      chosen =
        (log[log.length - 1] === 'OfferPeace'
          ? next.find((step) => step instanceof (accepts ? Accept : Decline))
          : log[log.length - 1] === 'OfferPeaceWithGift' && acceptsGift
          ? next.find((step) => step instanceof Accept)
          : undefined) ?? next[0];

    offered.push(next.map((step) => step.constructor.name));

    if (log[log.length - 1] === 'Decline') {
      afterRefusal = next.length;
    }

    log.push(
      chosen instanceof Dialogue
        ? `${chosen.constructor.name}:${chosen.key()}`
        : chosen.constructor.name
    );

    negotiation.proceed(chosen);

    if (peaceMade && `${chosen.constructor.name}` === 'Dialogue') {
      knownMeeting(negotiation)!.stance.atPeace = true;
    }
  }

  return { afterRefusal, asked, log, offered, players };
};

describe('stepRules', (): void => {
  // civ-clone/web-renderer#133
  it('has a refused peace signed all the same when the ruleset says the refuser is overruled, and nothing sweetened', (): void => {
    const { afterRefusal, asked, log, players } = refusedPeace(
      (player, other, [computer, person]) =>
        player === person && other === computer
    );

    expect(log).eql([
      'Initiate',
      'Accept',
      'Dialogue:welcome.no-peace',
      'Acknowledge',
      'OfferPeace',
      'Decline',
      'Dialogue:overruled',
      'Acknowledge',
      'Terminate',
    ]);
    // The one step, and asked of the refuser about the player who offered.
    expect(afterRefusal).equal(1);
    expect(asked.length).above(0);
    asked.forEach(([player, other]) => {
      expect(player).equal(players[1]);
      expect(other).equal(players[0]);
    });
  });

  // civ-clone/web-renderer#1746
  it('carries on after a peace where the ruleset says so: the welcome, then the hand-over, which the other player ends', (): void => {
    const overruled = refusedPeace(() => true, true),
      accepted = refusedPeace(undefined, true, true),
      ending = refusedPeace(undefined, false, true);

    expect(overruled.log.slice(-8)).eql([
      'OfferPeace',
      'Decline',
      'Dialogue:overruled',
      'Acknowledge',
      'Dialogue:accept-peace.neutral',
      'Acknowledge',
      'Dialogue:handover',
      'Terminate',
    ]);
    expect(accepted.log.slice(-6)).eql([
      'OfferPeace',
      'Accept',
      'Dialogue:accept-peace.neutral',
      'Acknowledge',
      'Dialogue:handover',
      'Terminate',
    ]);
    // Told not to, it ends with the peace, as with nothing said.
    expect(ending.log.slice(-5)).eql([
      'OfferPeace',
      'Accept',
      'Dialogue:accept-peace.neutral',
      'Acknowledge',
      'Terminate',
    ]);
    expect(refusedPeace(undefined, undefined, true).log).eql(ending.log);
  });

  // civ-clone/web-renderer#1746
  it('has nothing demanded of a computer player that paid for its peace, and tribute of one that did not', (): void => {
    const paid = refusedPeace(undefined, true, false, {
        fear: 5,
        gold: 500,
        acceptsGift: true,
      }),
      plain = refusedPeace(undefined, true, true, { fear: 5, gold: 500 }),
      atHandover = ({ log, offered }: typeof paid): string[] =>
        offered[log.lastIndexOf('Dialogue:handover') + 1];

    expect(paid.log).to.include('OfferPeaceWithGift');
    expect(atHandover(paid)).eql(['Terminate']);
    expect(atHandover(plain)).to.include('DemandTribute');
  });

  // civ-clone/web-renderer#398
  it('has a player with a grudge sweeten nothing: refused, it goes to war', (): void => {
    const grudge = refusedPeace(undefined, undefined, false, {
        fear: 5,
        gold: 500,
        vendetta: true,
      }),
      none = refusedPeace(undefined, undefined, false, { fear: 5, gold: 500 });

    expect(none.log).to.include('OfferPeaceWithGift');
    expect(grudge.log).not.to.include('OfferPeaceWithGift');
    expect(grudge.log[grudge.log.indexOf('Decline') + 1]).equal(
      'Dialogue:declare-war.mobilize'
    );
  });

  // civ-clone/web-renderer#398
  // civ-clone/web-renderer#1746
  describe('an audience the other player’s envoy asked for', (): void => {
    it('has no peace offered again that was just made in it', (): void => {
      const { log } = refusedPeace(undefined, true, false, {
        envoy: true,
        peaceMade: true,
      });

      expect(log).include('Dialogue:handover').and.not.include('OfferPeace');
    });

    const opening = [
      'Initiate',
      'Accept',
      'Dialogue:welcome.peace',
      'Acknowledge',
    ];

    it('has a computer player at peace hand over at a meeting that is not one, as it always did', (): void => {
      [undefined, false].forEach((envoy) =>
        expect(
          refusedPeace(undefined, true, false, { atPeace: true, envoy }).log
        ).eql([...opening, 'Dialogue:handover', 'Terminate'])
      );
    });

    it('has a computer player at peace offer the peace again, once: accepted, the meeting carries on to the hand-over', (): void => {
      const { log, offered } = refusedPeace(undefined, true, true, {
        atPeace: true,
        envoy: true,
      });

      expect(log).eql([
        ...opening,
        'OfferPeace',
        'Accept',
        'Dialogue:accept-peace.neutral',
        'Acknowledge',
        'Dialogue:handover',
        'Terminate',
      ]);
      // Taking the peace is the first answer on offer (civ-clone/web-renderer#674).
      expect(offered[5]).eql(['Accept', 'Decline']);
    });

    it('goes to war when the peace is refused and there is nothing to sweeten it with', (): void => {
      expect(
        refusedPeace(undefined, true, false, { atPeace: true, envoy: true }).log
      ).eql([
        ...opening,
        'OfferPeace',
        'Decline',
        'Dialogue:declare-war.mobilize',
        'Acknowledge',
        'Terminate',
      ]);
    });

    it('sweetens a refused peace as at any meeting, and keeps the peace when the gift is taken', (): void => {
      expect(
        refusedPeace(undefined, true, false, {
          atPeace: true,
          envoy: true,
          fear: 4,
          gold: 500,
          acceptsGift: true,
        }).log.slice(4, 8)
      ).eql(['OfferPeace', 'Decline', 'OfferPeaceWithGift', 'Accept']);
    });

    it('has the refuser’s senate sign it all the same', (): void => {
      expect(
        refusedPeace(
          (player, other, [computer, person]) =>
            player === person && other === computer,
          true,
          false,
          { atPeace: true, envoy: true }
        ).log.slice(4, 7)
      ).eql(['OfferPeace', 'Decline', 'Dialogue:overruled']);
    });

    it('has a hostile computer player declare war on an envoy, at peace or not, and only say farewell at a meeting', (): void => {
      [true, false].forEach((atPeace) => {
        expect(
          refusedPeace(undefined, true, false, {
            atPeace,
            hostile: true,
            envoy: true,
            met: true,
          }).log.slice(4),
          `an envoy, at peace: ${atPeace}`
        ).eql(['Dialogue:declare-war.envoy', 'Acknowledge', 'Terminate']);
        expect(
          refusedPeace(undefined, true, false, {
            atPeace,
            hostile: true,
            met: true,
          }).log.slice(4),
          `a meeting, at peace: ${atPeace}`
        ).eql(['Dialogue:farewell.hostile', 'Acknowledge', 'Terminate']);
      });
    });

    it('still tells a stranger so, envoy or not', (): void => {
      expect(
        refusedPeace(undefined, true, false, {
          hostile: true,
          envoy: true,
        }).log.slice(4)
      ).eql(['Dialogue:declare-war.first-contact', 'Acknowledge', 'Terminate']);
    });
  });

  it('lets a player give up its government only in a meeting with a person', (): void => {
    const offered = (human: boolean): boolean => {
      const built = position([{}, { human }]),
        { dependencies, players, ruleRegistry } = built;
      let given = false;

      meetingFor(
        dependencies,
        {
          ...rulesFor(built, stance()),
          stance: (player, other, random, changeGovernment) => {
            given = changeGovernment !== null;

            return stance();
          },
        },
        new Negotiation(players[0], players[1], ruleRegistry),
        () => 0
      );

      return given;
    };

    expect(offered(true)).true;
    expect(offered(false)).false;
  });

  // civ-clone/web-renderer#398
  it('records a feigned peace only for a meeting with a person', (): void => {
    const feigned = (human: boolean): boolean => {
      const built = position([{}, { human }]),
        { dependencies, players, ruleRegistry } = built,
        negotiation = new Negotiation(players[0], players[1], ruleRegistry),
        rule = interactionRules('x', dependencies).find(
          (rule) => rule.id() === 'x:negotiation/interaction/sham-peace'
        )!;

      dependencies.interactionRegistry.register(
        new Peace(players[0], players[1], new Never(), ruleRegistry)
      );

      meetingFor(
        dependencies,
        rulesFor(built, stance({ sham: true })),
        negotiation,
        () => 0
      );

      rule.process(
        Object.create(Terminate.prototype) as Terminate,
        negotiation
      );

      return (
        heldBy(
          ShamPeace,
          players[0],
          players[1],
          dependencies.interactionRegistry
        ) !== null
      );
    };

    expect(feigned(true)).true;
    expect(feigned(false)).false;
  });

  // civ-clone/web-renderer#398
  it('has two computer players do nothing when either holds a grudge against the other', (): void => {
    [
      [0, 1],
      [1, 0],
    ].forEach(([holder, against]) => {
      const built = position([{}, {}]),
        { dependencies, players, ruleRegistry } = built,
        rules = rulesFor(built, stance()),
        meet = () =>
          meetingFor(
            dependencies,
            rules,
            new Negotiation(players[0], players[1], ruleRegistry),
            () => 0
          ).computer;

      expect(meet()).equal('peace');

      dependencies.interactionRegistry.register(
        new Vendetta(
          players[holder],
          players[against],
          new Never(),
          ruleRegistry
        )
      );

      expect(meet()).equal('nothing');
    });
  });

  it('sweetens a refused peace as before when the refuser is not overruled, or the ruleset has no such rule', (): void => {
    const notOverruled = refusedPeace(() => false),
      unruled = refusedPeace();

    [notOverruled, unruled].forEach(({ log }) => {
      expect(log.slice(0, 6)).eql([
        'Initiate',
        'Accept',
        'Dialogue:welcome.no-peace',
        'Acknowledge',
        'OfferPeace',
        'Decline',
      ]);
      expect(log).not.to.include('Dialogue:overruled');
    });
    expect(notOverruled.log).eql(unruled.log);
  });

  it('offers only the steps whose row applies: at the start, the greeting alone', (): void => {
    const built = position([{}, { human: true }]),
      { dependencies, players, ruleRegistry } = built,
      rules = rulesFor(built, stance()),
      steps = stepRules(
        dependencies,
        {
          meeting: (negotiation: Negotiation) =>
            meetingFor(dependencies, rules, negotiation, () => 0),
          hasSenate: rules.hasSenate,
        },
        numbers
      );

    ruleRegistry.register(...steps);

    const negotiation = new Negotiation(players[0], players[1], ruleRegistry),
      log: string[] = [],
      offered: number[] = [];

    for (let i = 0; i < 20 && !negotiation.terminated(); i++) {
      const next = negotiation.nextSteps();

      offered.push(next.length);

      const chosen = next[0];

      log.push(
        chosen instanceof Dialogue
          ? `${chosen.constructor.name}:${chosen.key()}`
          : chosen.constructor.name
      );

      negotiation.proceed(chosen);
    }

    expect(log).eql([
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
    expect(offered[0]).equal(1);
  });
});
