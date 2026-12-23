import { FONT_FACES } from "./fonts";
import { SNAPSHOT_STYLES } from "./snapshot-styles";
import { idleFor } from "./pace";
import { getGlarePos } from "./glass-scene";

// The macOS "genie" minimize, for the home terminal: the window bends into a funnel and pours into the liquid.
//   prepare():  ahead of time, while the page is idle, the terminal is drawn into an image (html-to-image);
//   snapshot(): on the click, the picked row, the command and the glare are painted onto a copy of that image;
//   genie():    every frame, that image is drawn in vertical slices on a tightly-bounded canvas, at first exactly
//               where the tilted window stood (its corners, read off the page), then along the funnel to the
//               liquid, which may still be moving. One requestAnimationFrame loop on the wall clock.

// The page's fonts as css with the files inlined (a snapshot is an svg image, which cannot fetch them). Built once,
// ahead of time, from the same files the page uses (fonts.ts), so they come from the browser's cache: warmFonts().
let fontCSS: Promise<string> | null = null;
export function warmFonts() {
  fontCSS ??= Promise.all(
    FONT_FACES.map(async (f) => {
      const blob = await (await fetch(f.src)).blob();
      const url = await new Promise<string>((res) => {
        const fr = new FileReader();
        fr.onload = () => res(String(fr.result));
        fr.readAsDataURL(blob);
      });
      return `@font-face { font-family: "${f.family}"; src: url(${url}) format("woff2"); font-weight: 400 600; font-style: normal; }`;
    }),
  )
    .then((faces) => faces.join("\n"))
    .catch(() => "");
  return fontCSS;
}

// Quietly pre-load html-to-image and inline font data ahead of prepare(), so capture never waits on I/O.
export function warmCapture() {
  void import("html-to-image").catch(() => {});
  void warmFonts();
}

// where a node sits inside the window, in layout pixels (its on-screen box would include the window's tilt)
function offsetIn(node: HTMLElement, root: HTMLElement) {
  let x = 0, y = 0;
  for (let n: HTMLElement | null = node; n && n !== root; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y };
}

const ratio = () => Math.min(devicePixelRatio || 1, 2);
// when the browser is idle, but within a second regardless: a browser busy drawing the liquid every frame (Firefox,
// notably) may otherwise never call back, and the window's picture would never be ready
const idle = (f: () => void) =>
  window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 1000 }) : setTimeout(f, 200);

// what the picture depends on: theme, size, scroll, what has been printed, pixel density
function keyOf(front: HTMLElement) {
  const body = front.querySelector<HTMLElement>(".glass__body");
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  return [document.documentElement.dataset.theme, dark, front.offsetWidth, front.offsetHeight, body?.scrollTop, body?.dataset.log, ratio()].join("|");
}

// The window, drawn into an image (html-to-image) without what changes on the click: the input line (its text,
// caret and suggestions) and the glare that follows the pointer. Its glass is the same see-through tint, over the tint of the
// slab's back pane (which is hidden as the window leaves); the blur behind it is the genie canvas's own (an image
// has nothing behind it to blur).
// This is slow (a few hundred ms of the main thread), so it is done ahead of time, when the page is idle (see
// prepare); the click then only paints the picked row and the typed command onto a copy (see frame).
// a colour as the glass's backdrop saturate() shows it (the back pane is seen through that filter)
function saturate(color: string, by: number) {
  const m = color.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+%?))?\s*\)/);
  if (!m || by === 1) return color;
  const [r, g, b] = [m[1], m[2], m[3]].map(Number);
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v)));
  const R = (0.213 + 0.787 * by) * r + (0.715 - 0.715 * by) * g + (0.072 - 0.072 * by) * b;
  const G = (0.213 - 0.213 * by) * r + (0.715 + 0.285 * by) * g + (0.072 - 0.072 * by) * b;
  const B = (0.213 - 0.213 * by) * r + (0.715 - 0.715 * by) * g + (0.072 + 0.928 * by) * b;
  return `rgb(${c(R)} ${c(G)} ${c(B)} / ${m[4] ?? 1})`;
}

async function capture(front: HTMLElement): Promise<HTMLCanvasElement | null> {
  try {
    const [{ toCanvas }, fontEmbedCSS] = await Promise.all([import("html-to-image"), warmFonts()]);
    const cs = getComputedStyle(front);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    const solid = CSS.supports("-moz-appearance", "none");
    const sat = cs.backdropFilter.match(/saturate\(([\d.]+)(%?)\)/);
    const by = sat ? parseFloat(sat[1]) / (sat[2] ? 100 : 1) : 1;
    const prompt = front.querySelector(".glass__prompt");
    const skip = new Set<Node | null>([
      prompt?.querySelector("b + span") ?? null,
      prompt?.querySelector(".glass__input") ?? null,
      prompt?.querySelector(".glass__options") ?? null,
      front.querySelector(".glass__glare"),
    ]);
    // (a copied element is always scrolled to its top: its contents are moved up instead, to where they are now)
    const scrolled = front.querySelector(".glass__body")?.scrollTop ?? 0;
    const scroll = scrolled
      ? `.glass__body { overflow: hidden !important } .glass__body > * { translate: 0 ${-scrolled}px !important }`
      : "";
    return await toCanvas(front, {
      pixelRatio: ratio(),
      includeStyleProperties: SNAPSHOT_STYLES, // (only what the site is drawn with: snapshot-styles.ts)
      width: front.offsetWidth,
      height: front.offsetHeight,
      fontEmbedCSS: fontEmbedCSS + scroll,
      filter: (n) => !skip.has(n),
      style: {
        backdropFilter: "none",
        opacity: "1", // (it is see-through while it is arriving home: the picture is of the window itself)
        // the glass's tint over the slab's back pane, which shows through it; in Firefox the glass is solid (it
        // cannot blur inside the slab, see globals.css), so the page colour goes under it too
        background:
          `linear-gradient(135deg, ${v("--glass-a")}, ${v("--glass-b")}), ` +
          (solid
            ? `linear-gradient(135deg, ${v("--glass-back-a")}, ${v("--glass-back-b")}), ${v("--bg")}`
            : `linear-gradient(135deg, ${saturate(v("--glass-back-a"), by)}, ${saturate(v("--glass-back-b"), by)})`),
      },
    });
  } catch {
    return null;
  }
}

let base: { key: string; image: HTMLCanvasElement } | null = null;
let preparing = false;

// Take the window's picture while nothing is happening: its entrance finished, no row lit (the picture is of the
// window at rest; the picked row is painted on later), and again whenever the theme, size or scroll changes.
export function prepare(front: HTMLElement) {
  if (preparing || base?.key === keyOf(front)) return;
  preparing = true;
  const later = () => setTimeout(() => idle(attempt), 500);
  const attempt = async () => {
    if (!front.isConnected) return void (preparing = false);
    if (!idleFor(1000)) return later(); // (not while the pointer is moving or the page scrolling)
    // (the window switching back on, the menu rising in, a row's fill fading out; not the blinking carets)
    const slab = front.closest<HTMLElement>(".glass") ?? front;
    const moving = slab
      .getAnimations({ subtree: true })
      .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations !== Infinity);
    if (moving.length) {
      await Promise.all(moving.map((a) => a.finished.catch(() => {})));
      return later();
    }
    const lit = () =>
      front.closest("[data-focus], [data-arriving]") ||
      front.querySelector(".row:hover, .row:focus-visible, .row[data-aim], .row[data-picked]");
    if (lit()) return later();
    let touched = false;
    const touch = (e: Event) => {
      if ((e.target as Element | null)?.closest?.(".row")) touched = true;
    };
    front.addEventListener("pointerover", touch);
    const key = keyOf(front);
    const image = await capture(front);
    front.removeEventListener("pointerover", touch);
    if (!front.isConnected) return void (preparing = false);
    if (!image || touched || lit() || key !== keyOf(front)) return later();
    base = { key, image };
    preparing = false;
  };
  idle(attempt);
}

// text drawn where the page draws it: same font, and the same baseline (half the line's leading above the text)
function text(ctx: CanvasRenderingContext2D, el: HTMLElement, front: HTMLElement, str: string, color?: string) {
  const cs = getComputedStyle(el);
  const at = offsetIn(el, front);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
  ctx.fillStyle = color ?? cs.color;
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText(str);
  const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
  // (these are all flex items, so their box is exactly one line tall)
  ctx.fillText(str, at.x, at.y + (el.offsetHeight - (asc + desc)) / 2 + asc);
  return m.width;
}

// the picked row (its lavender fill, caret, label and count), the glare and the command, painted onto the picture
function paint(image: HTMLCanvasElement, front: HTMLElement, cmd: string, withRow: boolean) {
  const ctx = image.getContext("2d")!;
  ctx.save();
  ctx.scale(image.width / front.offsetWidth, image.height / front.offsetHeight);
  const row = withRow ? front.querySelector<HTMLElement>(".row[data-picked]") : null;
  if (row) {
    const at = offsetIn(row, front);
    const w = row.offsetWidth, h = row.offsetHeight;
    const rs = getComputedStyle(row);
    // where the terminal is scrolled to, and only the part of the row in view
    const body = row.closest<HTMLElement>(".glass__body");
    ctx.save();
    if (body) {
      const b = offsetIn(body, front);
      ctx.beginPath();
      ctx.rect(b.x, b.y, body.offsetWidth, body.offsetHeight);
      ctx.clip();
      ctx.translate(0, -body.scrollTop);
    }
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(at.x, at.y, w, h, parseFloat(rs.borderTopLeftRadius) || 0);
    ctx.clip();
    ctx.fillStyle = rs.getPropertyValue("--lav").trim() || "#a78bfa";
    ctx.fillRect(at.x, at.y + 3, w, h - 6);
    ctx.restore();
    for (const part of Array.from(row.children) as HTMLElement[])
      if (part.offsetWidth && part.textContent) text(ctx, part, front, part.textContent);
    ctx.restore();
  }
  // the glare where the pointer left it
  const fs = getComputedStyle(front);
  const glare = fs.getPropertyValue("--glass-glare").trim();
  if (glare) {
    const W = front.offsetWidth, H = front.offsetHeight;
    const { x: gx, y: gy } = getGlarePos();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, parseFloat(fs.borderTopLeftRadius) || 0);
    ctx.clip();
    ctx.translate(gx * W, gy * H);
    ctx.scale(1, 0.5); // an ellipse twice as wide as tall
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 520);
    g.addColorStop(0, glare);
    g.addColorStop(0.7, glare.replace(/\/\s*[\d.]+%?\s*\)$/, "/ 0)"));
    ctx.fillStyle = g;
    ctx.fillRect(-gx * W, (-gy * H) / 0.5, W, H / 0.5);
    ctx.restore();
  }
  const prompt = front.querySelector<HTMLElement>(".glass__prompt");
  const typed = prompt?.querySelector<HTMLElement>("b + span");
  const caret = prompt?.querySelector<HTMLElement>(".glass__caret");
  if (prompt && typed) {
    const width = text(ctx, typed, front, cmd, getComputedStyle(prompt).color);
    if (caret) {
      const t = offsetIn(typed, front), c = offsetIn(caret, front);
      ctx.fillStyle = getComputedStyle(caret).backgroundColor;
      ctx.fillRect(t.x + width, c.y, caret.offsetWidth, caret.offsetHeight);
    }
  }
  ctx.restore();
}

// The window as it is right now, for the genie: the prepared picture with the picked row, the glare and the
// command painted on (well under a millisecond). If there is no prepared picture yet (clicked straight after the
// page loaded), one is taken now, which costs a moment's pause but still works.
// whether the window's picture is ready (taken ahead of time, and still true to the window)
export const prepared = (front: HTMLElement) => base?.key === keyOf(front);

// take the window's picture now (when it is needed and not ready: coming home, the window is still unseen and
// untouched, so the picture is of it at rest); kept, so the next click is quick too. False if it cannot be taken.
export async function prepareNow(front: HTMLElement): Promise<boolean> {
  if (prepared(front)) return true;
  const key = keyOf(front);
  const image = await capture(front);
  if (!image || key !== keyOf(front)) return false;
  base = { key, image };
  return true;
}

let snapCanvas: HTMLCanvasElement | null = null;
let snapCtx: CanvasRenderingContext2D | null = null;

// Synchronous fast path when the prepared picture is already up to date (avoids allocating a new canvas or
// yielding a microtask on click).
export function snapshotSync(front: HTMLElement, cmd: string): HTMLCanvasElement | null {
  if (base?.key !== keyOf(front)) return null;
  if (!snapCanvas) {
    snapCanvas = document.createElement("canvas");
    snapCtx = snapCanvas.getContext("2d")!;
  }
  if (snapCanvas.width !== base.image.width || snapCanvas.height !== base.image.height) {
    snapCanvas.width = base.image.width;
    snapCanvas.height = base.image.height;
  }
  snapCtx!.globalCompositeOperation = "copy";
  snapCtx!.drawImage(base.image, 0, 0);
  snapCtx!.globalCompositeOperation = "source-over";
  paint(snapCanvas, front, cmd, true);
  return snapCanvas;
}

export async function snapshot(front: HTMLElement, cmd: string): Promise<HTMLCanvasElement | null> {
  const ready = snapshotSync(front, cmd);
  if (ready) return ready;
  // taken now, so it already has the picked row; only the command is missing
  const image = await capture(front);
  if (image) paint(image, front, cmd, false);
  return image;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type Pt = { x: number; y: number };
export type Quad = { tl: Pt; tr: Pt; br: Pt; bl: Pt };

// where the window's corners are on screen, tilt and perspective included (four empty markers at its corners)
export function corners(front: HTMLElement): Quad | null {
  const at = (n: string) => {
    const r = front.querySelector(`[data-pin="${n}"]`)?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  };
  const tl = at("tl"), tr = at("tr"), br = at("br"), bl = at("bl");
  return tl && tr && br && bl ? { tl, tr, br, bl } : null;
}

// the perspective map from the window's own square (u, v in 0..1) to its corners on screen
function homography({ tl, tr, br, bl }: Quad) {
  const dx1 = tr.x - br.x, dx2 = bl.x - br.x, dx3 = tl.x - tr.x + br.x - bl.x;
  const dy1 = tr.y - br.y, dy2 = bl.y - br.y, dy3 = tl.y - tr.y + br.y - bl.y;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = den ? (dx3 * dy2 - dx2 * dy3) / den : 0;
  const h = den ? (dx1 * dy3 - dx3 * dy1) / den : 0;
  const a = tr.x - tl.x + g * tr.x, b = bl.x - tl.x + h * bl.x;
  const d = tr.y - tl.y + g * tr.y, e = bl.y - tl.y + h * bl.y;
  return (u: number, v: number): Pt => {
    const w = g * u + h * v + 1;
    return { x: (a * u + b * v + tl.x) / w, y: (d * u + e * v + tl.y) / w };
  };
}

let genieCanvas: HTMLCanvasElement | null = null;
let genieCtx: CanvasRenderingContext2D | null = null;
let genieRun = 0;

// image: the snapshot; quad: the window's corners on screen as it stands; size: its own (untilted) size;
// target(ms since start): where the liquid's centre is; fade: how far before that centre the window has dissolved
export function genie(
  image: HTMLCanvasElement,
  quad: Quad,
  size: { w: number; h: number },
  target: (elapsed: number) => Pt,
  ms: number,
  fade: number,
  reverse = false, // played backwards: the window pours out of the liquid and lands where it stands
  onDone?: () => void,
) {
  const W = size.w, H = size.h;
  const k = image.width / W; // image pixels per css pixel
  const SW = 4; // slice width, css pixels (2x fewer drawImage calls than 2px; tilted along centerline for smooth edges)
  const N = Math.ceil(W / SW);
  const tip = 4; // half the funnel's height at its end
  const map = homography(quad);
  const mid = map(0.5, 0.5);
  const L = mid.x - W / 2, half = H / 2, cy0 = mid.y;

  // Tight bounding box covering the tilted window, untilted funnel, and moving dock target
  const tStart = target(0), tMid = target(ms * 0.5), tEnd = target(ms);
  const pad = 16;
  const boxX = Math.max(0, Math.floor(Math.min(quad.tl.x, quad.tr.x, quad.br.x, quad.bl.x, L, tStart.x, tMid.x, tEnd.x) - pad));
  const boxY = Math.max(0, Math.floor(Math.min(quad.tl.y, quad.tr.y, quad.br.y, quad.bl.y, cy0 - half, tStart.y - tip, tMid.y - tip, tEnd.y - tip) - pad));
  const boxMaxX = Math.min(innerWidth, Math.ceil(Math.max(quad.tl.x, quad.tr.x, quad.br.x, quad.bl.x, L + W + 28, tStart.x, tMid.x, tEnd.x) + pad));
  const boxMaxY = Math.min(innerHeight, Math.ceil(Math.max(quad.tl.y, quad.tr.y, quad.br.y, quad.bl.y, cy0 + half, tStart.y + tip, tMid.y + tip, tEnd.y + tip) + pad));
  const boxW = Math.max(1, boxMaxX - boxX);
  const boxH = Math.max(1, boxMaxY - boxY);

  // Pre-compute each 4px slice boundary's resting corners in local canvas coordinates (zero per-frame allocations)
  const top0x = new Float64Array(N + 1);
  const top0y = new Float64Array(N + 1);
  const bot0x = new Float64Array(N + 1);
  const bot0y = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const u = Math.min(1, (i * SW) / W);
    const tp = map(u, 0), bp = map(u, 1);
    top0x[i] = tp.x - boxX;
    top0y[i] = tp.y - boxY;
    bot0x[i] = bp.x - boxX;
    bot0y[i] = bp.y - boxY;
  }
  const localL = L - boxX;
  const localCy0 = cy0 - boxY;

  const dpr = Math.min(devicePixelRatio || 1, 2);
  const pw = Math.round(boxW * dpr);
  const ph = Math.round(boxH * dpr);
  const runId = ++genieRun;

  if (!genieCanvas) {
    genieCanvas = document.createElement("canvas");
    genieCanvas.className = "genie";
    genieCanvas.setAttribute("aria-hidden", "true");
    genieCtx = genieCanvas.getContext("2d")!;
  }
  const canvas = genieCanvas;
  const ctx = genieCtx!;
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  } else {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
  }
  canvas.style.width = `${boxW}px`;
  canvas.style.height = `${boxH}px`;
  canvas.style.transform = `translate3d(${boxX}px, ${boxY}px, 0)`;
  if (!canvas.isConnected) document.body.appendChild(canvas);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "low"; // hardware bilinear: 4-8x faster than high/bicubic during fast motion

  const sh = H * k;
  const overlap = 0.75 * k;
  const t0 = performance.now();
  let raf = 0;
  let dirtyX = 0, dirtyY = 0, dirtyW = 0, dirtyH = 0;
  let finished = false;

  const frame = (now: number) => {
    const el = now - t0;
    const p = reverse ? 1 - clamp01(el / ms) : clamp01(el / ms);
    const to = target(el);
    const toX = to.x - boxX;
    const toY = to.y - boxY;
    // the funnel ends at the liquid; at first the liquid is still behind the window, so the funnel is worked out
    // to just past the window's edge until it is clear
    const end = Math.max(toX, localL + W + 24);
    const reach = end - localL;
    const blend = smooth(0, 0.32, p); // from the window as it stood to its place on the funnel
    const shape = smooth(0, 0.42, p); // the window bends into the funnel
    const s = clamp01((p - 0.1) / 0.9);
    const dx = s * s * (1.6 - 0.6 * s) * reach; // and is drawn along it, faster and faster
    const oneMinusBlend = 1 - blend;
    const flatLimit = localL + 0.08 * reach;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (dirtyW > 0 && dirtyH > 0) ctx.clearRect(dirtyX, dirtyY, dirtyW, dirtyH);

    let minPx = pw, minPy = ph, maxPx = 0, maxPy = 0;
    let i = 0;
    while (i < N) {
      const css0 = i * SW;
      const x0 = localL + css0 + dx;
      if (x0 >= end) break;
      const f0 = smooth(0.08, 1, (x0 - localL) / reach) * shape;
      const alpha = 1 - (1 - clamp01((end - x0) / fade)) * f0;
      if (alpha < 0.01) break;

      // Adaptive stride: wide 24px slices on flat/unbent portions, 8px during gentle bend, 4px in the steep funnel
      let stride = 1;
      if (shape < 0.01) {
        stride = 6;
      } else if (x0 + 6 * SW <= flatLimit) {
        stride = 6;
      } else if (shape < 0.25) {
        stride = 2;
      }
      const nextI = i + stride < N ? i + stride : N;
      const css1 = nextI < N ? nextI * SW : W;
      const x1Raw = localL + css1 + dx;
      const x1 = x1Raw < end ? x1Raw : end;
      const f1 = smooth(0.08, 1, (x1 - localL) / reach) * shape;

      const c0 = localCy0 + (toY - localCy0) * f0;
      const h0 = half + (tip - half) * f0;
      const c1 = localCy0 + (toY - localCy0) * f1;
      const h1 = half + (tip - half) * f1;

      const ux0 = top0x[i] * oneMinusBlend + x0 * blend;
      const uy0 = top0y[i] * oneMinusBlend + (c0 - h0) * blend;
      const lx0 = bot0x[i] * oneMinusBlend + x0 * blend;
      const ly0 = bot0y[i] * oneMinusBlend + (c0 + h0) * blend;

      const ux1 = top0x[nextI] * oneMinusBlend + x1 * blend;
      const uy1 = top0y[nextI] * oneMinusBlend + (c1 - h1) * blend;
      const ly1 = bot0y[nextI] * oneMinusBlend + (c1 + h1) * blend;

      const hMid = (ly0 - uy0 + (ly1 - uy1)) * 0.25;
      const cyA = (uy0 + ly0) * 0.5;
      const cyB = (uy1 + ly1) * 0.5;
      const tlx = ux0, tly = cyA - hMid;
      const trx = ux1, try_ = cyB - hMid;
      const blx = lx0, bly = cyA + hMid;

      const sw = (css1 - css0) * k;
      ctx.setTransform(
        (dpr * (trx - tlx)) / sw,
        (dpr * (try_ - tly)) / sw,
        (dpr * (blx - tlx)) / sh,
        (dpr * (bly - tly)) / sh,
        dpr * tlx,
        dpr * tly,
      );
      ctx.globalAlpha = alpha;
      ctx.drawImage(image, css0 * k, 0, sw, sh, 0, 0, sw + overlap, sh);

      const brx = trx + blx - tlx;
      const bry = try_ + bly - tly;
      const xMin = (tlx < blx ? (tlx < trx ? tlx : trx) : (blx < brx ? blx : brx)) * dpr;
      const xMax = (trx > brx ? (trx > tlx ? trx : tlx) : (brx > blx ? brx : blx)) * dpr;
      const yMin = (tly < try_ ? tly : try_) * dpr;
      const yMax = (bly > bry ? bly : bry) * dpr;
      if (xMin < minPx) minPx = xMin;
      if (xMax > maxPx) maxPx = xMax;
      if (yMin < minPy) minPy = yMin;
      if (yMax > maxPy) maxPy = yMax;

      i = nextI;
    }
    ctx.globalAlpha = 1;

    if (maxPx > minPx && maxPy > minPy) {
      const m = 4;
      dirtyX = Math.max(0, Math.floor(minPx - m));
      dirtyY = Math.max(0, Math.floor(minPy - m));
      dirtyW = Math.min(pw, Math.ceil(maxPx + m)) - dirtyX;
      dirtyH = Math.min(ph, Math.ceil(maxPy + m)) - dirtyY;
    } else {
      dirtyW = dirtyH = 0;
    }

    if (el < ms) {
      raf = requestAnimationFrame(frame);
    } else if (!finished) {
      finished = true;
      onDone?.();
    }
  };
  frame(t0);
  return () => {
    finished = true;
    cancelAnimationFrame(raf);
    if (genieRun === runId) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pw, ph);
      canvas.remove();
    }
  };
}
