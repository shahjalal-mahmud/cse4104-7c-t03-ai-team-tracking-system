import { useEffect, useRef } from 'react';

// Calls fn every intervalMs. shouldStop: boolean, or a function checked before each tick.
export function usePolling(fn, intervalMs, shouldStop = false) {
  const fnRef = useRef(fn);
  const stopRef = useRef(shouldStop);
  const stopped = shouldStop === true;

  useEffect(() => {
    fnRef.current = fn;
    stopRef.current = shouldStop;
  });

  useEffect(() => {
    if (!intervalMs || stopped) return undefined;
    const id = setInterval(() => {
      const stop = typeof stopRef.current === 'function' ? stopRef.current() : stopRef.current;
      if (stop) {
        clearInterval(id);
        return;
      }
      Promise.resolve(fnRef.current()).catch(() => {});
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, stopped]);
}
