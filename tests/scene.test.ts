import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { daylight } from '../src/scene/daylight.ts';
import { bedPosition, BED_CENTERS, SLOT_OFFSETS } from '../src/scene/layout.ts';
import { soilPixels } from '../src/scene/soilTexture.ts';

// the JSON part of a binary glTF file
function gltf(path: string): { nodes: { name?: string; translation?: number[] }[]; materials: { name: string }[] } {
  const data = readFileSync(new URL(path, import.meta.url));
  return JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString('utf8'));
}

test('the slots sit where the bed model marks them', () => {
  const { nodes } = gltf('../public/models/regolith_bed.glb');
  SLOT_OFFSETS.forEach((offset, slot) => {
    const marker = nodes.find((n) => n.name === `Slot_${slot}`)!;
    offset.forEach((value, k) => assert.ok(Math.abs(value - marker.translation![k]) < 1e-6, `slot ${slot} axis ${k}`));
  });
});

test('the LED bar has the material the lights switch', () => {
  assert.ok(gltf('../public/models/led_bar.glb').materials.some((m) => m.name === 'LED_Emissive'));
});

test('one bed stands in the middle; four stand where the desktop game puts them', () => {
  assert.deepEqual(bedPosition(0, 1), [0, 0.8, 0.65]);
  assert.deepEqual(bedPosition(3, 4), BED_CENTERS[3]);
});

test('daylight follows the hour', () => {
  const night = daylight(0);
  assert.equal(night.sunEnergy, 0);
  assert.equal(night.day, 0);
  assert.ok(Math.abs(night.skyEnergy - 0.06) < 1e-12);
  const noon = daylight(12);
  assert.ok(Math.abs(noon.elevation - 1) < 1e-12);
  assert.ok(Math.abs(noon.sunEnergy - 1.5) < 1e-12);
  for (const hour of [6.5, 9, 12, 15, 17.5]) {
    const [x, y, z] = daylight(hour).sunDirection;
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-12);
    assert.ok(y > 0, `the sun is up at ${hour}`);
  }
  assert.ok(daylight(7).sunDirection[0] > 0 && daylight(17).sunDirection[0] < 0, 'the sun crosses the dome');
});

test('the soil texture is the same every time, and opaque', () => {
  const a = soilPixels(64);
  assert.deepEqual(a, soilPixels(64));
  assert.equal(a.length, 64 * 64 * 4);
  for (let i = 3; i < a.length; i += 4) assert.equal(a[i], 255);
});
