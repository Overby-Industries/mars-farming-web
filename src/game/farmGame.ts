// The game around the rules: it owns the dome's bay, turns real time into game time, carries out what the player asks, keeps the
// mission (mission.ts), and hands the page a snapshot to draw. No three.js and no React here, so the tests can play it. The actions
// match the desktop game's (mars-farming, godot/scripts/dome.gd).

import { Stage } from '../rules/types.ts';
import type { BedInfo, CropGroup, FarmRules, PlantInfo, RulesBay, Species, SpeciesKey, Status } from '../rules/types.ts';
import { describeSlot, whatNow } from './advisor.ts';
import type { Advice, AdviceInput } from './advisor.ts';
import { makeDomeBay, SLOTS_PER_BED } from './dome.ts';
import { cropsHarvested, MISSION, missionDone, missionStars } from './mission.ts';
import type { MissionResult } from './mission.ts';
import { slotState } from './slotState.ts';
import type { SlotState } from './slotState.ts';

export const SPEEDS = [
  { label: 'Pause', hoursPerSecond: 0 },
  { label: '1x', hoursPerSecond: 1 },
  { label: '4x', hoursPerSecond: 4 },
  { label: '16x', hoursPerSecond: 16 },
  { label: '64x', hoursPerSecond: 64 },
] as const;

export const DEFAULT_SPEED = 4; // game hours per real second
export const MAX_HOURS_PER_TICK = 6; // a stalled or hidden tab comes back to at most this much game time at once
export const SNAPSHOT_SECONDS = 0.25;
export const WATER_STEP_L = 2;
export const FEED_STEP_UNITS = 1;

export interface SlotRef {
  bed: number;
  slot: number;
}

export interface SlotView extends SlotRef {
  state: SlotState;
  plant: PlantInfo | null;
  // changes only when the plant should be drawn again
  visualKey: string;
}

export interface Message {
  id: number;
  text: string;
}

// briefing: the goal is shown and time waits. playing: the round. won: the result is shown and time waits. free: carrying on after it.
// training: the tutorial, on a practice bed of its own (training.ts).
export type MissionPhase = 'briefing' | 'playing' | 'won' | 'free' | 'training';

export interface MissionView {
  phase: MissionPhase;
  cropsDone: number; // of the mission's crops
  foodKg: number;
  plantsLost: number;
  result: MissionResult | null;
  returnsTo: MissionPhase | null; // during the tutorial: where the player goes back to when it ends
}

export interface ShownAdvice extends Advice {
  id: number;
}

// the player's own round, set aside while the tutorial runs
interface Round {
  bay: RulesBay;
  phase: MissionPhase;
  plantsLost: number;
  result: MissionResult | null;
  selected: SlotRef | null;
  crop: SpeciesKey;
  speed: number;
}

export interface Snapshot {
  status: Status;
  beds: BedInfo[];
  slots: SlotView[];
  selected: SlotRef | null;
  crop: SpeciesKey;
  speed: number;
  message: Message | null;
  mission: MissionView;
  advice: ShownAdvice | null; // what "What now?" said last
  asked: number; // how many times it has been pressed
}

export interface GameOptions {
  seed?: number;
  beds?: number;
  // the crop already growing at the start, if any, and the slots of the first bed it is in (the front row: the back row is the
  // player's to sow first)
  startCrop?: SpeciesKey | null;
  startSlots?: readonly number[];
}

const FRONT_ROW = [4, 5, 6, 7];

// changes only when the plant should be drawn again; the seed tells a new plant from the one that stood there before
function visualKey(plant: PlantInfo | null): string {
  if (!plant) return 'empty';
  return `${plant.species}|${plant.visualSeed}|${plant.stage}|${Math.floor(plant.progress * 50)}|${Math.floor(plant.health * 10)}`;
}

export class FarmGame {
  readonly species: Species[];
  readonly groups: CropGroup[]; // how the crop picker sorts the crops, in the order it shows them
  bay: RulesBay; // replaced when a new round starts
  private readonly rules: FarmRules;
  private readonly options: Required<GameOptions>;
  private snapshot: Snapshot;
  private phase: MissionPhase = 'briefing';
  private plantsLost = 0;
  private result: MissionResult | null = null;
  private readonly listeners = new Set<() => void>();
  private selected: SlotRef | null = null;
  private crop: SpeciesKey = 'lettuce';
  private speed: number = DEFAULT_SPEED;
  private message: Message | null = null;
  private sinceSnapshot = 0;
  private advice: ShownAdvice | null = null;
  private adviceId = 0;
  private asked = 0;
  private aside: Round | null = null;
  private lastHour = 6; // the rules start a bay at 06:00
  private held = false; // a portal (GamePix) has paused the game; the player's speed is kept
  private disposed = false;

  constructor(rules: FarmRules, options: GameOptions = {}) {
    const { seed = 1, beds = 1, startCrop = 'lettuce', startSlots = FRONT_ROW } = options;
    this.rules = rules;
    this.options = { seed, beds, startCrop, startSlots };
    this.species = rules.speciesList();
    this.groups = rules.groupList();
    this.bay = this.newBay(seed);
    this.snapshot = this.takeSnapshot();
  }

  private newBay(seed: number, startCrop = this.options.startCrop): RulesBay {
    const { beds, startSlots } = this.options;
    const bay = makeDomeBay(this.rules, seed, beds);
    if (startCrop) {
      for (const slot of startSlots) bay.plant(0, slot, startCrop);
    }
    return bay;
  }

  speciesOf(key: SpeciesKey): Species {
    return this.species.find((s) => s.key === key)!;
  }

  // the bay's hour right now (the scene follows it every frame, so the sun moves smoothly)
  clockHour(): number {
    if (!this.disposed) this.lastHour = this.bay.status().clockH;
    return this.lastHour;
  }

  lightsOn(): boolean {
    return !this.disposed && this.bay.status().lightsOn;
  }

  // ---- the page's side --------------------------------------------------------------------------

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  private takeSnapshot(): Snapshot {
    const beds: BedInfo[] = [];
    const slots: SlotView[] = [];
    for (let bed = 0; bed < this.bay.bedCount(); bed++) {
      beds.push(this.bay.bedInfo(bed)!);
      for (let slot = 0; slot < SLOTS_PER_BED; slot++) {
        const plant = this.bay.plantAt(bed, slot);
        slots.push({ bed, slot, state: slotState(this.bay, bed, slot), plant, visualKey: visualKey(plant) });
      }
    }
    const status = this.bay.status();
    return {
      status,
      beds,
      slots,
      selected: this.selected,
      crop: this.crop,
      speed: this.speed,
      message: this.message,
      mission: {
        phase: this.phase,
        cropsDone: cropsHarvested(status.harvestedBySpecies),
        foodKg: status.harvestedKg,
        plantsLost: this.plantsLost,
        result: this.result,
        returnsTo: this.aside?.phase ?? null,
      },
      advice: this.advice,
      asked: this.asked,
    };
  }

  publish(): void {
    if (this.disposed) return;
    this.sinceSnapshot = 0;
    this.snapshot = this.takeSnapshot();
    for (const listener of this.listeners) listener();
  }

  private say(text: string): void {
    this.message = { id: (this.message?.id ?? 0) + 1, text };
  }

  // ---- the mission ------------------------------------------------------------------------------

  start(): void {
    if (this.phase !== 'briefing') return;
    this.phase = 'playing';
    this.publish();
  }

  // after winning: close the result and carry on with the same dome
  keepGrowing(): void {
    if (this.phase !== 'won') return;
    this.phase = 'free';
    this.publish();
  }

  // a fresh dome and a new round, straight into play
  restart(seed = this.options.seed + 1): void {
    if (this.disposed) return;
    this.options.seed = seed;
    this.bay.delete();
    this.bay = this.newBay(seed);
    this.phase = 'playing';
    this.plantsLost = 0;
    this.result = null;
    this.selected = null;
    this.crop = 'lettuce';
    this.speed = DEFAULT_SPEED;
    this.message = null;
    this.advice = null;
    this.lastHour = 6;
    this.publish();
  }

  private checkMission(): void {
    if (this.phase !== 'playing') return;
    const status = this.bay.status();
    if (!missionDone(status.harvestedBySpecies, status.harvestedKg)) return;
    this.phase = 'won';
    this.result = {
      sols: status.day,
      foodKg: status.harvestedKg,
      plantsLost: this.plantsLost,
      stars: missionStars(status.day, this.plantsLost),
    };
  }

  // ---- the tutorial -----------------------------------------------------------------------------

  // The tutorial (training.ts) plays on a practice bed of its own; the player's round waits and comes back when it ends.
  startTraining(seed = this.options.seed + 1): void {
    if (this.disposed || this.phase === 'training') return;
    const { bay, phase, plantsLost, result, selected, crop, speed } = this;
    this.aside = { bay, phase, plantsLost, result, selected, crop, speed };
    this.bay = this.newBay(seed, null);
    this.phase = 'training';
    this.plantsLost = 0;
    this.result = null;
    this.selected = null;
    this.crop = this.species.reduce((a, b) => (b.daysToMature < a.daysToMature ? b : a)).key; // the quickest keeps the lessons short
    this.speed = 0; // time waits until a lesson starts it
    this.message = null;
    this.advice = null;
    this.publish();
  }

  endTraining(): void {
    if (this.disposed || this.phase !== 'training' || !this.aside) return;
    const round = this.aside;
    this.aside = null;
    this.bay.delete();
    this.bay = round.bay;
    this.phase = round.phase;
    this.plantsLost = round.plantsLost;
    this.result = round.result;
    this.selected = round.selected;
    this.crop = round.crop;
    this.speed = round.speed;
    this.message = null;
    this.advice = null;
    this.publish();
  }

  // ---- hints ------------------------------------------------------------------------------------

  private adviceInput(): AdviceInput {
    return { bay: this.bay, species: this.species, crop: this.crop, playing: this.phase === 'playing' };
  }

  // The "What now?" button: the most useful thing to do right now (advisor.ts).
  askWhatNow(): ShownAdvice {
    this.advice = { ...whatNow(this.adviceInput()), id: ++this.adviceId };
    this.asked++;
    this.publish();
    return this.advice;
  }

  dismissAdvice(): void {
    if (!this.advice) return;
    this.advice = null;
    this.publish();
  }

  // a slot in words, as the tutorial's coach describes it
  describe(ref: SlotRef): string {
    return describeSlot(this.adviceInput(), ref.bed, ref.slot);
  }

  // ---- time -------------------------------------------------------------------------------------

  // Called once per drawn frame with the real time since the last one.
  tick(realSeconds: number): void {
    if (this.disposed || this.held || this.phase === 'briefing' || this.phase === 'won') return;
    if (this.speed <= 0 || realSeconds <= 0) return;
    this.bay.advance(Math.min(realSeconds * this.speed, MAX_HOURS_PER_TICK));
    const news = this.readEvents();
    this.sinceSnapshot += realSeconds;
    if (news || this.sinceSnapshot >= SNAPSHOT_SECONDS) this.publish();
  }

  // a jump ahead of the clock (the tutorial skips its waits)
  skip(hours: number): void {
    if (this.disposed) return;
    this.bay.advance(hours);
    this.readEvents();
    this.publish();
  }

  // what happened while time passed: a ripe crop or a lost plant is worth a line
  private readEvents(): boolean {
    let news = false;
    for (const event of this.bay.takeEvents()) {
      if (event.type === 'stageChanged' && event.value === Stage.Ready) {
        const plant = this.bay.plantAt(event.bed, event.slot);
        if (plant) {
          this.say(`${plant.name} in bed ${event.bed + 1} is ready`);
          news = true;
        }
      } else if (event.type === 'plantDied') {
        if (this.phase === 'playing') this.plantsLost++;
        this.say(`A plant in bed ${event.bed + 1} died`);
        news = true;
      }
    }
    return news;
  }

  setHeld(held: boolean): void {
    this.held = held;
  }

  setSpeed(hoursPerSecond: number): void {
    this.speed = Math.max(0, hoursPerSecond);
    this.publish();
  }

  // ---- what the player does ---------------------------------------------------------------------

  select(ref: SlotRef | null): void {
    this.selected = ref ? { bed: ref.bed, slot: ref.slot } : null;
    this.publish();
  }

  setCrop(crop: SpeciesKey): void {
    this.crop = crop;
    this.publish();
  }

  setAutoIrrigate(on: boolean): void {
    this.bay.setSetting('auto_irrigate', on ? 1 : 0);
    this.publish();
  }

  // What the button over a slot does: select the slot and do what the button says.
  press(ref: SlotRef): void {
    this.selected = { bed: ref.bed, slot: ref.slot };
    switch (slotState(this.bay, ref.bed, ref.slot).kind) {
      case 'sow': this.sow(); break;
      case 'harvest': this.harvest(); break;
      case 'clear': this.clear(); break;
      case 'water': this.water(); break;
      case 'feed': this.feed(); break;
      case 'growing': this.publish(); break;
    }
  }

  sow(): boolean {
    if (!this.selected) return false;
    const ok = this.bay.plant(this.selected.bed, this.selected.slot, this.crop);
    this.publish();
    return ok;
  }

  sowBed(): number {
    if (!this.selected) return 0;
    let sown = 0;
    for (let slot = 0; slot < SLOTS_PER_BED; slot++) {
      if (this.bay.plant(this.selected.bed, slot, this.crop)) sown++;
    }
    this.publish();
    return sown;
  }

  water(): number {
    if (!this.selected) return 0;
    const moved = this.bay.irrigate(this.selected.bed, WATER_STEP_L);
    if (moved <= 0) this.say('Nothing to add: the bed is full or the tank is empty');
    this.publish();
    return moved;
  }

  feed(): number {
    if (!this.selected) return 0;
    const used = this.bay.feed(this.selected.bed, FEED_STEP_UNITS);
    if (used <= 0) this.say('Nothing to add: the bed is full or the stock is out');
    this.publish();
    return used;
  }

  harvest(): number {
    if (!this.selected) return 0;
    const before = this.bay.status().harvestedBySpecies;
    const taken = this.bay.harvest(this.selected.bed, this.selected.slot);
    if (taken) {
      const text = `Harvested ${taken.kg.toFixed(2)} kg of ${taken.species.replace('_', ' ')}`;
      const firstForMission = this.phase === 'playing' && MISSION.crops.includes(taken.species) && before[taken.species] === 0;
      const done = cropsHarvested(this.bay.status().harvestedBySpecies);
      this.say(firstForMission ? `${text}: ${done} of ${MISSION.crops.length} mission crops` : text);
      this.checkMission();
    }
    this.publish();
    return taken?.kg ?? 0;
  }

  clear(): boolean {
    if (!this.selected) return false;
    const ok = this.bay.remove(this.selected.bed, this.selected.slot);
    this.publish();
    return ok;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.listeners.clear();
    this.bay.delete();
    this.aside?.bay.delete();
    this.aside = null;
  }
}
