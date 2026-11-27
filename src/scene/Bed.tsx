'use client';

import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import type { FarmGame, SlotView } from '../game/farmGame.ts';
import { slotKey } from '../game/slotAnchors.ts';
import type { SlotAnchors } from '../game/slotAnchors.ts';
import { Box } from './DomeStructure.tsx';
import { bedPosition, LIGHT_HEIGHT, ROOM_TOP, SLOT_OFFSETS, slotPosition } from './layout.ts';
import { Model, useModel } from './Model.tsx';
import { plantGeometry, plantMaterial } from './plants/plantGeometry.ts';

const CLICK_SLOP = 6; // pixels a pointer may move and still count as a click rather than a drag

function Plant({ game, view, anchors }: { game: FarmGame; view: SlotView; anchors: SlotAnchors }) {
  const plant = view.plant;
  // rebuilt only when the plant's look changes (view.visualKey), as in the desktop game
  const geometry = useMemo(() => {
    if (!plant) return null;
    return plantGeometry(
      { species: plant.species, progress: plant.progress, stage: plant.stage, health: plant.health, seed: plant.visualSeed },
      game.speciesOf(plant.species),
    );
  }, [game, view.visualKey]);

  useEffect(() => {
    // the slot's button floats above the plant, so it needs the plant's height
    anchors.plantHeights.set(slotKey(view.bed, view.slot), Math.max(0, geometry?.boundingBox?.max.y ?? 0));
    return () => geometry?.dispose();
  }, [geometry, anchors, view.bed, view.slot]);

  return geometry ? <mesh geometry={geometry} material={plantMaterial} castShadow receiveShadow /> : null;
}

// The LED bar above a bed, its two hanger wires and the pink light it gives when the lamps are on.
function GrowLight({ game, bed, position }: { game: FarmGame; bed: number; position: [number, number, number] }) {
  const object = useModel('/models/led_bar.glb');
  const light = useRef<THREE.PointLight>(null);
  const led = useMemo(() => {
    let found: THREE.MeshStandardMaterial | null = null;
    object.traverse((node) => {
      if (node instanceof THREE.Mesh && (node.material as THREE.Material).name === 'LED_Emissive') {
        found = (node.material as THREE.MeshStandardMaterial).clone();
        node.material = found;
        node.castShadow = false;
      }
    });
    return found as THREE.MeshStandardMaterial | null;
  }, [object]);

  useFrame(() => {
    const level = game.getSnapshot().beds[bed]?.lightLevel ?? 0;
    const on = game.lightsOn();
    if (led) led.emissiveIntensity = on ? 2.5 * (0.35 + 0.65 * level) : 0;
    // brighter than the desktop's, so the lamps' pink shows on the bed at night
    if (light.current) light.current.intensity = on ? 1.7 * level * Math.PI * 2 : 0;
  });

  const [x, y, z] = position;
  const wireFrom = y + 0.12;
  return (
    <>
      <primitive object={object} position={position} />
      <pointLight ref={light} color="#ffb0e0" position={[x, y - 0.15, z]} distance={2.8} decay={1} />
      {[-0.4, 0.4].map((dx) => (
        <Box key={dx} position={[x + dx, (wireFrom + ROOM_TOP) / 2, z]} size={[0.012, ROOM_TOP - wireFrom, 0.012]} color="#9a9088" roughness={0.4} metalness={0.8} />
      ))}
    </>
  );
}

function Slot({ game, view, selected, anchors }: { game: FarmGame; view: SlotView; selected: boolean; anchors: SlotAnchors }) {
  const pick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > CLICK_SLOP) return; // the pointer was turning the view
    event.stopPropagation();
    game.select({ bed: view.bed, slot: view.slot });
  };

  return (
    <>
      <Plant game={game} view={view} anchors={anchors} />
      {/* an unseen box over the slot, to click on */}
      <mesh position={[0, 0.2, 0]} onClick={pick}>
        <boxGeometry args={[0.26, 0.4, 0.25]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {selected && (
        <mesh position={[0, 0.006, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.064, 0.006, 8, 40]} />
          <meshStandardMaterial color="#d2682f" emissive="#ffb070" emissiveIntensity={2.5} />
        </mesh>
      )}
    </>
  );
}

export function Bed({ game, bed, anchors }: { game: FarmGame; bed: number; anchors: SlotAnchors }) {
  const snapshot = useSyncExternalStore(game.subscribe, game.getSnapshot, game.getSnapshot);
  const position = bedPosition(bed, snapshot.beds.length) as [number, number, number];
  return (
    <>
      <Model url="/models/regolith_bed.glb" position={position} />
      <GrowLight game={game} bed={bed} position={[position[0], position[1] + LIGHT_HEIGHT, position[2]]} />
      {SLOT_OFFSETS.map((_, slot) => {
        const view = snapshot.slots.find((s) => s.bed === bed && s.slot === slot)!;
        const selected = snapshot.selected?.bed === bed && snapshot.selected.slot === slot;
        return (
          <group key={slot} position={slotPosition(position, slot) as [number, number, number]}>
            <Slot game={game} view={view} selected={selected} anchors={anchors} />
          </group>
        );
      })}
    </>
  );
}
