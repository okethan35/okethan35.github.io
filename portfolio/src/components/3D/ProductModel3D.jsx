import { useRef, useState, useEffect, useLayoutEffect, useMemo, useCallback, Suspense, memo } from 'react';
import { useGLTF, Clone } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../utils/deviceDetection';
import { disposeUploads } from '../../utils/disposeUploads';
import { createHeft } from '../../utils/heft';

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
 * The model, moved by springs (utils/heft). `isLive` is false while a still picture covers
 * it: until then it stands flat, just like the picture. `turnRef` lets the parent drag it
 * and `onMove` reports every new pose, both without React renders.
 */
const ModelContent = memo(function ModelContent({ modelPath, position, scale, rotationAngle = 0, isLive = false, isClose = false, modelRotation = [0, 0, 0], anisotropy = 16, turnRef, onReady, onMove }) {
  const { scene } = useGLTF(modelPath);
  const { invalidate, camera, gl, scene: stage } = useThree();
  const groupRef = useRef();
  const isReadyRef = useRef(false);
  const [heft] = useState(createHeft);
  const isMovingRef = useRef(false);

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

  const showPose = useCallback(() => {
    const { yaw, pitch, roll, lift } = heft.pose();
    const [x, y, z] = modelRotation;
    // Turned around its own upright axis first, then tipped as you see it
    groupRef.current.rotation.set(...[x + pitch, y + yaw, z + roll].map(THREE.MathUtils.degToRad));
    groupRef.current.position.set(position[0], position[1] + lift, position[2]);
    onMove?.(yaw, lift);
  }, [heft, modelRotation, position, onMove]);

  const move = useCallback(() => {
    if (!isMovingRef.current) isMovingRef.current = 'starting';
    invalidate();
  }, [invalidate]);

  // Before paint, so it never shows a wrong side
  useLayoutEffect(() => {
    heft.bringClose(isClose);
    if (isLive && !prefersReducedMotion()) {
      heft.turnTo(rotationAngle);
      move();
      return;
    }
    heft.place(rotationAngle);
    showPose();
    invalidate();
  }, [rotationAngle, isLive, isClose, heft, move, showPose, invalidate]);

  useFrame((_, seconds) => {
    if (!isMovingRef.current) return;
    // The first frame's clock includes all the time it stood still
    const isMoving = heft.step(isMovingRef.current === 'starting' ? 1 / 60 : seconds);
    isMovingRef.current = isMoving;
    showPose();
    if (isMoving) invalidate();
  });

  useEffect(() => {
    if (!turnRef) return undefined;
    const isCalm = prefersReducedMotion();
    turnRef.current = {
      grab: () => heft.grab(),
      hold: (yaw, pitch) => {
        if (isCalm) heft.place(yaw);
        else heft.hold(yaw, pitch);
        move();
      },
      release: (speed) => {
        if (isCalm) return heft.pose().yaw;
        const angle = heft.release(speed);
        move();
        return angle;
      },
      lookAt: (x, y) => {
        if (isCalm) return;
        heft.lookAt(x, y);
        move();
      },
      // The caller resizes the canvas on the page by the same amount, so draw right now:
      // a frame later, the product would wobble.
      zoom: (amount) => {
        camera.zoom = amount;
        camera.updateProjectionMatrix();
        gl.render(stage, camera);
      },
      goHome: () => {
        heft.goHome();
        move();
      },
    };
    return () => { turnRef.current = null; };
  }, [turnRef, heft, move, camera, gl, stage]);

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
    <group ref={groupRef} scale={scale}>
      <Clone 
        object={scene} 
        position={[-centerOffset.x, -centerOffset.y, -centerOffset.z]}
      />
    </group>
  );
});

const CENTER = [0, 0, 0];

export default function ProductModel3D({ position = CENTER, modelRotation = CENTER, ...props }) {
  return (
    <Suspense fallback={null}>
      <ModelContent position={position} modelRotation={modelRotation} {...props} />
    </Suspense>
  );
}
