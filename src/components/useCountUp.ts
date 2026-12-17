"use client";

import { useEffect, useState } from "react";
import { countUpValue } from "@/lib/count-up";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Counts from 0 up to `target` after `delayMs`, over `durationMs`. With reduced
 * motion it returns `target` straight away. Only used in components that render
 * after a tap (never on the server), so the first value can read matchMedia.
 */
export function useCountUp(target: number, durationMs = 1000, delayMs = 0): number {
  const [reduced] = useState(prefersReducedMotion);
  const [value, setValue] = useState(() => (reduced ? target : 0));

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const startAt = performance.now() + delayMs;
    const tick = (now: number) => {
      const next = countUpValue(target, now - startAt, durationMs);
      setValue(next);
      if (next < target || now < startAt) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, delayMs, reduced]);

  return reduced ? target : value;
}
