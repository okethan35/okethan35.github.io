import { useRef, useEffect, useLayoutEffect, useMemo, Suspense, memo } from 'react';
import { useGLTF, Clone } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { gsap } from 'gsap';
import * as THREE from 'three';
import { disposeUploads } from '../../utils/disposeUploads';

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
const ModelContent = memo(function ModelContent({ modelPath, position, scale, rotationAngle = 0, immediate = false, modelRotation = [0, 0, 0], anisotropy = 16, turnRef, onReady }) {
  const { scene } = useGLTF(modelPath);
  const { invalidate } = useThree();
  const groupRef = useRef();
  const isReadyRef = useRef(false);

  // Apply anisotropic filtering to improve texture quality
  useImproveTextures(scene, anisotropy);

  // The model stays cached, so free what this canvas uploaded to the graphics card.
  // Otherwise the cache keeps every closed canvas in memory.
  useEffect(() => () => disposeUploads(scene), [scene]);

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

  // Let the parent turn the model directly while dragging, without React renders.
  useEffect(() => {
    if (!turnRef) return undefined;
    const base = modelRotation[1];
    turnRef.current = {
      get: () => THREE.MathUtils.radToDeg(groupRef.current.rotation.y) - base,
      set: (degrees) => {
        gsap.killTweensOf(groupRef.current.rotation);
        groupRef.current.rotation.y = THREE.MathUtils.degToRad(degrees + base);
        invalidate();
      },
      // Turn the short way round to an angle, whatever is in progress.
      face: (degrees) => {
        const { rotation } = groupRef.current;
        const target = THREE.MathUtils.degToRad(degrees + base);
        const fullTurn = 2 * Math.PI;
        gsap.to(rotation, {
          y: target + Math.round((rotation.y - target) / fullTurn) * fullTurn,
          duration: 0.6,
          ease: 'power2.inOut',
          overwrite: true,
          onUpdate: invalidate,
        });
      },
    };
    return () => { turnRef.current = null; };
  }, [turnRef, modelRotation, invalidate]);

  // Tell the parent once the first frame has reached the screen.
  useFrame(() => {
    if (isReadyRef.current) return;
    isReadyRef.current = true;
    requestAnimationFrame(() => onReady?.());
  });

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
  turnRef,
  onReady,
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
        turnRef={turnRef}
        onReady={onReady}
      />
    </Suspense>
  );
}
