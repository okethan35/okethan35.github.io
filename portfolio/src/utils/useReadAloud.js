import { useEffect, useState } from 'react';

const SPEED = 0.95;

/** Sentences with where they start. Some browsers stop in the middle of anything longer. */
const getSentences = (text) => [...text.matchAll(/[^.!?]+[.!?]*\s*/g)].map((match) => ({ text: match[0], at: match.index }));

/**
 * Reads a text out loud with the browser's own voice, after its title.
 * `at` is where in the text the voice is, or -1. Not every voice says.
 */
export function useReadAloud(title, text) {
  const voice = window.speechSynthesis;
  const [isReading, setIsReading] = useState(false);
  const [at, setAt] = useState(-1);

  useEffect(() => {
    if (!isReading) return undefined;
    let isCurrent = true; // canceled speech still sends events
    const say = (words, offset) => {
      const speech = new SpeechSynthesisUtterance(words);
      speech.lang = 'en-US';
      speech.rate = SPEED;
      speech.onboundary = (e) => {
        if (isCurrent && offset !== null && e.name !== 'sentence') setAt(offset + e.charIndex);
      };
      voice.speak(speech);
      return speech;
    };
    const stop = () => {
      if (!isCurrent) return;
      setAt(-1);
      setIsReading(false);
    };
    voice.cancel();
    const all = [say(title, null), ...getSentences(text).map((sentence) => say(sentence.text, sentence.at))];
    all.at(-1).onend = stop;
    all.forEach((speech) => { speech.onerror = stop; });
    return () => {
      isCurrent = false;
      voice.cancel();
    };
  }, [isReading, title, text, voice]);

  const toggle = () => {
    setAt(-1);
    setIsReading(!isReading);
  };
  return { canRead: Boolean(voice), isReading, at, toggle };
}
