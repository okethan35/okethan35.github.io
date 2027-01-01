import { useState } from 'react';
import SpicePanel from './SpicePanel';
import { useEscape } from '../utils/useEscape';

/** The spice rack without 3D: every jar's label as a button, with the same details. */
export default function SpiceRackFlat({ product, onClose }) {
  const [selected, setSelected] = useState(null);
  useEscape(() => (selected ? setSelected(null) : onClose()));

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto" onClick={() => (selected ? setSelected(null) : onClose())}>
      <div className="min-h-full flex flex-col items-center justify-center gap-6 px-4 sm:px-6 pt-20 sm:pt-28 pb-10">
        <h2 className="text-2xl text-cereal-cream font-bold" style={{ fontFamily: 'var(--font-display)' }}>
          THE SPICE RACK
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
          {product.spices.map((spice) => (
            <button
              key={spice.id}
              type="button"
              onClick={() => setSelected(spice)}
              className="flex flex-col items-center gap-2 p-3 rounded-lg border-4 border-cereal-brown bg-cereal-cream cursor-pointer hover:-translate-y-1 transition-transform"
            >
              {spice.labelTexture && (
                <img src={spice.labelTexture} alt="" className="h-20 w-full object-contain" draggable={false} />
              )}
              <span className="text-xs font-bold text-cereal-brown">{spice.name}</span>
            </button>
          ))}
        </div>
      </div>
      {selected && (
        <div onClick={(e) => e.stopPropagation()}>
          <SpicePanel
            spice={selected}
            accent={selected.color}
            side={(selected.rackSlot?.col ?? 0) < 2 ? 'right' : 'left'}
            onClose={() => setSelected(null)}
          />
        </div>
      )}
    </div>
  );
}
