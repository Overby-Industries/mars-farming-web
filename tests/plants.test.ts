// The browser plants must be the desktop game's plants. fixtures/plants-desktop.json summarises what the desktop code (compiled with
// MSVC, as the shipped game is) draws for 1,392 looks: 29 crops, twelve states of growth and health, four seeds. The full triangle by
// triangle comparison was made when the fixture was (all 819,072 triangles agreed to within a micrometre); this keeps the port from
// drifting. The 192 looks of the first four crops were in the fixture from the game's first release and have not changed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Stage } from '../src/rules/types.ts';
import { cross, dot, MeshBuilder, sub, add } from '../src/scene/plants/meshBuilder.ts';
import type { Vec3 } from '../src/scene/plants/meshBuilder.ts';
import { buildPlant } from '../src/scene/plants/plantMesh.ts';
import type { PlantLook } from '../src/scene/plants/plantMesh.ts';
import { loadTestRules } from './helpers.ts';

interface Summary extends Required<Omit<PlantLook, 'scale'>> {
  triangles: number;
  min: number[];
  max: number[];
  mean: number[];
  colour: number[];
}

const LOOKS_PER_CROP = 48; // twelve states of growth and health, four seeds

const desktop: Summary[] = JSON.parse(readFileSync(new URL('./fixtures/plants-desktop.json', import.meta.url), 'utf8'));

function summarise(look: PlantLook, traits: Parameters<typeof buildPlant>[2]) {
  const builder = new MeshBuilder();
  buildPlant(builder, look, traits);
  const { positions, colors } = builder.build();
  const n = positions.length / 3;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const mean = [0, 0, 0];
  const colour = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], positions[i * 3 + k]);
      max[k] = Math.max(max[k], positions[i * 3 + k]);
      mean[k] += positions[i * 3 + k] / n;
      colour[k] += colors[i * 3 + k] / n;
    }
  }
  return { triangles: n / 3, min, max, mean, colour };
}

const volume = (s: { min: number[]; max: number[] }) => (s.max[0] - s.min[0]) * (s.max[1] - s.min[1]) * (s.max[2] - s.min[2]);

test('every look matches the desktop game', async () => {
  const species = (await loadTestRules()).speciesList();
  assert.equal(desktop.length, species.length * LOOKS_PER_CROP);
  for (const s of species) {
    assert.equal(desktop.filter((d) => d.species === s.key).length, LOOKS_PER_CROP, `${s.key} has its ${LOOKS_PER_CROP} looks`);
  }
  for (const expected of desktop) {
    const traits = species.find((s) => s.key === expected.species)!;
    const actual = summarise(expected, traits);
    const name = `${expected.species} ${expected.progress} stage ${expected.stage} health ${expected.health} seed ${expected.seed}`;
    assert.equal(actual.triangles, expected.triangles, name);
    for (const part of ['min', 'max', 'mean', 'colour'] as const) {
      actual[part].forEach((value, k) => assert.ok(Math.abs(value - expected[part][k]) < 5e-6, `${name}: ${part}[${k}] ${value} vs ${expected[part][k]}`));
    }
  }
});

test('every crop has a look of its own, and every look fits its slot', async () => {
  const species = (await loadTestRules()).speciesList();
  const seen = new Map<string, string>();
  for (const s of species) {
    const ready = summarise({ species: s.key, progress: 1, stage: Stage.Ready, health: 1, seed: 9 }, s);
    const print = [ready.triangles, ...ready.max.map((x) => Math.round(x / 0.0005)), ...ready.colour.map((x) => Math.round(x / 0.001))].join('/');
    assert.ok(!seen.has(print), `${s.key} looks like ${seen.get(print)}`);
    seen.set(print, s.key);
  }
  // what the desktop draws, in every state of every crop: a plant stays under 0.55 m tall and 0.5 m across (a bed's slots are 0.3 m apart)
  // and within the triangle budget
  for (const d of desktop) {
    const name = `${d.species} ${d.progress} stage ${d.stage} health ${d.health}`;
    assert.ok(d.max[1] < 0.55, `${name} is ${d.max[1]} m tall`);
    assert.ok(Math.max(d.max[0] - d.min[0], d.max[2] - d.min[2]) < 0.5, `${name} is too wide`);
    assert.ok(d.min[1] > -0.1, `${name} goes deep into the ground`); // the leaves of a dead plant hang into the soil, which hides them
    assert.ok(d.triangles > 0 && d.triangles < 6000, `${name} is ${d.triangles} triangles`);
  }
});

test('a plant grows with its progress', async () => {
  const species = (await loadTestRules()).speciesList();
  for (const s of species) {
    const size = [0.2, 0.5, 1].map((progress) =>
      volume(summarise({ species: s.key, progress, stage: progress < 1 ? Stage.Vegetative : Stage.Ready, health: 1, seed: 3 }, s)));
    assert.ok(size[0] < size[1] && size[0] < size[2], `${s.key} grows with progress: ${size.join(', ')}`);
  }
});

test('the same seed draws the same plant, another seed another', async () => {
  const species = (await loadTestRules()).speciesList();
  for (const s of species) {
    const look = { species: s.key, progress: 0.9, stage: Stage.Fruiting, health: 1 };
    const a = summarise({ ...look, seed: 11 }, s);
    const b = summarise({ ...look, seed: 11 }, s);
    const c = summarise({ ...look, seed: 12 }, s);
    assert.deepEqual(a, b, `${s.key}: one seed, one plant`);
    assert.notDeepEqual(a.mean, c.mean, `${s.key}: another seed, another plant`);
  }
});

test('triangles face the way their normals point (counter-clockwise, as three.js expects)', async () => {
  const species = (await loadTestRules()).speciesList();
  for (const s of species) {
    const builder = new MeshBuilder();
    buildPlant(builder, { species: s.key, progress: 1, stage: Stage.Ready, health: 1, seed: 5 }, s);
    const { positions, normals } = builder.build();
    const at = (data: Float32Array, i: number): Vec3 => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    for (let i = 0; i < positions.length / 3; i += 3) {
      const face = cross(sub(at(positions, i + 1), at(positions, i)), sub(at(positions, i + 2), at(positions, i)));
      const normal = add(add(at(normals, i), at(normals, i + 1)), at(normals, i + 2));
      assert.ok(dot(face, normal) >= -1e-12, `${s.key}: triangle ${i / 3} faces away`);
    }
  }
});

test('an empty slot draws nothing', async () => {
  const [lettuce] = (await loadTestRules()).speciesList();
  const builder = new MeshBuilder();
  buildPlant(builder, { species: 'lettuce', progress: 0.5, stage: Stage.Empty, health: 1, seed: 1 }, lettuce);
  assert.equal(builder.triangleCount(), 0);
});
