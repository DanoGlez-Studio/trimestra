"use client";

import { useEffect } from "react";

/** Marketing pages always render with light theme tokens. */
export function ForceLightTheme() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    root.dataset.theme = "light";
    return () => {
      if (previous) root.dataset.theme = previous;
      else delete root.dataset.theme;
    };
  }, []);

  return null;
}
