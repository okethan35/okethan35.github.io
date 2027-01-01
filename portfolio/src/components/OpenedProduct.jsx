import { lazy, Suspense, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { gsap } from 'gsap';
import LoadBoundary from './LoadBoundary';
import ShelfStill from './ShelfStill';
import FocusedProductSprite from './3D/FocusedProductSprite';
import { getLanding, getShelfFrame } from '../data/shelfFrames';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { playSound } from '../utils/playSound';
import { canUseLive3D, forgetModel, loadFocusedProduct } from '../utils/live3D';

const FocusedProduct3D = lazy(loadFocusedProduct);

const ZOOM_MS = 900;            // the still covers the whole zoom; swapping sooner flickers
const PATIENCE_MS = 1600;       // after this, turn the stills instead of waiting for 3D
const CLICK_SLOP_PX = 6;        // less movement than this is a click, not a drag
const DEGREES_PER_PX = 0.5;
const PITCH_PER_PX = 0.2;
const FLICK_MS = 80;            // the speed of a flick is measured over its last moments
const LOUD_FLICK = 500;         // degrees a second that make a sound
const ZOOMED_HEIGHT = 900;      // of the 1000px canvas, once the camera is zoomed in
const STILL_DRAG_PX = 40;       // drag distance that flips a product shown as stills

/**
 * The product being examined. A still image covers the zoom, then the live model takes
 * over and can be turned. Without live 3D, the front and back stills do the whole job.
 *
 * It leaves and lands wearing its shelf picture, shadow included, and changes on the way.
 * On the shelf, a change of even a pixel or a shadow shows. In motion it doesn't.
 *
 * `angle` is the turn in degrees from the front. A click asks for the next side
 * (onTurn), or on the back, for a closer look (onLook). A drag moves the product directly, and it keeps the speed it is let go at;
 * onDrop gets the angle where it will stop.
 */
export default function OpenedProduct({ product, angle, isClose, isClosing, lensRef, onTurn, onLook, onDrop }) {
  const [is3DAvailable, setIs3DAvailable] = useState(() => Boolean(product.modelPath) && canUseLive3D());
  const [isZoomDone, setIsZoomDone] = useState(false);
  const [isModelReady, setIsModelReady] = useState(false);
  const [isWaitOver, setIsWaitOver] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const turnRef = useRef(null);
  const dragRef = useRef(null);
  const shelfLookRef = useRef(null);
  const productRef = useRef(null);
  const shadowRef = useRef(null);
  const liveRef = useRef(null);
  const zoomRef = useRef(1);
  const [isPictureReady, setIsPictureReady] = useState(false);

  useEffect(() => {
    const zoom = setTimeout(() => setIsZoomDone(true), ZOOM_MS);
    const patience = setTimeout(() => setIsWaitOver(true), PATIENCE_MS);
    return () => {
      clearTimeout(zoom);
      clearTimeout(patience);
    };
  }, []);

  // Swap once the zoom has landed and the model has drawn a frame.
  useEffect(() => {
    if (!is3DAvailable || !isZoomDone || !isModelReady || isClosing) return undefined;
    const frame = requestAnimationFrame(() => setIsLive(true));
    return () => cancelAnimationFrame(frame);
  }, [is3DAvailable, isZoomDone, isModelReady, isClosing]);

  // Leaving the shelf: the product shows up behind its shelf picture, which then fades.
  const canChange = isPictureReady || isLive;
  useEffect(() => {
    if (!canChange || isClosing || !productRef.current) return;
    const pace = prefersReducedMotion() ? 0 : 1;
    gsap.to(productRef.current, { opacity: 1, duration: 0.1 * pace });
    gsap.to(shelfLookRef.current, { opacity: 0, duration: 0.2 * pace, delay: 0.1 * pace });
  }, [canChange, isClosing]);

  // Landing: the other way round, after the turn to the front and before it touches down.
  useEffect(() => {
    if (!isClosing || !productRef.current || prefersReducedMotion()) return;
    gsap.to(shelfLookRef.current, { opacity: 1, duration: 0.2, delay: 0.5, ease: 'none', overwrite: true });
    gsap.to(productRef.current, { opacity: 0, duration: 0.07, delay: 0.7, ease: 'none', overwrite: true });
  }, [isClosing]);

  const handlePictureReady = useCallback(() => setIsPictureReady(true), []);
  const handleReady = useCallback(() => setIsModelReady(true), []);
  const showStills = useCallback(() => {
    setIs3DAvailable(false);
    setIsLive(false);
  }, []);
  const handleLoadError = useCallback(() => {
    forgetModel(product.modelPath);
    showStills();
  }, [product.modelPath, showStills]);

  // The product fills a quarter of its canvas. For a close look the camera zooms in and the
  // canvas shrinks to match, so the same number of pixels go into the print.
  const applyZoom = useCallback(() => {
    if (!liveRef.current || !turnRef.current) return;
    liveRef.current.style.transform = `scale(${1 / zoomRef.current})`;
    turnRef.current.zoom(zoomRef.current);
  }, []);
  useImperativeHandle(lensRef, () => (share) => {
    zoomRef.current = 1 + share * (ZOOMED_HEIGHT / getShelfFrame(product).openedSize.height - 1);
    applyZoom();
  }, [applyZoom, product]);
  useEffect(() => { if (isLive) applyZoom(); }, [isLive, applyZoom]);

  // Closing ends any drag, and turns the product to its front from wherever it is.
  useEffect(() => {
    if (!isClosing) return;
    dragRef.current = null;
    turnRef.current?.goHome();
  }, [isClosing, angle]);

  // It tilts toward the mouse, wherever that is in the window.
  useEffect(() => {
    if (!isLive || isClosing) return undefined;
    const onMouse = (e) => {
      if (e.pointerType !== 'mouse' || dragRef.current) return;
      const box = productRef.current.getBoundingClientRect();
      const reach = window.innerWidth * 0.4;
      turnRef.current?.lookAt(
        (e.clientX - (box.left + box.width / 2)) / reach,
        (e.clientY - (box.top + box.height / 2)) / reach,
      );
    };
    window.addEventListener('pointermove', onMouse);
    return () => window.removeEventListener('pointermove', onMouse);
  }, [isLive, isClosing]);

  // The shadow under it is as wide as the side it shows, and shrinks a little as it lifts.
  const handleMove = useCallback((yaw, lift) => {
    const turn = (yaw * Math.PI) / 180;
    const width = Math.abs(Math.cos(turn)) + 0.32 * Math.abs(Math.sin(turn));
    if (shadowRef.current) shadowRef.current.style.transform = `translateX(-50%) scaleX(${width * (1 - 3 * lift)})`;
  }, []);

  if (!product.modelPath) return <PlainCard product={product} />;

  // A turn requested during the zoom waits, so it plays on the live model where it can
  // be seen. If the model is slow or missing, the stills turn instead.
  const { openedSize } = getShelfFrame(product);
  const isBack = Math.abs(Math.round(angle / 180)) % 2 === 1;
  const stillsTurn = !is3DAvailable || isWaitOver;
  const modelAngle = isLive || stillsTurn ? angle : 0;

  const handlePointerDown = (e) => {
    if (e.button !== 0 || isClosing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, from: null, moved: false, trail: [{ time: e.timeStamp, x: e.clientX }] };
  };
  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    drag.trail.push({ time: e.timeStamp, x: e.clientX });
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= CLICK_SLOP_PX) return;
      drag.moved = true;
      if (isLive) drag.from = turnRef.current?.grab(); // catches it mid-spin
    }
    if (drag.from) {
      turnRef.current?.hold(
        drag.from.yaw + (e.clientX - drag.x) * DEGREES_PER_PX,
        drag.from.pitch + (e.clientY - drag.y) * PITCH_PER_PX,
      );
    }
  };
  const letGo = (drag, time) => {
    // From the last known point before those moments: a slow computer reports only a few
    const from = drag.trail.findLast((point) => time - point.time >= FLICK_MS) ?? drag.trail[0];
    const seconds = Math.max(time - from.time, 1) / 1000;
    const speed = ((drag.trail.at(-1).x - from.x) / seconds) * DEGREES_PER_PX;
    if (Math.abs(speed) > LOUD_FLICK) playSound('turn');
    onDrop(turnRef.current?.release(speed) ?? angle);
  };
  const handlePointerUp = (e) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (!drag.moved) (isClose || isBack ? onLook : onTurn)();
    else if (drag.from) letGo(drag, e.timeStamp);
    else if (Math.abs(e.clientX - drag.x) > STILL_DRAG_PX) onTurn();
  };
  const handlePointerCancel = (e) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.from) letGo(drag, e.timeStamp);
  };

  return (
    <div className="relative" style={{ width: '800px', height: '1000px' }}>
      <div ref={productRef} className="absolute inset-0" style={{ opacity: 0 }}>
      {is3DAvailable && (
        <div className="opened-shadow" style={{ top: `calc(50% + ${openedSize.height / 2}px)`, width: openedSize.width * 1.1, opacity: isLive && !isClosing ? 1 : 0 }}>
          <div ref={shadowRef} />
        </div>
      )}
      {is3DAvailable && (
        <div ref={liveRef} className="absolute inset-0" style={{ opacity: isLive ? 1 : 0 }}>
          <LoadBoundary onError={handleLoadError}>
            <Suspense fallback={null}>
              <FocusedProduct3D
                product={product}
                rotationAngle={modelAngle}
                isLive={isLive}
                isClose={isClose}
                turnRef={turnRef}
                onReady={handleReady}
                onMove={handleMove}
                onContextLost={showStills}
              />
            </Suspense>
          </LoadBoundary>
        </div>
      )}
      <div className="absolute inset-0" style={{ opacity: isLive ? 0 : 1 }}>
        <FocusedProductSprite product={product} rotationAngle={stillsTurn ? angle : 0} onReady={handlePictureReady} />
      </div>
      </div>
      <div ref={shelfLookRef} className="absolute inset-0 pointer-events-none">
        <ShelfLook product={product} />
      </div>
      {/* The canvas is mostly empty, so only the area around the product takes the
          pointer. Clicks outside it reach the dimmed store and close the product. */}
      <div
        data-product-handle
        className={`absolute active:cursor-grabbing ${isClose ? 'cursor-zoom-out' : isBack ? 'cursor-zoom-in' : 'cursor-grab'} ${isClosing ? '' : 'pointer-events-auto'}`}
        style={{ inset: '290px 240px', touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      />
    </div>
  );
}

/** The shelf picture, sized and placed to match the opened product. */
function ShelfLook({ product }) {
  const { width, height } = getShelfFrame(product);
  const { scaleX, scaleY, offsetY } = getLanding(product);
  return (
    <div
      className="absolute left-1/2 top-1/2"
      style={{
        width,
        height,
        transform: `translate(-50%, calc(-50% - ${offsetY / scaleY}px)) scale(${1 / scaleX}, ${1 / scaleY})`,
      }}
    >
      <ShelfStill product={product} />
    </div>
  );
}

function PlainCard({ product }) {
  return (
    <div
      className="rounded-lg border-4 border-cereal-brown shadow-[8px_8px_0_rgba(43,27,23,0.3)] flex items-center justify-center p-3 text-center"
      style={{ width: '112px', height: '144px', backgroundColor: product.color }}
    >
      <span className="text-xs font-bold text-cereal-cream leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
        {product.title}
      </span>
    </div>
  );
}
