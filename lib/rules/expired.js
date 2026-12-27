"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expiredRules = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Expired_1 = require("@civ-clone/core-diplomacy/Rules/Declaration/Expired");
const ShamPeace_1 = require("@civ-clone/library-diplomacy/Declarations/ShamPeace");
const shamPeace_1 = require("../shamPeace");
/**
 * `<prefix>:declaration/expired/announce`: the engine's listeners hear of a treaty that ended, and who ended it (`by`,
 *  if anyone did: whoever breaks a treaty isn't told they've been attacked). A peace dropped by a player that only
 *  pretended to keep it ends unannounced (`turnStartRules`), as does the pretence itself. One that ends any other way,
 *  even with a pretence standing, is announced (civ-clone/web-renderer#2285).
 */
const expiredRules = (prefix, engine) => [
    new Expired_1.default(`${prefix}:declaration/expired/announce`, new Criterion_1.default((declaration) => !(declaration instanceof ShamPeace_1.default) && !(0, shamPeace_1.isDroppingShamPeace)(declaration)), new Effect_1.default((declaration, by = null) => {
        engine.emit('diplomacy:declaration-expired', declaration, by);
        declaration
            .players()
            .forEach((player) => engine.emit('player:declaration-expired', player, declaration, by));
    })),
];
exports.expiredRules = expiredRules;
exports.default = exports.expiredRules;
//# sourceMappingURL=expired.js.map