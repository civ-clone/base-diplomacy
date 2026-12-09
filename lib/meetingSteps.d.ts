import { Meeting } from './meeting';
import Advance from '@civ-clone/core-science/Advance';
import Dependencies from './Dependencies';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
export type Next = (negotiation: Negotiation) => IAction | null;
export type MeetingStep = [(negotiation: Negotiation) => boolean, Next];
export interface MeetingStepRules {
  meeting: (negotiation: Negotiation) => Meeting;
  isHuman?: (player: Player) => boolean;
  hasSenate: (player: Player, other: Player) => boolean;
  overruled?: (player: Player, other: Player) => boolean;
  carriesOnAfterPeace?: boolean;
  envoyAudience?: (negotiation: Negotiation) => boolean;
  mayDemand?: (negotiation: Negotiation) => boolean;
  /**
   * The call to war the meeting is held for, if it is one: the leader asks the other to declare war on `against`,
   *  with `gift` if it offers gold, and the meeting ends with the answer (civd `DIPLOMAC.C` ~66-114,
   *  civ-clone/web-renderer#1788). No greeting, and nothing is said or declared if the emissary is turned away.
   */
  warCall?: (negotiation: Negotiation) => WarCallTerms | null;
  advanceTaken: (
    player: Player,
    advance: typeof Advance,
    negotiation: Negotiation
  ) => IAction;
  takenBy: (proposal: any, player: Player) => typeof Advance | null;
}
/** What a leader's call to war asks (`MeetingStepRules.warCall`). */
export interface WarCallTerms {
  against: Player;
  gift: Gold | null;
}
export interface MeetingStepNumbers {
  openKnowledge: number;
  provokingTribute: number;
  goldUnit: number;
  advanceGiftFear: number;
  goldGift: (fear: number) => number;
  quietFear?: number;
}
export declare const meetingSteps: (
  dependencies: Dependencies,
  rules: MeetingStepRules,
  numbers: MeetingStepNumbers
) => MeetingStep[];
export default meetingSteps;
