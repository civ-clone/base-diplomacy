"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mayOpenTalks = void 0;
const MayOpenTalks_1 = require("../Rules/MayOpenTalks");
/** Whether `player` may open talks with `other`: at least one `MayOpenTalks` rule answers, and every answer is `true`. */
const mayOpenTalks = ({ ruleRegistry }, player, other) => {
    const answers = ruleRegistry.process(MayOpenTalks_1.default, player, other);
    return answers.length > 0 && answers.every((answer) => answer);
};
exports.mayOpenTalks = mayOpenTalks;
exports.default = exports.mayOpenTalks;
//# sourceMappingURL=mayOpenTalks.js.map