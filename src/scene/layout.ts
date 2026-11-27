// Where things stand in the dome, in metres, +y up: the desktop game's numbers (mars-farming, godot/scripts/dome.gd and the
// planter in src/farm_shape_builder.cpp), so the two look alike.

import type { Vec3 } from './plants/meshBuilder.ts';

export const DOME_R = 7;
export const LIGHT_HEIGHT = 1.55; // the LED bar above its bed
export const ROOM_TOP = 3.8; // the hanger wires end here

// the desktop game's four beds, front to back
export const BED_CENTERS: readonly Vec3[] = [
  [-0.78, 0.8, -0.95],
  [0.78, 0.8, -0.95],
  [-0.78, 0.8, 0.65],
  [0.78, 0.8, 0.65],
];

// With one bed (this edition) it stands in the middle of the front bench.
export function bedPosition(bed: number, beds: number): Vec3 {
  return beds === 1 ? [0, 0.8, 0.65] : BED_CENTERS[bed];
}

const SOIL_Y = 0.17;
const COLS = [-0.4275, -0.1425, 0.1425, 0.4275];
const ROWS = [-0.135, 0.135];

// Where each of a bed's eight slots is, from the bed's position: row by row, as the rules number them (slot = row * 4 + col).
export const SLOT_OFFSETS: readonly Vec3[] = ROWS.flatMap((z) => COLS.map((x): Vec3 => [x, SOIL_Y, z]));

export function slotPosition(bed: Vec3, slot: number): Vec3 {
  const o = SLOT_OFFSETS[slot];
  return [bed[0] + o[0], bed[1] + o[1], bed[2] + o[2]];
}
