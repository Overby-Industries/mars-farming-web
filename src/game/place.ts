// What differs between the two farming sims, for the code they share: advisor.ts and training.ts are the same files in both.
import type { BedInfo, Status } from '../rules/types.ts';
import { MISSION } from './mission.ts';

export { SLOTS_PER_BED } from './dome.ts';

export const PLACE = {
  medium: 'regolith',
  reservoir: 'ice-melt reserve',
  day: 'sol',
  days: 'sols',
  welcome: 'Welcome to the dome',
  mission: `grow lettuce, radish and tomato, and ${MISSION.foodKg} kg of food in all, to feed the dome's first crew`,
} as const;

export interface Note {
  key: string;
  text: string;
}

// hints only this place has, for "What now?": the urgent ones come early, the tips when nothing else needs doing
export function placeNotes(_status: Status, _beds: BedInfo[], _playing: boolean): { urgent: Note[]; tips: Note[] } {
  return { urgent: [], tips: [] };
}
