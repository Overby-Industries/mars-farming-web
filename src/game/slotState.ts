import { Stage } from '../rules/types.ts';
import type { RulesBay } from '../rules/types.ts';

// What the button over a slot says, and does: the same rules as the desktop game's (godot/scripts/slot_buttons.gd, state_of).
export const NEED = 0.45; // a bed below this share of water or nutrients asks for it

export type SlotKind = 'sow' | 'clear' | 'harvest' | 'water' | 'feed' | 'growing';

export interface SlotState {
  kind: SlotKind;
  text: string;
  tip: string;
}

export function slotState(bay: RulesBay, bed: number, slot: number): SlotState {
  const plant = bay.plantAt(bed, slot);
  if (!plant) return { kind: 'sow', text: '+', tip: 'Sow this slot' };
  const info = bay.bedInfo(bed)!;
  const water = info.waterL / Math.max(info.waterCapacityL, 0.001);
  const name = plant.name.toLowerCase();
  if (plant.stage === Stage.Dead) return { kind: 'clear', text: 'Clear', tip: `The ${name} has died: clear the slot` };
  if (plant.ready) return { kind: 'harvest', text: 'Harvest', tip: `Harvest the ${name}` };
  if (water < NEED) return { kind: 'water', text: 'Water', tip: `Bed ${bed + 1} is running dry (${Math.floor(water * 100)}%): water it` };
  if (info.nutrient < NEED) {
    return { kind: 'feed', text: 'Feed', tip: `Bed ${bed + 1} is short of nutrients (${Math.floor(info.nutrient * 100)}%): feed it` };
  }
  const grown = Math.floor(plant.progress * 100);
  return { kind: 'growing', text: `${grown}%`, tip: `${plant.name}: ${plant.stageName.toLowerCase()}, ${grown}% grown` };
}
