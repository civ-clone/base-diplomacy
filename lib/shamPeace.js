"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sneakAttack = exports.isDroppingShamPeace = exports.dropShamPeace = void 0;
const Peace_1 = require("@civ-clone/base-diplomacy-declaration-peace/Peace");
const ShamPeace_1 = require("@civ-clone/library-diplomacy/Declarations/ShamPeace");
const declareWar_1 = require("./declareWar");
// The peaces being dropped by `dropShamPeace`, while they end. Any other way a peace ends by its holder (broken in
//  battle, given up in a deal) isn't a drop. Kept here, not on the peace, so it is no part of a save.
const dropping = new WeakSet();
// A computer player keeping a peace it means to break drops it, without a word, with chance `chance` each time it's
//  asked (`random` is only asked while the treaty stands). The treaty goes; the sham stays, with no treaty under it, to
//  mark the next battle between the two as a sneak attack (`sneakAttack`), as Civ1 does (v474.05, civd `DIPLOMAC.C`:
//  flag 0x100 becomes 0x200). A sham with no treaty under it is left as it is.
const dropShamPeace = (dependencies, player, random, chance) => dependencies.interactionRegistry
    .getByPlayer(player)
    .filter((interaction) => interaction instanceof ShamPeace_1.default &&
    interaction.active() &&
    interaction.holder() === player)
    .forEach((sham) => {
    const treaties = (0, declareWar_1.activeDeclarations)(dependencies, Peace_1.default, sham.holder(), sham.against());
    if (treaties.length === 0 || random() >= chance) {
        return;
    }
    treaties.forEach((peace) => {
        dropping.add(peace);
        try {
            peace.expire(sham.holder());
        }
        finally {
            dropping.delete(peace);
        }
    });
});
exports.dropShamPeace = dropShamPeace;
/** Whether `peace` is ending because a player that only pretended to keep it is dropping it (`dropShamPeace`). */
const isDroppingShamPeace = (peace) => dropping.has(peace);
exports.isDroppingShamPeace = isDroppingShamPeace;
/**
 * The sham peace `attacker` dropped against `defender`, which marks the first battle between them since as a sneak
 *  attack (`dropShamPeace`), or `null` for none: a `ShamPeace` still active with no peace under it.
 */
const sneakAttack = (dependencies, attacker, defender) => {
    var _a;
    return (_a = (0, declareWar_1.activeDeclarations)(dependencies, ShamPeace_1.default, attacker, defender)
        .filter((sham) => sham.holder() === attacker)
        .find(() => (0, declareWar_1.activeDeclarations)(dependencies, Peace_1.default, attacker, defender).length === 0)) !== null && _a !== void 0 ? _a : null;
};
exports.sneakAttack = sneakAttack;
exports.default = exports.dropShamPeace;
//# sourceMappingURL=shamPeace.js.map