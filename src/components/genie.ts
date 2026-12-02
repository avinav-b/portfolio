// The macOS "genie" minimize, for the home terminal: the window bends into a funnel and pours into the liquid.
//   prepare():  ahead of time, while the page is idle, the terminal is drawn into an image (html-to-image);
//   snapshot(): on the click, the picked row, the command and the glare are painted onto a copy of that image;
//   genie():    every frame, that image is cut into 2px vertical slices on one canvas, each drawn where the window
//               has it: at first exactly where the tilted window stood (its corners, read off the page), then
//               along the funnel to the liquid, which may still be moving. The canvas blurs what is behind it
//               within the window's outline, like the glass did. One requestAnimationFrame loop on the wall clock.

// The page's web fonts as css with the files inlined (a snapshot is an svg image, which cannot fetch them, and the
// browser will not let the library read Google's stylesheet). Fetched once, ahead of time: warmFonts().
let fontCSS: Promise<string> | null = null;
export function warmFonts() {
  fontCSS ??= (async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
    if (!link) return "";
    const css = await (await fetch(link.href)).text();
    const blocks = css.match(/\/\* latin \*\/\s*@font-face\s*{[^}]*}/g) ?? [];
    const files = new Map<string, Promise<string>>();
    const inline = (url: string) => {
      if (!files.has(url))
        files.set(
          url,
          fetch(url)
            .then((r) => r.blob())
            .then(
              (b) =>
                new Promise<string>((res) => {
                  const fr = new FileReader();
                  fr.onload = () => res(String(fr.result));
                  fr.readAsDataURL(b);
                }),
            ),
        );
      return files.get(url)!;
    };
    const out = await Promise.all(
      blocks.map(async (blk) => {
        const url = blk.match(/url\(([^)]+)\)/)?.[1];
        return url ? blk.replace(url, await inline(url)) : blk;
      }),
    );
    return out.join("\n");
  })().catch(() => "");
  return fontCSS;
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

// what the picture depends on: theme, size, scroll, pixel density
function keyOf(front: HTMLElement) {
  const body = front.querySelector<HTMLElement>(".glass__body");
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  return [document.documentElement.dataset.theme, dark, front.offsetWidth, front.offsetHeight, body?.scrollTop, ratio()].join("|");
}

// The window, drawn into an image (html-to-image) without what changes on the click: the input line's text and
// caret, and the glare that follows the pointer. Its glass is the same see-through tint, over the tint of the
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
      prompt?.querySelector(".glass__caret") ?? null,
      front.querySelector(".glass__glare"),
    ]);
    return await toCanvas(front, {
      pixelRatio: ratio(),
      width: front.offsetWidth,
      height: front.offsetHeight,
      fontEmbedCSS,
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
      front.querySelector(".row:hover, .row:focus-visible, .row[data-picked]");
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
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(at.x, at.y, w, h, parseFloat(rs.borderTopLeftRadius) || 0);
    ctx.clip();
    ctx.fillStyle = rs.getPropertyValue("--lav").trim() || "#a78bfa";
    ctx.fillRect(at.x, at.y + 3, w, h - 6);
    ctx.restore();
    for (const part of Array.from(row.children) as HTMLElement[])
      if (part.offsetWidth && part.textContent) text(ctx, part, front, part.textContent);
  }
  // the glare where the pointer left it
  const fs = getComputedStyle(front);
  const glare = fs.getPropertyValue("--glass-glare").trim();
  if (glare) {
    const W = front.offsetWidth, H = front.offsetHeight;
    const at = front.querySelector<HTMLElement>(".glass__glare")?.style;
    const gx = (parseFloat(at?.getPropertyValue("--gx") ?? "") || 50) / 100;
    const gy = (parseFloat(at?.getPropertyValue("--gy") ?? "") || 50) / 100;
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
      ctx.fillRect(t.x + width + 2, c.y, caret.offsetWidth, caret.offsetHeight);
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

export async function snapshot(front: HTMLElement, cmd: string): Promise<HTMLCanvasElement | null> {
  if (base?.key !== keyOf(front)) {
    // taken now, so it already has the picked row; only the command is missing
    const image = await capture(front);
    if (image) paint(image, front, cmd, false);
    return image;
  }
  const image = document.createElement("canvas");
  image.width = base.image.width;
  image.height = base.image.height;
  image.getContext("2d")!.drawImage(base.image, 0, 0);
  paint(image, front, cmd, true);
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

const mix = (p: Pt, q: Pt, t: number): Pt => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });

// image: the snapshot; quad: the window's corners on screen as it stands; size: its own (untilted) size;
// target(ms since start): where the liquid's centre is; fade: how far before that centre the window has dissolved
export function genie(
  image: HTMLCanvasElement,
  quad: Quad,
  size: { w: number; h: number },
  target: (elapsed: number) => Pt,
  ms: number,
  fade: number,
  backdrop: string,
  reverse = false, // played backwards: the window pours out of the liquid and lands where it stands
) {
  const W = size.w, H = size.h;
  const k = image.width / W; // image pixels per css pixel
  const SW = 2; // slice width, css pixels
  const N = Math.ceil(W / SW);
  const tip = 4; // half the funnel's height at its end
  const map = homography(quad);
  // where each slice's left edge stands at the start: top and bottom
  const top0 = Array.from({ length: N + 1 }, (_, i) => map(Math.min(1, (i * SW) / W), 0));
  const bot0 = Array.from({ length: N + 1 }, (_, i) => map(Math.min(1, (i * SW) / W), 1));
  // the same window, untilted, around the same centre: the funnel is worked out on this
  const mid = map(0.5, 0.5);
  const L = mid.x - W / 2, half = H / 2, cy0 = mid.y;

  const dpr = Math.min(devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.className = "genie";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  canvas.style.setProperty("backdrop-filter", backdrop);
  canvas.style.setProperty("-webkit-backdrop-filter", backdrop);
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";

  const t0 = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const el = now - t0;
    const p = reverse ? 1 - clamp01(el / ms) : clamp01(el / ms);
    const to = target(el);
    // the funnel ends at the liquid; at first the liquid is still behind the window, so the funnel is worked out
    // to just past the window's edge until it is clear
    const end = Math.max(to.x, L + W + 24);
    const reach = end - L;
    const blend = smooth(0, 0.32, p); // from the window as it stood to its place on the funnel
    const shape = smooth(0, 0.42, p); // the window bends into the funnel
    const s = clamp01((p - 0.1) / 0.9);
    const dx = s * s * (1.6 - 0.6 * s) * reach; // and is drawn along it, faster and faster
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const upper: Pt[] = [], lower: Pt[] = [];
    for (let i = 0; i < N; i++) {
      const x = L + i * SW + dx;
      if (x >= end) break;
      const x1 = Math.min(x + SW, end);
      const f = smooth(0.08, 1, (x + SW / 2 - L) / reach) * shape;
      // dissolving into the liquid at the funnel's end (only once it is a funnel)
      const alpha = 1 - (1 - clamp01((end - x) / fade)) * f;
      if (alpha < 0.01) break;
      const c = cy0 + (to.y - cy0) * f;
      const h = half + (tip - half) * f;
      const tl = mix(top0[i], { x, y: c - h }, blend);
      const tr = mix(top0[i + 1], { x: x1, y: c - h }, blend);
      const bl = mix(bot0[i], { x, y: c + h }, blend);
      const sw = Math.min(SW, W - i * SW) * k, sh = H * k;
      // the slice's rectangle in the image onto the parallelogram tl, tr, bl (a hair wider, so no seams show)
      ctx.setTransform(
        (dpr * (tr.x - tl.x)) / sw,
        (dpr * (tr.y - tl.y)) / sw,
        (dpr * (bl.x - tl.x)) / sh,
        (dpr * (bl.y - tl.y)) / sh,
        dpr * tl.x,
        dpr * tl.y,
      );
      ctx.globalAlpha = alpha;
      ctx.drawImage(image, i * SW * k, 0, sw, sh, 0, 0, sw + 0.6 * k, sh);
      if (alpha > 0.15 && (i % 6 === 0 || i === N - 1)) {
        upper.push(tl);
        lower.push(bl);
      }
    }
    ctx.globalAlpha = 1;
    // the blur behind the glass, only within the window's outline
    const outline = upper.concat(lower.reverse());
    canvas.style.clipPath =
      outline.length > 2
        ? `polygon(${outline.map((q) => `${q.x.toFixed(1)}px ${q.y.toFixed(1)}px`).join(",")})`
        : "polygon(0 0, 0 0, 0 0)";
    if (el < ms) raf = requestAnimationFrame(frame);
  };
  frame(t0);
  return () => {
    cancelAnimationFrame(raf);
    canvas.remove();
  };
}
