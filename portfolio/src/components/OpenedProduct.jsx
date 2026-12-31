import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import LoadBoundary from './LoadBoundary';
import ShelfStill from './ShelfStill';
import FocusedProductSprite from './3D/FocusedProductSprite';
import { getLanding, getShelfFrame } from '../data/shelfFrames';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { canUseLive3D, forgetModel, loadFocusedProduct } from '../utils/live3D';

const FocusedProduct3D = lazy(loadFocusedProduct);

const ZOOM_MS = 900;            // the still covers the whole zoom; swapping sooner flickers
const PATIENCE_MS = 1600;       // after this, turn the stills instead of waiting for 3D
const CLICK_SLOP_PX = 6;        // less movement than this is a click, not a drag
const DEGREES_PER_PX = 0.5;
const STILL_DRAG_PX = 40;       // drag distance that flips a product shown as stills

/**
 * The product being examined. A still image covers the zoom, then the live model takes
 * over and can be turned. Without live 3D, the front and back stills do the whole job.
 *
 * It leaves and lands wearing its shelf picture, shadow included, and changes on the way.
 * On the shelf, a change of even a pixel or a shadow shows. In motion it doesn't.
 *
 * `angle` is the turn in degrees from the front. A click asks for the next side
 * (onTurn); a drag leaves the product where it was dropped (onDrop).
 */
export default function OpenedProduct({ product, angle, immediate, isClosing, onTurn, onDrop }) {
  const [is3DAvailable, setIs3DAvailable] = useState(() => Boolean(product.modelPath) && canUseLive3D());
  const [isZoomDone, setIsZoomDone] = useState(false);
  const [isModelReady, setIsModelReady] = useState(false);
  const [isWaitOver, setIsWaitOver] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const turnRef = useRef(null);
  const dragRef = useRef(null);
  const shelfLookRef = useRef(null);
  const productRef = useRef(null);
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

  // Closing ends any drag, and turns the product to its front from wherever it is.
  useEffect(() => {
    if (!isClosing) return;
    dragRef.current = null;
    turnRef.current?.face(angle);
  }, [isClosing, angle]);

  if (!product.modelPath) return <PlainCard product={product} />;

  // A turn requested during the zoom waits, so it plays on the live model where it can
  // be seen. If the model is slow or missing, the stills turn instead.
  const stillsTurn = !is3DAvailable || isWaitOver;
  const modelAngle = isLive || stillsTurn ? angle : 0;

  const handlePointerDown = (e) => {
    if (e.button !== 0 || isClosing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, from: turnRef.current?.get() ?? angle, moved: false };
  };
  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > CLICK_SLOP_PX) drag.moved = true;
    if (drag.moved && isLive) turnRef.current?.set(drag.from + dx * DEGREES_PER_PX);
  };
  const handlePointerUp = (e) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (!drag.moved) onTurn();
    else if (isLive) onDrop(turnRef.current?.get() ?? angle);
    else if (Math.abs(e.clientX - drag.x) > STILL_DRAG_PX) onTurn();
  };
  const handlePointerCancel = () => {
    if (dragRef.current?.moved && isLive) onDrop(turnRef.current?.get() ?? angle);
    dragRef.current = null;
  };

  return (
    <div className="relative" style={{ width: '800px', height: '1000px' }}>
      <div ref={productRef} className="absolute inset-0" style={{ opacity: 0 }}>
      {is3DAvailable && (
        <div className="absolute inset-0" style={{ opacity: isLive ? 1 : 0 }}>
          <LoadBoundary onError={handleLoadError}>
            <Suspense fallback={null}>
              <FocusedProduct3D
                product={product}
                rotationAngle={modelAngle}
                immediate={immediate || !isLive}
                turnRef={turnRef}
                onReady={handleReady}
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
        className={`absolute cursor-grab active:cursor-grabbing ${isClosing ? '' : 'pointer-events-auto'}`}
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
