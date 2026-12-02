// What the drawings of every crop share: the random numbers, the colours, how sick or dead a plant looks, and the small parts (a compound
// leaf, a flower, a seedling) the crops are put together from. A port of the first half of the desktop game's src/plant_meshes.cpp
// (aevoria-space-station-farming and mars-farming share it); plantMesh.ts draws the first four crops and chooses the drawing, cropRecipes.ts
// draws the others.

import { Stage } from '../../rules/types.ts';
import type { Species, SpeciesKey } from '../../rules/types.ts';
import { add, MeshBuilder, mix, scale, smooth, sub, v3 } from './meshBuilder.ts';
import type { Rgb, Vec3 } from './meshBuilder.ts';

export const SEED_END = 0.06; // progress where Seed becomes Sprout (core/plant.hpp, kSeedEnd)
export const SPROUT_END = 0.25; // progress where Sprout becomes Vegetative (core/plant.hpp, kSproutEnd)
export const GOLDEN = 2.39996323; // the golden angle in radians: how leaves spiral around a stem

export interface PlantLook {
  species: SpeciesKey;
  progress: number; // 0 (seed) .. 1 (ready)
  stage: number; // Stage
  health: number; // 0 (dead) .. 1
  seed: number;
  scale?: number;
}

// What the shapes need to know about a species, from the rules' species list.
export type SpeciesTraits = Pick<Species, 'kind' | 'flowerStart' | 'fruitStart'>;

// A small deterministic generator (xorshift32) so one seed always draws the same plant.
export class Rng {
  private s: number;

  constructor(seed: number) {
    this.s = (Math.imul(seed >>> 0, 2654435761) + 0x9e3779b9) >>> 0;
    if (this.s === 0) this.s = 1;
    this.next();
    this.next();
  }

  next(): number {
    let s = this.s;
    s = (s ^ (s << 13)) >>> 0;
    s = (s ^ (s >>> 17)) >>> 0;
    s = (s ^ (s << 5)) >>> 0;
    this.s = s;
    return s;
  }

  f(): number {
    return (this.next() >>> 8) / 16777216;
  }

  range(a: number, b: number): number {
    return a + (b - a) * this.f();
  }
}

export interface Palette {
  leafBase: Rgb;
  leafTip: Rgb;
  stem: Rgb;
}

export interface Mood {
  sick: number; // 0 healthy .. 1 failing
  senescence: number; // 0 .. 1, foliage yellowing with age
  dead: boolean;
  droop: number; // extra droop added to every leaf
  size: number; // overall size multiplier (a dead plant has collapsed)
}

export function tint(c: Rgb, m: Mood): Rgb {
  if (m.dead) return mix(c, [0.3, 0.22, 0.12], 0.92);
  const sickly = mix(c, [0.66, 0.6, 0.18], m.sick * 0.85);
  return mix(sickly, [0.74, 0.64, 0.22], m.senescence);
}

export interface Ctx {
  mb: MeshBuilder;
  look: Required<PlantLook>;
  pal: Palette;
  m: Mood;
  rng: Rng;
}

// ---- parts -----------------------------------------------------------------------------------

export function compoundLeaf(ctx: Ctx, node: Vec3, yaw: number, petiole: number, leaflet: number, m: Mood, shade: number): void {
  const { mb, pal } = ctx;
  const dir = v3(Math.cos(yaw), 0, Math.sin(yaw));
  const droop = 0.5 + m.droop;
  const tip = add(add(node, scale(dir, petiole)), v3(0, petiole * (0.28 - droop * 0.22), 0));
  const stem = tint(pal.stem, m);
  const c0 = tint(mix(pal.leafBase, pal.leafTip, shade * 0.4), m);
  const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.45 + shade * 0.45), m);
  mb.rod(node, tip, 0.0015, 0.0009, 5, stem, stem);
  mb.leaf(tip, yaw, 0.3 - droop * 0.35, leaflet, leaflet * 0.55, droop * 0.8, 0.3, c0, c1, 4);
  for (let k = 0; k < 2; k++) {
    const along = 0.42 + 0.34 * k;
    const at = add(node, scale(sub(tip, node), along));
    const len = leaflet * (0.88 - 0.28 * k);
    for (let side = -1; side <= 1; side += 2) {
      mb.leaf(at, yaw + side * 1.15, 0.28 - droop * 0.35, len, len * 0.52, droop * 0.8, 0.3, c0, c1, 4);
    }
  }
}

export function flower(ctx: Ctx, at: Vec3, radius: number, petal: Rgb, heart: Rgb): void {
  const { mb, rng } = ctx;
  const tilt = rng.range(0.1, 0.5);
  const spin = rng.range(0, 6.28);
  for (let i = 0; i < 5; i++) {
    const a = spin + (6.28318 * i) / 5;
    mb.leaf(at, a, tilt, radius, radius * 0.75, 0.2, 0, petal, mix(petal, [1, 1, 1], 0.3), 2);
  }
  mb.ellipsoid(add(at, v3(0, 0.001, 0)), v3(radius * 0.22, radius * 0.2, radius * 0.22), 6, 4, heart, heart);
}

// Two seed leaves on a short stem: every crop starts like this.
export function sprout(ctx: Ctx): void {
  const { mb, look, pal, m, rng } = ctx;
  const k = smooth(SEED_END, SPROUT_END, look.progress);
  const h = (0.008 + 0.028 * k) * look.scale * m.size;
  const stem = tint([0.62, 0.78, 0.45], m);
  mb.rod(v3(0, -0.002, 0), v3(0, h, 0), 0.0012, 0.0008, 5, stem, stem);
  const len = (0.012 + 0.012 * k) * look.scale * m.size;
  const yaw = rng.range(0, 6.28);
  for (let i = 0; i < 2; i++) {
    mb.leaf(v3(0, h, 0), yaw + 3.14159 * i, 0.35 - m.droop * 0.3, len, len * 0.62, 0.4 + m.droop, 0.2,
      tint(pal.leafBase, m), tint(mix(pal.leafBase, pal.leafTip, 0.6), m), 3);
  }
}

export function seedMound(ctx: Ctx): void {
  const { mb, look, m } = ctx;
  const top = tint([0.43, 0.33, 0.2], m);
  const bottom = tint([0.3, 0.22, 0.13], m);
  mb.ellipsoid(v3(0, 0.0012, 0), v3(0.007 * look.scale, 0.0045 * look.scale, 0.007 * look.scale), 8, 4, top, bottom);
  if (look.progress > 0.03 && !m.dead) {
    const pale: Rgb = [0.75, 0.86, 0.55];
    mb.rod(v3(0, 0, 0), v3(0, 0.006, 0), 0.0008, 0.0005, 4, pale, pale); // a first shoot
  }
}

// ---- parts of the crops added after the first four ------------------------------------------------------------------

// What the drawings need to know about where the plant is in its life.
export interface Grow {
  t: number; // growth since the seedling, 0 to 1
  size: number; // the plant's scale (a dead plant has collapsed)
  stage: number;
  ripe: number; // 0 until fruit, pods or grain begin, 1 when it is ready
  flowering: boolean;
  fruiting: boolean; // fruit, pods or grain are on the plant
}

export function growOf(ctx: Ctx, traits: SpeciesTraits): Grow {
  const { look, m } = ctx;
  const stage = look.stage;
  return {
    t: smooth(SPROUT_END, 1, look.progress),
    size: look.scale * m.size,
    stage,
    ripe: smooth(traits.fruitStart, 1, look.progress),
    flowering: stage === Stage.Flowering && !m.dead,
    fruiting: stage === Stage.Fruiting || stage === Stage.Ready || stage === Stage.Overripe || (m.dead && look.progress > traits.fruitStart),
  };
}

// The same mood with the foliage yellowing from `from` (progress) on, up to `amount`: crops that dry down as they ripen.
export function aged(m: Mood, look: Required<PlantLook>, from: number, amount: number): Mood {
  return { ...m, senescence: Math.max(m.senescence, smooth(from, 1, look.progress) * amount) };
}

// A stem that bows: `a` to `b` through a midpoint pushed aside by `bow`.
export function bentRod(mb: MeshBuilder, a: Vec3, b: Vec3, bow: Vec3, ra: number, rb: number, segs: number, c: Rgb): void {
  const mid = add(scale(add(a, b), 0.5), bow);
  const rm = (ra + rb) * 0.5;
  mb.rod(a, mid, ra, rm, segs, c, c);
  mb.rod(mid, b, rm, rb, segs, c, c);
}

// A pinnate leaf: a thin rachis from the node, `pairs` pairs of small leaflets along it and one at the tip.
export function pinnateLeaf(ctx: Ctx, node: Vec3, yaw: number, length: number, pairs: number, leaflet: number, ratio: number, m: Mood,
  shade: number, segs: number): void {
  const { mb, pal } = ctx;
  const dir = v3(Math.cos(yaw), 0, Math.sin(yaw));
  const droop = 0.5 + m.droop;
  const tip = add(add(node, scale(dir, length)), v3(0, length * (0.3 - droop * 0.24), 0));
  const stem = tint(pal.stem, m);
  const c0 = tint(mix(pal.leafBase, pal.leafTip, shade * 0.4), m);
  const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.45 + shade * 0.45), m);
  mb.rod(node, tip, 0.001, 0.0006, 4, stem, stem);
  mb.leaf(tip, yaw, 0.35 - droop * 0.3, leaflet, leaflet * ratio, droop * 0.7, 0.3, c0, c1, segs);
  for (let k = 0; k < pairs; k++) {
    const along = 0.28 + (0.62 * (k + 0.5)) / pairs;
    const at = add(node, scale(sub(tip, node), along));
    const len = leaflet * (1 - 0.25 * along);
    for (let side = -1; side <= 1; side += 2) {
      mb.leaf(at, yaw + side * 1.2, 0.3 - droop * 0.3, len, len * ratio, droop * 0.7, 0.3, c0, c1, segs);
    }
  }
}

// A leaf of three leaflets on a petiole: one at the tip, one each side just behind it.
export function trifoliate(ctx: Ctx, node: Vec3, yaw: number, petiole: number, leaflet: number, ratio: number, pitch: number, m: Mood,
  shade: number, segs: number): void {
  const { mb, pal } = ctx;
  const dir = v3(Math.cos(yaw), 0, Math.sin(yaw));
  const droop = 0.4 + m.droop;
  const tip = add(add(node, scale(dir, petiole)), v3(0, petiole * (0.32 - droop * 0.2), 0));
  const stem = tint(pal.stem, m);
  const c0 = tint(mix(pal.leafBase, pal.leafTip, shade * 0.4), m);
  const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.45 + shade * 0.45), m);
  mb.rod(node, tip, 0.0014, 0.0009, 4, stem, stem);
  mb.leaf(tip, yaw, pitch - droop * 0.25, leaflet, leaflet * ratio, droop * 0.6, 0.3, c0, c1, segs);
  const at = add(node, scale(sub(tip, node), 0.92));
  for (let side = -1; side <= 1; side += 2) {
    mb.leaf(at, yaw + side * 0.95, pitch - droop * 0.25, leaflet * 0.85, leaflet * 0.85 * ratio, droop * 0.6, 0.3, c0, c1, segs);
  }
}
