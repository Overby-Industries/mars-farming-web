'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { FarmGame } from '../game/farmGame.ts';
import { daylight } from './daylight.ts';

const srgb = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

const SKY_TOP = srgb(0.6, 0.43, 0.31);
const SKY_HORIZON = srgb(0.88, 0.64, 0.43);
const GROUND_HORIZON = srgb(0.5, 0.3, 0.2);
const GROUND_BOTTOM = srgb(0.3, 0.17, 0.11);

// A butterscotch Martian sky with a small sun (Godot's procedural sky curve, sky_curve 0.15).
function skyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: SKY_TOP },
      horizonColor: { value: SKY_HORIZON },
      groundHorizon: { value: GROUND_HORIZON },
      groundBottom: { value: GROUND_BOTTOM },
      energy: { value: 1 },
      sunDirection: { value: new THREE.Vector3(0, 1, 0) },
      sunStrength: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 groundHorizon;
      uniform vec3 groundBottom;
      uniform float energy;
      uniform vec3 sunDirection;
      uniform float sunStrength;
      varying vec3 vDirection;
      void main() {
        vec3 d = normalize(vDirection);
        vec3 color;
        if (d.y >= 0.0) {
          float c = 1.0 - acos(clamp(d.y, 0.0, 1.0)) / 1.5707963;
          color = mix(horizonColor, topColor, clamp(1.0 - pow(1.0 - c, 6.6667), 0.0, 1.0));
          float a = acos(clamp(dot(d, sunDirection), -1.0, 1.0));
          color += vec3(1.0, 0.86, 0.68) * (smoothstep(0.014, 0.01, a) * 2.5 + exp(-a * 9.0) * 0.3) * sunStrength;
        } else {
          color = mix(groundHorizon, groundBottom, clamp(-d.y * 6.0, 0.0, 1.0));
        }
        gl_FragColor = vec4(color * energy, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function SkyAndLights({ game, shadowMapSize }: { game: FarmGame; shadowMapSize: number }) {
  const { gl, scene } = useThree();
  const sky = useMemo(skyMaterial, []);
  const ambient = useRef<THREE.AmbientLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const lamp = useRef<THREE.PointLight>(null);

  // Reflections for the metal parts, made once from the same sky (no downloaded environment map).
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const skyScene = new THREE.Scene();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky);
    skyScene.add(ball);
    const target = pmrem.fromScene(skyScene);
    scene.environment = target.texture;
    const fog = new THREE.FogExp2(SKY_HORIZON.clone(), 0.0045);
    scene.fog = fog;
    pmrem.dispose();
    ball.geometry.dispose();
    return () => {
      scene.environment = null;
      scene.fog = null;
      target.dispose();
    };
  }, [gl, scene, sky]);

  // the sun aims at the benches (its target is not in the scene, so its position is applied by hand)
  useEffect(() => {
    sun.current?.target.position.set(0, 0.8, 0);
    sun.current?.target.updateMatrixWorld();
  }, []);

  useFrame(() => {
    const light = daylight(game.clockHour());
    sky.uniforms.energy.value = light.skyEnergy;
    sky.uniforms.sunStrength.value = Math.min(1, light.elevation * 4);
    sky.uniforms.sunDirection.value.set(...light.sunDirection);
    scene.environmentIntensity = 0.25 * light.skyEnergy;
    if (scene.fog) scene.fog.color.copy(SKY_HORIZON).multiplyScalar(light.skyEnergy);
    // Godot's light energies times pi give the same brightness in three.js (its diffuse light is divided by pi). The nights are
    // lifted well above the desktop's: this tone mapping deepens shadows, and at 4x a night comes round every few seconds.
    if (ambient.current) ambient.current.intensity = Math.max(light.ambientEnergy, 0.42) * Math.PI * 0.8;
    if (sun.current) {
      // the intensity, not visibility, is changed: hiding a light would rebuild every shader
      sun.current.intensity = light.elevation > 0.01 ? light.sunEnergy * Math.PI : 0;
      const [x, y, z] = light.sunDirection;
      sun.current.position.set(x * 14, 0.8 + y * 14, z * 14);
    }
    if (lamp.current) lamp.current.intensity = light.lampEnergy * Math.PI * (1 + 2 * (1 - light.day));
  });

  return (
    <>
      <mesh material={sky} frustumCulled={false} renderOrder={-1}>
        <sphereGeometry args={[350, 48, 24]} />
      </mesh>
      <ambientLight ref={ambient} color={srgb(0.8, 0.68, 0.58)} />
      <directionalLight
        ref={sun}
        color="#ffe2c0"
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <pointLight ref={lamp} color="#fff0dc" position={[0, 4.5, 0]} distance={9} decay={1} />
    </>
  );
}
