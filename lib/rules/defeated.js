"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defeatedRules = void 0;
const Action_1 = require("@civ-clone/core-unit/Action");
const Defeated_1 = require("@civ-clone/core-unit/Rules/Defeated");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const High_1 = require("@civ-clone/core-rule/Priorities/High");
const shamPeace_1 = require("../shamPeace");
/**
 * `<prefix>:unit/defeated/sneak-attack`: the first battle between a player that dropped a sham peace and the player it
 *  kept it with (`dropShamPeace`). Where the attacker dropped it, the player attacked hears of a sneak attack
 *  (`player:sneak-attacked`, with the player attacked, the attacker and the attack), as Civ1 says "Sneak attack by
 *  <nation> forces!" (v474.05, civd `BATTLE.C`). Either way the sham goes, so it's told once: where the other attacked
 *  first, without a word. A unit's `Defeated` rules follow every battle, whichever side lost (`Attack`), and this comes
 *  early (`High`), before what the loss sets off is told.
 */
const defeatedRules = (prefix, dependencies, engine) => [
    new Defeated_1.default(`${prefix}:unit/defeated/sneak-attack`, new High_1.default(), new Effect_1.default((unit, by, action) => {
        // Only a battle has an attack to read.
        if (!(action instanceof Action_1.default)) {
            return;
        }
        const attacker = action.unit().player(), defender = (action.unit() === unit ? by : unit).player();
        if (attacker === defender) {
            return;
        }
        const dropped = (0, shamPeace_1.sneakAttack)(dependencies, attacker, defender), droppedByDefender = (0, shamPeace_1.sneakAttack)(dependencies, defender, attacker);
        droppedByDefender === null || droppedByDefender === void 0 ? void 0 : droppedByDefender.expire(attacker);
        if (dropped === null) {
            return;
        }
        dropped.expire(attacker);
        engine.emit('player:sneak-attacked', defender, attacker, action);
    })),
];
exports.defeatedRules = defeatedRules;
exports.default = exports.defeatedRules;
//# sourceMappingURL=defeated.js.map