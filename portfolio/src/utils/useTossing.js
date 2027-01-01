import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from './deviceDetection';
import { playSound } from './playSound';

const GRAVITY = 3000;     // px/s²
const MAX_SPEED = 2600;   // px/s
const LOB = 520;          // a throw into the cart goes up at least this fast
const REACH = 1.2;        // cart widths a throw can miss by and still go in
const CLEARANCE = 90;    // and comes over the rim by this much
const FLOOR_PX = 46;      // from the bottom of the window to where things land
const BACK_PX = 50;       // let go this near its place, it goes back
const TILT = 0.014;       // degrees for every px/s it is carried at
const MAX_TILT = 24;

const clamp = (value, most) => Math.max(-most, Math.min(most, value));

/** Speeds that put a thrown item in the cart, or null if it was thrown somewhere else. */
function aim({ x, y, vx, vy }, mouth) {
  const climb = Math.max(0, y - mouth.y + CLEARANCE);
  const up = Math.min(vy, -Math.sqrt(2 * GRAVITY * climb), Math.abs(vx) > 300 ? -LOB : Infinity);
  const seconds = (-up + Math.sqrt(up ** 2 + 2 * GRAVITY * (mouth.y - y))) / GRAVITY;
  const [from, to] = [x, x + vx * seconds].sort((a, b) => a - b);
  const miss = Math.max(from - mouth.x, mouth.x - to, 0); // too far is as good as on the spot
  const isClose = miss < REACH * mouth.width;
  return isClose ? { vx: (mouth.x - x) / seconds, vy: up } : null;
}

/**
 * Products that the visitor picks up off the shelf and throws in the cart. A copy of the
 * picture flies, and the one on the shelf is hidden until it is restocked.
 *
 * @param layerRef where the copies go
 * @param cartRef the Cart's `getMouth` and `hold`
 * @param onCatch gets the product that landed in the cart
 */
export function useTossing(layerRef, cartRef, onCatch) {
  const carried = useRef(null);
  const out = useRef(new Map()); // what is off the shelf, by product id

  useLayoutEffect(() => {
    const items = out.current;
    return () => items.forEach((item) => item.remove());
  }, []);

  /** Puts the picture back on the shelf, as if the next one in line moved up. */
  const restock = (item, isNew) => {
    item.remove();
    gsap.fromTo(item.picture, { opacity: isNew ? 0 : 1 }, { opacity: 1, duration: isNew ? 0.35 : 0, delay: isNew ? 0.25 : 0, overwrite: true });
  };

  const goBack = (item) => {
    const from = { x: item.x, y: item.y, tilt: item.tilt % 360 };
    const way = { at: 0 };
    item.stop = () => gsap.killTweensOf(way);
    gsap.to(way, {
      at: 1,
      duration: prefersReducedMotion() ? 0 : 0.4,
      ease: 'power2.inOut',
      onUpdate: () => { // the shelf may be moving
        const place = item.getPlace();
        item.x = from.x + (place.x - from.x) * way.at;
        item.y = from.y + (place.y - from.y) * way.at;
        item.tilt = from.tilt * (1 - way.at);
        item.size = 1;
        item.show();
      },
      onComplete: () => {
        playSound('putBack');
        restock(item, false);
      },
    });
  };

  const land = (item) => {
    restock(item, true);
    cartRef.current.hold(false);
    cartRef.current.bounce(item.vx);
    playSound('caught');
    onCatch(item.product);
  };

  const fly = (item, mouth) => {
    const target = mouth && { ...mouth, tilt: item.tilt + Math.sign(item.vx || 1) * (Math.abs(mouth.x - item.x) > 260 ? 360 : 12) };
    const seconds = target && (-item.vy + Math.sqrt(item.vy ** 2 + 2 * GRAVITY * (target.y - item.y))) / GRAVITY;
    const start = { tilt: item.tilt, size: item.size };
    const spin = clamp(item.vx * 0.25, 300);
    let time = 0;
    let hasBounced = false;
    const step = (_, ms) => {
      const dt = Math.min(0.034, ms / 1000);
      time += dt;
      item.vy += GRAVITY * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      if (target) {
        const part = Math.min(1, time / seconds);
        item.tilt = start.tilt + (target.tilt - start.tilt) * part;
        item.size = start.size + (target.size - start.size) * part;
        if (part === 1) {
          item.stop();
          land(item);
          return;
        }
      } else {
        item.tilt += spin * (hasBounced ? 0.3 : 1) * dt;
        const edge = item.width / 2;
        if ((item.x < edge && item.vx < 0) || (item.x > window.innerWidth - edge && item.vx > 0)) item.vx *= -0.5;
        const floor = window.innerHeight - FLOOR_PX - item.height / 2;
        if (item.y > floor && item.vy > 0) {
          item.y = floor;
          playSound('putBack');
          if (hasBounced) { // missed
            item.stop();
            goBack(item);
            return;
          }
          hasBounced = true;
          item.vy *= -0.38;
          item.vx *= 0.5;
        }
      }
      item.show();
    };
    item.stop = () => gsap.ticker.remove(step);
    gsap.ticker.add(step);
  };

  return {
    isOut: (product) => out.current.has(product.id),

    /** Takes a product off the shelf. `el` is its place there. */
    lift(product, el, x, y) {
      const image = el.querySelector('img');
      const picture = el.querySelector('.shelf-picture');
      if (!image || out.current.has(product.id) || !cartRef.current.getMouth({ width: 1 })) return false;
      const getPlace = () => {
        const { left, top, width, height } = image.getBoundingClientRect();
        return { x: left + width / 2, y: top + height / 2, width, height };
      };
      const place = getPlace();
      const copy = image.cloneNode();
      copy.className = 'tossed';
      copy.removeAttribute('style');
      Object.assign(copy.style, { width: `${place.width}px`, height: `${place.height}px`, left: `${-place.width / 2}px`, top: `${-place.height / 2}px` });
      layerRef.current.append(copy);
      const item = {
        ...place, product, picture, getPlace, tilt: 0, size: 1, vx: 0, vy: 0, offset: { x: place.x - x, y: place.y - y }, stop() {},
        show() { copy.style.transform = `translate(${this.x}px, ${this.y}px) rotate(${this.tilt}deg) scale(${this.size})`; },
        remove() {
          this.stop();
          copy.remove();
          out.current.delete(product.id);
        },
      };
      item.show();
      gsap.set(picture, { opacity: 0, overwrite: true });
      out.current.set(product.id, item);
      carried.current = { item, lastX: x, sway: 0 };
      // It leans into the way it goes, and hangs straight when it stops
      const swing = (_, ms) => {
        const { lastX, sway } = carried.current;
        const speed = (1000 * (item.x - lastX)) / Math.max(8, ms);
        carried.current.lastX = item.x;
        carried.current.sway = sway + (clamp(speed * TILT, MAX_TILT) - sway) * 0.18;
        item.tilt = prefersReducedMotion() ? 0 : carried.current.sway;
        item.size += (1.1 - item.size) * 0.2;
        item.show();
      };
      carried.current.lastX = item.x;
      item.stop = () => gsap.ticker.remove(swing);
      gsap.ticker.add(swing);
      cartRef.current.hold(true);
      playSound('pickUp');
      return true;
    },

    carry(x, y) {
      const { item } = carried.current;
      item.x = x + item.offset.x;
      item.y = y + item.offset.y;
    },

    /** Lets go at a speed in px/s. */
    toss(vx, vy) {
      const { item } = carried.current;
      carried.current = null;
      item.stop();
      cartRef.current.hold(false);
      item.vx = clamp(vx, MAX_SPEED);
      item.vy = clamp(vy, MAX_SPEED);
      const place = item.getPlace();
      const isSlow = Math.hypot(vx, vy) < 250;
      const mouth = cartRef.current.getMouth(item);
      const help = mouth && aim(item, mouth);
      if (isSlow && Math.hypot(item.x - place.x, item.y - place.y) < BACK_PX) goBack(item);
      else if (prefersReducedMotion()) (help ? land : goBack)(item);
      else {
        Object.assign(item, help);
        if (!isSlow) playSound('turn');
        fly(item, help && mouth);
      }
    },
  };
}
