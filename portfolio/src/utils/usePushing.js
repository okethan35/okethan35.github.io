import { useEffect, useEffectEvent, useRef } from 'react';

const DRAG_PX = 7; // less is a click
const SCREEN_EDGE_PX = 24; // swipes from here belong to the browser (back and forward)
const SPEED_MS = 80; // how much of the end of a push counts as its speed
const WHEEL_START_PX = 8;
const WHEEL_MEANT_PX = 30; // less rolls back
const WHEEL_FAR_PX = 120; // enough for the next aisle, without waiting for the end
const WHEEL_REST_MS = 120;
const WHEEL_DEAF_MS = 450;
const WHEEL_UNIT_PX = [1, 16, 400]; // pixels, lines or pages
const QUICK = 2000; // px/s
const NOT_HERE = '.nav-wrap, .next-aisle, .receipt, .belt-item, [role=dialog]';

/**
 * Lets the visitor push the store sideways: with a finger, the mouse or a trackpad. A
 * product (`[data-toss]`) comes off the shelf instead, with the mouse in any direction and
 * with a finger up or down.
 *
 * `onGrab` hears whether it is the 'store' or the 'cart' that is pushed. It and `onLift`
 * can refuse. `onPush` gets the distance since the grab, and
 * `onLetGo` and `onToss` speeds in px/s.
 */
export function usePushing(ref, { onGrab, onPush, onLetGo, onLift, onCarry, onToss }) {
  const grab = useEffectEvent(onGrab);
  const push = useEffectEvent(onPush);
  const letGo = useEffectEvent(onLetGo);
  const lift = useEffectEvent(onLift);
  const carry = useEffectEvent(onCarry);
  const toss = useEffectEvent(onToss);
  const dragRef = useRef(null);

  useEffect(() => {
    const el = ref.current;
    let wasDragged = false;

    // Once a frame is enough: a mouse reports up to a thousand moves a second
    let frame = 0;
    let waiting = null;
    const flush = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (waiting !== null) push(waiting);
      waiting = null;
    };
    const pushSoon = (px) => {
      waiting = px;
      frame ||= requestAnimationFrame(flush);
    };

    const start = (x, y, time, target) => { dragRef.current = { x, y, product: target.closest('[data-toss]'), by: target.closest('.cart-body') ? 'cart' : 'store', isPushing: false, isCarrying: false, trail: [{ x, y, time }] }; };
    /** Returns whether this move is ours. */
    const move = (x, y, time) => {
      const drag = dragRef.current;
      if (!drag) return false;
      const [dx, dy] = [x - drag.x, y - drag.y];
      if (!drag.isPushing && !drag.isCarrying) {
        if (Math.hypot(dx, dy) < DRAG_PX) return false;
        const isSideways = Math.abs(dx) > Math.abs(dy);
        drag.isCarrying = Boolean(drag.product) && !(drag.isTouch && isSideways) && lift(drag.product, drag.x, drag.y);
        if (drag.isCarrying) wasDragged = true;
        else if (Math.abs(dx) < 1.2 * Math.abs(dy) || !grab(drag.by)) {
          dragRef.current = null;
          return false;
        }
        else Object.assign(drag, { isPushing: true, x }); // starts from here, without a jump
        wasDragged = true;
      }
      drag.trail.push({ x, y, time });
      if (drag.isCarrying) carry(x, y);
      else pushSoon(x - drag.x);
      return true;
    };
    const end = (time) => {
      const drag = dragRef.current;
      dragRef.current = null;
      if (!drag?.isPushing && !drag?.isCarrying) return;
      const last = drag.trail.at(-1);
      // A slow device reports few points, so this goes back to the last one before the window
      const first = drag.trail.findLast((point) => time - point.time >= SPEED_MS) ?? drag.trail[0];
      const isResting = time - last.time >= SPEED_MS;
      const [vx, vy] = ['x', 'y'].map((axis) => (isResting ? 0 : (1000 * (last[axis] - first[axis])) / Math.max(16, Math.min(SPEED_MS, time - first.time))));
      if (drag.isCarrying) toss(vx, vy);
      else {
        flush();
        letGo(vx);
      }
    };

    const onPointerDown = (e) => {
      wasDragged = false;
      if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest(NOT_HERE)) start(e.clientX, e.clientY, e.timeStamp, e.target);
    };
    const onPointerMove = (e) => {
      if (e.pointerType !== 'mouse' || !dragRef.current) return;
      if (!e.buttons) end(e.timeStamp); // let go outside the window
      else move(e.clientX, e.clientY, e.timeStamp);
    };
    const onPointerUp = (e) => e.pointerType === 'mouse' && end(e.timeStamp);

    const onTouchStart = (e) => {
      const { clientX: x, clientY: y } = e.touches[0];
      const isFromEdge = x < SCREEN_EDGE_PX || x > window.innerWidth - SCREEN_EDGE_PX;
      if (e.touches.length > 1) end(e.timeStamp);
      else if (!isFromEdge && !e.target.closest(NOT_HERE)) {
        start(x, y, e.timeStamp, e.target);
        dragRef.current.isTouch = true;
      }
    };
    // Sideways moves are ours. If the browser takes a quick flick for a scroll, it ignores
    // the next tap for about a second. React can't cancel touchmove, so this listens itself.
    const onTouchMove = (e) => {
      const { clientX, clientY } = e.touches[0];
      const drag = dragRef.current;
      const isSideways = drag && Math.abs(clientX - drag.x) > Math.abs(clientY - drag.y);
      if ((move(clientX, clientY, e.timeStamp) || isSideways) && e.cancelable) e.preventDefault();
    };
    const onTouchEnd = (e) => end(e.timeStamp);

    // Two fingers on a trackpad, or a mouse wheel: one aisle each time, sideways or down.
    // A trackpad never says that the fingers left, and goes on by itself for a second, so
    // what comes after the walk began only counts if it turns around or speeds up again.
    let wheel = null;
    const stopWheel = () => {
      if (wheel.isPushing && !wheel.isDone) goOn();
      wheel = null;
    };
    const goOn = () => {
      wheel.isDone = true;
      wheel.doneAt = performance.now();
      flush();
      letGo(Math.abs(wheel.x) > WHEEL_MEANT_PX ? Math.sign(wheel.x) * QUICK : 0);
    };
    const onWheel = (e) => {
      if (e.ctrlKey || e.target.closest('.receipt, [role=dialog]')) return;
      e.preventDefault();
      const delta = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (WHEEL_UNIT_PX[e.deltaMode] ?? 1);
      if (!delta || dragRef.current) return;
      const timer = wheel?.timer;
      if (wheel?.isDone && performance.now() - wheel.doneAt > WHEEL_DEAF_MS) {
        const isNew = Math.abs(delta) > 2 * wheel.slowest + 6 || (Math.sign(delta) === Math.sign(wheel.x) && Math.abs(delta) > 4);
        if (isNew) wheel = null;
        else wheel.slowest = Math.min(wheel.slowest, Math.abs(delta));
      }
      wheel ??= { x: 0, slowest: Infinity, isPushing: false, isDone: false };
      clearTimeout(timer);
      wheel.timer = setTimeout(stopWheel, WHEEL_REST_MS);
      if (wheel.isDone) return;
      wheel.x -= delta;
      if (!wheel.isPushing) {
        if (Math.abs(wheel.x) < WHEEL_START_PX || !grab('store')) return;
        wheel.isPushing = true;
      }
      pushSoon(wheel.x);
      if (Math.abs(wheel.x) > WHEEL_FAR_PX) goOn();
    };

    // The end of a push is no click on whatever is under it
    const onClick = (e) => {
      if (!wasDragged) return;
      wasDragged = false;
      e.preventDefault();
      e.stopPropagation();
    };

    // The browser would drag a picture or a link away instead
    const onDragStart = (e) => !e.target.closest(NOT_HERE) && e.preventDefault();

    const listeners = [
      [el, 'dragstart', onDragStart],
      [el, 'pointerdown', onPointerDown], [window, 'pointermove', onPointerMove], [window, 'pointerup', onPointerUp],
      [el, 'touchstart', onTouchStart, { passive: true }], [el, 'touchmove', onTouchMove, { passive: false }],
      [el, 'touchend', onTouchEnd], [el, 'touchcancel', onTouchEnd],
      [el, 'wheel', onWheel, { passive: false }], [el, 'click', onClick, { capture: true }],
    ];
    listeners.forEach(([target, name, handler, options]) => target.addEventListener(name, handler, options));
    return () => {
      clearTimeout(wheel?.timer);
      cancelAnimationFrame(frame);
      listeners.forEach(([target, name, handler, options]) => target.removeEventListener(name, handler, options));
    };
  }, [ref]);
}
