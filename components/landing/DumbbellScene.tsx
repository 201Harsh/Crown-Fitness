'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei/core/Environment.js';
import { Lightformer } from '@react-three/drei/core/Lightformer.js';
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

const emboss = { depth: 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.016, bevelSegments: 2, curveSegments: 10 };
const marks = Array.from({ length: 28 }, (_, index) => (index * 2 * Math.PI) / 28);
const iron = { color: '#26211b', roughness: 0.34, metalness: 0.8 };
const gold = { color: '#e9bb6c', roughness: 0.22, metalness: 1 };
const chrome = { color: '#d9d2c8', roughness: 0.16, metalness: 1 };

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
      <meshStandardMaterial {...gold} roughness={0.4} />
    </instancedMesh>
  );
}

function Plate({ face }: { face: boolean }) {
  const crown = useMemo(crownShape, []);
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <latheGeometry args={[profile, 96]} />
        <meshStandardMaterial {...iron} />
      </mesh>
      <mesh position={[0, 0, 0.122]}>
        <circleGeometry args={[0.727, 72]} />
        <meshStandardMaterial color="#141210" roughness={0.45} metalness={0.7} />
      </mesh>
      {[0.475, 0.745, 0.913, 1.03].map((radius) => (
        <mesh key={radius} position={[0, 0, radius > 1 ? 0.085 : radius > 0.8 ? 0.162 : 0.128]}>
          <torusGeometry args={[radius, radius > 1 ? 0.014 : 0.01, 8, 96]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      ))}
      {face && <Engraving />}
      {face && (
        <mesh position={[0, -0.03, 0.137]} scale={0.6}>
          <extrudeGeometry args={[crown, emboss]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      )}
    </group>
  );
}

function Bar() {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh><cylinderGeometry args={[0.052, 0.052, 1.86, 40]} /><meshStandardMaterial {...chrome} /></mesh>
      <mesh><cylinderGeometry args={[0.06, 0.06, 0.66, 40]} /><meshStandardMaterial color="#2a2621" roughness={0.7} metalness={0.85} /></mesh>
      {[-0.33, -0.11, 0.11, 0.33].map((y) => (
        <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.064, 0.064, 0.012, 40]} /><meshStandardMaterial {...gold} /></mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[0, side * 0.42, 0]}><cylinderGeometry args={[0.11, 0.11, 0.09, 48]} /><meshStandardMaterial {...gold} /></mesh>
          <mesh position={[0, side * 0.93, 0]}><cylinderGeometry args={[0.09, 0.085, 0.07, 6]} /><meshStandardMaterial {...gold} /></mesh>
        </group>
      ))}
    </group>
  );
}

const ease = (value: number) => value * value * (3 - 2 * value);

function Dumbbell({ pose }: { pose: RefObject<Pose> }) {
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
    const travel = ease(MathUtils.clamp((s.progress - 0.3) / 0.7, 0, 1)); // moves only once the headline has gone
    const intro = 1 - Math.pow(1 - MathUtils.clamp(target.intro, 0, 1), 3);
    const t = state.clock.elapsedTime;
    const aspect = state.size.width / state.size.height;
    const wide = aspect > 1.05;
    const base = MathUtils.clamp(aspect * 0.95, 0.46, 1.05);
    const still = 1 - p; // idle motion and pointer tilt fade out as the plate comes to rest

    // Start: a three-quarter view beside the headline. End: the crown plate face-on, centred.
    const startX = wide ? Math.min(1.05, aspect * 0.56) : 0;
    const startY = wide ? -0.05 : -0.62;
    g.position.set(
      MathUtils.lerp(startX, 0, travel) + s.x * 0.08 * still,
      MathUtils.lerp(startY, 0.24, travel) + Math.sin(t * 0.9) * 0.045 * still,
      0,
    );
    g.rotation.set(
      MathUtils.lerp(0.32 + s.y * 0.22, 0, p),
      MathUtils.lerp(-0.55 + s.x * 0.4, -Math.PI / 2 - Math.PI * 2, p) - (1 - intro) * Math.PI * 1.2,
      MathUtils.lerp(-0.22 + Math.sin(t * 0.45) * 0.05, 0, p),
    );
    g.scale.setScalar(base * MathUtils.lerp(1, wide ? 1.22 : 1.7, travel) * (0.6 + intro * 0.4));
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
function Visibility({ target }: { target: RefObject<HTMLElement | null> }) {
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
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 5], fov: 32 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={onReady}
    >
      <Visibility target={stage} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={6} color="#fff1d6" scale={[6, 2, 1]} position={[0, 4, 3]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={7} color="#ffbf6e" scale={[1.4, 6, 1]} position={[4, 0, 2]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4} color="#ffd9a6" scale={[1.4, 6, 1]} position={[-4, 0, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={2} color="#e2bd7f" scale={3} position={[0, -3, -4]} target={[0, 0, 0]} />
      </Environment>
      <ambientLight intensity={0.6} />
      <directionalLight position={[-3, 4, 5]} color="#ffe2bf" intensity={3.2} />
      <directionalLight position={[3, 2, -4]} color="#ffb35c" intensity={2.5} />
      <Dumbbell pose={pose} />
    </Canvas>
  );
}
