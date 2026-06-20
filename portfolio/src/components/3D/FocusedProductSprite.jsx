import { memo } from 'react';

const FocusedProductSprite = memo(function FocusedProductSprite({
  product,
  rotationAngle = 0,
  onError,
}) {
  // Determine which face is showing based on rotation angle.
  // Matches the Three.js rotation logic: back face shows between 90° and 270°.
  const normalized = ((rotationAngle % 360) + 360) % 360;
  const isBackFacing = normalized > 90 && normalized < 270;

  const frontSrc = `/models/sprites/${product.id}_front.png`;
  const backSrc = `/models/sprites/${product.id}_back.png`;

  return (
    <div
      style={{
        width: '800px',
        height: '1000px',
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <img
        src={frontSrc}
        alt={product.title}
        onError={onError}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity: isBackFacing ? 0 : 1,
          transition: 'opacity 0.3s ease-in-out',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />
      <img
        src={backSrc}
        alt={`${product.title} back`}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity: isBackFacing ? 1 : 0,
          transition: 'opacity 0.3s ease-in-out',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />
    </div>
  );
});

export default FocusedProductSprite;
