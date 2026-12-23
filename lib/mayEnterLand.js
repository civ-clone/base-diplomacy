"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mayEnterLand = void 0;
const MayEnterLand_1 = require("../Rules/MayEnterLand");
/** Whether `unit` may move onto its treaty partner's land without breaking the treaty: whether any `MayEnterLand` rule says so. */
const mayEnterLand = ({ ruleRegistry }, unit, tile, partner) => ruleRegistry
    .process(MayEnterLand_1.default, unit, tile, partner)
    .some((answer) => answer);
exports.mayEnterLand = mayEnterLand;
exports.default = exports.mayEnterLand;
//# sourceMappingURL=mayEnterLand.js.map