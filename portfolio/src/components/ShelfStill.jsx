import { getShelfFrame, getStillUrl } from '../data/shelfFrames';

// Falls on the back panel, away from the light at the upper left.
const CAST_SHADOW = 'drop-shadow(9px 4px 6px rgba(92, 38, 14, 0.42))';

/**
 * Photograph of the 3D model in its slot, with its shadows, captured by `npm run sprites`.
 * An opened product wears the same picture as it leaves and lands (OpenedProduct), so the
 * two can trade places without a visible change.
 */
export default function ShelfStill({ product, isActive = false }) {
  const frame = getShelfFrame(product);
  return (
    <>
      {product.placement !== 'hanging-left' && <div className="shelf-contact" />}
      <img
        src={getStillUrl(product, 'shelf')}
        alt=""
        draggable={false}
        decoding="sync" // there in the same frame it is asked for
        width={frame.width}
        height={frame.height}
        style={{
          display: 'block',
          maxWidth: 'none',
          position: 'relative',
          filter: CAST_SHADOW,
          transform: isActive ? frame.hover : 'none',
          transformOrigin: frame.pivot,
          transition: 'transform 0.3s cubic-bezier(0.215, 0.61, 0.355, 1)',
        }}
      />
    </>
  );
}
