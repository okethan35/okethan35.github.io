import { memo, useState } from 'react';
import { getLanding, getShelfFrame, getStillUrl } from '../../data/shelfFrames';
import { prefersReducedMotion } from '../../utils/deviceDetection';

const PERSPECTIVE = 1072; // px; the 3D camera's view of the same 1000px-tall card

/**
 * Front and back stills of an opened product, turned over like a card. The shelf image,
 * which is always loaded by now, stands in until the front arrives.
 */
const FocusedProductSprite = memo(function FocusedProductSprite({ product, rotationAngle = 0 }) {
  const [loaded, setLoaded] = useState({ front: false, back: false });
  // Rests on a side, never edge-on, and waits for the back before showing it.
  const halfTurns = Math.round(rotationAngle / 180);
  const isBackFacing = halfTurns % 2 !== 0 && loaded.back;
  const angle = isBackFacing ? halfTurns * 180 : Math.round(rotationAngle / 360) * 360;
  const shown = isBackFacing ? 'back' : 'front';

  return (
    <div className="absolute inset-0 pointer-events-none select-none" style={{ perspective: `${PERSPECTIVE}px` }}>
      <div
        className="absolute inset-0"
        style={{
          transform: `rotateY(${angle}deg)`,
          transformStyle: 'preserve-3d',
          transition: prefersReducedMotion() ? 'none' : 'transform 0.6s cubic-bezier(0.45, 0, 0.55, 1)',
        }}
      >
        {!loaded.front && <ShelfStandIn product={product} />}
        {['front', 'back'].map((view) => (
          <img
            key={view}
            src={getStillUrl(product, view)}
            alt={view === shown && loaded[view] ? `${product.title}, ${view}` : ''}
            draggable={false}
            onLoad={() => setLoaded((current) => ({ ...current, [view]: true }))}
            className="absolute inset-0 w-full h-full object-contain backface-hidden"
            style={{
              opacity: loaded[view] ? 1 : 0,
              transform: view === 'back' ? 'rotateY(180deg)' : 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
});

export default FocusedProductSprite;

/** The shelf image, sized and placed to match the opened product. */
function ShelfStandIn({ product }) {
  const frame = getShelfFrame(product);
  const { scaleX, scaleY, offsetY } = getLanding(product);
  return (
    <img
      src={getStillUrl(product, 'shelf')}
      alt=""
      draggable={false}
      className="absolute left-1/2 top-1/2 max-w-none backface-hidden"
      style={{
        width: frame.width / scaleX,
        height: frame.height / scaleY,
        transform: `translate(-50%, calc(-50% - ${offsetY / scaleY}px))`,
      }}
    />
  );
}
