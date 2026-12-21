import { useCallback, useEffect, useRef, useState } from 'react';

/** fn() => Promise<{data,error}>; interval (ms) verilirse sessiz yenileme yapar. */
export function useLoad(fn, deps = [], interval = 0) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const alive = useRef(true);

  const run = useCallback(async (silent) => {
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    const { data, error } = await fnRef.current();
    if (!alive.current) return;
    setState((s) => ({ data: error ? s.data : data, error, loading: false }));
  }, []);

  useEffect(() => {
    alive.current = true;
    run(false);
    let t;
    if (interval) t = setInterval(() => run(true), interval);
    return () => { alive.current = false; clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...state, reload: () => run(false) };
}
