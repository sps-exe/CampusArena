import { useEffect, useRef } from 'react';
import { calm } from '../lib/motion';

/** A number that counts to its new value. Screen readers only get the final one from the text around it. */
export default function Count({ value, delay = 0 }) {
  const box = useRef(null);
  const shown = useRef(value);
  useEffect(() => {
    const from = shown.current;
    const text = (n) => {
      if (!box.current) return; // the page changed in the middle of counting
      shown.current = n; box.current.textContent = n.toLocaleString();
    };
    if (from === value || calm()) return text(value);
    let frame;
    const start = performance.now() + delay;
    const tick = (now) => {
      const part = Math.min(1, Math.max(0, (now - start) / 600));
      text(Math.round(from + (value - from) * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, delay]);
  return <span ref={box}>{/* filled in by the effect */}</span>;
}
