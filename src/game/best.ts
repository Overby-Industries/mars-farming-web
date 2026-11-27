// The player's best round, kept in this browser (GamePix keeps the same localStorage for its players). Storage can be missing or
// refused (a private window, blocked site data), so every use is guarded and the game plays the same without it.

import { isBetter } from './mission.ts';
import type { MissionResult } from './mission.ts';

const KEY = 'mars-farming-best';

export function loadBest(): MissionResult | null {
  try {
    const saved: unknown = JSON.parse(globalThis.localStorage.getItem(KEY) ?? 'null');
    const r = saved as MissionResult | null;
    return r && typeof r.sols === 'number' && typeof r.stars === 'number' ? r : null;
  } catch {
    return null;
  }
}

// keeps the result if it beats the saved one; returns the best of the two
export function keepBest(result: MissionResult): MissionResult {
  const best = loadBest();
  if (!isBetter(result, best)) return best!;
  try {
    globalThis.localStorage.setItem(KEY, JSON.stringify(result));
  } catch {
    // not kept: nothing to do
  }
  return result;
}
