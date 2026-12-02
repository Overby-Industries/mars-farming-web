// The drawings of the crops added after the first four (lettuce, radish, tomato and potato, in plantMesh.ts, are never touched). A port of
// the second half of the desktop game's src/plant_meshes.cpp (aevoria-space-station-farming and mars-farming): the same numbers, the same
// order of the random numbers, so the same plant is drawn from the same look. tests/plants.test.ts compares them against what the desktop
// code draws. Each draws a plant standing on y = 0 from its progress, stage, health and seed, below 0.5 m high and 0.3 m across, so a bed
// of them fits. In the C++ every random number is drawn in a statement of its own, because the order a compiler evaluates the arguments of
// a call in is not defined; the same is kept here.

import { Stage } from '../../rules/types.ts';
import type { SpeciesKey } from '../../rules/types.ts';
import { add, cross, lerp, mix, normalized, scale, smooth, sub, v3 } from './meshBuilder.ts';
import type { Rgb, Vec3 } from './meshBuilder.ts';
import { aged, bentRod, compoundLeaf, flower, GOLDEN, growOf, pinnateLeaf, SPROUT_END, tint, trifoliate } from './plantParts.ts';
import type { Ctx, Grow, Mood, SpeciesTraits } from './plantParts.ts';

// ---- the greens: heads and rosettes ------------------------------------------------------------------------------

// A ball of leaves in a ring of open outer ones.
export function cabbage(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const hr = (0.012 + 0.062 * smooth(0.3, 1, look.progress)) * g.size; // the head's radius
  const n = 7 + Math.trunc(4 * g.t);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const jitter = rng.range(-0.12, 0.12);
    const yaw = i * GOLDEN + jitter;
    const len = (0.05 + 0.07 * g.t) * g.size * (0.7 + 0.3 * u);
    const pitch = lerp(1.1, 0.35, u) + (m.dead ? -0.3 : 0);
    const droop = lerp(0.3, 0.9, u) + m.droop;
    const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.15), m);
    const c1 = tint(mix(pal.leafTip, [0.82, 0.92, 0.72], 0.25), m);
    mb.leaf(v3(0, 0.004 + 0.006 * u, 0), yaw, pitch, len, len * 0.95, droop, 0.3, c0, c1, 5);
  }
  if (look.progress > 0.3) {
    const top = tint(mix(pal.leafBase, pal.leafTip, 0.62), m);
    const bottom = tint(mix(pal.leafBase, pal.leafTip, 0.3), m);
    mb.ellipsoid(v3(0, hr * 0.85 + 0.008, 0), v3(hr, hr * 0.9, hr), 12, 8, top, bottom);
    for (let i = 0; i < 4; i++) { // the leaves that wrap the head
      const yaw = i * 1.5708 + 0.4;
      const len = hr * 2.4;
      const base = v3(Math.cos(yaw) * hr * 0.7, 0.008, Math.sin(yaw) * hr * 0.7);
      mb.leaf(base, yaw, 1, len, len * 0.75, 1.9, 0.35, bottom, top, 4);
    }
  }
}

// A rosette of long blue-green leaves round a thick stem that ends in a head of tight green buds.
export function broccoli(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const n = 6 + Math.trunc(5 * g.t);
  const lmax = 0.14 * g.size;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); // 0 = the heart, 1 = an outer leaf
    const jitter = rng.range(-0.15, 0.15);
    const yaw = i * GOLDEN + jitter;
    const scatter = rng.range(0.92, 1.08);
    const pitch = lerp(1.25, 0.6, u) + (m.dead ? -0.3 : 0);
    const len = lmax * (0.35 + 0.65 * g.t) * (0.6 + 0.4 * u) * scatter;
    const droop = lerp(0.2, 0.8, u) + m.droop;
    const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.1), m);
    const c1 = tint(mix(pal.leafTip, [0.72, 0.86, 0.7], 0.3 * (1 - u)), m);
    mb.leaf(v3(0, 0.003 * u, 0), yaw, pitch, len, len * 0.42, droop, 0.3, c0, c1, 5);
  }
  const h = (0.025 + 0.11 * smooth(0.25, 0.9, look.progress)) * g.size;
  const stem = tint(pal.stem, m);
  mb.rod(v3(0, 0, 0), v3(0, h, 0), 0.0075, 0.0055, 7, stem, stem);
  if (look.progress > 0.45) {
    const hr = (0.006 + 0.044 * smooth(0.45, 1, look.progress)) * g.size; // the head's radius
    const bolt = g.stage === Stage.Overripe ? 0.65 : 0; // left too long, it flowers yellow
    const top = tint(mix([0.2, 0.42, 0.22], [0.92, 0.82, 0.2], bolt), m);
    const bottom = tint(mix([0.1, 0.28, 0.16], [0.7, 0.64, 0.16], bolt), m);
    const c = v3(0, h + hr * 0.55, 0);
    const fr = hr * 0.62;
    mb.ellipsoid(add(c, v3(0, hr * 0.55, 0)), v3(fr, fr * 0.85, fr), 6, 4, top, bottom);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.0472 + 0.3;
      mb.ellipsoid(add(c, v3(Math.cos(a) * hr * 0.62, hr * 0.12, Math.sin(a) * hr * 0.62)), v3(fr * 0.95, fr * 0.8, fr * 0.95), 6, 4, top, bottom);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.0472 + 0.83;
      mb.ellipsoid(add(c, v3(Math.cos(a) * hr * 0.84, -hr * 0.25, Math.sin(a) * hr * 0.84)), v3(fr * 0.8, fr * 0.7, fr * 0.8), 6, 4, top, bottom);
    }
  }
}

// A low, flat rosette of small dark oval leaves on pale stalks.
export function spinach(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const n = 8 + Math.trunc(5 * g.t);
  const lmax = 0.085 * g.size;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const jitter = rng.range(-0.15, 0.15);
    const yaw = i * GOLDEN + jitter;
    const scatter = rng.range(0.92, 1.08);
    const len = lmax * (0.35 + 0.65 * g.t) * (0.6 + 0.4 * u) * scatter;
    const pl = (0.012 + 0.03 * g.t) * g.size * (0.6 + 0.4 * u); // the stalk
    const base = v3(0, 0.003, 0);
    const top = add(base, v3(Math.cos(yaw) * pl * 0.6, pl * 0.9, Math.sin(yaw) * pl * 0.6));
    const stem = tint(pal.stem, m);
    mb.rod(base, top, 0.0014, 0.0009, 5, stem, stem);
    const pitch = lerp(1.1, 0.5, u) + (m.dead ? -0.3 : 0);
    const droop = lerp(0.3, 0.8, u) + m.droop;
    mb.leaf(top, yaw, pitch, len, len * 0.78, droop, 0.25, tint(pal.leafBase, m), tint(pal.leafTip, m), 4);
  }
}

// An upright stalk with a crown of dark, ruffled leaves: each leaf is drawn twice, a little turned, to crinkle it.
export function kale(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const n = 9 + Math.trunc(7 * g.t);
  const h = (0.015 + 0.13 * g.t) * g.size;
  const stem = tint(pal.stem, m);
  mb.rod(v3(0, 0, 0), v3(0, h, 0), 0.0065, 0.004, 6, stem, stem);
  const lmax = 0.115 * g.size;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); // 0 = the youngest at the top, 1 = the oldest low down
    const jitter = rng.range(-0.15, 0.15);
    const yaw = i * GOLDEN + jitter;
    const scatter = rng.range(0.92, 1.08);
    const len = lmax * (0.35 + 0.65 * g.t) * (0.5 + 0.5 * u) * scatter;
    const pitch = lerp(1.35, 0.4, u) + (m.dead ? -0.3 : 0);
    const droop = lerp(0.15, 1, u) + m.droop;
    const node = v3(0, 0.004 + h * Math.pow(1 - u, 1.1), 0);
    const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.1), m);
    const c1 = tint(mix(pal.leafTip, [0.62, 0.76, 0.58], 0.25 * (1 - u)), m);
    mb.leaf(node, yaw, pitch, len, len * 0.62, droop, 0.35, c0, c1, 4);
    mb.leaf(node, yaw + 0.22, pitch + 0.12, len * 0.92, len * 0.5, droop * 1.1, 0.35, c0, c1, 4);
  }
}

// ---- the roots and the bulb ----------------------------------------------------------------------------------------

// An orange shoulder out of the soil under a fountain of feathery fronds.
export function carrot(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const root = smooth(SPROUT_END, 1, look.progress);
  const rs = (0.003 + 0.011 * root) * g.size; // the shoulder's radius
  const vis = (0.004 + 0.016 * root) * g.size; // how much of the root shows above the soil
  const top = tint([0.96, 0.52, 0.1], m);
  const bottom = tint([0.86, 0.38, 0.07], m);
  mb.frustum(v3(0, -0.004, 0), v3(0, 1, 0), vis + 0.004, rs * 1.05, rs * 0.7, 10, bottom, top, false, true);
  mb.ellipsoid(v3(0, vis, 0), v3(rs * 0.7, rs * 0.35, rs * 0.7), 8, 4, tint(pal.leafTip, m), tint(pal.leafBase, m));
  const n = 5 + Math.trunc(3 * g.t);
  const stem = tint(pal.stem, m);
  const c0 = tint(pal.leafBase, m);
  const c1 = tint(pal.leafTip, m);
  for (let i = 0; i < n; i++) {
    const jitter = rng.range(-0.2, 0.2);
    const yaw = i * GOLDEN + jitter;
    const scatter = rng.range(0.8, 1.1);
    const lean = rng.range(0.25, 0.45);
    const h = (0.04 + 0.11 * g.t) * g.size * scatter;
    const base = v3(0, vis, 0);
    const tip = add(base, v3(Math.cos(yaw) * h * lean, h * (1 - 0.35 * m.droop), Math.sin(yaw) * h * lean));
    mb.rod(base, tip, 0.0014, 0.0008, 4, stem, stem);
    const len = 0.028 * (0.5 + 0.5 * g.t) * g.size;
    for (let k = 0; k < 3; k++) {
      const along = 0.45 + 0.23 * k;
      const at = add(base, scale(sub(tip, base), along));
      const ll = len * (1.15 - along * 0.5);
      for (let side = -1; side <= 1; side += 2) {
        mb.leaf(at, yaw + side * 1, 0.5 - m.droop * 0.3, ll, ll * 0.3, 0.5 + m.droop, 0.2, c0, c1, 2);
      }
    }
    mb.leaf(tip, yaw, 0.9 - m.droop * 0.3, len, len * 0.3, 0.4 + m.droop, 0.2, c0, c1, 2);
  }
}

// A dark red globe sitting on the soil, with red stalks and broad leaves.
export function beet(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const root = smooth(SPROUT_END, 1, look.progress);
  const r = (0.004 + 0.022 * root) * g.size;
  mb.ellipsoid(v3(0, r * 0.62, 0), v3(r, r * 0.95, r), 12, 8, tint([0.62, 0.1, 0.24], m), tint([0.3, 0.04, 0.14], m));
  const n = 5 + Math.trunc(4 * g.t);
  const stem = tint(pal.stem, m);
  const c0 = tint(mix(pal.leafBase, pal.stem, 0.35), m);
  const c1 = tint(pal.leafTip, m);
  for (let i = 0; i < n; i++) {
    const jitter = rng.range(-0.2, 0.2);
    const yaw = i * GOLDEN + jitter;
    const scatter = rng.range(0.85, 1.1);
    const tilt = rng.range(1, 1.3);
    const len = (0.06 + 0.07 * g.t) * g.size * scatter;
    const lift = (0.02 + 0.045 * g.t) * g.size;
    const base = v3(0, r * 1.4, 0);
    const top = add(base, v3(Math.cos(yaw) * 0.01, lift, Math.sin(yaw) * 0.01));
    mb.rod(base, top, 0.0022, 0.0014, 5, stem, stem);
    mb.leaf(top, yaw, tilt - m.droop * 0.4, len, len * 0.55, 0.55 + m.droop, 0.3, c0, c1, 4);
  }
}

// A pale bulb at the soil line and blue-green tubes that stand up, and flop over as the bulb ripens.
export function onion(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const root = smooth(SPROUT_END, 1, look.progress);
  const r = (0.004 + 0.026 * root) * g.size;
  const skin = smooth(0.7, 1, look.progress); // the skin turns from white to brown gold
  const top = tint(mix([0.84, 0.9, 0.68], [0.84, 0.6, 0.28], skin), m);
  const bottom = tint(mix([0.92, 0.95, 0.82], [0.92, 0.78, 0.48], skin), m);
  mb.ellipsoid(v3(0, r * 0.58, 0), v3(r, r * 0.86, r), 12, 8, top, bottom);
  const tops = aged(m, look, 0.84, 0.8);
  const fall = m.dead ? 1 : smooth(0.82, 1, look.progress);
  const n = 5 + Math.trunc(3 * g.t);
  for (let i = 0; i < n; i++) {
    const jitter = rng.range(-0.2, 0.2);
    const yaw = i * GOLDEN + jitter;
    const scatter = rng.range(0.8, 1);
    const lean = rng.range(0.1, 0.24);
    const shade = rng.range(0.25, 0.75);
    const h = (0.05 + 0.15 * g.t) * g.size * scatter;
    const dir = v3(Math.cos(yaw), 0, Math.sin(yaw));
    const base = add(v3(0, r * 1.35, 0), scale(dir, r * 0.25));
    const mid = add(add(base, scale(dir, h * lean * 0.5)), v3(0, h * 0.55, 0));
    const end = add(add(mid, scale(dir, h * (0.15 + 0.45 * fall))), v3(0, h * 0.45 * (1 - 0.75 * fall), 0));
    const c = tint(mix(pal.leafBase, pal.leafTip, shade), tops);
    mb.rod(base, mid, 0.0036, 0.003, 5, c, c);
    mb.rod(mid, end, 0.003, 0.0008, 5, c, c);
  }
}

// ---- vines and bushes: the sweet potato, the peanut, the fruit crops ---------------------------------------------------------

// Vines that run over the soil, heart-shaped leaves held up on stalks, lilac trumpet flowers; the tubers are underground, so only the
// foliage changes, yellowing as the crop ripens.
export function sweetPotato(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.86, 0.85);
  const vines = 3 + Math.trunc(3 * g.t);
  const stem = tint(pal.stem, m);
  for (let v = 0; v < vines; v++) {
    const jitter = rng.range(-0.3, 0.3);
    const yaw = v * GOLDEN + jitter;
    const scatter = rng.range(0.8, 1.1);
    const wave = rng.range(0.4, 1);
    const length = (0.04 + 0.15 * g.t) * g.size * scatter;
    const dir = v3(Math.cos(yaw), 0, Math.sin(yaw));
    const side = v3(-Math.sin(yaw), 0, Math.cos(yaw));
    let prev = v3(0, 0.012, 0);
    for (let k = 1; k <= 5; k++) {
      const f = k / 5;
      const cur = add(add(scale(dir, length * f), scale(side, Math.sin(f * 3 + wave) * length * 0.1)),
        v3(0, 0.012 + 0.02 * Math.sin(f * 3.14159), 0));
      mb.rod(prev, cur, 0.0024 * (1.1 - 0.5 * f), 0.0024 * (1.1 - 0.5 * (f + 0.2)), 5, stem, stem);
      if (k >= 2) {
        const leafYaw = yaw + (k % 2 === 0 ? 0.9 : -0.9);
        const len = (0.035 + 0.04 * g.t) * g.size * (1.1 - 0.4 * f);
        const pl = 0.022 * (0.5 + 0.5 * g.t) * g.size;
        const top = add(cur, v3(Math.cos(leafYaw) * pl * 0.3, pl, Math.sin(leafYaw) * pl * 0.3));
        mb.rod(cur, top, 0.0012, 0.0008, 4, stem, stem);
        const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.15 + 0.3 * f), foliage);
        const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.55 + 0.3 * f), foliage);
        mb.leaf(top, leafYaw, 0.85 - foliage.droop * 0.3, len, len * 0.95, 0.25 + foliage.droop, 0.3, c0, c1, 4);
        if (g.flowering && k === 4) {
          flower(ctx, add(top, v3(Math.cos(leafYaw + 0.8) * 0.012, 0.008, Math.sin(leafYaw + 0.8) * 0.012)), 0.012 * look.scale,
            [0.78, 0.62, 0.88], [0.55, 0.3, 0.65]);
        }
      }
      prev = cur;
    }
  }
}

// A low spreading bush of four-leaflet leaves and small yellow flowers. The pods grow underground: the flowers send pegs down into the soil,
// and at the end a few pods lie on the surface as the bush is pulled up.
export function peanut(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.85, 0.8);
  const height = (0.05 + 0.2 * g.t) * g.size;
  const nodes = 3 + Math.trunc(4 * g.t);
  const stem = tint(pal.stem, m);
  const peg = tint([0.66, 0.54, 0.34], m);
  for (let s = 0; s < 4; s++) {
    const jitter = rng.range(0, 0.8);
    const leanYaw = s * 1.5708 + jitter;
    const lean = rng.range(0.35, 0.6);
    const scatter = rng.range(0.8, 1);
    const h = height * scatter;
    const leanDir = v3(Math.cos(leanYaw), 0, Math.sin(leanYaw));
    const base = v3(0, 0, 0);
    const top = add(scale(leanDir, h * lean), v3(0, h, 0));
    mb.rod(base, top, 0.0026, 0.0015, 5, stem, stem);
    for (let k = 0; k < nodes; k++) {
      const f = lerp(0.25, 0.95, k / Math.max(1, nodes - 1));
      const node = add(base, scale(sub(top, base), f));
      const jitter2 = rng.range(-0.2, 0.2);
      const yaw = (k + s * 2) * GOLDEN + jitter2;
      const reach = 0.036 * (0.4 + 0.6 * g.t) * look.scale * m.size;
      compoundLeaf(ctx, node, yaw, reach, reach * 0.7, foliage, f);
      if (g.flowering && f > 0.3) {
        flower(ctx, add(node, v3(Math.cos(yaw + 0.7) * 0.01, 0.008, Math.sin(yaw + 0.7) * 0.01)), 0.007 * look.scale,
          [0.98, 0.82, 0.15], [0.9, 0.55, 0.1]);
      }
      if (g.fruiting && k % 2 === 0 && f < 0.7) {
        mb.rod(node, v3(node[0] * 1.1, 0.001, node[2] * 1.1), 0.0009, 0.0007, 4, peg, peg);
      }
    }
  }
  if (g.stage === Stage.Ready || g.stage === Stage.Overripe) {
    const pod = tint([0.8, 0.64, 0.4], m);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + 0.5;
      const at = v3(Math.cos(a) * 0.03, 0.006, Math.sin(a) * 0.03);
      const along = v3(Math.cos(a + 1.2), 0, Math.sin(a + 1.2));
      mb.rod(at, add(at, scale(along, 0.024)), 0.0065, 0.0065, 6, pod, pod, true);
    }
  }
}

// A compact bush with glossy leaves, small white flowers and peppers hanging from the branches, green then red.
export function pepper(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const height = (0.07 + 0.25 * g.t) * g.size;
  const stem = tint(pal.stem, m);
  const leanA = rng.range(0, 6.28);
  const lean = rng.range(0, 0.05);
  const yaw1 = rng.range(0, 6.28);
  const mainTop = v3(Math.cos(leanA) * lean * height, height, Math.sin(leanA) * lean * height);
  mb.rod(v3(0, 0, 0), mainTop, 0.004, 0.0022, 6, stem, stem);
  const ripeC = g.ripe;
  for (let b = 0; b < 4; b++) {
    let start: Vec3 = v3(0, 0, 0);
    let end: Vec3 = mainTop;
    let nodes = 5 + Math.trunc(5 * g.t);
    if (b > 0) {
      const by = yaw1 + b * 2.1;
      const reach = 0.065 * (0.3 + 0.7 * g.t) * g.size;
      start = scale(mainTop, 0.26 + 0.17 * (b - 1));
      end = add(start, v3(Math.cos(by) * reach, height * 0.36, Math.sin(by) * reach));
      mb.rod(start, end, 0.0024, 0.0014, 5, stem, stem);
      nodes = 3 + Math.trunc(3 * g.t);
    }
    for (let k = 0; k < nodes; k++) {
      const f = lerp(0.25, 0.97, k / Math.max(1, nodes - 1));
      const node = add(start, scale(sub(end, start), f));
      const jitter = rng.range(-0.2, 0.2);
      const yaw = (k + b * 3) * GOLDEN + jitter;
      const len = (0.04 + 0.034 * g.t) * g.size * (1.1 - 0.4 * f);
      const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.1 + 0.3 * f), m);
      const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.6), m);
      mb.leaf(node, yaw, 0.75 - m.droop * 0.3, len, len * 0.6, 0.35 + m.droop, 0.35, c0, c1, 4);
      if (g.flowering && f > 0.5) {
        flower(ctx, add(node, v3(Math.cos(yaw + 0.9) * 0.008, 0.006, Math.sin(yaw + 0.9) * 0.008)), 0.009 * look.scale,
          [0.96, 0.96, 0.88], [0.9, 0.85, 0.4]);
      }
      if (g.fruiting && k % 2 === 1) {
        const pl = (0.018 + 0.052 * ripeC) * g.size;
        const pr = (0.005 + 0.009 * ripeC) * g.size;
        let fruit: Rgb = ripeC < 0.5
          ? mix([0.16, 0.46, 0.14], [0.92, 0.62, 0.1], ripeC * 2)
          : mix([0.92, 0.62, 0.1], [0.8, 0.1, 0.08], (ripeC - 0.5) * 2);
        if (g.stage === Stage.Overripe) fruit = mix(fruit, [0.45, 0.06, 0.05], 0.7);
        if (m.dead) fruit = tint(fruit, m);
        const hang = add(node, v3(Math.cos(yaw + 2) * 0.016, -0.004, Math.sin(yaw + 2) * 0.016));
        mb.rod(node, hang, 0.0008, 0.0008, 4, stem, stem);
        mb.frustum(hang, v3(0, -1, 0), pl, pr, pr * 0.35, 7, fruit, mix(fruit, [0.2, 0.1, 0.05], 0.2), true, true);
      }
    }
  }
}

// A leaning vine with big rough leaves, yellow flowers and green cucumbers hanging under it.
export function cucumber(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const height = (0.08 + 0.22 * g.t) * g.size;
  const nodes = 5 + Math.trunc(5 * g.t);
  const stem = tint(pal.stem, m);
  const leanA = rng.range(0, 6.28);
  const lean = rng.range(0.1, 0.25);
  const leanDir = v3(Math.cos(leanA), 0, Math.sin(leanA));
  const top = add(scale(leanDir, lean * height), v3(0, height, 0));
  mb.rod(v3(0, 0, 0), top, 0.0036, 0.0022, 6, stem, stem);
  for (let k = 0; k < nodes; k++) {
    const f = lerp(0.2, 0.97, k / Math.max(1, nodes - 1));
    const node = scale(top, f);
    const jitter = rng.range(-0.2, 0.2);
    const yaw = k * GOLDEN + jitter;
    const pl = 0.035 * (0.4 + 0.6 * g.t) * g.size;
    const len = (0.045 + 0.045 * g.t) * g.size * (1.1 - 0.4 * f);
    const tip = add(node, v3(Math.cos(yaw) * pl, pl * (0.35 - m.droop * 0.2), Math.sin(yaw) * pl));
    mb.rod(node, tip, 0.0014, 0.001, 4, stem, stem);
    const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.1 + 0.3 * f), m);
    const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.65), m);
    mb.leaf(tip, yaw - 0.35, 0.5 - m.droop * 0.3, len, len * 0.95, 0.45 + m.droop, 0.35, c0, c1, 4);
    mb.leaf(tip, yaw + 0.35, 0.5 - m.droop * 0.3, len * 0.95, len * 0.9, 0.45 + m.droop, 0.35, c0, c1, 4);
    if (g.flowering && f > 0.4) {
      flower(ctx, add(tip, v3(Math.cos(yaw + 1) * 0.012, 0.008, Math.sin(yaw + 1) * 0.012)), 0.012 * look.scale,
        [0.98, 0.85, 0.15], [0.85, 0.6, 0.1]);
    }
    if (g.fruiting && k > 0 && k % 2 === 0) {
      const cl = (0.02 + 0.085 * g.ripe) * g.size;
      const cr = (0.0035 + 0.0095 * g.ripe) * g.size;
      const a = yaw + 2.2;
      const from = add(node, v3(Math.cos(a) * 0.02, -0.004, Math.sin(a) * 0.02));
      let skin: Rgb = [0.1, 0.3, 0.1];
      let end: Rgb = [0.4, 0.58, 0.22];
      if (g.stage === Stage.Overripe) {
        skin = mix(skin, [0.8, 0.66, 0.14], 0.7);
        end = mix(end, [0.9, 0.76, 0.2], 0.7);
      }
      if (m.dead) {
        skin = tint(skin, m);
        end = tint(end, m);
      }
      mb.rod(node, from, 0.0009, 0.0009, 4, stem, stem);
      mb.frustum(from, v3(0, -1, 0), cl, cr, cr * 0.8, 8, skin, end, true, false);
      mb.ellipsoid(add(from, v3(0, -cl, 0)), v3(cr * 0.8, cr * 0.8, cr * 0.8), 6, 3, end, end); // the rounded blossom end
    }
  }
}

// A crown of big silvery leaves on long stalks, big yellow flowers and dark green fruit lying on the soil.
export function zucchini(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const n = 5 + Math.trunc(4 * g.t);
  const stem = tint(pal.stem, m);
  const crown = v3(0, 0.02, 0);
  for (let i = 0; i < n; i++) {
    const jitter = rng.range(-0.2, 0.2);
    const yaw = i * GOLDEN + jitter;
    const scatter = rng.range(0.85, 1.1);
    const reach = (0.03 + 0.07 * g.t) * g.size * scatter;
    const rise = (0.04 + 0.09 * g.t) * g.size * (1 - 0.4 * m.droop);
    const tip = add(crown, v3(Math.cos(yaw) * reach, rise, Math.sin(yaw) * reach));
    mb.rod(crown, tip, 0.0032, 0.002, 5, stem, stem);
    const len = (0.05 + 0.045 * g.t) * g.size * scatter;
    const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.15), m);
    const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.7), m);
    for (let k = -1; k <= 1; k++) {
      mb.leaf(tip, yaw + k * 0.7, 0.5 - m.droop * 0.3, len, len * 0.8, 0.45 + m.droop, 0.35, c0, c1, 4);
    }
  }
  if (g.flowering) {
    for (let i = 0; i < 2; i++) {
      const a = i * 3.1 + 0.6;
      flower(ctx, v3(Math.cos(a) * 0.035, 0.055, Math.sin(a) * 0.035), 0.02 * look.scale, [0.98, 0.8, 0.1], [0.88, 0.6, 0.08]);
    }
  }
  if (g.fruiting) {
    const fl = (0.02 + 0.11 * g.ripe) * g.size;
    const fr = (0.005 + 0.017 * g.ripe) * g.size;
    let skin: Rgb = [0.08, 0.26, 0.1];
    let end: Rgb = [0.22, 0.46, 0.16];
    if (g.stage === Stage.Overripe) {
      skin = mix(skin, [0.55, 0.58, 0.25], 0.7);
      end = mix(end, [0.7, 0.66, 0.3], 0.7);
    }
    if (m.dead) {
      skin = tint(skin, m);
      end = tint(end, m);
    }
    for (let i = 0; i < 2; i++) {
      const a = i * 2.4 + 0.7;
      const dir = v3(Math.cos(a), 0, Math.sin(a));
      const base = add(scale(dir, 0.012), v3(0, fr + 0.004, 0));
      mb.frustum(base, dir, fl, fr, fr * 0.8, 8, skin, end, true, true);
      mb.ellipsoid(add(base, scale(dir, fl + fr * 0.2)), v3(fr * 0.6, fr * 0.6, fr * 0.6), 6, 4, tint([0.92, 0.78, 0.15], m), tint([0.7, 0.55, 0.1], m));
    }
  }
}

// A low rosette of three-leaflet leaves, white flowers on stalks and red berries hanging over the edge.
export function strawberry(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const n = 5 + Math.trunc(4 * g.t);
  const stem = tint(pal.stem, m);
  const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.15), m);
  const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.75), m);
  for (let i = 0; i < n; i++) {
    const jitter = rng.range(-0.2, 0.2);
    const yaw = i * GOLDEN + jitter;
    const scatter = rng.range(0.85, 1.1);
    const pl = (0.025 + 0.04 * g.t) * g.size * scatter;
    const base = v3(0, 0.004, 0);
    const top = add(base, v3(Math.cos(yaw) * pl * 0.7, pl * 0.8, Math.sin(yaw) * pl * 0.7));
    mb.rod(base, top, 0.0013, 0.0009, 4, stem, stem);
    const len = (0.03 + 0.025 * g.t) * g.size * scatter;
    for (let k = -1; k <= 1; k++) {
      const leafScale = k === 0 ? 1 : 0.88;
      mb.leaf(top, yaw + k * 0.75, 0.55 - m.droop * 0.3, len * leafScale, len * leafScale * 0.8, 0.35 + m.droop, 0.3, c0, c1, 3);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + 0.5;
    const reach = (0.045 + 0.03 * g.t) * g.size;
    if (g.flowering) {
      const at = v3(Math.cos(a) * reach * 0.8, 0.045 * g.size, Math.sin(a) * reach * 0.8);
      mb.rod(v3(0, 0.004, 0), at, 0.0009, 0.0007, 4, stem, stem);
      flower(ctx, add(at, v3(0, 0.003, 0)), 0.009 * look.scale, [0.97, 0.97, 0.94], [0.95, 0.8, 0.18]);
    }
    if (g.fruiting) {
      const br = (0.004 + 0.01 * g.ripe) * g.size;
      const at = v3(Math.cos(a) * reach, 0.03 * g.size + br, Math.sin(a) * reach);
      mb.rod(v3(0, 0.004, 0), add(at, v3(0, br * 0.8, 0)), 0.0009, 0.0007, 4, stem, stem);
      let berry: Rgb = g.ripe < 0.4
        ? mix([0.58, 0.72, 0.38], [0.94, 0.88, 0.74], g.ripe * 2.5)
        : mix([0.94, 0.88, 0.74], [0.86, 0.1, 0.14], (g.ripe - 0.4) / 0.6);
      if (g.stage === Stage.Overripe) berry = mix(berry, [0.4, 0.05, 0.08], 0.6);
      if (m.dead) berry = tint(berry, m);
      mb.ellipsoid(at, v3(br * 0.95, br * 1.2, br * 0.95), 8, 6, berry, mix(berry, [0.35, 0.04, 0.06], 0.3));
      const calyx = tint([0.22, 0.5, 0.18], m);
      for (let k = 0; k < 4; k++) {
        mb.leaf(add(at, v3(0, br * 1.1, 0)), k * 1.5708 + a, 0.25, br * 1.1, br * 0.55, 0.2, 0.2, calyx, calyx, 2);
      }
    }
  }
}

// ---- the stalks: the cereals, maize, the sunflower and quinoa ------------------------------------------------------------------

// The four small-grain cereals share one body: a tuft of tillers, each a straw with long narrow blades, and a head at the top once the plant
// has headed. They differ in size, in how many tillers and how the blades hang, and in the head: wheat's close ear, barley's ear with its long
// awns, the oats' loose drooping panicle and the rice's arched panicle of heavy grains.
export type Cereal = 'wheat' | 'barley' | 'oats' | 'rice';

export function grain(ctx: Ctx, traits: SpeciesTraits, cereal: Cereal): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const blades = aged(m, look, 0.8, 0.7);
  const headed = g.flowering || g.fruiting;
  const rice = cereal === 'rice';
  const barley = cereal === 'barley';
  const full = cereal === 'oats' ? 0.44 : cereal === 'wheat' ? 0.42 : 0.4; // the height of a mature tiller
  const tillers = (rice ? 5 : 4) + Math.trunc((rice ? 4 : 3) * g.t);
  const ripe = g.fruiting ? g.ripe : 0;
  const headSize = 0.6 + 0.4 * smooth(traits.flowerStart, 1, look.progress);
  const straw = tint(mix(pal.stem, [0.84, 0.72, 0.36], smooth(0.8, 1, look.progress) * 0.85), m);
  const green: Rgb = [0.5, 0.66, 0.28];
  let gold: Rgb = [0.88, 0.72, 0.3];
  if (barley) gold = [0.9, 0.76, 0.34];
  if (cereal === 'oats') gold = [0.86, 0.76, 0.44];
  if (rice) gold = [0.92, 0.8, 0.32];
  let seed = mix(green, gold, ripe);
  if (g.stage === Stage.Overripe) seed = mix(seed, [0.62, 0.46, 0.2], 0.55);
  seed = tint(seed, m);
  const awn = tint(mix([0.56, 0.68, 0.34], [0.9, 0.8, 0.48], ripe), m);

  for (let i = 0; i < tillers; i++) {
    const jitter = rng.range(0, 0.5);
    const rad = rng.range(0.004, 0.016);
    const lean = rng.range(0.05, rice ? 0.3 : 0.18);
    const scatter = rng.range(0.82, 1);
    const yaw = i * GOLDEN + jitter;
    const h = (0.05 + (full - 0.05) * g.t) * g.size * scatter;
    const dir = v3(Math.cos(yaw), 0, Math.sin(yaw));
    const perp = v3(-Math.sin(yaw), 0, Math.cos(yaw));
    const base = scale(dir, rad);
    const top = add(add(base, scale(dir, h * lean)), v3(0, h, 0));
    bentRod(mb, base, top, scale(dir, h * lean * 0.12), 0.0022, 0.0013, 5, straw);

    const count = 2 + Math.trunc(2 * g.t);
    for (let k = 0; k < count; k++) {
      const f = 0.12 + (0.52 * k) / count;
      const turn = rng.range(-0.4, 0.4);
      const by = yaw + (k % 2 === 0 ? 0 : 3.14159) + turn;
      const len = full * 0.58 * (0.35 + 0.65 * g.t) * (1 - 0.35 * f) * scatter;
      const at = add(base, scale(sub(top, base), f));
      const pitch = (rice ? 0.95 : 1.05) - blades.droop * 0.3;
      const bend = (rice ? 1.1 : 0.9) + blades.droop;
      const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.15 + 0.2 * f), blades);
      const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.7), blades);
      mb.leaf(at, by, pitch, len, len * 0.085, bend, 0.35, c0, c1, 4);
    }

    if (!headed) continue;
    const hs = headSize * look.scale * m.size;
    if (cereal === 'wheat' || barley) {
      const el = (barley ? 0.07 : 0.06) * hs;
      const spikelets = barley ? 10 : 9;
      const sag = barley ? 0.6 * ripe * el : 0; // a ripe barley ear bows over
      for (let s = 0; s < spikelets; s++) {
        const u = s / spikelets;
        const side = s % 2 === 0 ? 1 : -1;
        const at = add(add(add(top, v3(0, el * u, 0)), scale(dir, sag * u * u)), scale(perp, side * 0.0038 * hs));
        mb.ellipsoid(at, v3(0.0034 * hs, 0.0072 * hs, 0.0027 * hs), 6, 4, seed, mix(seed, [0.3, 0.36, 0.14], 0.25));
        const tip = add(at, v3(0, 0.006 * hs, 0));
        if (barley) {
          mb.rod(tip, add(add(add(tip, v3(0, 0.05 * hs, 0)), scale(perp, side * 0.012 * hs)), scale(dir, sag * 0.4)), 0.0005, 0.0002, 3, awn, awn);
        } else {
          mb.rod(tip, add(add(tip, v3(0, 0.014 * hs, 0)), scale(perp, side * 0.004 * hs)), 0.0004, 0.0002, 3, awn, awn);
        }
      }
    } else if (cereal === 'oats') {
      for (let b = 0; b < 6; b++) {
        const a = yaw + b * 1.0472;
        const out = v3(Math.cos(a), 0, Math.sin(a));
        const reach = (0.022 + 0.014 * (b % 2)) * hs;
        const end = add(add(top, scale(out, reach)), v3(0, -0.012 * hs, 0));
        bentRod(mb, top, end, v3(0, 0.006 * hs, 0), 0.0007, 0.0004, 3, awn);
        mb.ellipsoid(add(end, v3(0, -0.0055 * hs, 0)), v3(0.0028 * hs, 0.0078 * hs, 0.0028 * hs), 6, 4, seed, mix(seed, [0.3, 0.36, 0.14], 0.2));
        const mid = add(add(top, scale(out, reach * 0.55)), v3(0, -0.003 * hs, 0));
        mb.ellipsoid(add(mid, v3(0, -0.0055 * hs, 0)), v3(0.0025 * hs, 0.0068 * hs, 0.0025 * hs), 6, 4, seed, mix(seed, [0.3, 0.36, 0.14], 0.2));
      }
    } else {
      let prev = top;
      for (let s = 1; s <= 10; s++) {
        const u = s / 10;
        const arch = 0.03 * Math.sin(u * 2.2) - 0.05 * u * u * (0.4 + 0.6 * ripe);
        const at = add(add(top, scale(dir, 0.062 * hs * u)), v3(0, arch * hs, 0));
        mb.rod(prev, at, 0.0008, 0.0007, 3, straw, straw);
        const side = s % 2 === 0 ? 1 : -1;
        const grainAt = add(add(at, scale(perp, side * 0.0038 * hs)), v3(0, -0.003 * hs, 0));
        mb.ellipsoid(grainAt, v3(0.0034 * hs, 0.0074 * hs, 0.0025 * hs), 5, 3, seed, mix(seed, [0.3, 0.36, 0.14], 0.25));
        prev = at;
      }
    }
  }
}

// One thick straw with long arching blades, a branched tassel at the top and cobs wrapped in husk about half way up.
export function maize(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const blades = aged(m, look, 0.82, 0.8);
  const headed = g.flowering || g.fruiting;
  const h = (0.05 + 0.38 * g.t) * g.size;
  const stem = tint(mix(pal.stem, [0.78, 0.68, 0.34], smooth(0.85, 1, look.progress) * 0.7), m);
  const leanA = rng.range(0, 6.28);
  const lean = rng.range(0, 0.04);
  const yaw0 = rng.range(0, 6.28);
  const top = v3(Math.cos(leanA) * lean * h, h, Math.sin(leanA) * lean * h);
  mb.rod(v3(0, 0, 0), top, 0.007, 0.0044, 7, stem, stem);
  const n = 6 + Math.trunc(6 * g.t);
  for (let k = 0; k < n; k++) {
    const f = 0.08 + (0.8 * k) / (n - 1);
    const turn = rng.range(-0.25, 0.25);
    const yaw = yaw0 + k * 3.14159 + turn;
    const len = (0.09 + 0.16 * g.t) * g.size * (1 - 0.55 * Math.abs(f - 0.45));
    const at = scale(top, f);
    const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.15), blades);
    const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.75), blades);
    mb.leaf(at, yaw, 0.95 - blades.droop * 0.3, len, len * 0.2, 0.85 + blades.droop, 0.3, c0, c1, 5);
  }
  if (!headed) return;
  // the tassel: a spike with branches fanning out, pale yellow
  const tassel = tint(mix([0.74, 0.74, 0.38], [0.8, 0.66, 0.34], g.ripe), m);
  mb.rod(top, add(top, v3(0, 0.05 * g.size, 0)), 0.0016, 0.0008, 4, tassel, tassel);
  for (let b = 0; b < 7; b++) {
    const a = yaw0 + b * 0.8976;
    const from = add(top, v3(0, 0.01 * g.size, 0));
    const to = add(from, v3(Math.cos(a) * 0.044 * g.size, 0.034 * g.size, Math.sin(a) * 0.044 * g.size));
    bentRod(mb, from, to, v3(0, 0.01 * g.size, 0), 0.0011, 0.0005, 3, tassel);
  }
  if (!g.fruiting) return;
  // the cobs: a husk that swells and, as it ripens, turns paper pale, with a tuft of silk at the tip
  for (let c = 0; c < 2; c++) {
    const f = c === 0 ? 0.46 : 0.3;
    const a = yaw0 + 1.57 + c * 2.9;
    const out = v3(Math.cos(a), 0, Math.sin(a));
    const at = add(scale(top, f), scale(out, 0.005));
    const axis = normalized(add(scale(out, 0.35), v3(0, 1, 0)));
    const cl = (0.03 + 0.095 * g.ripe) * g.size * (c === 0 ? 1 : 0.8);
    const cr = (0.007 + 0.012 * g.ripe) * g.size;
    let husk = mix([0.34, 0.58, 0.22], [0.72, 0.68, 0.4], smooth(0.7, 1, g.ripe));
    if (g.stage === Stage.Overripe) husk = mix(husk, [0.62, 0.5, 0.3], 0.6);
    husk = tint(husk, m);
    mb.frustum(at, axis, cl, cr, cr * 0.45, 8, husk, mix(husk, [0.8, 0.76, 0.5], 0.3), true, true);
    const silk = tint(mix([0.86, 0.9, 0.66], [0.5, 0.32, 0.16], smooth(0.4, 1, g.ripe)), m);
    const tip = add(at, scale(axis, cl));
    for (let s = 0; s < 4; s++) {
      const sa = s * 1.5708 + a;
      mb.rod(tip, add(tip, v3(Math.cos(sa) * 0.01, 0.018 * g.size, Math.sin(sa) * 0.01)), 0.0007, 0.0003, 3, silk, silk);
    }
  }
}

// A thick straight stem, big heart-shaped leaves and a head: a round dark disc ringed with yellow petals that faces the light and then,
// once the seeds are heavy, bows over, the petals gone.
export function sunflower(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.8, 0.8);
  const headed = g.flowering || g.fruiting;
  const h = (0.06 + 0.38 * g.t) * g.size;
  const stem = tint(pal.stem, m);
  const leanA = rng.range(0, 6.28);
  const lean = rng.range(0, 0.06);
  const yaw0 = rng.range(0, 6.28);
  const dir = v3(Math.cos(leanA), 0, Math.sin(leanA));
  const top = add(scale(dir, lean * h), v3(0, h, 0));
  mb.rod(v3(0, 0, 0), top, 0.0078, 0.005, 7, stem, stem);
  const n = 5 + Math.trunc(5 * g.t);
  for (let k = 0; k < n; k++) {
    const f = 0.1 + (0.7 * k) / (n - 1);
    const turn = rng.range(-0.2, 0.2);
    const yaw = yaw0 + k * GOLDEN + turn;
    const len = (0.05 + 0.06 * g.t) * g.size * (1.15 - 0.55 * f);
    const pl = len * 0.45;
    const at = scale(top, f);
    const tip = add(at, v3(Math.cos(yaw) * pl, pl * (0.45 - foliage.droop * 0.3), Math.sin(yaw) * pl));
    mb.rod(at, tip, 0.002, 0.0013, 4, stem, stem);
    const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.15), foliage);
    const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.7), foliage);
    mb.leaf(tip, yaw, 0.55 - foliage.droop * 0.3, len, len * 0.85, 0.55 + foliage.droop, 0.3, c0, c1, 4);
  }
  if (!headed) return;
  const tilt = g.fruiting ? 0.15 + 1.3 * g.ripe : 0.15;
  const dr = (0.016 + 0.036 * smooth(traits.flowerStart, traits.fruitStart + 0.1, look.progress)) * g.size;
  const face = normalized(add(scale(dir, tilt), v3(0, 1, 0)));
  const ref = Math.abs(face[1]) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0);
  const u = normalized(cross(face, ref));
  const w = normalized(cross(face, u));
  const centre = add(top, scale(face, 0.004));
  const back = tint([0.34, 0.48, 0.2], m);
  const disc = tint(mix([0.4, 0.26, 0.1], [0.2, 0.13, 0.08], g.ripe), m);
  const inner = tint(mix([0.5, 0.36, 0.14], [0.62, 0.52, 0.34], g.ripe), m);
  mb.frustum(sub(centre, scale(face, 0.01)), face, 0.01, dr * 0.5, dr, 14, back, disc, true, true);
  mb.frustum(centre, face, 0.003, dr * 0.55, dr * 0.5, 12, inner, inner, false, true);
  if (g.ripe < 0.6) { // the ray petals, until the head is heavy
    const p0 = tint([0.98, 0.8, 0.1], m);
    const p1 = tint([0.96, 0.64, 0.08], m);
    for (let ring = 0; ring < 2; ring++) {
      for (let j = 0; j < 14; j++) {
        const b = (6.28318 * (j + 0.5 * ring)) / 14;
        const pd = add(scale(u, Math.cos(b)), scale(w, Math.sin(b)));
        const yaw = Math.atan2(pd[2], pd[0]);
        const pitch = Math.asin(Math.max(-1, Math.min(1, pd[1])));
        const pl = dr * (ring === 0 ? 0.95 : 0.8);
        mb.leaf(add(centre, scale(pd, dr * 0.9)), yaw, pitch, pl, pl * 0.36, 0.1, 0.1, p0, p1, 2);
      }
    }
  }
}

// A single stem with broad triangular "goosefoot" leaves and, once it heads, a dense plume of small seed clusters that turns from green to
// cream, pink or gold.
export function quinoa(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.82, 0.75);
  const headed = g.flowering || g.fruiting;
  const h = (0.05 + 0.32 * g.t) * g.size;
  const stem = tint(pal.stem, m);
  const leanA = rng.range(0, 6.28);
  const lean = rng.range(0, 0.05);
  const yaw0 = rng.range(0, 6.28);
  const top = v3(Math.cos(leanA) * lean * h, h, Math.sin(leanA) * lean * h);
  mb.rod(v3(0, 0, 0), top, 0.005, 0.0028, 6, stem, stem);
  const n = 8 + Math.trunc(8 * g.t);
  for (let k = 0; k < n; k++) {
    const f = 0.08 + (0.84 * k) / (n - 1);
    const turn = rng.range(-0.2, 0.2);
    const yaw = yaw0 + k * GOLDEN + turn;
    const len = (0.036 + 0.046 * g.t) * g.size * (1.15 - 0.65 * f);
    const pl = len * 0.5;
    const at = scale(top, f);
    const tip = add(at, v3(Math.cos(yaw) * pl, pl * (0.35 - foliage.droop * 0.25), Math.sin(yaw) * pl));
    mb.rod(at, tip, 0.0014, 0.0009, 4, stem, stem);
    const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.15), foliage);
    const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.75), foliage);
    mb.leaf(tip, yaw, 0.6 - foliage.droop * 0.3, len, len * 0.95, 0.45 + foliage.droop, 0.2, c0, c1, 3);
  }
  if (!headed) return;
  const hs = (0.75 + 0.25 * smooth(traits.flowerStart, 1, look.progress)) * look.scale * m.size;
  const green: Rgb = [0.52, 0.68, 0.3];
  const cream: Rgb = [0.92, 0.84, 0.54];
  const rose: Rgb = [0.86, 0.42, 0.4];
  const branch = tint(mix(pal.stem, [0.8, 0.66, 0.4], g.ripe), m);
  mb.rod(top, add(top, v3(0, 0.07 * hs, 0)), 0.0024, 0.0014, 4, branch, branch);
  for (let b = 0; b < 9; b++) {
    const u = b / 9;
    const a = yaw0 + b * GOLDEN;
    const from = add(top, v3(0, 0.07 * hs * u, 0));
    const to = add(from, v3(Math.cos(a) * 0.03 * hs * (1.1 - u), 0.02 * hs, Math.sin(a) * 0.03 * hs * (1.1 - u)));
    mb.rod(from, to, 0.0011, 0.0006, 3, branch, branch);
    let cluster = mix(green, b % 3 === 1 ? rose : cream, g.ripe);
    if (g.stage === Stage.Overripe) cluster = mix(cluster, [0.66, 0.5, 0.28], 0.5);
    cluster = tint(cluster, m);
    const r = 0.0072 * hs;
    mb.ellipsoid(add(to, v3(0, r * 0.6, 0)), v3(r, r * 1.2, r), 6, 4, cluster, mix(cluster, [0.3, 0.36, 0.14], 0.25));
  }
  mb.ellipsoid(add(top, v3(0, 0.078 * hs, 0)), v3(0.0095 * hs, 0.016 * hs, 0.0095 * hs), 6, 4,
    tint(mix(green, cream, g.ripe), m), tint(mix([0.34, 0.46, 0.2], [0.8, 0.68, 0.4], g.ripe), m));
}

// ---- the legumes -----------------------------------------------------------------------------------------------------------------

// How a pod looks from setting to ripe: green while it fills, then straw to brown as it dries. `dry` is how far it dries by the time it is
// ready, 1 for a pulse that is harvested dry, less for one eaten green.
function podColour(g: Grow, m: Mood, green: Rgb, dried: Rgb, dry: number): Rgb {
  let c = mix(green, dried, smooth(0.6, 1, g.ripe) * dry);
  if (g.stage === Stage.Overripe) c = mix(c, [0.46, 0.34, 0.2], 0.55);
  return tint(c, m);
}

// Lentil: slender stems of many small feathery leaves, tiny pale flowers and small flat pods.
export function lentil(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.84, 0.8);
  const height = (0.06 + 0.22 * g.t) * g.size;
  const nodes = 5 + Math.trunc(3 * g.t);
  const stem = tint(pal.stem, m);
  for (let s = 0; s < 4; s++) {
    const jitter = rng.range(0, 0.6);
    const leanYaw = s * 1.5708 + jitter;
    const lean = rng.range(0.2, 0.45);
    const scatter = rng.range(0.8, 1);
    const h = height * scatter;
    const dir = v3(Math.cos(leanYaw), 0, Math.sin(leanYaw));
    const top = add(scale(dir, h * lean), v3(0, h, 0));
    bentRod(mb, v3(0, 0, 0), top, scale(dir, h * 0.06), 0.0016, 0.0008, 4, stem);
    for (let k = 0; k < nodes; k++) {
      const f = lerp(0.2, 0.97, k / Math.max(1, nodes - 1));
      const node = scale(top, f);
      const turn = rng.range(-0.3, 0.3);
      const yaw = (k + s * 2) * GOLDEN + turn;
      const length = 0.04 * (0.4 + 0.6 * g.t) * g.size * (1.1 - 0.4 * f);
      pinnateLeaf(ctx, node, yaw, length, 4, 0.017 * (0.5 + 0.5 * g.t) * g.size, 0.45, foliage, f, 2);
      if (g.flowering && f > 0.4) {
        flower(ctx, add(node, v3(Math.cos(yaw + 0.8) * 0.008, 0.006, Math.sin(yaw + 0.8) * 0.008)), 0.0065 * look.scale,
          [0.82, 0.8, 0.96], [0.62, 0.55, 0.8]);
      }
      if (g.fruiting && f > 0.35 && k % 2 === 0) {
        const pl = (0.005 + 0.009 * g.ripe) * g.size;
        const pod = podColour(g, m, [0.58, 0.74, 0.36], [0.72, 0.58, 0.34], 1);
        const at = add(node, v3(Math.cos(yaw + 2) * 0.008, -0.005 - pl, Math.sin(yaw + 2) * 0.008));
        mb.rod(node, add(at, v3(0, pl, 0)), 0.0006, 0.0006, 3, stem, stem);
        mb.ellipsoid(at, v3(pl * 0.55, pl, pl * 0.3), 6, 4, pod, mix(pod, [0.25, 0.2, 0.1], 0.2));
      }
    }
  }
}

// Chickpea: a bushy plant of many small grey-green leaflets, pale flowers and fat inflated pods hanging singly.
export function chickpea(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.84, 0.8);
  const height = (0.06 + 0.3 * g.t) * g.size;
  const nodes = 4 + Math.trunc(4 * g.t);
  const stem = tint(pal.stem, m);
  for (let s = 0; s < 4; s++) {
    const jitter = rng.range(0, 0.8);
    const leanYaw = s * 1.5708 + jitter;
    const lean = rng.range(0.15, 0.4);
    const scatter = rng.range(0.75, 1);
    const h = height * scatter;
    const dir = v3(Math.cos(leanYaw), 0, Math.sin(leanYaw));
    const top = add(scale(dir, h * lean), v3(0, h, 0));
    bentRod(mb, v3(0, 0, 0), top, scale(dir, h * 0.05), 0.0024, 0.0011, 4, stem);
    for (let k = 0; k < nodes; k++) {
      const f = lerp(0.25, 0.97, k / Math.max(1, nodes - 1));
      const node = scale(top, f);
      const turn = rng.range(-0.3, 0.3);
      const yaw = (k + s * 2) * GOLDEN + turn;
      const length = 0.042 * (0.4 + 0.6 * g.t) * g.size * (1.1 - 0.4 * f);
      pinnateLeaf(ctx, node, yaw, length, 4, 0.014 * (0.5 + 0.5 * g.t) * g.size, 0.75, foliage, f, 2);
      if (g.flowering && f > 0.4) {
        flower(ctx, add(node, v3(Math.cos(yaw + 0.8) * 0.008, 0.006, Math.sin(yaw + 0.8) * 0.008)), 0.0075 * look.scale,
          [0.94, 0.92, 0.98], [0.7, 0.6, 0.82]);
      }
      if (g.fruiting && f > 0.35 && k % 2 === 1) {
        const pr = (0.004 + 0.0058 * g.ripe) * g.size;
        const pod = podColour(g, m, [0.56, 0.72, 0.36], [0.78, 0.64, 0.38], 1);
        const at = add(node, v3(Math.cos(yaw + 2) * 0.01, -pr * 1.5 - 0.005, Math.sin(yaw + 2) * 0.01));
        mb.rod(node, add(at, v3(0, pr * 1.3, 0)), 0.0007, 0.0007, 3, stem, stem);
        mb.ellipsoid(at, v3(pr * 0.85, pr * 1.3, pr * 0.85), 6, 4, pod, mix(pod, [0.25, 0.2, 0.1], 0.2));
      }
    }
  }
}

// Soybean: one upright stem with broad three-part leaves, small flowers in the leaf joints and short fuzzy pods in clusters. The leaves go
// yellow and drop as the pods ripen.
export function soybean(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.76, 0.95);
  const h = (0.06 + 0.28 * g.t) * g.size;
  const nodes = 6 + Math.trunc(5 * g.t);
  const stem = tint(pal.stem, m);
  const leanA = rng.range(0, 6.28);
  const lean = rng.range(0, 0.05);
  const yaw0 = rng.range(0, 6.28);
  const top = v3(Math.cos(leanA) * lean * h, h, Math.sin(leanA) * lean * h);
  mb.rod(v3(0, 0, 0), top, 0.0044, 0.0024, 6, stem, stem);
  for (let k = 0; k < nodes; k++) {
    const f = lerp(0.16, 0.97, k / Math.max(1, nodes - 1));
    const node = scale(top, f);
    const turn = rng.range(-0.2, 0.2);
    const yaw = yaw0 + k * 2.2 + turn;
    const petiole = 0.044 * (0.4 + 0.6 * g.t) * g.size * (1.1 - 0.5 * f);
    const leaflet = 0.058 * (0.4 + 0.6 * g.t) * g.size * (1.1 - 0.45 * f);
    trifoliate(ctx, node, yaw, petiole, leaflet, 0.8, 0.55, foliage, f, 3);
    trifoliate(ctx, node, yaw + 3.14159, petiole, leaflet, 0.8, 0.55, foliage, f, 3);
    if (g.flowering && f > 0.35) {
      flower(ctx, add(node, v3(Math.cos(yaw + 1.5) * 0.008, 0.004, Math.sin(yaw + 1.5) * 0.008)), 0.0065 * look.scale,
        [0.94, 0.9, 0.98], [0.62, 0.45, 0.78]);
    }
    if (g.fruiting && f > 0.3 && k % 2 === 0) {
      const pod = podColour(g, m, [0.4, 0.56, 0.24], [0.74, 0.62, 0.4], 1);
      const pl = (0.012 + 0.03 * g.ripe) * g.size;
      for (let c = 0; c < 3; c++) {
        const a = yaw + 1.6 + c * 0.55;
        const out = v3(Math.cos(a), 0, Math.sin(a));
        const from = add(node, scale(out, 0.004));
        const to = add(add(from, scale(out, pl * 0.55)), v3(0, -pl * 0.8, 0));
        mb.rod(from, to, 0.005, 0.0044, 5, pod, pod, true);
      }
    }
  }
}

// Common bean: a bush of broad three-part leaves, white flowers and long slim pods that hang down from the stems.
export function bean(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.82, 0.85);
  const height = (0.06 + 0.26 * g.t) * g.size;
  const nodes = 4 + Math.trunc(4 * g.t);
  const stem = tint(pal.stem, m);
  for (let s = 0; s < 3; s++) {
    const jitter = rng.range(0, 0.8);
    const leanYaw = s * 2.094 + jitter;
    const lean = rng.range(0.1, 0.35);
    const scatter = rng.range(0.75, 1);
    const h = height * scatter;
    const dir = v3(Math.cos(leanYaw), 0, Math.sin(leanYaw));
    const top = add(scale(dir, h * lean), v3(0, h, 0));
    bentRod(mb, v3(0, 0, 0), top, scale(dir, h * 0.05), 0.003, 0.0016, 5, stem);
    for (let k = 0; k < nodes; k++) {
      const f = lerp(0.22, 0.97, k / Math.max(1, nodes - 1));
      const node = scale(top, f);
      const turn = rng.range(-0.25, 0.25);
      const yaw = (k + s * 2) * GOLDEN + turn;
      const petiole = 0.036 * (0.4 + 0.6 * g.t) * g.size * (1.1 - 0.4 * f);
      const leaflet = 0.05 * (0.4 + 0.6 * g.t) * g.size * (1.1 - 0.4 * f);
      trifoliate(ctx, node, yaw, petiole, leaflet, 0.88, 0.5, foliage, f, 3);
      if (g.flowering && f > 0.35) {
        flower(ctx, add(node, v3(Math.cos(yaw + 1.4) * 0.008, 0.005, Math.sin(yaw + 1.4) * 0.008)), 0.0075 * look.scale,
          [0.97, 0.95, 0.96], [0.86, 0.7, 0.84]);
      }
      if (g.fruiting && f > 0.25 && k % 2 === 1) {
        const pod = podColour(g, m, [0.26, 0.52, 0.16], [0.8, 0.72, 0.44], 0.8);
        const pl = (0.015 + 0.085 * g.ripe) * g.size;
        const a = yaw + 2;
        const out = v3(Math.cos(a), 0, Math.sin(a));
        const from = add(node, scale(out, 0.012));
        const to = add(add(from, scale(out, pl * 0.2)), v3(0, -pl, 0));
        bentRod(mb, from, to, scale(out, pl * 0.1), 0.0036, 0.0018, 5, pod);
      }
    }
  }
}

// Pea: climbing vines with leaves of a few round leaflets, curling tendrils, white flowers and plump pods.
export function pea(ctx: Ctx, traits: SpeciesTraits): void {
  const { mb, look, pal, m, rng } = ctx;
  const g = growOf(ctx, traits);
  const foliage = aged(m, look, 0.84, 0.8);
  const nodes = 5 + Math.trunc(5 * g.t);
  const stem = tint(pal.stem, m);
  for (let s = 0; s < 2; s++) {
    const h = (0.06 + 0.4 * g.t) * g.size * (s === 0 ? 1 : 0.72);
    const leanA = rng.range(0, 6.28);
    const lean = rng.range(0.05, 0.14);
    const yaw0 = rng.range(0, 6.28);
    const leanDir = v3(Math.cos(leanA), 0, Math.sin(leanA));
    const top = add(scale(leanDir, lean * h), v3(0, h, 0));
    bentRod(mb, v3(0, 0, 0), top, scale(leanDir, h * 0.04), 0.0032, 0.0014, 5, stem);
    for (let k = 0; k < nodes; k++) {
      const f = lerp(0.15, 0.97, k / Math.max(1, nodes - 1));
      const node = scale(top, f);
      const turn = rng.range(-0.2, 0.2);
      const yaw = yaw0 + k * 3.14159 + turn;
      const length = 0.04 * (0.4 + 0.6 * g.t) * g.size;
      pinnateLeaf(ctx, node, yaw, length, 2, 0.032 * (0.5 + 0.5 * g.t) * g.size, 0.8, foliage, f, 3);
      const c0 = tint(mix(pal.leafBase, pal.leafTip, 0.2), foliage);
      const c1 = tint(mix(pal.leafBase, pal.leafTip, 0.6), foliage);
      mb.leaf(node, yaw + 1.6, 0.9, 0.022 * g.size, 0.014 * g.size, 0.3, 0.2, c0, c1, 2); // the stipule
      if (k % 3 === 2) { // a tendril
        const from = add(node, v3(Math.cos(yaw + 1.5) * 0.004, 0.004, Math.sin(yaw + 1.5) * 0.004));
        const to = add(from, v3(Math.cos(yaw + 1.5) * 0.022, 0.016 * g.size, Math.sin(yaw + 1.5) * 0.022));
        bentRod(mb, from, to, v3(0, 0.008, 0), 0.0007, 0.0003, 3, stem);
      }
      if (g.flowering && f > 0.4) {
        flower(ctx, add(node, v3(Math.cos(yaw + 1.4) * 0.01, 0.006, Math.sin(yaw + 1.4) * 0.01)), 0.0085 * look.scale,
          [0.97, 0.96, 0.98], [0.9, 0.86, 0.7]);
      }
      if (g.fruiting && f > 0.3 && k % 2 === 0) {
        const pod = podColour(g, m, [0.36, 0.62, 0.2], [0.72, 0.66, 0.36], 0.5);
        const pl = (0.014 + 0.058 * g.ripe) * g.size;
        const a = yaw + 2.2;
        const out = v3(Math.cos(a), 0, Math.sin(a));
        const from = add(node, scale(out, 0.008));
        const to = add(add(from, scale(out, pl * 0.75)), v3(0, -pl * 0.45, 0));
        bentRod(mb, from, to, v3(0, pl * 0.12, 0), 0.0058, 0.005, 6, pod);
        mb.ellipsoid(to, v3(0.005, 0.005, 0.005), 6, 3, pod, pod);
      }
    }
  }
}

export type Recipe = (ctx: Ctx, traits: SpeciesTraits) => void;

// The drawing of each crop added after the first four (the desktop's build_plant switches on the species id; a crop without an entry here
// is drawn as a bush, by its kind, as there).
export const RECIPES: Partial<Record<SpeciesKey, Recipe>> = {
  lentil,
  quinoa,
  chickpea,
  soybean,
  wheat: (ctx, traits) => grain(ctx, traits, 'wheat'),
  rice: (ctx, traits) => grain(ctx, traits, 'rice'),
  maize,
  barley: (ctx, traits) => grain(ctx, traits, 'barley'),
  oats: (ctx, traits) => grain(ctx, traits, 'oats'),
  bean,
  pea,
  peanut,
  sweet_potato: sweetPotato,
  sunflower,
  carrot,
  beet,
  onion,
  cabbage,
  broccoli,
  pepper,
  cucumber,
  zucchini,
  spinach,
  kale,
  strawberry,
};
