"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolvedRules = void 0;
const declareWar_1 = require("../declareWar");
const Accept_1 = require("@civ-clone/core-diplomacy/Proposal/Accept");
const Acknowledge_1 = require("@civ-clone/core-diplomacy/Proposal/Acknowledge");
const CancelTreaty_1 = require("@civ-clone/library-diplomacy/Proposals/CancelTreaty");
const ChoiceMeta_1 = require("@civ-clone/core-client/ChoiceMeta");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const DemandTribute_1 = require("@civ-clone/library-diplomacy/Proposals/DemandTribute");
const Dialogue_1 = require("@civ-clone/core-diplomacy/Negotiation/Dialogue");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const ExchangeKnowledge_1 = require("@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge");
const OfferPeace_1 = require("@civ-clone/library-diplomacy/Proposals/OfferPeace");
const OfferPeaceWithGift_1 = require("@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift");
const Peace_1 = require("@civ-clone/base-diplomacy-declaration-peace/Peace");
const Resolved_1 = require("@civ-clone/core-diplomacy/Rules/Proposal/Resolved");
const Vendetta_1 = require("@civ-clone/library-diplomacy/Declarations/Vendetta");
const Never_1 = require("@civ-clone/core-diplomacy/Expiries/Never");
const declareWar_2 = require("../declareWar");
const knowledge_1 = require("../knowledge");
const meeting_1 = require("../meeting");
const exchanged_1 = require("../exchanged");
/**
 * What each answer in a meeting does (`stepRules`):
 *
 * - `<prefix>:proposal/resolved/peace`: peace accepted, with the gifts that came with it;
 * - `<prefix>:proposal/resolved/tribute`: tribute paid;
 * - `<prefix>:proposal/resolved/cancel-treaty`: the other player cancels its treaty with the computer player's enemy,
 *   who won't forget it; with chance `waiveTribute` the computer player then waives its tribute;
 * - `<prefix>:proposal/resolved/exchange-knowledge`: each side picks an advance the other has;
 * - `<prefix>:proposal/resolved/declare-war`: war declared;
 * - `<prefix>:proposal/resolved/overruled`: the other player's senate signs the peace it refused (`meetingSteps`'
 *   `overruled`);
 * - `<prefix>:proposal/resolved/computer-peace`: two computer players make peace, each giving the other an advance
 *   first if both have one to give.
 */
const resolvedRules = (prefix, dependencies, random, waiveTribute) => {
    const { clientRegistry, playerResearchRegistry, ruleRegistry } = dependencies, accepted = (ProposalType) => new Criterion_1.default((resolution, proposal) => resolution instanceof Accept_1.default && proposal instanceof ProposalType), acknowledged = (...keys) => new Criterion_1.default((resolution, proposal) => resolution instanceof Acknowledge_1.default &&
        proposal instanceof Dialogue_1.default &&
        keys.some((key) => proposal.key() === key || proposal.key().startsWith(`${key}.`)));
    return [
        new Resolved_1.default(`${prefix}:proposal/resolved/peace`, accepted(OfferPeace_1.default), new Effect_1.default(async (resolution, proposal) => {
            if (proposal instanceof OfferPeaceWithGift_1.default) {
                proposal
                    .gifts()
                    .forEach((gift) => (0, knowledge_1.give)(dependencies, gift, proposal.by(), resolution.by()));
            }
            (0, declareWar_1.makePeace)(dependencies, proposal.by(), resolution.by());
        })),
        new Resolved_1.default(`${prefix}:proposal/resolved/tribute`, accepted(DemandTribute_1.default), new Effect_1.default(async (resolution, proposal) => {
            (0, knowledge_1.give)(dependencies, proposal.tribute(), resolution.by(), proposal.by());
            (0, meeting_1.calm)(proposal);
        })),
        new Resolved_1.default(`${prefix}:proposal/resolved/cancel-treaty`, accepted(CancelTreaty_1.default), new Effect_1.default(async (resolution, proposal) => {
            const enemy = proposal.with(), meeting = (0, meeting_1.knownMeeting)((0, meeting_1.negotiationOf)(proposal));
            (0, declareWar_2.activeDeclarations)(dependencies, Peace_1.default, resolution.by(), enemy).forEach((peace) => peace.expire(resolution.by()));
            dependencies.interactionRegistry.register(new Vendetta_1.default(enemy, resolution.by(), new Never_1.default(), ruleRegistry));
            (0, meeting_1.calm)(proposal);
            if (meeting !== null && random() < waiveTribute) {
                meeting.stance.tribute = 0;
            }
        })),
        new Resolved_1.default(`${prefix}:proposal/resolved/exchange-knowledge`, accepted(ExchangeKnowledge_1.default), new Effect_1.default(async (resolution, proposal) => {
            // `resolution.by()` agreed to the exchange; each side picks what it takes.
            const [by, other] = [resolution.by(), resolution.for()[0]], choose = (player, from) => clientRegistry.getByPlayer(player).chooseFromList(new ChoiceMeta_1.default((0, knowledge_1.advancesLacked)(dependencies, from, player).map((advance) => advance.sourceClass()), 'diplomacy.exchange-knowledge', resolution)), byAdvance = await choose(by, other), otherAdvance = await choose(other, by);
            playerResearchRegistry.getByPlayer(by).addAdvance(byAdvance);
            playerResearchRegistry.getByPlayer(other).addAdvance(otherAdvance);
            (0, exchanged_1.recordTaken)(proposal, by, byAdvance);
            (0, exchanged_1.recordTaken)(proposal, other, otherAdvance);
            (0, meeting_1.calm)(proposal);
        })),
        new Resolved_1.default(`${prefix}:proposal/resolved/declare-war`, acknowledged('declare-war', 'computer.war'), new Effect_1.default(async (resolution, proposal) => (0, declareWar_1.declareWar)(dependencies, proposal.by(), resolution.by()))),
        // The other player's senate signs the peace it refused (`meetingSteps`' `overruled`; civd `AUDIENCE.C` ~409, "You
        //  are overruled by the Senate. Treaty signed.", then `make_peace(civ)`). civ-clone/web-renderer#133.
        new Resolved_1.default(`${prefix}:proposal/resolved/overruled`, acknowledged('overruled'), new Effect_1.default(async (resolution, proposal) => {
            (0, declareWar_1.makePeace)(dependencies, proposal.by(), resolution.by());
        })),
        new Resolved_1.default(`${prefix}:proposal/resolved/computer-peace`, acknowledged('computer.peace'), new Effect_1.default(async (resolution, proposal) => {
            const [player, other] = [proposal.by(), resolution.by()], theirs = (0, knowledge_1.advancesLacked)(dependencies, other, player), ours = (0, knowledge_1.advancesLacked)(dependencies, player, other);
            if (theirs.length > 0 && ours.length > 0) {
                (0, knowledge_1.give)(dependencies, theirs[theirs.length - 1], other, player);
                (0, knowledge_1.give)(dependencies, ours[ours.length - 1], player, other);
            }
            (0, declareWar_1.makePeace)(dependencies, player, other);
        })),
    ];
};
exports.resolvedRules = resolvedRules;
exports.default = exports.resolvedRules;
//# sourceMappingURL=resolved.js.map