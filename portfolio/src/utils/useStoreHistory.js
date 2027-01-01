import { useEffect, useEffectEvent, useRef } from 'react';
import { findPlace, getHash } from './places';

const TITLE = document.title;

/**
 * Keeps the address and the store in step. Walking and opening add to the browser's
 * history, and Back and Forward walk, open and close.
 *
 * @param {{ idx: number, product: object | null }} place where the visitor is now
 * @param {(place: { idx: number, product: object | null }) => void} goTo
 */
export function useStoreHistory({ idx, product }, goTo) {
  const lastHash = useRef(getHash(idx, product));

  useEffect(() => {
    document.title = product ? `${product.title} | Ethan Tran` : TITLE;
    const hash = getHash(idx, product);
    if (lastHash.current === hash) return; // leave the plain address alone until the visitor goes somewhere
    lastHash.current = hash;
    const current = window.location.hash;
    if (current === hash || (!current && hash === getHash(0, null))) return;
    const closed = !product && findPlace(current)?.product;
    if (closed && window.history.state?.openedHere) window.history.back(); // as if Back closed it
    else if (closed) window.history.replaceState(null, '', hash);
    else window.history.pushState({ openedHere: Boolean(product) }, '', hash);
  }, [idx, product]);

  const onPopState = useEffectEvent(() => {
    const place = findPlace(window.location.hash) ?? { idx: 0, product: null };
    if (place.idx !== idx || place.product !== product) goTo(place);
  });
  useEffect(() => {
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
}
