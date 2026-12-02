// How often the moving parts (the liquid's canvas, blob.ts; the terminal's tilt, glass-scene.tsx) update.
//
// At most 60 times a second, even on 120 Hz screens: everything here moves slowly, and at 60 it looks the same
// for half the work. While the page is at rest (no pointer, scroll, key or transition for a few seconds) only 30:
// the liquid's drift and the terminal's float are slow enough not to show it, and anything that happens brings it
// straight back to 60. Both parts update on the same frames (beat), so the glass over the canvas is redrawn once
// per frame, not twice.
const ACTIVE = 1000 / 60;
const AT_REST = 1000 / 30;
const REST_AFTER = 2500; // ms of nothing happening

let lastActive = -Infinity;
export const nudge = () => {
  lastActive = performance.now();
};
if (typeof window !== "undefined") {
  for (const e of ["pointermove", "pointerdown", "wheel", "scroll", "keydown", "touchmove"])
    addEventListener(e, nudge, { passive: true, capture: true });
}

// the gap to aim for between updates, in ms
export const interval = (now: number) => (now - lastActive < REST_AFTER ? ACTIVE : AT_REST);

// Whether this animation frame (by its timestamp) updates. The same answer for every caller in the same frame. A
// frame counts if, by the time the next one would come (half a screen frame either way), the interval is up: so a
// 120 Hz screen updates every other frame, and a 75 or 90 Hz screen every frame rather than every other.
let beatT = -1, beatOn = false, lastBeat = -Infinity, frameGap = 1000 / 60;
export function beat(t: number) {
  if (t !== beatT) {
    if (t > beatT && beatT > 0) frameGap = Math.min(frameGap, t - beatT); // the screen's own frame rate
    beatT = t;
    beatOn = t - lastBeat + frameGap / 2 >= interval(t) - 0.5; // (half a ms of slack for rounding)
    if (beatOn) lastBeat = t;
  }
  return beatOn;
}
