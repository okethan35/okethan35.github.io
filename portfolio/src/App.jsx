import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState, useEffect } from "react";
import { gsap } from "gsap";
import StorefrontHero from "./components/StorefrontHero";
import { FigmaNoiseOverlay } from "./components/FigmaNoiseOverlay";
import { get3DSupportInfo } from "./utils/deviceDetection";
import { createPerfTimer, logDeviceRouting } from "./utils/performanceMonitor";
import { retryImport } from "./utils/retryImport";
import LoadBoundary from "./components/LoadBoundary";
import { findPlace } from "./utils/places";
import SoundButton from "./components/SoundButton";
import ReadingGlasses from "./components/ReadingGlasses";

const loadShelfScreen = retryImport(() => import("./components/ShelfScreen"));
const ShelfScreen = lazy(loadShelfScreen);

// Until the visitor enters, the store lies over the storefront, too faint to notice (at
// most 1 brightness level of 255). Hiding it would delay the browser's first drawing of
// it to the reveal, which froze the animation for a third of a second.
const PRE_PAINT_OPACITY = 0.002;

function setShelfInteractive(el, isInteractive) {
  if (!el) return;
  el.inert = !isInteractive;
  gsap.set(el, { pointerEvents: isInteractive ? "auto" : "none" });
  if (isInteractive) el.focus({ preventScroll: true });
}

export default function App() {
  const heroWrapRef = useRef(null);
  const shelfWrapRef = useRef(null);
  const overlayRef = useRef(null);
  const transitioningRef = useRef(false);
  const scrollTimeoutRef = useRef(null);
  const heroVisibleTimerRef = useRef(null);
  const enterStoreTimerRef = useRef(null);

  const [showHero, setShowHero] = useState(true);
  const [showShelf, setShowShelf] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [initialProgress, setInitialProgress] = useState(0);
  const initialLoadingRef = useRef(null);
  const supportInfo = useMemo(() => get3DSupportInfo(), []);

  // Hide scrollbars during hero animation
  useEffect(() => {
    if (showHero) {
      document.documentElement.classList.add("no-scrollbar");
      document.body.classList.add("no-scrollbar");
    } else {
      document.documentElement.classList.remove("no-scrollbar");
      document.body.classList.remove("no-scrollbar");
    }
  }, [showHero]);

  useEffect(() => {
    heroVisibleTimerRef.current = createPerfTimer("hero-visible");
    return () => {
      heroVisibleTimerRef.current?.end({ unmounted: true });
    };
  }, []);

  useEffect(() => {
    logDeviceRouting({
      supported: supportInfo.supported,
      deviceType: supportInfo.deviceType,
      reason: supportInfo.reason,
    });
  }, [supportInfo]);

  useLayoutEffect(() => {
    // Overlay starts hidden
    gsap.set(overlayRef.current, { autoAlpha: 0 });
  }, []);

  // Auto-hide scrollbar on scroll
  useEffect(() => {
    const handleScroll = () => {
      // Add scrolling class to show scrollbar
      document.documentElement.classList.add("scrolling");
      document.body.classList.add("scrolling");

      // Clear existing timeout
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      // Hide scrollbar after scrolling stops (1 second delay)
      scrollTimeoutRef.current = setTimeout(() => {
        document.documentElement.classList.remove("scrolling");
        document.body.classList.remove("scrolling");
      }, 1000);
    };

    // Also show on mouse move near scrollbar area
    const handleMouseMove = (e) => {
      if (window.innerWidth - e.clientX < 50) {
        document.documentElement.classList.add("scrolling");
        document.body.classList.add("scrolling");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleMouseMove);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // Fetch the store's code and its first shelf of images before opening the door.
    let cancelled = false;
    const showProgress = (p) => {
      if (!cancelled) setInitialProgress(p);
    };
    Promise.allSettled([
      loadShelfScreen(),
      import("./utils/preloadStills").then((m) => m.preloadShelfStills(showProgress)),
    ]).then(() => {
      if (cancelled) return;
      const el = initialLoadingRef.current;
      if (el) {
        gsap.to(el, {
          autoAlpha: 0,
          duration: 0.45,
          delay: 0.1,
          onComplete: () => {
            if (!cancelled) {
              setIsInitialLoading(false);
              // Mount the shelf hidden, so it is ready before the visitor clicks
              setShowShelf(true);
            }
          },
        });
      } else {
        setIsInitialLoading(false);
        setShowShelf(true);
      }
    });
    return () => { cancelled = true; };
  }, []);

  // The store mounts before the visitor enters: drawn, but not visible or reachable.
  useLayoutEffect(() => {
    if (showShelf && shelfWrapRef.current) {
      gsap.set(shelfWrapRef.current, { opacity: PRE_PAINT_OPACITY });
      setShelfInteractive(shelfWrapRef.current, false);
    }
  }, [showShelf]);

  const showStore = () => {
    const store = shelfWrapRef.current;
    setShowHero(false);
    gsap.set(store, { opacity: 1, clearProps: "transform,clipPath" });
    setShelfInteractive(store, true);
  };

  // A link to an aisle or a product goes straight there. Everyone else comes in the front.
  useEffect(() => {
    if (showShelf && findPlace(window.location.hash)) showStore();
  }, [showShelf]);

  // The storefront plays the entrance (StorefrontHero) and walks into the element it gets.
  const enterStore = () => {
    if (transitioningRef.current || isInitialLoading) return false;
    transitioningRef.current = true;
    enterStoreTimerRef.current = createPerfTimer("time-to-enter-store");
    heroVisibleTimerRef.current?.end();

    const store = shelfWrapRef.current;
    const finish = () => {
      showStore();
      transitioningRef.current = false;
      enterStoreTimerRef.current?.end({ supported: true });
    };
    return { store, onDone: finish };
  };

  return (
    <div className="relative min-h-dvh bouncy-scroll" style={{ overflow: showHero ? 'hidden' : 'hidden' }}>
      {/* If you want noise everywhere, put it once here */}
      <FigmaNoiseOverlay />

      {showHero && (
        <div ref={heroWrapRef} className="absolute inset-0 overflow-hidden" style={{ overflow: 'hidden' }}>
          <StorefrontHero onEnter={enterStore} />
        </div>
      )}

      {showShelf && (
        <div ref={shelfWrapRef} className="relative outline-none" tabIndex={-1}>
          <LoadBoundary fallback={<ShelfErrorPanel />}>
            <Suspense fallback={<ShelfLoadingPanel />}>
              <ShelfScreen />
            </Suspense>
          </LoadBoundary>
        </div>
      )}

      {/* Transition overlay (cream matches your paper/packaging vibe) */}
      <div
        ref={overlayRef}
        className="pointer-events-none fixed inset-0 bg-[#FFF5E0] z-50"
      />
      {!isInitialLoading && <SoundButton />}
      {!showHero && <ReadingGlasses />}
      {isInitialLoading && <InitialLoadingScreen loadingRef={initialLoadingRef} progress={initialProgress} />}
    </div>
  );
}

function ShelfLoadingPanel() {
  return (
    <div className="min-h-screen bg-[#C2352B] flex items-center justify-center">
      <p className="text-cereal-cream font-semibold">Loading shelf...</p>
    </div>
  );
}

function ShelfErrorPanel() {
  return (
    <div className="min-h-screen bg-[#C2352B] flex flex-col items-center justify-center gap-4">
      <p className="text-cereal-cream font-semibold">The store didn&apos;t load.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="px-4 py-2 bg-cereal-cream text-cereal-brown font-bold text-sm border-2 border-cereal-brown rounded-lg shadow-[3px_3px_0_#2B1B17] cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}

function InitialLoadingScreen({ loadingRef, progress }) {
  const pct = Math.min(100, Math.round(progress * 100));
  return (
    <div
      ref={loadingRef}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center"
      style={{ backgroundColor: '#C2352B' }}
    >
      <div className="w-[min(320px,82vw)] flex flex-col gap-5">
        <div className="text-center">
          <div
            className="inline-block border-[3px] border-[#FFF5E0] px-6 py-3 rounded shadow-[5px_5px_0_rgba(43,27,23,0.55)]"
            style={{ backgroundColor: 'rgba(43,27,23,0.18)' }}
          >
            <p
              className="text-[#FFF5E0]/60 text-[9px] font-bold tracking-[0.22em] uppercase mb-1"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              Now Open
            </p>
            <h1
              className="text-[#FFF5E0] text-2xl leading-none font-bold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Stocking Shelves
            </h1>
          </div>
        </div>
        <div>
          <div
            className="h-[10px] w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'rgba(43,27,23,0.35)', border: '1.5px solid rgba(255,245,224,0.25)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${pct}%`, backgroundColor: '#FFF5E0' }}
            />
          </div>
          <p
            className="text-[#FFF5E0]/45 text-[10px] text-right mt-1.5"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {pct}%
          </p>
        </div>
      </div>
    </div>
  );
}
