'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { declutter } from '../game/declutter.ts';
import type { Box2 } from '../game/declutter.ts';
import type { FarmGame } from '../game/farmGame.ts';
import { slotKey } from '../game/slotAnchors.ts';
import type { SlotAnchors } from '../game/slotAnchors.ts';
import { bedPosition, slotPosition } from './layout.ts';

const LIFT = 0.12; // a button floats this far above the top of its plant
const MIN_HEIGHT = 0.1; // ... measured from the soil, so a seed's button does not sit on the soil

// moves the page's slot buttons to where their plants are on screen
export function SlotButtonPlacer({ game, anchors }: { game: FarmGame; anchors: SlotAnchors }) {
  const point = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld(); // the controls have just moved it
    const snapshot = game.getSnapshot();
    const placed: (Box2 & { element: HTMLElement })[] = [];
    for (const view of snapshot.slots) {
      const key = slotKey(view.bed, view.slot);
      const element = anchors.elements.get(key);
      if (!element) continue;
      const [x, y, z] = slotPosition(bedPosition(view.bed, snapshot.beds.length), view.slot);
      point.set(x, y + Math.max(anchors.plantHeights.get(key) ?? 0, MIN_HEIGHT) + LIFT, z).project(camera);
      if (point.z < -1 || point.z > 1 || Math.abs(point.x) > 1.05 || Math.abs(point.y) > 1.05) {
        element.style.visibility = 'hidden';
        continue;
      }
      const w = element.offsetWidth;
      const h = element.offsetHeight;
      // the bottom middle of the button sits on the point
      placed.push({ element, x: ((point.x + 1) / 2) * size.width - w / 2, y: ((1 - point.y) / 2) * size.height - h, w, h });
    }
    declutter(placed);
    for (const box of placed) {
      box.element.style.visibility = 'visible';
      box.element.style.transform = `translate3d(${Math.round(box.x)}px, ${Math.round(box.y)}px, 0)`;
    }
  });

  return null;
}
