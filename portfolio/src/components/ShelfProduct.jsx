import { memo, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import ShelfStill from './ShelfStill';
import { ShelfFlag } from './StoreSigns';
import { getShelfFrame } from '../data/shelfFrames';
import { textOn } from '../utils/textColor';
import { preloadProduct } from '../utils/live3D';

/**
 * One product on a shelf. Every product is an image here, including those with a 3D
 * model: the live model only exists while a product is open (see OpenedProduct).
 * `isStanding` is for the store tote on a phone, where it has no nail to hang from.
 */
const ShelfProduct = memo(function ShelfProduct({ product, index, isOpen, isBrowsing, onOpen, onRegisterRef, isStanding = false }) {
  const [isHovered, setIsHovered] = useState(false);
  const pictureRef = useRef(null);
  const { width, height, hit } = getShelfFrame(product);
  const hasModel = Boolean(product.modelPath);
  const isDecor = Boolean(product.decorative);
  const isActive = isHovered && isBrowsing;

  const itemScale = 'var(--shelf-item-scale, 1)'; // smaller in small windows (GroceryStore3D.css)

  // Take the picture off the shelf in the same frame the opened product covers it, or
  // their shadows add up. The price tag stays. So does the spice rack, which opens an
  // overlay instead of leaving the shelf.
  useLayoutEffect(() => {
    gsap.set(pictureRef.current, { opacity: isOpen && product.kind !== 'spice-rack' ? 0 : 1, overwrite: true });
  }, [isOpen, product.kind]);

  const open = () => isBrowsing && onOpen(product);
  const interaction = isDecor ? { 'aria-hidden': true } : {
    role: 'button',
    tabIndex: isBrowsing ? 0 : -1,
    'aria-label': `View ${product.title}`,
    onClick: open,
    onFocus: () => preloadProduct(product),
    onPointerEnter: (e) => {
      setIsHovered(e.pointerType === 'mouse'); // a tap would leave it raised
      preloadProduct(product);
    },
    onPointerLeave: () => setIsHovered(false),
    onKeyDown: (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) open();
    },
  };

  return (
    <div
      ref={(el) => onRegisterRef(product.id, el)}
      data-toss={isDecor || product.fillsRow ? undefined : product.id}
      className="relative inline-block shrink-0"
      style={{
        width: `calc(${width}px * ${itemScale})`,
        height: `calc(${height}px * ${itemScale})`,
        // A model's image has empty space that overlaps its neighbors, so only the hit
        // area below takes the pointer.
        pointerEvents: isDecor || hasModel ? 'none' : undefined,
        zIndex: isDecor ? 0 : 2,
      }}
      {...(hasModel ? {} : interaction)}
    >
      {/* Under the picture, whose shadow falls on it, just as when the product lands */}
      {!isDecor && (product.placement !== 'hanging-left' || isStanding) && (
        <span
          className={`shelf-tag${isStanding ? ' shelf-tag-standing' : ''}`}
          aria-hidden="true"
          style={{ '--tag-color': product.color, '--tag-ink': textOn(product.color) }}
        >
          {isStanding ? product.subtitle : product.title}
          {product.flag && <ShelfFlag lines={product.flag} />}
        </span>
      )}
      <div
        ref={pictureRef}
        className="shelf-picture"
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 0,
          width,
          height,
          display: 'flex',
          alignItems: 'flex-end',
          transform: `translateX(-50%) scale(${itemScale})`,
          transformOrigin: 'bottom center',
        }}
      >
        {hasModel ? (
          <>
            <ShelfStill product={product} isActive={isActive} />
            <div
              {...interaction}
              style={{
                position: 'absolute',
                ...hit,
                pointerEvents: 'auto',
                cursor: isBrowsing ? 'pointer' : 'default',
              }}
            />
          </>
        ) : product.previewImage ? (
          <ShelfPreviewImage product={product} isActive={isActive} isDecor={isDecor} />
        ) : (
          <ProductBox product={product} index={index} isActive={isActive} />
        )}
      </div>
    </div>
  );
});

export default ShelfProduct;

function useHoverLift(ref, isActive, scale) {
  useLayoutEffect(() => {
    gsap.to(ref.current, { y: isActive ? -15 : 0, scale: isActive ? scale : 1, duration: 0.3, ease: 'power2.out' });
  }, [ref, isActive, scale]);
}

/** A picture with its shadow included, such as a spice rack. */
function ShelfPreviewImage({ product, isActive, isDecor }) {
  const ref = useRef(null);
  const { width } = getShelfFrame(product);
  useHoverLift(ref, isActive, 1.03);

  return (
    <div ref={ref} style={{ width, cursor: isDecor ? 'default' : 'pointer' }}>
      <img src={product.previewImage} alt="" draggable={false} style={{ width: '100%' }} />
    </div>
  );
}

/** Plain colored box for a product that has no model or art yet. */
function ProductBox({ product, index, isActive }) {
  const ref = useRef(null);
  useHoverLift(ref, isActive, 1.15);

  return (
    <div ref={ref} className="relative cursor-pointer" style={{ width: '180px', height: '220px' }}>
      <div
        className="absolute inset-0 rounded-lg border-4 border-cereal-brown shadow-[8px_8px_0_rgba(43,27,23,0.3)] flex flex-col items-center justify-center p-3 text-center"
        style={{ backgroundColor: product.color }}
      >
        <div className="text-[0.6rem] font-bold text-cereal-cream/80 mb-1">
          {String(index + 1).padStart(2, '0')}
        </div>
        <div className="text-xs font-bold text-cereal-cream leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
          {product.title.split(' ')[0]}
        </div>
      </div>
    </div>
  );
}
