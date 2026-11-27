// The goal of a round: feed the dome's first crew. Harvest lettuce, radish and tomato (potatoes are slow, so they only count toward
// the weight) and enough food in all. Tuned by playing the real rules with scripted players: one who looks every day or two wins around
// sol 112 (about three minutes at 16x), one who looks every three sols still wins, and three stars need no plant lost and sol 130.

import type { SpeciesKey } from '../rules/types.ts';

export const MISSION = {
  crops: ['lettuce', 'radish', 'tomato'] as readonly SpeciesKey[],
  foodKg: 2,
  starSol: 130,
} as const;

export interface MissionResult {
  sols: number;
  foodKg: number;
  plantsLost: number;
  stars: number; // 1 to 3
}

export function cropsHarvested(harvestedBySpecies: Record<SpeciesKey, number>): number {
  return MISSION.crops.filter((crop) => harvestedBySpecies[crop] > 0).length;
}

export function missionDone(harvestedBySpecies: Record<SpeciesKey, number>, foodKg: number): boolean {
  return cropsHarvested(harvestedBySpecies) === MISSION.crops.length && foodKg >= MISSION.foodKg;
}

export function missionStars(sols: number, plantsLost: number): number {
  return 1 + (plantsLost === 0 ? 1 : 0) + (sols <= MISSION.starSol ? 1 : 0);
}

// more stars beat fewer; with the same stars, fewer sols win
export function isBetter(result: MissionResult, than: MissionResult | null): boolean {
  return !than || result.stars > than.stars || (result.stars === than.stars && result.sols < than.sols);
}
