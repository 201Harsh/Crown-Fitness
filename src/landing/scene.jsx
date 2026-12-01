import React, { useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei/core/Environment.js';
import { Lightformer } from '@react-three/drei/core/Lightformer.js';
import { Sparkles } from '@react-three/drei/core/Sparkles.js';
import { MathUtils, Object3D, Shape, Vector2, WebGLRenderer } from 'three';

// Profile of a bevelled weight plate, from the back centre to the front.
const profile = [
  [0, -.095], [.47, -.095], [.73, -.14], [.91, -.16], [.98, -.135],
  [1.03, -.08], [1.03, .08], [.98, .135], [.91, .16], [.76, .14],
  [.73, .095], [.49, .095], [.43, .116], [0, .116],
].map(([radius, depth]) => new Vector2(radius, depth));

const crown = new Shape();
crown.moveTo(-.62, -.24);
crown.quadraticCurveTo(0, -.15, .62, -.24);
crown.lineTo(.82, .28);
crown.quadraticCurveTo(.52, .04, .38, .07);
crown.quadraticCurveTo(.27, .11, .28, .32);
crown.quadraticCurveTo(.14, .17, .07, .29);
crown.lineTo(0, .48);
crown.lineTo(-.07, .29);
crown.quadraticCurveTo(-.14, .17, -.28, .32);
crown.quadraticCurveTo(-.27, .11, -.38, .07);
crown.quadraticCurveTo(-.52, .04, -.82, .28);
crown.lineTo(-.62, -.24);

const emboss = { depth: .045, bevelEnabled: true, bevelThickness: .015, bevelSize: .016, bevelSegments: 2, curveSegments: 10 };
const marks = Array.from({ length: 28 }, (_, index) => index * 2 * Math.PI / 28);

const iron = { color: '#2b241c', roughness: .32, metalness: .82 };
const gold = { color: '#f2c477', roughness: .2, metalness: 1 };
const chrome = { color: '#d9d2c8', roughness: .16, metalness: 1 };

function Engraving() {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const stamp = new Object3D();
    marks.forEach((angle, index) => {
      stamp.position.set(Math.cos(angle) * .833, Math.sin(angle) * .833, .157);
      stamp.rotation.z = angle;
      stamp.updateMatrix();
      mesh.current.setMatrixAt(index, stamp.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, marks.length]}>
      <boxGeometry args={[.05, .007, .008]} />
      <meshStandardMaterial {...gold} roughness={.4} />
    </instancedMesh>
  );
}

// One plate with its embossed face pointing along +z.
function Plate({ face = true }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <latheGeometry args={[profile, 96]} />
        <meshStandardMaterial {...iron} />
      </mesh>
      <mesh position={[0, 0, .122]}>
        <circleGeometry args={[.727, 72]} />
        <meshStandardMaterial color="#1a1611" roughness={.42} metalness={.7} />
      </mesh>
      {[.475, .745, .913, 1.03].map((radius) => (
        <mesh key={radius} position={[0, 0, radius > 1 ? .085 : radius > .8 ? .162 : .128]}>
          <torusGeometry args={[radius, radius > 1 ? .014 : .01, 8, 96]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      ))}
      {face && <Engraving />}
      {face && (
        <mesh position={[0, -.03, .137]} scale={.6}>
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
      <mesh>
        <cylinderGeometry args={[.052, .052, 1.86, 40]} />
        <meshStandardMaterial {...chrome} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[.06, .06, .66, 40]} />
        <meshStandardMaterial color="#2a2621" roughness={.7} metalness={.85} />
      </mesh>
      {[-.33, -.11, .11, .33].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[.064, .064, .012, 40]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[0, side * .42, 0]}>
            <cylinderGeometry args={[.11, .11, .09, 48]} />
            <meshStandardMaterial {...gold} />
          </mesh>
          <mesh position={[0, side * .93, 0]}>
            <cylinderGeometry args={[.09, .085, .07, 6]} />
            <meshStandardMaterial {...gold} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Dumbbell({ controller }) {
  const group = useRef(null);
  const smooth = useRef({ progress: 0, x: 0, y: 0 });

  useFrame((state, delta) => {
    const { pose } = controller;
    const s = smooth.current;
    const k = 1 - Math.exp(-delta * 6);
    s.progress += (pose.progress - s.progress) * k;
    s.x += (pose.x - s.x) * k;
    s.y += (pose.y - s.y) * k;
    const t = state.clock.elapsedTime;
    const intro = MathUtils.clamp(pose.intro, 0, 1);
    const easeIntro = 1 - Math.pow(1 - intro, 3);
    const g = group.current;
    g.rotation.set(
      .32 + s.y * .25 - s.progress * .6 + Math.sin(t * .6) * .04,
      -.55 + s.x * .45 + s.progress * Math.PI * 1.15 + (1 - easeIntro) * -Math.PI * 1.4,
      -.22 + Math.sin(t * .45) * .05 + s.progress * .55,
    );
    g.position.set(s.x * .08, Math.sin(t * .9) * .05 + s.progress * .2, s.progress * 2.1);
    const aspect = state.size.width / state.size.height;
    const base = MathUtils.clamp(aspect * .95, .44, 1);
    g.scale.setScalar(base * (.55 + easeIntro * .45));
  });

  const side = (x, sign, size, face) => (
    <group position={[x * sign, 0, 0]} rotation={[0, sign * Math.PI / 2, 0]} scale={size}>
      <Plate face={face} />
    </group>
  );

  return (
    <group ref={group}>
      <Bar />
      {[-1, 1].map((sign) => (
        <group key={sign}>
          {side(.565, sign, [.6, .6, .62], false)}
          {side(.78, sign, [.46, .46, .5], true)}
        </group>
      ))}
    </group>
  );
}

function Visibility({ target }) {
  const setFrameloop = useThree((state) => state.setFrameloop);
  useLayoutEffect(() => {
    let inView = true;
    const apply = () => setFrameloop(inView && !document.hidden ? 'always' : 'never');
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; apply(); });
    observer.observe(target);
    document.addEventListener('visibilitychange', apply);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', apply); };
  }, [setFrameloop, target]);
  return null;
}

export function mountScene(target) {
  const host = target.closest('.hero');
  const root = createRoot(target, {
    onUncaughtError: () => host?.classList.remove('has-scene'),
  });
  const controller = { pose: { progress: 0, x: 0, y: 0, intro: 0 } };
  const compact = window.matchMedia('(max-width: 700px)').matches;
  const events = new AbortController();
  root.render(
    <Canvas
      dpr={compact ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 0, 5], fov: 32 }}
      gl={(props) => new WebGLRenderer({ ...props, alpha: true, antialias: true, powerPreference: 'high-performance' })}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', () => host?.classList.remove('has-scene'), { signal: events.signal });
        gl.domElement.addEventListener('webglcontextrestored', () => host?.classList.add('has-scene'), { signal: events.signal });
        target.classList.add('is-ready');
        host?.classList.add('has-scene');
      }}
    >
      <Visibility target={target} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={6} color="#fff1d6" scale={[6, 2, 1]} position={[0, 4, 3]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={7} color="#ffbf6e" scale={[1.4, 6, 1]} position={[4, 0, 2]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4} color="#ffd9a6" scale={[1.4, 6, 1]} position={[-4, 0, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={2} color="#e2bd7f" scale={3} position={[0, -3, -4]} target={[0, 0, 0]} />
      </Environment>
      <ambientLight intensity={.6} />
      <directionalLight position={[-3, 4, 5]} color="#ffe2bf" intensity={3.2} />
      <directionalLight position={[3, 2, -4]} color="#ffb35c" intensity={2.5} />
      <pointLight position={[2.5, -1.5, 2]} color="#ff9d3d" intensity={6} distance={8} />
      <Dumbbell controller={controller} />
      <Sparkles count={compact ? 40 : 90} scale={[7, 4, 3]} size={compact ? 2.5 : 3.2} speed={.35} opacity={.8} color="#f0c987" noise={.6} />
    </Canvas>,
  );
  return {
    update(pose) {
      Object.assign(controller.pose, pose);
    },
    dispose() {
      events.abort();
      target.classList.remove('is-ready');
      host?.classList.remove('has-scene');
      root.unmount();
    },
  };
}
