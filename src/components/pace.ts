// How often the moving parts (the liquid's canvas, blob.ts; the terminal's tilt, glass-scene.tsx) update.
//
// While active (initial load, pointer/scroll/key activity, or any transition) both parts run on every native
// animation frame (120 Hz on ProMotion screens, 60 Hz on standard screens), staying locked with CSS transitions
// and the genie canvas. Once nothing has happened for a few seconds, they settle to 30 fps at rest. Both parts
// share `beat`, so the glass over the canvas is redrawn once per frame, not twice.
const TARGET_ACTIVE = 1000 / 60;
const AT_REST = 1000 / 30;
const REST_AFTER = 2500; // ms of nothing happening

let lastActive = typeof performance !== "undefined" ? performance.now() : 0;
export const nudge = (holdMs = 0) => {
  const next = performance.now() + holdMs;
  if (next > lastActive) lastActive = next;
};
if (typeof window !== "undefined") {
  const touch = () => nudge();
  for (const e of ["pointermove", "pointerdown", "wheel", "scroll", "keydown", "touchmove"])
    addEventListener(e, touch, { passive: true, capture: true });
}

// whether nothing (pointer, scroll, key, transition) has happened for this long: for work that would be felt if
// it landed mid-gesture, like the transitions' pictures (genie.ts, page-genie.ts)
export const idleFor = (ms: number) => performance.now() - lastActive >= ms;

// the gap the adaptive resolution keeper measures against, in ms
export const interval = (now: number) => (now - lastActive < REST_AFTER ? TARGET_ACTIVE : AT_REST);

// Whether this animation frame (by its timestamp) updates. The same answer for every caller in the same frame.
// While active, every vsync updates; at rest, updates every ~33 ms (30 fps).
let beatT = -1, beatOn = false, lastBeat = -Infinity, frameGap = 1000 / 60;
export function beat(t: number) {
  if (t !== beatT) {
    const dt = t - beatT;
    if (beatT > 0 && dt >= 4 && dt < 25) frameGap = Math.min(frameGap, dt); // screen refresh, ignoring jitter
    beatT = t;
    beatOn = t - lastActive < REST_AFTER || t - lastBeat + frameGap / 2 >= AT_REST - 0.5;
    if (beatOn) lastBeat = t;
  }
  return beatOn;
}
