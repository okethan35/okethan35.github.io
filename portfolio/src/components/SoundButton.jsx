import { playSound, useMuted } from '../utils/playSound';

/** Turns the store's sounds on and off. The choice is remembered. */
export default function SoundButton() {
  const [isMuted, setMuted] = useMuted();
  const toggle = () => {
    setMuted(!isMuted);
    playSound('tap'); // silent when it was just muted
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Sound"
      aria-pressed={!isMuted}
      title={isMuted ? 'Turn sound on' : 'Turn sound off'}
      className="fixed top-5 right-5 z-[75] grid place-items-center w-10 h-10 bg-cereal-cream text-cereal-brown border-2 border-cereal-brown rounded-lg shadow-[3px_3px_0_#2B1B17] cursor-pointer hover:-translate-y-px transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cereal-brown"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5V14.5H7.5L12 18.5V5.5L7.5 9.5Z" fill="currentColor" />
        {isMuted ? <path d="M16 9.5L21 14.5M21 9.5L16 14.5" /> : <path d="M15.5 9Q17.5 12 15.5 15M18.5 6.5Q22 12 18.5 17.5" />}
      </svg>
    </button>
  );
}
