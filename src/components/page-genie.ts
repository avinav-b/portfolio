// The page itself, as a picture, for the way home: the part of it in view pours into the liquid like a window
// minimizing (genie.ts), before the terminal pours back out.
//
//   preparePage(): ahead of time, while the page is idle, the whole page column is drawn into one image
//                  (html-to-image). It is drawn from an unseen copy of the page, without its entrance animations
//                  or the dimming of the projects you are not reading, so the picture holds no passing state.
//   pageSnapshot(): on the click, the part in view is cut out of that picture (well under a millisecond), the
//                  projects that are dimmed on screen are dimmed on it too, and the frosted band's tint is laid
//                  under it. Null if there is no picture yet: the page then just fades.
import { warmFonts } from "./genie";
import { SNAPSHOT_STYLES } from "./snapshot-styles";
import { idleFor } from "./pace";

const ratio = () => Math.min(devicePixelRatio || 1, 1.5);
const idle = (f: () => void) =>
  window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 300);

function keyOf(main: HTMLElement) {
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  return [location.pathname, document.documentElement.dataset.theme, dark, main.offsetWidth, main.offsetHeight, ratio()].join("|");
}

let page: { key: string; image: HTMLCanvasElement } | null = null;
let preparing: HTMLElement | null = null;

async function capture(main: HTMLElement): Promise<HTMLCanvasElement | null> {
  // the unseen copy: in the same place, behind everything, see-through; without the entrance animations, the
  // dimming, the ids (no duplicates) or the projects index (it is fixed in the margin, not part of the column)
  const copy = main.cloneNode(true) as HTMLElement;
  copy.querySelectorAll(".scenes-index").forEach((n) => n.remove());
  copy.querySelectorAll<HTMLElement>("[id]").forEach((n) => n.removeAttribute("id"));
  copy.querySelectorAll<HTMLElement>(".rise").forEach((n) => n.classList.remove("rise"));
  copy.querySelectorAll<HTMLElement>("[data-live]").forEach((n) => n.removeAttribute("data-live"));
  copy.querySelectorAll<HTMLElement>("[data-active]").forEach((n) => n.removeAttribute("data-active"));
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, {
    position: "absolute",
    left: `${main.offsetLeft}px`,
    top: `${main.offsetTop}px`,
    width: `${main.offsetWidth}px`,
    margin: "0",
    opacity: "0",
    pointerEvents: "none",
    zIndex: "-2",
  });
  main.parentElement!.appendChild(copy);
  try {
    const [{ toCanvas }, fontEmbedCSS] = await Promise.all([import("html-to-image"), warmFonts()]);
    return await toCanvas(copy, {
      pixelRatio: ratio(),
      includeStyleProperties: SNAPSHOT_STYLES, // (only what the site is drawn with: snapshot-styles.ts)
      width: copy.offsetWidth,
      height: copy.offsetHeight,
      fontEmbedCSS,
      style: { opacity: "1", position: "static", left: "0", top: "0" },
    });
  } catch {
    return null;
  } finally {
    copy.remove();
  }
}

// Take the page's picture while nothing is happening: once its entrance has finished; again if the theme or the
// size changes (pageSnapshot checks).
export function preparePage(main: HTMLElement) {
  if (preparing === main || page?.key === keyOf(main)) return;
  preparing = main;
  const attempt = async () => {
    if (!main.isConnected || preparing !== main) return;
    if (!idleFor(1000)) return void setTimeout(() => idle(attempt), 500); // (not mid-scroll or mid-gesture)
    const moving = main
      .getAnimations({ subtree: true })
      .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations !== Infinity);
    if (moving.length) {
      await Promise.all(moving.map((a) => a.finished.catch(() => {})));
      return void setTimeout(() => idle(attempt), 300);
    }
    const key = keyOf(main);
    const image = await capture(main);
    if (preparing === main) preparing = null;
    if (image && main.isConnected && key === keyOf(main)) page = { key, image };
  };
  idle(attempt);
}

let pageSnapCanvas: HTMLCanvasElement | null = null;
let pageSnapCtx: CanvasRenderingContext2D | null = null;

// The page as it is on screen right now, ready to pour: the part in view, dimmed as it is, on the band's tint.
export function pageSnapshot(main: HTMLElement) {
  if (page?.key !== keyOf(main)) return null;
  const r = main.getBoundingClientRect();
  const top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom);
  if (bottom - top < 40) return null;
  const k = page.image.width / main.offsetWidth; // picture pixels per css pixel
  const w = main.offsetWidth, h = bottom - top;
  const pw = Math.round(w * k), ph = Math.round(h * k);
  if (!pageSnapCanvas) {
    pageSnapCanvas = document.createElement("canvas");
    pageSnapCtx = pageSnapCanvas.getContext("2d")!;
  }
  if (pageSnapCanvas.width !== pw || pageSnapCanvas.height !== ph) {
    pageSnapCanvas.width = pw;
    pageSnapCanvas.height = ph;
  }
  const out = pageSnapCanvas;
  const ctx = pageSnapCtx!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "copy";
  ctx.drawImage(page.image, 0, (top - r.top) * k, w * k, h * k, 0, 0, pw, ph);
  ctx.globalCompositeOperation = "source-over";
  ctx.scale(k, k);
  // the projects dimmed on screen (the page's own opacity, 0.7), dimmed here too: their pixels faded in place
  const dimmed = main.querySelectorAll<HTMLElement>("[data-live] .entry:not([data-active])");
  if (dimmed.length) {
    dimmed.forEach((e) => {
      const er = e.getBoundingClientRect();
      const op = parseFloat(getComputedStyle(e.firstElementChild ?? e).opacity) || 1;
      if (op >= 0.99 || er.bottom < top || er.top > bottom) return;
      // (clipped to the project: destination-in would otherwise clear everything else)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, er.top - top, w, er.height);
      ctx.clip();
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = `rgba(0,0,0,${op})`;
      ctx.fillRect(0, er.top - top, w, er.height);
      ctx.restore();
    });
  }
  // the frosted band's tint under the words
  const paper = main.parentElement;
  const band = paper ? getComputedStyle(paper, "::before") : null;
  if (band && band.backgroundColor) {
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = band.backgroundColor;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  return {
    image: out,
    quad: {
      tl: { x: r.left, y: top },
      tr: { x: r.left + w, y: top },
      br: { x: r.left + w, y: bottom },
      bl: { x: r.left, y: bottom },
    },
    size: { w, h },
  };
}
