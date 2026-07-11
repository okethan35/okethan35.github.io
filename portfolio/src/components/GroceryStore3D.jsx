import { useState, useRef, useLayoutEffect, useEffect, useMemo, useCallback, memo } from 'react';
import { gsap } from 'gsap';
import FocusedProduct3D from './3D/FocusedProduct3D';
import FocusedProductSprite from './3D/FocusedProductSprite';
import ShelfProduct3D from './3D/ShelfProduct3D';
import SpiceRackFocus, { preloadSpiceRackAssets } from './3D/SpiceRack3D';
import AisleSharedCanvasPilot from './3D/AisleSharedCanvasPilot';
import ShelfBackground from './3D/ShelfBackground';
import { canHandle3D } from '../utils/deviceDetection';
import { isForced3D } from '../utils/forced3D';
import { getUniqueModelPaths, preloadModelAssets } from '../utils/modelPreload';
import { createPerfTimer, logPerfEvent } from '../utils/performanceMonitor';
import './GroceryStore3D.css';
import { AISLES } from '../data/aisles.js';

const FORCE_3D_FOR_PERF_MATRIX =
  import.meta.env.VITE_PERF_MATRIX_FORCE_3D === 'true';
const BASE_CAN_3D = FORCE_3D_FOR_PERF_MATRIX || canHandle3D();
// Read at render/effect time (not module-eval time) so the "View anyway" override
// on the UnsupportedDevicePanel can enable 3D for the current session.
const can3D = () => BASE_CAN_3D || isForced3D();
const SHARED_CANVAS_STAGE = import.meta.env.VITE_SHARED_CANVAS_STAGE || 'off'; // off | pilot | featured | all
const EFFECTIVE_SHARED_CANVAS_STAGE =
  SHARED_CANVAS_STAGE === 'all' ? 'featured' : SHARED_CANVAS_STAGE;
const SHARED_PILOT_PRODUCT_ID = 'project-1';

/**
 * GroceryStore3D — Illustrated grocery store shelf experience.
 *
 * Layout:
 * - Full illustrated room background (ShelfBackground.jsx)
 * - Aisle sign nav hanging from ceiling
 * - World-strip aisle transition (whole scene pans with cream flash)
 * - Unified shelf cabinet with absolute product placement
 * - Fixed light strip that never parallaxes
 *
 * Product data, item focus, modal, flip, and 3D model logic unchanged.
 */

// Easing for world-strip transition
const SWOOP_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'; // expo out
// GSAP equivalent of SWOOP_EASE. The strip is driven by a main-thread GSAP tween (not a CSS
// compositor transition) so drei <View>'s per-frame getBoundingClientRect() reads the real
// interpolated position and the 3D products stay locked to the shelf (Issue 8).
const SWOOP_GSAP_EASE = 'expo.out';
const SWOOP_DURATION = 0.38; // seconds

// Plank positions as % of shelf height (bottom edge of each plank)
const PLANK_PCT = ['66.666%', '33.333%', '0%'];

// Shelf models sit on the plank so their visual centre is below the 220×270 wrapper's
// geometric centre. Adjust in both getItemStartPos and handleBackToAisle together if
// layout or model sizing changes. (Larger, bottom-aligned models raise their visual
// centre, so this offset shrinks as model scale grows — last tuned for modelScale 0.06.)
const SHELF_VISUAL_Y_OFFSET = 50;

// ─────────────────────────────────────────────────────────────────────────────
// AisleSign nav — hangs from ceiling, never moves
// ─────────────────────────────────────────────────────────────────────────────
function AisleSignNav({ activeId, onSelect, disabled }) {
  return (
    <div className="nav-wrap">
      <div className="nav-rods">
        <div className="nav-rod" />
        <div className="nav-rod" />
      </div>
      <div className="nav-sign">
        <div className="nav-rail" />
        <div className="nav-subhead"><span>Portfolio Navigation</span></div>
        <div className="nav-row">
          {AISLES.map((aisle, i) => (
            <div
              key={aisle.id}
              className={`nav-item${activeId === aisle.id ? ' nav-active' : ''}`}
              style={{ '--nav-color': aisle.color }}
              onClick={() => !disabled && onSelect(aisle.id, i)}
            >
              <div className="nav-num">{aisle.num}</div>
              <span className="nav-label">{aisle.label}</span>
              <div className="nav-arrow" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ShelfUnit — illustrated cabinet with 3D products
// ─────────────────────────────────────────────────────────────────────────────
function ShelfUnit({
  aisleId,
  selectedItem,
  viewState,
  onItemClick,
  onItemClickWithModal,
  onRegisterItemRef,
  onRegisterItemInvalidate,
  onFirstInteractiveModelReady,
}) {
  const aisle = AISLES.find(a => a.id === aisleId);
  const wrapRef = useRef(null);
  const [rowBottoms, setRowBottoms] = useState(['66%', '33%', '0px']);
  const [sharedHoverById, setSharedHoverById] = useState({});
  const [sharedTrackElements, setSharedTrackElements] = useState({});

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

  const isPilotStage = EFFECTIVE_SHARED_CANVAS_STAGE === 'pilot';
  const isFeaturedStage = EFFECTIVE_SHARED_CANVAS_STAGE === 'featured';
  const isAllStage = SHARED_CANVAS_STAGE === 'all';
  const handleSharedTrackMount = useCallback((id, el) => {
    setSharedTrackElements((prev) => {
      if (prev[id] === el) return prev;
      return { ...prev, [id]: el };
    });
  }, []);
  const handleSharedPilotHoverChange = useCallback((id, hovered) => {
    setSharedHoverById((prev) => {
      if (prev[id] === hovered) return prev;
      return { ...prev, [id]: hovered };
    });
  }, []);
  const sharedProducts = useMemo(() => (
    (aisle?.products || []).filter((p) => {
          if (!p.modelPath) return false;
          if (isAllStage) return true;
          if (aisleId !== 'featured') return false;
          if (isFeaturedStage) return true;
          return isPilotStage && p.id === SHARED_PILOT_PRODUCT_ID;
        })
  ), [aisleId, aisle, isFeaturedStage, isPilotStage, isAllStage]);

  const sharedEntries = useMemo(() => sharedProducts
    .map((product) => ({
      product,
      trackElement: sharedTrackElements[product.id],
      isHovered: Boolean(sharedHoverById[product.id]),
      onReady: onFirstInteractiveModelReady,
    }))
    .filter((entry) => {
      if (!entry.trackElement) return false;
      if (selectedItem?.id === entry.product.id && viewState !== 'aisle') return false;
      return true;
    }),
  [sharedProducts, sharedTrackElements, sharedHoverById, selectedItem, viewState, onFirstInteractiveModelReady]);
  if (!aisle) return null;

  // Group products by row
  const rows = [[], [], []];
  aisle.products.forEach(p => {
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
        <div className="shelf-base" />
        {PLANK_PCT.map((b, i) => (
          <div key={i} className="shelf-plank" style={{ bottom: b }}>
            <div className="shelf-plank-label" />
          </div>
        ))}
        <div className="shelf-content">
          {rows.map((row, ri) => (
            <div
              key={ri}
              className="shelf-product-row"
              // The spice-rack preview fills its full 220px wrapper width, so the
              // Ingredients row uses gap:0 to set the racks flush side by side,
              // and scales down 5% so the whole flush row fits the cabinet.
              style={{
                bottom: rowBottoms[ri],
                gap: aisleId === 'ingredients' ? 0 : undefined,
                transform: aisleId === 'ingredients' ? 'scale(0.87)' : undefined,
                transformOrigin: 'center bottom',
              }}
            >
              {row.map((product) => (
                <ShelfProductWrapper
                  key={product.id}
                  product={product}
                  index={aisle.products.indexOf(product)}
                  selectedItem={selectedItem}
                  viewState={viewState}
                  onItemClick={onItemClick}
                  onItemClickWithModal={onItemClickWithModal}
                  onRegisterRef={onRegisterItemRef}
                  onRegisterInvalidate={onRegisterItemInvalidate}
                  disable3D={!can3D()}
                  onFirstInteractiveModelReady={onFirstInteractiveModelReady}
                  useSharedCanvasPilot={sharedProducts.some((p) => p.id === product.id)}
                  onSharedTrackMount={handleSharedTrackMount}
                  onSharedPilotHoverChange={handleSharedPilotHoverChange}
                />
              ))}
            </div>
          ))}
          {sharedEntries.length > 0 && <AisleSharedCanvasPilot entries={sharedEntries} />}
        </div>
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
  const [isFlipped, setIsFlipped]     = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [rotationImmediate, setRotationImmediate] = useState(false);
  const [viewState, setViewState]     = useState('aisle');
  const [startPosition, setStartPosition] = useState({ x: 0, y: 0 });
  const [isModalExiting, setIsModalExiting] = useState(false);

  const flashTimer  = useRef(null);
  const itemRefs    = useRef({});
  const shelfStripRef = useRef(null);
  const bgStripRef     = useRef(null);
  const activeIdxRef   = useRef(0);
  const stripInitRef   = useRef(false);
  const modalRef    = useRef(null);
  const focusedItemRef = useRef(null);
  const dimOverlayRef  = useRef(null);
  const firstInteractiveLoggedRef = useRef(false);
  const firstInteractiveTimerRef = useRef(null);
  // Populated by FocusedProduct3D once the model's bbox center is projected onto the canvas.
  // Default (400,500) = canvas center, which is correct because ModelContent always moves
  // the geometry center to world origin. Used by the GSAP animation below.
  const faceOffsetRef = useRef({ x: 400, y: 500 });
  const handleFaceOffset = useCallback((cx, cy) => {
    faceOffsetRef.current = { x: cx, y: cy };
  }, []);

  const activeAisle = AISLES[activeIdx];
  const modelPaths = useMemo(() => getUniqueModelPaths(AISLES), []);
  const registerItemRef = useCallback((id, el) => {
    if (el) itemRefs.current[id] = el;
  }, []);

  // Per-product R3F invalidate() functions, registered by each shelf canvas (Issue 7).
  // Used on aisle return to force one fresh frame of the restored demand-canvas.
  const itemInvalidatesRef = useRef({});
  const registerItemInvalidate = useCallback((id, fn) => {
    if (fn) itemInvalidatesRef.current[id] = fn;
    else delete itemInvalidatesRef.current[id];
  }, []);

  useEffect(() => {
    firstInteractiveTimerRef.current = createPerfTimer('time-to-first-interactive-3d');
  }, []);

  useEffect(() => {
    logPerfEvent('shared-canvas-stage', {
      stage: SHARED_CANVAS_STAGE,
      effectiveStage: EFFECTIVE_SHARED_CANVAS_STAGE,
    });
  }, []);

  useEffect(() => {
    if (!can3D()) return;
    let cancelled = false;
    preloadModelAssets(modelPaths, (progress) => {
      if (cancelled) return;
      logPerfEvent('model-preload-progress', {
        progress: Math.round(progress * 100),
        modelCount: modelPaths.length,
      });
    }).then(() => {
      if (cancelled) return;
      logPerfEvent('model-preload-complete', { modelCount: modelPaths.length });
    });
    return () => {
      cancelled = true;
    };
  }, [modelPaths]);

  // Warm the spice-rack jar GLB + label/lid textures while idle so the focus view
  // opens snappily instead of fetching/decoding 30 PNGs on click.
  useEffect(() => {
    if (!can3D()) return undefined;
    const rack = AISLES.flatMap((a) => a.products).find((p) => p.kind === 'spice-rack');
    if (!rack) return undefined;
    const warm = () => preloadSpiceRackAssets(rack);
    const ric = window.requestIdleCallback;
    if (ric) {
      const id = ric(warm, { timeout: 2500 });
      return () => window.cancelIdleCallback?.(id);
    }
    const id = setTimeout(warm, 1500);
    return () => clearTimeout(id);
  }, []);

  const handleFirstInteractiveModelReady = useCallback((payload) => {
    if (firstInteractiveLoggedRef.current) return;
    firstInteractiveLoggedRef.current = true;
    firstInteractiveTimerRef.current?.end({
      modelPath: payload?.modelPath,
      source: payload?.source || 'shelf',
    });
  }, []);

  // ── Aisle switching ──────────────────────────────────────────────
  const handleAisleChange = useCallback((aisleId, idx) => {
    if (idx === activeIdx || viewState !== 'aisle') return;
    if (onAisleChange) onAisleChange(aisleId);
    itemRefs.current = {};

    // Cream flash: instant on, smooth off
    setFlash(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setActiveIdx(idx);
        setFlash(false);
      });
    });
  }, [activeIdx, viewState, onAisleChange]);

  useEffect(() => () => clearTimeout(flashTimer.current), []);

  // ── World-strip slide (main-thread GSAP, not CSS) ────────────────
  // Drives the shelf + background transforms via JS so the value is written on the main
  // thread every tick. drei <View> in the shared canvas reads each product track div's
  // getBoundingClientRect() per frame; a CSS-transition transform is interpolated on the
  // compositor and that interpolation is NOT reflected back to the main-thread rect read,
  // so products jump/lag the shelf during the swoop. Writing the transform with GSAP keeps
  // the rect (and thus every cereal box) phase-locked to the shelf. (Issue 8)
  useLayoutEffect(() => {
    activeIdxRef.current = activeIdx;
    const vw = window.innerWidth;
    const shelf = shelfStripRef.current;
    const bg = bgStripRef.current;
    const shelfX = -activeIdx * vw;
    const bgX = -activeIdx * vw * 0.65; // background parallaxes at 65%
    if (!stripInitRef.current) {
      // First mount: position instantly, no animation.
      stripInitRef.current = true;
      if (shelf) gsap.set(shelf, { x: shelfX });
      if (bg) gsap.set(bg, { x: bgX });
      return;
    }
    if (shelf) gsap.to(shelf, { x: shelfX, duration: SWOOP_DURATION, ease: SWOOP_GSAP_EASE, overwrite: 'auto' });
    if (bg) gsap.to(bg, { x: bgX, duration: SWOOP_DURATION * 1.15, ease: SWOOP_GSAP_EASE, overwrite: 'auto' });
  }, [activeIdx]);

  // Keep the strips aligned to the active aisle across viewport resizes (transform is px-based).
  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth;
      if (shelfStripRef.current) gsap.set(shelfStripRef.current, { x: -activeIdxRef.current * vw });
      if (bgStripRef.current) gsap.set(bgStripRef.current, { x: -activeIdxRef.current * vw * 0.65 });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // ── Focused item animation ───────────────────────────────────────
  useLayoutEffect(() => {
    if (!focusedItemRef.current || !selectedItem) return;

    gsap.set(focusedItemRef.current, {
      x: startPosition.x,
      y: startPosition.y,
      scale: 1,
      opacity: 1,
    });

    requestAnimationFrame(() => {
      // faceOffsetRef holds the projected canvas (cx, cy) of the model's geometric center.
      // ModelContent always moves that center to world origin → projects to canvas (400,500).
      // These offsets are effectively 0, but using the computed value means future models
      // with different geometry are handled automatically.
      const { x: cx, y: cy } = faceOffsetRef.current;

      if (viewState === 'item-focused') {
        const scale = 2.75;
        gsap.to(focusedItemRef.current, {
          x: -(cx - 400) * scale,
          y: -(cy - 500) * scale,
          scale,
          duration: 0.8,
          ease: 'power2.inOut',
        });
      } else if (viewState === 'item-modal') {
        const scale = 2.0;
        // Place model face at 28% from the left edge so the info panel has room on the right.
        const targetFaceX = window.innerWidth * 0.28;
        gsap.to(focusedItemRef.current, {
          x: targetFaceX - window.innerWidth / 2 - (cx - 400) * scale,
          y: -(cy - 500) * scale,
          scale,
          duration: 0.8,
          ease: 'power2.inOut',
        });
      }
    });
  }, [viewState, selectedItem, startPosition]);

  // ── Modal opening animation ──────────────────────────────────────
  useLayoutEffect(() => {
    if (!modalRef.current || viewState !== 'item-modal') return;
    gsap.set(modalRef.current, { x: 100, opacity: 0, scale: 0.9 });
    gsap.to(modalRef.current, {
      x: 0, opacity: 1, scale: 1,
      duration: 0.5, delay: 0.4, ease: 'power2.out',
    });
  }, [viewState]);

  // ── Prevent body scroll when item focused ────────────────────────
  useEffect(() => {
    if (viewState === 'item-focused' || viewState === 'item-modal') {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [viewState]);

  // ── Item selection ───────────────────────────────────────────────
  const getItemStartPos = useCallback((item) => {
    const el = itemRefs.current[item.id];
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2 - window.innerWidth / 2,
      y: rect.top + rect.height / 2 - window.innerHeight / 2 + SHELF_VISUAL_Y_OFFSET,
    };
  }, []);

  const handleItemClick = useCallback((item) => {
    if (viewState !== 'aisle') return;
    setStartPosition(getItemStartPos(item));
    setSelectedItem(item);
    setViewState('item-focused');
    setIsFlipped(false);
    setRotationAngle(0);
    if (dimOverlayRef.current) gsap.to(dimOverlayRef.current, { opacity: 1, duration: 0.5 });
  }, [viewState, getItemStartPos]);

  const handleItemClickWithModal = useCallback((item) => {
    if (viewState !== 'aisle') return;
    setStartPosition(getItemStartPos(item));
    setSelectedItem(item);
    setViewState('item-modal');
    setIsFlipped(false);
    setRotationAngle(0);
    if (dimOverlayRef.current) gsap.to(dimOverlayRef.current, { opacity: 1, duration: 0.5 });
  }, [viewState, getItemStartPos]);

  // ── Back to aisle ────────────────────────────────────────────────
  const handleBackToAisle = () => {
    if (!selectedItem) return;

    // Spice rack focus is its own full-screen overlay (no focusedItemRef card to
    // tween) — just restore the shelf item and reset state.
    if (selectedItem.kind === 'spice-rack') {
      const el = itemRefs.current[selectedItem.id];
      if (el) gsap.set(el, { opacity: 1 });
      if (dimOverlayRef.current) gsap.to(dimOverlayRef.current, { opacity: 0, duration: 0.5 });
      setSelectedItem(null);
      setViewState('aisle');
      setIsFlipped(false);
      setIsModalExiting(false);
      return;
    }

    if (!focusedItemRef.current) return;

    if (viewState === 'item-modal' && modalRef.current) {
      setIsModalExiting(true);
      gsap.killTweensOf(modalRef.current);
      gsap.to(modalRef.current, {
        x: 100, opacity: 0, scale: 0.9,
        delay: 0.2, duration: 0.4, ease: 'power2.out',
      });
    }

    const normalized = ((rotationAngle % 360) + 360) % 360;
    if (normalized > 90 && normalized < 270) {
      setRotationImmediate(true);
      setRotationAngle(normalized);
      requestAnimationFrame(() => {
        setRotationImmediate(false);
        setRotationAngle(0);
      });
    } else {
      setRotationImmediate(true);
      setRotationAngle(0);
      requestAnimationFrame(() => setRotationImmediate(false));
    }

    const el = itemRefs.current[selectedItem.id];
    // ~0.60 empirically matches the apparent size of the 3D model inside its shelf slot
    // (220/800 = 0.275 was too small — the visual model is larger than the wrapper bounds).
    let targetScale = 0.7;
    let targetX = startPosition.x;
    let targetY = startPosition.y;
    if (el) {
      const rect = el.getBoundingClientRect();
      targetX = rect.left + rect.width / 2 - window.innerWidth / 2;
      targetY = rect.top + rect.height / 2 - window.innerHeight / 2 + SHELF_VISUAL_Y_OFFSET;
    }

    gsap.to(focusedItemRef.current, {
      x: targetX, y: targetY, scale: targetScale,
      duration: 0.8, ease: 'power2.inOut',
      onComplete: () => {
        // Restore shelf item synchronously before React re-renders — same GSAP tick
        // as the card reaching opacity 0, so the browser paints both in one frame.
        if (el) gsap.set(el, { opacity: 1 });
        // Force one fresh frame of the restored shelf canvas. It runs frameloop="demand"
        // and will not redraw on the opacity 0→1 flip on its own; relying on the preserved
        // buffer alone can show a stale/blank frame (Issue 7).
        itemInvalidatesRef.current[selectedItem.id]?.();
        // Defer the React unmount of the z-60 focus overlay by one frame so the browser
        // paints the restored shelf item before the overlay's stacking context is removed,
        // avoiding the exit-flash compositing pop (Issue 6).
        requestAnimationFrame(() => {
          setSelectedItem(null);
          setViewState('aisle');
          setIsFlipped(false);
          setIsModalExiting(false);
        });
      },
    });
    // Card fades out in the last 200ms so it is invisible when onComplete fires.
    gsap.to(focusedItemRef.current, { opacity: 0, duration: 0.2, delay: 0.6, ease: 'power2.in' });
    if (dimOverlayRef.current) gsap.to(dimOverlayRef.current, { opacity: 0, duration: 0.5 });
  };

  const handleFlip = () => {
    if (!selectedItem) return;
    setRotationAngle(prev => prev + 180);
    setIsFlipped(f => !f);
  };

  // ── Render ───────────────────────────────────────────────────────
  return (
    <div className="w-full h-full min-h-0 relative overflow-hidden">

      {/* ── World strip: all 4 aisles side-by-side, slides on nav click ── */}
      <div className="world-strip-viewport">

        {/* Background layer — parallax (moves at 65% speed). Transform driven by GSAP (see effect). */}
        <div className="world-strip-bg" ref={bgStripRef}>
          <div className="world-strip-bg-inner" style={{ width: `${AISLES.length * 100}vw` }}>
            {AISLES.map((aisle) => (
              <div key={aisle.id} className="world-aisle-cell">
                <ShelfBackground
                  showLightCone={true}
                  accentColor={aisle.color}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Shelf layer — full speed. Transform driven by GSAP (see effect) to phase-lock with 3D. */}
        <div
          className="world-strip-shelf"
          ref={shelfStripRef}
          style={{ width: `${AISLES.length * 100}vw` }}
        >
          {AISLES.map((aisle) => (
            <div key={aisle.id} className="world-aisle-cell">
              <ShelfUnit
                aisleId={aisle.id}
                selectedItem={selectedItem}
                viewState={viewState}
                onItemClick={handleItemClick}
                onItemClickWithModal={handleItemClickWithModal}
                onRegisterItemRef={registerItemRef}
                onRegisterItemInvalidate={registerItemInvalidate}
                onFirstInteractiveModelReady={handleFirstInteractiveModelReady}
              />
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

      {/* ── Fixed light strip — never parallaxes ── */}
      <div
        style={{
          position: 'fixed', top: 0, left: 0, right: 0,
          zIndex: 2, pointerEvents: 'none',
        }}
      >
        <div className="room-light-strip" />
      </div>

      {/* ── Aisle sign nav — always on top ── */}
      <AisleSignNav
        activeId={activeAisle?.id}
        onSelect={handleAisleChange}
        disabled={viewState !== 'aisle'}
      />

      {/* ── Dim overlay ── */}
      <div
        ref={dimOverlayRef}
        className="absolute inset-0 bg-cereal-brown/80 cursor-pointer"
        style={{
          opacity: 0,
          zIndex: 50,
          pointerEvents: (viewState === 'item-focused' || viewState === 'item-modal') ? 'auto' : 'none',
        }}
        onClick={handleBackToAisle}
      />

      {/* ── Spice rack focus (shared-canvas jar rack) ── */}
      {selectedItem && viewState === 'item-focused' && selectedItem.kind === 'spice-rack' && (
        <SpiceRackFocus product={selectedItem} onClose={handleBackToAisle} />
      )}

      {/* ── Focused item (centered view) ── */}
      {selectedItem && viewState === 'item-focused' && selectedItem.kind !== 'spice-rack' && (
        <div
          className="fixed inset-0 flex items-center justify-center pointer-events-none"
          style={{ zIndex: 60, perspective: '1000px', overflow: 'hidden' }}
        >
          <div
            ref={focusedItemRef}
            className="pointer-events-auto cursor-pointer preserve-3d"
            style={{ transformStyle: 'preserve-3d', transformOrigin: '50% 50%', opacity: 1 }}
            onClick={handleFlip}
          >
            <FocusedProductCard
              key={selectedItem.id}
              product={selectedItem}
              rotationAngle={rotationAngle}
              immediate={rotationImmediate}
              onFaceOffset={handleFaceOffset}
            />
          </div>
        </div>
      )}

      {/* ── Modal view (item left + modal right) ── */}
      {selectedItem && (viewState === 'item-modal' || isModalExiting) && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ zIndex: 60, overflow: 'hidden' }}
        >
          {/* Card uses same flex-centering as item-focused so GSAP transform-origin = viewport center */}
          <div
            className="fixed inset-0 flex items-center justify-center pointer-events-none"
            style={{ perspective: '1000px' }}
          >
            <div
              ref={focusedItemRef}
              className="pointer-events-auto cursor-pointer preserve-3d"
              style={{
                transformStyle: 'preserve-3d', transformOrigin: '50% 50%',
                opacity: 1, willChange: 'transform',
              }}
              onClick={handleFlip}
            >
              <FocusedProductCard
                key={selectedItem.id}
                product={selectedItem}
                rotationAngle={rotationAngle}
                immediate={rotationImmediate}
                onFaceOffset={handleFaceOffset}
              />
            </div>
          </div>
          <div
            className="fixed inset-0 flex items-center justify-center pointer-events-none"
            style={{ width: '70vw', maxWidth: '1400px', left: '45%', transform: 'translateX(-50%)' }}
          >
            <div
              ref={modalRef}
              className={isModalExiting ? 'pointer-events-none flex-shrink-0' : 'pointer-events-auto flex-shrink-0'}
              style={{ width: '500px', maxHeight: '80vh', marginLeft: 'auto', willChange: 'transform, opacity' }}
            >
              <ItemModal product={selectedItem} onClose={handleBackToAisle} />
            </div>
          </div>
        </div>
      )}

      {/* ── Back button ── */}
      {(viewState === 'item-focused' || viewState === 'item-modal') && (
        <button
          onClick={handleBackToAisle}
          className="fixed top-12 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 bg-cereal-cream border-2 border-cereal-brown rounded-lg shadow-[3px_3px_0_#2B1B17] hover:shadow-[4px_4px_0_#2B1B17] hover:-translate-y-[2px] transition-all font-bold text-cereal-brown text-sm"
        >
          ← Back to Shelf
        </button>
      )}

      {/* ── Flip hint ── */}
      {viewState === 'item-focused' && selectedItem?.kind !== 'spice-rack' && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-cereal-cream/90 px-4 py-2 rounded-lg border-2 border-cereal-brown shadow-lg pointer-events-none">
          <p className="text-xs text-cereal-brown font-semibold">
            {isFlipped ? 'Click card to flip back' : 'Click card to see details'}
          </p>
        </div>
      )}

      {/* ── Hint bar ── */}
      {viewState === 'aisle' && (
        <div className="hint-bar">Click a product to examine it</div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ShelfProductWrapper
// ─────────────────────────────────────────────────────────────────────────────
const ShelfProductWrapper = memo(function ShelfProductWrapper({
  product,
  index,
  onRegisterRef,
  onRegisterInvalidate,
  selectedItem,
  viewState,
  onItemClick,
  onItemClickWithModal,
  disable3D,
  onFirstInteractiveModelReady,
  useSharedCanvasPilot,
  onSharedTrackMount,
  onSharedPilotHoverChange,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const wrapperRef = useRef(null);
  const isSelected = selectedItem?.id === product.id;
  const isInteractive3D = Boolean(product.modelPath && !disable3D);
  const isDecor = Boolean(product.decorative); // visual-fluff duplicate, not clickable
  const hitboxWidth = 180;
  const hitboxHeight = 210;

  useEffect(() => {
    if (!wrapperRef.current) return;
    // The spice rack opens a full-screen overlay (not a zoom of the shelf item),
    // so leave its shelf preview visible in the background instead of fading it.
    if (product.kind === 'spice-rack') {
      gsap.set(wrapperRef.current, { opacity: 1 });
      return;
    }
    if (isSelected && (viewState === 'item-focused' || viewState === 'item-modal')) {
      const t = setTimeout(() => {
        gsap.to(wrapperRef.current, { opacity: 0, duration: 0.2, ease: 'power2.out' });
      }, 50);
      return () => clearTimeout(t);
    } else if (!isSelected) {
      gsap.set(wrapperRef.current, { opacity: 1 });
    }
  }, [isSelected, viewState, product.kind]);

  const handleClick = () => {
    if (onItemClickWithModal && product.useModal) onItemClickWithModal(product);
    else onItemClick(product);
  };
  const handleHoverEnter = () => {
    if (viewState !== 'aisle') return;
    setIsHovered(true);
    if (useSharedCanvasPilot) onSharedPilotHoverChange?.(product.id, true);
  };
  const handleHoverLeave = () => {
    setIsHovered(false);
    if (useSharedCanvasPilot) onSharedPilotHoverChange?.(product.id, false);
  };
  const handleSharedTrackRef = useCallback(
    (el) => {
      onSharedTrackMount?.(product.id, el);
    },
    [onSharedTrackMount, product.id]
  );

  return (
    <div
      ref={(el) => {
        wrapperRef.current = el;
        onRegisterRef?.(product.id, el);
      }}
      style={{ width: '220px', height: '270px', display: 'inline-block', position: 'relative', flexShrink: 0, overflow: 'visible', pointerEvents: isDecor ? 'none' : undefined, zIndex: isDecor ? 0 : 2 }}
      onClick={!isInteractive3D && !isDecor ? handleClick : undefined}
      onMouseEnter={!isInteractive3D && !isDecor ? handleHoverEnter : undefined}
      onMouseLeave={!isInteractive3D && !isDecor ? handleHoverLeave : undefined}
      tabIndex={!isInteractive3D && !isDecor && viewState === 'aisle' ? 0 : -1}
      role={!isInteractive3D && !isDecor ? 'button' : undefined}
      onKeyDown={!isInteractive3D && !isDecor ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); } } : undefined}
      aria-hidden={isDecor ? true : undefined}
    >
      {isInteractive3D && useSharedCanvasPilot ? (
        <div
          ref={handleSharedTrackRef}
          style={{ width: '220px', height: '270px', position: 'relative' }}
        />
      ) : isInteractive3D ? (
        <ShelfProduct3D
          product={product}
          isHovered={isHovered}
          onReady={onFirstInteractiveModelReady}
          onRegisterInvalidate={onRegisterInvalidate}
        />
      ) : product.previewImage ? (
        <ShelfPreviewImage product={product} isHoverable={!isDecor && viewState === 'aisle'} dim={isDecor} />
      ) : (
        <ProductBox product={product} index={index} isHoverable={viewState === 'aisle'} />
      )}
      {isInteractive3D && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '0px',
            transform: 'translateX(-50%)',
            width: `${hitboxWidth}px`,
            height: `${hitboxHeight}px`,
            cursor: viewState === 'aisle' ? 'pointer' : 'default',
            zIndex: 2,
          }}
          onClick={handleClick}
          onMouseEnter={handleHoverEnter}
          onMouseLeave={handleHoverLeave}
          tabIndex={viewState === 'aisle' ? 0 : -1}
          role="button"
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); } }}
          aria-label={`View ${product.title}`}
        />
      )}
    </div>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// ShelfPreviewImage — flat 2D preview (e.g. the spice rack) shown on the shelf.
// Clicking the wrapper opens the product's focus view; this just renders the art
// with the same hover lift as ProductBox.
// ─────────────────────────────────────────────────────────────────────────────
function ShelfPreviewImage({ product, isHoverable, dim = false }) {
  const ref = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  useLayoutEffect(() => {
    if (!ref.current || !isHoverable) return;
    gsap.to(ref.current, {
      y: isHovered ? -15 : 0,
      scale: isHovered ? 1.08 : 1,
      duration: 0.3,
      ease: 'power2.out',
    });
  }, [isHovered, isHoverable]);

  return (
    <div
      ref={ref}
      className="flex items-center justify-center"
      style={{
        width: '220px',
        height: '270px',
        cursor: isHoverable ? 'pointer' : 'default',
        // Decorative duplicates are darkened so the real (interactive) rack in
        // the middle reads clearly as the hero.
        filter: dim ? 'brightness(0.75)' : undefined,
      }}
      onMouseEnter={() => isHoverable && setIsHovered(true)}
      onMouseLeave={() => isHoverable && setIsHovered(false)}
    >
      <img
        src={product.previewImage}
        alt={product.title}
        draggable={false}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          transform: 'translateY(57px)', // sit lower on the plank
          filter: 'drop-shadow(4px 5px 2px rgba(43,27,23,0.35))',
        }}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ProductBox
// ─────────────────────────────────────────────────────────────────────────────
function ProductBox({ product, index, isHoverable }) {
  const boxRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  useLayoutEffect(() => {
    if (!boxRef.current || !isHoverable) return;
    gsap.to(boxRef.current, {
      y: isHovered ? -15 : 0,
      scale: isHovered ? 1.15 : 1,
      duration: 0.3,
      ease: 'power2.out',
    });
  }, [isHovered, isHoverable]);

  return (
    <div
      ref={boxRef}
      className="relative"
      style={{ width: '180px', height: '220px' }}
      onMouseEnter={() => isHoverable && setIsHovered(true)}
      onMouseLeave={() => isHoverable && setIsHovered(false)}
    >
      <div
        className="absolute inset-0 rounded-lg border-4 border-cereal-brown shadow-[8px_8px_0_rgba(43,27,23,0.3)] flex flex-col items-center justify-center p-3"
        style={{ backgroundColor: product.color }}
      >
        <div className="text-center">
          <div className="text-[0.6rem] font-bold text-cereal-cream/80 mb-1">
            {String(index + 1).padStart(2, '0')}
          </div>
          <div className="text-xs font-bold text-cereal-cream leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
            {product.title.split(' ')[0]}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FocusedProductCard
// ─────────────────────────────────────────────────────────────────────────────
function FocusedProductCard({ product, rotationAngle = 0, immediate = false, onFaceOffset }) {
  const [spriteVisible, setSpriteVisible] = useState(true);
  // Canvas always mounts immediately so R3F measures the container at scale:1 before
  // GSAP applies any CSS transform — ResizeObserver won't fire on CSS transforms, so
  // the 800×1000 size stays correct throughout the zoom.
  const [webglMounted] = useState(true);
  const [hasSpriteError, setHasSpriteError] = useState(false);

  const hasModel = Boolean(product.modelPath);

  // Forward to parent for GSAP positioning. Sprite swap is driven solely by the
  // 900ms fallback timer so the sprite covers the full zoom animation.
  const handleFaceOffset = useCallback((cx, cy) => {
    onFaceOffset?.(cx, cy);
  }, [onFaceOffset]);

  useEffect(() => {
    if (!hasModel || !can3D()) return;
    // 900 ms fallback: if onCenterReady never fires (model error / very slow load),
    // ensure the sprite doesn't show forever. Double-rAF here too for the same reason.
    const swapTimer = setTimeout(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setSpriteVisible(false));
      });
    }, 900);
    return () => clearTimeout(swapTimer);
  }, [hasModel]);

  // No model — CSS card fallback
  if (!hasModel) {
    return (
      <div className="relative preserve-3d" style={{ transformStyle: 'preserve-3d', width: '112px', height: '144px' }}>
        <div
          className="absolute inset-0 backface-hidden rounded-lg border-4 border-cereal-brown shadow-[8px_8px_0_rgba(43,27,23,0.3)] flex flex-col items-center justify-center p-3"
          style={{ backgroundColor: product.color, backfaceVisibility: 'hidden' }}
        >
          <div className="text-center">
            <div className="text-[0.6rem] font-bold text-cereal-cream/80 mb-1">{product.subtitle}</div>
            <div className="text-xs font-bold text-cereal-cream leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
              {product.title.split(' ')[0]}
            </div>
          </div>
        </div>
        <div
          className="absolute inset-0 backface-hidden rounded-lg border-4 border-cereal-brown shadow-[8px_8px_0_rgba(43,27,23,0.3)] flex flex-col p-2 bg-cereal-cream overflow-hidden"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <div className="text-center mb-1">
            <div className="inline-block px-2 py-0.5 rounded-full text-[0.5rem] font-bold text-cereal-cream mb-1" style={{ backgroundColor: product.color }}>
              {product.subtitle}
            </div>
            <h3 className="text-[0.6rem] font-bold text-cereal-brown mb-1" style={{ fontFamily: 'var(--font-display)' }}>{product.title}</h3>
          </div>
          <p className="text-[0.45rem] text-cereal-brown/80 mb-1 leading-tight line-clamp-3">{product.description}</p>
          <div className="mt-auto">
            <div className="flex gap-0.5 flex-wrap justify-center">
              {product.tech?.slice(0, 3).map((tech, idx) => (
                <span key={idx} className="px-1 py-0.5 border border-cereal-brown/40 rounded text-[0.4rem] text-cereal-brown font-semibold">{tech}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mobile: sprites only, crossfade on flip. Falls back to CSS card if no sprite.
  if (!can3D()) {
    if (!hasSpriteError) {
      return (
        <FocusedProductSprite
          product={product}
          rotationAngle={rotationAngle}
          onError={() => setHasSpriteError(true)}
        />
      );
    }
    // No sprite available on mobile — show a plain placeholder
    return (
      <div
        className="rounded-lg border-4 border-cereal-brown flex items-center justify-center"
        style={{ width: '112px', height: '144px', backgroundColor: product.color }}
      >
        <span className="text-xs font-bold text-cereal-cream text-center px-2" style={{ fontFamily: 'var(--font-display)' }}>
          {product.title.split(' ')[0]}
        </span>
      </div>
    );
  }

  // Desktop: sprite during zoom (cheap PNG composite keeps animation smooth),
  // WebGL mounts hidden and swaps in once the zoom lands.
  return (
    <div style={{ position: 'relative', width: '800px', height: '1000px', overflow: 'visible' }}>
      {/* WebGL — always mounted, hidden behind sprite; instant swap once model is ready */}
      {(webglMounted || hasSpriteError) && (
        <div style={{
          position: 'absolute', inset: 0, overflow: 'visible',
          opacity: spriteVisible && !hasSpriteError ? 0 : 1,
        }}>
          <FocusedProduct3D product={product} rotationAngle={rotationAngle} immediate={immediate} onFaceOffset={handleFaceOffset} />
        </div>
      )}
      {/* Sprite — shown during zoom for performance; instant swap avoids double-exposure flicker */}
      {!hasSpriteError && (
        <div style={{
          position: 'absolute', inset: 0, overflow: 'visible',
          opacity: spriteVisible ? 1 : 0,
          pointerEvents: 'none',
        }}>
          <FocusedProductSprite
            product={product}
            rotationAngle={0}
            onError={() => setHasSpriteError(true)}
          />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ItemModal
// ─────────────────────────────────────────────────────────────────────────────
function ItemModal({ product, onClose }) {
  return (
    <div className="bg-cereal-cream rounded-lg border-4 border-cereal-brown shadow-[12px_12px_0_rgba(43,27,23,0.3)] p-6 overflow-y-auto max-h-[80vh]">
      <div className="mb-4 pb-4 border-b-2 border-cereal-brown/30">
        <div className="inline-block px-3 py-1 rounded-full text-xs font-bold text-cereal-cream mb-2" style={{ backgroundColor: product.color }}>
          {product.subtitle}
        </div>
        <h2 className="text-2xl font-bold text-cereal-brown mb-1" style={{ fontFamily: 'var(--font-display)' }}>
          {product.title}
        </h2>
      </div>
      <div className="mb-6">
        <p className="text-sm text-cereal-brown/90 leading-relaxed">{product.description}</p>
      </div>
      {product.tech?.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-bold text-cereal-brown mb-3 uppercase tracking-wide">Tech Stack</h3>
          <div className="flex flex-wrap gap-2">
            {product.tech.map((tech, idx) => (
              <span key={idx} className="px-3 py-1.5 border-2 border-cereal-brown/40 rounded-md text-xs text-cereal-brown font-semibold bg-cereal-cream/50">{tech}</span>
            ))}
          </div>
        </div>
      )}
      {product.githubUrl ? (
        <div className="mb-6">
          <h3 className="text-sm font-bold text-cereal-brown mb-3 uppercase tracking-wide">Source</h3>
          <a
            href={product.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#24292f] text-white font-semibold text-sm border border-[#1b1f24] shadow-[2px_2px_0_rgba(43,27,23,0.35)] hover:bg-[#32383f] hover:-translate-y-px active:translate-y-0 transition-all"
          >
            <svg height="18" width="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
            </svg>
            View on GitHub
          </a>
        </div>
      ) : (
        <div className="mb-6">
          <h3 className="text-sm font-bold text-cereal-brown mb-3 uppercase tracking-wide">Details</h3>
          <div className="text-sm text-cereal-brown/80 space-y-2">
            <p>Add your custom content here for {product.title}</p>
          </div>
        </div>
      )}
      <div className="flex gap-3 pt-4 border-t-2 border-cereal-brown/30">
        <button onClick={onClose} className="px-4 py-2 bg-cereal-brown text-cereal-cream rounded-md font-bold text-sm hover:bg-cereal-brown/90 transition-colors">
          Close
        </button>
      </div>
    </div>
  );
}
