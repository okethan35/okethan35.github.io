import { useEffect, useRef, useState } from 'react';

const ALMOST = 8; // px from the end that count as the end

/** The scrolling part of an info panel. While there is more below, it fades out and says so. */
export default function PanelScroll({ className, children }) {
  const ref = useRef(null);
  const contentRef = useRef(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const update = () => setHasMore(el.scrollHeight - el.clientHeight - el.scrollTop > ALMOST);
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(contentRef.current);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, []);

  return (
    <div className="relative grow min-h-0 flex flex-col">
      <div ref={ref} data-panel-scroll className={`${className} grow overflow-y-auto overscroll-contain`}>
        <div ref={contentRef}>{children}</div>
      </div>
      {hasMore && (
        <div className="panel-more">
          <button type="button" onClick={() => ref.current.scrollBy({ top: ref.current.clientHeight * 0.8, behavior: 'smooth' })}>More ↓</button>
        </div>
      )}
    </div>
  );
}
