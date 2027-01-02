# base-diplomacy

Baseline diplomacy a ruleset builds its rules from: contact, standing, war and peace, a computer player's stance at a
meeting and the steps of the meeting itself. Each is a plain function, and the ruleset passes in its own content (who
is a person, which units are nuclear, its leaders' tempers, which governments answer to a senate, the difficulty
level) and its own numbers, so it keeps its own rule ids, numbers and registration:

- `lib/Dependencies`: the registries the functions read. `playerWorldRegistry` is optional: only `shareMaps` needs
  it.
- `lib/Readers`: what the ruleset tells them about its content.
- `lib/standing`: `presence`, `landMassesOf`, `presenceOn`, `power`, `unitCount`, `gold`, `cityCount`, `atPeace`,
  `haveMet`, `atWar`, `traitScore`, `governedBy`, `rankFromTop` and `rankedFirst`.
- `lib/treatyLevel`: `treatyLevel(dependencies, player, other)`, how far the pair's treaties go (`TreatyLevel`: war <
  contact < ceasefire < peace < alliance); `hasTreatyLevel(dependencies, player, other, level)`, whether they reach
  `level`, which stops looking once they do; and `treatyName`. `atPeace` is `hasTreatyLevel(..., TreatyLevel.Peace)`:
  ask these rather than looking for a `Peace`, so ceasefires and alliances count. War and contact differ only for
  rule sets that make ceasefires (`makeCeasefire` ends the war). `atWar` is met with no treaty, a ceasefire counting
  as one; Civ1 has none, so for it that is met with no peace, as before.
- `lib/contact`: `contactOnMove(interactionRegistry, unitRegistry)`, the criteria and effect of a `Moved` rule that
  makes contact between players whose units meet.
- `lib/declareWar`: `declareWar(dependencies, player, other, forced?)`, which ends every treaty between them and
  tells the `DeclaredWar` rules (`Rules/DeclaredWar`: `(by, against, forced, broken)`, `broken` the `TreatyLevel`
  just before) whether `player` was made to declare it; `makePeace` (which ends a ceasefire), `makeCeasefire`,
  `makeAlliance` (an `Alliance` beside a `Peace`, so the pair stays at peace when `cancelAlliance` ends it;
  `cancelAlliance` with no alliance does nothing) and `activeDeclarations`.
- `TemporaryEmbassy(holder, host, provider)`: an embassy held only while `provider` (a key its giver chooses, such
  as a wonder's) gives it; the giver removes it when that lapses. One way, and not an `Embassy`.
- `lib/embassy`: `hasEmbassy(dependencies, player, other)`, one way: an `Embassy` or a `TemporaryEmbassy` `player`
  holds with `other`, or any `HasEmbassy` rule (`Rules/HasEmbassy`) answering `true`. `hasOwnEmbassy` counts only an
  `Embassy`, the player's own (what stops a Diplomat establishing another).
- `lib/patience`: `patience(dependencies, holder, toward)`, with `spent()`, `spend(amount?)` and `reset()`: how much of
  a computer player's patience with another is used up, kept between meetings.
- `lib/lastContact`: `lastContact(dependencies, player, other)` and `recordContact(dependencies, player, other,
  turn)`: the turn the pair were last in contact.
- `lib/shareMaps`: `shareMaps({ playerWorldRegistry }, player, other)`, each comes to know every square the other
  knows (and so what's on it: improvements and cities).
- `lib/personMeeting`: pieces for a meeting a person opens (`Negotiation#initiator()`), as `MeetingStep` rows:
  `audience`, `proposalMenu` (every proposal the ruleset makes that the `ProposalAvailable` rules allow, then leaving),
  `computerAnswer` (from the ruleset's `answer`), `patienceEnds`, all of them in `personMeetingSteps`; and
  `spendPatienceRules`, an `Interaction` rule spending the computer player's patience with each proposal. Every row
  applies only when a person opened the negotiation, so a meeting a computer player opens (`meetingSteps`) is
  untouched; `meetingFor` works a meeting out from the first player's side, so don't ask it for these.
- `Offer` and `lib/offers`: a deal one player offers another outside any meeting, sent on one's turn and answered on the
  other's, with nothing waiting on it. `makeOffer`, `withdrawOffer` and `answerOffer` are a player's orders; whoever runs
  the turns calls `startTurn` and `endTurn`; `takeNews` is what became of the ones a player sent, once.
  `MayOffer` rules say who may send whom any (a game with computer players needs one that leaves them out),
  `TermOffered` what may be on one, for an add-on to add to, and
  `OfferBinds` which are accepted for a player with no say. `lib/rules/offers` has them for a rule set in which peace
  may be offered. A game may make offers of its own kind, a class extending `Offer` that says why it's made, by giving
  `makeOffer` what makes one; that class has to be registered with the game's classes, for a saved game to have it back.
- `lib/shamPeace`: `dropShamPeace(dependencies, player, random, chance)`, for a `TurnStart` rule, and `sneakAttack(dependencies, attacker, defender)`, the dropped sham that makes their next battle a sneak attack.
- `lib/stance`: `stance(dependencies, readers, numbers, player, other, random?, changeGovernment?)`, how a computer
  player comes to a meeting, with `StanceNumbers`.
- `lib/wouldGoToWar`: `wouldGoToWar(dependencies, readers, threshold, player, other)`, whether two computer players
  meeting go to war.
- `lib/meeting`: `meetingFor(dependencies, rules, negotiation, random)`, the meeting worked out once per
  negotiation, `knownMeeting`, `negotiationOf` and `calm`.
- `lib/meetingSteps`: `meetingSteps(dependencies, rules, numbers)`, the meeting's steps in order, each a criterion
  and what comes next, for the ruleset to make `Step` rules of. Given `rules.isHuman`, no row applies to a meeting a
  person opened (`lib/personLed`), so a ruleset can register these beside `personMeetingSteps`. Given
  `rules.overruled`, a player whose senate overrules it has a refused peace signed for it (`overruled`, then
  `<prefix>:proposal/resolved/overruled`), with nothing more offered. Given `rules.deals`, each proposal puts a deal,
  which gives what is agreed as it's accepted: the ruleset's `Resolved` rules mustn't give it again, so don't give
  `deals` to a ruleset that uses `lib/rules/resolved`. A deal that can't be carried out when it's accepted is recorded
  `Lapsed`, and ends the meeting.
- `lib/meetingDeals`: `meetingDeals({ ruleRegistry })`, the deals for `rules.deals`: peace (with gifts), tribute, an
  exchange of knowledge, cancelling a treaty and a call to war. Each is `null`, to put none, in a game without every
  kind of term it needs (`TermInRules`).
- `lib/mayEnterLand`: whether a unit may move onto a treaty partner's land without breaking the treaty, by the `MayEnterLand`
  rules (`Rules/MayEnterLand`): any one of them lets it. With none, the rule set's own way stands.
- `lib/mayOpenTalks`: whether a player may open talks with another, by the `MayOpenTalks` rules (`Rules/MayOpenTalks`): at
  least one answers, and all `true`. With none, nobody may, so an add-on can allow it under rules that don't.
- `OpenedTalks`: the `Negotiation` for talks opened that way. It's saved as its own class, so that a rule set can keep its
  own meetings' rules out of it.
- `lib/knowledge`: `advancesLacked` and `give`.
- `lib/exchanged`: `recordTaken` and `takenBy`, what each player took in an exchange of knowledge.
- `Records/PatienceRecord` and `Records/LastContactRecord`: the saved records behind `patience` and `lastContact`,
  `RelationRecord`s in the `InteractionRegistry`, made only when a ruleset first writes one. Saves name them by class
  name, so a game that uses them registers them as saveable classes.
- `Dialogues/AdvanceTaken`: the `Dialogue` in which a player says which advance it took in an exchange of knowledge
  (key `exchange-knowledge.taken`). Saves name it by its class name, so a game registers it as a saveable class.

- `lib/rules/*`: rule assemblers, which build a ruleset's rules with its own id prefix (`<prefix>:...`) and numbers,
  rule for rule as civ1-diplomacy's: `expiredRules`, `interactionRules`, `stepRules`, `mayNegotiateRules` (with
  `MeetingSpacing`), `turnStartRules`, `resolvedRules`, `detonatedRules`, `defeatedRules` (a sneak attack after a dropped sham peace), `shamPeaceEndedRules` (a sham ends with its peace, unless its holder is dropping it: `isDroppingShamPeace`) and `movedRules`. `lib/rules/terms` gives a
  deal's peace, and its end to a treaty, for a ruleset that has those terms.

A library: it registers no rules. See `civ1-diplomacy` for Civilization's.
