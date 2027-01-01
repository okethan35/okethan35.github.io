import { useEffect, useEffectEvent, useRef } from 'react';

const DRAG_PX = 7; // less is a click
const SCREEN_EDGE_PX = 24; // swipes from here belong to the browser (back and forward)
const SPEED_MS = 80; // how much of the end of a push counts as its speed
const WHEEL_REST_MS = 140;
const WHEEL_FAR_PX = 260; // enough for the next aisle, and the rest of the swipe is ignored
const NOT_HERE = '.nav-wrap, .next-aisle, .receipt, [role=dialog]';

/**
 * Lets the visitor push the store sideways: with a finger, the mouse or a trackpad.
 *
 * @param {{ onGrab: () => boolean, onPush: (px: number) => void, onLetGo: (pxPerSecond: number) => void }} handlers
 *   `onGrab` can refuse. `onPush` gets the distance since the grab.
 */
export function usePushing(ref, { onGrab, onPush, onLetGo }) {
  const grab = useEffectEvent(onGrab);
  const push = useEffectEvent(onPush);
  const letGo = useEffectEvent(onLetGo);
  const dragRef = useRef(null);

  useEffect(() => {
    const el = ref.current;
    let wasDragged = false;

    const start = (x, y, time) => { dragRef.current = { x, y, isPushing: false, trail: [{ x, time }] }; };
    /** Returns whether this move is ours. */
    const move = (x, y, time) => {
      const drag = dragRef.current;
      if (!drag) return false;
      const [dx, dy] = [x - drag.x, y - drag.y];
      if (!drag.isPushing) {
        if (Math.hypot(dx, dy) < DRAG_PX) return false;
        if (Math.abs(dx) < 1.2 * Math.abs(dy) || !grab()) {
          dragRef.current = null;
          return false;
        }
        Object.assign(drag, { isPushing: true, x }); // starts from here, without a jump
        wasDragged = true;
      }
      drag.trail.push({ x, time });
      push(x - drag.x);
      return true;
    };
    const end = (time) => {
      const drag = dragRef.current;
      dragRef.current = null;
      if (!drag?.isPushing) return;
      const last = drag.trail.at(-1);
      // A slow device reports few points, so this goes back to the last one before the window
      const first = drag.trail.findLast((point) => time - point.time >= SPEED_MS) ?? drag.trail[0];
      const isResting = time - last.time >= SPEED_MS;
      letGo(isResting ? 0 : (1000 * (last.x - first.x)) / Math.max(16, Math.min(SPEED_MS, time - first.time)));
    };

    const onPointerDown = (e) => {
      wasDragged = false;
      if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest(NOT_HERE)) start(e.clientX, e.clientY, e.timeStamp);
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
      else if (!isFromEdge && !e.target.closest(NOT_HERE)) start(x, y, e.timeStamp);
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

    // A trackpad never says that it is done, and goes on by itself for a while
    let wheel = null;
    const stopWheel = () => {
      if (!wheel.isDone) letGo(0);
      wheel = null;
    };
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey || e.target.closest('[role=dialog]')) return;
      e.preventDefault();
      if (!wheel) {
        if (dragRef.current || !grab()) return;
        wheel = { x: 0, isDone: false };
      }
      clearTimeout(wheel.timer);
      wheel.timer = setTimeout(stopWheel, WHEEL_REST_MS);
      if (wheel.isDone) return;
      wheel.x -= e.deltaX;
      push(wheel.x);
      if (Math.abs(wheel.x) < WHEEL_FAR_PX) return;
      wheel.isDone = true;
      letGo(Math.sign(wheel.x) * 2000);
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
      listeners.forEach(([target, name, handler, options]) => target.removeEventListener(name, handler, options));
    };
  }, [ref]);
}
