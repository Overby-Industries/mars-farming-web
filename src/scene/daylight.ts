// How the light follows the hour of the day in the dome: the desktop game's formulas (godot/scripts/dome.gd, _update_sky), for a
// clear sky. The energies are Godot's; the scene scales them to three.js light units.

import { lerp } from './plants/meshBuilder.ts';
import type { Vec3 } from './plants/meshBuilder.ts';

export interface Daylight {
  elevation: number; // 0 below the horizon .. 1 at noon
  day: number; // 0 night .. 1 full day
  skyEnergy: number;
  ambientEnergy: number;
  sunEnergy: number;
  sunDirection: Vec3; // from the scene toward the sun
  lampEnergy: number; // the soft lamp inside the dome
}

const DEG = Math.PI / 180;

export function daylight(clockHour: number): Daylight {
  const elevation = clockHour > 6 && clockHour < 18 ? Math.sin((Math.PI * (clockHour - 6)) / 12) : 0;
  const day = Math.min(1, Math.max(0, elevation * 3));
  // Godot: sun.rotation_degrees = (-(6 + 70 e), lerp(100, -100, t), 0); its light travels along -z, so the sun is the other way
  const pitch = -(6 + 70 * elevation) * DEG;
  const yaw = lerp(100, -100, Math.min(1, Math.max(0, (clockHour - 6) / 12))) * DEG;
  return {
    elevation,
    day,
    skyEnergy: 0.06 + 0.94 * day,
    ambientEnergy: 0.18 + 0.55 * day,
    sunEnergy: 1.5 * elevation,
    sunDirection: [Math.cos(pitch) * Math.sin(yaw), -Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)],
    lampEnergy: 0.25 + 0.35 * (1 - day),
  };
}
