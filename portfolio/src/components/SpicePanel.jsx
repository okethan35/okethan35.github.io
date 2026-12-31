import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { playSound } from '../utils/playSound';
import { textOn } from '../utils/textColor';
import { getWindowShape } from '../utils/windowShape';

/** Details for one spice. The official site is a link inside; opening it never navigates away. */
export default function SpicePanel({ spice, accent, side = 'right', onClose }) {
  const ref = useRef(null);
  // Phones: along the bottom when upright, under the corner buttons when sideways
  const shape = getWindowShape();
  const isSheet = shape === 'phone';
  const isSmall = shape !== 'full';
  const place = {
    phone: { left: 10, right: 10, bottom: 10 },
    short: { top: 58, [side]: 10, width: 'min(300px, 50vw - 110px)' },
    full: { top: '50%', [side]: 'max(24px, 50vw - 730px)', width: 'min(500px, 50vw - 110px)', maxHeight: '82vh' },
  }[shape];
  const fromX = side === 'left' ? -60 : 60; // slide in from the panel's own side
  useLayoutEffect(() => {
    // yPercent keeps it vertically centered (the wrapper relies on GSAP transform,
    // so the centering can't live in a CSS class GSAP would overwrite).
    if (isSheet) {
      gsap.fromTo(ref.current, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' });
      return;
    }
    const yPercent = isSmall ? 0 : -50;
    gsap.fromTo(
      ref.current,
      { x: fromX, yPercent, opacity: 0, scale: 0.95 },
      { x: 0, yPercent, opacity: 1, scale: 1, duration: 0.45, ease: 'power2.out' }
    );
  }, [spice.id, fromX, isSheet, isSmall]);

  useEffect(() => {
    playSound('jar');
  }, [spice.id]);

  // Take keyboard focus, and give it back to the jar on close.
  useEffect(() => {
    const previous = document.activeElement;
    ref.current.focus({ preventScroll: true });
    return () => {
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={spice.name}
      tabIndex={-1}
      className="fixed z-[70] pointer-events-auto outline-none"
      // Stops short of the middle of the window, so it never covers a jar in the center.
      style={place}
    >
      <div className={`bg-cereal-cream rounded-lg border-4 border-cereal-brown shadow-[12px_12px_0_rgba(43,27,23,0.3)] overflow-y-auto overscroll-contain ${isSmall ? 'p-4' : 'p-6'} ${{ phone: 'max-h-[48dvh]', short: 'max-h-[calc(100dvh-72px)]', full: 'max-h-[80vh]' }[shape]}`}>
        <div className={`${isSmall ? 'mb-3 pb-2' : 'mb-4 pb-4'} border-b-2 border-cereal-brown/30`}>
          <div
            className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-2"
            style={{ backgroundColor: accent, color: textOn(accent), fontFamily: 'var(--font-body)' }}
          >
            {spice.type}
          </div>
          <h2
            className={`${isSmall ? 'text-xl' : 'text-3xl'} font-bold text-cereal-brown mb-2 leading-tight`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {spice.name}
          </h2>
          {typeof spice.level === 'number' && (
            <div className="flex items-center gap-2">
              <span className="text-[0.65rem] uppercase tracking-wide font-bold text-cereal-brown/60">
                Potency
              </span>
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className="w-3 h-3 rounded-full border-2 border-cereal-brown"
                    style={{ backgroundColor: i < spice.level ? accent : 'transparent' }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <p className={`text-sm text-cereal-brown/90 leading-relaxed ${isSmall ? 'mb-3' : 'mb-5'}`}>{spice.blurb}</p>

        {spice.usedIn?.length > 0 && (
          <div className={isSmall ? 'mb-3' : 'mb-5'}>
            <h3 className="text-xs font-bold text-cereal-brown mb-2 uppercase tracking-wide">
              Used In
            </h3>
            <div className="flex flex-wrap gap-2">
              {spice.usedIn.map((u, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 border-2 border-cereal-brown/40 rounded-md text-xs text-cereal-brown font-semibold bg-cereal-cream/50"
                >
                  {u}
                </span>
              ))}
            </div>
          </div>
        )}

        {typeof spice.years === 'number' && (
          <p className="text-xs text-cereal-brown/70 mb-5">
            <span className="font-bold">~{spice.years} {spice.years === 1 ? 'year' : 'years'}</span>{' '}
            of hands-on use.
          </p>
        )}

        <div className={`flex items-center gap-3 ${isSmall ? 'pt-3' : 'pt-4'} border-t-2 border-cereal-brown/30`}>
          {spice.url && (
            <a
              href={spice.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-md font-bold text-sm hover:opacity-90 transition-opacity"
              style={{ backgroundColor: accent, color: textOn(accent) }}
            >
              Visit site ↗
            </a>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 bg-cereal-brown text-cereal-cream rounded-md font-bold text-sm hover:bg-cereal-brown/90 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
