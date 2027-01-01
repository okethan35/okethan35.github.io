import { useRef } from 'react';
import PickedSpice from './PickedSpice';
import { getShelfFrame } from '../data/shelfFrames';
import { getOpenPosition } from '../utils/openedLayout';
import { usePickedSpice } from '../utils/usePickedSpice';

/** The spice rack without 3D: every jar's label as a button. A picked label can be turned over. */
export default function SpiceRackFlat({ product, onClose }) {
  const { spices } = product;
  const buttonRefs = useRef({});
  const { spice: picked, angle, pick, step, turn, putBack } = usePickedSpice(spices, {
    onClose,
    onPutBack: (last) => buttonRefs.current[last.id]?.focus({ preventScroll: true }),
  });
  const isBack = Math.abs(Math.round(angle / 180)) % 2 === 1;
  const { x, y, scale } = getOpenPosition({});

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 overflow-y-auto" inert={Boolean(picked)} onClick={onClose}>
        <div className="min-h-full flex flex-col items-center justify-center gap-6 px-4 sm:px-6 pt-20 pb-10">
          <h2 className="sr-only">The spice rack</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            {spices.map((spice) => (
              <button
                key={spice.id}
                ref={(el) => { buttonRefs.current[spice.id] = el; }}
                type="button"
                onClick={() => pick(spice)}
                className="flex flex-col items-center gap-2 p-3 rounded-lg border-4 border-cereal-brown bg-cereal-cream cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <img src={spice.labelTexture} alt="" className="h-20 w-full object-contain" draggable={false} />
                <span className="text-xs font-bold text-cereal-brown">{spice.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {picked && (
        <>
          <div className="absolute inset-0 cursor-pointer" style={{ background: 'rgba(28, 10, 4, 0.68)' }} onClick={() => putBack()} />
          <img
            src={isBack ? picked.backTexture : picked.labelTexture}
            alt={`${picked.name}, ${isBack ? 'back' : 'front'}`}
            draggable={false}
            onClick={turn}
            className="absolute border-4 border-cereal-brown rounded-lg cursor-pointer"
            style={{
              left: `calc(50% + ${x}px)`,
              top: `calc(50% + ${y}px)`,
              height: getShelfFrame({}).openedSize.height * scale * 0.9,
              transform: 'translate(-50%, -50%)',
            }}
          />
          <PickedSpice spice={picked} onTurn={turn} onStep={step} onPutBack={() => putBack()} />
        </>
      )}
    </div>
  );
}
