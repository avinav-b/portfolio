"use client";

import { useEffect, useState } from "react";
import { GLASS } from "@/components/glass-scene";

// The projects page on wide screens with a mouse, where each project has a screen of its own:
//   - tells the floating droplets which project is in the middle of the screen, so they take its shape
//     (blob.ts, forms.ts); leaving the page, they turn back into droplets;
//   - marks that project active, and the others dim but stay in sight (globals.css), so it reads as a list you
//     scroll through, not a single page;
//   - an index of every project in the left margin, the current one lit, to see where you are and jump.
export default function ProjectForms({ items }: { items: { id: string; name: string }[] }) {
  const [on, setOn] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!matchMedia(GLASS).matches) return;
    setOn(true);
    const send = (form: string | null) => window.dispatchEvent(new CustomEvent("blob:form", { detail: form }));
    const list = document.querySelector<HTMLElement>(".entries--scenes");
    const entries = Array.from(document.querySelectorAll<HTMLElement>("[data-form]"));
    const inView = new Set<HTMLElement>();
    const pick = () => {
      // of those crossing the middle of the screen, the one nearest its centre
      let best: HTMLElement | null = null, bestD = Infinity;
      inView.forEach((el) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - innerHeight / 2);
        if (d < bestD) (best = el), (bestD = d);
      });
      const el = best as HTMLElement | null;
      entries.forEach((e) => e.toggleAttribute("data-active", e === el));
      list?.toggleAttribute("data-live", !!el);
      setActive(el?.id ?? null);
      send(el?.getAttribute("data-form") ?? null);
    };
    const io = new IntersectionObserver(
      (seen) => {
        for (const e of seen) {
          if (e.isIntersecting) inView.add(e.target as HTMLElement);
          else inView.delete(e.target as HTMLElement);
        }
        pick();
      },
      { rootMargin: "-30% 0px -30% 0px" }, // (the middle 40% of the screen)
    );
    entries.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      entries.forEach((e) => e.removeAttribute("data-active"));
      list?.removeAttribute("data-live");
      send(null);
    };
  }, []);

  if (!on) return null;
  const n = items.findIndex((p) => p.id === active);
  const pad = (k: number) => String(k).padStart(2, "0");
  return (
    <nav className="scenes-index rise" aria-label="projects" style={{ "--i": 3 } as React.CSSProperties}>
      <p className="scenes-index__count mono" aria-hidden="true">
        {n >= 0 ? pad(n + 1) : "··"} / {pad(items.length)}
      </p>
      <ol>
        {items.map((p, k) => (
          <li key={p.id}>
            <a
              href={`#${p.id}`}
              aria-current={p.id === active ? "true" : undefined}
              onClick={(e) => {
                const el = document.getElementById(p.id);
                if (!el) return;
                e.preventDefault();
                const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
                el.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
              }}
            >
              <span className="mono" aria-hidden="true">
                {pad(k + 1)}
              </span>
              {p.name}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
