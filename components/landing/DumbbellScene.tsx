'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei/core/ContactShadows.js';
import { Environment } from '@react-three/drei/core/Environment.js';
import { Lightformer } from '@react-three/drei/core/Lightformer.js';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { type RefObject, useLayoutEffect, useMemo, useRef } from 'react';
import { type Group, type InstancedMesh, MathUtils, Object3D, Shape, Vector2 } from 'three';

export type Pose = { progress: number; intro: number; x: number; y: number };

// Profile of a bevelled weight plate, from the back centre to the front face.
const profile = [
  [0, -0.095], [0.47, -0.095], [0.73, -0.14], [0.91, -0.16], [0.98, -0.135],
  [1.03, -0.08], [1.03, 0.08], [0.98, 0.135], [0.91, 0.16], [0.76, 0.14],
  [0.73, 0.095], [0.49, 0.095], [0.43, 0.116], [0, 0.116],
].map(([radius, depth]) => new Vector2(radius, depth));

function crownShape() {
  const crown = new Shape();
  crown.moveTo(-0.62, -0.24);
  crown.quadraticCurveTo(0, -0.15, 0.62, -0.24);
  crown.lineTo(0.82, 0.28);
  crown.quadraticCurveTo(0.52, 0.04, 0.38, 0.07);
  crown.quadraticCurveTo(0.27, 0.11, 0.28, 0.32);
  crown.quadraticCurveTo(0.14, 0.17, 0.07, 0.29);
  crown.lineTo(0, 0.48);
  crown.lineTo(-0.07, 0.29);
  crown.quadraticCurveTo(-0.14, 0.17, -0.28, 0.32);
  crown.quadraticCurveTo(-0.27, 0.11, -0.38, 0.07);
  crown.quadraticCurveTo(-0.52, 0.04, -0.82, 0.28);
  crown.lineTo(-0.62, -0.24);
  return crown;
}

const emboss = { depth: 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.016, bevelSegments: 3, curveSegments: 12 };
const marks = Array.from({ length: 28 }, (_, index) => (index * 2 * Math.PI) / 28);

// Physically based finishes: satin black iron under a clear lacquer, polished gold, mirror chrome.
const iron = { color: '#1c1916', roughness: 0.42, metalness: 0.75, clearcoat: 1, clearcoatRoughness: 0.18 };
const gold = { color: '#e3b35f', roughness: 0.16, metalness: 1, emissive: '#3a2408', emissiveIntensity: 0.25 };
const chrome = { color: '#e9e4dc', roughness: 0.08, metalness: 1 };

function Engraving() {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const stamp = new Object3D();
    marks.forEach((angle, index) => {
      stamp.position.set(Math.cos(angle) * 0.833, Math.sin(angle) * 0.833, 0.157);
      stamp.rotation.z = angle;
      stamp.updateMatrix();
      mesh.current?.setMatrixAt(index, stamp.matrix);
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, marks.length]}>
      <boxGeometry args={[0.05, 0.007, 0.008]} />
      <meshPhysicalMaterial {...gold} roughness={0.35} />
    </instancedMesh>
  );
}

function Plate({ face }: { face: boolean }) {
  const crown = useMemo(crownShape, []);
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <latheGeometry args={[profile, 128]} />
        <meshPhysicalMaterial {...iron} />
      </mesh>
      <mesh position={[0, 0, 0.122]}>
        <circleGeometry args={[0.727, 96]} />
        <meshPhysicalMaterial color="#121110" roughness={0.55} metalness={0.6} clearcoat={0.6} />
      </mesh>
      {[0.475, 0.745, 0.913, 1.03].map((radius) => (
        <mesh key={radius} position={[0, 0, radius > 1 ? 0.085 : radius > 0.8 ? 0.162 : 0.128]}>
          <torusGeometry args={[radius, radius > 1 ? 0.014 : 0.01, 12, 128]} />
          <meshPhysicalMaterial {...gold} />
        </mesh>
      ))}
      {face && <Engraving />}
      {face && (
        <mesh position={[0, -0.03, 0.137]} scale={0.6}>
          <extrudeGeometry args={[crown, emboss]} />
          <meshPhysicalMaterial {...gold} />
        </mesh>
      )}
    </group>
  );
}

function Bar() {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh><cylinderGeometry args={[0.052, 0.052, 1.86, 48]} /><meshPhysicalMaterial {...chrome} /></mesh>
      <mesh><cylinderGeometry args={[0.06, 0.06, 0.66, 48]} /><meshPhysicalMaterial color="#2a2621" roughness={0.75} metalness={0.85} /></mesh>
      {[-0.33, -0.11, 0.11, 0.33].map((y) => (
        <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.064, 0.064, 0.012, 48]} /><meshPhysicalMaterial {...gold} /></mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[0, side * 0.42, 0]}><cylinderGeometry args={[0.11, 0.11, 0.09, 64]} /><meshPhysicalMaterial {...gold} /></mesh>
          <mesh position={[0, side * 0.93, 0]}><cylinderGeometry args={[0.09, 0.085, 0.07, 6]} /><meshPhysicalMaterial {...gold} /></mesh>
        </group>
      ))}
    </group>
  );
}

const ease = (value: number) => value * value * (3 - 2 * value);

function Dumbbell({ pose, shadow }: { pose: RefObject<Pose>; shadow: RefObject<Group | null> }) {
  const group = useRef<Group>(null);
  const smooth = useRef({ progress: 0, x: 0, y: 0 });

  useFrame((state, delta) => {
    const g = group.current;
    const target = pose.current;
    if (!g || !target) return;
    const s = smooth.current;
    const k = 1 - Math.exp(-delta * 6);
    s.progress += (target.progress - s.progress) * k;
    s.x += (target.x - s.x) * k;
    s.y += (target.y - s.y) * k;
    const p = ease(MathUtils.clamp(s.progress, 0, 1));
    const intro = 1 - Math.pow(1 - MathUtils.clamp(target.intro, 0, 1), 3);
    const t = state.clock.elapsedTime;
    const aspect = state.size.width / state.size.height;
    const base = MathUtils.clamp(aspect * 0.55, 0.42, 0.74);

    // Idle: floats and follows the pointer. Scroll: turns one and a quarter times and rises away.
    g.position.set(s.x * 0.1, Math.sin(t * 0.9) * 0.05 + p * 0.9, p * 1.2);
    g.rotation.set(
      0.3 + s.y * 0.22 - p * 0.5,
      -0.6 + s.x * 0.45 + p * Math.PI * 2.5 - (1 - intro) * Math.PI * 1.3,
      -0.2 + Math.sin(t * 0.45) * 0.05 + p * 0.35,
    );
    g.scale.setScalar(base * (0.6 + intro * 0.4) * (1 - p * 0.25));
    if (shadow.current) {
      shadow.current.scale.setScalar(base * (1 - p));
      shadow.current.visible = p < 0.95;
    }
  });

  const side = (x: number, sign: number, size: [number, number, number], face: boolean) => (
    <group position={[x * sign, 0, 0]} rotation={[0, (sign * Math.PI) / 2, 0]} scale={size}>
      <Plate face={face} />
    </group>
  );

  return (
    <group ref={group}>
      <Bar />
      {[-1, 1].map((sign) => (
        <group key={sign}>
          {side(0.565, sign, [0.6, 0.6, 0.62], false)}
          {side(0.78, sign, [0.46, 0.46, 0.5], true)}
        </group>
      ))}
    </group>
  );
}

/** Pauses rendering while the hero is off screen or the tab is hidden. */
export function Visibility({ target }: { target: RefObject<HTMLElement | null> }) {
  const setFrameloop = useThree((state) => state.setFrameloop);
  useLayoutEffect(() => {
    const element = target.current;
    if (!element) return;
    let inView = true;
    const apply = () => setFrameloop(inView && !document.hidden ? 'always' : 'never');
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; apply(); });
    observer.observe(element);
    document.addEventListener('visibilitychange', apply);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', apply); };
  }, [setFrameloop, target]);
  return null;
}

export default function DumbbellScene({ pose, stage, onReady }: { pose: RefObject<Pose>; stage: RefObject<HTMLElement | null>; onReady: () => void }) {
  const shadow = useRef<Group>(null);
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 5], fov: 32 }}
      gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
      onCreated={onReady}
    >
      <Visibility target={stage} />
      {/* A studio rig of soft boxes: a wide key overhead, warm strips either side, a cool fill below and a gold ring behind. */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={7} color="#fff6e8" scale={[8, 2.2, 1]} position={[0, 5, 2]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={9} color="#ffd29a" scale={[1.2, 7, 1]} position={[4.5, 0.5, 1.5]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={5} color="#ffe2bd" scale={[1.2, 7, 1]} position={[-4.5, 0, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.5} color="#dfe8ff" scale={[6, 1.5, 1]} position={[0, -4, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={4} color="#f0c27a" scale={3.5} position={[0, 0, -5]} target={[0, 0, 0]} />
      </Environment>
      <ambientLight intensity={0.25} />
      <spotLight position={[3, 6, 5]} angle={0.4} penumbra={0.8} intensity={60} color="#fff1dc" />
      <pointLight position={[-3, -1.5, 3]} intensity={8} color="#ffb766" distance={10} />
      <Dumbbell pose={pose} shadow={shadow} />
      <group ref={shadow} position={[0, -1.25, 0]}>
        <ContactShadows opacity={0.3} scale={4.5} blur={2.8} far={2.2} resolution={512} color="#000000" />
      </group>
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={0.75} luminanceThreshold={0.82} luminanceSmoothing={0.18} radius={0.7} />
      </EffectComposer>
    </Canvas>
  );
}
