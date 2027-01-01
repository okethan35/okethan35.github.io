import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Clone, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Dev-only sprite capture page — rendered when ?capture=1 is in the URL.
 *
 * Camera and model centering intentionally match FocusedProduct3D / ProductModel3D
 * so the sprite looks identical to the real-time view.
 *
 * URL params:
 *   productId  — used as the sprite filename stem
 *   modelPath  — e.g. /models/ethan_cereal_box.glb
 *   modelScale — numeric scale passed from product config (default 0.04)
 *   modelRotY  — Y-axis base rotation in degrees (default 0)
 *   angle      — additional rotation angle to render at (default 0)
 */
function CaptureModel({ modelPath, modelScale, modelRotY, angle }) {
  const { scene } = useGLTF(modelPath);
  const readyRef = useRef(false);

  // Match ProductModel3D: center the model at the world origin
  const centerOffset = useMemo(() => {
    if (!scene) return new THREE.Vector3();
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    return box.getCenter(new THREE.Vector3());
  }, [scene]);

  // Apply rotation declaratively so the first rendered frame already has the correct angle.
  const rotY = ((modelRotY + angle) * Math.PI) / 180;

  // Signal ready after the first frame that contains a loaded scene
  useFrame(() => {
    if (scene && !readyRef.current) {
      readyRef.current = true;
      // Extra RAF so the GPU has flushed the frame to the canvas bitmap
      requestAnimationFrame(() => {
        window.__captureReady = true;
      });
    }
  });

  if (!scene) return null;

  return (
    <group rotation={[0, rotY, 0]} scale={modelScale}>
      <Clone
        object={scene}
        position={[-centerOffset.x, -centerOffset.y, -centerOffset.z]}
      />
    </group>
  );
}

export default function SpriteCaptureApp() {
  const params = new URLSearchParams(location.search);
  const modelPath = params.get('modelPath') || '';
  const modelScale = Number(params.get('modelScale') || '0.04');
  const modelRotY = Number(params.get('modelRotY') || '0');
  const angle = Number(params.get('angle') || '0');

  // FocusedProduct3D halves the scale — match that here
  const displayScale = modelScale * 0.5;

  useEffect(() => {
    document.body.style.background = 'transparent';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.background = 'transparent';
  }, []);

  if (!modelPath) {
    return <div style={{ color: 'red', padding: 20 }}>Missing modelPath param</div>;
  }

  return (
    <div style={{ width: '800px', height: '1000px', background: 'transparent' }}>
      <Canvas
        // Match FocusedProduct3D camera exactly — camera at z=5, looking at origin
        camera={{ position: [0, 0, 5], fov: 50 }}
        frameloop="always"
        dpr={2}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          // preserveDrawingBuffer prevents WebGL clearing the bitmap between frames,
          // which would cause Playwright to screenshot a blank canvas
          preserveDrawingBuffer: true,
        }}
        style={{ width: '100%', height: '100%' }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.toneMappingExposure = 1.8;
        }}
      >
        {/* Match FocusedProduct3D lighting exactly (no Environment — avoids GPU context loss) */}
        <ambientLight intensity={0.7} />
        <directionalLight position={[-5, 5, 5]} intensity={0.8} />
        <directionalLight position={[5, 3, -5]} intensity={0.3} />
        <directionalLight position={[0, 8, 0]} intensity={0.2} />
        <pointLight position={[-3, 3, 3]} intensity={0.1} distance={15} />
        <hemisphereLight color="#ffe0b0" groundColor="#3a2010" intensity={0.6} />
        <Suspense fallback={null}>
          <CaptureModel
            modelPath={modelPath}
            modelScale={displayScale}
            modelRotY={modelRotY}
            angle={angle}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
