import { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';
import { gsap } from 'gsap';
import ShelfBackground from './3D/ShelfBackground';
import CheckoutContact from './CheckoutContact';
import ItemModal from './ItemModal';
import OpenedProduct from './OpenedProduct';
import ShelfProduct from './ShelfProduct';
import ShelfStock from './ShelfStock';
import SpiceRackView from './SpiceRackView';
import { getLanding, getShelfFrame } from '../data/shelfFrames';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { preloadProduct, warmLive3D } from '../utils/live3D';
import { getOpenPosition, getPanelLayout, TURN_BUTTON_LEFT } from '../utils/openedLayout';
import { textOn } from '../utils/textColor';
import { useEscape } from '../utils/useEscape';
import './GroceryStore3D.css';
import { AISLES } from '../data/aisles.js';
import { SHELF_STOCK } from '../data/shelfStock';

/**
 * GroceryStore3D — Illustrated grocery store shelf experience.
 *
 * Layout:
 * - Full illustrated room background (ShelfBackground.jsx)
 * - Aisle sign nav hanging from ceiling
 * - World-strip aisle transition (whole scene pans with cream flash)
 * - Unified shelf cabinet with absolute product placement
 * - Floor and light that stay with the window while the wall slides
 *
 * Products on the shelves are images. Live 3D exists only while a product is open
 * (OpenedProduct) or the spice rack is out (SpiceRack3D).
 */

// Easing for world-strip transition
const SWOOP_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'; // expo out
// GSAP equivalent of SWOOP_EASE.
const SWOOP_GSAP_EASE = 'expo.out';
const SWOOP_DURATION = 0.38; // seconds

// Plank positions as % of shelf height (bottom edge of each plank)
const PLANK_PCT = ['66.666%', '33.333%', '0%'];

// ─────────────────────────────────────────────────────────────────────────────
// AisleSign nav — hangs from ceiling, never moves
// ─────────────────────────────────────────────────────────────────────────────
function AisleSignNav({ activeId, onSelect, disabled }) {
  return (
    <nav className="nav-wrap" aria-label="Aisles" inert={disabled}>
      <div className="nav-rods">
        <div className="nav-rod" />
        <div className="nav-rod" />
      </div>
      <div className="nav-sign">
        <div className="nav-subhead" aria-hidden="true"><span>Ethan&apos;s</span><span>Grocery</span><span>Portfolio</span></div>
        <div className="nav-row">
          {AISLES.map((aisle, i) => (
            <div
              key={aisle.id}
              className={`nav-item${activeId === aisle.id ? ' nav-active' : ''}`}
              style={{ '--nav-color': aisle.color, '--nav-ink': textOn(aisle.color) }}
              onClick={() => !disabled && onSelect(aisle.id, i)}
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-current={activeId === aisle.id ? 'true' : undefined}
              aria-label={`Go to ${aisle.label} aisle`}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
                  e.preventDefault();
                  onSelect(aisle.id, i);
                }
              }}
            >
              <div className="nav-num">{aisle.num}</div>
              <span className="nav-label">{aisle.label}</span>
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ShelfUnit — illustrated cabinet with 3D products
// ─────────────────────────────────────────────────────────────────────────────
function ShelfUnit({ aisle, openId, isBrowsing, onOpen, onRegisterItemRef }) {
  const wrapRef = useRef(null);
  const [rowBottoms, setRowBottoms] = useState(['66%', '33%', '0px']);

  // Compute exact pixel row positions so products sit flush on planks
  useEffect(() => {
    const compute = () => {
      if (!wrapRef.current) return;
      const wrapH = wrapRef.current.offsetHeight;
      const b0 = Math.round(0.66666 * wrapH);
      const b1 = Math.round(0.33333 * wrapH);
      setRowBottoms([`${b0}px`, `${b1}px`, '0px']);
    };
    compute();
    const ro = new ResizeObserver(compute);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  // The hanging item (store tote) is placed on a nail at the shelf's left edge,
  // not in the product rows — pull it out before grouping so it doesn't also
  // render in a row. It only exists in the featured aisle, so `find` scopes it.
  const hangingItem = aisle.products.find(p => p.placement === 'hanging-left');

  // Group products by row (excluding any hanging item)
  const rows = [[], [], []];
  aisle.products.forEach(p => {
    if (p.placement === 'hanging-left') return;
    const row = p.shelfPosition?.row ?? 0;
    if (row < 3) rows[row].push(p);
  });

  return (
    <div
      className="shelf-unit"
      ref={wrapRef}
      style={{
        top: '140px',
        bottom: 'calc(16.5% - 40px)',
      }}
    >
      <div className="shelf-cabinet">
        <div className="shelf-outline" />
        <div className="shelf-back" />
        <div className="shelf-panel-left" />
        <div className="shelf-panel-right" />
        <div className="shelf-top-beam" />
        {PLANK_PCT.map((b, i) => (
          <div key={i} className={`shelf-plank${i === PLANK_PCT.length - 1 ? ' shelf-plank-bottom' : ''}`} style={{ bottom: b }} />
        ))}
        <div className="shelf-content">
          {rows.map((row, ri) => (
            <ShelfStock key={ri} stock={SHELF_STOCK[aisle.id]?.[ri]} productCount={row.length} bottom={rowBottoms[ri]} />
          ))}
          {rows.map((row, ri) => (
            <div
              key={ri}
              className="shelf-product-row"
              // The spice-rack preview fills its full 220px wrapper width, so the
              // Ingredients row uses gap:0 to set the racks flush side by side,
              // and scales down 5% so the whole flush row fits the cabinet.
              style={{
                bottom: rowBottoms[ri],
                gap: aisle.id === 'ingredients' ? 0 : undefined,
                transform: aisle.id === 'ingredients' ? 'scale(0.87)' : undefined,
                transformOrigin: 'center bottom',
              }}
            >
              {row.map((product) => (
                <ShelfProduct
                  key={product.id}
                  product={product}
                  index={aisle.products.indexOf(product)}
                  isOpen={openId === product.id}
                  isBrowsing={isBrowsing}
                  onOpen={onOpen}
                  onRegisterRef={onRegisterItemRef}
                />
              ))}
            </div>
          ))}
        </div>
        {hangingItem && (
          // Store tote hung from a nail on the shelf's left edge. Anchored to
          // .shelf-cabinet (see ShelfBackground.css), so it tracks the shelf's
          // responsive left edge at every viewport width. The nail renders
          // first so it shows behind the handles. Its framing is in shelfFrames.js.
          <div className="shelf-hanging-item">
            <div className="shelf-nail" />
            <ShelfProduct
              product={hangingItem}
              index={aisle.products.indexOf(hangingItem)}
              isOpen={openId === hangingItem.id}
              isBrowsing={isBrowsing}
              onOpen={onOpen}
              onRegisterRef={onRegisterItemRef}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function GroceryStore3D({ onAisleChange }) {
  const [activeIdx, setActiveIdx]     = useState(0);
  const [flash, setFlash]             = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isClosing, setIsClosing]     = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [rotationImmediate, setRotationImmediate] = useState(false);
  const [startPosition, setStartPosition] = useState({ x: 0, y: 0, shrink: 1 });
  const [panelLayout, setPanelLayout] = useState(getPanelLayout);

  const itemRefs    = useRef({});
  const shelfStripRef = useRef(null);
  const bgStripRef     = useRef(null);
  const floorRef       = useRef(null);
  const activeIdxRef   = useRef(0);
  const stripInitRef   = useRef(false);
  const modalRef    = useRef(null);
  const focusedItemRef = useRef(null);
  const dimOverlayRef  = useRef(null);
  const backButtonRef  = useRef(null);
  const isClosingRef   = useRef(false);
  const isChangingAisleRef = useRef(false);

  const activeAisle = AISLES[activeIdx];
  const isBrowsing = !selectedItem;
  const isRackOpen = selectedItem?.kind === 'spice-rack';
  const registerItemRef = useCallback((id, el) => {
    if (el) itemRefs.current[id] = el;
  }, []);

  useEffect(() => warmLive3D(), []);

  // ── Aisle switching ──────────────────────────────────────────────
  const handleAisleChange = useCallback((aisleId, idx) => {
    if (idx === activeIdx || !isBrowsing) return;
    if (onAisleChange) onAisleChange(aisleId);
    AISLES[idx].products?.filter((p) => p.kind === 'spice-rack').forEach(preloadProduct);

    // Cream flash: instant on, smooth off
    isChangingAisleRef.current = true;
    setFlash(!prefersReducedMotion());
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        isChangingAisleRef.current = false;
        setActiveIdx(idx);
        setFlash(false);
      });
    });
  }, [activeIdx, isBrowsing, onAisleChange]);

  // ── World-strip slide ────────────────────────────────────────────
  useLayoutEffect(() => {
    activeIdxRef.current = activeIdx;
    const vw = window.innerWidth;
    const shelf = shelfStripRef.current;
    const bg = [bgStripRef.current, floorRef.current];
    const shelfX = -activeIdx * vw;
    const bgX = -activeIdx * vw * 0.65; // background parallaxes at 65%
    if (!stripInitRef.current || prefersReducedMotion()) {
      // First mount: position instantly, no animation.
      stripInitRef.current = true;
      if (shelf) gsap.set(shelf, { x: shelfX });
      gsap.set(floorRef.current, { rotationX: 58 });
      gsap.set(bg, { x: bgX });
      return;
    }
    if (shelf) gsap.to(shelf, { x: shelfX, duration: SWOOP_DURATION, ease: SWOOP_GSAP_EASE, overwrite: 'auto' });
    gsap.to(bg, { x: bgX, duration: SWOOP_DURATION * 1.15, ease: SWOOP_GSAP_EASE, overwrite: 'auto' });
  }, [activeIdx]);

  const selectedItemRef = useRef(null);
  useEffect(() => { selectedItemRef.current = selectedItem; }, [selectedItem]);

  // Keep the strips aligned to the active aisle across viewport resizes (transform is px-based).
  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth;
      if (shelfStripRef.current) gsap.set(shelfStripRef.current, { x: -activeIdxRef.current * vw });
      gsap.set([bgStripRef.current, floorRef.current], { x: -activeIdxRef.current * vw * 0.65 });
      // Keep an opened product in place too, unless it is already flying back.
      setPanelLayout(getPanelLayout());
      if (focusedItemRef.current && selectedItemRef.current && !isClosingRef.current) {
        gsap.set(focusedItemRef.current, { ...getOpenPosition(selectedItemRef.current), overwrite: true });
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // ── Opening: zoom from the shelf slot, then slide the info panel in ──
  useLayoutEffect(() => {
    const card = focusedItemRef.current;
    if (!card || !selectedItem) return undefined;
    if (prefersReducedMotion()) {
      gsap.set(card, getOpenPosition(selectedItem));
      gsap.fromTo([card, modalRef.current], { opacity: 0 }, { opacity: 1, duration: 0.2 });
      return undefined;
    }
    const { x, y, shrink } = startPosition;
    gsap.set(card, { x, y, scale: shrink, opacity: 1 });
    gsap.set(modalRef.current, { x: 100, opacity: 0, scale: 0.9 });

    const frame = requestAnimationFrame(() => {
      gsap.to(card, { ...getOpenPosition(selectedItem), duration: 0.8, ease: 'power2.inOut' });
      gsap.to(modalRef.current, { x: 0, opacity: 1, scale: 1, duration: 0.5, delay: 0.4, ease: 'power2.out' });
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedItem, startPosition]);

  // ── While something is open: lock page scroll, move keyboard focus ──
  useEffect(() => {
    if (!selectedItem) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    backButtonRef.current?.focus({ preventScroll: true });
    const shelfItem = itemRefs.current[selectedItem.id];
    return () => {
      document.body.style.overflow = previousOverflow;
      const target = shelfItem?.matches('[role="button"]') ? shelfItem : shelfItem?.querySelector('[role="button"]');
      // Wait a frame: the shelf is inert until React has finished closing.
      requestAnimationFrame(() => target?.focus({ preventScroll: true }));
    };
  }, [selectedItem]);

  // Where the opened card must sit to line up with a product's shelf slot.
  const getShelfPosition = useCallback((item) => {
    const el = itemRefs.current[item.id];
    if (!el) return { x: 0, y: 0, shrink: 1 };
    const rect = el.getBoundingClientRect();
    const shrink = el.offsetWidth / getShelfFrame(item).width; // small windows shrink the shelf
    return {
      shrink,
      x: rect.left + rect.width / 2 - window.innerWidth / 2,
      y: rect.top + rect.height / 2 - window.innerHeight / 2 + getLanding(item).offsetY * shrink,
    };
  }, []);

  const handleOpen = useCallback((item) => {
    if (isChangingAisleRef.current) return;
    isClosingRef.current = false;
    setIsClosing(false);
    setStartPosition(getShelfPosition(item));
    setRotationImmediate(false);
    setRotationAngle(0);
    setSelectedItem(item);
    gsap.to(dimOverlayRef.current, { opacity: 1, duration: 0.5, overwrite: true });
  }, [getShelfPosition]);

  // ── Closing: fly back to the shelf slot ──────────────────────────
  const handleClose = () => {
    if (!selectedItem || isClosingRef.current) return;
    isClosingRef.current = true;
    gsap.to(dimOverlayRef.current, { opacity: 0, duration: 0.5, overwrite: true });

    const card = focusedItemRef.current;
    if (!card) { // the spice rack is an overlay, with nothing to fly back
      setSelectedItem(null);
      return;
    }

    setIsClosing(true);
    setRotationImmediate(false);
    setRotationAngle((angle) => Math.round(angle / 360) * 360); // turn to the front

    // Stop the opening zoom first, or both animations fight over the card.
    gsap.killTweensOf([card, modalRef.current]);
    const finish = () => {
      // Show the shelf copy in the same frame the card disappears, then unmount the
      // card a frame later. Doing both at once flashes.
      gsap.set(itemRefs.current[selectedItem.id], { opacity: 1 });
      requestAnimationFrame(() => {
        setSelectedItem(null);
        setIsClosing(false);
      });
    };
    if (prefersReducedMotion()) {
      gsap.to([card, modalRef.current], { opacity: 0, duration: 0.2, onComplete: finish });
      return;
    }
    const { x, y, shrink } = getShelfPosition(selectedItem);
    gsap.to(modalRef.current, { x: 100, opacity: 0, scale: 0.9, delay: 0.2, duration: 0.4, ease: 'power2.out' });
    gsap.to(card, {
      x,
      y,
      scale: getLanding(selectedItem).scale * shrink,
      duration: 0.8,
      ease: 'power2.inOut',
      onComplete: finish,
    });
    gsap.to(card, { opacity: 0, duration: 0.2, delay: 0.6, ease: 'power2.in' });
  };

  useEscape(() => {
    if (!isRackOpen) handleClose(); // the rack closes its own panel first
  });

  // Show the next side, starting from whichever side is closest now.
  const handleTurn = () => {
    if (isClosingRef.current) return;
    setRotationImmediate(prefersReducedMotion());
    setRotationAngle((angle) => (Math.round(angle / 180) + 1) * 180);
  };

  const handleDrop = (angle) => {
    if (isClosingRef.current) return;
    setRotationImmediate(true);
    setRotationAngle(angle);
  };

  // ── Render ───────────────────────────────────────────────────────
  return (
    <div className="w-full h-full min-h-0 relative overflow-clip">

      {/* ── World strip: all 4 aisles side-by-side, slides on nav click ── */}
      <div className="world-strip-viewport">

        {/* Background layer — parallax (moves at 65% speed). Transform driven by GSAP (see effect). */}
        <div className="world-strip-bg" ref={bgStripRef}>
          <div className="world-strip-bg-inner" style={{ width: `${AISLES.length * 100}vw` }}>
            <ShelfBackground />
          </div>
        </div>
        <div className="room-floor">
          <div className="room-floor-tiles" ref={floorRef} />
        </div>
        <div className="room-light" />

        {/* Shelf layer — full speed. Transform driven by GSAP (see effect) to phase-lock with 3D. */}
        <div
          className="world-strip-shelf"
          ref={shelfStripRef}
          style={{ width: `${AISLES.length * 100}vw` }}
        >
          {AISLES.map((aisle, i) => (
            // inert keeps off-screen aisles, and the store behind an open product, out of
            // reach of the keyboard and screen readers
            <div key={aisle.id} className="world-aisle-cell" inert={i !== activeIdx || !isBrowsing}>
              {aisle.id === 'contact' ? (
                <CheckoutContact checkout={aisle.checkout} />
              ) : (
                <ShelfUnit
                  aisle={aisle}
                  openId={selectedItem?.id}
                  isBrowsing={isBrowsing}
                  onOpen={handleOpen}
                  onRegisterItemRef={registerItemRef}
                />
              )}
            </div>
          ))}
        </div>

        {/* Cream flash overlay */}
        <div
          className="world-flash"
          style={{
            opacity: flash ? 0.88 : 0,
            transition: flash
              ? 'opacity 0s'
              : `opacity ${SWOOP_DURATION * 1.2}s ${SWOOP_EASE}`,
          }}
        />
      </div>

      {/* ── Aisle sign nav — always on top ── */}
      <AisleSignNav
        activeId={activeAisle?.id}
        onSelect={handleAisleChange}
        disabled={!isBrowsing}
      />

      {/* ── Dim overlay ── */}
      <div
        ref={dimOverlayRef}
        className="absolute inset-0 bg-cereal-brown/80 cursor-pointer"
        style={{
          opacity: 0,
          zIndex: 50,
          pointerEvents: isBrowsing ? 'none' : 'auto',
        }}
        onClick={handleClose}
      />

      {/* ── Whatever is open ── */}
      {selectedItem && (
        <div role="dialog" aria-modal="true" aria-label={selectedItem.title}>
          <button
            ref={backButtonRef}
            onClick={handleClose}
            // Holding Enter to open a product must not go on to press this
            onKeyDown={(e) => e.repeat && e.preventDefault()}
            className="fixed top-5 left-5 z-[100] px-4 py-2 bg-cereal-cream border-2 border-cereal-brown rounded-lg shadow-[3px_3px_0_#2B1B17] hover:shadow-[4px_4px_0_#2B1B17] hover:-translate-y-[2px] transition-all font-bold text-cereal-brown text-sm"
          >
            ← Back to Shelf
          </button>

          {isRackOpen && <SpiceRackView product={selectedItem} onClose={handleClose} />}

          {/* ── Opened product (left) and its info panel (right) ── */}
          {!isRackOpen && (
            <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 60 }}>
              <div className="fixed inset-0 flex items-center justify-center">
                <div ref={focusedItemRef} style={{ willChange: 'transform' }}>
                  <OpenedProduct
                    key={selectedItem.id}
                    product={selectedItem}
                    angle={rotationAngle}
                    immediate={rotationImmediate}
                    isClosing={isClosing}
                    onTurn={handleTurn}
                    onDrop={handleDrop}
                  />
                </div>
              </div>
              <div
                className="fixed inset-y-0 flex items-center"
                style={{ right: panelLayout.right, width: panelLayout.width }}
              >
                <div
                  ref={modalRef}
                  className={`w-full ${isClosing ? '' : 'pointer-events-auto'}`}
                  style={{ maxHeight: '80vh', willChange: 'transform, opacity' }}
                >
                  <ItemModal product={selectedItem} onClose={handleClose} />
                </div>
              </div>
              {selectedItem.modelPath && !isClosing && (
                <div
                  className="fixed bottom-5 -translate-x-1/2 flex flex-col items-center gap-1.5 text-cereal-cream"
                  style={{ left: TURN_BUTTON_LEFT }}
                >
                  <button
                    type="button"
                    onClick={handleTurn}
                    className="pointer-events-auto px-4 py-2 bg-cereal-cream text-cereal-brown font-bold text-sm border-2 border-cereal-brown rounded-lg shadow-[3px_3px_0_#2B1B17] cursor-pointer hover:-translate-y-px transition-transform"
                  >
                    ↻ Turn it around
                  </button>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cereal-brown/80">or drag to turn</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Hint bar ── */}
      {/* Checkout aisle has no click-to-examine products — its magazine covers are
          plain external links, so the generic shelf hint would be misleading. */}
      {isBrowsing && activeAisle?.id !== 'contact' && (
        <div className="hint-bar">Click a product to examine it</div>
      )}
    </div>
  );
}
