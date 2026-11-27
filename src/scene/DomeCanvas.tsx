'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import type { FarmGame } from '../game/farmGame.ts';
import type { SlotAnchors } from '../game/slotAnchors.ts';
import { Bed } from './Bed.tsx';
import { CameraRig } from './CameraRig.tsx';
import { DomeShell, Furniture } from './DomeStructure.tsx';
import { MarsSurface } from './MarsSurface.tsx';
import { SkyAndLights } from './SkyAndLights.tsx';
import { SlotButtonPlacer } from './SlotButtonPlacer.tsx';

// game time passes with the frames that are drawn: a hidden tab pauses the farm
function SimClock({ game }: { game: FarmGame }) {
  useFrame((_, delta) => game.tick(delta));
  return null;
}

export default function DomeCanvas({ game, anchors, compact }: { game: FarmGame; anchors: SlotAnchors; compact: boolean }) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, compact ? 1.75 : 2]}
      camera={{ fov: 45, near: 0.05, far: 800 }}
      // Khronos neutral tone mapping keeps the greens green under the noon sun, where the filmic default washed the leaves out
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.15 }}
      onPointerMissed={() => game.select(null)}
      aria-label="A dome greenhouse on Mars with one growing bed"
    >
      <SimClock game={game} />
      <SkyAndLights game={game} shadowMapSize={compact ? 1024 : 2048} />
      <CameraRig compact={compact} />
      <Suspense fallback={null}>
        <MarsSurface />
        <DomeShell />
        <Furniture />
        {Array.from({ length: game.getSnapshot().beds.length }, (_, bed) => (
          <Bed key={bed} game={game} bed={bed} anchors={anchors} />
        ))}
        <SlotButtonPlacer game={game} anchors={anchors} />
      </Suspense>
    </Canvas>
  );
}
