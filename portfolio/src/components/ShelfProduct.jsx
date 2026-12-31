import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { getShelfFrame, getStillUrl } from '../data/shelfFrames';
import { textOn } from '../utils/textColor';
import { preloadProduct } from '../utils/live3D';

/**
 * One product on a shelf. Every product is an image here, including those with a 3D
 * model: the live model only exists while a product is open (see OpenedProduct).
 * `isStanding` is for the store tote on a phone, where it has no nail to hang from.
 */
const ShelfProduct = memo(function ShelfProduct({ product, index, isOpen, isBrowsing, onOpen, onRegisterRef, isStanding = false }) {
  const [isHovered, setIsHovered] = useState(false);
  const wrapperRef = useRef(null);
  const { width, height, hit } = getShelfFrame(product);
  const hasModel = Boolean(product.modelPath);
  const isDecor = Boolean(product.decorative);
  const isActive = isHovered && isBrowsing;

  const itemScale = 'var(--shelf-item-scale, 1)'; // smaller in small windows (GroceryStore3D.css)

  // Hide the shelf copy while the product is open. The spice rack stays visible, since
  // it opens an overlay instead of zooming off the shelf.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!isOpen || product.kind === 'spice-rack') {
      gsap.set(el, { opacity: 1, overwrite: true });
      return undefined;
    }
    const tween = gsap.to(el, { opacity: 0, duration: 0.2, delay: 0.05, ease: 'power2.out' });
    return () => tween.kill();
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
      ref={(el) => {
        wrapperRef.current = el;
        onRegisterRef(product.id, el);
      }}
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
      <div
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
      {!isDecor && (product.placement !== 'hanging-left' || isStanding) && (
        <span
          className={`shelf-tag${isStanding ? ' shelf-tag-standing' : ''}`}
          aria-hidden="true"
          style={{ '--tag-color': product.color, '--tag-ink': textOn(product.color) }}
        >
          {isStanding ? product.subtitle : product.title}
        </span>
      )}
    </div>
  );
});

export default ShelfProduct;

// Falls on the back panel, away from the light at the upper left.
const CAST_SHADOW = 'drop-shadow(9px 4px 6px rgba(92, 38, 14, 0.42))';

/** Photograph of the 3D model in its slot, captured by `npm run sprites`. */
function ShelfStill({ product, isActive }) {
  const frame = getShelfFrame(product);
  return (
    <>
    {product.placement !== 'hanging-left' && <div className="shelf-contact" />}
    <img
      src={getStillUrl(product, 'shelf')}
      alt=""
      draggable={false}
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
