import { useCallback, useEffect, useRef, useState } from 'react';

const sameDeps = (a, b) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

export function useApi(fn, deps = []) {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const [prev, setPrev] = useState({ deps, tick });
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  });

  // Deps or reload changed: mark as loading during render (no setState inside an effect).
  if (prev.tick !== tick || !sameDeps(prev.deps, deps)) {
    setPrev({ deps, tick });
    setState((s) => ({ ...s, loading: true, error: null }));
  }

  useEffect(() => {
    let cancelled = false;
    fnRef
      .current()
      .then(({ data, meta }) => {
        if (!cancelled) setState({ data, meta, loading: false, error: null });
      })
      .catch((error) => {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error }));
      });
    return () => {
      cancelled = true;
    };
  }, [prev]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return { ...state, reload };
}
