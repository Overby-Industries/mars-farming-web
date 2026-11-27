'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DOME_R } from './layout.ts';
import { mulberry32, soilPixels } from './soilTexture.ts';

const ROCKS = 70;

function soilTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const image = new ImageData(soilPixels(size), size, size);
  canvas.getContext('2d')!.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(40, 40); // 6 m tiles over the 240 m plain
  texture.anisotropy = 8;
  return texture;
}

// scattered basalt rocks around the dome
function Rocks() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const random = mulberry32(9);
    const between = (a: number, b: number) => a + (b - a) * random();
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion();
    const dark = new THREE.Color().setRGB(0.22, 0.15, 0.12, THREE.SRGBColorSpace);
    const light = new THREE.Color().setRGB(0.4, 0.24, 0.16, THREE.SRGBColorSpace);
    const color = new THREE.Color();
    for (let i = 0; i < ROCKS; i++) {
      const angle = between(0, Math.PI * 2);
      const distance = between(DOME_R + 1.5, 60);
      const radius = between(0.15, 0.9) * (1 + distance / 60);
      rotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), between(0, Math.PI * 2));
      matrix.compose(
        new THREE.Vector3(Math.cos(angle) * distance, radius * 0.15, Math.sin(angle) * distance),
        rotation,
        new THREE.Vector3(radius, radius * between(0.4, 0.8), radius * between(0.7, 1.2)),
      );
      mesh.current!.setMatrixAt(i, matrix);
      mesh.current!.setColorAt(i, color.copy(dark).lerp(light, random()));
    }
    mesh.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, ROCKS]} receiveShadow>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial roughness={1} flatShading />
    </instancedMesh>
  );
}

export function MarsSurface() {
  const texture = useMemo(soilTexture, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial map={texture} roughness={1} />
      </mesh>
      <Rocks />
      {/* low hills on the horizon */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-120 + i * 48, -8, -110 - (i % 2) * 20]} scale={[1.8, 0.45, 1]}>
          <sphereGeometry args={[30, 32, 16]} />
          <meshStandardMaterial color="#80472b" roughness={1} />
        </mesh>
      ))}
    </>
  );
}
