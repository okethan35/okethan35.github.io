import { useState, useRef, useLayoutEffect, useEffect, useMemo, useCallback, memo } from 'react';
import { gsap } from 'gsap';
import FocusedProduct3D from './3D/FocusedProduct3D';
import FocusedProductSprite from './3D/FocusedProductSprite';
import ShelfProduct3D from './3D/ShelfProduct3D';
import AisleSharedCanvasPilot from './3D/AisleSharedCanvasPilot';
import ShelfBackground from './3D/ShelfBackground';
import { canHandle3D } from '../utils/deviceDetection';
import { getUniqueModelPaths, preloadModelAssets } from '../utils/modelPreload';
import { createPerfTimer, logPerfEvent } from '../utils/performanceMonitor';
import './GroceryStore3D.css';
import { AISLES } from '../data/aisles.js';

const FORCE_3D_FOR_PERF_MATRIX =
  import.meta.env.VITE_PERF_MATRIX_FORCE_3D === 'true';
const CAN_3D = FORCE_3D_FOR_PERF_MATRIX || canHandle3D();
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
const SWOOP_DURATION = 0.38; // seconds

// Plank positions as % of shelf height (bottom edge of each plank)
const PLANK_PCT = ['66.666%', '33.333%', '0%'];

// Shelf models sit on the plank so their visual centre is below the 220×270 wrapper's
// geometric centre. Adjust in both getItemStartPos and handleBackToAisle together if
// layout or model sizing changes.
const SHELF_VISUAL_Y_OFFSET = 80;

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
              style={{ bottom: rowBottoms[ri] }}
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
                  disable3D={!CAN_3D}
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
    if (!CAN_3D) return;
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
    if (!selectedItem || !focusedItemRef.current) return;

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
        setSelectedItem(null);
        setViewState('aisle');
        setIsFlipped(false);
        setIsModalExiting(false);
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

        {/* Background layer — parallax (moves at 65% speed) */}
        <div
          className="world-strip-bg"
          style={{
            transform: `translateX(${-activeIdx * 100 * 0.65}vw)`,
            transition: `transform ${SWOOP_DURATION * 1.15}s ${SWOOP_EASE}`,
          }}
        >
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

        {/* Shelf layer — full speed */}
        <div
          className="world-strip-shelf"
          style={{
            width: `${AISLES.length * 100}vw`,
            transform: `translateX(${-activeIdx * 100}vw)`,
            transition: `transform ${SWOOP_DURATION}s ${SWOOP_EASE}`,
          }}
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

      {/* ── Focused item (centered view) ── */}
      {selectedItem && viewState === 'item-focused' && (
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
      {viewState === 'item-focused' && (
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
  const hitboxWidth = 120;
  const hitboxHeight = 140;

  useEffect(() => {
    if (!wrapperRef.current) return;
    if (isSelected && (viewState === 'item-focused' || viewState === 'item-modal')) {
      const t = setTimeout(() => {
        gsap.to(wrapperRef.current, { opacity: 0, duration: 0.2, ease: 'power2.out' });
      }, 50);
      return () => clearTimeout(t);
    } else if (!isSelected) {
      gsap.set(wrapperRef.current, { opacity: 1 });
    }
  }, [isSelected, viewState]);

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
      style={{ width: '220px', height: '270px', display: 'inline-block', position: 'relative', flexShrink: 0, overflow: 'visible' }}
      onClick={!isInteractive3D ? handleClick : undefined}
      onMouseEnter={!isInteractive3D ? handleHoverEnter : undefined}
      onMouseLeave={!isInteractive3D ? handleHoverLeave : undefined}
      tabIndex={!isInteractive3D && viewState === 'aisle' ? 0 : -1}
      role={!isInteractive3D ? 'button' : undefined}
      onKeyDown={!isInteractive3D ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); } } : undefined}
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
        />
      ) : (
        <ProductBox product={product} index={index} isHoverable={viewState === 'aisle'} />
      )}
      {isInteractive3D && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, 0%)',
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
    if (!hasModel || !CAN_3D) return;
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
  if (!CAN_3D) {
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
      <div className="mb-6">
        <h3 className="text-sm font-bold text-cereal-brown mb-3 uppercase tracking-wide">Details</h3>
        <div className="text-sm text-cereal-brown/80 space-y-2">
          <p>Add your custom content here for {product.title}</p>
        </div>
      </div>
      <div className="flex gap-3 pt-4 border-t-2 border-cereal-brown/30">
        <button onClick={onClose} className="px-4 py-2 bg-cereal-brown text-cereal-cream rounded-md font-bold text-sm hover:bg-cereal-brown/90 transition-colors">
          Close
        </button>
      </div>
    </div>
  );
}
