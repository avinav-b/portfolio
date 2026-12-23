"use client";

import { memo, useEffect, useRef } from "react";
import type { BlobMode } from "./blob";
import type { Form } from "./forms";
import { beat } from "./pace";

// The lavender liquid behind every page, on wide screens with a mouse (three.js, loaded only there). On home it is
// one form beside the glass terminal, which turns gently toward the cursor; on the other pages it has burst into
// small forms floating in the margins (on the projects page they take the shape of the project you are reading:
// "blob:form", from ProjectForms). It stays mounted across pages, so the burst and the merge are one motion.
// Phones, tablets and touch screens never load it.
export const GLASS = "(min-width: 900px) and (hover: hover) and (pointer: fine)";

// Current glare centre as 0..1 of the front glass face, read by genie.ts without touching DOM CSS variables.
let glarePosX = 0.5;
let glarePosY = 0.5;
export const getGlarePos = () => ({ x: glarePosX, y: glarePosY });

type Api = {
  setMode: (m: BlobMode, instant?: boolean) => void;
  setForm: (f: Form | null) => void;
  gatherAt: (w: { x: number; y: number } | null) => void;
  emerge: () => void;
  dock: (w: { x: number; y: number }) => void;
  dispose: () => void;
};

const GlassScene = memo(function GlassScene({ mode }: { mode: BlobMode }) {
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
      // three.js starts downloading at once, but the scene is only built once the page has loaded and drawn, so
      // the words show and the links answer first; the liquid fades in after (blob.ts)
      const loading = import("./blob");
      const mount = () =>
        loading
          .then((m) => {
            if (!alive) return;
            api.current = m.mountBlobs(el, modeRef.current);
            api.current.setForm(form);
          })
          .catch(() => {}); // no WebGL: the pages still work on the plain ground
      // (once the browser reports the page's first paint: it is on screen, so the liquid's setup can't hold it
      // back; within two seconds regardless)
      let started = false;
      const go = () => {
        if (started) return;
        started = true;
        po?.disconnect();
        window.requestIdleCallback ? window.requestIdleCallback(mount, { timeout: 300 }) : setTimeout(mount, 0);
      };
      let po: PerformanceObserver | null = null;
      if (performance.getEntriesByName("first-contentful-paint").length) go();
      else {
        try {
          po = new PerformanceObserver((l) => {
            if (l.getEntriesByName("first-contentful-paint").length) go();
          });
          po.observe({ type: "paint", buffered: true });
        } catch {}
        setTimeout(go, 2000);
      }
      // a transition can start the burst or the merge before the route changes
      // (hired: it pops for joy where it stands, and gathers itself together again; terminal.tsx)
      let cheer = 0;
      const onCheer = () => {
        if (cheer) return;
        api.current?.setMode("burst");
        cheer = window.setTimeout(() => {
          cheer = 0;
          api.current?.setMode("one");
        }, 2200);
      };
      // a transition starting meanwhile finds it whole
      const calm = () => {
        if (!cheer) return;
        clearTimeout(cheer);
        cheer = 0;
        api.current?.setMode("one", true);
      };
      addEventListener("blob:cheer", onCheer);
      const onMode = (e: Event) => {
        calm();
        const m = (e as CustomEvent<BlobMode>).detail;
        api.current?.setMode(m);
        // (the stage's look follows at once, not when the route changes: on the way home the liquid gathering at
        // the dock is at full strength straight away)
        el.dataset.mode = m;
      };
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
      const onDock = (e: Event) => {
        calm();
        api.current?.dock((e as CustomEvent<{ x: number; y: number }>).detail);
      };
      addEventListener("blob:dock", onDock);
      addEventListener("blob:mode", onMode);

      // The home terminal rests a few degrees from flat and turns a little toward the cursor; while the pointer is
      // over the window itself (reading, choosing) it eases flat and level, so the words aren't tilted or moving
      // while you read them. It doesn't bob.
      let tx = 0,
        ty = 0,
        x = 0,
        y = 0,
        raf = 0;
      let slab: HTMLElement | null = null,
        front: HTMLElement | null = null,
        glare: HTMLElement | null = null;
      let frontW = 680,
        frontH = 760;
      let lastRx = 1.5,
        lastRy = -3.5,
        lastGx = 0,
        lastGy = 0;
      let looked = -1e9;
      let over = false, flat = 0; // pointer over the window; how flat it has eased (0..1)
      const measureFront = () => {
        if (!front?.isConnected) return;
        frontW = front.offsetWidth || 680;
        frontH = front.offsetHeight || 760;
      };
      const set = (t: number) => {
        // find the terminal again after a page change (only home has one: elsewhere, look a few times a second)
        if (!slab?.isConnected && t - looked > 150) {
          looked = t;
          slab = document.querySelector<HTMLElement>("[data-glass]");
          front = slab?.querySelector<HTMLElement>(".glass__front") ?? null;
          glare = slab?.querySelector<HTMLElement>(".glass__glare") ?? null;
          if (slab) {
            measureFront();
            // fresh slab matches globals.css resting transform and centered glare
            lastRx = 1.5;
            lastRy = -3.5;
            lastGx = 0;
            lastGy = 0;
          }
        }
        if (!slab?.isConnected || !glare) return;
        // leaving: it holds still where it is while its window pours out of it and its edges fade
        if (slab.dataset.focus !== undefined) return;
        // arriving: it holds its resting pose (the one the window is pouring out into), then eases from there
        // toward the cursor and back into its float, rather than jumping
        if (slab.dataset.arriving !== undefined) {
          x = y = flat = 0;
          glarePosX = 0.5;
          glarePosY = 0.5;
          return;
        }
        const targetFlat = over ? 1 : 0;
        if (Math.abs(targetFlat - flat) < 1e-4) flat = targetFlat;
        else flat += (targetFlat - flat) * (1 - Math.exp(-dt * 6));
        // only touch style properties when rounded values actually change: zero style recalc/paint at rest,
        // and the glare moves via GPU-composited translate3d instead of repainting radial-gradient
        const k = 1 - flat;
        const rx = Math.round((1.5 - y * 4) * k * 100) / 100;
        const ry = Math.round((-3.5 + x * 8) * k * 100) / 100;
        if (rx !== lastRx || ry !== lastRy) {
          lastRx = rx;
          lastRy = ry;
          slab.style.transform = `perspective(1600px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        }
        glarePosX = x + 0.5;
        glarePosY = y + 0.5;
        const gx = Math.round(x * frontW * 10) / 10;
        const gy = Math.round(y * frontH * 10) / 10;
        if (gx !== lastGx || gy !== lastGy) {
          lastGx = gx;
          lastGy = gy;
          glare.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
        }
      };
      const move = (e: PointerEvent) => {
        tx = e.clientX / innerWidth - 0.5;
        ty = e.clientY / innerHeight - 0.5;
        over = !!(e.target as Element | null)?.closest?.(".glass__front");
      };
      let last = performance.now(), dt = 0;
      const tick = (t: number) => {
        raf = requestAnimationFrame(tick);
        if (!beat(t)) return; // (on the liquid's frames: pace.ts)
        dt = Math.min((t - last) / 1000, 0.1);
        last = t;
        // eases toward the cursor at the same speed whatever the frame rate
        const k = 1 - Math.exp(-dt * 4.4);
        if (Math.abs(tx - x) < 1e-4) x = tx;
        else x += (tx - x) * k;
        if (Math.abs(ty - y) < 1e-4) y = ty;
        else y += (ty - y) * k;
        set(t);
      };
      if (still) set(0);
      else {
        addEventListener("pointermove", move, { passive: true });
        addEventListener("resize", measureFront, { passive: true });
        raf = requestAnimationFrame(tick);
      }
      return () => {
        alive = false;
        clearTimeout(cheer);
        removeEventListener("blob:cheer", onCheer);
        api.current?.dispose();
        api.current = null;
        cancelAnimationFrame(raf);
        removeEventListener("pointermove", move);
        removeEventListener("resize", measureFront);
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
});

export default GlassScene;
