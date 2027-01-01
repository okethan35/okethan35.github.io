import { lazy, Suspense, useCallback, useState } from 'react';
import LoadBoundary from './LoadBoundary';
import SpiceRackFlat from './SpiceRackFlat';
import { canUseLive3D, forgetModel, loadSpiceRack } from '../utils/live3D';
import { useEscape } from '../utils/useEscape';

const SpiceRack3D = lazy(loadSpiceRack);

/** The open spice rack: 3D when it works, a grid of labels when it doesn't. */
export default function SpiceRackView({ product, onClose, getShelfPicture, rackRef }) {
  const [is3D, setIs3D] = useState(canUseLive3D);
  const showFlat = useCallback(() => setIs3D(false), []);
  const handleLoadError = useCallback(() => {
    forgetModel(product.jarAssets.jarModel);
    showFlat();
  }, [product, showFlat]);

  if (!is3D) return <SpiceRackFlat product={product} onClose={onClose} />;
  return (
    <LoadBoundary onError={handleLoadError}>
      <Suspense fallback={<RackLoading onClose={onClose} />}>
        <SpiceRack3D product={product} onClose={onClose} onFailure={showFlat} getShelfPicture={getShelfPicture} rackRef={rackRef} />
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
