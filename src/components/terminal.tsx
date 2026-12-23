"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import GlassScene, { GLASS } from "@/components/glass-scene";
import { corners, genie, prepare, prepareNow, snapshot, snapshotSync, warmCapture } from "@/components/genie";
import { pageSnapshot, preparePage } from "@/components/page-genie";
import { mailto, resolve } from "@/components/commands";
import Output, { HIRE_SUBJECT, type Entry } from "@/components/output";
import Prompt from "@/components/prompt";
import { setTheme } from "@/components/theme-toggle";
import {
  BLOB_HOME,
  DOCK_MOVE,
  EMERGE,
  EMERGE_AT,
  EMERGE_AT_FADE,
  INHALE,
  LEAVE,
  PAGE_IN,
  POP,
  dockPoint,
  easeInOut,
  glide,
  homeWindow,
  radiusPx,
  slow,
  toScreen,
  toWorld,
} from "@/components/transition";

// (a layout effect runs before the browser paints; on the server, where there is no paint, a plain one)
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

// The shared frame for home and the pages it links to. Home is a glass terminal; the other pages are plain,
// readable pages with the lavender liquid burst into small forms floating in their margins. The liquid stays
// mounted, so moving between them is one motion:
//   home -> page: one motion from the click (timings in transition.ts). The terminal, tilted as it is, pours
//                 into the liquid like a window minimizing into the dock (genie.ts) while the liquid glides out to
//                 meet it; the liquid swells as it fills, and pops; the page rises in behind the flying droplets.
//   page -> home: the reverse, timed from the click. The page in view pours into the liquid (page-genie.ts) as
//                 the small forms fly together into it at the dock; then the window pours back out of it (the
//                 genie, played backwards) and lands where the terminal rests, as the emptying liquid glides back
//                 behind it; then the real terminal takes over. (Without a picture of the page, it fades instead.)
//                 Without a picture of the window to pour (a page opened directly), the terminal switches on.
// Only on wide screens with a mouse; everywhere else links behave normally and there is no liquid.

type Terminal = {
  run: (cmd: string, go: () => void, opts: { file?: boolean; typed?: boolean }) => void; // typed: cmd was typed by hand
  exec: (line: string) => void; // run a line as if typed at the prompt
  aim: string | null; // the command of the menu row that what is being typed leads to
  preview: (cmd: string | null) => void;
  prev: string | null; // the page on this site you came here from (for "back"), if any
};
export const TerminalContext = createContext<Terminal | null>(null);

const blobMode = (mode: "one" | "burst") => window.dispatchEvent(new CustomEvent("blob:mode", { detail: mode }));

export function TerminalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const home = pathname === "/";
  const router = useRouter();
  const bodyRef = useRef<HTMLDivElement>(null);
  const prev = useRef<string | null>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const [ghost, setGhost] = useState<string | null>(null);
  // what has been typed and printed (kept while you visit other pages), and the menu row the line being typed leads to
  const [log, setLog] = useState<Entry[]>([]);
  const history = useRef<string[]>([]);
  const entries = useRef(0);
  const [aim, setAim] = useState<string | null>(null);
  // a page on its way home: pouring into the liquid ("genie") or, without a picture of it, fading
  const [leaving, setLeaving] = useState<"genie" | "fade" | null>(null);
  const [focus, setFocus] = useState(false); // the terminal straightens, ready to go
  const glassRef = useRef<HTMLDivElement>(null);
  const undoGenie = useRef<() => void>(() => {});
  // how the terminal comes back when arriving home from another page: "genie" (pouring out of the liquid) or
  // "crt" (switching on)
  const [arrival, setArrival] = useState<"genie" | "crt" | null>(null);
  // set by the click on a page's way home: when, where the liquid gathers, and when the terminal is to pour out
  const comingBack = useRef<{ t0: number; dock: { x: number; y: number }; emergeAt: number } | null>(null);
  const busy = useRef(false);
  // the pages visited on this site, in order: going back (to the one before) drops the last; anything else adds
  // one. (Kept here, not in an effect, so "back" knows its target on the first render of each page.)
  const trail = useRef<string[]>([]);
  {
    const t = trail.current;
    if (t.length >= 2 && t[t.length - 2] === pathname) t.pop();
    else if (t[t.length - 1] !== pathname) t.push(pathname);
  }
  const prevPage = trail.current.length >= 2 ? trail.current[trail.current.length - 2] : null;

  // A page arrived: reset. Coming home from another page, bring the terminal back, decided before the first paint
  // so its resting state never flashes up first.
  useBeforePaint(() => {
    const from = prev.current;
    prev.current = pathname;
    busy.current = false;
    setTyped(null);
    setGhost(null);
    setLeaving(null);
    setFocus(false);
    undoGenie.current();
    undoGenie.current = () => {};
    const back = comingBack.current;
    comingBack.current = null;
    if (pathname !== "/" || !from || from === "/") return setArrival(null);
    const front = glassRef.current?.querySelector<HTMLElement>(".glass__front");
    const switchOn = () => {
      setArrival("crt");
      return window.setTimeout(() => setArrival(null), 900);
    };
    if (!back || !front) {
      const t = switchOn();
      return () => clearTimeout(t);
    }
    // the window pours back out of the liquid gathered at the dock, landing where the terminal rests. It needs
    // the window's picture: normally ready (taken while home was idle), else taken now, while the window is
    // still unseen; the liquid waits at the dock until the window starts to pour (blob:emerge)
    setArrival("genie");
    let alive = true;
    const timers: number[] = [];
    const emerge = () => window.dispatchEvent(new Event("blob:emerge"));
    void prepareNow(front).then(async (ok) => {
      if (!alive) return;
      if (!ok) {
        emerge();
        timers.push(switchOn());
        return;
      }
      // prepare snapshot & resting corners eagerly during the gather wait so emerge starts with zero stall
      const image = snapshotSync(front, "") ?? (await snapshot(front, ""));
      const quad = corners(front);
      const size = { w: front.offsetWidth, h: front.offsetHeight };
      if (!alive) return;
      const launch = () => {
        if (!alive) return;
        emerge();
        if (!image || !quad) {
          timers.push(switchOn());
          return;
        }
        const ms = EMERGE * 1000 * slow();
        const rest = toScreen(BLOB_HOME);
        // the liquid's centre as it glides back home (blob.ts, gatherAt and emerge)
        const at = (el: number) => {
          const q = easeInOut(el / ms);
          return { x: back.dock.x + (rest.x - back.dock.x) * q, y: back.dock.y + (rest.y - back.dock.y) * q };
        };
        let handedOff = false;
        let undo: () => void = () => {};
        const finish = () => {
          if (handedOff || !alive) return;
          handedOff = true;
          // the real window is drawn first, then the canvas goes (two frames on), so no gap shows between them
          setArrival(null);
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              undo();
              if (undoGenie.current === undo) undoGenie.current = () => {};
            }),
          );
        };
        undo = genie(image, quad, size, at, ms, radiusPx(1) * 0.75, true, finish);
        undoGenie.current = undo;
        // safety fallback if the tab was backgrounded and rAF paused
        timers.push(window.setTimeout(finish, ms + 250));
      };
      const wait = Math.max(0, back.t0 + back.emergeAt * 1000 * slow() - performance.now());
      if (wait <= 4) launch();
      else timers.push(window.setTimeout(launch, wait));
    });
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, [pathname]);

  // Coming back to a page the browser kept in its back-forward cache (the resume opens in this tab, so going back
  // from it does this): the page returns exactly as it was left, mid-transition. Put it back at rest: not busy,
  // no command typed, no row picked, the terminal and the page whole and visible, no genie left on screen.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      busy.current = false;
      comingBack.current = null;
      setTyped(null);
      setGhost(null);
      setLeaving(null);
      setFocus(false);
      setArrival(null);
      undoGenie.current();
      undoGenie.current = () => {};
      document.querySelectorAll<HTMLElement>("[data-picked]").forEach((el) => delete el.dataset.picked);
      document.querySelectorAll<HTMLElement>(".glass__front, .paper > main").forEach((el) => {
        el.style.visibility = "";
      });
      blobMode(pathname === "/" ? "one" : "burst");
    };
    addEventListener("pageshow", restored);
    return () => removeEventListener("pageshow", restored);
  }, [pathname]);

  const preview = useCallback((cmd: string | null) => {
    if (!busy.current) setGhost(cmd);
  }, []);

  const run = useCallback<Terminal["run"]>(
    (cmd, go, { file, typed: already }) => {
      const glass = matchMedia(GLASS).matches;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!glass || still) return go();
      if (busy.current) return;
      busy.current = true;
      // from a plain page back home: the page fades and the liquid gathers into one at the dock, ready for the
      // window to pour back out of it (the rest happens when home arrives, above)
      if (!home) {
        const dock = dockPoint(homeWindow());
        const main = document.querySelector<HTMLElement>(".paper > main");
        const page = main ? pageSnapshot(main) : null;
        comingBack.current = { t0: performance.now(), dock, emergeAt: page ? EMERGE_AT : EMERGE_AT_FADE };
        window.dispatchEvent(new CustomEvent("blob:gather", { detail: toWorld(dock) }));
        blobMode("one");
        if (page && main) {
          // the page in view pours into the liquid at the dock as the floating forms fly into it; home loads once
          // it is all in
          undoGenie.current = genie(
            page.image,
            page.quad,
            page.size,
            () => dock,
            PAGE_IN * 1000 * slow(),
            radiusPx(1) * 0.75,
          );
          main.style.visibility = "hidden"; // (at once, the same frame the picture takes its place)
          // the projects index is in the margin, not in the picture: it fades where it stands
          const index = main.querySelector<HTMLElement>(".scenes-index");
          if (index) {
            Object.assign(index.style, { visibility: "visible", transition: "opacity 200ms ease" });
            requestAnimationFrame(() => (index.style.opacity = "0"));
          }
          setLeaving("genie");
          setTimeout(go, PAGE_IN * 1000 * slow());
        } else {
          setLeaving("fade");
          setTimeout(go, LEAVE * 1000 * slow());
        }
        return;
      }
      const front = glassRef.current?.querySelector<HTMLElement>(".glass__front");
      // the resume: the command types, then the pdf opens in this tab
      if (file || !front) {
        let n = 0;
        setGhost(null);
        // (typed by hand: there is nothing left to type)
        if (already) {
          setTyped(cmd);
          return void setTimeout(go, 180);
        }
        setTyped("");
        const type = () => {
          n += 1;
          setTyped(cmd.slice(0, n));
          if (n < cmd.length) return setTimeout(type, 24);
          setTimeout(go, 180);
        };
        return void setTimeout(type, 60);
      }
      // from home, at once and from where everything is: the window pours into the liquid while it glides out
      const start = (image: HTMLCanvasElement | null) => {
        const quad = corners(front);
        if (!image || !quad) return go();
        const xs = [quad.tl.x, quad.tr.x, quad.br.x, quad.bl.x], ys = [quad.tl.y, quad.tr.y, quad.br.y, quad.bl.y];
        const top = Math.min(...ys);
        const dock = dockPoint({ right: Math.max(...xs), top, height: Math.max(...ys) - top });
        const from = toScreen(BLOB_HOME);
        const glideMs = DOCK_MOVE * 1000 * slow();
        const at = (el: number) => {
          const q = glide(el / glideMs);
          return { x: from.x + (dock.x - from.x) * q, y: from.y + (dock.y - from.y) * q };
        };
        undoGenie.current = genie(
          image,
          quad,
          { w: front.offsetWidth, h: front.offsetHeight },
          at,
          INHALE * 1000 * slow(),
          radiusPx(1) * 0.75,
        );
        front.style.visibility = "hidden";
        setGhost(null);
        setFocus(true); // the glass's edges fade where they stood
        window.dispatchEvent(new CustomEvent("blob:dock", { detail: toWorld(dock) }));
        blobMode("burst");
        // the page changes the moment the blob pops; without WebGL there is no pop, so a timer stands in
        let done = false;
        const once = () => {
          if (done) return;
          done = true;
          removeEventListener("blob:popped", once);
          go();
        };
        addEventListener("blob:popped", once);
        setTimeout(once, POP * 1000 * slow() + 600);
      };
      // fast synchronous path when the window's picture is already prepared (batches state updates into one render)
      const ready = snapshotSync(front, cmd);
      if (ready) {
        start(ready);
      } else {
        setGhost(null);
        void snapshot(front, cmd).then(start);
      }
    },
    [home],
  );

  // Run a line typed at the prompt (or a command clicked in the output). Going somewhere is the same transition as
  // clicking its row in the menu, which lights up as if it had been; everything else prints under the page.
  const exec = useCallback(
    (raw: string) => {
      const line = raw.trim().replace(/\s+/g, " ");
      // (not mid-transition, nor while the window is still pouring back out)
      if (!line || busy.current || glassRef.current?.dataset.arriving !== undefined) return;
      const h = history.current;
      if (h[h.length - 1] !== line) h.push(line);
      const action = resolve(line);
      if (action.do === "nothing") return;
      if (action.do === "clear") {
        setLog([]);
        bodyRef.current?.scrollTo({ top: 0 });
        return;
      }
      if (action.do === "go" && (action.dest.kind === "page" || action.dest.kind === "file")) {
        const { dest } = action;
        const file = dest.kind === "file";
        const row = glassRef.current?.querySelector<HTMLElement>(`[data-cmd="${dest.row}"]`);
        if (row) row.dataset.picked = "";
        return run(dest.cmd, () => (file ? (window.location.href = dest.href) : router.push(dest.href)), { file, typed: true });
      }
      entries.current += 1;
      const entry = { id: entries.current, line, action };
      setLog((l) => [...l.slice(-19), entry]);
      if (action.do === "theme") setTheme(action.to);
      if (action.do === "go") {
        if (action.dest.kind === "mail") window.location.href = action.dest.href;
        else window.open(action.dest.href, "_blank", "noopener");
      }
      if (action.do === "hire") {
        // the liquid pops for joy; the email opens once it has (it may cover the page)
        const still = !matchMedia(GLASS).matches || matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!still) window.dispatchEvent(new Event("blob:cheer"));
        setTimeout(() => (window.location.href = mailto(HIRE_SUBJECT)), still ? 0 : POP * 1000 + 350);
      }
    },
    [run, router],
  );

  // on the other pages, the picture of the page (for pouring it into the liquid on the way home), ahead of time
  // too, and again when the theme or the size changes
  useEffect(() => {
    if (home) return;
    let t = 0;
    const schedule = (ms: number) => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        const main = document.querySelector<HTMLElement>(".paper > main");
        if (main && matchMedia(GLASS).matches) preparePage(main);
      }, ms);
    };
    const again = () => schedule(400);
    // (the first one a few seconds in, not while the page is still arriving: it is a few hundred ms of work)
    schedule(2500);
    const theme = new MutationObserver(again);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", again);
    addEventListener("resize", again);
    return () => {
      clearTimeout(t);
      theme.disconnect();
      scheme.removeEventListener("change", again);
      removeEventListener("resize", again);
    };
  }, [home, pathname]);

  // the genie's picture of the window is taken ahead of time, while the page is idle, and again when the theme,
  // the size, the terminal's scroll or its output changes (genie.ts)
  useEffect(() => {
    if (!home) return;
    let t = 0;
    const schedule = (ms: number) => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        const front = glassRef.current?.querySelector<HTMLElement>(".glass__front");
        if (front && matchMedia(GLASS).matches) prepare(front);
      }, ms);
    };
    const again = () => schedule(400);
    // pre-warm html-to-image & inlined fonts quietly after initial entrance, then take the picture once idle
    const warmT = window.setTimeout(() => {
      if (matchMedia(GLASS).matches) warmCapture();
    }, 1000);
    schedule(2500);
    const theme = new MutationObserver(again);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const body = bodyRef.current;
    if (body) theme.observe(body, { attributes: true, attributeFilter: ["data-log"] }); // (something was printed)
    scheme.addEventListener("change", again);
    addEventListener("resize", again);
    body?.addEventListener("scroll", again, { passive: true });
    return () => {
      clearTimeout(warmT);
      clearTimeout(t);
      theme.disconnect();
      scheme.removeEventListener("change", again);
      removeEventListener("resize", again);
      body?.removeEventListener("scroll", again);
    };
  }, [home]);

  // on the glass the page never scrolls; the wheel scrolls the terminal's output wherever the pointer is
  useEffect(() => {
    const wheel = (e: WheelEvent) => {
      const body = bodyRef.current;
      if (!body || !matchMedia(GLASS).matches || body.contains(e.target as Node)) return;
      body.scrollBy({ top: e.deltaY });
    };
    addEventListener("wheel", wheel, { passive: true });
    return () => removeEventListener("wheel", wheel);
  }, []);

  const newest = log[log.length - 1]?.id;
  const ctxValue = useMemo(() => ({ run, exec, preview, aim, prev: prevPage }), [run, exec, preview, aim, prevPage]);

  return (
    <TerminalContext.Provider value={ctxValue}>
      <GlassScene mode={home ? "one" : "burst"} />
      {home ? (
        <div>
          <div
            ref={glassRef}
            className="glass"
            data-glass
            data-on={arrival === "crt" || undefined}
            data-arriving={arrival === "genie" || undefined}
            data-focus={focus || undefined}
          >
            <div className="glass__face glass__face--back" aria-hidden="true" />
            <div className="glass__face glass__face--top" aria-hidden="true" />
            <div className="glass__face glass__face--bottom" aria-hidden="true" />
            <div className="glass__face glass__face--left" aria-hidden="true" />
            <div className="glass__face glass__face--right" aria-hidden="true" />
            <div className="glass__front">
              {/* where its corners are on screen, tilt included, for the genie */}
              <span className="glass__pin" data-pin="tl" aria-hidden="true" />
              <span className="glass__pin" data-pin="tr" aria-hidden="true" />
              <span className="glass__pin" data-pin="br" aria-hidden="true" />
              <span className="glass__pin" data-pin="bl" aria-hidden="true" />
              <div className="glass__bar" aria-hidden="true">
                <i />
                <i />
                <i />
                <span>avinav@uoft: ~</span>
              </div>
              <div ref={bodyRef} className="glass__body" data-log={newest}>
                {children}
                <Output log={log} />
              </div>
              {/* the input line under the output: type a command, or hover an option to see its command and click to
                  run it */}
              <Prompt
                running={typed}
                preview={ghost}
                history={history}
                printed={log.length > 0}
                exec={exec}
                onAim={setAim}
              />
              <div className="glass__glare" aria-hidden="true" />
            </div>
          </div>
        </div>
      ) : (
        <div className="paper" data-leaving={leaving ?? undefined}>
          {children}
        </div>
      )}
    </TerminalContext.Provider>
  );
}

// a terminal prompt line; only shown on the glass terminal
export function Cmd({ children }: { children: string }) {
  return (
    <p className="glass__cmd" aria-hidden="true">
      <b>$</b> {children}
    </p>
  );
}

// A link that runs the transition before going (see TerminalShell). `cmd` is what home's prompt types; `file`
// is a plain navigation after the command (the resume). Modifier clicks behave as usual.
export function TermLink({
  href,
  cmd,
  file = false,
  back = false,
  className,
  children,
}: {
  href: string;
  cmd: string;
  file?: boolean;
  back?: boolean; // href is the page before this one: go there with the browser's back (it keeps your scroll)
  className?: string;
  children: ReactNode;
}) {
  const term = useContext(TerminalContext);
  const router = useRouter();
  const click = (e: React.MouseEvent) => {
    if (!term || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    // the picked row keeps its highlight as a plain background, which the genie's snapshot can draw
    (e.currentTarget as HTMLElement).dataset.picked = "";
    term.run(cmd, () => (file ? (window.location.href = href) : back ? router.back() : router.push(href)), { file });
  };
  const show = () => term?.preview(cmd);
  const hide = () => term?.preview(null);
  const props = {
    className,
    "data-cmd": cmd,
    "data-aim": term?.aim === cmd ? "" : undefined, // (what is being typed leads here)
    onClick: click,
    onMouseEnter: show,
    onMouseLeave: hide,
    onFocus: show,
    onBlur: hide,
  };
  if (file)
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  return (
    <Link href={href} {...props}>
      {children}
    </Link>
  );
}

// the page on this site you came to this one from, or null (came straight here)
export function usePrevPage() {
  return useContext(TerminalContext)?.prev ?? null;
}
