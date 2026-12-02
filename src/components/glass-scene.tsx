"use client";

import { useEffect, useRef } from "react";
import type { BlobMode } from "./blob";
import type { Form } from "./forms";
import { beat } from "./pace";

// The lavender liquid behind every page, on wide screens with a mouse (three.js, loaded only there). On home it is
// one form beside the glass terminal, which turns gently toward the cursor; on the other pages it has burst into
// small forms floating in the margins (on the projects page they take the shape of the project you are reading:
// "blob:form", from ProjectForms). It stays mounted across pages, so the burst and the merge are one motion.
// Phones, tablets and touch screens never load it.
export const GLASS = "(min-width: 900px) and (hover: hover) and (pointer: fine)";

type Api = {
  setMode: (m: BlobMode, instant?: boolean) => void;
  setForm: (f: Form | null) => void;
  gatherAt: (w: { x: number; y: number } | null) => void;
  emerge: () => void;
  dock: (w: { x: number; y: number }) => void;
  dispose: () => void;
};

export default function GlassScene({ mode }: { mode: BlobMode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    const mq = matchMedia(GLASS);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let teardown = () => {};

    const start = () => {
      const el = stageRef.current;
      if (!el) return () => {};
      let alive = true;
      import("./blob")
        .then((m) => {
          if (!alive) return;
          api.current = m.mountBlobs(el, modeRef.current);
          api.current.setForm(form);
        })
        .catch(() => {}); // no WebGL: the pages still work on the plain ground
      // a transition can start the burst or the merge before the route changes
      const onMode = (e: Event) => api.current?.setMode((e as CustomEvent<BlobMode>).detail);
      // the shape asked for, kept for when the scene has loaded
      let form: Form | null = null;
      const onForm = (e: Event) => {
        form = (e as CustomEvent<Form | null>).detail;
        api.current?.setForm(form);
      };
      addEventListener("blob:form", onForm);
      const onGather = (e: Event) => api.current?.gatherAt((e as CustomEvent<{ x: number; y: number } | null>).detail);
      addEventListener("blob:gather", onGather);
      const onEmerge = () => api.current?.emerge();
      addEventListener("blob:emerge", onEmerge);
      const onDock = (e: Event) => api.current?.dock((e as CustomEvent<{ x: number; y: number }>).detail);
      addEventListener("blob:dock", onDock);
      addEventListener("blob:mode", onMode);

      // the home terminal rests nearly flat and turns a few degrees toward the cursor
      let tx = 0,
        ty = 0,
        x = 0,
        y = 0,
        raf = 0;
      let slab: HTMLElement | null = null,
        glare: HTMLElement | null = null;
      let looked = -1e9;
      let settle = 1; // how much of its float it has, easing back in after it arrives
      const set = (t: number) => {
        // find the terminal again after a page change (only home has one: elsewhere, look a few times a second)
        if (!slab?.isConnected && t - looked > 150) {
          looked = t;
          slab = document.querySelector<HTMLElement>("[data-glass]");
          glare = slab?.querySelector<HTMLElement>(".glass__glare") ?? null;
        }
        if (!slab?.isConnected || !glare) return;
        // leaving: it holds still where it is while its window pours out of it and its edges fade
        if (slab.dataset.focus !== undefined) return;
        // arriving: it holds its resting pose (the one the window is pouring out into), then eases from there
        // toward the cursor and back into its float, rather than jumping
        if (slab.dataset.arriving !== undefined) {
          x = y = settle = 0;
          return;
        }
        settle += (1 - settle) * (1 - Math.exp(-dt * 2.4));
        // its transform, set directly (not as css variables, which every element inside would inherit and be
        // restyled for, every frame); the glare's place, on the glare alone
        const rx = 3 - y * 9, ry = -7 + x * 16, fy = still ? 0 : Math.sin(t / 1400) * 8 * settle;
        slab.style.transform = `perspective(1600px) translateY(${fy.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        glare.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
        glare.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
      };
      const move = (e: PointerEvent) => {
        tx = e.clientX / innerWidth - 0.5;
        ty = e.clientY / innerHeight - 0.5;
      };
      let last = performance.now(), dt = 0;
      const tick = (t: number) => {
        raf = requestAnimationFrame(tick);
        if (!beat(t)) return; // (on the liquid's frames: pace.ts)
        dt = Math.min((t - last) / 1000, 0.1);
        last = t;
        // eases toward the cursor at the same speed whatever the frame rate
        const k = 1 - Math.exp(-dt * 4.4);
        x += (tx - x) * k;
        y += (ty - y) * k;
        set(t);
      };
      if (still) set(0);
      else {
        addEventListener("pointermove", move);
        raf = requestAnimationFrame(tick);
      }
      return () => {
        alive = false;
        api.current?.dispose();
        api.current = null;
        cancelAnimationFrame(raf);
        removeEventListener("pointermove", move);
        removeEventListener("blob:mode", onMode);
        removeEventListener("blob:dock", onDock);
        removeEventListener("blob:form", onForm);
        removeEventListener("blob:gather", onGather);
        removeEventListener("blob:emerge", onEmerge);
      };
    };

    const sync = () => {
      teardown();
      teardown = mq.matches ? start() : () => {};
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      teardown();
    };
  }, []);

  // the route decides the resting mode (browser back and forward included)
  useEffect(() => {
    api.current?.setMode(mode);
  }, [mode]);

  return <div ref={stageRef} className="glass-stage" data-mode={mode} aria-hidden="true" />;
}
