import { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { getStillUrl } from '../data/shelfFrames';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { isTouchScreen } from '../utils/windowShape';

const EDGE = 12; // px it keeps from the sides of the window
const SHOWN = 4;
const WHEELS = [64, 158];
const WHEEL_PX = 260; // the store slides this far while a wheel turns once
const LEAN = 0.28;    // degrees for every px the store moved in a frame
const MAX_LEAN = 9;

/**
 * The shopping cart, with what the visitor has picked up so far. Pushing it walks (see
 * usePushing), and products can be thrown in (see useTossing). Until the first push it says
 * what it is for. `ref` gets what those two need.
 */
export default function Cart({ ref, bag, isHere, isFirst, onCheckout }) {
  const [isNew, setIsNew] = useState(true);
  const cartRef = useRef(null);
  const frameRef = useRef(null);
  const loadRef = useRef(null);
  const motion = useRef({ x: null, side: 1 });

  useLayoutEffect(() => {
    const parts = [cartRef.current, frameRef.current, loadRef.current];
    return () => gsap.killTweensOf(parts);
  }, []);

  useImperativeHandle(ref, () => ({
    /** `x` is how far the store has slid. */
    roll(x) {
      const last = motion.current.x ?? x;
      motion.current.x = x;
      const moved = last - x; // above 0: walking to the right
      if (!moved) return;
      cartRef.current.style.setProperty('--turn', `${(-360 * x) / WHEEL_PX}deg`);
      if (prefersReducedMotion()) return;
      const side = Math.sign(moved);
      if (side !== motion.current.side && Math.abs(moved) > 2) {
        motion.current.side = side;
        gsap.to(frameRef.current, { '--side': side, duration: 0.25, ease: 'power2.inOut', overwrite: true });
      }
      const lean = Math.max(-MAX_LEAN, Math.min(MAX_LEAN, -moved * LEAN));
      gsap.timeline({ overwrite: true })
        .to(cartRef.current, { x: -lean * 5, rotation: -lean * 0.25, duration: 0.25, ease: 'power2.out', overwrite: true })
        .to(loadRef.current, { rotation: lean, duration: 0.25, ease: 'power2.out', overwrite: true }, 0)
        .to([cartRef.current, loadRef.current], { x: 0, rotation: 0, scaleX: 1, scaleY: 1, duration: 1.3, ease: 'elastic.out(1, 0.35)' }, 0.25);
    },
    /** It goes along with the hand that pushes it, and rolls back after that (null). */
    follow(px) {
      const cart = cartRef.current.parentElement;
      if (px === null) {
        if (!cart.hasAttribute('data-pushed')) return; // the store was dragged, not the cart
        cart.removeAttribute('data-pushed');
        cart.style.setProperty('--push', '0px');
        cart.reach = null;
        setIsNew(false);
        return;
      }
      cart.setAttribute('data-pushed', '');
      if (!cart.reach) {
        const { left, right } = cartRef.current.getBoundingClientRect();
        cart.reach = [EDGE - left, window.innerWidth - EDGE - right];
      }
      cart.style.setProperty('--push', `${Math.max(cart.reach[0], Math.min(cart.reach[1], px))}px`);
    },
    /** Where things go in, and how big they are in there, or null while there is no cart. */
    getMouth(item) {
      const { left, top, width, height } = cartRef.current.getBoundingClientRect();
      return isHere && width ? { x: left + width * 0.55, y: top + height * 0.12, width, size: (width * 0.48) / item.width } : null;
    },
    /** It grows a little while the visitor holds something for it. */
    hold(isHolding) { cartRef.current.parentElement.toggleAttribute('data-ready', isHolding); },
    /** Something landed in it, from one side. */
    bounce(speed) {
      if (prefersReducedMotion()) return;
      gsap.timeline()
        .to(cartRef.current, { scaleY: 0.86, scaleX: 1.07, x: Math.sign(speed) * 12, duration: 0.09, ease: 'power2.out', overwrite: true })
        .to(cartRef.current, { scaleY: 1, scaleX: 1, x: 0, rotation: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
    },
  }), [isHere]);

  // A click doesn't push, so it shows how
  const nudge = () => {
    setIsNew(true);
    if (prefersReducedMotion()) return;
    gsap.timeline().to(cartRef.current, { x: 26, duration: 0.22, ease: 'power2.out', overwrite: true }).to(cartRef.current, { x: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
  };
  const tap = isTouchScreen() ? 'Tap' : 'Click';
  return (
    <div className={`cart${isHere ? '' : ' cart-away'}${isNew ? ' cart-new' : ''}`} inert={!isHere}>
      <div className="cart-body" ref={cartRef} onClick={nudge} title="Push me" aria-hidden="true">
        {!isFirst && <span className="cart-arrow cart-arrow-left">←</span>}
        <span className="cart-arrow cart-arrow-right">→</span>
        <div className="cart-shadow" />
        <div className="cart-frame" ref={frameRef}>
          <svg viewBox="0 0 220 160"><path d="M56 42H196L178 102H70Z" fill="#8E241D" stroke="#2B1B17" strokeWidth="5" strokeLinejoin="round" /></svg>
        </div>
        <div className="cart-load" ref={loadRef}>
          {bag.slice(-SHOWN).map((product) => (
            <img key={product.id} className={product.modelPath ? undefined : 'cart-rack'} src={product.modelPath ? getStillUrl(product, 'shelf') : product.previewImage} alt="" draggable={false} />
          ))}
        </div>
        <div className="cart-frame cart-front">
          <svg viewBox="0 0 220 160" fill="none" stroke="#2B1B17" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M70 102L58 128H172M178 102L166 128" />
            <path d="M52 42L26 24H12" strokeWidth="13" /><path d="M52 42L26 24" stroke="#DCE6E6" strokeWidth="5" /><path d="M27 24H12" stroke="#F4C542" strokeWidth="6" />
            <path d="M52 58H198L184 106H66Z" fill="#F0544F" fillOpacity="0.82" />
            <path d="M58 74H193M62 90H188M84 60L90 104M108 60L111 104M132 60L131 104M156 60L151 104M178 60L170 104" stroke="#8E241D" strokeWidth="3" />
            <path d="M48 46H202" strokeWidth="13" /><path d="M48 46H202" stroke="#F4C542" strokeWidth="5" />
            {WHEELS.map((x) => (
              <g key={x} className="cart-wheel" style={{ transformOrigin: `${x}px 141px` }}>
                <circle cx={x} cy="141" r="13" fill="#4A3A35" /><path d={`M${x} 132V150M${x - 9} 141H${x + 9}`} stroke="#FFF5E0" strokeWidth="3" />
              </g>
            ))}
          </svg>
        </div>
      </div>
      {bag.length > 0
        ? <button type="button" className="cart-label" onClick={onCheckout}>{bag.length} in your cart<span> · Check out</span></button>
        : <p className="cart-label">{isNew ? `Push the cart to walk, or ${tap.toLowerCase()} a product` : `${tap} a product, or throw it in`}</p>}
    </div>
  );
}
