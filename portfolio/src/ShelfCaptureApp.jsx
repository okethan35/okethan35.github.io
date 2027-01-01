import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Clone, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const BOX_FRONT = 0.2; // cereal box fronts sit at most this far forward

/**
 * Dev-only page (?capture=shelf) that renders one product exactly as it sits on the
 * shelf. scripts/capture-sprites.mjs photographs it; visitors only see the picture.
 * Keep the lighting in step with FocusedProduct3D, or products change on opening.
 */
function ShelfModel({ modelPath, scale, rotY, anchorTopY }) {
  const { scene } = useGLTF(modelPath);
  const gl = useThree((state) => state.gl);
  const frames = useRef(0);

  const { offset, z } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const front = ((box.max.z - box.min.z) / 2) * scale;
    return {
      offset: [-center.x, anchorTopY == null ? -box.min.y : -box.max.y, -center.z],
      // Stand deep products behind the plank's edge, or it cuts off their front.
      z: anchorTopY == null && front > BOX_FRONT ? -front : 0,
    };
  }, [scene, anchorTopY, scale]);

  useEffect(() => {
    const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    scene.traverse((o) => {
      if (!o.material?.map) return;
      o.material.map.anisotropy = anisotropy;
      o.material.map.needsUpdate = true;
    });
  }, [scene, gl]);

  useFrame(() => {
    frames.current += 1;
    if (frames.current === 5) window.__captureReady = true;
  });

  return (
    <group position={[0, anchorTopY ?? 0, z]} rotation={[0, (rotY * Math.PI) / 180, 0]} scale={scale}>
      <Clone object={scene} position={offset} />
    </group>
  );
}

export default function ShelfCaptureApp() {
  const params = new URLSearchParams(location.search);
  const number = (name) => Number(params.get(name));

  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    document.body.style.cssText = 'background: transparent; margin: 0; overflow: hidden;';
  }, []);

  return (
    <div style={{ width: number('width'), height: number('height') }}>
      <Canvas
        camera={{ position: [0, 1.35, 3], fov: 50 }}
        dpr={window.devicePixelRatio}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        onCreated={({ camera, gl }) => {
          gl.setClearColor('#000000', 0);
          gl.toneMappingExposure = 1.8;
          camera.lookAt(0, 1.35, 0);
        }}
      >
        <ambientLight intensity={0.7} />
        <hemisphereLight color="#ffe0b0" groundColor="#3a2010" intensity={0.6} />
        <directionalLight position={[-5, 5, 5]} intensity={0.8} />
        <directionalLight position={[5, 3, -5]} intensity={0.3} />
        <directionalLight position={[0, 8, 0]} intensity={0.2} />
        <pointLight position={[-3, 3, 3]} intensity={0.1} distance={15} />
        <Suspense fallback={null}>
          <ShelfModel
            modelPath={params.get('modelPath')}
            scale={number('scale')}
            rotY={number('rotY')}
            anchorTopY={params.has('anchorTopY') ? number('anchorTopY') : null}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
