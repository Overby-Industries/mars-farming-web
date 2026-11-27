import * as THREE from 'three';
import { MeshBuilder } from './meshBuilder.ts';
import { buildPlant } from './plantMesh.ts';
import type { PlantLook, SpeciesTraits } from './plantMesh.ts';

export function plantGeometry(look: PlantLook, traits: SpeciesTraits): THREE.BufferGeometry {
  const builder = new MeshBuilder();
  buildPlant(builder, look, traits);
  const { positions, normals, colors } = builder.build();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

// one material for every plant: the colours come from the vertices, and leaves show on both sides
export const plantMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.8,
  metalness: 0,
  side: THREE.DoubleSide,
});
