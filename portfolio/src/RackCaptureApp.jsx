import { Suspense, use, useEffect, useMemo, useRef } from 'react';
import { PerspectiveCamera } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Rack, RackLights } from './components/3D/SpiceRack3D';
import { AISLES } from './data/aisles';

const RACK = AISLES.flatMap((aisle) => aisle.products ?? []).find((p) => p.kind === 'spice-rack');

// Eye level and far away, like everything else on the shelf
const CAMERA = { position: [0, 4.5, -30], fov: 9, near: 20 };
const lookAtRack = (camera) => camera?.lookAt(0, 0, 0);

const GROCERY_SPICES = [
  ['Paprika', '#c2352b'], ['Turmeric', '#e39a24'], ['Oregano', '#5f7355'], ['Cinnamon', '#8a4a22'], ['Curry', '#d9a404'],
  ['Basil', '#3f7a45'], ['Chili', '#d8322f'], ['Cumin', '#a9743a'], ['Saffron', '#e2711d'], ['Thyme', '#7d9440'],
  ['Pepper', '#4a4038'], ['Ginger', '#d9b26a'], ['Cloves', '#5a2a14'], ['Sesame', '#e3cf9c'], ['Sumac', '#8c2340'],
];

const labelFont = document.fonts.load('92px Bungee');

function draw(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  paint(ctx);
  return canvas.toDataURL();
}

function grocerySpice([name, color], i) {
  const labelTexture = draw(512, 768, (ctx) => {
    ctx.fillStyle = '#fff5e0';
    ctx.fillRect(0, 0, 512, 768);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 512, 90);
    ctx.fillRect(0, 678, 512, 90);
    ctx.beginPath();
    ctx.arc(256, 270, 120, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#fff5e0';
    ctx.beginPath();
    ctx.ellipse(256, 270, 36, 84, 0.6, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#2b1b17';
    ctx.font = '92px Bungee';
    ctx.fillText(name.toUpperCase(), 256, 530, 470);
  });
  const lidTexture = draw(512, 512, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#fff5e0';
    ctx.beginPath();
    ctx.arc(256, 256, 214, 0, 7);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(256, 256, 60, 140, 0.6, 0, 7);
    ctx.fill();
  });
  return { id: name, name, color, labelTexture, lidTexture, rackSlot: { row: Math.floor(i / 5), col: i % 5 } };
}

function Ready() {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 10) window.__captureReady = true;
  });
  return null;
}

/**
 * Dev-only page (?capture=rack) that renders a spice rack for the shelf.
 * scripts/build-stock.mjs photographs it. `mix` fills it with grocery spices, starting
 * that many jars in; without it, the jars are Ethan's.
 */
export default function RackCaptureApp() {
  use(labelFont);
  const mix = new URLSearchParams(location.search).get('mix');
  const spices = useMemo(() => {
    if (mix === null) return RACK.spices;
    const start = Number(mix);
    return GROCERY_SPICES.map((_, i) => grocerySpice(GROCERY_SPICES[(i * 4 + start) % GROCERY_SPICES.length], i));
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
          gl.toneMappingExposure = 1.8;
        }}
      >
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault ref={lookAtRack} {...CAMERA} />
          <RackLights />
          <Rack spices={spices} jarAssets={mix === null ? RACK.jarAssets : { ...RACK.jarAssets, board: '#F3DDB0', sign: null }} />
          <Ready />
        </Suspense>
      </Canvas>
    </div>
  );
}
