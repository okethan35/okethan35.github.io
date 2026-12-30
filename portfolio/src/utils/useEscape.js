import { useEffect, useEffectEvent } from 'react';

/** Run the handler when Escape is pressed. */
export function useEscape(handler) {
  const onEscape = useEffectEvent(handler);
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onEscape();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
