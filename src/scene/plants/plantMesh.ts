// A port of the desktop game's procedural plants (mars-farming, src/plant_meshes.cpp). One function draws any crop at any point in its
// life from what the rules already track: progress, stage, health and a per-plant seed. The same inputs always give the same plant,
// and different seeds give plants that differ a little in leaf angle, size and colour, so a bed does not look stamped. Colours are
// linear values, as in the desktop game, and go into the vertex colours as they are.

import { Stage } from '../../rules/types.ts';
import type { Species, SpeciesKey } from '../../rules/types.ts';
import { add, clamp01, lerp, MeshBuilder, mix, scale, smooth, sub, v3 } from './meshBuilder.ts';
import type { Rgb, Vec3 } from './meshBuilder.ts';

const SEED_END = 0.06; // progress where Seed becomes Sprout (core/plant.hpp, kSeedEnd)
const SPROUT_END = 0.25; // progress where Sprout becomes Vegetative (core/plant.hpp, kSproutEnd)
const GOLDEN = 2.39996323; // the golden angle in radians: how leaves spiral around a stem

export interface PlantLook {
  species: SpeciesKey;
  progress: number; // 0 (seed) .. 1 (ready)
  stage: number; // Stage
  health: number; // 0 (dead) .. 1
  seed: number;
  scale?: number;
}

// What the shapes need to know about a species, from the rules' species list.
export type SpeciesTraits = Pick<Species, 'kind' | 'fruitStart'>;

// A small deterministic generator (xorshift32) so one seed always draws the same plant.
class Rng {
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

interface Palette {
  leafBase: Rgb;
  leafTip: Rgb;
  stem: Rgb;
}

const PALETTES: Record<SpeciesKey, Palette> = {
  // lettuce: deep green outside, pale heart
  lettuce: { leafBase: [0.15, 0.4, 0.13], leafTip: [0.55, 0.78, 0.3], stem: [0.55, 0.75, 0.35] },
  // radish: dark leaves on red stems
  radish: { leafBase: [0.12, 0.36, 0.13], leafTip: [0.38, 0.66, 0.24], stem: [0.62, 0.18, 0.26] },
  tomato: { leafBase: [0.11, 0.34, 0.11], leafTip: [0.33, 0.6, 0.21], stem: [0.3, 0.5, 0.2] },
  potato: { leafBase: [0.13, 0.37, 0.12], leafTip: [0.38, 0.63, 0.21], stem: [0.3, 0.48, 0.2] },
};

interface Mood {
  sick: number; // 0 healthy .. 1 failing
  senescence: number; // 0 .. 1, foliage yellowing with age
  dead: boolean;
  droop: number; // extra droop added to every leaf
  size: number; // overall size multiplier (a dead plant has collapsed)
}

function tint(c: Rgb, m: Mood): Rgb {
  if (m.dead) return mix(c, [0.3, 0.22, 0.12], 0.92);
  const sickly = mix(c, [0.66, 0.6, 0.18], m.sick * 0.85);
  return mix(sickly, [0.74, 0.64, 0.22], m.senescence);
}

interface Ctx {
  mb: MeshBuilder;
  look: Required<PlantLook>;
  pal: Palette;
  m: Mood;
  rng: Rng;
}

// ---- parts -----------------------------------------------------------------------------------

function compoundLeaf(ctx: Ctx, node: Vec3, yaw: number, petiole: number, leaflet: number, m: Mood, shade: number): void {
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

function flower(ctx: Ctx, at: Vec3, radius: number, petal: Rgb, heart: Rgb): void {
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
function sprout(ctx: Ctx): void {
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

function seedMound(ctx: Ctx): void {
  const { mb, look, m } = ctx;
  const top = tint([0.43, 0.33, 0.2], m);
  const bottom = tint([0.3, 0.22, 0.13], m);
  mb.ellipsoid(v3(0, 0.0012, 0), v3(0.007 * look.scale, 0.0045 * look.scale, 0.007 * look.scale), 8, 4, top, bottom);
  if (look.progress > 0.03 && !m.dead) {
    const pale: Rgb = [0.75, 0.86, 0.55];
    mb.rod(v3(0, 0, 0), v3(0, 0.006, 0), 0.0008, 0.0005, 4, pale, pale); // a first shoot
  }
}

// ---- crops -----------------------------------------------------------------------------------

function lettuce(ctx: Ctx): void {
  const { mb, look, pal, m, rng } = ctx;
  const t = smooth(SPROUT_END, 1, look.progress);
  const n = 6 + Math.trunc(8 * t);
  const lmax = 0.115 * look.scale * m.size;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); // 0 = heart, 1 = outer leaf
    const yaw = i * GOLDEN + rng.range(-0.15, 0.15);
    const pitch = lerp(1.45, 0.42, u) + (m.dead ? -0.3 : 0);
    const len = lmax * (0.3 + 0.7 * t) * (0.55 + 0.45 * u) * rng.range(0.93, 1.07);
    const width = len * rng.range(0.58, 0.68);
    const droop = lerp(0.1, 0.9, u) + m.droop;
    const c0 = tint(mix(pal.leafBase, pal.stem, 0.25 * (1 - u)), m);
    const c1 = tint(mix(pal.leafTip, [0.84, 0.94, 0.58], 0.55 * (1 - u)), m);
    // z is drawn first: the desktop build (MSVC) evaluates the two arguments of its Vector3 right to left
    const z = rng.range(-0.003, 0.003);
    const x = rng.range(-0.003, 0.003);
    mb.leaf(v3(x, 0.003 * u, z), yaw, pitch, len, width, droop, 0.25, c0, c1, 5);
  }
}

function radish(ctx: Ctx): void {
  const { mb, look, pal, m, rng } = ctx;
  const t = smooth(SPROUT_END, 1, look.progress);
  const n = 5 + Math.trunc(3 * t);
  const lmax = 0.15 * look.scale * m.size;
  const r = (0.004 + 0.016 * smooth(0.25, 1, look.progress)) * look.scale * m.size; // bulb radius
  for (let i = 0; i < n; i++) {
    const yaw = i * GOLDEN + rng.range(-0.2, 0.2);
    const len = lmax * (0.35 + 0.65 * t) * rng.range(0.85, 1.1);
    const lift = 0.004 + 0.02 * t;
    const base = v3(0, r * 0.7, 0);
    const stemTop = add(base, v3(Math.cos(yaw) * 0.008, lift, Math.sin(yaw) * 0.008));
    const stem = tint(pal.stem, m);
    mb.rod(base, stemTop, 0.0016, 0.0011, 5, stem, stem);
    mb.leaf(stemTop, yaw, rng.range(0.9, 1.3) - m.droop * 0.4, len, len * 0.34, 0.5 + m.droop, 0.3, tint(pal.leafBase, m), tint(pal.leafTip, m), 5);
  }
  // the bulb sits half out of the soil: red above, paler toward the root
  mb.ellipsoid(v3(0, r * 0.55, 0), v3(r, r * 1.05, r), 12, 8, tint([0.82, 0.1, 0.22], m), tint([0.96, 0.8, 0.82], m));
}

// Tomato and potato are both bushes of compound leaves; the tomato carries fruit, the potato flowers and ages.
function bush(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const tomato = traits.kind === 'fruiting';
  const t = smooth(SPROUT_END, 1, look.progress);
  const stage = look.stage;
  const stems = tomato ? 1 : 3;
  const height = (tomato ? 0.46 : 0.36) * (0.12 + 0.88 * t) * look.scale * m.size;
  const nodes = 3 + Math.trunc(6 * t);
  const ripe = smooth(traits.fruitStart, 1, look.progress);

  for (let s = 0; s < stems; s++) {
    const leanYaw = s * 2.094 + rng.range(0, 1);
    const lean = tomato ? rng.range(0, 0.04) : rng.range(0.06, 0.14) * t;
    const leanDir = v3(Math.cos(leanYaw), 0, Math.sin(leanYaw));
    const h = height * (s === 0 ? 1 : rng.range(0.7, 0.9));
    const stem = tint(pal.stem, m);
    const along = (f: number): Vec3 => add(scale(leanDir, lean * h * f * f * 4), v3(0, h * f, 0));

    let prev = v3(0, 0, 0);
    for (let k = 1; k <= 6; k++) {
      const f = k / 6;
      const cur = along(f);
      mb.rod(prev, cur, 0.0042 * (1.15 - f * 0.6), 0.0042 * (1.15 - (f + 0.17) * 0.6), 6, stem, stem);
      prev = cur;
    }

    for (let k = 0; k < nodes; k++) {
      const f = lerp(0.22, 0.97, k / Math.max(1, nodes - 1));
      const node = along(f);
      const yaw = (k + s * 3) * GOLDEN + rng.range(-0.2, 0.2);
      const reach = (tomato ? 0.06 : 0.075) * (0.4 + 0.6 * t) * (1.1 - 0.5 * f) * look.scale * m.size;
      const leaflet = reach * 0.75;
      const leafMood: Mood = { ...m };
      if (!tomato) leafMood.senescence = Math.max(m.senescence, smooth(0.86, 1, look.progress) * 0.85);
      compoundLeaf(ctx, node, yaw, reach, leaflet, leafMood, f);

      // flowers (tomato: yellow; potato: white with a yellow heart), only at the Flowering stage
      if (stage === Stage.Flowering && f > 0.5 && !m.dead) {
        const petal: Rgb = tomato ? [0.98, 0.84, 0.18] : [0.94, 0.92, 0.98];
        const heart: Rgb = tomato ? [0.85, 0.6, 0.1] : [0.96, 0.78, 0.15];
        flower(ctx, add(node, v3(Math.cos(yaw + 0.7) * 0.015, 0.012, Math.sin(yaw + 0.7) * 0.015)), 0.009 * look.scale, petal, heart);
      }

      // tomatoes: fruit hangs in small clusters from the middle nodes
      const hasFruit = stage === Stage.Fruiting || stage === Stage.Ready || stage === Stage.Overripe ||
        (m.dead && look.progress > traits.fruitStart);
      if (tomato && hasFruit && k > 0 && k % 2 === 1) {
        const count = 2 + Math.trunc(rng.range(0, 2));
        for (let c = 0; c < count; c++) {
          const radius = (0.006 + 0.013 * ripe) * look.scale * m.size;
          const a = yaw + 2.2 + c * 1.4;
          const at = add(node, v3(Math.cos(a) * 0.014, -radius * 0.9 - 0.006 - 0.004 * c, Math.sin(a) * 0.014));
          let fruit: Rgb = ripe < 0.5
            ? mix([0.35, 0.62, 0.2], [0.95, 0.62, 0.18], ripe * 2)
            : mix([0.95, 0.62, 0.18], [0.82, 0.13, 0.1], (ripe - 0.5) * 2);
          if (stage === Stage.Overripe) fruit = mix(fruit, [0.5, 0.07, 0.06], 0.7);
          if (m.dead) fruit = tint(fruit, m);
          mb.rod(node, add(at, v3(0, radius, 0)), 0.0008, 0.0008, 4, tint(pal.stem, m), tint(pal.stem, m));
          mb.ellipsoid(at, v3(radius, radius * 0.92, radius), 8, 6, fruit, mix(fruit, [0.2, 0.1, 0.05], 0.25));
        }
      }
    }
  }
}

// Draws one plant standing on y = 0, +y up, in metres, into the builder. The mesh is drawn with both sides (leaves are single-sided)
// and takes its colour from the vertex colours.
export function buildPlant(mb: MeshBuilder, look: PlantLook, traits: SpeciesTraits): void {
  if (look.stage === Stage.Empty) return;
  const full: Required<PlantLook> = { ...look, scale: look.scale ?? 1 };
  const m: Mood = {
    sick: 1 - clamp01(look.health),
    senescence: 0,
    dead: look.stage === Stage.Dead,
    droop: 0,
    size: 1,
  };
  m.droop = m.sick * 0.5;
  if (m.dead) {
    m.droop = 1.2;
    m.size = 0.75;
  }
  if (look.stage === Stage.Overripe) m.senescence = 0.55;

  const ctx: Ctx = { mb, look: full, pal: PALETTES[look.species], m, rng: new Rng(look.seed) };
  if (look.progress < SEED_END) {
    seedMound(ctx);
    return;
  }
  if (look.progress < SPROUT_END) {
    seedMound(ctx); // the seed coat is still there beside the seedling
    sprout(ctx);
    return;
  }
  switch (traits.kind) {
    case 'leafy': lettuce(ctx); break;
    case 'root': radish(ctx); break;
    default: bush(ctx, traits); break; // tuber and fruiting
  }
}
