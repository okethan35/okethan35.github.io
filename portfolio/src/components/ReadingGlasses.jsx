import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { useGlasses } from '../utils/glasses';
import { playSound } from '../utils/playSound';
import { isTouchScreen } from '../utils/windowShape';
import './ReadingGlasses.css';

const NOTE_MS = 3800;

const Glasses = ({ ref, ...props }) => (
  <svg ref={ref} viewBox="0 0 60 30" fill="none" stroke="#2B1B17" strokeWidth="4.5" strokeLinecap="round" aria-hidden="true" {...props}>
    <circle cx="15" cy="16" r="11" fill="rgba(103, 199, 194, 0.55)" />
    <circle cx="45" cy="16" r="11" fill="rgba(103, 199, 194, 0.55)" />
    <path d="M26 14Q30 10 34 14M4.5 12L2 6M55.5 12L58 6" />
  </svg>
);

/** Puts the reading glasses on and off. The choice is remembered. */
export default function ReadingGlasses() {
  const [isOn, setOn] = useGlasses();
  const [note, setNote] = useState('');
  const [isFlying, setIsFlying] = useState(false);
  const buttonRef = useRef(null);
  const flyRef = useRef(null);

  const toggle = () => {
    playSound('tap');
    setOn(!isOn);
    const isReading = Boolean(document.querySelector('.panel'));
    const hint = isReading ? '' : ` ${isTouchScreen() ? 'Tap' : 'Click'} a product to read about it.`;
    setNote(isOn ? 'Dyslexic mode off' : `Dyslexic mode on.${hint}`);
    setIsFlying(!isOn && !prefersReducedMotion());
  };

  useEffect(() => {
    if (!note) return undefined;
    const timer = setTimeout(() => setNote(''), NOTE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  // They come up to your eyes, until you look through them
  useEffect(() => {
    if (!isFlying) return undefined;
    const { left, top, width, height } = buttonRef.current.getBoundingClientRect();
    const tween = gsap.timeline({ onComplete: () => setIsFlying(false) })
      .from(flyRef.current, { x: left + width / 2 - window.innerWidth / 2, y: top + height / 2 - window.innerHeight / 2, scale: 0.12, duration: 0.4, ease: 'power2.out' })
      .to(flyRef.current, { scale: Math.max(4, window.innerWidth / 130), opacity: 0, duration: 0.45, ease: 'power2.in' });
    return () => tween.kill();
  }, [isFlying]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label="Reading glasses"
        aria-pressed={isOn}
        title={isOn ? 'Turn dyslexic mode off' : 'Dyslexic mode: an easier font, read out loud'}
        className="glasses-button fixed z-[75] grid place-items-center bg-cereal-cream border-2 border-cereal-brown rounded-lg shadow-[3px_3px_0_#2B1B17] cursor-pointer hover:-translate-y-px transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cereal-brown"
      >
        <Glasses width="28" height="14" />
      </button>
      <div role="status">{note && <p className="glasses-note">{note}</p>}</div>
      {isFlying && <Glasses ref={flyRef} className="glasses-fly" />}
    </>
  );
}
