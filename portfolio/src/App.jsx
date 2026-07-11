import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState, useEffect } from "react";
import { gsap } from "gsap";
import { useGLTF } from "@react-three/drei";
import StorefrontHero from "./components/StorefrontHero";
import { FigmaNoiseOverlay } from "./components/FigmaNoiseOverlay";
import { get3DSupportInfo } from "./utils/deviceDetection";
import { createPerfTimer, logDeviceRouting, logPerfEvent, logPerfProfile } from "./utils/performanceMonitor";
import { preloadModelAssets } from "./utils/modelPreload";
import { setForced3D } from "./utils/forced3D";

// Update this list when adding new GLB assets to the portfolio.
const MODEL_PATHS = ['/models/ethan_cereal_box.glb', '/models/cereal_box_dayger.glb'];
// Kick off browser + drei cache warm as early as possible (before any component renders).
MODEL_PATHS.forEach((p) => useGLTF.preload(p));

const ShelfScreen = lazy(() => import("./components/ShelfScreen"));
const ENABLE_PRE_ANIMATION_LOADING_GATE =
  import.meta.env.VITE_ENABLE_PRE_ANIMATION_LOADING_GATE === "true";
const SHARED_CANVAS_STAGE = import.meta.env.VITE_SHARED_CANVAS_STAGE || "off";
const FORCE_3D_FOR_PERF_MATRIX =
  import.meta.env.VITE_PERF_MATRIX_FORCE_3D === "true";
const LOADING_GATE_TARGET_MS = 700;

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
  const [showLoadingGate, setShowLoadingGate] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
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

  useEffect(() => {
    logPerfProfile({
      sharedCanvasStage: SHARED_CANVAS_STAGE,
      loadingGateEnabled: ENABLE_PRE_ANIMATION_LOADING_GATE,
      deviceType: supportInfo.deviceType,
      supportReason: supportInfo.reason,
    });
  }, [supportInfo.deviceType, supportInfo.reason]);

  useLayoutEffect(() => {
    // Shelf starts hidden
    gsap.set(shelfWrapRef.current, {
      autoAlpha: 0,
      scale: 1.03,
      filter: "blur(10px)",
      pointerEvents: "none",
    });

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
    // Warm ShelfScreen JS bundle so the lazy import is instant when user clicks
    import('./components/ShelfScreen').catch(() => {});
    let cancelled = false;
    preloadModelAssets(MODEL_PATHS, (p) => {
      if (!cancelled) setInitialProgress(p);
    }).then(() => {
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
              // Pre-mount shelf (hidden) so WebGL context + textures are ready before user clicks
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

  // Hide shelf immediately whenever it mounts. Use scale:1 (no transform) so that
  // drei View measurements via getBoundingClientRect() are accurate during pre-mount.
  // continueTransition's RAF re-applies scale:1.03 + blur just before the animation plays.
  useLayoutEffect(() => {
    if (showShelf && shelfWrapRef.current) {
      gsap.set(shelfWrapRef.current, {
        autoAlpha: 0,
        scale: 1,
        filter: 'none',
        pointerEvents: 'none',
      });
    }
  }, [showShelf]);

  const shouldRunLoadingGate = () => {
    if (!ENABLE_PRE_ANIMATION_LOADING_GATE) return false;
    const connection = navigator.connection;
    const slowNetwork =
      connection?.saveData ||
      connection?.effectiveType === "2g" ||
      connection?.effectiveType === "slow-2g";
    const firstVisit = sessionStorage.getItem("portfolio_visited_once") !== "1";
    return slowNetwork || firstVisit;
  };

  const runLoadingGate = async () => {
    setShowLoadingGate(true);
    const start = performance.now();
    setLoadingProgress(0.25);
    await new Promise((resolve) => setTimeout(resolve, 150));
    setLoadingProgress(0.6);
    await new Promise((resolve) => setTimeout(resolve, 150));
    setLoadingProgress(0.85);
    const elapsed = performance.now() - start;
    const remaining = Math.max(0, LOADING_GATE_TARGET_MS - elapsed);
    if (remaining > 0) {
      await new Promise((resolve) => setTimeout(resolve, remaining));
    }
    setLoadingProgress(1);
    logPerfEvent("pre-animation-loading-gate", { elapsedMs: Math.round(performance.now() - start) });
    await new Promise((resolve) => setTimeout(resolve, 120));
    setShowLoadingGate(false);
  };

  const runUnsupportedTransition = () => {
    setShowShelf(true);
    setShowUnsupported(true);

    requestAnimationFrame(() => {
      const overlayEl = overlayRef.current;
      const shelfEl = shelfWrapRef.current;

      // Safety: force clear after max expected time
      const safetyTimer = setTimeout(() => {
        if (overlayEl) { gsap.killTweensOf(overlayEl); gsap.set(overlayEl, { autoAlpha: 0 }); }
        if (shelfEl) gsap.set(shelfEl, { pointerEvents: "auto" });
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
            if (shelfEl) gsap.set(shelfEl, { pointerEvents: "auto" });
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
    sessionStorage.setItem("portfolio_visited_once", "1");

    if (!supportInfo.supported && !FORCE_3D_FOR_PERF_MATRIX) {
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

        if (shelfEl) {
          gsap.set(shelfEl, {
            autoAlpha: 0,
            scale: 1.03,
            filter: "blur(10px)",
            pointerEvents: "none",
          });
        }

        // Safety timeout: if GSAP animation fails for any reason, force the
        // overlay hidden after the max expected transition time.
        const maxMs = (COVER_IN + REVEAL_DELAY + REVEAL_OUT + 1.5) * 1000;
        const safetyTimer = setTimeout(() => {
          if (overlayEl && parseFloat(getComputedStyle(overlayEl).opacity) > 0.05) {
            gsap.killTweensOf(overlayEl);
            gsap.set(overlayEl, { autoAlpha: 0 });
          }
          if (shelfEl) gsap.set(shelfEl, { pointerEvents: "auto", filter: "none", clearProps: "transform" });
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
          if (shelfEl) gsap.set(shelfEl, { autoAlpha: 1 });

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
              if (shelfEl) gsap.set(shelfEl, { pointerEvents: "auto", filter: "none", clearProps: "transform" });
              transitioningRef.current = false;
              enterStoreTimerRef.current?.end({ supported: true });
            },
          });
        }, COVER_IN * 1000);

      });
    };

    if (shouldRunLoadingGate()) {
      runLoadingGate().then(continueTransition);
      return;
    }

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
      gsap.set(shelfWrapRef.current, { autoAlpha: 1, pointerEvents: "auto", clearProps: "transform,filter" });
    }
  };

  const renderShelfContent = () => {
    if (showUnsupported) {
      return (
        <UnsupportedDevicePanel
          deviceType={supportInfo.deviceType}
          reason={supportInfo.reason}
          onBack={backToHero}
          onViewAnyway={handleViewAnyway}
        />
      );
    }

    return (
      <Suspense fallback={<ShelfLoadingPanel />}>
        <ShelfScreen />
      </Suspense>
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
        <div ref={shelfWrapRef} className="relative">
          {renderShelfContent()}
        </div>
      )}

      {/* Transition overlay (cream matches your paper/packaging vibe) */}
      <div
        ref={overlayRef}
        className="pointer-events-none fixed inset-0 bg-[#FFF5E0] z-50"
      />
      {showLoadingGate && <PreAnimationLoadingGate progress={loadingProgress} />}
      {isInitialLoading && <InitialLoadingScreen loadingRef={initialLoadingRef} progress={initialProgress} />}
    </div>
  );
}

function PreAnimationLoadingGate({ progress }) {
  return (
    <div className="fixed inset-0 z-[60] bg-[#FFF5E0] flex items-center justify-center">
      <div className="w-[min(460px,85vw)] p-6 rounded-xl border-2 border-cereal-brown bg-cereal-cream shadow-[8px_8px_0_rgba(43,27,23,0.28)]">
        <h2 className="text-lg font-bold text-cereal-brown mb-2" style={{ fontFamily: "var(--font-display)" }}>
          Preparing 3D Experience
        </h2>
        <p className="text-sm text-cereal-brown/80 mb-4">
          Loading optimized assets before entering the store...
        </p>
        <div className="h-3 w-full rounded bg-cereal-brown/15 overflow-hidden">
          <div
            className="h-full bg-[#F0544F] transition-all duration-200"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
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

function UnsupportedDevicePanel({ deviceType, reason, onBack, onViewAnyway }) {
  const isMobileOrTablet = deviceType === "mobile" || deviceType === "tablet";
  // A desktop that lands here failed the GPU check — almost always because the
  // browser is falling back to a software renderer (hardware acceleration off /
  // outdated GPU driver / remote-desktop session) rather than a phone/tablet.
  const isGpuIssue = !isMobileOrTablet;

  const eyebrow = isGpuIssue ? "Graphics Acceleration Needed" : "Best Viewed on Desktop";
  const heading = isGpuIssue
    ? "Enable GPU Acceleration"
    : `3D Experience Coming to ${deviceType === "tablet" ? "Tablets" : "Mobile"}`;

  return (
    <main className="min-h-screen bg-[#C2352B] text-cereal-brown flex items-center justify-center p-6">
      <section className="w-[min(640px,92vw)] rounded-xl border-4 border-cereal-brown bg-cereal-cream p-6 shadow-[12px_12px_0_rgba(43,27,23,0.32)]">
        <p className="inline-block px-3 py-1 rounded-full bg-[#F0544F] text-cereal-cream text-xs font-bold mb-4">
          {eyebrow}
        </p>
        <h1 className="text-2xl font-bold mb-3" style={{ fontFamily: "var(--font-display)" }}>
          {heading}
        </h1>

        {isGpuIssue ? (
          <div className="text-sm text-cereal-brown/85 mb-6 leading-relaxed space-y-3">
            <p>
              Your browser is rendering 3D in software instead of using your graphics card,
              so the full grocery experience is disabled to avoid a slow, choppy view.
            </p>
            <p>To fix it, try one of these:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                In Chrome, open <span className="font-mono font-semibold">chrome://settings/system</span> and
                turn on <span className="font-semibold">&ldquo;Use graphics acceleration when available&rdquo;</span>, then relaunch.
              </li>
              <li>Update your GPU driver (NVIDIA / AMD / Intel).</li>
              <li>If you&apos;re on Remote Desktop, view locally instead — RDP forces software rendering.</li>
            </ul>
            <p className="text-xs text-cereal-brown/60">
              Detected renderer issue: <span className="font-mono">{reason || "software_renderer"}</span>
            </p>
          </div>
        ) : (
          <p className="text-sm text-cereal-brown/85 mb-6 leading-relaxed">
            This portfolio&apos;s full 3D grocery experience is currently tuned for desktop/laptop
            performance. Mobile and tablet support is on the roadmap.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          {onViewAnyway && (
            <button
              type="button"
              onClick={onViewAnyway}
              className="px-4 py-2 bg-[#F0544F] text-cereal-cream border-2 border-cereal-brown rounded-md font-bold shadow-[3px_3px_0_#2B1B17] hover:-translate-y-[1px] transition-transform"
            >
              View 3D anyway{isGpuIssue ? " (may run slowly)" : ""}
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
