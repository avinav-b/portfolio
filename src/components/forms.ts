// The shapes the floating droplets take on the projects page, one per project (see blob.ts, setForm): as a
// project reaches the middle of the screen, every droplet melts back into liquid and comes out as something from
// it. Each shape is built once, from shared geometry, at about the size of a droplet (a 1.5-unit radius), and
// faces the viewer in a pose that reads (pose()).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { AGENT_LOGOS } from "./agent-logos";

// one per project on the projects page, and "agent" (the marks of the coding agents) on the skills page
export const FORMS = ["phone", "screen", "chip", "rocket", "digit", "agent"] as const;

// an agent's mark, extruded into a thick glass tile: the svg path, flipped upright (svg's y runs down), with a
// rounded bevel. Built once per mark.
function logoGeometry(d: string, viewBox: [number, number, number, number]) {
  const [, , w, h] = viewBox;
  const size = Math.max(w, h);
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(" ")}"><path d="${d}"/></svg>`);
  const up = (pts: THREE.Vector2[]) => pts.map((p) => new THREE.Vector2(p.x, -p.y));
  const shapes = data.paths.flatMap((p) => SVGLoader.createShapes(p)).map((sh) => {
    const { shape, holes } = sh.extractPoints(10);
    const out = new THREE.Shape(up(shape));
    out.holes = holes.map((hole) => new THREE.Path(up(hole)));
    return out;
  });
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth: size * 0.14,
    bevelEnabled: true,
    bevelSize: size * 0.012,
    bevelThickness: size * 0.02,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.computeVertexNormals();
  return g;
}
export type Form = (typeof FORMS)[number];

// the parts of a shape that are not the droplet's own glass
export type Parts = {
  metal: THREE.MeshStandardMaterial; // chip legs, the screen's stand
  ink: THREE.MeshBasicMaterial[]; // printed text (white in the texture, tinted per theme)
  dark: THREE.MeshPhysicalMaterial; // a phone's screen and lenses (tinted, see-through)
  display: THREE.MeshBasicMaterial; // the little screens' picture
  geos: THREE.BufferGeometry[];
  textures: THREE.Texture[];
};

function text(lines: string[], size: number, w = 512, h = 128) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.font = `600 ${size}px "JetBrains Mono", ui-monospace, monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

// the 74LS chips the breadboard cpu is built from, with their real pin counts
const CHIPS: [string, number][] = [
  ["74LS08", 14],
  ["74LS173", 16],
  ["74LS86", 14],
  ["74LS245", 20],
  ["74LS161", 16],
  ["74LS04", 14],
];
// seven-segment digits, a few each
const SEGS: Record<string, [number, number, boolean]> = {
  a: [0, 0.56, false],
  b: [0.29, 0.28, true],
  c: [0.29, -0.28, true],
  d: [0, -0.56, false],
  e: [-0.29, -0.28, true],
  f: [-0.29, 0.28, true],
  g: [0, 0, false],
};
const DIGITS = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abfgcd"];

export function makeParts(): Parts {
  return {
    metal: new THREE.MeshStandardMaterial({ color: "#d9d6e2", metalness: 1, roughness: 0.25 }),
    ink: [],
    // tinted glass, not solid: you see the page through a phone's screen too
    dark: new THREE.MeshPhysicalMaterial({
      color: "#16121f", roughness: 0.1, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.55,
    }),
    display: new THREE.MeshBasicMaterial({ toneMapped: false }),
    geos: [],
    textures: [],
  };
}

// one droplet's shapes. glass: the droplet's own (liquid-capable) material; n: which droplet, for variety
export function buildForms(glass: THREE.Material, parts: Parts, cache: Map<string, THREE.BufferGeometry>, n: number) {
  const geo = (key: string, make: () => THREE.BufferGeometry) => {
    let g = cache.get(key);
    if (!g) {
      g = make();
      cache.set(key, g);
      parts.geos.push(g);
    }
    return g;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);
  const out = {} as Record<Form, THREE.Group>;

  // a phone, seen from the front and, as it turns, its camera island
  {
    const g = new THREE.Group();
    g.add(mesh(geo("phone", () => new RoundedBoxGeometry(0.74, 1.5, 0.1, 4, 0.11)), glass));
    const screen = mesh(geo("phone-screen", () => new THREE.ShapeGeometry(roundRect(0.64, 1.38, 0.08), 6)), parts.dark);
    screen.position.z = 0.051;
    g.add(screen);
    const island = mesh(geo("phone-island", () => new RoundedBoxGeometry(0.32, 0.32, 0.05, 3, 0.06)), glass);
    island.position.set(-0.15, 0.5, -0.07);
    g.add(island);
    const lens = geo("phone-lens", () => new THREE.CylinderGeometry(0.06, 0.06, 0.04, 24).rotateX(Math.PI / 2));
    for (const [x, y] of [[-0.22, 0.57], [-0.08, 0.43]]) {
      const l = mesh(lens, parts.dark);
      l.position.set(x, y, -0.1);
      g.add(l);
    }
    out.phone = g;
  }

  // a little 16:9 screen, on air
  {
    const g = new THREE.Group();
    g.add(mesh(geo("screen", () => new RoundedBoxGeometry(1.6, 0.94, 0.07, 3, 0.05)), glass));
    if (!parts.display.map) {
      const t = text(["● live"], 92, 512, 288);
      parts.textures.push(t);
      parts.display.map = t;
      parts.display.transparent = true;
    }
    const pic = mesh(geo("screen-pic", () => new THREE.ShapeGeometry(roundRect(1.46, 0.8, 0.04), 4)), parts.dark);
    pic.position.z = 0.036;
    g.add(pic);
    const live = mesh(geo("screen-live", () => new THREE.PlaneGeometry(1.42, 0.8)), parts.display);
    live.position.z = 0.04;
    g.add(live);
    const neck = mesh(geo("screen-neck", () => new THREE.BoxGeometry(0.08, 0.3, 0.05)), parts.metal);
    neck.position.set(0, -0.6, -0.03);
    g.add(neck);
    const foot = mesh(geo("screen-foot", () => new RoundedBoxGeometry(0.6, 0.04, 0.24, 2, 0.02)), parts.metal);
    foot.position.set(0, -0.76, -0.03);
    g.add(foot);
    out.screen = g;
  }

  // a DIP chip: glass body, two rows of bent legs, a pin-1 dot, its part number
  {
    const [label, pins] = CHIPS[n % CHIPS.length];
    const L = (pins / 2) * 0.254 + 0.1, W = 0.62, H = 0.32;
    const g = new THREE.Group();
    const body = mesh(geo(`chip-${pins}`, () => new RoundedBoxGeometry(L, H, W, 3, 0.04)), glass);
    body.position.y = H / 2 + 0.12;
    g.add(body);
    const legs = geo(`chip-legs-${pins}`, () => {
      const parts: THREE.BufferGeometry[] = [];
      for (let i = 0; i < pins / 2; i++)
        for (const side of [-1, 1]) {
          const x = -L / 2 + 0.17 + i * 0.254;
          parts.push(new THREE.BoxGeometry(0.06, 0.03, 0.12).translate(x, 0.24, side * (W / 2 + 0.05)));
          parts.push(new THREE.BoxGeometry(0.06, 0.34, 0.03).translate(x, 0.06, side * (W / 2 + 0.1)));
        }
      return mergeGeometries(parts)!;
    });
    g.add(mesh(legs, parts.metal));
    const dot = mesh(geo("chip-dot", () => new THREE.CircleGeometry(0.05, 20)), parts.dark);
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(-L / 2 + 0.14, H + 0.123, W / 2 - 0.14);
    g.add(dot);
    let ink = parts.ink.find((m) => m.name === label);
    if (!ink) {
      const t = text([label], 78);
      parts.textures.push(t);
      ink = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false, name: label });
      parts.ink.push(ink);
    }
    const print = mesh(geo(`chip-print-${pins}`, () => new THREE.PlaneGeometry(L * 0.9, W * 0.45)), ink);
    print.rotation.x = -Math.PI / 2;
    print.position.y = H + 0.124;
    g.add(print);
    out.chip = g;
  }

  // a rocket: a turned body, a nose, three fins and a porthole
  {
    const g = new THREE.Group();
    const profile = [
      [0.1, -0.82], [0.17, -0.74], [0.2, -0.62], [0.21, 0.2], [0.19, 0.4], [0.14, 0.58], [0.07, 0.72], [0, 0.8],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(mesh(geo("rocket", () => new THREE.LatheGeometry(profile, 40)), glass));
    const fin = geo("rocket-fin", () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.lineTo(0.26, -0.3);
      s.lineTo(0.26, -0.44);
      s.lineTo(0, -0.3);
      s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }).translate(0, 0, -0.02);
    });
    for (let i = 0; i < 3; i++) {
      const f = mesh(fin, glass);
      f.position.y = -0.36;
      f.rotation.y = (i / 3) * Math.PI * 2;
      f.translateX(0.18);
      g.add(f);
    }
    const port = mesh(geo("rocket-port", () => new THREE.CylinderGeometry(0.075, 0.075, 0.04, 24).rotateX(Math.PI / 2)), parts.dark);
    port.position.set(0, 0.18, 0.2);
    g.add(port);
    out.rocket = g;
  }

  // a seven-segment digit
  {
    const d = DIGITS[[8, 3, 1, 4, 7, 2, 9, 5, 0, 6, 8, 2][n % 12]];
    out.digit = new THREE.Group();
    out.digit.add(
      mesh(
        geo(`digit-${d}`, () => {
          const seg = new THREE.Shape();
          seg.moveTo(-0.25, 0);
          seg.lineTo(-0.19, 0.065);
          seg.lineTo(0.19, 0.065);
          seg.lineTo(0.25, 0);
          seg.lineTo(0.19, -0.065);
          seg.lineTo(-0.19, -0.065);
          seg.closePath();
          const one = (k: string) => {
            const [x, y, v] = SEGS[k];
            const e = new THREE.ExtrudeGeometry(seg, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
            e.translate(0, 0, -0.05);
            if (v) e.rotateZ(Math.PI / 2);
            return e.translate(x, y, 0);
          };
          // a slight forward lean, like the displays
          return mergeGeometries(d.split("").map(one))!.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.12, 0, 0, 0));
        }),
        glass,
      ),
    );
  }

  // the mark of one of the coding agents the skills run in (a few of each across the droplets)
  {
    // (staggered by row, so each side of the screen gets a mix rather than one column of each)
    const logo = AGENT_LOGOS[(n + Math.floor(n / 4)) % AGENT_LOGOS.length];
    out.agent = new THREE.Group();
    out.agent.add(mesh(geo(`agent-${logo.name}`, () => logoGeometry(logo.d, logo.viewBox)), glass));
  }

  // every shape centred and scaled to a droplet's size (bigger: they are thinner than a sphere, and should read)
  for (const f of FORMS) {
    const g = out[f];
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3());
    const r = box.getBoundingSphere(new THREE.Sphere()).radius;
    const inner = new THREE.Group();
    while (g.children.length) inner.add(g.children[0]);
    inner.position.copy(c).multiplyScalar(-1);
    const fit = new THREE.Group();
    fit.add(inner);
    fit.scale.setScalar((1.5 * 1.75) / r);
    g.add(fit);
    g.visible = false;
  }
  return out;
}

// how each shape is held as it floats, so it reads: t in seconds, ph a per-droplet phase, spin its own turn rate
export function pose(f: Form, g: THREE.Object3D, t: number, ph: number, spin: number) {
  const r = g.rotation;
  const s = Math.sign(spin) || 1, turn = (0.25 + Math.abs(spin)) * s;
  switch (f) {
    case "phone": // faces you, swaying, now and then far enough round to show its camera
      r.order = "XYZ";
      r.set(Math.sin(t * 0.4 + ph) * 0.15, Math.sin(t * turn * 0.8 + ph) * 1.1, Math.sin(t * 0.3 + ph) * 0.12);
      break;
    case "screen": // faces you, swaying
      r.order = "XYZ";
      r.set(0.06 + Math.sin(t * 0.3 + ph) * 0.06, Math.sin(t * 0.35 + ph) * 0.55, Math.sin(t * 0.25 + ph) * 0.05);
      break;
    case "chip": // its top toward you, swinging back and forth on it like a turntable, part number mostly upright
      r.order = "XYZ";
      r.set(1.0 + Math.sin(t * 0.5 + ph) * 0.12, (ph - Math.PI) * 0.15 + Math.sin(t * turn * 0.9 + ph) * 0.7, 0);
      break;
    case "rocket": // nose up and to the side, rolling about its length
      r.order = "ZYX";
      r.set(0.25, t * turn * 2.2 + ph, -0.55 * s + Math.sin(t * 0.6 + ph) * 0.1);
      break;
    case "agent": // faces you, swaying, so the mark reads
      r.order = "XYZ";
      r.set(Math.sin(t * 0.4 + ph) * 0.18, Math.sin(t * 0.33 + ph) * 0.6, Math.sin(t * 0.21 + ph) * 0.12);
      break;
    case "digit": // faces you, swaying
      r.order = "XYZ";
      r.set(Math.sin(t * 0.4 + ph) * 0.12, Math.sin(t * 0.33 + ph) * 0.5, 0);
      break;
  }
}
