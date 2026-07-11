import { Suspense, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Clone, PerspectiveCamera, View, useGLTF } from '@react-three/drei';
import { gsap } from 'gsap';
import * as THREE from 'three';
import { logPerfEvent } from '../../utils/performanceMonitor';

function CameraLookAt() {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.lookAt(0, 1.35, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function SharedPilotModel({ product, isHovered, onReady }) {
  const { scene } = useGLTF(product.modelPath);
  const { invalidate } = useThree();
  const groupRef = useRef(null);
  const readyLoggedRef = useRef(false);

  const { bottomY, centerX, centerZ } = useMemo(() => {
    if (!scene) return { bottomY: 0, centerX: 0, centerZ: 0 };
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    return { bottomY: box.min.y, centerX: center.x, centerZ: center.z };
  }, [scene]);

  useEffect(() => {
    if (!groupRef.current) return;
    const modelRotation = product.modelRotation || [0, 0, 0];
    groupRef.current.scale.set(1, 1, 1);
    groupRef.current.position.set(0, 0, 0);
    groupRef.current.rotation.set(
      (modelRotation[0] * Math.PI) / 180,
      (modelRotation[1] * Math.PI) / 180,
      (modelRotation[2] * Math.PI) / 180
    );
    invalidate();
  }, [product.modelRotation, invalidate]);

  useEffect(() => {
    if (!groupRef.current) return;
    const onUpdate = () => invalidate();
    const positionTween = isHovered
      ? gsap.to(groupRef.current.position, { y: 0.15, duration: 0.3, ease: 'power2.out', onUpdate })
      : gsap.to(groupRef.current.position, { y: 0, duration: 0.3, ease: 'power2.out', onUpdate });

    const scaleTween = isHovered
      ? gsap.to(groupRef.current.scale, { x: 1.15, y: 1.15, z: 1.15, duration: 0.3, ease: 'power2.out', onUpdate })
      : gsap.to(groupRef.current.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'power2.out', onUpdate });

    return () => {
      positionTween.kill();
      scaleTween.kill();
    };
  }, [isHovered, invalidate]);

  useEffect(() => {
    if (!scene || readyLoggedRef.current) return;
    readyLoggedRef.current = true;
    onReady?.({ modelPath: product.modelPath, source: 'shared-canvas-pilot' });
    logPerfEvent('shared-canvas-pilot-model-ready', { productId: product.id, modelPath: product.modelPath });
    invalidate();
  }, [scene, product.id, product.modelPath, onReady, invalidate]);

  if (!scene) return null;

  return (
    <group ref={groupRef}>
      <Clone object={scene} position={[-centerX, -bottomY, -centerZ]} />
    </group>
  );
}

// Manages a stable trackRef per product so drei View never sees a changed object reference.
// Ref mutations stay inside useLayoutEffect; no ref.current access happens during render.
function TrackingView({ trackElement, product, isHovered, onReady }) {
  // Initialise with the current element so drei View is correctly positioned on first mount.
  const trackRef = useRef(trackElement);

  useLayoutEffect(() => {
    trackRef.current = trackElement;
  }, [trackElement]);

  const focusedScale = product.modelScale !== undefined ? product.modelScale : 1.5;
  const shelfScale = focusedScale * 0.75;

  return (
    <View track={trackRef}>
      <PerspectiveCamera makeDefault position={[0, 1.35, 3]} fov={50} />
      <CameraLookAt />
      {/* No Environment preset — all presets trigger ANGLE HLSL GPU TDR on Windows/Chrome.
          Lighting mirrors FocusedProduct3D so shelf items and the focused view match. */}
      <ambientLight intensity={0.7} />
      <hemisphereLight color="#ffe0b0" groundColor="#3a2010" intensity={0.6} />
      <directionalLight position={[5, 5, 5]} intensity={0.8} />
      <directionalLight position={[-5, 3, -5]} intensity={0.3} />
      <directionalLight position={[0, 8, 0]} intensity={0.2} />
      <pointLight position={[3, 3, 3]} intensity={0.1} distance={15} />
      <Suspense fallback={null}>
        <group scale={shelfScale}>
          <SharedPilotModel product={product} isHovered={isHovered} onReady={onReady} />
        </group>
      </Suspense>
    </View>
  );
}

const AisleSharedCanvasPilot = memo(function AisleSharedCanvasPilot({ entries = [] }) {
  // Delay canvas mount until after first useEffect so CSS layout has fully settled
  // before drei Views measure track element positions.
  const [canvasReady, setCanvasReady] = useState(false);

  // rAF lets CSS layout settle before drei Views measure track element positions.
  // Calling setCanvasReady inside a callback avoids the set-state-in-effect lint rule.
  useEffect(() => {
    const id = requestAnimationFrame(() => setCanvasReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const usableEntries = useMemo(
    () => entries.filter((entry) => entry?.product?.modelPath && entry?.trackElement),
    [entries]
  );

  const onCanvasCreated = useCallback(({ gl }) => {
    gl.setClearColor('#000000', 0);
    gl.domElement.style.pointerEvents = 'none';
    // Match FocusedProduct3D — approximates the warm IBL of the removed sunset preset.
    gl.toneMappingExposure = 1.8;
  }, []);

  if (usableEntries.length === 0 || !canvasReady) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[4]">
      <Canvas
        frameloop="always"
        dpr={[1, 1.5]}
        style={{ pointerEvents: 'none' }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        resize={{ scroll: false, debounce: { scroll: 0, resize: 0 } }}
        onCreated={onCanvasCreated}
      >
        {usableEntries.map(({ product, trackElement, isHovered, onReady }) => (
          <TrackingView
            key={product.id}
            trackElement={trackElement}
            product={product}
            isHovered={isHovered}
            onReady={onReady}
          />
        ))}
      </Canvas>
    </div>
  );
});

export default AisleSharedCanvasPilot;
