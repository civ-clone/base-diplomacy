"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasEmbassy = exports.hasOwnEmbassy = void 0;
const Embassy_1 = require("@civ-clone/base-unit-action-establish-embassy/Embassy");
const HasEmbassy_1 = require("../Rules/HasEmbassy");
const TemporaryEmbassy_1 = require("../TemporaryEmbassy");
/**
 * Whether `player` has an embassy of its own with `other`: an `Embassy` it holds there, established by a Diplomat or
 *  given in talks. Not one a wonder gives (`TemporaryEmbassy`, `HasEmbassy`), which doesn't stop a Diplomat
 *  establishing one, and lapses. One way, as an `Embassy` is.
 */
const hasOwnEmbassy = ({ interactionRegistry }, player, other) => interactionRegistry
    .getByPlayers(player, other)
    .some((interaction) => interaction instanceof Embassy_1.default &&
    interaction.holder() === player);
exports.hasOwnEmbassy = hasOwnEmbassy;
/**
 * Whether `player` has an embassy with `other`: one of its own (`hasOwnEmbassy`), or a `TemporaryEmbassy` it holds
 *  there (a wonder that acts as an embassy with everyone, say, civ-clone/web-renderer#2050), or, failing those, any
 *  `HasEmbassy` rule answering `true`. One way, as an `Embassy` is. With no `ruleRegistry`, or no `HasEmbassy` rule,
 *  only the records count.
 */
const hasEmbassy = ({ interactionRegistry, ruleRegistry, }, player, other) => (0, exports.hasOwnEmbassy)({ interactionRegistry }, player, other) ||
    interactionRegistry
        .getByPlayers(player, other)
        .some((interaction) => interaction instanceof TemporaryEmbassy_1.default &&
        interaction.holder() === player) ||
    (ruleRegistry !== undefined &&
        ruleRegistry
            .process(HasEmbassy_1.default, player, other)
            .some((answer) => answer));
exports.hasEmbassy = hasEmbassy;
exports.default = exports.hasEmbassy;
//# sourceMappingURL=embassy.js.map