import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { playSound } from './playSound';
import { useEscape } from './useEscape';

/**
 * Which jar is out of the rack and how it is turned, for the 3D rack and the flat one.
 * With a `startId`, that jar comes out by itself.
 * Arrow keys go to the next jar. Escape puts the jar back, then closes the rack.
 */
export function usePickedSpice(spices, { isEnabled = true, startId, onClose, onPutBack, onHold }) {
  const [spice, setSpice] = useState(null);
  const [angle, setAngle] = useState(0); // 0 is the front, 180 the back
  const lastRef = useRef(null);

  const pick = (next) => {
    if (!isEnabled) return;
    playSound('jar');
    setAngle(0);
    setSpice(next);
  };
  const step = (by) => pick(spices[(spices.indexOf(spice) + by + spices.length) % spices.length]);
  const turn = () => {
    playSound('turn');
    setAngle((at) => (Math.round(at / 180) + 1) * 180);
  };
  const putBack = ({ isQuiet } = {}) => {
    if (!spice) return;
    if (!isQuiet) playSound('putBack');
    setSpice(null);
  };

  const isStartedRef = useRef(false);
  const start = useEffectEvent(() => {
    const first = spices.find(({ id }) => id === startId);
    if (first && !isStartedRef.current) pick(first);
    isStartedRef.current = true;
  });
  useEffect(() => { if (isEnabled) start(); }, [isEnabled]);

  // Keyboard focus goes back to the jar that was out, once its button can take it
  const handlePutBack = useEffectEvent((last) => onPutBack?.(last));
  useEffect(() => {
    if (!spice && lastRef.current) handlePutBack(lastRef.current);
    lastRef.current = spice;
  }, [spice]);

  // The store's back button puts the jar back first, so it needs to know how
  const handleHold = useEffectEvent((isHolding) => onHold(isHolding ? putBack : null));
  useEffect(() => {
    handleHold(Boolean(spice));
  }, [spice]);
  useEffect(() => () => handleHold(false), []);

  const onArrow = useEffectEvent((by) => spice && step(by));
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') onArrow(1);
      if (e.key === 'ArrowLeft') onArrow(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  useEscape(() => (spice ? putBack() : onClose()));

  return { spice, angle, setAngle, pick, step, turn, putBack };
}
