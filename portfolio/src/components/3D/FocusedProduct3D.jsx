import { Suspense, memo } from 'react';
import { Canvas } from '@react-three/fiber';
import ProductModel3D from './ProductModel3D';

const FocusedProduct3D = memo(function FocusedProduct3D({ product, rotationAngle = 0, immediate = false, onFaceOffset }) {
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
        frameloop="always"
        // dpr=3: the card is CSS-scaled by 2.75× at item-focused. Without extra resolution
        // the 800×1000 canvas appears blurry. 3× keeps pixel density ≈ 1:1 at scale 2.75.
        dpr={3}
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
        }}
        onCreated={({ gl }) => {
          gl.setClearColor('#000000', 0);
          // Boosted to approach the warm IBL of ShelfProduct3D's Environment preset="sunset".
          // Cannot use Environment directly (GPU TDR context loss on Windows/Chrome ANGLE).
          gl.toneMappingExposure = 1.8;
          gl.sortObjects = true;
        }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 5, 5]} intensity={0.8} />
        <directionalLight position={[-5, 3, -5]} intensity={0.3} />
        <directionalLight position={[0, 8, 0]} intensity={0.2} />
        <pointLight position={[3, 3, 3]} intensity={0.1} distance={15} />
        {/* Hemisphere light simulates warm sky/ground IBL without Environment's HLSL
            shader compilation (which caused GPU TDR context loss on Windows/Chrome ANGLE). */}
        <hemisphereLight color="#ffe0b0" groundColor="#3a2010" intensity={0.6} />

        <Suspense fallback={null}>
          <ProductModel3D
            modelPath={product.modelPath}
            scale={modelScale}
            rotationAngle={rotationAngle}
            immediate={immediate}
            modelRotation={product.modelRotation || [0, 0, 0]}
            anisotropy={16}
            onCenterReady={onFaceOffset}
          />
        </Suspense>
      </Canvas>
    </div>
  );
});

export default FocusedProduct3D;
