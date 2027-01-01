import { Suspense, memo } from 'react';
import { Canvas } from '@react-three/fiber';
import ProductModel3D from './ProductModel3D';
import { isTouchScreen } from '../../utils/windowShape';

// The card is shown at 2x, so 2x density is 1:1 on a standard screen. Sharper screens
// get more, up to 3x. Phones show the card smaller and have less memory, so 2x is plenty.
const getDensity = () => (isTouchScreen() ? 2 : Math.min(3, 2 * Math.max(1, window.devicePixelRatio || 1)));

const FocusedProduct3D = memo(function FocusedProduct3D({ product, rotationAngle = 0, isLive, isClose, turnRef, onReady, onMove, onContextLost }) {
  if (!product.modelPath) {
    return null;
  }

  // Reduce scale by half to compensate for doubled canvas size (400->800, 500->1000)
  const baseScale = product.modelScale !== undefined ? product.modelScale : 1.5;
  const modelScale = baseScale * 0.5;

  return (
    <div
      style={{
        width: '800px',
        height: '1000px',
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        // Draw only when something changes. ProductModel3D asks for frames as it turns.
        frameloop="demand"
        dpr={getDensity()}
        // Measure layout size, not on-screen size. The parent is scaled by GSAP, and the
        // default would resize the canvas mid-zoom or when the window changes.
        resize={{ scroll: false, offsetSize: true }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'default',
          stencil: false,
          // Preserve the framebuffer across compositing cycles so the canvas
          // is not blank when its parent div transitions from opacity:0 to opacity:1.
          preserveDrawingBuffer: true,
        }}
        style={{
          width: '100%',
          height: '100%',
          overflow: 'visible',
          pointerEvents: 'none', // OpenedProduct handles clicks and drags
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', () => onContextLost?.(), { once: true });
          gl.setClearColor('#000000', 0);
          // Keep in step with ShelfCaptureApp and SpriteCaptureApp.
          // Cannot use Environment directly (GPU TDR context loss on Windows/Chrome ANGLE).
          gl.toneMappingExposure = 1.8;
          gl.sortObjects = true;
        }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[-5, 5, 5]} intensity={0.8} />
        <directionalLight position={[5, 3, -5]} intensity={0.3} />
        <directionalLight position={[0, 8, 0]} intensity={0.2} />
        <pointLight position={[-3, 3, 3]} intensity={0.1} distance={15} />
        {/* Hemisphere light simulates warm sky/ground IBL without Environment's HLSL
            shader compilation (which caused GPU TDR context loss on Windows/Chrome ANGLE). */}
        <hemisphereLight color="#ffe0b0" groundColor="#3a2010" intensity={0.6} />

        <Suspense fallback={null}>
          <ProductModel3D
            modelPath={product.modelPath}
            scale={modelScale}
            rotationAngle={rotationAngle}
            isLive={isLive}
            isClose={isClose}
            modelRotation={product.modelRotation}
            anisotropy={16}
            turnRef={turnRef}
            onReady={onReady}
            onMove={onMove}
          />
        </Suspense>
      </Canvas>
    </div>
  );
});

export default FocusedProduct3D;
