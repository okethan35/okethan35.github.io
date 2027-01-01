import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import SpicePanel from './SpicePanel';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { getPanelLayout } from '../utils/openedLayout';
import { getWindowShape } from '../utils/windowShape';

/** Everything beside a jar that is out of the rack: its details, and the buttons under it. */
export default function PickedSpice({ spice, onTurn, onStep, onPutBack, onVisit }) {
  const [layout, setLayout] = useState(getPanelLayout);
  const panelRef = useRef(null);

  useEffect(() => {
    const onResize = () => setLayout(getPanelLayout());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useLayoutEffect(() => {
    const offset = getWindowShape() === 'phone' ? { y: 80 } : { x: 100 };
    const tween = prefersReducedMotion() ? null : gsap.from(panelRef.current, { ...offset, opacity: 0, duration: 0.45, delay: 0.15, ease: 'power2.out' });
    return () => tween?.revert();
  }, []);

  return (
    <>
      <div className="fixed z-[70] flex items-center pointer-events-none" style={layout.panel}>
        <div ref={panelRef} className="w-full pointer-events-auto">
          <SpicePanel spice={spice} smallHeight={layout.height} onClose={onPutBack} onVisit={onVisit} />
        </div>
      </div>
      <div className="fixed z-[70] -translate-x-1/2 opened-buttons" style={layout.turnButton}>
        <button type="button" className="opened-button" aria-label="Previous jar" onClick={() => onStep(-1)}>←</button>
        <button type="button" className="opened-button" onClick={onTurn}>↻ Turn it around</button>
        <button type="button" className="opened-button" aria-label="Next jar" onClick={() => onStep(1)}>→</button>
      </div>
    </>
  );
}
