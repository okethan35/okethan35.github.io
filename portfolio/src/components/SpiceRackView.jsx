import { lazy, Suspense, useCallback, useState } from 'react';
import LoadBoundary from './LoadBoundary';
import SpiceRackFlat from './SpiceRackFlat';
import { canUseLive3D, loadSpiceRack } from '../utils/live3D';
import { useEscape } from '../utils/useEscape';

const SpiceRack3D = lazy(loadSpiceRack);

/** The open spice rack: 3D when it works, a grid of pictures when it doesn't. */
export default function SpiceRackView({ product, startId, onClose, onHold, onVisit, getShelfPicture, rackRef }) {
  const [is3D, setIs3D] = useState(canUseLive3D);
  const showFlat = useCallback(() => setIs3D(false), []);

  if (!is3D) return <SpiceRackFlat product={product} startId={startId} onClose={onClose} onHold={onHold} onVisit={onVisit} />;
  return (
    <LoadBoundary onError={showFlat}>
      <Suspense fallback={<RackLoading onClose={onClose} />}>
        <SpiceRack3D product={product} startId={startId} onClose={onClose} onHold={onHold} onVisit={onVisit} onFailure={showFlat} getShelfPicture={getShelfPicture} rackRef={rackRef} />
      </Suspense>
    </LoadBoundary>
  );
}

function RackLoading({ onClose }) {
  useEscape(onClose);
  return (
    <p role="status" className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none text-cereal-cream font-bold">
      Loading the spice rack…
    </p>
  );
}
