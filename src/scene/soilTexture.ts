// The Martian soil, drawn once in the browser: a few octaves of value noise that wraps at its edges, so the tiles join up, coloured
// from dark through base to highlight (the desktop game's "soil" skin colours).

type Rgb255 = readonly [number, number, number];

const DARK: Rgb255 = [0x3a, 0x17, 0x0c];
const BASE: Rgb255 = [0x8c, 0x42, 0x20];
const HIGHLIGHT: Rgb255 = [0xc9, 0x7a, 0x45];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// value noise on a lattice of `period` cells across the texture
function noise(lattice: Float32Array, period: number, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const at = (i: number, j: number) => lattice[((j % period) * period) + (i % period)];
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
  const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
  return top + (bottom - top) * sy;
}

const blend = (a: Rgb255, b: Rgb255, t: number, out: Uint8ClampedArray, i: number) => {
  out[i] = a[0] + (b[0] - a[0]) * t;
  out[i + 1] = a[1] + (b[1] - a[1]) * t;
  out[i + 2] = a[2] + (b[2] - a[2]) * t;
  out[i + 3] = 255;
};

export function soilPixels(size: number, seed = 21): Uint8ClampedArray<ArrayBuffer> {
  const random = mulberry32(seed);
  const octaves = [
    { period: 12, weight: 0.35 },
    { period: 24, weight: 0.28 },
    { period: 48, weight: 0.22 },
    { period: 96, weight: 0.15 },
  ].map((o) => ({ ...o, lattice: Float32Array.from({ length: o.period * o.period }, random) }));

  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (const o of octaves) v += o.weight * noise(o.lattice, o.period, (x / size) * o.period, (y / size) * o.period);
      const grain = (random() - 0.5) * 0.12;
      // a gentle spread around the base colour: stronger contrast reads as waves when seen at a low angle
      const t = Math.min(1, Math.max(0, (v + grain - 0.5) * 1.4 + 0.52));
      const i = (y * size + x) * 4;
      if (t < 0.5) blend(DARK, BASE, t * 2, pixels, i);
      else blend(BASE, HIGHLIGHT, (t - 0.5) * 2, pixels, i);
    }
  }
  return pixels;
}
