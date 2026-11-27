// The game around the rules: it owns the dome's bay, turns real time into game time, carries out what the player asks, and hands the
// page a snapshot to draw. No three.js and no React here, so the tests can play it. The actions match the desktop game's
// (mars-farming, godot/scripts/dome.gd).

import { Stage } from '../rules/types.ts';
import type { BedInfo, FarmRules, PlantInfo, RulesBay, Species, SpeciesKey, Status } from '../rules/types.ts';
import { makeDomeBay, SLOTS_PER_BED } from './dome.ts';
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

export interface Snapshot {
  status: Status;
  beds: BedInfo[];
  slots: SlotView[];
  selected: SlotRef | null;
  crop: SpeciesKey;
  speed: number;
  message: Message | null;
}

export interface GameOptions {
  seed?: number;
  beds?: number;
  // crop sown in every slot of the first bed at the start, if any
  startCrop?: SpeciesKey | null;
}

function visualKey(plant: PlantInfo | null): string {
  return plant ? `${plant.species}|${plant.stage}|${Math.floor(plant.progress * 50)}|${Math.floor(plant.health * 10)}` : 'empty';
}

export class FarmGame {
  readonly species: Species[];
  readonly bay: RulesBay;
  private snapshot: Snapshot;
  private readonly listeners = new Set<() => void>();
  private selected: SlotRef | null = null;
  private crop: SpeciesKey = 'lettuce';
  private speed: number = DEFAULT_SPEED;
  private message: Message | null = null;
  private sinceSnapshot = 0;
  private lastHour = 6; // the rules start a bay at 06:00
  private disposed = false;

  constructor(rules: FarmRules, options: GameOptions = {}) {
    const { seed = 1, beds = 1, startCrop = 'lettuce' } = options;
    this.species = rules.speciesList();
    this.bay = makeDomeBay(rules, seed, beds);
    if (startCrop) {
      for (let slot = 0; slot < SLOTS_PER_BED; slot++) this.bay.plant(0, slot, startCrop);
    }
    this.snapshot = this.takeSnapshot();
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
    return {
      status: this.bay.status(),
      beds,
      slots,
      selected: this.selected,
      crop: this.crop,
      speed: this.speed,
      message: this.message,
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

  // ---- time -------------------------------------------------------------------------------------

  // Called once per drawn frame with the real time since the last one.
  tick(realSeconds: number): void {
    if (this.disposed || this.speed <= 0 || realSeconds <= 0) return;
    this.bay.advance(Math.min(realSeconds * this.speed, MAX_HOURS_PER_TICK));
    let news = false;
    for (const event of this.bay.takeEvents()) {
      if (event.type === 'stageChanged' && event.value === Stage.Ready) {
        const plant = this.bay.plantAt(event.bed, event.slot);
        if (plant) {
          this.say(`${plant.name} in bed ${event.bed + 1} is ready`);
          news = true;
        }
      } else if (event.type === 'plantDied') {
        this.say(`A plant in bed ${event.bed + 1} died`);
        news = true;
      }
    }
    this.sinceSnapshot += realSeconds;
    if (news || this.sinceSnapshot >= SNAPSHOT_SECONDS) this.publish();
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
    const taken = this.bay.harvest(this.selected.bed, this.selected.slot);
    if (taken) this.say(`Harvested ${taken.kg.toFixed(2)} kg of ${taken.species}`);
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
  }
}
