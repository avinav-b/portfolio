"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "@/components/icons";

// The page follows the system's light or dark setting. This button flips it. Picking the opposite of the system
// is remembered; flipping back to what the system wants forgets the choice, so the page follows the system again.
// Which icon shows is decided by css (the same selectors as the colours), so it is right before this script runs.
const DARK = "(prefers-color-scheme: dark)";

function effective(): "dark" | "light" {
  const set = document.documentElement.dataset.theme;
  if (set === "dark" || set === "light") return set;
  return matchMedia(DARK).matches ? "dark" : "light";
}

export default function ThemeToggle() {
  const [dark, setDark] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    setDark(effective() === "dark");
    const mq = matchMedia(DARK);
    const sync = () => setDark(effective() === "dark");
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const flip = () => {
    const next = effective() === "dark" ? "light" : "dark";
    const system = matchMedia(DARK).matches ? "dark" : "light";
    const root = document.documentElement;
    try {
      if (next === system) {
        delete root.dataset.theme;
        localStorage.removeItem("theme");
      } else {
        root.dataset.theme = next;
        localStorage.setItem("theme", next);
      }
    } catch {
      root.dataset.theme = next;
    }
    setDark(next === "dark");
  };

  return (
    <button type="button" className="theme-toggle" onClick={flip} aria-label="dark mode" aria-pressed={dark}>
      <MoonIcon className="icon theme-toggle__moon" />
      <SunIcon className="icon theme-toggle__sun" />
    </button>
  );
}
