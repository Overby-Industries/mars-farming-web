// What the WebAssembly rules give back. The rules are farming-shared-rules-library (C++); its browser binding is
// bindings/web/farm_bindings.cpp there, and these types describe it. Keep the two together.

export type SpeciesKey = 'lettuce' | 'radish' | 'tomato' | 'potato';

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
  kind: 'leafy' | 'root' | 'tuber' | 'fruiting';
  daysToMature: number;
  ppfdOpt: number;
  ppfdMax: number;
  yieldKg: number;
  flowerStart: number;
  fruitStart: number;
  kcalPerKg: number;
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
  difficultyRules(difficulty: number): DifficultyRules;
  expansionRules(): Record<string, number>;
  stageName(stage: number): string;
}
