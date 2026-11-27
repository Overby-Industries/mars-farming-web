// The browser plants must be the desktop game's plants. fixtures/plants-desktop.json summarises what the desktop code (compiled with
// MSVC, as the shipped game is) draws for 192 looks: four crops, twelve states of growth and health, four seeds. The full triangle by
// triangle comparison was made when the fixture was; this keeps the port from drifting.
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

test('every look matches the desktop game', async () => {
  const species = (await loadTestRules()).speciesList();
  assert.equal(desktop.length, 192);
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
