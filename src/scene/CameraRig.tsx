'use client';

import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';

// the desktop game's starting view (godot/scripts/dome.gd), turned toward this edition's one bed, and low enough to show the LED bar
// above it and the sky outside
const TARGET = new THREE.Vector3(0, 1.12, 0.55);
const YAW = 0.27;
const PITCH = 0.33; // above the horizontal
const DISTANCE = 3.2;
const SIDEWAYS_DISTANCE = 2.7; // a phone held sideways is short, so come closer
const HALF_BED = 0.8; // half the width that must stay in view, so narrow screens step back
const SIDE_PANEL = 296; // pixels the compact layout's side panel covers when a phone is held sideways (Hud.tsx, landscape:w-72)
const DESKTOP_PANELS = 636; // pixels the two side panels of the wide layout cover between them (Hud.tsx, w-80 and w-72)
const COACH_DROP = 0.2; // sideways, the tutorial's panel covers the top: the bed moves down this share of the height

export function CameraRig({ compact, coach }: { compact: boolean; coach: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as { update(): void } | null;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const portrait = height > width;
  const sideways = compact && !portrait;

  // set the view when the game starts, and again when the screen is turned; the turning and zooming in between are the player's
  useEffect(() => {
    const covered = sideways ? SIDE_PANEL : compact ? 0 : DESKTOP_PANELS;
    const seen = Math.max(width - covered, width / 3); // the width the bed must fit in
    const halfWidth = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (seen / height);
    const distance = Math.min(8, Math.max(sideways ? SIDEWAYS_DISTANCE : DISTANCE, HALF_BED / halfWidth));
    const away = camera.userData.framed
      ? camera.position.clone().sub(TARGET).normalize()
      : new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH));
    camera.position.copy(TARGET).addScaledVector(away, distance);
    camera.lookAt(TARGET);
    camera.userData.framed = true;
    controls?.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portrait, sideways, controls]);

  // on a phone the panel covers the bottom of the screen, or the right side when held sideways: the picture is shifted clear of it
  useEffect(() => {
    if (sideways) camera.setViewOffset(width, height, Math.round(SIDE_PANEL / 2), coach ? -Math.round(height * COACH_DROP) : 0, width, height);
    else if (compact) camera.setViewOffset(width, height, 0, Math.round(height * 0.12), width, height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }, [camera, compact, sideways, coach, width, height]);

  return (
    <OrbitControls
      makeDefault
      target={TARGET}
      enablePan={false}
      enableDamping
      minDistance={1.6}
      maxDistance={compact ? 8 : 6}
      minPolarAngle={Math.PI / 2 - 1.35}
      maxPolarAngle={Math.PI / 2 - 0.1}
    />
  );
}
