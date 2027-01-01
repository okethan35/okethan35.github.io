import { Suspense, useEffect, useMemo, useRef } from 'react';
import { PerspectiveCamera } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { GROCERY_JARS } from '../art/spices/jar';
import { Rack } from './components/3D/SpiceRack3D';
import { AISLES } from './data/aisles';

const RACK = AISLES.flatMap((aisle) => aisle.products ?? []).find((p) => p.kind === 'spice-rack');

// Eye level and far away, like everything else on the shelf
const CAMERA = { position: [0, 3.2, -30], fov: 11, near: 20 };
const lookAtRack = (camera) => camera?.lookAt(0, 0, 0);

const getGroceryArt = (spice, picture) => `/art/spices/grocery/${picture}_${spice.art}.webp`; // dev only

function Ready() {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 90) window.__captureReady = true;
  });
  return null;
}

/**
 * Dev-only page (?capture=rack) that renders a spice rack for the shelf.
 * scripts/build-stock.mjs photographs it. `mix` fills it with grocery spices, starting
 * that many jars in; without it, the jars are Ethan's.
 */
export default function RackCaptureApp() {
  const mix = new URLSearchParams(location.search).get('mix');
  const spices = useMemo(() => {
    if (mix === null) return RACK.spices;
    const start = Number(mix);
    return Array.from({ length: 15 }, (_, i) => ({
      id: i,
      art: GROCERY_JARS[(i * 5 + start) % GROCERY_JARS.length].id,
      rackSlot: { row: Math.floor(i / 5), col: i % 5 },
    }));
  }, [mix]);

  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    document.body.style.cssText = 'background: transparent; margin: 0; overflow: hidden;';
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <Canvas
        dpr={window.devicePixelRatio}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          gl.setClearColor('#000000', 0);
        }}
      >
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault ref={lookAtRack} {...CAMERA} />
          <Rack spices={spices} {...(mix !== null && { getArt: getGroceryArt, sign: '/art/spices/grocery/sign.webp', tags: [], hasSpill: false })} />
          <Ready />
        </Suspense>
      </Canvas>
    </div>
  );
}
