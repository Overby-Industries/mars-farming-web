import assert from 'node:assert/strict';
import { test } from 'node:test';
import { declutter } from '../src/game/declutter.ts';
import type { Box2 } from '../src/game/declutter.ts';

const overlap = (a: Box2, b: Box2) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('overlapping buttons are pushed apart', () => {
  const boxes: Box2[] = [
    { x: 100, y: 100, w: 60, h: 24 },
    { x: 130, y: 104, w: 60, h: 24 },
    { x: 112, y: 112, w: 36, h: 20 },
  ];
  declutter(boxes);
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) assert.ok(!overlap(boxes[i], boxes[j]), `${i} and ${j} still overlap`);
  }
});

test('buttons that do not touch stay where they are', () => {
  const boxes: Box2[] = [
    { x: 0, y: 0, w: 30, h: 20 },
    { x: 60, y: 0, w: 30, h: 20 },
  ];
  declutter(boxes);
  assert.deepEqual(boxes, [{ x: 0, y: 0, w: 30, h: 20 }, { x: 60, y: 0, w: 30, h: 20 }]);
});
