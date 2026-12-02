// What the WebAssembly rules give back. The rules are farming-shared-rules-library (C++); its browser binding is
// bindings/web/farm_bindings.cpp there, and these types describe it. Keep the two together.

// The crops, in the order of the rules' table (core/species.hpp). The first four are the original crops; the rest were added after.
export const SPECIES_KEYS = [
  'lettuce', 'radish', 'tomato', 'potato',
  'lentil', 'quinoa', 'chickpea', 'soybean',
  'wheat', 'rice', 'maize', 'barley', 'oats',
  'bean', 'pea', 'peanut', 'sweet_potato', 'sunflower',
  'carrot', 'beet', 'onion', 'cabbage', 'broccoli', 'pepper', 'cucumber', 'zucchini', 'spinach', 'kale', 'strawberry',
] as const;

export type SpeciesKey = (typeof SPECIES_KEYS)[number];

// How the pickers sort the crops (the food groups of a colony's diet), in the order they are shown.
export type GroupKey = 'greens' | 'roots' | 'fruit' | 'grains' | 'legumes';

export interface CropGroup {
  key: GroupKey;
  name: string; // what the player sees: "Leafy greens"
  label: string; // the same, short enough for a tab on a phone: "Greens"
}

export const Stage = {
  Empty: 0,
  Seed: 1,
  Sprout: 2,
  Vegetative: 3,
  Flowering: 4,
  Fruiting: 5,
  Ready: 6,
  Overripe: 7,
  Dead: 8,
} as const;

export interface Species {
  id: number;
  key: SpeciesKey;
  name: string;
  kind: 'leafy' | 'root' | 'tuber' | 'fruiting' | 'stalk' | 'legume';
  group: GroupKey;
  daysToMature: number;
  ppfdOpt: number;
  ppfdMax: number;
  yieldKg: number;
  flowerStart: number;
  fruitStart: number;
  kcalPerKg: number;
  /** Grams of protein in a kilo of the produce (the same USDA food entry as kcalPerKg). */
  proteinPerKg: number;
}

export interface BedInfo {
  rows: number;
  cols: number;
  slots: number;
  areaM2: number;
  waterL: number;
  waterCapacityL: number;
  moisture: number;
  nutrient: number;
  lightLevel: number;
  ppfd: number;
}

export interface PlantInfo {
  species: SpeciesKey;
  name: string;
  stage: number;
  stageName: string;
  progress: number;
  health: number;
  quality: number;
  ageDays: number;
  ready: boolean;
  visualSeed: number;
}

export interface Status {
  day: number;
  clockH: number;
  lightsOn: boolean;
  sunPpfd: number;
  tempC: number;
  tankL: number;
  tankCapacityL: number;
  nutrientStock: number;
  energyKwh: number;
  waterLostL: number;
  harvestedKg: number;
  harvestedBySpecies: Record<SpeciesKey, number>;
  powerDemandW: number;
  powerBudgetW: number;
  powerScale: number;
  autoIrrigate: boolean;
  shade: number;
  dustTau: number;
  sunPeakPpfd: number;
}

export interface Harvest {
  species: SpeciesKey;
  kg: number;
  quality: number;
  stage: number;
}

export interface FarmEvent {
  type: 'stageChanged' | 'plantDied' | 'dayChanged' | 'colonyOutcome' | 'colonyArrival' | 'colonyEstablished' | 'terraformStage';
  bed: number;
  slot: number;
  value: number;
}

export type SettingKey =
  | 'temp_c' | 'temp_swing_c' | 'light_on_hour' | 'light_off_hour' | 'led_w_per_bed' | 'led_umol_per_joule'
  | 'led_optical_efficiency' | 'power_budget_w' | 'sun_peak_ppfd' | 'dust_tau' | 'shade' | 'reclaim_fraction'
  | 'tank_resupply_l_day' | 'auto_irrigate' | 'tank_l' | 'tank_capacity_l' | 'nutrient_stock';

export interface ColonyInfo {
  started: boolean;
  running: boolean;
  outcome: number;
  outcomeName: string;
  // present once started
  difficulty?: number;
  difficultyName?: string;
  crew?: number;
  population?: number;
  housing?: number;
  units?: number;
  maxUnits?: number;
  plenty?: boolean;
  surplusRatio?: number;
  crowded?: boolean;
  expansionReady?: boolean;
  growthProgress?: number;
  growthEnabled?: boolean;
  arrivalsTotal?: number;
  established?: boolean;
  survivors?: number;
  day?: number;
  goalDays?: number;
  graceDays?: number;
  needKcalDay?: number;
  stockKcal?: number;
  reserveDays?: number;
  starving?: boolean;
  hungerDays?: number;
  hungryDaysTotal?: number;
  harvestedKcal?: number;
  eatenKcal?: number;
  cropsGrown?: number;
  plantsLost?: number;
  // the diet: what the farm has grown, as a menu (what the score asks of it is in dietRules())
  dietShares?: Record<GroupKey, number>; // each food group's share of the energy grown (0 to 1)
  dietCredits?: Record<GroupKey, number>; // how much of the share asked for it each group makes (0 to 1)
  groupsMet?: number; // the groups that make all of it
  plateCredit?: number; // the average of dietCredits: what the balance bonus is scaled by
  proteinPer1000Kcal?: number; // grams of protein, from the crops that count, per 1,000 kcal of everything grown
  proteinCredit?: number; // 0 at the floor and 1 at the target (dietRules()): what the protein bonus is scaled by
  score?: number;
  scoreParts?: Record<string, number>;
}

export interface TerraformInfo {
  enabled: boolean;
  progress: number;
  stage: number;
  bestStage: number;
  complete: boolean;
  leafArea: number;
  equilibrium: number;
  stages: number[];
}

export interface DifficultyRules {
  difficulty: number;
  name: string;
  crew: number;
  needKcalDay: number;
  startReserveDays: number;
  graceDays: number;
  goalDays: number;
  evacuationShare: number;
  scoreMultiplier: number;
}

// What the colony's score asks of the menu (core/colony.hpp): the bonuses are shares of the food points.
export interface DietRules {
  balanceBonus: number; // the share of the food points that a menu with every food group in proportion adds
  proteinBonus: number; // ... and that enough protein adds
  proteinFloor: number; // grams of protein per 1,000 kcal grown: below this the protein earns nothing ...
  proteinTarget: number; // ... and at this it earns in full
  proteinMinKcalPerKg: number; // only crops at least this rich in energy count towards the protein (not the watery ones)
  varietyMaxCrops: number; // how many different crops earn the variety points
  pointsPerCrop: number;
  groupShare: Record<GroupKey, number>; // the share of the energy grown that each food group is asked for
}

// One greenhouse or dome. It lives in WebAssembly memory: call delete() when done with it.
export interface RulesBay {
  addBed(rows: number, cols: number, areaM2: number): number;
  bedCount(): number;
  bedInfo(bed: number): BedInfo | null;
  setBedLightLevel(bed: number, level: number): void;
  plant(bed: number, slot: number, species: SpeciesKey): boolean;
  harvest(bed: number, slot: number): Harvest | null;
  remove(bed: number, slot: number): boolean;
  irrigate(bed: number, liters: number): number;
  feed(bed: number, units: number): number;
  plantAt(bed: number, slot: number): PlantInfo | null;
  status(): Status;
  setSetting(key: SettingKey, value: number): boolean;
  startColony(difficulty: number, demandScale: number, reserveScale: number): void;
  stopColony(): void;
  setupSettlement(maxUnits: number, terraforming: boolean, openAirBonus: number): void;
  linkColony(primary: RulesBay): void;
  unlinkColony(): void;
  colonyAddUnit(): boolean;
  setColonyGrowth(on: boolean): void;
  colonyFinishEstablished(): number;
  colony(): ColonyInfo;
  terraform(): TerraformInfo;
  advance(hours: number): void;
  takeEvents(): FarmEvent[];
  delete(): void;
}

export interface FarmRules {
  Bay: new (seed: number) => RulesBay;
  speciesList(): Species[];
  groupList(): CropGroup[];
  difficultyRules(difficulty: number): DifficultyRules;
  expansionRules(): Record<string, number>;
  dietRules(): DietRules;
  stageName(stage: number): string;
}
