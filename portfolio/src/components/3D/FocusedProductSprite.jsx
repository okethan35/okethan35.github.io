import { memo } from 'react';

// Cache-buster for the static sprite PNGs. Sprites are re-captured in place (same
// filename) by `npm run sprites`, so the browser/dev-server HTTP cache can serve a
// stale copy after a model's size/art changes — making the zoom-in animation show the
// old sprite even though the file on disk is new. Bump this whenever sprites are
// regenerated so the URL changes and the new PNG is fetched.
const SPRITE_VERSION = 2;

const FocusedProductSprite = memo(function FocusedProductSprite({
  product,
  rotationAngle = 0,
  onError,
}) {
  // Determine which face is showing based on rotation angle.
  // Matches the Three.js rotation logic: back face shows between 90° and 270°.
  const normalized = ((rotationAngle % 360) + 360) % 360;
  const isBackFacing = normalized > 90 && normalized < 270;

  const frontSrc = `/models/sprites/${product.id}_front.png?v=${SPRITE_VERSION}`;
  const backSrc = `/models/sprites/${product.id}_back.png?v=${SPRITE_VERSION}`;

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
