import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { playSound } from '../utils/playSound';

const PLACES = 4;
const IN_BAG = 3; // how many stick out of it
const DRAG_PX = 6; // less is a click
const NEXT_IN_LINE = -240; // where the next groceries wait, left of the belt

const middle = (el) => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, width, height };
};

/**
 * The belt, the scanner at its end, and the paper bag. The visitor drags groceries over the
 * scanner (or clicks them), and then they go in the bag.
 *
 * @param items what is left to scan or bag: `{ id, title, src, fit }`
 * @param bagged what is in the bag already
 * @param scale how much the checkout is scaled on the page
 */
export default function ScanBelt({ items, bagged, scale, onScan, onBag }) {
  const [isBeeping, setIsBeeping] = useState(0);
  const beltRef = useRef(null);
  const scannerRef = useRef(null);
  const bagRef = useRef(null);
  const rubberRef = useRef(null);
  const placesRef = useRef(new Map());
  const shown = items.slice(0, PLACES);
  const line = shown.map(({ id }) => id).join();

  // When one leaves, the others ride up
  useLayoutEffect(() => {
    const before = placesRef.current;
    const places = new Map([...beltRef.current.children].map((el) => [el.dataset.id, el.offsetLeft - beltRef.current.offsetWidth]));
    placesRef.current = places;
    if (!before.size || prefersReducedMotion()) return;
    let moved = 0;
    [...beltRef.current.children].forEach((el) => {
      const { id } = el.dataset;
      const from = (before.get(id) ?? NEXT_IN_LINE - beltRef.current.offsetWidth) - places.get(id);
      if (!from) return;
      moved = Math.min(moved, from);
      gsap.fromTo(el.firstChild, { x: from }, { x: 0, duration: 0.5, ease: 'power2.inOut', overwrite: true });
    });
    if (moved) gsap.fromTo(rubberRef.current, { backgroundPosition: `0px 0px, ${moved}px 0px` }, { backgroundPosition: '0px 0px, 0px 0px', duration: 0.5, ease: 'power2.inOut', overwrite: true });
  }, [line]);

  useEffect(() => {
    if (!isBeeping) return undefined;
    const timer = setTimeout(() => setIsBeeping(0), 260);
    return () => clearTimeout(timer);
  }, [isBeeping]);

  const scan = (id) => {
    playSound('scan');
    setIsBeeping((count) => count + 1);
    onScan(id);
  };

  const putInBag = (el, id) => {
    const finish = () => {
      const button = el.parentElement;
      if (button === document.activeElement) (button.previousElementSibling ?? button.nextElementSibling)?.focus({ preventScroll: true });
      playSound('caught');
      onBag(id);
      if (!prefersReducedMotion()) gsap.fromTo(bagRef.current, { scaleY: 0.88, scaleX: 1.06 }, { scaleY: 1, scaleX: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)', overwrite: true });
    };
    if (prefersReducedMotion()) {
      finish();
      return;
    }
    const [from, to] = [middle(el), middle(bagRef.current)];
    const [dx, dy] = [(to.x - from.x) / scale, (to.y - to.height * 0.55 - from.y) / scale];
    gsap.timeline({ onComplete: finish })
      .to(el, { x: `+=${dx}`, rotation: 190, scale: 0.8, duration: 0.6, ease: 'none', overwrite: true }, 0)
      .to(el, { y: '-=70', duration: 0.2, ease: 'power1.out' }, 0)
      .to(el, { y: `+=${dy + 70}`, duration: 0.4, ease: 'power2.in' }, 0.2);
  };

  return (
    <>
      <div className="belt">
        <div className="belt-items" ref={beltRef}>
          {shown.map((item) => (
            <BeltItem key={item.id} item={item} scale={scale} scannerRef={scannerRef} onScan={scan} onDone={putInBag} />
          ))}
        </div>
        <div className="belt-rubber" ref={rubberRef} aria-hidden="true" />
      </div>
      <div className={`scanner${isBeeping ? ' scanner-on' : ''}`} ref={scannerRef} aria-hidden="true">
        <div className="scanner-head"><span>{items.length ? 'Scan here' : 'All done'}</span><i /></div>
        <div className="scanner-plate" />
      </div>
      <div className="paper-bag" ref={bagRef} aria-hidden="true">
        {bagged.slice(-IN_BAG).map(({ id, src, fit }, i) => (
          <img key={id} src={src} alt="" width={fit.width} height={fit.height} draggable={false} style={{ '--at': i, '--size': fit.scale * 0.8 }} />
        ))}
        <div className="paper-bag-front">Ethan&apos;s<br />Grocery</div>
      </div>
    </>
  );
}

function BeltItem({ item: { id, title, src, fit }, scale, scannerRef, onScan, onDone }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const isScanned = useRef(false);
  const wasDragged = useRef(false);
  const isBusy = useRef(false); // on its way to the bag

  useLayoutEffect(() => {
    const el = ref.current;
    return () => gsap.killTweensOf(el);
  }, []);

  const scan = () => {
    isScanned.current = true;
    onScan(id);
  };

  const bag = () => {
    isBusy.current = true;
    onDone(ref.current, id);
  };

  const start = (e) => {
    if (e.button || isBusy.current) return;
    wasDragged.current = false;
    gsap.killTweensOf(ref.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, atX: Number(gsap.getProperty(ref.current, 'x')), atY: Number(gsap.getProperty(ref.current, 'y')), lastX: e.clientX };
  };

  const move = (e) => {
    const from = drag.current;
    if (!from) return;
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
    if (!wasDragged.current && Math.hypot(dx, dy) < DRAG_PX) return;
    if (!wasDragged.current) playSound('pickUp');
    wasDragged.current = true;
    const tilt = Math.max(-16, Math.min(16, (e.clientX - from.lastX) * 1.2));
    from.lastX = e.clientX;
    gsap.set(ref.current, { x: from.atX + dx / scale, y: Math.min(24, from.atY + dy / scale) }); // not through the counter
    if (!prefersReducedMotion()) gsap.to(ref.current, { rotation: tilt, duration: 0.2, overwrite: 'auto' });
    if (isScanned.current) return;
    const [here, scanner] = [middle(ref.current), middle(scannerRef.current)];
    const isOver = Math.abs(here.x - scanner.x) < scanner.width * 0.55 && Math.abs(here.y - scanner.y) < scanner.height;
    if (isOver) scan();
  };

  const end = () => {
    if (!drag.current) return;
    drag.current = null;
    if (!wasDragged.current) return;
    if (isScanned.current) bag();
    else gsap.to(ref.current, { x: 0, y: 0, rotation: 0, duration: 0.45, ease: 'back.out(1.6)', overwrite: true });
  };

  // A click or Enter does all of it
  const click = () => {
    if (wasDragged.current || isBusy.current) {
      wasDragged.current = false;
      return;
    }
    isBusy.current = true;
    if (prefersReducedMotion()) {
      scan();
      bag();
      return;
    }
    const dx = (middle(scannerRef.current).x - middle(ref.current).x) / scale;
    gsap.timeline()
      .to(ref.current, { x: `+=${dx}`, duration: 0.45, ease: 'power2.inOut', overwrite: true }, 0)
      .to(ref.current, { y: -26, duration: 0.25, ease: 'power2.out' }, 0)
      .call(scan, null, 0.38)
      .call(bag, null, 0.6);
  };

  return (
    <button
      type="button"
      className="belt-item"
      data-id={id}
      style={{ width: fit.slot }}
      aria-label={`Scan ${title}`}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={click}
    >
      <span className="belt-thing" ref={ref}>
        <img src={src} alt="" width={fit.width} height={fit.height} draggable={false} style={{ transform: `translate(-50%, ${fit.drop}px) scale(${fit.scale})` }} />
      </span>
    </button>
  );
}
