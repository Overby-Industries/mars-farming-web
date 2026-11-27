import type { FarmRules, RulesBay, SettingKey } from '../rules/types.ts';

// A Mars dome as the desktop game sets one up (mars-farming, godot/scripts/dome.gd, make_bay): the sun through the glazing, a little LED
// light from 18:00 to midnight on solar power, a cool dome with a day and night swing, and an ice-melt reserve that is topped up a little
// every day. DESIGN VALUES, like all the numbers in the rules.
export const MARS_DOME_SETTINGS: ReadonlyArray<readonly [SettingKey, number]> = [
  ['sun_peak_ppfd', 650],
  ['temp_c', 19],
  ['temp_swing_c', 6],
  ['light_on_hour', 18],
  ['light_off_hour', 0],
  ['power_budget_w', 360],
  ['shade', 0],
  ['tank_capacity_l', 120],
  ['tank_l', 80],
  ['tank_resupply_l_day', 0.6],
];

export const BED_ROWS = 2;
export const BED_COLS = 4;
export const SLOTS_PER_BED = BED_ROWS * BED_COLS;
export const BED_AREA_M2 = 0.72;
export const LED_LEVEL = 0.5;

export function makeDomeBay(rules: FarmRules, seed: number, beds: number): RulesBay {
  const bay = new rules.Bay(seed);
  for (let i = 0; i < beds; i++) bay.addBed(BED_ROWS, BED_COLS, BED_AREA_M2);
  for (const [key, value] of MARS_DOME_SETTINGS) {
    if (!bay.setSetting(key, value)) throw new Error(`the rules do not know the setting ${key}`);
  }
  for (let i = 0; i < beds; i++) bay.setBedLightLevel(i, LED_LEVEL);
  return bay;
}
