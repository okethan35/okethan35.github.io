import { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';
import { gsap } from 'gsap';
import ShelfBackground from './3D/ShelfBackground';
import Cart from './Cart';
import CheckoutContact from './CheckoutContact';
import { AisleEnd, NextAisleSigns, StoreEnd } from './AisleSigns';
import ItemModal from './ItemModal';
import OpenedProduct from './OpenedProduct';
import ShelfUnit from './ShelfUnit';
import SpiceRackView from './SpiceRackView';
import { getLanding, getShelfFrame } from '../data/shelfFrames';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { preloadProduct, warmLive3D } from '../utils/live3D';
import { getClosePosition, getOpenPosition, getPanelLayout } from '../utils/openedLayout';
import { playSound, setRoomSound } from '../utils/playSound';
import { textOn } from '../utils/textColor';
import { CEILING_LAMP, FLOOR_TILE } from '../utils/roomPerspective';
import { findJar, findPlace, findProduct } from '../utils/places';
import { useStoreHistory } from '../utils/useStoreHistory';
import { useEscape } from '../utils/useEscape';
import { useTossing } from '../utils/useTossing';
import { usePushing } from '../utils/usePushing';
import { getWindowShape, isTouchScreen } from '../utils/windowShape';
import './GroceryStore3D.css';
import { AISLES } from '../data/aisles.js';

/**
 * GroceryStore3D — Illustrated grocery store shelf experience.
 *
 * Layout:
 * - Full illustrated room background (ShelfBackground.jsx)
 * - Aisle sign nav hanging from ceiling
 * - Walking between aisles (the whole store slides past, with a column between aisles)
 * - Unified shelf cabinet with absolute product placement
 * - Floor and light that stay with the window while the wall slides
 *
 * Products on the shelves are images. Live 3D exists only while a product is open
 * (OpenedProduct) or the spice rack is out (SpiceRack3D).
 */

const AISLE_GAP = 240; // the column between two aisles, --aisle-gap in GroceryStore3D.css
const WALL_SPEED = 0.85; // the wall is a little further away than the shelves
const LINK_PAUSE_MS = 700; // a link to a product shows its shelf first
const FAR_ENOUGH = 0.12; // of the way to the next aisle: a push this long goes there
const FLICK = 0.25; // aisles per second: so does a push this quick
const CART_PUSH = 0.4; // of the window: pushing the cart this far is a whole aisle
const PAST_THE_END = 130; // px the first and last aisle give, less than their end walls are wide
const walkSeconds = (aisles) => 0.55 + 0.2 * aisles;

// ─────────────────────────────────────────────────────────────────────────────
// AisleSign nav — hangs from ceiling, never moves. Phones show the hint in it.
// ─────────────────────────────────────────────────────────────────────────────
function AisleSignNav({ activeId, onSelect, disabled, signRef, hint, isAway }) {
  return (
    <nav className={`nav-wrap${isAway ? ' nav-wrap-away' : ''}`} aria-label="Aisles" inert={disabled}>
      <div className="nav-hanging" ref={signRef}>
      <div className="nav-rods">
        <div className="nav-rod" />
        <div className="nav-rod" />
      </div>
      <div className="nav-sign">
        <div className={`nav-subhead${hint ? ' nav-subhead-hint' : ''}`} aria-hidden="true">{hint && <b>{hint}</b>}<span>Ethan&apos;s</span><span>Grocery</span><span>Portfolio</span></div>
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
      </div>
    </nav>
  );
}

// The info panel slides in from the side, or from below on an upright phone.
const getPanelOffset = () => (getWindowShape() === 'phone' ? { x: 0, y: 80 } : { x: 100, y: 0 });

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function GroceryStore3D({ onAisleChange }) {
  const [startPlace] = useState(() => findPlace(window.location.hash)); // a link to somewhere inside
  const [activeIdx, setActiveIdx]     = useState(startPlace?.idx ?? 0);
  const [arrivedIdx, setArrivedIdx]   = useState(startPlace?.idx ?? 0); // where the last walk ended
  const [bag, setBag]                 = useState([]); // products opened so far, for the checkout
  const [selectedItem, setSelectedItem] = useState(null);
  const [isClosing, setIsClosing]     = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [isClose, setIsClose] = useState(false); // held up close, to read
  const [startPosition, setStartPosition] = useState({ x: 0, y: 0, scaleX: 1, scaleY: 1 });
  const [panelLayout, setPanelLayout] = useState(getPanelLayout);

  const itemRefs    = useRef({});
  const storeRef = useRef(null);
  const cartRef = useRef(null);
  const tossLayerRef = useRef(null);
  const columnsRef = useRef(null);
  const shelfStripRef = useRef(null);
  const bgStripRef     = useRef(null);
  const floorRef       = useRef(null);
  const ceilingRef     = useRef(null);
  const signRef        = useRef(null);
  const walkRef        = useRef({ at: startPlace?.idx ?? 0, isWalking: false, idx: 0, opensNext: null });
  const modalRef    = useRef(null);
  const focusedItemRef = useRef(null);
  const rackRef = useRef(null); // the opened 3D spice rack
  const [putJarBack, setPutJarBack] = useState(null); // while a jar is out of it
  const handleHoldJar = useCallback((putBack) => setPutJarBack(() => putBack), []);
  const lensRef = useRef(null); // zooms the opened product's camera, 0 to 1
  const nearRef = useRef({ at: 0 }); // how far along a close look is
  const isCloseRef = useRef(false);
  const dimOverlayRef  = useRef(null);
  const backButtonRef  = useRef(null);
  const isClosingRef   = useRef(false);
  const openRef        = useRef(null);
  const wantsJarRef    = useRef(null); // to take out of the rack once it opens
  const [startJarId, setStartJarId] = useState(null);
  const goesNextRef    = useRef(null); // where Back or Forward leads after a product closes

  const activeAisle = AISLES[activeIdx];
  const isBrowsing = !selectedItem;
  const isRackOpen = selectedItem?.kind === 'spice-rack';
  const registerItemRef = useCallback((id, el) => {
    if (el) itemRefs.current[id] = el;
  }, []);

  const rackId = isRackOpen ? selectedItem.id : null;
  const getRackPicture = useCallback(() => itemRefs.current[rackId]?.querySelector('.shelf-picture'), [rackId]);

  useEffect(() => warmLive3D(), []);

  // The fridge hums
  useEffect(() => setRoomSound(activeAisle.id === 'skills' ? 'fridge' : 'store'), [activeAisle.id]);

  // ── Aisle switching ──────────────────────────────────────────────
  const handleAisleChange = useCallback((aisleId, idx) => {
    if (idx === activeIdx || !isBrowsing) return;
    if (onAisleChange) onAisleChange(aisleId);
    AISLES[idx].products?.filter((p) => p.kind === 'spice-rack').forEach(preloadProduct);
    Object.assign(walkRef.current, { isWalking: true, idx, opensNext: null });
    wantsJarRef.current = null;
    setActiveIdx(idx);
  }, [activeIdx, isBrowsing, onAisleChange]);

  const goToNeighbor = useCallback((step) => {
    const aisle = AISLES[activeIdx + step];
    if (aisle) handleAisleChange(aisle.id, activeIdx + step);
  }, [activeIdx, handleAisleChange]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!step || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (shelfStripRef.current.closest('[inert]')) return; // still outside
      goToNeighbor(step);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToNeighbor]);

  // ── Walking: one number moves the shelves, wall and floor together ──
  const placeStore = useCallback(() => {
    const x = -walkRef.current.at * (window.innerWidth + AISLE_GAP);
    gsap.set(shelfStripRef.current, { x });
    gsap.set(bgStripRef.current, { x: x * WALL_SPEED });
    gsap.set(floorRef.current, { x: x % FLOOR_TILE, rotationX: 58 });
    gsap.set(ceilingRef.current, { x: x % CEILING_LAMP, rotationX: -58 });
    columnsRef.current ??= shelfStripRef.current.querySelectorAll('.aisle-end');
    columnsRef.current.forEach((column, i) => { // you look at them from the middle of the window
      const left = i * (window.innerWidth + AISLE_GAP) - AISLE_GAP + x;
      if (Math.abs(left) < 2 * window.innerWidth) column.style.setProperty('--eye-x', `${window.innerWidth / 2 - left}px`);
    });
    cartRef.current?.roll(x);
  }, []);

  const arrive = useCallback((idx, distance) => {
    const walk = walkRef.current;
    const item = walk.opensNext;
    Object.assign(walk, { isWalking: false, isPushed: false, opensNext: null });
    if (distance) shelfStripRef.current.dataset.stopped = Math.sign(distance);
    setArrivedIdx(idx);
    if (item) openRef.current(item);
  }, []);

  useLayoutEffect(() => {
    const walk = walkRef.current;
    const distance = activeIdx - walk.at;
    if (!distance || prefersReducedMotion()) {
      walk.at = activeIdx;
      placeStore();
      gsap.delayedCall(0, arrive, [activeIdx, distance]);
      return;
    }
    const duration = walkSeconds(Math.abs(distance));
    playSound('walk', { seconds: duration });
    delete shelfStripRef.current.dataset.stopped;
    gsap.to(walk, { at: activeIdx, duration, ease: walk.isPushed ? 'power2.out' : 'power2.inOut', overwrite: true, onUpdate: placeStore, onComplete: () => arrive(activeIdx, distance) });
    // The hanging sign swings as you pass under it
    gsap.timeline({ overwrite: true })
      .to(signRef.current, { rotation: Math.sign(distance) * 1.1, duration: duration * 0.5, ease: 'sine.inOut' })
      .to(signRef.current, { rotation: 0, duration: 1.4, ease: 'elastic.out(1, 0.4)' });
  }, [activeIdx, placeStore, arrive]);

  const putInCart = (item) => setBag((items) => [...items.filter((i) => i.id !== item.id), item]);
  const tossing = useTossing(tossLayerRef, cartRef, putInCart);
  const tossingRef = useRef(tossing);

  // ── Pushing: the store follows the hand, then rolls on to the next aisle or back ──
  usePushing(storeRef, {
    onLift: (el, x, y) => {
      const product = activeAisle.products.find((p) => p.id === el.dataset.toss);
      return Boolean(product) && isBrowsing && !walkRef.current.isWalking && tossing.lift(product, el, x, y);
    },
    onCarry: tossing.carry,
    onToss: tossing.toss,
    onGrab: (by) => {
      const walk = walkRef.current;
      if (!isBrowsing) return false;
      gsap.killTweensOf(walk);
      delete shelfStripRef.current.dataset.stopped;
      // The store goes the way it is dragged. The cart goes the way it is pushed, so the
      // store passes it the other way.
      const pxPerAisle = by === 'cart' ? -CART_PUSH * window.innerWidth : window.innerWidth + AISLE_GAP;
      Object.assign(walk, { isWalking: true, isPushed: true, opensNext: null, from: walk.at, by, pxPerAisle });
      playSound('cart');
      return true;
    },
    onPush: (px) => {
      const walk = walkRef.current;
      const at = walk.from - px / walk.pxPerAisle;
      const inside = Math.max(0, Math.min(AISLES.length - 1, at));
      // Harder to pull the further it goes
      const over = (at - inside) * (window.innerWidth + AISLE_GAP);
      walk.at = inside + (over / (1 + Math.abs(over) / PAST_THE_END)) / (window.innerWidth + AISLE_GAP);
      placeStore();
      if (walk.by === 'cart') cartRef.current.follow(px);
    },
    onLetGo: (pxPerSecond) => {
      const walk = walkRef.current;
      cartRef.current.follow(null);
      const speed = -pxPerSecond / walk.pxPerAisle;
      const way = walk.at - activeIdx;
      let idx = activeIdx;
      if (Math.abs(speed) > FLICK) {
        const isOnward = Math.sign(speed) === Math.sign(walk.at - walk.from || speed);
        idx = Math.round(walk.from) + (isOnward ? Math.sign(speed) : 0);
      } else if (Math.abs(way) > FAR_ENOUGH) idx += Math.sign(way) * Math.max(1, Math.round(Math.abs(way)));
      idx = Math.max(0, Math.min(AISLES.length - 1, idx));
      const next = AISLES[idx];
      if (idx !== activeIdx) {
        handleAisleChange(next.id, idx);
        return;
      }
      gsap.to(walk, {
        at: activeIdx,
        duration: prefersReducedMotion() ? 0 : 0.6,
        ease: 'back.out(1.3)',
        overwrite: true,
        onUpdate: placeStore,
        onComplete: () => arrive(activeIdx, 0),
      });
    },
  });

  const selectedItemRef = useRef(null);
  useEffect(() => { selectedItemRef.current = selectedItem; }, [selectedItem]);
  useEffect(() => { isCloseRef.current = isClose; }, [isClose]);

  // Keep the store in place when the window changes size (transforms are in px).
  useEffect(() => {
    const onResize = () => {
      placeStore();
      // Keep an opened product in place too, unless it is already flying back.
      setPanelLayout(getPanelLayout());
      if (focusedItemRef.current && selectedItemRef.current && !isClosingRef.current) {
        gsap.set(focusedItemRef.current, { ...(isCloseRef.current ? getClosePosition : getOpenPosition)(selectedItemRef.current), overwrite: true });
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [placeStore]);

  // ── Opening: zoom from the shelf slot, then slide the info panel in ──
  useLayoutEffect(() => {
    const card = focusedItemRef.current;
    if (!card || !selectedItem) return undefined;
    if (prefersReducedMotion()) {
      gsap.set(card, getOpenPosition(selectedItem));
      gsap.fromTo([card, modalRef.current], { opacity: 0 }, { opacity: 1, duration: 0.2 });
      return undefined;
    }
    gsap.set(card, { ...startPosition, opacity: 1 });
    gsap.set(modalRef.current, { ...getPanelOffset(), opacity: 0, scale: 0.9 });

    const frame = requestAnimationFrame(() => {
      gsap.to(card, { ...getOpenPosition(selectedItem), duration: 0.8, ease: 'power2.inOut' });
      gsap.to(modalRef.current, { x: 0, y: 0, opacity: 1, scale: 1, duration: 0.5, delay: 0.4, ease: 'power2.out' });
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

  // Where the opened card must sit to cover the product on its shelf exactly. Measures the
  // picture, not its slot, so a product raised by the pointer opens from where it is.
  const getShelfPosition = useCallback((item) => {
    const el = itemRefs.current[item.id];
    if (!el) return { x: 0, y: 0, scaleX: 1, scaleY: 1 };
    const rect = ((item.modelPath && el.querySelector('img')) || el).getBoundingClientRect();
    const shrink = rect.width / getShelfFrame(item).width;
    const { scaleX, scaleY, offsetY } = getLanding(item);
    return {
      scaleX: scaleX * shrink,
      scaleY: scaleY * shrink,
      x: rect.left + rect.width / 2 - window.innerWidth / 2,
      y: rect.top + rect.height / 2 - window.innerHeight / 2 + offsetY * shrink,
    };
  }, []);

  const handleOpen = useCallback((item) => {
    if (tossingRef.current.isOut(item)) return; // nothing there to open
    const walk = walkRef.current;
    if (walk.isWalking) { // open it once the shelf stands still
      if (AISLES[walk.idx].products.includes(item)) walk.opensNext = item;
      return;
    }
    isClosingRef.current = false;
    setIsClosing(false);
    delete shelfStripRef.current.dataset.stopped; // or it would be measured while it totters
    setStartPosition(getShelfPosition(item));
    setRotationAngle(0);
    nearRef.current.at = 0;
    playSound('pickUp');
    setStartJarId(wantsJarRef.current);
    wantsJarRef.current = null;
    setSelectedItem(item);
    setBag((items) => [...items.filter((i) => i.id !== item.id), item]);
    gsap.to(dimOverlayRef.current, { opacity: 1, duration: 0.5, overwrite: true });
  }, [getShelfPosition]);
  useLayoutEffect(() => { openRef.current = handleOpen; }, [handleOpen]);

  // ── A close look: the product fills the window, and the panel makes way ──
  const zoomTo = (near, duration) => {
    if (nearRef.current.at === near) return;
    gsap.to(nearRef.current, {
      at: near,
      duration: prefersReducedMotion() ? 0 : duration,
      ease: 'power2.inOut',
      overwrite: true,
      onUpdate: () => lensRef.current?.(nearRef.current.at),
    });
  };

  const handleLook = () => {
    if (isClosingRef.current) return;
    const isNear = !isClose;
    const pace = prefersReducedMotion() ? 0 : 1;
    playSound(isNear ? 'pickUp' : 'turn');
    setIsClose(isNear);
    // It may have stopped on a narrow side, which only makes sense up close
    if (!isNear) setRotationAngle((angle) => (angle % 180 ? Math.round(angle / 180) * 180 : angle));
    zoomTo(isNear ? 1 : 0, 0.55);
    gsap.killTweensOf(modalRef.current);
    gsap.to(focusedItemRef.current, {
      ...(isNear ? getClosePosition : getOpenPosition)(selectedItem),
      duration: 0.55 * pace,
      ease: 'power2.inOut',
      overwrite: true,
    });
    gsap.to(modalRef.current, isNear
      ? { ...getPanelOffset(), autoAlpha: 0, duration: 0.25 * pace, ease: 'power2.in' }
      : { x: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.35 * pace, delay: 0.2 * pace, ease: 'power2.out' });
  };

  // ── Closing: fly back to the shelf slot ──────────────────────────
  const handleClose = () => {
    if (!selectedItem || isClosingRef.current) return;
    isClosingRef.current = true;
    gsap.to(dimOverlayRef.current, { opacity: 0, duration: 0.5, overwrite: true });

    const card = focusedItemRef.current;
    if (!card) { // the spice rack folds itself up; the flat one just goes
      const finish = () => {
        setSelectedItem(null);
        setIsClosing(false);
      };
      playSound('putBack', {}, rackRef.current && !prefersReducedMotion() ? 0.65 : 0);
      setIsClosing(true);
      if (rackRef.current) rackRef.current.putAway(finish);
      else finish();
      return;
    }

    playSound('putBack', {}, prefersReducedMotion() ? 0 : 0.72); // as it lands
    setIsClosing(true);
    setIsClose(false);
    zoomTo(0, 0.5);
    setRotationAngle((angle) => Math.round(angle / 360) * 360); // turn to the front

    // Stop the opening zoom first, or both animations fight over the card.
    gsap.killTweensOf([card, modalRef.current]);
    const finish = () => {
      setSelectedItem(null);
      setIsClosing(false);
    };
    const shelfPicture = itemRefs.current[selectedItem.id].querySelector('.shelf-picture');
    if (prefersReducedMotion()) {
      gsap.to(shelfPicture, { opacity: 1, duration: 0.2 });
      gsap.to([card, modalRef.current], { opacity: 0, duration: 0.2, onComplete: finish });
      return;
    }
    // By now the card looks exactly like the shelf picture (see OpenedProduct), so they
    // trade places in one frame. Overlapping them would double the shadow.
    const land = () => {
      gsap.set(shelfPicture, { opacity: 1 });
      gsap.set(card, { opacity: 0 });
      finish();
    };
    gsap.to(modalRef.current, { ...getPanelOffset(), opacity: 0, scale: 0.9, delay: 0.2, duration: 0.4, ease: 'power2.out' });
    gsap.to(card, {
      ...getShelfPosition(selectedItem),
      duration: 0.8,
      ease: 'power2.inOut',
      onComplete: land,
    });
  };

  // From a jar to a project that used it, or back: what is open goes away, then you walk over
  const visit = (place) => {
    if (isClosingRef.current) return;
    goesNextRef.current = place;
    preloadProduct(place.product);
    handleClose();
  };

  // ── Links, and the browser's Back and Forward ────────────────────
  useStoreHistory({ idx: activeIdx, product: isClosing ? null : selectedItem }, ({ idx, product }) => {
    if (selectedItem) {
      goesNextRef.current = idx !== activeIdx || product ? { idx, product } : null;
      handleClose();
    } else if (idx !== activeIdx) {
      handleAisleChange(AISLES[idx].id, idx);
      walkRef.current.opensNext = product;
    } else if (product) handleOpen(product);
  });
  useEffect(() => { // once a closed product is back, carry on
    const place = goesNextRef.current;
    if (selectedItem || !place) return;
    goesNextRef.current = null;
    if (place.idx !== activeIdx) {
      handleAisleChange(AISLES[place.idx].id, place.idx);
      walkRef.current.opensNext = place.product;
      wantsJarRef.current = place.jarId ?? null;
    } else handleOpen(place.product);
  }, [selectedItem, activeIdx, handleAisleChange, handleOpen]);
  useEffect(() => {
    if (!startPlace?.product) return undefined;
    const timer = setTimeout(() => openRef.current(startPlace.product), LINK_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [startPlace]);

  useEscape(() => {
    if (isClose) handleLook();
    else if (!isRackOpen) handleClose(); // the rack puts its jar back first
  });

  // Show the next side, starting from whichever side is closest now.
  const handleTurn = () => {
    if (isClosingRef.current) return;
    playSound('turn');
    setRotationAngle((angle) => (Math.round(angle / 180) + 1) * 180);
  };

  const handleDrop = (angle) => {
    if (isClosingRef.current) return;
    setRotationAngle(angle);
  };

  // Checkout aisle has no click-to-examine products — its magazine covers are plain
  // external links, so the generic shelf hint would be misleading.
  const hint = activeAisle.id !== 'contact' && `${isTouchScreen() ? 'Tap' : 'Click'} a product to examine it`;

  // ── Render ───────────────────────────────────────────────────────
  return (
    <div className="w-full h-full min-h-0 relative overflow-clip" ref={storeRef}>

      {/* ── All the aisles side by side, sliding past as you walk ── */}
      <div className="world-strip-viewport">

        {/* The wall, floor and shelves are moved by placeStore */}
        <div className="world-strip-bg" ref={bgStripRef}>
          <div className="world-strip-bg-inner" style={{ width: `${AISLES.length * 125}vw` }}>
            <ShelfBackground />
          </div>
        </div>
        <div className="room-ceiling">
          <div className="room-ceiling-tiles" ref={ceilingRef} />
        </div>
        <div className="room-floor">
          <div className="room-floor-tiles" ref={floorRef} />
        </div>
        <div className="room-light" />

        <div
          className="world-strip-shelf"
          ref={shelfStripRef}
        >
          {AISLES.map((aisle, i) => (
            // inert keeps off-screen aisles, and the store behind an open product, out of
            // reach of the keyboard and screen readers
            <div key={aisle.id} className={`world-aisle-cell aisle-${aisle.id}`} inert={i !== activeIdx || !isBrowsing}>
              {aisle.id === 'contact' ? (
                <CheckoutContact checkout={aisle.checkout} bag={bag} aisleIndex={i} aisleGap={AISLE_GAP} isHere={i === activeIdx || i === arrivedIdx} />
              ) : (
                <ShelfUnit
                  aisle={aisle}
                  openId={selectedItem?.id}
                  isBrowsing={isBrowsing}
                  onOpen={handleOpen}
                  onRegisterItemRef={registerItemRef}
                />
              )}
              {i === 0 && <StoreEnd isStart />}
              {AISLES[i + 1] ? <AisleEnd before={aisle} after={AISLES[i + 1]} /> : <StoreEnd />}
            </div>
          ))}
        </div>
      </div>

      {/* ── Aisle sign nav — always on top ── */}
      <AisleSignNav
        activeId={activeAisle?.id}
        onSelect={handleAisleChange}
        disabled={!isBrowsing}
        signRef={signRef}
        hint={hint}
        isAway={Boolean(selectedItem) && !isClosing}
      />
      <NextAisleSigns previous={AISLES[activeIdx - 1]} next={AISLES[activeIdx + 1]} onGo={goToNeighbor} disabled={!isBrowsing} />

      {/* ── Dim overlay ── */}
      <div
        ref={dimOverlayRef}
        className="absolute inset-0 store-dimmer cursor-pointer"
        style={{
          opacity: 0,
          zIndex: 50,
          pointerEvents: isBrowsing ? 'none' : 'auto',
        }}
        onClick={isClose ? handleLook : handleClose}
      />

      {/* ── Whatever is open ── */}
      {selectedItem && (
        <div role="dialog" aria-modal="true" aria-label={selectedItem.title}>
          <button
            ref={backButtonRef}
            onClick={putJarBack ? () => putJarBack() : handleClose}
            // Holding Enter to open a product must not go on to press this
            onKeyDown={(e) => e.repeat && e.preventDefault()}
            className="fixed top-5 left-5 z-[100] px-4 py-2 bg-cereal-cream border-2 border-cereal-brown rounded-lg shadow-[3px_3px_0_#2B1B17] hover:shadow-[4px_4px_0_#2B1B17] hover:-translate-y-[2px] transition-all font-bold text-cereal-brown text-sm"
          >
            ← Back to {putJarBack ? 'Rack' : 'Shelf'}
          </button>

          {isRackOpen && <SpiceRackView product={selectedItem} onClose={handleClose} onHold={handleHoldJar} startId={startJarId} onVisit={(id) => visit(findProduct(id))} getShelfPicture={getRackPicture} rackRef={rackRef} />}

          {/* ── Opened product (left) and its info panel (right) ── */}
          {!isRackOpen && (
            <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 60 }}>
              <div className="fixed inset-0 flex items-center justify-center">
                <div ref={focusedItemRef} style={{ willChange: 'transform' }}>
                  <OpenedProduct
                    key={selectedItem.id}
                    product={selectedItem}
                    angle={rotationAngle}
                    isClose={isClose}
                    isClosing={isClosing}
                    lensRef={lensRef}
                    onTurn={handleTurn}
                    onLook={handleLook}
                    onDrop={handleDrop}
                  />
                </div>
              </div>
              <div
                className="fixed flex items-center"
                style={panelLayout.panel}
              >
                <div
                  ref={modalRef}
                  className={`w-full ${isClosing ? '' : 'pointer-events-auto'}`}
                  style={{ willChange: 'transform, opacity' }}
                >
                  <ItemModal product={selectedItem} onClose={handleClose} onVisitJar={(id) => visit(findJar(id))} smallHeight={panelLayout.height} />
                </div>
              </div>
              {selectedItem.modelPath && !isClosing && (
                <div
                  className="fixed -translate-x-1/2 flex flex-col items-center gap-1.5 text-cereal-cream"
                  style={isClose ? { left: '50%', bottom: 12 } : panelLayout.turnButton}
                >
                  <div className="opened-buttons">
                    <button type="button" onClick={handleTurn} className="opened-button">↻ Turn it around</button>
                    <button type="button" onClick={handleLook} className="opened-button">{isClose ? '− Step back' : '+ Look closer'}</button>
                  </div>
                  {!isClose && <span className="turn-caption text-xs font-semibold px-2 py-0.5 rounded bg-cereal-brown/80">or drag to turn</span>}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="toss-layer" ref={tossLayerRef} aria-hidden="true" />
      <Cart ref={cartRef} bag={bag} isFirst={!activeIdx} isHere={isBrowsing && activeAisle.id !== 'contact'} onCheckout={() => handleAisleChange(AISLES.at(-1).id, AISLES.length - 1)} />
    </div>
  );
}
