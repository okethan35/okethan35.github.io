import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState, useEffect } from "react";
import { gsap } from "gsap";
import StorefrontHero from "./components/StorefrontHero";
import { FigmaNoiseOverlay } from "./components/FigmaNoiseOverlay";
import { get3DSupportInfo } from "./utils/deviceDetection";
import { createPerfTimer, logDeviceRouting } from "./utils/performanceMonitor";
import { setForced3D } from "./utils/forced3D";
import { retryImport } from "./utils/retryImport";
import LoadBoundary from "./components/LoadBoundary";

const loadShelfScreen = retryImport(() => import("./components/ShelfScreen"));
const ShelfScreen = lazy(loadShelfScreen);
const FORCE_3D_FOR_PERF_MATRIX =
  import.meta.env.VITE_PERF_MATRIX_FORCE_3D === "true";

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
  const [showUnsupported, setShowUnsupported] = useState(false);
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

  const runUnsupportedTransition = () => {
    setShowShelf(true);
    setShowUnsupported(true);

    requestAnimationFrame(() => {
      const overlayEl = overlayRef.current;
      const shelfEl = shelfWrapRef.current;

      // Safety: force clear after max expected time
      const safetyTimer = setTimeout(() => {
        if (overlayEl) { gsap.killTweensOf(overlayEl); gsap.set(overlayEl, { autoAlpha: 0 }); }
        setShelfInteractive(shelfEl, true);
        transitioningRef.current = false;
      }, 2000);

      // 1) Quick cream flash
      gsap.to(overlayEl, { autoAlpha: 1, duration: 0.2, ease: "power1.inOut", overwrite: "auto" });

      // 2) Swap screens then fade out
      setTimeout(() => {
        setShowHero(false);
        if (shelfEl) gsap.set(shelfEl, { autoAlpha: 1, scale: 1, filter: "blur(0px)" });

        gsap.to(overlayEl, {
          autoAlpha: 0,
          duration: 0.25,
          ease: "power1.inOut",
          delay: 0.02,
          overwrite: "auto",
          onComplete: () => {
            clearTimeout(safetyTimer);
            setShelfInteractive(shelfEl, true);
            transitioningRef.current = false;
            enterStoreTimerRef.current?.end({ supported: false, reason: supportInfo.reason });
          },
        });
      }, 200);
    });
  };

  const enterStore = () => {
    if (transitioningRef.current || isInitialLoading) return;
    transitioningRef.current = true;
    enterStoreTimerRef.current = createPerfTimer("time-to-enter-store");
    heroVisibleTimerRef.current?.end();

    // Laptops and desktops always get the store; without good 3D they see stills.
    // Phones and tablets need their own layout first.
    if (supportInfo.deviceType !== "desktop" && !FORCE_3D_FOR_PERF_MATRIX) {
      runUnsupportedTransition();
      return;
    }

    const COVER_IN = 2.8;    // Match zoom duration for smooth coordination
    const REVEAL_OUT = 0.8;    // Slightly longer for smoother reveal
    const REVEAL_DELAY = 0.15; // Longer delay for better anticipation

    const continueTransition = () => {
      // Mount shelf now (it will be invisible until we set it visible under full white)
      setShowUnsupported(false);
      setShowShelf(true);

      requestAnimationFrame(() => {
        const overlayEl = overlayRef.current;
        const shelfEl = shelfWrapRef.current;

        // Safety timeout: if GSAP animation fails for any reason, force the
        // overlay hidden after the max expected transition time.
        const maxMs = (COVER_IN + REVEAL_DELAY + REVEAL_OUT + 1.5) * 1000;
        const safetyTimer = setTimeout(() => {
          if (overlayEl && parseFloat(getComputedStyle(overlayEl).opacity) > 0.05) {
            gsap.killTweensOf(overlayEl);
            gsap.set(overlayEl, { autoAlpha: 0 });
          }
          if (shelfEl) gsap.set(shelfEl, { opacity: 1, filter: "none", clearProps: "transform" });
          setShelfInteractive(shelfEl, true);
          transitioningRef.current = false;
        }, maxMs);

        // 1) Fade overlay to cream
        gsap.to(overlayEl, {
          autoAlpha: 1,
          duration: COVER_IN,
          ease: "power1.inOut",
          overwrite: "auto",
        });

        // 2) Swap screens once fully cream (setTimeout mirrors GSAP timing exactly)
        setTimeout(() => {
          setShowHero(false);
          if (shelfEl) gsap.set(shelfEl, { autoAlpha: 1, scale: 1.03, filter: "blur(10px)" });

          // 3) Shelf settle (starts slightly before full cream for seamless feel)
          if (shelfEl) {
            gsap.to(shelfEl, {
              scale: 1,
              filter: "blur(0px)",
              duration: 0.7,
              ease: "expo.out",
              overwrite: "auto",
            });
          }

          // 4) Fade overlay out
          gsap.to(overlayEl, {
            autoAlpha: 0,
            duration: REVEAL_OUT,
            ease: "power1.out",
            delay: REVEAL_DELAY,
            overwrite: "auto",
            onComplete: () => {
              clearTimeout(safetyTimer);
              if (shelfEl) gsap.set(shelfEl, { filter: "none", clearProps: "transform" });
              setShelfInteractive(shelfEl, true);
              transitioningRef.current = false;
              enterStoreTimerRef.current?.end({ supported: true });
            },
          });
        }, COVER_IN * 1000);

      });
    };

    continueTransition();
  };

  const backToHero = () => {
    setShowShelf(false);
    setShowUnsupported(false);
    setShowHero(true);
    heroVisibleTimerRef.current = createPerfTimer("hero-visible");
    if (overlayRef.current) gsap.set(overlayRef.current, { autoAlpha: 0 });
  };

  // "View anyway" on the unsupported panel — force the full 3D path for this session.
  // The shelf is already mounted/visible behind the panel; flipping showUnsupported off
  // remounts ShelfScreen, which now reads the forced flag and renders the 3D scene.
  const handleViewAnyway = () => {
    setForced3D(true);
    setShowUnsupported(false);
    if (shelfWrapRef.current) {
      gsap.set(shelfWrapRef.current, { autoAlpha: 1, clearProps: "transform,filter" });
      setShelfInteractive(shelfWrapRef.current, true);
    }
  };

  const renderShelfContent = () => {
    if (showUnsupported) {
      return (
        <UnsupportedDevicePanel
          deviceType={supportInfo.deviceType}
          onBack={backToHero}
          onViewAnyway={handleViewAnyway}
        />
      );
    }

    return (
      <LoadBoundary fallback={<ShelfErrorPanel />}>
        <Suspense fallback={<ShelfLoadingPanel />}>
          <ShelfScreen />
        </Suspense>
      </LoadBoundary>
    );
  };

  return (
    <div className="relative min-h-screen bouncy-scroll" style={{ overflow: showHero ? 'hidden' : 'hidden' }}>
      {/* If you want noise everywhere, put it once here */}
      <FigmaNoiseOverlay />

      {showHero && (
        <div ref={heroWrapRef} className="absolute inset-0 overflow-hidden" style={{ overflow: 'hidden' }}>
          <StorefrontHero onEnterStore={enterStore} />
        </div>
      )}

      {showShelf && (
        <div ref={shelfWrapRef} className="relative outline-none" tabIndex={-1}>
          {renderShelfContent()}
        </div>
      )}

      {/* Transition overlay (cream matches your paper/packaging vibe) */}
      <div
        ref={overlayRef}
        className="pointer-events-none fixed inset-0 bg-[#FFF5E0] z-50"
      />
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

function UnsupportedDevicePanel({ deviceType, onBack, onViewAnyway }) {
  return (
    <main className="min-h-screen bg-[#C2352B] text-cereal-brown flex items-center justify-center p-6">
      <section className="w-[min(640px,92vw)] rounded-xl border-4 border-cereal-brown bg-cereal-cream p-6 shadow-[12px_12px_0_rgba(43,27,23,0.32)]">
        <p className="inline-block px-3 py-1 rounded-full bg-[#F0544F] text-cereal-cream text-xs font-bold mb-4">
          Best Viewed on Desktop
        </p>
        <h1 className="text-2xl font-bold mb-3" style={{ fontFamily: "var(--font-display)" }}>
          3D Experience Coming to {deviceType === "tablet" ? "Tablets" : "Mobile"}
        </h1>

        <p className="text-sm text-cereal-brown/85 mb-6 leading-relaxed">
          This portfolio&apos;s full 3D grocery experience is currently tuned for desktop/laptop
          performance. Mobile and tablet support is on the roadmap.
        </p>

        <div className="flex flex-wrap gap-3">
          {onViewAnyway && (
            <button
              type="button"
              onClick={onViewAnyway}
              className="px-4 py-2 bg-[#F0544F] text-cereal-cream border-2 border-cereal-brown rounded-md font-bold shadow-[3px_3px_0_#2B1B17] hover:-translate-y-[1px] transition-transform"
            >
              View 3D anyway
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 border-2 border-cereal-brown rounded-md font-bold hover:-translate-y-[1px] transition-transform"
          >
            Back to Storefront
          </button>
          <a
            href="https://github.com/okethan35"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-cereal-brown text-cereal-cream rounded-md font-bold"
          >
            Continue Without 3D
          </a>
        </div>
      </section>
    </main>
  );
}
