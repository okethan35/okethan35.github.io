import { useEffect, useRef } from 'react';
import { useGlasses } from '../utils/glasses';
import { useReadAloud } from '../utils/useReadAloud';

/** A panel's text. With the reading glasses on, it can be read out loud, and shows where. */
export default function ReadableText({ title, text }) {
  const [hasGlasses] = useGlasses();
  const className = 'text-sm text-cereal-brown/90 leading-relaxed';
  if (!hasGlasses) return <p className={className}>{text}</p>;
  return <SpokenText title={title} text={text} className={className} />;
}

function SpokenText({ title, text, className }) {
  const { canRead, isReading, at, toggle } = useReadAloud(title, text);
  const wordRef = useRef(null);
  useEffect(() => { // small panels scroll along with the voice
    const word = wordRef.current;
    const panel = word?.closest('[data-panel-scroll]');
    if (!panel) return;
    const [inner, outer] = [word, panel].map((el) => el.getBoundingClientRect());
    panel.scrollBy({ top: inner.top + inner.height / 2 - outer.top - outer.height / 2, behavior: 'smooth' });
  }, [at]);
  const words = [...text.matchAll(/\S+\s*/g)];
  return (
    <>
      {canRead && (
        <button type="button" className="read-button" onClick={toggle}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            {isReading ? <path d="M1 1H11V11H1Z" /> : <path d="M2 0.5L11 6L2 11.5Z" />}
          </svg>
          {isReading ? 'Stop' : 'Read it to me'}
        </button>
      )}
      <p className={className}>
        {at < 0 ? text : words.map(({ 0: word, index }) => {
          const isNow = at >= index && at < index + word.length;
          return isNow ? <span key={index}><span ref={wordRef} className="word-now">{word.trimEnd()}</span> </span> : word;
        })}
      </p>
    </>
  );
}
