'use client';

import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

export const MODELS = [
  '/models/regolith_bed.glb',
  '/models/led_bar.glb',
  '/models/ice_tank.glb',
  '/models/supply_crate.glb',
  '/models/airlock.glb',
];

// the models use no Draco or Meshopt compression, so no decoders are fetched
for (const url of MODELS) useGLTF.preload(url, false, false);

interface ModelProps {
  url: string;
  position?: [number, number, number];
  rotationY?: number;
}

// One of the desktop game's Blender props, copied so the same file can stand in several places.
export function useModel(url: string): THREE.Group {
  const { scene } = useGLTF(url, false, false);
  return useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);
}

export function Model({ url, position, rotationY = 0 }: ModelProps) {
  const object = useModel(url);
  return <primitive object={object} position={position} rotation={[0, rotationY, 0]} />;
}
