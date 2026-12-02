// A port of the desktop game's procedural plants (mars-farming, src/plant_meshes.cpp; the two farming games share it). One function draws any crop at any point in its
// life from what the rules already track: progress, stage, health and a per-plant seed. The same inputs always give the same plant,
// and different seeds give plants that differ a little in leaf angle, size and colour, so a bed does not look stamped. Colours are
// linear values, as in the desktop game, and go into the vertex colours as they are.
//
// This file draws the first four crops (lettuce, radish, tomato, potato), which keep the drawings they always had, and chooses the drawing
// of the rest: cropRecipes.ts has them, plantParts.ts the parts they share.

import { Stage } from '../../rules/types.ts';
import type { SpeciesKey } from '../../rules/types.ts';
import { add, clamp01, lerp, MeshBuilder, mix, scale, smooth, v3 } from './meshBuilder.ts';
import type { Rgb, Vec3 } from './meshBuilder.ts';
import { RECIPES } from './cropRecipes.ts';
import { compoundLeaf, flower, GOLDEN, Rng, seedMound, SEED_END, SPROUT_END, sprout, tint } from './plantParts.ts';
import type { Ctx, Mood, Palette, PlantLook, SpeciesTraits } from './plantParts.ts';

export type { PlantLook, SpeciesTraits } from './plantParts.ts';

// Leaf base, leaf tip and stem, in the order of the species table (core/species.hpp).
const PALETTES: Record<SpeciesKey, Palette> = {
  // lettuce: deep green outside, pale heart
  lettuce: { leafBase: [0.15, 0.4, 0.13], leafTip: [0.55, 0.78, 0.3], stem: [0.55, 0.75, 0.35] },
  // radish: dark leaves on red stems
  radish: { leafBase: [0.12, 0.36, 0.13], leafTip: [0.38, 0.66, 0.24], stem: [0.62, 0.18, 0.26] },
  tomato: { leafBase: [0.11, 0.34, 0.11], leafTip: [0.33, 0.6, 0.21], stem: [0.3, 0.5, 0.2] },
  potato: { leafBase: [0.13, 0.37, 0.12], leafTip: [0.38, 0.63, 0.21], stem: [0.3, 0.48, 0.2] },
  // ---- the crops added after the first four ----
  // lentil: pale, fine foliage
  lentil: { leafBase: [0.32, 0.52, 0.24], leafTip: [0.62, 0.78, 0.44], stem: [0.5, 0.64, 0.34] },
  // quinoa: green goosefoot leaves on a reddish stalk
  quinoa: { leafBase: [0.16, 0.4, 0.17], leafTip: [0.46, 0.66, 0.28], stem: [0.62, 0.3, 0.34] },
  // chickpea: grey-green
  chickpea: { leafBase: [0.28, 0.45, 0.3], leafTip: [0.56, 0.7, 0.5], stem: [0.42, 0.55, 0.3] },
  soybean: { leafBase: [0.13, 0.38, 0.13], leafTip: [0.38, 0.62, 0.24], stem: [0.36, 0.52, 0.22] },
  // wheat: blue-green blades
  wheat: { leafBase: [0.2, 0.42, 0.18], leafTip: [0.5, 0.68, 0.28], stem: [0.46, 0.62, 0.26] },
  // rice: bright green
  rice: { leafBase: [0.22, 0.48, 0.18], leafTip: [0.58, 0.76, 0.3], stem: [0.5, 0.68, 0.28] },
  maize: { leafBase: [0.12, 0.38, 0.12], leafTip: [0.38, 0.62, 0.2], stem: [0.42, 0.6, 0.24] },
  barley: { leafBase: [0.24, 0.46, 0.2], leafTip: [0.56, 0.72, 0.3], stem: [0.5, 0.66, 0.28] },
  oats: { leafBase: [0.26, 0.46, 0.2], leafTip: [0.58, 0.72, 0.32], stem: [0.52, 0.66, 0.28] },
  bean: { leafBase: [0.14, 0.4, 0.14], leafTip: [0.4, 0.64, 0.24], stem: [0.34, 0.52, 0.2] },
  // pea: blue-green
  pea: { leafBase: [0.22, 0.46, 0.26], leafTip: [0.5, 0.72, 0.4], stem: [0.42, 0.62, 0.3] },
  peanut: { leafBase: [0.14, 0.38, 0.14], leafTip: [0.4, 0.62, 0.24], stem: [0.45, 0.45, 0.25] },
  // sweet potato: green leaves, purple stems
  sweet_potato: { leafBase: [0.16, 0.38, 0.16], leafTip: [0.42, 0.62, 0.26], stem: [0.44, 0.24, 0.42] },
  sunflower: { leafBase: [0.14, 0.38, 0.12], leafTip: [0.36, 0.58, 0.2], stem: [0.38, 0.52, 0.22] },
  // carrot: ferny dark green
  carrot: { leafBase: [0.12, 0.36, 0.12], leafTip: [0.36, 0.62, 0.22], stem: [0.3, 0.5, 0.2] },
  // beet: green leaves on red stems
  beet: { leafBase: [0.16, 0.34, 0.12], leafTip: [0.38, 0.56, 0.2], stem: [0.62, 0.1, 0.22] },
  // onion: blue-green tubes
  onion: { leafBase: [0.2, 0.46, 0.26], leafTip: [0.42, 0.64, 0.32], stem: [0.62, 0.76, 0.46] },
  // cabbage: blue-green
  cabbage: { leafBase: [0.26, 0.46, 0.3], leafTip: [0.52, 0.72, 0.46], stem: [0.6, 0.76, 0.5] },
  broccoli: { leafBase: [0.16, 0.4, 0.28], leafTip: [0.4, 0.62, 0.44], stem: [0.5, 0.68, 0.4] },
  // pepper: glossy dark green
  pepper: { leafBase: [0.1, 0.34, 0.12], leafTip: [0.3, 0.58, 0.2], stem: [0.28, 0.46, 0.18] },
  cucumber: { leafBase: [0.14, 0.38, 0.12], leafTip: [0.36, 0.6, 0.2], stem: [0.34, 0.52, 0.2] },
  // zucchini: silvery green
  zucchini: { leafBase: [0.16, 0.38, 0.16], leafTip: [0.5, 0.66, 0.34], stem: [0.36, 0.54, 0.24] },
  // spinach: dark green
  spinach: { leafBase: [0.1, 0.32, 0.14], leafTip: [0.28, 0.55, 0.22], stem: [0.56, 0.72, 0.4] },
  // kale: blue-green
  kale: { leafBase: [0.12, 0.3, 0.24], leafTip: [0.32, 0.52, 0.38], stem: [0.46, 0.52, 0.46] },
  strawberry: { leafBase: [0.16, 0.4, 0.14], leafTip: [0.4, 0.62, 0.25], stem: [0.42, 0.56, 0.24] },
};

// ---- the first four crops --------------------------------------------------------------------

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
  // The first four crops keep the drawings they always had; every crop after them has a drawing of its own.
  const recipe = RECIPES[look.species];
  if (recipe) {
    recipe(ctx, traits);
    return;
  }
  switch (traits.kind) {
    case 'leafy': lettuce(ctx); break;
    case 'root': radish(ctx); break;
    default: bush(ctx, traits); break; // tuber and fruiting; a crop added to the table without a drawing of its own is drawn as a bush
  }
}
