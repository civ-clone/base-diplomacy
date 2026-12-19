"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.meetingSteps = void 0;
const personLed_1 = require("./personLed");
const knowledge_1 = require("./knowledge");
const standing_1 = require("./standing");
const Accept_1 = require("@civ-clone/core-diplomacy/Proposal/Accept");
const Acknowledge_1 = require("@civ-clone/core-diplomacy/Proposal/Acknowledge");
const CancelTreaty_1 = require("@civ-clone/library-diplomacy/Proposals/CancelTreaty");
const Decline_1 = require("@civ-clone/core-diplomacy/Proposal/Decline");
const DemandTribute_1 = require("@civ-clone/library-diplomacy/Proposals/DemandTribute");
const Dialogue_1 = require("@civ-clone/core-diplomacy/Negotiation/Dialogue");
const ExchangeKnowledge_1 = require("@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const Initiate_1 = require("@civ-clone/core-diplomacy/Negotiation/Initiate");
const JoinWar_1 = require("@civ-clone/library-diplomacy/Proposals/JoinWar");
const JoinWarWithGift_1 = require("@civ-clone/library-diplomacy/Proposals/JoinWarWithGift");
const OfferPeace_1 = require("@civ-clone/library-diplomacy/Proposals/OfferPeace");
const OfferPeaceWithGift_1 = require("@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift");
const Resolution_1 = require("@civ-clone/core-diplomacy/Proposal/Resolution");
const Terminate_1 = require("@civ-clone/core-diplomacy/Negotiation/Terminate");
const holds_1 = require("@civ-clone/library-diplomacy/lib/holds");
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
const meetingSteps = (dependencies, rules, numbers) => {
    const { playerResearchRegistry, ruleRegistry } = dependencies, { meeting } = rules, last = (negotiation) => negotiation.lastInteraction(), said = (negotiation, ActionType, by, matches = () => true) => negotiation
        .interactions()
        .filter((action) => action instanceof ActionType &&
        action.by() === by &&
        matches(action)), answered = (negotiation, ResolutionType, ProposalType, matches = () => true) => negotiation
        .interactions()
        .some((action) => action instanceof ResolutionType &&
        action.proposal() instanceof ProposalType &&
        matches(action.proposal())), lastWas = (negotiation, ResolutionType, ...ProposalTypes) => {
        const action = last(negotiation);
        return (action instanceof ResolutionType &&
            ProposalTypes.some((ProposalType) => action.proposal() instanceof ProposalType));
    }, acknowledged = (negotiation, ...namespaces) => {
        const action = last(negotiation);
        return (action instanceof Acknowledge_1.default &&
            action.proposal() instanceof Dialogue_1.default &&
            namespaces.includes(action.proposal().key().split('.')[0]));
    }, 
    // Whether the last step was `player`'s dialogue `key`, still unanswered.
    justSaid = (negotiation, key) => {
        const action = last(negotiation);
        return action instanceof Dialogue_1.default && action.key() === key;
    }, advancesLacked = (from, by) => (0, knowledge_1.advancesLacked)(dependencies, from, by), known = (player) => playerResearchRegistry.getByPlayer(player).complete().length, goldDemanded = (tribute) => tribute.tribute() instanceof Gold_1.default, say = (negotiation, key) => new Dialogue_1.default(meeting(negotiation).player, key, negotiation, ruleRegistry), warCall = (negotiation) => { var _a, _b; return (_b = (_a = rules.warCall) === null || _a === void 0 ? void 0 : _a.call(rules, negotiation)) !== null && _b !== void 0 ? _b : null; }, 
    // The leader's call to war, just made.
    warCallMade = (negotiation) => {
        const action = last(negotiation);
        return (action instanceof JoinWar_1.default && action.by() === negotiation.players()[0]);
    }, 
    // The other player's answer to it.
    warCallAnswered = (negotiation) => {
        const action = last(negotiation);
        return (action instanceof Resolution_1.default &&
            action.proposal() instanceof JoinWar_1.default &&
            action.proposal().by() === negotiation.players()[0]);
    }, demand = (tribute, by, of, negotiation) => {
        var _a, _b;
        return new DemandTribute_1.default(tribute, by, negotiation, ruleRegistry, (_b = (_a = rules.deals) === null || _a === void 0 ? void 0 : _a.tribute(by, of, tribute)) !== null && _b !== void 0 ? _b : null);
    }, end = (negotiation, by) => new Terminate_1.default(by, negotiation, ruleRegistry), 
    // The other player turning down what the computer player just proposed.
    decline = (negotiation) => new Decline_1.default(meeting(negotiation).other, last(negotiation), ruleRegistry), 
    // What the computer player says next, after its greeting and after each answer.
    // At a border meeting, a computer player at peace and not hostile that fears the other more than `quietFear` asks
    //  for nothing: past its welcome and the knowledge it swaps, it hands over (civd `AUDIENCE.C` ~278:
    //  `if (y == 0 && mode == 0 && (treaties & 2) && k > 2) goto cleanup;`, before the call to cancel a treaty). civd
    //  closes the audience there without a word, but a meeting always welcomes and hands over, so the other may still
    //  make demands of it (civ-clone/web-renderer#1938).
    quiet = (negotiation) => {
        var _a;
        const { stance } = meeting(negotiation);
        return (numbers.quietFear !== undefined &&
            stance.atPeace &&
            !stance.hostile &&
            stance.fear > numbers.quietFear &&
            ((_a = rules.envoyAudience) === null || _a === void 0 ? void 0 : _a.call(rules, negotiation)) !== true);
    }, nextTopic = (negotiation) => {
        var _a, _b, _c, _d;
        const { player, other, stance } = meeting(negotiation), theirs = advancesLacked(other, player), ours = advancesLacked(player, other);
        // Knowledge: while `player` knows `openKnowledge` advances or fewer, or isn't hostile, and the other knows as
        //  many as it does, and each has something new for the other. Once turned down, not again.
        if (!answered(negotiation, Decline_1.default, ExchangeKnowledge_1.default) &&
            (known(player) <= numbers.openKnowledge || !stance.hostile) &&
            known(other) >= known(player) &&
            theirs.length > 0 &&
            ours.length > 0) {
            // What it offers: what it knows and the other doesn't (civ-clone/web-renderer#453).
            return new ExchangeKnowledge_1.default(ours, player, negotiation, ruleRegistry, (_b = (_a = rules.deals) === null || _a === void 0 ? void 0 : _a.exchange(player, other)) !== null && _b !== void 0 ? _b : null);
        }
        // Nothing asked for by a quiet one (`quiet`): it hands over.
        if (quiet(negotiation)) {
            return conclusion(negotiation);
        }
        // A call to cancel a treaty with `player`'s enemy.
        if (said(negotiation, CancelTreaty_1.default, player).length === 0 &&
            stance.mode !== 0 &&
            stance.enemyAtPeaceWithOther !== null) {
            return new CancelTreaty_1.default(stance.enemyAtPeaceWithOther, player, negotiation, ruleRegistry, (_d = (_c = rules.deals) === null || _c === void 0 ? void 0 : _c.cancelTreaty(player, other, stance.enemyAtPeaceWithOther)) !== null && _d !== void 0 ? _d : null);
        }
        const tributes = said(negotiation, DemandTribute_1.default, player);
        // Tribute, which only a hostile player demands, and only of gold the other has.
        if (tributes.length === 0 &&
            stance.tribute !== 0 &&
            stance.mode === 2 &&
            (0, standing_1.gold)(dependencies, other) > stance.tribute) {
            return demand(new Gold_1.default(stance.tribute), player, other, negotiation);
        }
        // Failing tribute, an advance: the most recent of the other's that `player` lacks.
        if (tributes.length === 0 && stance.mode !== 0 && theirs.length > 0) {
            return demand(theirs[theirs.length - 1], player, other, negotiation);
        }
        return conclusion(negotiation);
    }, 
    // War or peace.
    conclusion = (negotiation) => {
        var _a, _b, _c;
        const { cameAtPeace, firstContact, other, player, stance } = meeting(negotiation), envoy = ((_a = rules.envoyAudience) === null || _a === void 0 ? void 0 : _a.call(rules, negotiation)) === true, demanded = said(negotiation, DemandTribute_1.default, player, goldDemanded).length > 0, refused = answered(negotiation, Decline_1.default, DemandTribute_1.default, (tribute) => tribute.by() === player && goldDemanded(tribute));
        if (stance.hostile) {
            // A demand made counts as a tribute above `provokingTribute`.
            if (stance.atPeace &&
                (demanded || stance.tribute > numbers.provokingTribute)) {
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
        if (stance.atPeace &&
            !(envoy &&
                cameAtPeace &&
                said(negotiation, OfferPeace_1.default, player).length === 0)) {
            return say(negotiation, 'handover');
        }
        return new OfferPeace_1.default(player, negotiation, ruleRegistry, (_c = (_b = rules.deals) === null || _b === void 0 ? void 0 : _b.peace(player, other)) !== null && _c !== void 0 ? _c : null);
    }, 
    // A refused peace, sweetened: an advance if `player` fears the other enough, then gold, then all it
    //  has if it's down to one city, and war once there's nothing left to offer.
    sweetener = (negotiation) => {
        const { player, other, stance } = meeting(negotiation);
        // A player with a grudge against the other offers nothing (civd `AUDIENCE.C`: each gift is behind
        //  `!(treaties[civ][civnow] & 10)`, no Vendetta and no peace).
        if ((0, holds_1.hasVendetta)(player, other, dependencies.interactionRegistry)) {
            return say(negotiation, 'declare-war.mobilize');
        }
        const ours = advancesLacked(player, other), treasury = (0, standing_1.gold)(dependencies, player), offered = said(negotiation, OfferPeaceWithGift_1.default, player), tried = new Set(offered.map((offer) => offer.kind())), offer = (kind, gifts) => {
            var _a, _b;
            return new OfferPeaceWithGift_1.default(kind, gifts, player, negotiation, ruleRegistry, (_b = (_a = rules.deals) === null || _a === void 0 ? void 0 : _a.peace(player, other, gifts)) !== null && _b !== void 0 ? _b : null);
        }, steps = [
            [
                'advance',
                () => stance.fear >= numbers.advanceGiftFear && ours.length > 0
                    ? [ours[ours.length - 1]]
                    : null,
            ],
            [
                'gold',
                () => {
                    const amount = Math.min(Math.max(numbers.goldGift(stance.fear), 0), Math.trunc(treasury / numbers.goldUnit)) * numbers.goldUnit;
                    return amount > 0 ? [new Gold_1.default(amount)] : null;
                },
            ],
            [
                'everything',
                () => stance.fear !== 0 &&
                    (0, standing_1.cityCount)(dependencies, player) <= 1 &&
                    (ours.length > 0 || treasury > 0)
                    ? [...ours, ...(treasury > 0 ? [new Gold_1.default(treasury)] : [])]
                    : null,
            ],
        ];
        // Each is tried once, in order, after the one before it (whether offered or skipped).
        const lastTried = Math.max(-1, ...steps.map(([key], index) => (tried.has(key) ? index : -1)));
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
    handoverDemand = (negotiation) => {
        var _a;
        const { player, other, stance } = meeting(negotiation);
        if (rules.hasSenate(other, player)) {
            return null;
        }
        if (((_a = rules.mayDemand) === null || _a === void 0 ? void 0 : _a.call(rules, negotiation)) === false) {
            return null;
        }
        // Nor of a computer player that has just paid for its peace.
        if (answered(negotiation, Accept_1.default, OfferPeaceWithGift_1.default)) {
            return null;
        }
        const amount = Math.min(Math.max(stance.fear, 0), Math.trunc((0, standing_1.gold)(dependencies, player) / numbers.goldUnit)) * numbers.goldUnit;
        return demand(new Gold_1.default(amount), other, player, negotiation);
    }, theOtherDemanded = (negotiation) => {
        const action = last(negotiation);
        return action instanceof DemandTribute_1.default &&
            action.by() === meeting(negotiation).other
            ? action
            : null;
    }, proposedByComputer = (negotiation) => {
        const action = last(negotiation);
        return (action instanceof ExchangeKnowledge_1.default ||
            action instanceof CancelTreaty_1.default ||
            action instanceof OfferPeace_1.default ||
            action instanceof DemandTribute_1.default) &&
            action.by() === meeting(negotiation).player
            ? action
            : null;
    }, overrules = (negotiation) => {
        var _a, _b;
        const { player, other } = meeting(negotiation);
        return (_b = (_a = rules.overruled) === null || _a === void 0 ? void 0 : _a.call(rules, other, player)) !== null && _b !== void 0 ? _b : false;
    }, rows = [
        [
            (negotiation) => last(negotiation) === null,
            (negotiation) => new Initiate_1.default(negotiation.players()[0], negotiation, ruleRegistry),
        ],
        [
            (negotiation) => last(negotiation) instanceof Initiate_1.default,
            (negotiation) => new Accept_1.default(negotiation.players()[1], last(negotiation), ruleRegistry),
        ],
        [
            (negotiation) => last(negotiation) instanceof Initiate_1.default,
            (negotiation) => new Decline_1.default(negotiation.players()[1], last(negotiation), ruleRegistry),
        ],
        // A call to war: the emissary received asks, and either answer ends the meeting; turned away, it goes. Once
        //  the call is made, the answers and the end follow from it, not from `warCall`. Refusing costs nothing, so it
        //  comes first (civ-clone/web-renderer#674).
        [
            (negotiation) => warCall(negotiation) !== null &&
                lastWas(negotiation, Accept_1.default, Initiate_1.default),
            (negotiation) => {
                var _a, _b;
                const { against, gift } = warCall(negotiation), [leader, called] = negotiation.players(), deal = (_b = (_a = rules.deals) === null || _a === void 0 ? void 0 : _a.joinWar(leader, called, against, gift)) !== null && _b !== void 0 ? _b : null;
                return gift === null
                    ? new JoinWar_1.default(against, leader, negotiation, ruleRegistry, deal)
                    : new JoinWarWithGift_1.default(against, gift, leader, negotiation, ruleRegistry, deal);
            },
        ],
        ...[Decline_1.default, Accept_1.default].map((Answer) => [
            (negotiation) => warCallMade(negotiation),
            (negotiation) => new Answer(negotiation.players()[1], last(negotiation), ruleRegistry),
        ]),
        [
            (negotiation) => warCallAnswered(negotiation) ||
                (warCall(negotiation) !== null &&
                    lastWas(negotiation, Decline_1.default, Initiate_1.default)),
            (negotiation) => end(negotiation, negotiation.players()[0]),
        ],
        // Turning the emissary away doesn't stop a hostile computer player declaring war.
        [
            (negotiation) => warCall(negotiation) === null &&
                lastWas(negotiation, Decline_1.default, Initiate_1.default),
            (negotiation) => {
                const { computer, player, stance } = meeting(negotiation);
                return computer === null && stance.hostile
                    ? conclusion(negotiation)
                    : end(negotiation, player);
            },
        ],
        [
            (negotiation) => warCall(negotiation) === null &&
                lastWas(negotiation, Accept_1.default, Initiate_1.default),
            (negotiation) => {
                const { computer, other, player, stance } = meeting(negotiation);
                if (computer !== null) {
                    return say(negotiation, `computer.${computer}`);
                }
                if ((0, holds_1.hasVendetta)(player, other, dependencies.interactionRegistry)) {
                    return say(negotiation, 'welcome.vendetta');
                }
                return say(negotiation, stance.atPeace ? 'welcome.peace' : 'welcome.no-peace');
            },
        ],
        // Every dialogue is acknowledged by the player it's said to, but the hand-over: the other answers that with its
        //  reply, so "You respond..." is where it chooses one (civ-clone/web-renderer#454).
        [
            (negotiation) => last(negotiation) instanceof Dialogue_1.default &&
                !justSaid(negotiation, 'handover'),
            (negotiation) => new Acknowledge_1.default(meeting(negotiation).other, last(negotiation), ruleRegistry),
        ],
        [
            (negotiation) => acknowledged(negotiation, 'welcome', 'exchange-knowledge'),
            nextTopic,
        ],
        [
            (negotiation) => acknowledged(negotiation, 'computer', 'declare-war', 'farewell') ||
                (!rules.carriesOnAfterPeace &&
                    acknowledged(negotiation, 'accept-peace', 'overruled')),
            (negotiation) => end(negotiation, meeting(negotiation).player),
        ],
        // Peace made, the meeting carries on where a ruleset says so: the welcome the senate's line cut short, then
        //  the hand-over.
        [
            (negotiation) => rules.carriesOnAfterPeace === true &&
                acknowledged(negotiation, 'overruled'),
            (negotiation) => say(negotiation, 'accept-peace.neutral'),
        ],
        [
            (negotiation) => rules.carriesOnAfterPeace === true &&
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
            (negotiation) => proposedByComputer(negotiation) !== null &&
                !(last(negotiation) instanceof OfferPeace_1.default),
            (negotiation) => decline(negotiation),
        ],
        [
            (negotiation) => proposedByComputer(negotiation) !== null,
            (negotiation) => new Accept_1.default(meeting(negotiation).other, last(negotiation), ruleRegistry),
        ],
        [
            (negotiation) => proposedByComputer(negotiation) !== null &&
                last(negotiation) instanceof OfferPeace_1.default,
            (negotiation) => decline(negotiation),
        ],
        [
            (negotiation) => lastWas(negotiation, Accept_1.default, OfferPeace_1.default),
            (negotiation) => say(negotiation, 'accept-peace.neutral'),
        ],
        // The other player's senate signs the peace it refused, and the meeting is over.
        [
            (negotiation) => lastWas(negotiation, Decline_1.default, OfferPeace_1.default) && overrules(negotiation),
            (negotiation) => say(negotiation, 'overruled'),
        ],
        [
            (negotiation) => lastWas(negotiation, Decline_1.default, OfferPeace_1.default) && !overrules(negotiation),
            sweetener,
        ],
        [
            (negotiation) => lastWas(negotiation, Accept_1.default, ExchangeKnowledge_1.default, CancelTreaty_1.default, DemandTribute_1.default) ||
                lastWas(negotiation, Decline_1.default, ExchangeKnowledge_1.default, CancelTreaty_1.default, DemandTribute_1.default),
            (negotiation) => {
                const resolution = last(negotiation), { player } = meeting(negotiation), taken = resolution instanceof Accept_1.default &&
                    resolution.proposal() instanceof ExchangeKnowledge_1.default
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
                const demand = theOtherDemanded(negotiation), tribute = demand.tribute(), { player, stance } = meeting(negotiation);
                if (tribute instanceof Gold_1.default && tribute.value() > 0) {
                    return new Accept_1.default(player, demand, ruleRegistry);
                }
                if (stance.wasHostile) {
                    return say(negotiation, 'declare-war.provoked');
                }
                return new Decline_1.default(player, demand, ruleRegistry);
            },
        ],
    ];
    if (rules.isHuman === undefined) {
        return rows;
    }
    const isHuman = rules.isHuman;
    return rows.map(([applies, next]) => [
        (negotiation) => !(0, personLed_1.personLed)(isHuman, negotiation) && applies(negotiation),
        next,
    ]);
};
exports.meetingSteps = meetingSteps;
exports.default = exports.meetingSteps;
//# sourceMappingURL=meetingSteps.js.map