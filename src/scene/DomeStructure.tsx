'use client';

import * as THREE from 'three';
import { DOME_R } from './layout.ts';
import { Model } from './Model.tsx';

// the glass hemisphere, its ribs, the floor and the rust foundation ring
export function DomeShell() {
  return (
    <>
      <mesh renderOrder={2}>
        <sphereGeometry args={[DOME_R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d1e0eb" transparent opacity={0.1} roughness={0.05} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* four upright rings: their upper halves are the meridian ribs (they cast no shadows, which would hide the bed) */}
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} rotation={[0, (Math.PI * k) / 4, 0]}>
          <torusGeometry args={[DOME_R, 0.05, 8, 96]} />
          <meshStandardMaterial color="#efe6da" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      {[0.35, 0.7, 1.05].map((latitude) => (
        <mesh key={latitude} rotation={[Math.PI / 2, 0, 0]} position={[0, DOME_R * Math.sin(latitude), 0]}>
          <torusGeometry args={[DOME_R * Math.cos(latitude), 0.05, 8, 96]} />
          <meshStandardMaterial color="#efe6da" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <torusGeometry args={[DOME_R + 0.1, 0.2, 12, 96]} />
        <meshStandardMaterial color="#c5602e" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, -0.04, 0]} receiveShadow>
        <cylinderGeometry args={[DOME_R - 0.1, DOME_R - 0.1, 0.1, 64]} />
        <meshStandardMaterial color="#8d837b" roughness={0.6} />
      </mesh>
    </>
  );
}

interface BoxProps {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
}

export function Box({ position, size, color, roughness = 0.7, metalness = 0 }: BoxProps) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

// two benches for the beds, the airlock, the ice-melt tank and the supply crates
export function Furniture() {
  return (
    <>
      {[-0.95, 0.65].map((z) => (
        <group key={z}>
          <Box position={[0, 0.76, z]} size={[3.5, 0.04, 0.74]} color="#5a463d" roughness={0.45} metalness={0.5} />
          {[-1.65, 1.65].flatMap((x) => [-0.3, 0.3].map((dz) => (
            <Box key={`${x},${dz}`} position={[x, 0.37, z + dz]} size={[0.05, 0.74, 0.05]} color="#9a9088" roughness={0.35} metalness={0.8} />
          )))}
          <Box position={[0, 0.74, z + 0.372]} size={[3.5, 0.03, 0.01]} color="#d2682f" roughness={0.4} metalness={0.5} />
        </group>
      ))}
      <Model url="/models/airlock.glb" position={[0, 0, DOME_R - 0.55]} rotationY={Math.PI} />
      <Model url="/models/ice_tank.glb" position={[-3.7, 0, -2.4]} />
      {([[1.9, 0, 5.3, 8], [1.9, 0.25, 5.3, -5], [2.45, 0, 5.4, -12], [-1.9, 0, 5.3, 15]] as const).map(([x, y, z, turn]) => (
        <Model key={`${x},${y}`} url="/models/supply_crate.glb" position={[x, y, z]} rotationY={(turn * Math.PI) / 180} />
      ))}
    </>
  );
}
