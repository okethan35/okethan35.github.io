import { useEffect, useRef } from 'react';
import PanelScroll from './PanelScroll';
import { USED_IN_PRODUCTS } from '../data/aisles';
import { textOn } from '../utils/textColor';

/** Details for one spice, built like the panel of any other product (ItemModal). */
export default function SpicePanel({ spice, smallHeight, onClose, onVisit }) {
  const ref = useRef(null);
  const isSmall = Boolean(smallHeight);
  useEffect(() => ref.current.focus({ preventScroll: true }), []);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={spice.name}
      tabIndex={-1}
      className="outline-none bg-cereal-cream rounded-lg border-4 border-cereal-brown shadow-[12px_12px_0_rgba(43,27,23,0.3)] flex flex-col max-h-[80vh]"
      style={{ height: smallHeight }}
    >
      <PanelScroll key={spice.id} className={`${isSmall ? 'p-4' : 'p-6'} pb-0`}>
        <div className={`${isSmall ? 'mb-2.5 pb-2' : 'mb-4 pb-4'} border-b-2 border-cereal-brown/30`}>
          <div className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-2" style={{ backgroundColor: spice.color, color: textOn(spice.color) }}>
            {spice.type}
          </div>
          <h2 className={`${isSmall ? 'text-lg leading-tight' : 'text-2xl'} font-bold text-cereal-brown mb-1`} style={{ fontFamily: 'var(--font-display)' }}>
            {spice.name}
          </h2>
        </div>
        <p className={`text-sm text-cereal-brown/90 leading-relaxed ${isSmall ? 'mb-4' : 'mb-6'}`}>{spice.blurb}</p>
        <div className={isSmall ? 'mb-4' : 'mb-6'}>
          <h3 className="text-sm font-bold text-cereal-brown mb-3 uppercase tracking-wide">Used In</h3>
          <div className="flex flex-wrap gap-x-2.5 gap-y-2.5">
            {spice.usedIn.map((place) => (USED_IN_PRODUCTS[place] ? (
              <button key={place} type="button" className="visit-button" aria-label={`Go to ${place}`} onClick={() => onVisit(USED_IN_PRODUCTS[place])}>
                {place} <span aria-hidden="true">→</span>
              </button>
            ) : (
              <span key={place} className="py-1.5 text-xs text-cereal-brown font-semibold">{place}</span>
            )))}
          </div>
        </div>
      </PanelScroll>
      <div className={`flex flex-wrap items-center gap-3 ${isSmall ? 'mx-4 py-2.5' : 'mx-6 py-4'} border-t-2 border-cereal-brown/30`}>
        <a
          href={spice.url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-md font-bold text-sm hover:opacity-90 transition-opacity"
          style={{ backgroundColor: spice.color, color: textOn(spice.color) }}
        >
          Visit site ↗
        </a>
        <button type="button" onClick={() => onClose()} className="px-4 py-2 bg-cereal-brown text-cereal-cream rounded-md font-bold text-sm hover:bg-cereal-brown/90 transition-colors">
          Put it back
        </button>
      </div>
    </div>
  );
}
