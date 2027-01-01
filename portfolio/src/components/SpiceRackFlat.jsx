import { useRef } from 'react';
import PickedSpice from './PickedSpice';
import { getJarArt } from '../data/spiceArt';
import { getShelfFrame } from '../data/shelfFrames';
import { getOpenPosition } from '../utils/openedLayout';
import { usePickedSpice } from '../utils/usePickedSpice';

/** The spice rack without 3D: a picture of every jar, as buttons. A picked one can be turned over. */
export default function SpiceRackFlat({ product, startId, onClose, onHold, onVisit }) {
  const { spices } = product;
  const buttonRefs = useRef({});
  const { spice: picked, angle, pick, step, turn, putBack } = usePickedSpice(spices, {
    startId,
    onClose,
    onHold,
    onPutBack: (last) => buttonRefs.current[last.id]?.focus({ preventScroll: true }),
  });
  const isBack = Math.abs(Math.round(angle / 180)) % 2 === 1;
  const { x, y, scale } = getOpenPosition({});

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 overflow-y-auto" inert={Boolean(picked)} onClick={onClose}>
        <div className="min-h-full flex flex-col items-center justify-center gap-6 px-4 sm:px-6 pt-20 pb-10">
          <h2 className="sr-only">The spice rack</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-x-3 gap-y-5 w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            {spices.map((spice) => (
              <button
                key={spice.id}
                ref={(el) => { buttonRefs.current[spice.id] = el; }}
                type="button"
                onClick={() => pick(spice)}
                className="cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <img src={getJarArt(spice, 'front')} alt={spice.name} className="h-36 sm:h-40 w-full object-contain" draggable={false} />
              </button>
            ))}
          </div>
        </div>
      </div>
      {picked && (
        <>
          <div className="absolute inset-0 cursor-pointer" style={{ background: 'rgba(28, 10, 4, 0.8)' }} onClick={() => putBack()} />
          <img
            src={getJarArt(picked, isBack ? 'back' : 'front')}
            alt={`${picked.name}, ${isBack ? 'back' : 'front'}`}
            draggable={false}
            onClick={turn}
            className="absolute cursor-pointer"
            style={{
              left: `calc(50% + ${x}px)`,
              top: `calc(50% + ${y}px)`,
              height: getShelfFrame({}).openedSize.height * scale * 0.95,
              transform: 'translate(-50%, -50%)',
            }}
          />
          <PickedSpice spice={picked} onTurn={turn} onStep={step} onPutBack={() => putBack()} onVisit={onVisit} />
        </>
      )}
    </div>
  );
}
