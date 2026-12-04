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
export const FORMS = ["phone", "screen", "chip", "agent"] as const;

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

// one droplet's shape for a single form. glass: the droplet's own (liquid-capable) material; n: which droplet, for variety
export function buildForm(
  f: Form,
  glass: THREE.Material,
  parts: Parts,
  cache: Map<string, THREE.BufferGeometry>,
  n: number,
): THREE.Group {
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
  const g = new THREE.Group();

  switch (f) {
    // a phone, seen from the front and, as it turns, its camera island
    case "phone": {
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
      break;
    }

    // a little 16:9 screen, on air
    case "screen": {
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
      break;
    }

    // a DIP chip: glass body, two rows of bent legs, a pin-1 dot
    case "chip": {
      const [, pins] = CHIPS[n % CHIPS.length];
      const L = (pins / 2) * 0.254 + 0.1, W = 0.62, H = 0.32;
      const body = mesh(geo(`chip-${pins}`, () => new RoundedBoxGeometry(L, H, W, 3, 0.04)), glass);
      body.position.y = H / 2 + 0.12;
      g.add(body);
      const legs = geo(`chip-legs-${pins}`, () => {
        const tmp: THREE.BufferGeometry[] = [];
        for (let i = 0; i < pins / 2; i++)
          for (const side of [-1, 1]) {
            const x = -L / 2 + 0.17 + i * 0.254;
            tmp.push(new THREE.BoxGeometry(0.06, 0.03, 0.12).translate(x, 0.24, side * (W / 2 + 0.05)));
            tmp.push(new THREE.BoxGeometry(0.06, 0.34, 0.03).translate(x, 0.06, side * (W / 2 + 0.1)));
          }
        const merged = mergeGeometries(tmp)!;
        tmp.forEach((p) => p.dispose());
        return merged;
      });
      g.add(mesh(legs, parts.metal));
      const dot = mesh(geo("chip-dot", () => new THREE.CircleGeometry(0.05, 20)), parts.dark);
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(-L / 2 + 0.14, H + 0.123, W / 2 - 0.14);
      g.add(dot);
      // (no part number printed on top: legible text on the decorations competes with the words being read)
      break;
    }

    // the mark of one of the coding agents the skills run in (a few of each across the droplets)
    case "agent": {
      // (staggered by row, so each side of the screen gets a mix rather than one column of each)
      const logo = AGENT_LOGOS[(n + Math.floor(n / 4)) % AGENT_LOGOS.length];
      g.add(mesh(geo(`agent-${logo.name}`, () => logoGeometry(logo.d, logo.viewBox)), glass));
      break;
    }
  }

  // centred and scaled to a droplet's size (bigger: they are thinner than a sphere, and should read)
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
  return g;
}

// one droplet's shapes. glass: the droplet's own (liquid-capable) material; n: which droplet, for variety
export function buildForms(glass: THREE.Material, parts: Parts, cache: Map<string, THREE.BufferGeometry>, n: number) {
  const out = {} as Record<Form, THREE.Group>;
  for (const f of FORMS) out[f] = buildForm(f, glass, parts, cache, n);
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
    case "agent": // faces you, swaying, so the mark reads
      r.order = "XYZ";
      r.set(Math.sin(t * 0.4 + ph) * 0.18, Math.sin(t * 0.33 + ph) * 0.6, Math.sin(t * 0.21 + ph) * 0.12);
      break;
  }
}
