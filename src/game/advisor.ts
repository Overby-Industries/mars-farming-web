// "What now?" and what a slot is doing, in words. The order of the hints and their wording follow the desktop game's crew
// (godot/scripts/crew_voice.gd: advice() and describe_slot()). The same file in both farming sims; place.ts holds what differs.
import { Stage } from '../rules/types.ts';
import type { BedInfo, PlantInfo, RulesBay, Species, SpeciesKey, Status } from '../rules/types.ts';
import { cropsHarvested, MISSION } from './mission.ts';
import { PLACE, placeNotes, SLOTS_PER_BED } from './place.ts';
import { NEED, slotState } from './slotState.ts';

export interface Advice {
  key: string;
  text: string;
  slot?: { bed: number; slot: number }; // the slot it is about, if any
}

export interface AdviceInput {
  bay: RulesBay;
  species: Species[];
  crop: SpeciesKey; // what "+" sows
  playing: boolean; // in a mission round
}

export function moistureWord(share: number): string {
  if (share < 0.2) return 'bone dry';
  if (share < NEED) return 'dry';
  if (share < 0.7) return 'damp';
  if (share < 0.9) return 'moist';
  return 'saturated';
}

export function nutrientWord(share: number): string {
  if (share < 0.2) return 'exhausted';
  if (share < NEED) return 'running thin';
  if (share < 0.8) return 'good';
  return 'rich';
}

export function healthWord(health: number): string {
  if (health > 0.85) return 'healthy';
  if (health > 0.6) return 'a little stressed';
  if (health > 0.3) return 'stressed';
  return 'failing';
}

export function stagePhrase(stage: number): string {
  switch (stage) {
    case Stage.Seed: return `a seed in the ${PLACE.medium}, not up yet`;
    case Stage.Sprout: return 'sprouting';
    case Stage.Vegetative: return 'putting on leaves';
    case Stage.Flowering: return 'flowering';
    case Stage.Fruiting: return 'setting fruit';
    case Stage.Ready: return 'ready to harvest';
    case Stage.Overripe: return 'overripe, so harvest it soon';
    default: return 'dead';
  }
}

const percent = (share: number) => Math.round(share * 100);
const plantName = (plant: PlantInfo) => plant.name.toLowerCase();
const waterShare = (bed: BedInfo) => bed.waterL / Math.max(bed.waterCapacityL, 0.001);

function daysText(count: number): string {
  return `${count} ${count === 1 ? PLACE.day : PLACE.days}`;
}

function daysLeft(plant: PlantInfo, species: Species[]): number {
  const full = species.find((s) => s.key === plant.species)?.daysToMature ?? 30;
  return Math.max(1, Math.round((1 - plant.progress) * full));
}

function bedText(bed: BedInfo): string {
  const water = waterShare(bed);
  return `The ${PLACE.medium} is ${moistureWord(water)}, ${percent(water)}% moisture, and the nutrients are ${nutrientWord(bed.nutrient)}.`;
}

// What the player picked, in words.
export function describeSlot({ bay, species, crop }: AdviceInput, bed: number, slot: number): string {
  const plant = bay.plantAt(bed, slot);
  const soil = bedText(bay.bedInfo(bed)!);
  if (!plant) {
    return `Bed ${bed + 1}, slot ${slot + 1} is empty. ${soil} Press + to sow ${crop} here, or sow the whole bed from the slot panel.`;
  }
  let next = `About ${daysText(daysLeft(plant, species))} to go.`;
  const kind = slotState(bay, bed, slot).kind;
  if (kind === 'harvest') next = 'Press Harvest.';
  else if (kind === 'clear') next = 'Press Clear to remove it.';
  else if (kind === 'water') next = 'It needs water: press Water.';
  else if (kind === 'feed') next = 'It needs feeding: press Feed.';
  if (plant.stage === Stage.Dead) return `The ${plantName(plant)} in bed ${bed + 1}, slot ${slot + 1} has died. ${next}`;
  return `${plant.name} in bed ${bed + 1}, slot ${slot + 1}: ${stagePhrase(plant.stage)}, ${percent(plant.progress)}% grown, and ${healthWord(plant.health)}. ${soil} ${next}`;
}

interface Found {
  bed: number;
  slot: number;
  plant: PlantInfo;
}

function listOf(words: string[]): string {
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : (words[0] ?? '');
}

// The most useful thing to do next. Crops to pick go by their plain names, as on the crop buttons; plants by their own names.
export function whatNow({ bay, species, crop, playing }: AdviceInput): Advice {
  const ready: Found[] = [];
  const dead: Found[] = [];
  const growing: Found[] = [];
  const dry: { bed: number; info: BedInfo }[] = [];
  const hungry: { bed: number; info: BedInfo }[] = [];
  const emptyIn: number[] = [];
  const beds: BedInfo[] = [];
  let empty = 0;
  let occupied = 0;
  for (let bed = 0; bed < bay.bedCount(); bed++) {
    const info = bay.bedInfo(bed)!;
    beds.push(info);
    let planted = false;
    emptyIn[bed] = 0;
    for (let slot = 0; slot < SLOTS_PER_BED; slot++) {
      const plant = bay.plantAt(bed, slot);
      if (!plant) {
        empty++;
        emptyIn[bed]++;
        continue;
      }
      planted = true;
      occupied++;
      if (plant.stage === Stage.Dead) dead.push({ bed, slot, plant });
      else if (plant.ready) ready.push({ bed, slot, plant });
      else growing.push({ bed, slot, plant });
    }
    if (planted && waterShare(info) < NEED) dry.push({ bed, info });
    if (planted && info.nutrient < NEED) hungry.push({ bed, info });
  }
  const status: Status = bay.status();
  const notes = placeNotes(status, beds, playing);

  if (ready.length > 0) {
    const first = ready[0];
    const text = ready.length > 1
      ? `${ready.length} plants are ready to harvest, starting with the ${plantName(first.plant)} in bed ${first.bed + 1}. Press Harvest on each.`
      : `The ${plantName(first.plant)} in bed ${first.bed + 1}, slot ${first.slot + 1} is ready. Press its Harvest button.`;
    return { key: 'ready', text, slot: { bed: first.bed, slot: first.slot } };
  }
  if (dead.length > 0) {
    const first = dead[0];
    return {
      key: 'dead',
      text: `The ${plantName(first.plant)} in bed ${first.bed + 1}, slot ${first.slot + 1} has died. Press Clear to take it out.`,
      slot: { bed: first.bed, slot: first.slot },
    };
  }
  if (dry.length > 0) {
    const { bed, info } = dry[0];
    return { key: 'dry', text: `Bed ${bed + 1} is running dry. ${bedText(info)} Press Water on any plant in the bed.` };
  }
  if (hungry.length > 0) {
    const { bed, info } = hungry[0];
    return { key: 'hungry', text: `The nutrients in bed ${bed + 1} are ${nutrientWord(info.nutrient)}, about ${percent(info.nutrient)}%. Press Feed.` };
  }
  const tank = status.tankL / Math.max(status.tankCapacityL, 0.001);
  if (tank < 0.25) return { key: 'tank', text: `The ${PLACE.reservoir} is down to ${percent(tank)}%. Water is the limit now, so go easy on the watering.` };
  if (status.nutrientStock < 4) return { key: 'stock', text: `The nutrient stock is nearly gone: ${status.nutrientStock.toFixed(1)} units left.` };
  if (notes.urgent.length > 0) return notes.urgent[0];

  // the mission: a crop it still needs, and none of it growing
  const missing = playing
    ? MISSION.crops.filter((key) => !(status.harvestedBySpecies[key] > 0) && !growing.some((f) => f.plant.species === key))
    : [];
  if (missing.length > 0) {
    const first = missing[0];
    const how = empty > 0 ? `Pick ${first} under "+ sows", then press + on an empty slot.` : `Sow ${first} as soon as a slot is free.`;
    return { key: 'mission', text: `For the mission you still need ${listOf(missing)}. ${how}` };
  }
  if (empty > 0) {
    if (occupied === 0) {
      return { key: 'sow', text: `All ${empty} slots are empty. Pick a crop (now ${crop}), then press + on a slot, or sow the whole bed from the slot panel.` };
    }
    const bed = emptyIn.findIndex((n) => n > 0);
    const slots = emptyIn[bed] === 1 ? 'an empty slot' : `${emptyIn[bed]} empty slots`;
    return { key: 'sow', text: `Bed ${bed + 1} still has ${slots}. Press + over ${emptyIn[bed] === 1 ? 'it' : 'one'} to sow.` };
  }
  if (playing && cropsHarvested(status.harvestedBySpecies) === MISSION.crops.length && status.harvestedKg < MISSION.foodKg) {
    return { key: 'food', text: `All three mission crops are in. ${(MISSION.foodKg - status.harvestedKg).toFixed(2)} kg more food finishes the mission: harvest what ripens, and keep sowing.` };
  }
  if (notes.tips.length > 0) return notes.tips[0];
  if (growing.length > 0) {
    // the next harvest: the plant furthest along
    const next = growing.reduce((a, b) => (b.plant.progress > a.plant.progress ? b : a));
    return {
      key: 'status',
      text: `All is well. The ${plantName(next.plant)} in bed ${next.bed + 1} is ${stagePhrase(next.plant.stage)}, ${percent(next.plant.progress)}% grown, about ${daysText(daysLeft(next.plant, species))} to harvest. ${bedText(beds[next.bed])}`,
      slot: { bed: next.bed, slot: next.slot },
    };
  }
  return { key: 'nothing', text: 'Nothing is growing yet, and nothing needs you. Pick a crop, then press + on a slot, or sow the whole bed.' };
}
