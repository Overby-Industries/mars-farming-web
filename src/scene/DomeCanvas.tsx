'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useEffect } from 'react';
import * as THREE from 'three';
import type { FarmGame } from '../game/farmGame.ts';
import type { SlotAnchors } from '../game/slotAnchors.ts';
import { Bed } from './Bed.tsx';
import { CameraRig } from './CameraRig.tsx';
import { DomeShell, Furniture } from './DomeStructure.tsx';
import { MarsSurface } from './MarsSurface.tsx';
import { SkyAndLights } from './SkyAndLights.tsx';
import { SlotButtonPlacer } from './SlotButtonPlacer.tsx';

// Game time passes with the frames that are drawn. A gap of a second or more means the tab was hidden or stalled: that time does not
// count, so the farm pauses while out of sight.
function SimClock({ game }: { game: FarmGame }) {
  useFrame((_, delta) => {
    if (delta < 1) game.tick(delta);
  });
  return null;
}

// inside Suspense, so it appears only once the models around it have loaded
function SceneReady({ onReady }: { onReady?: () => unknown }) {
  useEffect(() => {
    onReady?.(); // not returned: React would take a returned promise for the effect's clean-up
  }, [onReady]);
  return null;
}

interface Props {
  game: FarmGame;
  anchors: SlotAnchors;
  compact: boolean;
  coach: boolean; // the tutorial's panel is open
  onReady?: () => unknown;
}

export default function DomeCanvas({ game, anchors, compact, coach, onReady }: Props) {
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
      <CameraRig compact={compact} coach={coach} />
      <Suspense fallback={null}>
        <MarsSurface />
        <DomeShell />
        <Furniture />
        {Array.from({ length: game.getSnapshot().beds.length }, (_, bed) => (
          <Bed key={bed} game={game} bed={bed} anchors={anchors} />
        ))}
        <SlotButtonPlacer game={game} anchors={anchors} />
        <SceneReady onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
