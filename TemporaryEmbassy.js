"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TemporaryEmbassy = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Turn_1 = require("@civ-clone/core-turn-based-game/Turn");
const Interaction_1 = require("@civ-clone/core-diplomacy/Interaction");
/**
 * An embassy `holder()` has with `host()` only while `provider()` gives it: a wonder that acts as an embassy with
 *  everyone, say (civ-clone/web-renderer#2050). Whatever gives it removes it when that lapses. It's one way, as an
 *  `Embassy` is, and `hasEmbassy` counts it, but it isn't an `Embassy`: one of those is the player's own, which may
 *  make contact or stop a Diplomat establishing one, and this does neither (`hasOwnEmbassy` counts only an `Embassy`).
 *  `provider()` is a key the giver chooses, not the thing itself, so a save never refers to something since gone.
 *  `Created` runs inside `Interaction`'s constructor, before the fields below are set: read the players from
 *  `players()` there.
 */
class TemporaryEmbassy extends Interaction_1.default {
    constructor(holder, host, provider, ruleRegistry = RuleRegistry_1.instance, turn = Turn_1.instance) {
        super(holder, host, ruleRegistry, turn);
        this._holder = holder;
        this._host = host;
        this._provider = provider;
        this.addKey('holder', 'host', 'provider');
    }
    holder() {
        return this._holder;
    }
    host() {
        return this._host;
    }
    provider() {
        return this._provider;
    }
}
exports.TemporaryEmbassy = TemporaryEmbassy;
exports.default = TemporaryEmbassy;
//# sourceMappingURL=TemporaryEmbassy.js.map