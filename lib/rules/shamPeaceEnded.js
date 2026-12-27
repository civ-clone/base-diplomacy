"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shamPeaceEndedRules = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Expired_1 = require("@civ-clone/core-diplomacy/Rules/Declaration/Expired");
const Low_1 = require("@civ-clone/core-rule/Priorities/Low");
const Peace_1 = require("@civ-clone/base-diplomacy-declaration-peace/Peace");
const ShamPeace_1 = require("@civ-clone/library-diplomacy/Declarations/ShamPeace");
const declareWar_1 = require("../declareWar");
const shamPeace_1 = require("../shamPeace");
/**
 * `<prefix>:declaration/expired/sham-peace`: a sham peace ends with its peace, unless its holder is dropping the peace
 *  (`dropShamPeace`), whose sham is left to mark the next battle as a sneak attack (`sneakAttack`). A peace the other
 *  player broke, or one ended by no one, leaves nothing to sneak-attack: as Civ1 clears its flag 0x200 when the victim
 *  attacks first. Nor does one its holder ended any other way (civ-clone/web-renderer#2285): attacking under it, which
 *  is the attack itself, or giving it up in a deal, which the other player knows of. While another peace
 *  still stands between the two (an alliance is a peace, and stands beside one), the sham stays with that. Late
 *  (`Low`), after the announcement (`expiredRules`).
 */
const shamPeaceEndedRules = (prefix, dependencies) => [
    new Expired_1.default(`${prefix}:declaration/expired/sham-peace`, new Low_1.default(), new Criterion_1.default((declaration) => declaration instanceof Peace_1.default), new Effect_1.default((peace, by = null) => {
        const [one, other] = peace.players();
        if ((0, declareWar_1.activeDeclarations)(dependencies, Peace_1.default, one, other).length > 0) {
            return;
        }
        [
            [one, other],
            [other, one],
        ].forEach(([holder, against]) => (0, declareWar_1.activeDeclarations)(dependencies, ShamPeace_1.default, holder, against)
            .filter((sham) => sham.holder() === holder &&
            !(holder === by && (0, shamPeace_1.isDroppingShamPeace)(peace)))
            .forEach((sham) => sham.expire(by)));
    })),
];
exports.shamPeaceEndedRules = shamPeaceEndedRules;
exports.default = exports.shamPeaceEndedRules;
//# sourceMappingURL=shamPeaceEnded.js.map