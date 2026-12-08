import { useEffect, useRef } from 'react';

/**
 * High-precision 60/120fps animation frame hook using performance.now() delta time (ms).
 * Automatically clamps huge frame deltas (e.g., when switching browser tabs) to <= 50ms.
 */
export function useAnimationFrame(
  callback: (dtMs: number, elapsedMs: number) => void,
  active: boolean = true
) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    let startTime = performance.now();
    let lastTime = startTime;

    const tick = (now: number) => {
      const rawDt = now - lastTime;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 50);
      cbRef.current(dt, now - startTime);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active]);
}
