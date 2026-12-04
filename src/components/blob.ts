// The lavender liquid form behind the home page's glass terminal (three.js). Loaded only on wide screens with a mouse.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  BLOB_HOME, DOCK_MOVE, DOCK_SCALE, EMERGE, GATHER, POP, glide, slow as slowFactor,
} from "./transition";
import { FORMS, buildForm, makeParts, pose, type Form, type Parts } from "./forms";
import { beat, idleFor, interval, nudge } from "./pace";

const LAV = new THREE.Color("#a78bfa");

type Stage = {
  renderer: THREE.WebGLRenderer;
  resolution: (scale: number) => void; // render at this fraction of the full pixel ratio (frame-rate keeper)
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pointer: THREE.Vector2; // -1..1 across the window
  still: boolean;
  setEnv: (env: THREE.Texture, pmrem: THREE.PMREMGenerator) => void;
  dispose: () => void;
};

// the sharpest it renders: the screen's pixel ratio, up to 1.25. The canvas covers the whole window and the liquid
// is soft and glossy, so more pixels than that cost a lot and look no different.
const fullRatio = () => Math.min(devicePixelRatio || 1, 1.25);

function stage(el: HTMLElement, fov = 32, onResize: () => void = () => {}): Stage {
  performance.mark("liquid:start");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  performance.mark("liquid:context");
  let scale = 1, bw = 0, bh = 0;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  let env: THREE.Texture | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  const pointer = new THREE.Vector2();
  const move = (e: PointerEvent) => pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  addEventListener("pointermove", move, { passive: true });
  const size = (redraw: boolean) => {
    const w = el.clientWidth, h = el.clientHeight;
    const pr = fullRatio() * scale;
    const nextW = Math.round(w * pr), nextH = Math.round(h * pr);
    if (nextW === bw && nextH === bh) return;
    bw = nextW; bh = nextH;
    // (size and pixel ratio in one go: the canvas's buffer is reallocated once, not twice)
    renderer.setDrawingBufferSize(w, h, pr);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    if (redraw) onResize();
  };
  size(false);
  const ro = new ResizeObserver(() => size(true));
  ro.observe(el);
  return {
    renderer, scene, camera, pointer,
    resolution: (next: number) => {
      if (Math.abs(next - scale) < 0.01) return;
      scale = next;
      size(false);
    },
    setEnv: (t, p) => {
      env = t;
      pmrem = p;
      scene.environment = t;
    },
    still: matchMedia("(prefers-reduced-motion: reduce)").matches,
    dispose: () => {
      removeEventListener("pointermove", move);
      ro.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      env?.dispose(); pmrem?.dispose(); renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

// The render loop, paced by pace.ts (native refresh rate while active, 30 at rest). It also keeps the frame rate
// up on slower machines: if frames come clearly further apart than it aims for, it renders the canvas at a lower
// resolution, a step at a time (never mid-transition); when there is room again, it steps back up.
function run(s: Stage, frame: (t: number, dt: number) => void, canAdapt: () => boolean) {
  let raf = 0, last = performance.now();
  let sum = 0, n = 0, scale = 1, calm = 0, since = performance.now();
  const STEPS = [1, 0.85, 0.7, 0.55];
  const tick = (t: number) => {
    if (!s.still) raf = requestAnimationFrame(tick);
    if (!beat(t)) return;
    const gap = t - last;
    const dt = Math.min(gap / 1000, 0.05); last = t;
    if (gap > 0 && gap < 1000) { // (longer gaps are the tab in the background, not slow frames)
      sum += gap / interval(t);
      n++;
    }
    // about once a second when settled (never mid-transition), judge how it has been going
    if (n >= 6 && t - since > 1000) {
      since = t;
      if (canAdapt()) {
        const avg = sum / n, k = STEPS.indexOf(scale);
        if (avg > 1.45 && k < STEPS.length - 1) {
          scale = STEPS[k + 1];
          s.resolution(scale);
          calm = 0;
        } else if (avg < 1.15 && k > 0 && ++calm >= 4) {
          scale = STEPS[k - 1];
          s.resolution(scale);
          calm = 0;
        }
      }
      sum = n = 0;
    }
    frame(t / 1000, dt);
    s.renderer.render(s.scene, s.camera);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

// Direct indexed subdivided icosahedron (radius 1.5) with shared vertices and analytical unit normals:
// avoids building 6x redundant vertices and string-hashing them via mergeVertices on the main thread.
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_V = [
  -1, PHI, 0,  1, PHI, 0,  -1, -PHI, 0,  1, -PHI, 0,
  0, -1, PHI,  0, 1, PHI,  0, -1, -PHI,  0, 1, -PHI,
  PHI, 0, -1,  PHI, 0, 1,  -PHI, 0, -1,  -PHI, 0, 1,
];
const ICO_F = [
  0, 11, 5,  0, 5, 1,  0, 1, 7,  0, 7, 10,  0, 10, 11,
  1, 5, 9,  5, 11, 4,  11, 10, 2,  10, 7, 6,  7, 1, 8,
  3, 9, 4,  3, 4, 2,  3, 2, 6,  3, 6, 8,  3, 8, 9,
  4, 9, 5,  2, 4, 11,  6, 2, 10,  8, 6, 7,  9, 8, 1,
];

function sphere(detail: number) {
  const R = 1.5;
  const cols = detail + 1;
  const vCount = 10 * cols * cols + 2;
  const pos = new Float32Array(vCount * 3);
  const norm = new Float32Array(vCount * 3);
  const idx = new Uint16Array(60 * cols * cols);
  let vCursor = 0;
  const pushVert = (x: number, y: number, z: number) => {
    const inv = 1 / Math.hypot(x, y, z);
    const nx = x * inv, ny = y * inv, nz = z * inv;
    const o = vCursor * 3;
    pos[o] = nx * R; pos[o + 1] = ny * R; pos[o + 2] = nz * R;
    norm[o] = nx; norm[o + 1] = ny; norm[o + 2] = nz;
    return vCursor++;
  };
  for (let i = 0; i < 12; i++) pushVert(ICO_V[i * 3], ICO_V[i * 3 + 1], ICO_V[i * 3 + 2]);

  const edgeCache = new Map<number, number>();
  const edgeVert = (u: number, v: number, step: number) => {
    const lo = u < v ? u : v, hi = u < v ? v : u;
    const s = u < v ? step : cols - step;
    const key = (lo * 12 + hi) * cols + s;
    let id = edgeCache.get(key);
    if (id === undefined) {
      const t = step / cols, mt = 1 - t;
      const uo = u * 3, vo = v * 3;
      id = pushVert(
        pos[uo] * mt + pos[vo] * t,
        pos[uo + 1] * mt + pos[vo + 1] * t,
        pos[uo + 2] * mt + pos[vo + 2] * t,
      );
      edgeCache.set(key, id);
    }
    return id;
  };

  let iCursor = 0;
  const rows: number[][] = Array.from({ length: cols + 1 }, (_, i) => new Array<number>(i + 1));
  for (let f = 0; f < 20; f++) {
    const a = ICO_F[f * 3], b = ICO_F[f * 3 + 1], c = ICO_F[f * 3 + 2];
    const ao = a * 3, bo = b * 3, co = c * 3;
    const ax = pos[ao], ay = pos[ao + 1], az = pos[ao + 2];
    const bx = pos[bo], by = pos[bo + 1], bz = pos[bo + 2];
    const cx = pos[co], cy = pos[co + 1], cz = pos[co + 2];
    for (let i = 0; i <= cols; i++) {
      const row = rows[i];
      for (let j = 0; j <= i; j++) {
        if (i === 0) row[j] = a;
        else if (i === cols && j === 0) row[j] = b;
        else if (i === cols && j === cols) row[j] = c;
        else if (j === 0) row[j] = edgeVert(a, b, i);
        else if (j === i) row[j] = edgeVert(a, c, i);
        else if (i === cols) row[j] = edgeVert(b, c, j);
        else {
          const wb = (i - j) / cols, wc = j / cols, wa = 1 - wb - wc;
          row[j] = pushVert(wa * ax + wb * bx + wc * cx, wa * ay + wb * by + wc * cy, wa * az + wb * bz + wc * cz);
        }
      }
    }
    for (let i = 0; i < cols; i++) {
      const r0 = rows[i], r1 = rows[i + 1];
      for (let j = 0; j <= i; j++) {
        idx[iCursor++] = r0[j];
        idx[iCursor++] = r1[j];
        idx[iCursor++] = r1[j + 1];
        if (j < i) {
          idx[iCursor++] = r0[j];
          idx[iCursor++] = r1[j + 1];
          idx[iCursor++] = r0[j + 1];
        }
      }
    }
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
  m.setIndex(new THREE.BufferAttribute(idx, 1));
  return m;
}

const NOISE = /* glsl */ `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+2.0*C.xxx; vec3 x3=x0-1.0+3.0*C.xxx;
  i=mod(i,289.0);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=1.0/7.0; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
uniform float uTime; uniform vec3 uPull; uniform float uAmp;
vec3 warp(vec3 p){
  vec3 n=normalize(p);
  float d=(snoise(p*0.9+vec3(0.0,0.0,uTime*0.22))*0.28+snoise(p*2.1-uTime*0.15)*0.07)*uAmp;
  float pull=0.0;
  float pl2=dot(uPull,uPull);
  if(pl2>1e-8){
    float pl=sqrt(pl2);
    float dp=max(dot(n,uPull/pl),0.0);
    float dp2=dp*dp;
    pull=dp2*dp2*dp2*pl*0.35;
  }
  return p+n*(d+pull);
}
`;

export type BlobMode = "one" | "burst";

// small deterministic random, so the droplets have the same sizes and moods every visit
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (a: number, b: number, x: number) => {
  const q = clamp01((x - a) / (b - a));
  return q * q * (3 - 2 * q);
};
const easeInOut = (q: number) => (q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2);
const easeOutBack = (q: number) => 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2);

// "one": a single liquid form beside the home terminal. dock(): it glides out beside the terminal. "burst": the
// terminal pours into it (genie.ts) while it reaches for it; it swells faster and faster and pops, flinging droplets
// across the screen, which drift freely, bounce off the edges and each other, and slide away from the cursor.
// Going back, the droplets gather into one again. setForm(): on the projects page each droplet melts and comes
// out as something from the project in the middle of the screen (forms.ts), one after another.
export function mountBlobs(el: HTMLElement, initial: BlobMode) {
  let ready = false, disposed = false, stop = () => {};
  const s = stage(el, 30, () => { bounds(); draw(); });
  s.camera.position.set(0, 0, 10.5);
  const draw = () => {
    if (ready) s.renderer.render(s.scene, s.camera);
  };
  const time = { value: 0 };
  const mats: THREE.MeshPhysicalMaterial[] = [];
  const glassMats: THREE.MeshPhysicalMaterial[] = [];
  // how see-through the glass shapes are, face-on (their edges, and anything they reflect, are more solid)
  const glassOpacity = { value: 0.3 };
  // the colour glass takes on at its edges, where you look through more of it: deeper on a light page, brighter
  // on a dark one
  const glassRim = { value: new THREE.Color("#6d4fe0") };
  // glass: see-through, like the shapes on the projects page; otherwise the solid, glossy liquid
  const makeMat = (amp: number, glass = false) => {
    const pull = { value: new THREE.Vector3() };
    const ampU = { value: amp };
    const mat = new THREE.MeshPhysicalMaterial({
      color: LAV, roughness: 0.08, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05,
      iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 520], sheen: 0.4, sheenColor: new THREE.Color("#e9e3ff"),
      transparent: glass,
    });
    mat.customProgramCacheKey = () => (glass ? "glass" : "liquid");
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.uniforms.uPull = pull;
      sh.uniforms.uAmp = ampU;
      if (glass) {
        // glass, roughly: clear face-on, denser toward the edges (fresnel), and solid wherever it reflects light
        sh.uniforms.uGlass = glassOpacity;
        sh.uniforms.uRim = glassRim;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uGlass; uniform vec3 uRim;")
          .replace("#include <opaque_fragment>", `
            float facing = abs(dot(normalize(geometryNormal), geometryViewDir));
            float edge = pow(1.0 - facing, 1.6);
            float shine = clamp(dot(totalSpecular, vec3(0.3, 0.59, 0.11)) * 1.2, 0.0, 1.0);
            outgoingLight = mix(outgoingLight, uRim, edge * 0.6);
            diffuseColor.a = clamp(max(mix(uGlass, 0.95, edge), shine * 0.8), 0.0, 1.0);
            #include <opaque_fragment>`);
      }
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>\n${NOISE}`)
        .replace("#include <beginnormal_vertex>", `
          vec3 wp = warp(position);
          vec3 tng = normalize(cross(normal, abs(normal.y) < 0.99 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0)));
          vec3 btg = normalize(cross(normal, tng));
          float e = 0.01;
          vec3 objectNormal = normalize(cross(warp(position + tng*e) - wp, warp(position + btg*e) - wp));
          if (dot(objectNormal, normal) < 0.0) objectNormal = -objectNormal;
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3(tangent.xyz);
          #endif`)
        .replace("#include <begin_vertex>", "vec3 transformed = wp;");
    };
    mats.push(mat);
    if (glass) glassMats.push(mat);
    return { mat, pull, amp: ampU };
  };

  // the big one, where it sits beside the home terminal
  const HOME = new THREE.Vector3(BLOB_HOME.x, BLOB_HOME.y, 0), HOME_S = 1.25, HOME_R = 1.5 * HOME_S;
  // how big it has swelled when it gives (a multiple of its size at the dock)
  const PEAK = 1.5;
  // the way to the terminal from the dock: left, toward the viewer
  const TOWARD = new THREE.Vector3(-1, 0, 0.7).normalize();
  // where it waits for the terminal to pour in (set by dock()), and how long it has been gliding there
  const DOCK = HOME.clone();
  let dockAge = -1;
  // where the droplets gather when coming home the long way (gatherAt), or null to gather straight home
  let gather: THREE.Vector3 | null = null;
  // when (in seconds since the click) the window starts pouring back out: told by emerge(); until then it waits,
  // full, at the dock (a few seconds at most)
  let emergeAt = Infinity;
  const big = makeMat(1);
  const blob = new THREE.Mesh(sphere(36), big.mat); // (13.7k shared vertices: smooth silhouette, ~43% fewer shader verts)
  blob.position.copy(HOME);
  s.scene.add(blob);

  // the droplets: each is a small physical body
  const N = 12, rnd = seeded(2027);
  const smallGeo = sphere(12); // (1.7k shared vertices per small droplet: sub-pixel smooth, ~62% less vertex work)
  const drops = Array.from({ length: N }, (_, i) => {
    const dm = makeMat(0.42); // calmer: droplets, not rocks
    const mesh = new THREE.Mesh(smallGeo, dm.mat);
    mesh.visible = false;
    s.scene.add(mesh);
    const ang = (i / N) * Math.PI * 2 + rnd() * 0.5, lift = (rnd() - 0.5) * 1.2;
    return {
      mesh,
      amp: dm.amp,
      size: 0.1 + rnd() * 0.19,
      dir: new THREE.Vector3(Math.cos(ang), Math.sin(ang), lift * 0.4).normalize(), // which way it is flung
      kick: 6.5 + rnd() * 4.5,
      home: new THREE.Vector3(),
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      from: new THREE.Vector3(), // where it was when a gather began
      z: -1.4 + rnd() * 1.9,
      wf: 0.08 + rnd() * 0.12, wp: rnd() * 6.28,
      spin: (rnd() - 0.5) * 0.6, ph: rnd() * 6.28,
      // its shape: settled on `cur` (-1: a droplet, else an index into FORMS); while `mt` < 1 it is melting from
      // `old` into `next` (mt < 0: waiting its turn, `lag` seconds after the others)
      cur: -1, old: -1, next: -1, mt: 1, lag: rnd() * 0.45,
      shapes: null as Partial<Record<Form, THREE.Group>> | null,
      shapeMat: null as THREE.MeshPhysicalMaterial | null,
      shapeAmp: null as { value: number } | null,
    };
  });

  // the shapes are built incrementally (one form per idle slice, well after the initial fade-in) or prioritized
  // when a page asks for a specific form via setForm()
  let parts: Parts | null = null;
  const shapeCache = new Map<string, THREE.BufferGeometry>();
  const builtForms = new Set<Form>();
  let want = -1; // the shape asked for, -1 for droplets
  const MELT = 0.8, MELT_HOME = 0.45; // seconds to melt from one shape into another; faster when gathering home
  const ensureShapeBase = () => {
    if (parts) return;
    parts = makeParts();
    drops.forEach((d) => {
      const m = makeMat(0.04, true);
      d.shapeMat = m.mat;
      d.shapeAmp = m.amp;
      d.shapes = {};
    });
  };
  const buildOneForm = (f: Form) => {
    if (builtForms.has(f) || disposed) return;
    ensureShapeBase();
    drops.forEach((d, i) => {
      const g = buildForm(f, d.shapeMat!, parts!, shapeCache, i);
      d.shapes![f] = g;
      s.scene.add(g);
    });
    builtForms.add(f);
    theme();
    // compile shaders using a single representative droplet (all 12 share the same programs)
    const sample = drops[0].shapes![f];
    if (sample && ready) {
      sample.visible = true;
      s.renderer.compileAsync(s.scene, s.camera).catch(() => {});
      sample.visible = false;
    }
  };
  let shapeTimer = 0, shapeIdle = 0, shapeRaf = 0;
  const clearShapeTimers = () => {
    clearTimeout(shapeTimer); shapeTimer = 0;
    if (shapeIdle) { (window.cancelIdleCallback ?? clearTimeout)(shapeIdle); shapeIdle = 0; }
    if (shapeRaf) { cancelAnimationFrame(shapeRaf); shapeRaf = 0; }
  };
  const nextUnbuilt = (): Form | null => {
    if (want >= 0 && !builtForms.has(FORMS[want])) return FORMS[want];
    for (const f of FORMS) if (!builtForms.has(f)) return f;
    return null;
  };
  const pumpShapes = (urgent: boolean) => {
    if (disposed) return;
    const f = nextUnbuilt();
    if (!f) return;
    if (!urgent && !idleFor(600)) {
      shapeTimer = window.setTimeout(() => pumpShapes(false), 500);
      return;
    }
    buildOneForm(f);
    const more = nextUnbuilt();
    if (!more) return;
    if (want >= 0 && more === FORMS[want]) {
      shapeRaf = requestAnimationFrame(() => pumpShapes(true));
    } else if (window.requestIdleCallback) {
      shapeIdle = window.requestIdleCallback(() => pumpShapes(false), { timeout: 3000 });
    } else {
      shapeTimer = window.setTimeout(() => pumpShapes(false), 300);
    }
  };
  const scheduleShapes = (delayMs: number) => {
    if (disposed || builtForms.size === FORMS.length) return;
    clearShapeTimers();
    shapeTimer = window.setTimeout(() => {
      if (window.requestIdleCallback) {
        shapeIdle = window.requestIdleCallback(() => pumpShapes(false), { timeout: 3000 });
      } else {
        pumpShapes(false);
      }
    }, delayMs);
  };

  const HALF_H = 10.5 * Math.tan(THREE.MathUtils.degToRad(15));
  let halfW = 1, halfH = HALF_H, lastAspect = -1;
  const bounds = () => {
    if (s.camera.aspect === lastAspect) return;
    lastAspect = s.camera.aspect;
    halfH = HALF_H;
    halfW = halfH * lastAspect;
  };
  bounds();
  // a calm spread across the whole screen, for arriving on a page directly
  // each droplet's place in an even spread across the screen, 4 across and 3 down, a little loose: two columns
  // in each margin, so as many as possible float where they are seen rather than behind the text
  const COLS = [-0.92, -0.74, 0.74, 0.92]; // (well clear of the text column, which they'd otherwise compete with)
  const spot = (d: { wp: number; wf: number; z: number }, i: number, out: THREE.Vector3) => {
    const c = i % 4, r = Math.floor(i / 4);
    return out.set((COLS[c] + (d.wp / 6.28 - 0.5) * 0.12) * halfW, (0.7 - r * 0.7 + (d.wf - 0.14) * 2) * halfH, d.z);
  };
  const scatter = () => {
    bounds();
    drops.forEach((d, i) => {
      spot(d, i, d.pos);
      d.vel.set(0, 0, 0);
    });
  };
  // how far a droplet coasts for each unit of speed it is thrown with, under the drag below (simulated)
  const COAST = 0.485;

  const key = new THREE.DirectionalLight("#ffffff", 1.2); key.position.set(3, 4, 5); s.scene.add(key);
  const rim = new THREE.DirectionalLight("#c4b5fd", 2.4); rim.position.set(-5, -1, -2); s.scene.add(rim);
  // dark mode: a deeper lavender with dimmer reflections and lower exposure, so it glows rather than shines
  const theme = () => {
    const set = document.documentElement.dataset.theme;
    const dark = set ? set === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    for (const m of mats) {
      m.color.set(dark ? "#4a3596" : LAV);
      // softer, broader highlights in the dark: sharp white ones would be brighter than the text beside them
      m.roughness = dark ? 0.22 : 0.08;
      m.clearcoatRoughness = dark ? 0.25 : 0.05;
      m.envMapIntensity = dark ? 0.22 : 1;
      m.sheen = dark ? 0.15 : 0.4;
      m.iridescence = dark ? 0.45 : 1;
    }
    // the glass shapes stay lighter than the liquid in the dark, so they read as glass, not as dark solids
    for (const m of glassMats) {
      m.color.set(dark ? "#7a62d8" : LAV);
      m.envMapIntensity = dark ? 0.5 : 1;
    }
    glassOpacity.value = dark ? 0.26 : 0.3;
    glassRim.value.set(dark ? "#cbbcff" : "#6d4fe0");
    if (parts) {
      parts.metal.color.set(dark ? "#7a7590" : "#d9d6e2");
      for (const m of parts.ink) m.color.set(dark ? "#e9e3ff" : "#3b2a8a");
      parts.display.color.set(dark ? "#c4b5fd" : "#b9a3ff");
      parts.dark.color.set(dark ? "#0d0a14" : "#1d1730");
    }
    key.intensity = dark ? 0.35 : 1.2;
    rim.intensity = dark ? 0.9 : 2.4;
    s.renderer.toneMappingExposure = dark ? 0.5 : 1;
  };
  theme();
  const watch = new MutationObserver(() => { theme(); draw(); });
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  const onScheme = () => { theme(); draw(); };
  scheme.addEventListener("change", onScheme);

  // the timeline: mode, and seconds since it last changed (wall clock, so slow machines are choppier, not slower)
  let mode: BlobMode = initial, since = 99, t = 0, wall = performance.now(), popped = initial === "burst";
  if (initial === "burst") scatter();
  const pull = new THREE.Vector3(), cursor = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const invQ = new THREE.Quaternion();

  const update = (dt: number) => {
    const now = performance.now();
    const slow = slowFactor();
    const step = Math.min((now - wall) / 1000, 0.25 * slow) / slow;
    since += step;
    if (dockAge >= 0) dockAge += step;
    dt /= slow;
    wall = now;
    time.value = t;
    bounds();

    // the big one: leans toward the cursor; swells and pops on a burst; regrows at the end of a gather
    // (the stage is the whole window, so the pointer's place in it is the pointer's place in the window; no
    // measuring the page every frame)
    const dx = s.pointer.x, dy = s.pointer.y;
    tmp.set(dx, dy, 0.8).multiplyScalar(Math.min(1, 1.6 / Math.max(Math.hypot(dx, dy), 0.6)));
    pull.lerp(tmp, 0.05);
    blob.rotation.y = t * 0.12; blob.rotation.x = Math.sin(t * 0.3) * 0.2;
    invQ.copy(blob.quaternion).invert();
    big.pull.value.copy(pull).applyQuaternion(invQ);
    let bigScale = 1, bigAmp = 1;
    if (mode === "burst") {
      // one crescendo from the click, no stops: it glides out to meet the window as the window starts to pour
      // in; it fills as the window does, faster and faster, and the swell runs straight on into the pop
      const g = dockAge >= 0 ? glide(dockAge / DOCK_MOVE) : 1;
      blob.position.lerpVectors(HOME, DOCK, g);
      const u = clamp01(since / POP);
      if (since < POP) {
        bigScale = (1 + (DOCK_SCALE - 1) * g) * (1 + (PEAK - 1) * u * u);
        bigAmp = 1 + 1.8 * u * u;
      } else bigScale = 0;
      // a mouth of its surface reaches toward the window as it pours in
      const reach = smoothstep(0, 0.3, u) * (1 - 0.6 * smoothstep(0.75, 1, u));
      tmp.copy(pull).lerp(tmp2.copy(TOWARD).multiplyScalar(1.7), reach);
      big.pull.value.copy(tmp).applyQuaternion(invQ);
    } else if (dockAge >= 0) {
      // gliding out beside the terminal (the burst begins on the same click, so this is only ever a moment)
      const q = glide(dockAge / DOCK_MOVE);
      blob.position.lerpVectors(HOME, DOCK, q);
      bigScale = 1 + (DOCK_SCALE - 1) * q;
    } else if (gather && since < 99) {
      // coming home the long way (gatherAt): the droplets fly together into one at the dock, full, with the
      // window inside; as the window pours back out (a reverse genie, from emerge()), it empties, reaching after
      // it, and glides back to its place behind the terminal
      if (emergeAt === Infinity && since > 3) emergeAt = since; // no window came: go home anyway
      const e = clamp01((since - emergeAt) / EMERGE), m = easeInOut(e);
      const FULL = DOCK_SCALE * 1.3;
      blob.position.lerpVectors(gather, HOME, m);
      bigScale = since < emergeAt
        ? FULL * Math.max(0, easeOutBack(clamp01(since / (GATHER + 0.06))))
        : FULL + (1 - FULL) * m;
      bigAmp = 1 + 0.8 * (1 - m);
      const reach = Math.sin(Math.PI * e) * 0.8;
      tmp.copy(pull).lerp(tmp2.copy(TOWARD).multiplyScalar(1.7), reach);
      big.pull.value.copy(tmp).applyQuaternion(invQ);
    } else {
      blob.position.copy(HOME);
      bigScale = since >= 99 ? 1 : Math.max(0, easeOutBack(clamp01((since - 0.55) / 0.5)));
    }
    big.amp.value = bigAmp;
    blob.scale.setScalar(HOME_S * bigScale);
    blob.visible = bigScale > 0.002;

    // the moment it pops: every droplet leaves the big one's surface, flung outward
    if (mode === "burst" && since >= POP && !popped) {
      popped = true;
      window.dispatchEvent(new Event("blob:popped")); // the terminal changes page on this, the canvas drops back
      // each is thrown toward its own place in the spread, hard enough to get there (the far side of the screen
      // included), give or take a little, so they fill the screen evenly rather than piling up near the pop
      drops.forEach((d, i) => {
        spot(d, i, tmp);
        d.dir.copy(tmp).sub(blob.position).setZ((tmp.z - blob.position.z) * 0.3).normalize();
        d.pos.copy(blob.position).addScaledVector(d.dir, HOME_R * DOCK_SCALE * PEAK * 0.7);
        const far = Math.hypot(tmp.x - d.pos.x, tmp.y - d.pos.y);
        d.vel.copy(d.dir).multiplyScalar((far / COAST) * (0.92 + ((d.kick - 6.5) / 4.5) * 0.16));
      });
    }
    // the droplets
    cursor.set(s.pointer.x * halfW, s.pointer.y * halfH, 0);
    const out = mode === "burst" && since >= POP;
    for (const d of drops) {
      if (mode === "burst") {
        if (!out) { shape(d, 0, d.cur, MELT, 0); continue; }
        const age = since - POP;
        // free floating: wander, drag, the walls, each other, and the cursor
        const a = d.wp + t * d.wf * 6.28;
        tmp.set(Math.cos(a), Math.sin(a * 0.8), 0).multiplyScalar(0.34);
        d.vel.x += (tmp.x - d.vel.x) * 0.5 * dt;
        d.vel.y += (tmp.y - d.vel.y) * 0.5 * dt;
        d.vel.multiplyScalar(Math.exp(-(age < 1.5 ? 1.6 : 0.6) * dt));
        d.vel.z += (d.z + Math.sin(t * 0.4 + d.ph) * 0.4 - d.pos.z) * 1.5 * dt;
        const rad = 1.5 * d.size;
        const wx = halfW - rad * 1.3, wy = halfH - rad * 1.3; // bounce back before reaching the edge
        if (d.pos.x > wx) d.vel.x -= (d.pos.x - wx) * 16 * dt;
        if (d.pos.x < -wx) d.vel.x -= (d.pos.x + wx) * 16 * dt;
        if (d.pos.y > wy) d.vel.y -= (d.pos.y - wy) * 16 * dt;
        if (d.pos.y < -wy) d.vel.y -= (d.pos.y + wy) * 16 * dt;
        tmp.copy(d.pos).sub(cursor); tmp.z = 0;
        const cd = tmp.length(), reach = 1.9;
        if (cd < reach && cd > 0.001) d.vel.addScaledVector(tmp, (((reach - cd) / reach) * 9 * dt) / cd);
        for (const o of drops) {
          if (o === d) continue;
          tmp2.copy(d.pos).sub(o.pos);
          const dd = tmp2.length(), min = 1.5 * (d.size + o.size) * 1.05;
          if (dd < min && dd > 0.001) d.vel.addScaledVector(tmp2, ((min - dd) * 4 * dt) / dd);
        }
        d.pos.addScaledVector(d.vel, dt);
        // it leaves the big one already big, and settles to its own size; once they have spread out, they take
        // the shape asked for
        shape(d, d.size * (1 + 0.5 * Math.exp(-age * 5)), age > 0.8 ? want : d.cur, MELT, step);
      } else {
        // gathering home: fly back toward the big one, melting back into droplets and shrinking into it as it
        // regrows
        if (since >= 99) {
          shape(d, 0, -1, MELT_HOME, dt);
          d.cur = d.old = d.next = -1;
          d.mt = 1;
          continue;
        }
        // (to the dock, when coming home the long way, and quicker)
        const q = easeInOut(clamp01(since / (gather ? GATHER : 0.75)));
        tmp.copy(gather ?? HOME).addScaledVector(d.dir, HOME_R * 0.45);
        d.pos.lerpVectors(d.from, tmp, q);
        const shrink = gather ? clamp01((since - GATHER * 0.5) / (GATHER * 0.5)) : clamp01((since - 0.45) / 0.35);
        shape(d, d.size * (1 - shrink), -1, MELT_HOME, step);
      }
    }
  };

  // A droplet at `size`, taking on shape `target` (`dt`: wall-clock seconds, so it keeps time on a slow machine).
  // From one shape to the next it goes straight across: the old one spins away, wobbling and shrinking, as the new
  // one grows in its place and turns into position. Only a droplet becoming a shape (arriving on the page), or a
  // shape becoming a droplet (scrolling above the projects, going home), passes through the liquid.
  const shape = (d: (typeof drops)[number], size: number, target: number, melt: number, dt: number) => {
    const targetReady = target < 0 || !!(d.shapes && d.shapes[FORMS[target]]);
    if (d.mt >= 1 && d.cur !== target && targetReady) {
      d.old = d.cur;
      d.next = target;
      d.mt = mode === "burst" ? -d.lag / melt : 0;
    } else if (d.mt < 0.2 && d.next !== target && targetReady) {
      // asked for something else before the new shape has shown: go there instead
      d.next = target;
      if (d.next === d.old) d.mt = 1;
    }
    if (d.mt < 1) {
      d.mt += dt / melt;
      if (d.mt >= 1) {
        d.mt = 1;
        d.cur = d.next;
      }
    }
    const settled = d.mt >= 1;
    const q = settled ? 1 : clamp01(d.mt);
    const from = settled ? d.cur : d.old, to = settled ? d.cur : d.next;
    const liquid =
      from < 0 && to < 0 ? 1 : from < 0 ? 1 - smoothstep(0.1, 0.6, q) : to < 0 ? smoothstep(0.4, 0.9, q) : 0;
    const melting = settled ? 0 : 1 - Math.abs(2 * q - 1);
    // the droplet itself
    d.mesh.position.copy(d.pos);
    d.mesh.rotation.y = t * d.spin; d.mesh.rotation.x = Math.sin(t * 0.3 + d.ph) * 0.3;
    d.mesh.scale.setScalar(size * liquid);
    d.mesh.visible = size * liquid > 0.002;
    d.amp.value = 0.42 + 0.5 * melting;
    if (!d.shapes) return;
    d.shapeAmp!.value = 0.04 + 0.8 * melting;
    for (let k = 0; k < FORMS.length; k++) {
      const f = FORMS[k];
      const g = d.shapes[f];
      if (!g) continue;
      const out = k === from ? 1 - smoothstep(0, 0.6, q) : 0;
      const into = k === to ? easeOutBack(clamp01((q - 0.2) / 0.8)) : 0;
      const sc = size * Math.max(out, into);
      g.visible = sc > 0.002;
      if (!g.visible) continue;
      g.position.copy(d.pos);
      g.scale.setScalar(Math.max(sc, 0.0001));
      pose(f, g, t, d.ph, d.spin);
      // spun out as it melts, and into place as it forms
      if (k === to && !settled) g.rotation.y -= Math.pow(1 - clamp01((q - 0.2) / 0.8), 2) * 2.4;
      else if (k === from && k !== to) g.rotation.y += q * q * 2.4;
    }
  };
  // Yield one animation frame between WebGL context creation and PMREM + shader compilation so the landing
  // page's CSS entrance animations keep moving; compile only two representative meshes (all 13 share one program).
  const initRaf = requestAnimationFrame(() => {
    if (disposed) return;
    const pmrem = new THREE.PMREMGenerator(s.renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    s.setEnv(env, pmrem);
    performance.mark("liquid:env");

    const warm = [blob, drops[0].mesh];
    const shown = warm.map((m) => m.visible);
    warm.forEach((m) => (m.visible = true));
    const compiled = s.renderer.compileAsync(s.scene, s.camera);
    warm.forEach((m, i) => (m.visible = shown[i]));
    performance.mark("liquid:compile-started");
    compiled
      .catch(() => {})
      .then(() => {
        if (disposed) return;
        performance.mark("liquid:compiled");
        ready = true;
        // hold native refresh rate through the 700ms fade-in and paint the first real frame before revealing
        nudge(1200);
        wall = performance.now();
        update(0);
        s.renderer.render(s.scene, s.camera);
        stop = run(s, (tt, dt) => { t = tt; update(dt); }, () => since > 2 && dockAge < 0);
        el.classList.add("is-ready");
        // build page shapes incrementally after the fade-in finishes (or immediately if a page already asked)
        if (want >= 0) shapeRaf = requestAnimationFrame(() => pumpShapes(true));
        else scheduleShapes(1500);
      });
  });

  return {
    setMode: (next: BlobMode, instant = false) => {
      nudge(1400); // (something is happening: native frame rate through the transition)
      if (next === mode && !instant) return;
      const was = mode;
      mode = next;
      if (next === "one") {
        dockAge = -1;
        DOCK.copy(HOME);
      } else gather = null;
      if (instant || s.still) {
        since = 99;
        popped = true;
        if (next === "burst") scatter();
        update(0);
        draw();
      } else {
        since = 0;
        popped = false;
        wall = performance.now();
        if (next === "one") for (const d of drops) d.from.copy(was === "burst" ? d.pos : HOME);
        update(0);
      }
    },
    setForm: (f: Form | null) => {
      nudge(); // (something is happening: native frame rate)
      want = f ? FORMS.indexOf(f) : -1;
      if (want >= 0 && ready && !builtForms.has(FORMS[want])) {
        clearShapeTimers();
        shapeRaf = requestAnimationFrame(() => pumpShapes(true));
      }
    },
    // coming home: gather at this point (world units) and let the window pour out of it; null: straight home
    gatherAt: (w: { x: number; y: number } | null) => {
      nudge(1400);
      gather = w ? new THREE.Vector3(w.x, w.y, 0) : null;
      emergeAt = Infinity;
    },
    // the window is pouring back out now: empty and glide home with it
    emerge: () => {
      nudge(1400);
      if (gather && emergeAt === Infinity) emergeAt = since;
    },
    dock: (w: { x: number; y: number }) => {
      nudge(1400);
      DOCK.set(w.x, w.y, 0);
      dockAge = 0;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(initRaf);
      clearShapeTimers();
      stop(); watch.disconnect(); scheme.removeEventListener("change", onScheme);
      el.classList.remove("is-ready");
      smallGeo.dispose();
      parts?.geos.forEach((g) => g.dispose());
      parts?.textures.forEach((x) => x.dispose());
      s.dispose();
    },
  };
}
