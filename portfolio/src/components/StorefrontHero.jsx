import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import StorefrontSvg from "../assets/Storefront.svg?react";
import { SpecialsSign, TrySign } from "./StoreSigns";
import { getStillUrl } from "../data/shelfFrames";
import { prefersReducedMotion } from "../utils/deviceDetection";
import { playSound } from "../utils/playSound";
import "./StorefrontHero.css";

// Boxes on show in the windows on either side of the doors.
const WINDOWS = [
  { Sign: SpecialsSign, boxes: ["dayger", "kaylin"] },
  { Sign: TrySign, boxes: ["tunnl_vision", "boardify"] },
];

const DOORS_SECONDS = 2.2;
const WALK_START = 0.9; // the walk begins while the doors are still sliding
const WALK_SECONDS = 3.7;
const DOOR_SLIDE = 0.85; // of a door's width
const DOOR_OUTLINE = 2;
const STORE_START_SCALE = 0.55; // how small the store inside looks from the street

/**
 * Walks from the street through the doors. The street is one picture that grows, and the
 * real store shows only in the gap between the doors (a clip on `store`) until that gap
 * is wider than the window.
 */
function createEntrance({ street, store, onDone }) {
  const [leftDoor, rightDoor, awning] = ["#DoorsLeft", "#DoorsRight", "#Awning"].map((id) => street.querySelector(id));
  const { innerWidth: width, innerHeight: height } = window;
  // Measured once, before anything moves. The doors meet in the middle of the window.
  const door = leftDoor.getBoundingClientRect();
  const top = Math.max(door.top, awning.getBoundingClientRect().bottom);

  // The point that stays still, so the gap reaches the top and bottom of the window together
  const focusY = (top * height) / (height - door.bottom + top);
  const lastZoom = 1.12 * Math.max(width / 2 / (DOOR_SLIDE * door.width), focusY / (focusY - top));
  const walk = { progress: 0 };

  const draw = () => {
    const zoom = lastZoom ** walk.progress; // an even walking speed
    gsap.set(street, { scale: zoom, transformOrigin: `50% ${focusY}px` });
    if (!store) return;

    // The store is further away, so it grows more slowly than the street
    const walked = (zoom - 1) / (lastZoom - 1);
    const scale = 1 - (1 - STORE_START_SCALE) * (1 - walked) ** 3;
    const slide = (Math.abs(gsap.getProperty(leftDoor, "xPercent")) / 100) * door.width;
    const halfGap = (slide - DOOR_OUTLINE) * zoom;
    const toStore = (value, focus) => focus + (value - focus) / scale;
    const gap = {
      top: toStore(focusY - (focusY - top) * zoom, focusY),
      right: width - toStore(width / 2 + halfGap, width / 2),
      bottom: height - toStore(focusY + (door.bottom - focusY) * zoom, focusY),
      left: toStore(width / 2 - halfGap, width / 2),
    };
    const clip = [gap.top, gap.right, gap.bottom, gap.left].map((inset) => `${Math.max(0, inset)}px`).join(" ");
    gsap.set(store, { scale, transformOrigin: `50% ${focusY}px`, clipPath: `inset(${clip})`, opacity: 1 });
  };

  return gsap.timeline({ onUpdate: draw, onComplete: onDone })
    .to(leftDoor, { xPercent: -100 * DOOR_SLIDE, duration: DOORS_SECONDS, ease: "expo.out" }, 0)
    .to(rightDoor, { xPercent: 100 * DOOR_SLIDE, duration: DOORS_SECONDS, ease: "expo.out" }, 0)
    .to(walk, { progress: 1, duration: WALK_SECONDS, ease: "sine.inOut" }, WALK_START);
}

/**
 * onEnter: called on the click. Returns false if the store can't open yet, or
 *   { store, onDone }, where `store` is the element to walk into, if there is one.
 */
export default function StorefrontHero({ onEnter }) {
  const streetRef = useRef(null);
  const cardRef = useRef(null);
  const hoverTlRef = useRef(null);
  const entranceRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useLayoutEffect(() => {
    // Grows from the ground up: y cancels the half that would grow downward.
    hoverTlRef.current = gsap.timeline({ paused: true }).to(cardRef.current, {
      yPercent: -0.75,
      scale: 1.015,
      duration: 0.4,
      ease: "power1.out",
    });
    return () => {
      hoverTlRef.current.kill();
      entranceRef.current?.kill();
    };
  }, []);

  const handleClick = () => {
    if (isPlaying) return;
    const entrance = onEnter();
    if (!entrance) return;
    const { store, onDone } = entrance;
    setIsPlaying(true);
    const isWalking = Boolean(store) && !prefersReducedMotion();
    playSound("enter", { isWalking });
    if (prefersReducedMotion() && store) {
      gsap.to(store, { opacity: 1, duration: 0.4, onComplete: onDone });
      return;
    }
    // Measure the doors without the hover growth, then let it ease back.
    const hovered = hoverTlRef.current.progress();
    hoverTlRef.current.pause(0);
    entranceRef.current = createEntrance({ street: streetRef.current, store, onDone });
    hoverTlRef.current.progress(hovered).reverse();
  };

  return (
    <div className="street">
      <div className="street-view" ref={streetRef}>
      <div aria-hidden="true">
        <div className="street-wall" />
        <div className="street-ground">
          <div className="street-words">
            <span>Los Angeles</span>
            <span>Open</span>
          </div>
        </div>
        {WINDOWS.map(({ Sign, boxes }, i) => (
          <div key={i} className={`street-window street-window-${i ? "right" : "left"}`}>
            <div className="street-awning" />
            <div className="street-glass">
              <Sign />
              {boxes.map((name) => (
                <img key={name} src={getStillUrl({ modelPath: `cereal_box_${name}.glb` }, "shelf")} alt="" draggable={false} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        aria-label="Enter the store"
        onClick={handleClick}
        onMouseEnter={() => !isPlaying && hoverTlRef.current?.play()}
        onMouseLeave={() => !isPlaying && hoverTlRef.current?.reverse()}
        className="street-store"
      >
        <div className="street-store-shadow" />
        <div ref={cardRef} className="relative">
          <StorefrontSvg className="w-full h-auto" />
        </div>
        <span className={`street-cue${isPlaying ? " street-cue-gone" : ""}`}>Come on in</span>
      </button>
      </div>
    </div>
  );
}
