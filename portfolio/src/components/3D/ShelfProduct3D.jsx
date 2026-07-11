import { useRef, useEffect, useMemo, Suspense, memo } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF, Clone } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { gsap } from 'gsap';
import * as THREE from 'three';
import { logPerfEvent } from '../../utils/performanceMonitor';

/**
 * Hook to improve texture quality with anisotropic filtering
 * Applies to all textures in the scene for crisp text and details
 */
function useImproveTextures(scene, anisotropyLevel = 8) {
  const { gl } = useThree();

  useEffect(() => {
    if (!scene) return;
    
    const max = gl.capabilities.getMaxAnisotropy();
    const anisotropy = Math.min(anisotropyLevel, max);
    
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        [
          m.map,
          m.normalMap,
          m.roughnessMap,
          m.metalnessMap,
          m.aoMap,
          m.emissiveMap,
        ].forEach((tex) => {
          if (!tex) return;
          tex.anisotropy = anisotropy;
          tex.needsUpdate = true;
        });
      });
    });
  }, [scene, gl, anisotropyLevel]);
}

/**
 * 3D Model for shelf display
 */
const ShelfModelContent = memo(function ShelfModelContent({
  modelPath,
  isHovered,
  modelRotation = [0, 0, 0],
  onReady,
  productId,
  onRegisterInvalidate,
}) {
  const { scene } = useGLTF(modelPath);
  const { invalidate } = useThree();
  const groupRef = useRef();
  const readyLoggedRef = useRef(false);

  useImproveTextures(scene, 8);

  // Expose this canvas's invalidate() to the parent so the aisle-return handler can
  // force a fresh frame on opacity restore (Issue 7 — demand canvas won't redraw on its own).
  useEffect(() => {
    if (!productId || !onRegisterInvalidate) return undefined;
    onRegisterInvalidate(productId, invalidate);
    return () => onRegisterInvalidate(productId, null);
  }, [productId, onRegisterInvalidate, invalidate]);

  const { bottomY, centerX, centerZ } = useMemo(() => {
    if (!scene) return { bottomY: 0, centerX: 0, centerZ: 0 };
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    return { bottomY: box.min.y, centerX: center.x, centerZ: center.z };
  }, [scene]);

  useEffect(() => {
    if (!groupRef.current) return;
    groupRef.current.scale.set(1, 1, 1);
    groupRef.current.position.set(0, 0, 0);
    groupRef.current.rotation.set(
      (modelRotation[0] * Math.PI) / 180,
      (modelRotation[1] * Math.PI) / 180,
      (modelRotation[2] * Math.PI) / 180
    );
    invalidate();
  }, [modelRotation, invalidate]);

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
    onReady?.({ modelPath, source: 'shelf' });
    logPerfEvent('shelf-model-ready', { modelPath });
    invalidate();
  }, [scene, onReady, modelPath, invalidate]);

  if (!scene) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Place bottom of model at y=0 so it sits flush on shelf plank */}
      <Clone
        object={scene}
        position={[-centerX, -bottomY, -centerZ]}
      />
    </group>
  );
});

const ShelfProduct3D = memo(function ShelfProduct3D({ product, isHovered, onReady, onRegisterInvalidate }) {
  const focusedScale = product.modelScale !== undefined ? product.modelScale : 1.5;
  // Camera is at y=1.35, fov=50, z=3 → visible y range ≈ [-0.05, 2.75]
  // Model bottom at y=0 (from bbox offset) → sits flush at canvas bottom
  const shelfScale = focusedScale * 0.75;

  useEffect(() => {
    if (!product.modelPath) return undefined;
    logPerfEvent('shelf-product-canvas-mount', {
      productId: product.id,
      modelPath: product.modelPath,
    });
    return () => {
      logPerfEvent('shelf-product-canvas-unmount', {
        productId: product.id,
      });
    };
  }, [product.id, product.modelPath]);

  if (!product.modelPath) {
    return null;
  }

  return (
    <div
      style={{
        width: '220px',
        height: '270px',
        overflow: 'visible',
        position: 'relative',
      }}
    >
      <Canvas
        frameloop="demand"
        camera={{ position: [0, 1.35, 3], fov: 50 }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          // Retain the last rendered frame while the canvas is hidden (opacity:0 during
          // item-focused state). Without this, frameloop="demand" canvases may have their
          // draw buffer cleared by the browser, causing a blank-frame flash on reveal.
          preserveDrawingBuffer: true,
        }}
        style={{
          width: '220px',
          height: '270px',
          position: 'relative',
        }}
        resize={{ scroll: false, debounce: { scroll: 0, resize: 0 } }}
        onCreated={({ camera, gl }) => {
          gl.setClearColor('#000000', 0);
          gl.setSize(220, 270);
          // Match FocusedProduct3D — approximates the warm IBL of the removed sunset preset.
          gl.toneMappingExposure = 1.8;
          camera.lookAt(0, 1.35, 0);
          camera.updateProjectionMatrix();
        }}
      >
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
            <ShelfModelContent
              modelPath={product.modelPath}
              isHovered={isHovered}
              modelRotation={product.modelRotation || [0, 0, 0]}
              onReady={onReady}
              productId={product.id}
              onRegisterInvalidate={onRegisterInvalidate}
            />
          </group>
        </Suspense>
      </Canvas>
    </div>
  );
});

export default ShelfProduct3D;

