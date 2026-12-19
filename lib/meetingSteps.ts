import { Meeting } from './meeting';
import { MeetingDeals } from './meetingDeals';
import { personLed } from './personLed';
import { advancesLacked as lacked } from './knowledge';
import { cityCount, gold } from './standing';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Acknowledge from '@civ-clone/core-diplomacy/Proposal/Acknowledge';
import Advance from '@civ-clone/core-science/Advance';
import CancelTreaty from '@civ-clone/library-diplomacy/Proposals/CancelTreaty';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Dependencies from './Dependencies';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import JoinWar from '@civ-clone/library-diplomacy/Proposals/JoinWar';
import JoinWarWithGift from '@civ-clone/library-diplomacy/Proposals/JoinWarWithGift';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import OfferPeaceWithGift from '@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift';
import Player from '@civ-clone/core-player/Player';
import Proposal from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import { hasVendetta } from '@civ-clone/library-diplomacy/lib/holds';

// What comes next in a negotiation, or `null` for nothing.
export type Next = (negotiation: Negotiation) => IAction | null;

// One step of a meeting: when it applies, and what it says. A ruleset makes each a `Step` rule, in this order.
export type MeetingStep = [(negotiation: Negotiation) => boolean, Next];

// What a ruleset holds a meeting with.
export interface MeetingStepRules {
  // The meeting for a negotiation (`meetingFor`).
  meeting: (negotiation: Negotiation) => Meeting;
  // Whether a person plays `player`. Given, none of these rows applies to a negotiation a person opened to talk to a
  //  computer player (`personLed`): those are `personMeetingSteps`' to answer. Civ1's meeting gives none, so every row
  //  applies as it always has.
  isHuman?: (player: Player) => boolean;
  // Whether `player`'s government answers to a senate (asked about `other`, the computer player): a computer player at
  //  peace makes no demand of it.
  hasSenate: (player: Player, other: Player) => boolean;
  // Whether `player`'s senate signs the peace the computer player `other` offered and `player` refused: the treaty is
  //  made all the same, and nothing more is offered for it. Not given, a refused peace is sweetened, as it always was.
  overruled?: (player: Player, other: Player) => boolean;
  // Whether a meeting carries on once peace is made in it, as Civilization's audience does at its close
  //  (civ-clone/web-renderer#1746): the computer player welcomes the friendship, after the senate's line too, then
  //  hands over as at any meeting at peace, so the other player may demand tribute in turn. Not after a peace it was
  //  paid for, which leaves only the farewell. Not given, the meeting ends with the peace, as it always did.
  carriesOnAfterPeace?: boolean;
  // Whether `negotiation` is an audience the other player's envoy asked for, rather than a meeting at a border, as
  //  Civilization's Diplomat asks for one (civ-clone/web-renderer#1746; civd `AUDIENCE.C`'s `mode`). In one, a hostile
  //  computer player declares war whatever came before (`declare-war.envoy`), and one at peace offers the peace
  //  again: refused, with no senate to overrule it, the offer is sweetened as any refused peace is, and it's war if
  //  that is refused too. Not given, no meeting is one.
  envoyAudience?: (negotiation: Negotiation) => boolean;
  // Whether the other player may demand tribute once the computer player hands over, as Civilization offers the
  //  demand only 16 turns after the two last met (civ-clone/web-renderer#1790). Not given, it always may.
  mayDemand?: (negotiation: Negotiation) => boolean;
  // The call to war the meeting is held for, if it is one: the leader asks the other to declare war on `against`,
  //  with `gift` if it offers gold, and the meeting ends with the answer (civd `DIPLOMAC.C` ~66-114,
  //  civ-clone/web-renderer#1788). No greeting, and nothing is said or declared if the emissary is turned away.
  //  Asked until the call is made, so it must answer the same for the whole negotiation: keyed to the negotiation,
  //  not to what may change in it. Not given, no meeting is one.
  warCall?: (negotiation: Negotiation) => WarCallTerms | null;
  // The deal each proposal puts (`meetingDeals`): what is given is then given as the proposal is accepted, before the
  //  ruleset's `Resolved` rules hear of it, so they mustn't give it too. One that can't be carried out when it is
  //  accepted ends the meeting. Not given, or `null` for a proposal, its `Resolved` rules do it all, as they always did.
  deals?: MeetingDeals;
  // The dialogue in which the computer player says which advance it took in an exchange of knowledge.
  advanceTaken: (
    player: Player,
    advance: typeof Advance,
    negotiation: Negotiation
  ) => IAction;
  // What it took in an accepted exchange (`exchanged`'s `takenBy`).
  takenBy: (proposal: any, player: Player) => typeof Advance | null;
}

// What a leader's call to war asks (`MeetingStepRules.warCall`): `gift` is null for a call with no gold.
export interface WarCallTerms {
  against: Player;
  gift: Gold | null;
}

// A ruleset's numbers for a meeting.
export interface MeetingStepNumbers {
  // The computer player offers knowledge while it knows this many advances or fewer, or isn't hostile.
  openKnowledge: number;
  // A hostile computer player at peace is provoked to war by a tribute above this, demanded or not.
  provokingTribute: number;
  // Gold is offered and demanded in whole numbers of this.
  goldUnit: number;
  // How much the computer player must fear the other to sweeten a refused peace with an advance.
  advanceGiftFear: number;
  // How many `goldUnit`s it sweetens a refused peace with, for its fear (none below 0).
  goldGift: (fear: number) => number;
  // At a border meeting, a computer player at peace that fears the other more than this asks for nothing: it swaps
  //  knowledge, welcomes the other and hands over, but makes no demand of its own (civ-clone/web-renderer#1797,
  //  #1938). Not given, it may make them.
  quietFear?: number;
}

// A meeting between a computer player and another (civ-clone/web-renderer#427). The computer player, the first of the
//  negotiation's players, came to talk. It has one thing to say at each turn, in this order, and the other player
//  answers:
//
//  1. Its greeting, then knowledge to swap, for as long as both have something new for the other.
//  2. A call to cancel the other's treaty with its enemy; tribute in gold; failing that, an advance.
//  3. Still hostile, war: when it's provoked (at peace, with a demand made), its demand was refused, or at first
//     contact. Otherwise peace: offered, and signed all the same when the other player's senate overrules its
//     refusal (civ-clone/web-renderer#133); otherwise sweetened when it's refused (an advance, then gold, then
//     everything it has), and war if it's still refused. At peace already, it hands over to the other player, who
//     may demand tribute in turn; and so it does once peace is made, where a ruleset has the meeting carry on
//     (civ-clone/web-renderer#1746).
//
// Two computer players don't parley: they meet, and the game decides war or peace (`wouldGoToWar`).
//
// The answers on offer come in the order of the rows below, the one that costs the answering player nothing first, so
//  a client taking the first takes the safe one (civ-clone/web-renderer#674): receiving the emissary, refusing a
//  demand, an exchange or a call to cancel a treaty, accepting peace, and leaving rather than demanding in turn.
//
// Nothing here changes the meeting: what has been said so far is read from the negotiation, so the steps can be
//  asked for as often as a client likes. The answers' effects are the ruleset's `Resolved` rules.

export const meetingSteps = (
  dependencies: Dependencies,
  rules: MeetingStepRules,
  numbers: MeetingStepNumbers
): MeetingStep[] => {
  const { playerResearchRegistry, ruleRegistry } = dependencies,
    { meeting } = rules,
    last = (negotiation: Negotiation): IAction | null =>
      negotiation.lastInteraction(),
    said = <T extends IAction>(
      negotiation: Negotiation,
      ActionType: new (...args: any[]) => T,
      by: Player,
      matches: (action: T) => boolean = () => true
    ): T[] =>
      negotiation
        .interactions()
        .filter(
          (action): action is T =>
            action instanceof ActionType &&
            action.by() === by &&
            matches(action as T)
        ),
    answered = (
      negotiation: Negotiation,
      ResolutionType: typeof Resolution,
      ProposalType: new (...args: any[]) => IAction,
      matches: (proposal: any) => boolean = () => true
    ): boolean =>
      negotiation
        .interactions()
        .some(
          (action) =>
            action instanceof ResolutionType &&
            action.proposal() instanceof ProposalType &&
            matches(action.proposal())
        ),
    lastWas = (
      negotiation: Negotiation,
      ResolutionType: typeof Resolution,
      ...ProposalTypes: (new (...args: any[]) => IAction)[]
    ): boolean => {
      const action = last(negotiation);

      return (
        action instanceof ResolutionType &&
        ProposalTypes.some(
          (ProposalType) => action.proposal() instanceof ProposalType
        )
      );
    },
    acknowledged = (
      negotiation: Negotiation,
      ...namespaces: string[]
    ): boolean => {
      const action = last(negotiation);

      return (
        action instanceof Acknowledge &&
        action.proposal() instanceof Dialogue &&
        namespaces.includes((action.proposal() as Dialogue).key().split('.')[0])
      );
    },
    // Whether the last step was `player`'s dialogue `key`, still unanswered.
    justSaid = (negotiation: Negotiation, key: string): boolean => {
      const action = last(negotiation);

      return action instanceof Dialogue && action.key() === key;
    },
    advancesLacked = (from: Player, by: Player): Advance[] =>
      lacked(dependencies, from, by),
    known = (player: Player): number =>
      playerResearchRegistry.getByPlayer(player).complete().length,
    goldDemanded = (tribute: DemandTribute) =>
      tribute.tribute() instanceof Gold,
    say = (negotiation: Negotiation, key: string): IAction =>
      new Dialogue(meeting(negotiation).player, key, negotiation, ruleRegistry),
    warCall = (negotiation: Negotiation): WarCallTerms | null =>
      rules.warCall?.(negotiation) ?? null,
    // The leader's call to war, just made.
    warCallMade = (negotiation: Negotiation): boolean => {
      const action = last(negotiation);

      return (
        action instanceof JoinWar && action.by() === negotiation.players()[0]
      );
    },
    // The other player's answer to it.
    warCallAnswered = (negotiation: Negotiation): boolean => {
      const action = last(negotiation);

      return (
        action instanceof Resolution &&
        action.proposal() instanceof JoinWar &&
        action.proposal().by() === negotiation.players()[0]
      );
    },
    demand = (
      tribute: Advance | Gold,
      by: Player,
      of: Player,
      negotiation: Negotiation
    ): IAction =>
      new DemandTribute(
        tribute,
        by,
        negotiation,
        ruleRegistry,
        rules.deals?.tribute(by, of, tribute) ?? null
      ),
    end = (negotiation: Negotiation, by: Player): IAction =>
      new Terminate(by, negotiation, ruleRegistry),
    // The other player turning down what the computer player just proposed.
    decline = (negotiation: Negotiation): IAction =>
      new Decline(
        meeting(negotiation).other,
        last(negotiation)! as unknown as Proposal,
        ruleRegistry
      ),
    // What the computer player says next, after its greeting and after each answer.
    // At a border meeting, a computer player at peace and not hostile that fears the other more than `quietFear` asks
    //  for nothing: past its welcome and the knowledge it swaps, it hands over (civd `AUDIENCE.C` ~278:
    //  `if (y == 0 && mode == 0 && (treaties & 2) && k > 2) goto cleanup;`, before the call to cancel a treaty). civd
    //  closes the audience there without a word, but a meeting always welcomes and hands over, so the other may still
    //  make demands of it (civ-clone/web-renderer#1938).
    quiet = (negotiation: Negotiation): boolean => {
      const { stance } = meeting(negotiation);

      return (
        numbers.quietFear !== undefined &&
        stance.atPeace &&
        !stance.hostile &&
        stance.fear > numbers.quietFear &&
        rules.envoyAudience?.(negotiation) !== true
      );
    },
    nextTopic: Next = (negotiation) => {
      const { player, other, stance } = meeting(negotiation),
        theirs = advancesLacked(other, player),
        ours = advancesLacked(player, other);

      // Knowledge: while `player` knows `openKnowledge` advances or fewer, or isn't hostile, and the other knows as
      //  many as it does, and each has something new for the other. Once turned down, not again.
      if (
        !answered(negotiation, Decline, ExchangeKnowledge) &&
        (known(player) <= numbers.openKnowledge || !stance.hostile) &&
        known(other) >= known(player) &&
        theirs.length > 0 &&
        ours.length > 0
      ) {
        // What it offers: what it knows and the other doesn't (civ-clone/web-renderer#453).
        return new ExchangeKnowledge(
          ours,
          player,
          negotiation,
          ruleRegistry,
          rules.deals?.exchange(player, other) ?? null
        );
      }

      // Nothing asked for by a quiet one (`quiet`): it hands over.
      if (quiet(negotiation)) {
        return conclusion(negotiation);
      }

      // A call to cancel a treaty with `player`'s enemy.
      if (
        said(negotiation, CancelTreaty, player).length === 0 &&
        stance.mode !== 0 &&
        stance.enemyAtPeaceWithOther !== null
      ) {
        return new CancelTreaty(
          stance.enemyAtPeaceWithOther,
          player,
          negotiation,
          ruleRegistry,
          rules.deals?.cancelTreaty(
            player,
            other,
            stance.enemyAtPeaceWithOther
          ) ?? null
        );
      }

      const tributes = said(negotiation, DemandTribute, player);

      // Tribute, which only a hostile player demands, and only of gold the other has.
      if (
        tributes.length === 0 &&
        stance.tribute !== 0 &&
        stance.mode === 2 &&
        gold(dependencies, other) > stance.tribute
      ) {
        return demand(new Gold(stance.tribute), player, other, negotiation);
      }

      // Failing tribute, an advance: the most recent of the other's that `player` lacks.
      if (tributes.length === 0 && stance.mode !== 0 && theirs.length > 0) {
        return demand(theirs[theirs.length - 1], player, other, negotiation);
      }

      return conclusion(negotiation);
    },
    // War or peace.
    conclusion: Next = (negotiation) => {
      const { cameAtPeace, firstContact, other, player, stance } =
          meeting(negotiation),
        envoy = rules.envoyAudience?.(negotiation) === true,
        demanded =
          said(negotiation, DemandTribute, player, goldDemanded).length > 0,
        refused = answered(
          negotiation,
          Decline,
          DemandTribute,
          (tribute: DemandTribute) =>
            tribute.by() === player && goldDemanded(tribute)
        );

      if (stance.hostile) {
        // A demand made counts as a tribute above `provokingTribute`.
        if (
          stance.atPeace &&
          (demanded || stance.tribute > numbers.provokingTribute)
        ) {
          return say(negotiation, 'declare-war.provoked');
        }

        if (!stance.atPeace && refused) {
          return say(negotiation, 'declare-war.rejected');
        }

        if (firstContact) {
          return say(negotiation, 'declare-war.first-contact');
        }

        // An envoy is thrown out as a stranger is (civd `AUDIENCE.C` ~370: `!(treaties & 1) || mode != 0`), in words
        //  of its own, as the two have met.
        if (envoy) {
          return say(negotiation, 'declare-war.envoy');
        }

        return say(negotiation, 'farewell.hostile');
      }

      // At peace already it hands over, unless an envoy asked for the audience, and the peace hasn't been offered
      //  in it yet (civd `AUDIENCE.C` ~392: `if ((treaties & 2) && mode == 0) goto closing;`). One made earlier in it is
      //  that peace, whoever's deal it was.
      if (
        stance.atPeace &&
        !(
          envoy &&
          cameAtPeace &&
          said(negotiation, OfferPeace, player).length === 0
        )
      ) {
        return say(negotiation, 'handover');
      }

      return new OfferPeace(
        player,
        negotiation,
        ruleRegistry,
        rules.deals?.peace(player, other) ?? null
      );
    },
    // A refused peace, sweetened: an advance if `player` fears the other enough, then gold, then all it
    //  has if it's down to one city, and war once there's nothing left to offer.
    sweetener: Next = (negotiation) => {
      const { player, other, stance } = meeting(negotiation);

      // A player with a grudge against the other offers nothing (civd `AUDIENCE.C`: each gift is behind
      //  `!(treaties[civ][civnow] & 10)`, no Vendetta and no peace).
      if (hasVendetta(player, other, dependencies.interactionRegistry)) {
        return say(negotiation, 'declare-war.mobilize');
      }

      const ours = advancesLacked(player, other),
        treasury = gold(dependencies, player),
        offered = said(negotiation, OfferPeaceWithGift, player),
        tried = new Set(offered.map((offer) => offer.kind())),
        offer = (kind: string, gifts: (Advance | Gold)[]): IAction =>
          new OfferPeaceWithGift(
            kind,
            gifts,
            player,
            negotiation,
            ruleRegistry,
            rules.deals?.peace(player, other, gifts) ?? null
          ),
        steps: [string, () => (Advance | Gold)[] | null][] = [
          [
            'advance',
            () =>
              stance.fear >= numbers.advanceGiftFear && ours.length > 0
                ? [ours[ours.length - 1]]
                : null,
          ],
          [
            'gold',
            () => {
              const amount =
                Math.min(
                  Math.max(numbers.goldGift(stance.fear), 0),
                  Math.trunc(treasury / numbers.goldUnit)
                ) * numbers.goldUnit;

              return amount > 0 ? [new Gold(amount)] : null;
            },
          ],
          [
            'everything',
            () =>
              stance.fear !== 0 &&
              cityCount(dependencies, player) <= 1 &&
              (ours.length > 0 || treasury > 0)
                ? [...ours, ...(treasury > 0 ? [new Gold(treasury)] : [])]
                : null,
          ],
        ];

      // Each is tried once, in order, after the one before it (whether offered or skipped).
      const lastTried = Math.max(
        -1,
        ...steps.map(([key], index) => (tried.has(key) ? index : -1))
      );

      for (const [key, gifts] of steps.slice(lastTried + 1)) {
        const chosen = gifts();

        if (chosen !== null) {
          return offer(key, chosen);
        }
      }

      return say(negotiation, 'declare-war.mobilize');
    },
    // The other player's demand once the computer player hands over, at peace, unless its government answers to a
    //  senate: the computer player gives what it fears to refuse, `fear` in `goldUnit`s up to what it has.
    handoverDemand: Next = (negotiation) => {
      const { player, other, stance } = meeting(negotiation);

      if (rules.hasSenate(other, player)) {
        return null;
      }

      if (rules.mayDemand?.(negotiation) === false) {
        return null;
      }

      // Nor of a computer player that has just paid for its peace.
      if (answered(negotiation, Accept, OfferPeaceWithGift)) {
        return null;
      }

      const amount =
        Math.min(
          Math.max(stance.fear, 0),
          Math.trunc(gold(dependencies, player) / numbers.goldUnit)
        ) * numbers.goldUnit;

      return demand(new Gold(amount), other, player, negotiation);
    },
    theOtherDemanded = (negotiation: Negotiation): DemandTribute | null => {
      const action = last(negotiation);

      return action instanceof DemandTribute &&
        action.by() === meeting(negotiation).other
        ? action
        : null;
    },
    proposedByComputer = (negotiation: Negotiation): IAction | null => {
      const action = last(negotiation);

      return (action instanceof ExchangeKnowledge ||
        action instanceof CancelTreaty ||
        action instanceof OfferPeace ||
        action instanceof DemandTribute) &&
        action.by() === meeting(negotiation).player
        ? action
        : null;
    },
    overrules = (negotiation: Negotiation): boolean => {
      const { player, other } = meeting(negotiation);

      return rules.overruled?.(other, player) ?? false;
    },
    rows: [(negotiation: Negotiation) => boolean, Next][] = [
      [
        (negotiation) => last(negotiation) === null,
        (negotiation) =>
          new Initiate(negotiation.players()[0], negotiation, ruleRegistry),
      ],
      [
        (negotiation) => last(negotiation) instanceof Initiate,
        (negotiation) =>
          new Accept(
            negotiation.players()[1],
            last(negotiation)! as unknown as Proposal,
            ruleRegistry
          ),
      ],
      [
        (negotiation) => last(negotiation) instanceof Initiate,
        (negotiation) =>
          new Decline(
            negotiation.players()[1],
            last(negotiation)! as unknown as Proposal,
            ruleRegistry
          ),
      ],
      // A call to war: the emissary received asks, and either answer ends the meeting; turned away, it goes. Once
      //  the call is made, the answers and the end follow from it, not from `warCall`. Refusing costs nothing, so it
      //  comes first (civ-clone/web-renderer#674).
      [
        (negotiation) =>
          warCall(negotiation) !== null &&
          lastWas(negotiation, Accept, Initiate),
        (negotiation) => {
          const { against, gift } = warCall(negotiation)!,
            [leader, called] = negotiation.players(),
            deal = rules.deals?.joinWar(leader, called, against, gift) ?? null;

          return gift === null
            ? new JoinWar(against, leader, negotiation, ruleRegistry, deal)
            : new JoinWarWithGift(
                against,
                gift,
                leader,
                negotiation,
                ruleRegistry,
                deal
              );
        },
      ],
      ...[Decline, Accept].map(
        (Answer): MeetingStep => [
          (negotiation) => warCallMade(negotiation),
          (negotiation) =>
            new Answer(
              negotiation.players()[1],
              last(negotiation)! as unknown as Proposal,
              ruleRegistry
            ),
        ]
      ),
      [
        (negotiation) =>
          warCallAnswered(negotiation) ||
          (warCall(negotiation) !== null &&
            lastWas(negotiation, Decline, Initiate)),
        (negotiation) => end(negotiation, negotiation.players()[0]),
      ],
      // Turning the emissary away doesn't stop a hostile computer player declaring war.
      [
        (negotiation) =>
          warCall(negotiation) === null &&
          lastWas(negotiation, Decline, Initiate),
        (negotiation) => {
          const { computer, player, stance } = meeting(negotiation);

          return computer === null && stance.hostile
            ? conclusion(negotiation)
            : end(negotiation, player);
        },
      ],
      [
        (negotiation) =>
          warCall(negotiation) === null &&
          lastWas(negotiation, Accept, Initiate),
        (negotiation) => {
          const { computer, other, player, stance } = meeting(negotiation);

          if (computer !== null) {
            return say(negotiation, `computer.${computer}`);
          }

          if (hasVendetta(player, other, dependencies.interactionRegistry)) {
            return say(negotiation, 'welcome.vendetta');
          }

          return say(
            negotiation,
            stance.atPeace ? 'welcome.peace' : 'welcome.no-peace'
          );
        },
      ],
      // Every dialogue is acknowledged by the player it's said to, but the hand-over: the other answers that with its
      //  reply, so "You respond..." is where it chooses one (civ-clone/web-renderer#454).
      [
        (negotiation) =>
          last(negotiation) instanceof Dialogue &&
          !justSaid(negotiation, 'handover'),
        (negotiation) =>
          new Acknowledge(
            meeting(negotiation).other,
            last(negotiation)! as unknown as Proposal,
            ruleRegistry
          ),
      ],
      [
        (negotiation) =>
          acknowledged(negotiation, 'welcome', 'exchange-knowledge'),
        nextTopic,
      ],
      [
        (negotiation) =>
          acknowledged(negotiation, 'computer', 'declare-war', 'farewell') ||
          (!rules.carriesOnAfterPeace &&
            acknowledged(negotiation, 'accept-peace', 'overruled')),
        (negotiation) => end(negotiation, meeting(negotiation).player),
      ],
      // Peace made, the meeting carries on where a ruleset says so: the welcome the senate's line cut short, then
      //  the hand-over.
      [
        (negotiation) =>
          rules.carriesOnAfterPeace === true &&
          acknowledged(negotiation, 'overruled'),
        (negotiation) => say(negotiation, 'accept-peace.neutral'),
      ],
      [
        (negotiation) =>
          rules.carriesOnAfterPeace === true &&
          acknowledged(negotiation, 'accept-peace'),
        (negotiation) => say(negotiation, 'handover'),
      ],
      [
        (negotiation) => justSaid(negotiation, 'handover'),
        (negotiation) => end(negotiation, meeting(negotiation).other),
      ],
      [(negotiation) => justSaid(negotiation, 'handover'), handoverDemand],
      // The computer player's proposals, answered by the other player: peace accepted first, anything else refused
      //  first.
      [
        (negotiation) =>
          proposedByComputer(negotiation) !== null &&
          !(last(negotiation) instanceof OfferPeace),
        (negotiation) => decline(negotiation),
      ],
      [
        (negotiation) => proposedByComputer(negotiation) !== null,
        (negotiation) =>
          new Accept(
            meeting(negotiation).other,
            last(negotiation)! as unknown as Proposal,
            ruleRegistry
          ),
      ],
      [
        (negotiation) =>
          proposedByComputer(negotiation) !== null &&
          last(negotiation) instanceof OfferPeace,
        (negotiation) => decline(negotiation),
      ],
      [
        (negotiation) => lastWas(negotiation, Accept, OfferPeace),
        (negotiation) => say(negotiation, 'accept-peace.neutral'),
      ],
      // The other player's senate signs the peace it refused, and the meeting is over.
      [
        (negotiation) =>
          lastWas(negotiation, Decline, OfferPeace) && overrules(negotiation),
        (negotiation) => say(negotiation, 'overruled'),
      ],
      [
        (negotiation) =>
          lastWas(negotiation, Decline, OfferPeace) && !overrules(negotiation),
        sweetener,
      ],
      [
        (negotiation) =>
          lastWas(
            negotiation,
            Accept,
            ExchangeKnowledge,
            CancelTreaty,
            DemandTribute
          ) ||
          lastWas(
            negotiation,
            Decline,
            ExchangeKnowledge,
            CancelTreaty,
            DemandTribute
          ),
        (negotiation) => {
          const resolution = last(negotiation) as Resolution,
            { player } = meeting(negotiation),
            taken =
              resolution instanceof Accept &&
              resolution.proposal() instanceof ExchangeKnowledge
                ? rules.takenBy(resolution.proposal(), player)
                : null;

          if (taken !== null) {
            // It says what it took, then carries on (civ-clone/web-renderer#453).
            return rules.advanceTaken(player, taken, negotiation);
          }

          return resolution.proposal().by() === player
            ? nextTopic(negotiation)
            : // The other player's demand, answered: the meeting is over.
              end(negotiation, meeting(negotiation).other);
        },
      ],
      // The computer player answers the other's demand: it pays if what it would give comes to anything. Otherwise,
      //  one that came hostile, however it was calmed, takes the demand as a provocation and declares war; one that
      //  didn't ignores it (civd `AUDIENCE.C` ~551-571: `g = y` at ~175; civ-clone/web-renderer#1789).
      [
        (negotiation) => theOtherDemanded(negotiation) !== null,
        (negotiation) => {
          const demand = theOtherDemanded(negotiation)!,
            tribute = demand.tribute(),
            { player, stance } = meeting(negotiation);

          if (tribute instanceof Gold && tribute.value() > 0) {
            return new Accept(
              player,
              demand as unknown as Proposal,
              ruleRegistry
            );
          }

          if (stance.wasHostile) {
            return say(negotiation, 'declare-war.provoked');
          }

          return new Decline(
            player,
            demand as unknown as Proposal,
            ruleRegistry
          );
        },
      ],
    ];

  if (rules.isHuman === undefined) {
    return rows;
  }

  const isHuman = rules.isHuman;

  return rows.map(
    ([applies, next]): MeetingStep => [
      (negotiation) => !personLed(isHuman, negotiation) && applies(negotiation),
      next,
    ]
  );
};

export default meetingSteps;
