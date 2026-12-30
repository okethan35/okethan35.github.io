import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import StorefrontSvg from "../assets/Storefront.svg?react";
import { getStillUrl } from "../data/shelfFrames";
import "./StorefrontHero.css";

// Boxes on show in the windows on either side of the doors.
const WINDOWS = [["dayger", "kaylin"], ["tunnl_vision", "boardify"]];

export default function StorefrontHero({ onEnterStore }) {
  const rootRef = useRef(null);
  const cardRef = useRef(null);
  const sceneRef = useRef(null);
  const shadowRef = useRef(null);
	const hoverTlRef = useRef(null);
  const tlRef = useRef(null);
  const onEnterStoreRef = useRef(onEnterStore);
  const [isPlaying, setIsPlaying] = useState(false);

  // Keep the ref updated without causing effect re-runs
  useLayoutEffect(() => {
    onEnterStoreRef.current = onEnterStore;
  });

  useLayoutEffect(() => {
    // gsap.context keeps selectors scoped to this component
    const ctx = gsap.context(() => {  
			gsap.set(cardRef.current, { transformOrigin: "50% 50%" });
			gsap.set([cardRef.current, shadowRef.current, sceneRef.current], { willChange: "transform" });

			// Grows from the ground up: y cancels the half that would grow downward.
			hoverTlRef.current = gsap.timeline({ paused: true }).to(cardRef.current, {
				yPercent: -0.75,
				scale: 1.015,
				duration: 0.4,
				ease: "power1.out",
			});

			const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "power2.inOut" },
        onComplete: () => {
          setIsPlaying(false);
        },
      });

      // Initial state (in case you need to enforce anything)
      gsap.set("#DoorsLeft", { xPercent: 0 });
      gsap.set("#DoorsRight", { xPercent: 0 });

      // Step 1: doors slide open with premium easing
      tl.to(
        "#DoorsLeft",
        {
          xPercent: -85,
          duration: 2.2, // Slightly longer for smoother feel
          ease: "expo.out", // Premium easing - starts fast, ends smooth
        },
        0
      ).to(
        "#DoorsRight",
        {
          xPercent: 85,
          duration: 2.2,
          ease: "expo.out",
        },
        0
      );

      // Brighten interior / walls with smooth fade
      tl.to(
        "#WallLeft, #WallRight",
        {
          opacity: 0.9,
          duration: 0.8, // Longer, smoother fade
          ease: "power2.inOut",
        },
        0.2 // Start slightly after doors for natural flow
      );

      // Step 2: zoom card toward camera with premium easing
      // Start zoom slightly before doors fully open for smoother transition
      tl.to(
        cardRef.current,
        {
          scale: 3.0,
					yPercent: -4,
          opacity: 0,
          duration: 2.8, // Slightly longer for more immersive feel
          ease: "power2.in", // Smoother acceleration than power3
        },
        1.0 // Start earlier for better flow
      );

			// The street comes closer behind the doors
			tl.to(sceneRef.current, { scale: 1.5, duration: 2.8, ease: "power2.in" }, 1.0);
			tl.to(shadowRef.current, { opacity: 0, duration: 0.6 }, 1.0);

			tl.call(() => onEnterStoreRef.current?.(), [], 1.0); // Start transition when zoom begins

      tlRef.current = tl;
    }, rootRef);

    return () => ctx.revert();
  }, []); // Empty deps - effect only runs once on mount

  const handleClick = () => {
    if (isPlaying) return;
    setIsPlaying(true);
		hoverTlRef.current?.pause(); // keep current hover transforms
		tlRef.current?.invalidate().restart(); // recalc start values + play
  };

  return (
    <div className="street">
      <div className="street-scene" ref={sceneRef} aria-hidden="true">
        <div className="street-wall" />
        <div className="street-ground">
          <div className="street-words">
            <span>Los Angeles</span>
            <span>Open</span>
          </div>
        </div>
        {WINDOWS.map((boxes, i) => (
          <div key={i} className={`street-window street-window-${i ? "right" : "left"}`}>
            <div className="street-awning" />
            <div className="street-glass">
              {boxes.map((name) => (
                <img key={name} src={getStillUrl({ modelPath: `cereal_box_${name}.glb` }, "shelf")} alt="" draggable={false} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <button
        ref={rootRef}
        type="button"
        aria-label="Enter the store"
        onClick={handleClick}
        onMouseEnter={() => !isPlaying && hoverTlRef.current?.play()}
        onMouseLeave={() => !isPlaying && hoverTlRef.current?.reverse()}
        className="street-store"
      >
        <div ref={shadowRef} className="street-store-shadow" />
        <div ref={cardRef} className="relative">
          <StorefrontSvg className="w-full h-auto" />
        </div>
        <span className={`street-cue${isPlaying ? " street-cue-gone" : ""}`}>Come on in</span>
      </button>
    </div>
  );
}
