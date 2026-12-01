'use client';

import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { type RefObject, Suspense, useMemo, useRef } from 'react';
import { BackSide, FrontSide, type Group, type Mesh, type MeshBasicMaterial, SRGBColorSpace, type Texture, TextureLoader } from 'three';
import { Visibility } from './DumbbellScene';

export type RingPose = { progress: number };

const CARD_RATIO = 1.22; // height ÷ width of every card

/** Crops a texture like CSS object-fit: cover, so posters and landscape photos sit in the same card shape. */
function cover(texture: Texture, cardAspect: number, mirror = false) {
  const image = texture.image as { width: number; height: number };
  const imageAspect = image.width / image.height;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (imageAspect > cardAspect) {
    texture.repeat.set(cardAspect / imageAspect, 1);
    texture.offset.set((1 - texture.repeat.x) / 2, 0);
  } else {
    texture.repeat.set(1, imageAspect / cardAspect);
    texture.offset.set(0, (1 - texture.repeat.y) / 2);
  }
  if (mirror) {
    texture.repeat.x *= -1;
    texture.offset.x = 1 - texture.offset.x;
  }
  texture.needsUpdate = true;
}

function Ring({ images, pose, radius }: { images: string[]; pose: RefObject<RingPose>; radius: number }) {
  const group = useRef<Group>(null);
  const textures = useLoader(TextureLoader, images);
  const count = images.length;
  const slice = (Math.PI * 2) / count;
  const arc = slice * 0.84; // the gap between cards
  const width = radius * arc;
  const height = width * CARD_RATIO;

  // One outward-facing and one inward-facing copy of each texture, so cards read correctly on both sides of the ring.
  const pairs = useMemo(() => textures.map((texture) => {
    const front = texture.clone();
    const back = texture.clone();
    cover(front, width / height);
    cover(back, width / height, true);
    return { front, back };
  }), [textures, width, height]);

  const meshes = useRef<Mesh[]>([]);
  const smooth = useRef(0);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    smooth.current += ((pose.current?.progress ?? 0) - smooth.current) * (1 - Math.exp(-delta * 5));
    g.rotation.y = state.clock.elapsedTime * 0.06 + smooth.current * Math.PI * 1.1;
    // Cards fade as they turn away, like the far side of a room.
    for (const mesh of meshes.current) {
      if (!mesh) continue;
      const angle = (mesh.userData.angle as number) + g.rotation.y;
      const facing = Math.cos(angle); // 1 = nearest the camera
      const material = mesh.material as MeshBasicMaterial;
      material.opacity = mesh.userData.inner ? 0.1 + Math.max(0, -facing) * 0.32 : 0.15 + Math.max(0, facing) * 0.85;
    }
  });

  return (
    <group ref={group}>
      {pairs.map(({ front, back }, index) => {
        const thetaStart = index * slice - arc / 2;
        const centre = index * slice;
        return (
          <group key={images[index]}>
            {[false, true].map((inner) => (
              <mesh
                key={String(inner)}
                ref={(mesh) => { if (mesh) { meshes.current[index * 2 + Number(inner)] = mesh; mesh.userData = { angle: centre, inner }; } }}
              >
                <cylinderGeometry args={[radius, radius, height, 24, 1, true, thetaStart, arc]} />
                <meshBasicMaterial map={inner ? back : front} side={inner ? BackSide : FrontSide} transparent depthWrite={false} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function Rig({ compact }: { compact: boolean }) {
  // The camera looks down on the ring from above, as in the reference.
  useFrame(({ camera }) => {
    camera.position.set(0, compact ? 5.2 : 5.6, compact ? 11.5 : 10.5);
    camera.lookAt(0, compact ? -0.8 : -1, 0);
  });
  return null;
}

export default function RingScene({ images, pose, stage, onReady }: { images: string[]; pose: RefObject<RingPose>; stage: RefObject<HTMLElement | null>; onReady: () => void }) {
  const compact = typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches;
  const radius = compact ? 3.2 : 4.6;
  return (
    <Canvas dpr={[1, 2]} camera={{ fov: 34 }} gl={{ alpha: true, antialias: true }} onCreated={onReady}>
      <Visibility target={stage} />
      <Rig compact={compact} />
      <Suspense fallback={null}>
        <Ring images={images} pose={pose} radius={radius} />
      </Suspense>
    </Canvas>
  );
}
