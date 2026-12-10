"use client";

import { formatEUR } from "@trimestra/core";
import { useEffect, useState } from "react";

/** Animates a cents amount from 0 to the target; skips if prefers-reduced-motion. */
export function CountUp({ cents }: { cents: number }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      /* ignore */
    }

    if (reduced) {
      const frame = requestAnimationFrame(() => setValue(cents));
      return () => cancelAnimationFrame(frame);
    }

    const t0 = Date.now();
    const id = window.setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / 900);
      const e = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(cents * e));
      if (p >= 1) window.clearInterval(id);
    }, 30);

    return () => window.clearInterval(id);
  }, [cents]);

  return <>{formatEUR(value)}</>;
}
