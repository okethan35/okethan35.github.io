import { useRef, useEffect, useLayoutEffect, useMemo, Suspense, memo } from 'react';
import { useGLTF, Clone } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { gsap } from 'gsap';
import * as THREE from 'three';

/**
 * Hook to improve texture quality with anisotropic filtering
 * Applies to all textures in the scene for crisp text and details
 */
function useImproveTextures(scene, anisotropyLevel = 16) {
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
          // Apply anisotropic filtering
          tex.anisotropy = anisotropy;
          // Use better texture filtering for sharper results
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          // Generate mipmaps if not already present
          if (tex.generateMipmaps !== false) {
            tex.generateMipmaps = true;
          }
          tex.needsUpdate = true;
        });
      });
    });
  }, [scene, gl, anisotropyLevel]);
}

/**
 * 3D Product Model Component
 */
const ModelContent = memo(function ModelContent({ modelPath, position, scale, rotationAngle = 0, immediate = false, modelRotation = [0, 0, 0], anisotropy = 16, onCenterReady }) {
  const { scene } = useGLTF(modelPath);
  const { invalidate, camera } = useThree();
  const groupRef = useRef();

  // Apply anisotropic filtering to improve texture quality
  useImproveTextures(scene, anisotropy);

  // Calculate center offset once when scene loads
  const centerOffset = useMemo(() => {
    if (!scene) return new THREE.Vector3();
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    return box.getCenter(new THREE.Vector3());
  }, [scene]);

  // Set initial modelRotation synchronously before paint to avoid flash of wrong face.
  // Only on mount/modelRotation change - do NOT include rotationAngle so flip animates.
  useLayoutEffect(() => {
    if (!groupRef.current) return;
    groupRef.current.rotation.set(
      (modelRotation[0] * Math.PI) / 180,
      (modelRotation[1] * Math.PI) / 180,
      (modelRotation[2] * Math.PI) / 180
    );
    invalidate();
  }, [modelRotation, invalidate]);

  // Animate rotation in 3D space (Three.js rotation) with cleanup
  useEffect(() => {
    if (!groupRef.current || !scene) return;
    
    // Convert degrees to radians for Three.js, add modelRotation offset
    const baseRotationY = (modelRotation[1] * Math.PI) / 180;
    const rotationRadians = (rotationAngle * Math.PI) / 180;
    const targetY = baseRotationY + rotationRadians;
    
    if (immediate) {
      groupRef.current.rotation.y = targetY;
      invalidate();
      return;
    }

    const tween = gsap.to(groupRef.current.rotation, {
      y: targetY,
      duration: 0.6,
      ease: 'power2.inOut',
      onUpdate: () => invalidate(),
    });

    return () => tween.kill();
  }, [rotationAngle, immediate, scene, modelRotation, invalidate]);

  useEffect(() => {
    if (scene) invalidate();
  }, [scene, invalidate]);

  // Report the projected canvas position of the model's geometric center to the parent.
  // Because ModelContent offsets Clone by -centerOffset, the bbox center is always at
  // world origin (0,0,0), which projects to canvas center (400,500). This effect runs
  // anyway so callers get a verified value rather than assuming.
  useEffect(() => {
    if (!groupRef.current || !scene || !onCenterReady) return;
    groupRef.current.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(groupRef.current);
    const worldCenter = box.getCenter(new THREE.Vector3()).project(camera);
    // FocusedProduct3D always creates an 800×1000 canvas. Use those constants
    // directly: R3F's ResizeObserver fires during GSAP parent scaling and
    // overwrites canvas.style.width via gl.setSize(), so any DOM measurement
    // (clientWidth, getBoundingClientRect) returns the mid-animation size.
    const cx = (worldCenter.x + 1) / 2 * 800;
    const cy = (1 - worldCenter.y) / 2 * 1000;
    console.warn('[ProductModel3D] onCenterReady CSS pos:', cx.toFixed(1), cy.toFixed(1));
    onCenterReady(cx, cy);
  }, [scene, modelRotation, camera, onCenterReady]);

  if (!scene) {
    return null;
  }

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <Clone 
        object={scene} 
        position={[-centerOffset.x, -centerOffset.y, -centerOffset.z]}
      />
    </group>
  );
});

export default function ProductModel3D({
  modelPath,
  position = [0, 0, 0],
  scale = 1,
  rotationAngle = 0,
  immediate = false,
  modelRotation = [0, 0, 0],
  anisotropy = 16,
  onCenterReady,
}) {
  return (
    <Suspense fallback={null}>
      <ModelContent
        modelPath={modelPath}
        position={position}
        scale={scale}
        rotationAngle={rotationAngle}
        immediate={immediate}
        modelRotation={modelRotation}
        anisotropy={anisotropy}
        onCenterReady={onCenterReady}
      />
    </Suspense>
  );
}
