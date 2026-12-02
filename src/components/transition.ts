// Timing and geometry shared by the terminal (the genie, when to change page), the scene and the blob.
//
// Both ways feel the same length: the window's own motion, which is what you watch, takes the same time either way
// (INHALE = EMERGE).
//
// home -> page: one motion, starting at once from wherever things are on the click. The window, tilted as it was,
// bends into a funnel and pours into the liquid (INHALE, genie.ts), while the liquid glides out to the right to
// meet it (DOCK_MOVE); the liquid swells as the window fills it, faster and faster, and the swell runs straight on
// into the pop (SWELL after the last of the window is in). The next page arrives behind the droplets.
export const INHALE = 0.55;
export const SWELL = 0.11;
export const POP = INHALE + SWELL; // seconds from the click: the page changes here
export const DOCK_MOVE = 0.4;
export const DOCK_SCALE = 0.86; // the liquid draws in a little as it moves out
// the liquid's glide out: it is off at once and slows as it arrives
export const glide = (q: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, q)), 3);

// page -> home, the reverse. The part of the page in view pours into the liquid (PAGE_IN, page-genie.ts) as the
// floating forms fly together into it at the dock (GATHER); home loads underneath, the terminal unseen; then the
// terminal pours back out of the liquid, a genie in reverse (EMERGE, from EMERGE_AT), and lands where it rests as
// the emptying liquid glides back behind it. Without a picture of the page, the page just fades (LEAVE) and the
// terminal comes out sooner (EMERGE_AT_FADE).
export const PAGE_IN = 0.42;
export const GATHER = 0.28;
export const EMERGE_AT = PAGE_IN + 0.03;
export const LEAVE = 0.2; // (globals.css, .paper[data-leaving="fade"]: keep the two in step)
export const EMERGE_AT_FADE = 0.24;
export const EMERGE = INHALE;
export const easeInOut = (q: number) => {
  const x = Math.min(1, Math.max(0, q));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

// where the liquid rests beside the home terminal, in the scene's world units (camera at z 10.5, fov 30)
export const BLOB_HOME = { x: 1.45, y: 0.08 }; // level with the window's middle, not crowding the top edge
export const BLOB_RADIUS = 1.5 * 1.25;
const HALF_H = 10.5 * Math.tan((15 * Math.PI) / 180);

const halfW = () => HALF_H * (innerWidth / innerHeight);
export const toScreen = (w: { x: number; y: number }) => ({
  x: innerWidth / 2 + (w.x / halfW()) * (innerWidth / 2),
  y: innerHeight / 2 - (w.y / HALF_H) * (innerHeight / 2),
});
export const toWorld = (s: { x: number; y: number }) => ({
  x: ((s.x - innerWidth / 2) / (innerWidth / 2)) * halfW(),
  y: (-(s.y - innerHeight / 2) / (innerHeight / 2)) * HALF_H,
});

// the liquid's radius on screen at a scale of its resting size, in css pixels
export const radiusPx = (scale: number) => ((BLOB_RADIUS * scale) / HALF_H) * (innerHeight / 2);

// where the home terminal's window will be, before it is on the page (its layout box, untilted: globals.css,
// .glass and .glass__front; keep the two in step)
export function homeWindow() {
  const gm = Math.max(40, innerHeight * 0.08);
  const width = Math.min(innerWidth - 40, 680);
  const height = Math.min(800, innerHeight - 2 * gm);
  const left = (innerWidth - width) / 2 - innerWidth * 0.04;
  return { right: left + width, top: gm, height };
}

// the dock: right of the terminal's window, a little above its middle, kept on screen
export function dockPoint(win: { right: number; top: number; height: number }): { x: number; y: number } {
  const rPx = radiusPx(DOCK_SCALE);
  return {
    x: Math.min(win.right + rPx * 0.6, innerWidth - rPx * 0.55),
    y: win.top + win.height * 0.42,
  };
}

// dev only: window.__blobSlow = 10 plays the whole transition at a tenth of the speed, for filming it
export function slow(): number {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return 1;
  return (window as unknown as { __blobSlow?: number }).__blobSlow ?? 1;
}
