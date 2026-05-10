import { Suspense, memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Clone, Environment, PerspectiveCamera, View, useGLTF } from '@react-three/drei';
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

const AisleSharedCanvasPilot = memo(function AisleSharedCanvasPilot({ entries = [] }) {
  const trackRefsMap = useRef({});
  // Delay canvas mount until after first useEffect so CSS layout has fully settled
  // before drei Views measure track element positions.
  const [canvasReady, setCanvasReady] = useState(false);

  useEffect(() => {
    setCanvasReady(true);
  }, []);

  const usableEntries = entries.filter(
    (entry) => entry?.product?.modelPath && entry?.trackElement
  );

  // Keep stable ref objects — drei View re-initialises its scissor when track reference
  // changes, so we must not recreate the object on every render. Only .current is updated.
  usableEntries.forEach(({ product, trackElement }) => {
    if (!trackRefsMap.current[product.id]) {
      trackRefsMap.current[product.id] = { current: null };
    }
    trackRefsMap.current[product.id].current = trackElement;
  });

  if (usableEntries.length === 0 || !canvasReady) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[4]">
      <Canvas
        frameloop="always"
        dpr={[1, 2]}
        style={{ pointerEvents: 'none' }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        resize={{ scroll: false, debounce: { scroll: 0, resize: 0 } }}
        onCreated={({ gl }) => {
          gl.setClearColor('#000000', 0);
          gl.domElement.style.pointerEvents = 'none';
        }}
      >
        {usableEntries.map(({ product, isHovered, onReady }) => {
          const focusedScale = product.modelScale !== undefined ? product.modelScale : 1.5;
          const shelfScale = focusedScale * 0.75;
          const trackRef = trackRefsMap.current[product.id];
          return (
            <View key={product.id} track={trackRef}>
              <PerspectiveCamera makeDefault position={[0, 1.35, 3]} fov={50} />
              <CameraLookAt />
              <ambientLight intensity={0.2} />
              <directionalLight position={[5, 5, 5]} intensity={0.5} />
              <directionalLight position={[-5, 3, -5]} intensity={0.15} />
              <directionalLight position={[0, 8, 0]} intensity={0.08} />
              <pointLight position={[3, 3, 3]} intensity={0.03} distance={10} />
              <Environment preset="sunset" />
              <Suspense fallback={null}>
                <group scale={shelfScale}>
                  <SharedPilotModel product={product} isHovered={isHovered} onReady={onReady} />
                </group>
              </Suspense>
            </View>
          );
        })}
      </Canvas>
    </div>
  );
});

export default AisleSharedCanvasPilot;
