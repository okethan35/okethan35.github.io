import { memo, useState } from 'react';
import { getLanding, getShelfFrame, getStillUrl } from '../../data/shelfFrames';

/**
 * Front and back stills of an opened product, crossfaded as it turns. The shelf image,
 * which is always loaded by now, stands in until the front arrives.
 */
const FocusedProductSprite = memo(function FocusedProductSprite({ product, rotationAngle = 0 }) {
  const [loaded, setLoaded] = useState({ front: false, back: false });
  const normalized = ((rotationAngle % 360) + 360) % 360;
  const isBackFacing = normalized > 90 && normalized < 270;
  const shown = isBackFacing && loaded.back ? 'back' : 'front';

  return (
    <>
      {!loaded.front && shown === 'front' && <ShelfStandIn product={product} />}
      {['front', 'back'].map((view) => (
        <img
          key={view}
          src={getStillUrl(product, view)}
          alt={view === shown && loaded[view] ? `${product.title}, ${view}` : ''}
          draggable={false}
          onLoad={() => setLoaded((current) => ({ ...current, [view]: true }))}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
          style={{
            opacity: view === shown && loaded[view] ? 1 : 0,
            // No fade for the first image: it replaces the stand-in at once.
            transition: loaded.front && loaded.back ? 'opacity 0.3s ease-in-out' : 'none',
          }}
        />
      ))}
    </>
  );
});

export default FocusedProductSprite;

/** The shelf image, sized and placed to match the opened product. */
function ShelfStandIn({ product }) {
  const frame = getShelfFrame(product);
  const { scale, offsetY } = getLanding(product);
  return (
    <img
      src={getStillUrl(product, 'shelf')}
      alt=""
      draggable={false}
      className="absolute left-1/2 top-1/2 max-w-none pointer-events-none select-none"
      style={{
        width: frame.width / scale,
        height: frame.height / scale,
        transform: `translate(-50%, calc(-50% - ${offsetY / scale}px))`,
      }}
    />
  );
}
