/* Ten icons, made 3D with three.js.
   Every <div class="stage"> on the page is a place where the pieces can gather.
   The stage closest to the middle of the screen wins, and the pieces fly to it. */
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const BLUE = "#2b62f0", WHITE = "#ffffff", PLAIN = "#93a9ee";

/* ---------- 1. The icons: lines from my first design, plus dots [x, y, radius] ---------- */
const ICONS = [
  { svg: '<path d="M15 14 5 24l10 10M33 14l10 10-10 10M28 9l-8 30"/>' },                                             // 0 code
  { svg: '<path d="M24 5 11 26l13 17 13-17L24 5Z"/><path d="M24 5v18"/>', dots: [[24, 27, 4]] },                       // 1 pen tool
  { svg: '<rect x="4" y="8" width="40" height="32" rx="5"/><path d="M4 19h40"/>', dots: [[11, 13.5, 1.9], [17.5, 13.5, 1.9]] }, // 2 browser
  { svg: '<path d="M24 5C13 5 5 13 5 23c0 10 8 18 18 18 3 0 4-2 3-4-1-3 1-5 4-5h5c5 0 8-4 8-9C43 13 35 5 24 5Z"/>', dots: [[14, 22, 3], [21, 13.5, 3], [31.5, 15.5, 3]] }, // 3 palette
  { svg: '<path d="M4 38 15 9l11 29M8.5 28h13"/><circle cx="37" cy="31" r="6.5"/><path d="M43.5 24v14"/>' },           // 4 Aa
  { svg: '<rect x="5" y="5" width="38" height="38" rx="5"/><path d="M5 18h38M19 18v25"/>' },                         // 5 layout
  { svg: '<path d="M14 4v30h30M4 14h30v30"/>' },                                                                     // 6 frame
  { svg: '<rect x="12" y="3" width="24" height="42" rx="5"/>', dots: [[24, 37, 2.4]] },                                // 7 phone
  { svg: '<path d="M10 5v34l9-9 6 13 6-3-6-12h13L10 5Z"/>' },                                                        // 8 cursor
  { svg: '<path d="M42 5 20 27M16 28c-5 0-8 4-8 8 0 2-1 4-4 6 9 1 17-2 17-10l-5-4Z"/>' },                            // 9 brush
  { svg: '<circle cx="24" cy="24" r="19"/><path d="M19 15v18l14-9-14-9Z"/>' },                                       // 10 play
  { svg: '<path d="M17 36V10l24-5v26"/>', dots: [[12, 37, 6], [36, 32, 6]] },                                          // 11 music
  { svg: '<path d="M17 6 4 13l4 10 6-3v22h20V20l6 3 4-10-13-7c-1 4-4 6-7 6s-6-2-7-6Z"/>' }                           // 12 t-shirt
];

/* Turn each flat line into a round tube, so the icon looks inflated */
function inflate(icon) {
  const R = 2.35 / 48, parts = [], up = new THREE.Vector3(0, 1, 0);
  const data = new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' + icon.svg + "</svg>");
  const ball = (x, y, r) => parts.push(new THREE.SphereGeometry(r, 18, 12).translate(x, y, 0));
  for (const path of data.paths) for (const sub of path.subPaths) {
    const pts = sub.getPoints(9).map(p => new THREE.Vector3((p.x - 24) / 48, (24 - p.y) / 48, 0));
    if (sub.autoClose) pts.push(pts[0].clone());
    const line = pts.filter((p, i) => !i || p.distanceTo(pts[i - 1]) > 1e-4);
    line.forEach((p, i) => {
      ball(p.x, p.y, R);
      if (!i) return;
      const a = line[i - 1], dir = p.clone().sub(a), len = dir.length();
      const tube = new THREE.CylinderGeometry(R, R, len, 18, 1, true);
      tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()));
      tube.translate((a.x + p.x) / 2, (a.y + p.y) / 2, 0);
      parts.push(tube);
    });
  }
  for (const [x, y, r] of icon.dots || []) ball((x - 24) / 48, (24 - y) / 48, r / 48 * 1.15);
  return mergeGeometries(parts);
}

/* ---------- 2. Arrangements ----------
   Each one says where piece number i goes inside a stage that is W wide and H tall.
   x and y start in the middle. s is the size. Everything is in pixels. */
const OFF = { x: 0, y: 0, s: 0 };
function rows(i, W, H, counts, fill = .74, color = WHITE) {
  let r = 0, c = i;
  while (r < counts.length && c >= counts[r]) c -= counts[r++];
  if (r === counts.length) return OFF;
  const cell = Math.min(W / Math.max(...counts), H / counts.length);
  return { x: (c - (counts[r] - 1) / 2) * cell, y: ((counts.length - 1) / 2 - r) * cell, s: cell * fill, color };
}
const grid = (i, W, H, fill) => rows(i, W, H, W / H < .95 ? [3, 4, 3] : [5, 5], fill);

const HTML = {
  doctype(i, m) { // a small head on top of a big body
    if (i < 3) return { x: (i - 1) * .2 * m, y: .34 * m, s: .15 * m };
    const p = rows(i - 3, .84 * m, .56 * m, [4, 3], .8);
    return { ...p, y: p.y - .1 * m };
  },
  title(i, m) { // the browser window, with one piece sitting on its tab
    if (i === 2) return { x: 0, y: -.08 * m, s: .78 * m };
    if (i === 4) return { x: -.24 * m, y: .37 * m, s: .17 * m, z: 30 };
    return OFF;
  },
  headings(i, m) {
    if (i > 5) return OFF;
    const size = [.27, .21, .165, .125, .095, .07], gap = .025;
    let y = .49; for (let k = 0; k < i; k++) y -= size[k] + gap;
    return { x: (-.3 + size[i] / 2) * m, y: (y - size[i] / 2) * m, s: size[i] * m };
  },
  p(i, m) { // lines of text, the last one shorter
    const r = i < 4 ? 0 : i < 8 ? 1 : 2, c = i - r * 4;
    return { x: (c - 1.5) * .23 * m, y: (1 - r) * .25 * m, s: .19 * m };
  },
  format(i, m) { // bold, italic, underline
    if (i === 0) return { x: -.31 * m, y: .06 * m, s: .3 * m, fat: 1.9 };
    if (i === 4) return { x: 0, y: .06 * m, s: .25 * m, rz: -.32 };
    if (i === 7) return { x: .31 * m, y: .06 * m, s: .25 * m };
    const k = [1, 2, 3, 5].indexOf(i);
    return k < 0 ? OFF : { x: (.31 + (k - 1.5) * .07) * m, y: -.15 * m, s: .06 * m };
  },
  link(i, m) { // two rings joined together, like a chain
    const right = i > 4, a = (i % 5) / 5 * Math.PI * 2 + (right ? 0 : Math.PI);
    return { x: (right ? .15 : -.15) * m + Math.cos(a) * .24 * m, y: Math.sin(a) * .24 * m, z: Math.sin(a) * (right ? 50 : -50), s: .16 * m };
  },
  img(i, m) { // one picture inside a frame
    if (i === 3) return { x: 0, y: 0, s: .42 * m };
    const k = i < 3 ? i : i - 1, a = k / 9 * Math.PI * 2 + Math.PI / 2;
    const c = Math.cos(a), s = Math.sin(a), q = .4 / Math.max(Math.abs(c), Math.abs(s));
    return { x: c * q * m, y: s * q * m, s: .14 * m };
  },
  list(i, m) { // five bullets, five items
    const r = i % 5, y = (2 - r) * .19 * m;
    return i < 5 ? { x: -.2 * m, y, s: .07 * m } : { x: .06 * m, y, s: .165 * m };
  },
  table(i, m) { return rows(i, .84 * m, .84 * m, [3, 3, 3], .7); }
};

const CSS = {
  inline: i => i === 4 ? { color: "#0000ff", k: 1.3 } : {},
  internal: () => ({ color: "#008000", k: 1.28 }),
  element: () => ({ color: "#800080" }),
  class: i => [1, 5, 8].includes(i) ? { color: "#ffa500" } : {}
};

const LAYOUTS = {
  grid: (i, W, H) => grid(i, W, H, .7),
  ball(i, W, H, item, t) {
    if (i > 9) return OFF;
    const m = Math.min(W, H, 620), y = 1 - (i + .5) / 5, r = Math.sqrt(1 - y * y), a = i * 2.4 + t * .25;
    return { x: Math.cos(a) * r * .36 * m, y: y * .36 * m, z: Math.sin(a) * r * .36 * m + .3 * m, ry: Math.sin(a) * .5, s: .25 * m, color: BLUE };
  },
  html(i, W, H, item) {
    if (i > 9) return OFF;
    return { color: BLUE, ...HTML[item || "doctype"](i, Math.min(W * .98, H * .86)) };
  },
  css(i, W, H, item) {
    if (i > 9) return OFF;
    const p = rows(i, W * .94, H * .84, W > H ? [5, 5] : [3, 4, 3], .62), rule = CSS[item || "inline"](i);
    return { ...p, color: rule.color || PLAIN, s: p.s * (rule.k || 1) };
  },
  wallpaper: (i, W, H) => ({ ...rows(i, W, H, [5, 5], .52), flat: true }),
  skills(i, W, H, item) {
    if (i > 9) return OFF;
    const p = rows(i, W, H, W < 600 ? [5, 5] : [10], .76), lit = i < +(item || 6);
    return lit ? { ...p, z: 40 } : { ...p, s: p.s * .72, color: "#86a6fb" };
  },
  future(i, W, H, item, t) {
    const m = Math.min(W, H * .9), big = +(item || 0);
    if (i === big) return { x: 0, y: 0, z: 60, s: .56 * m, ry: Math.sin(t * .8) * .55, color: BLUE };
    if (i > 9) return OFF;
    const a = i / 10 * Math.PI * 2 + t * .1;
    return { x: Math.cos(a) * .42 * m, y: Math.sin(a) * .42 * m, s: .1 * m, color: PLAIN };
  },
  row: (i, W, H) => rows(i, W, H, W < 600 ? [5, 5] : [10], .8)
};

/* ---------- 3. Which tag, rule or goal is chosen ---------- */
const chosen = {};
const sets = [...document.querySelectorAll("[data-set]")].map(el => ({ name: el.dataset.set, items: [...el.querySelectorAll("[data-item]")] }));
let heldAt = null; // after pointing at something, keep it until the page scrolls away
function choose(set, el) {
  if (set.active === el) return;
  set.active = el;
  chosen[set.name] = el.dataset.item;
  set.items.forEach(x => {
    x.classList.toggle("on", x === el);
    if (x.tagName === "BUTTON") x.setAttribute("aria-pressed", x === el);
  });
}
for (const set of sets) {
  choose(set, set.items[0]);
  for (const el of set.items) {
    const pick = () => { heldAt = scrollY; choose(set, el); };
    el.addEventListener("click", pick);
    el.addEventListener("focusin", pick);
    el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") pick(); });
  }
}
function chooseByScroll() {
  if (heldAt !== null && Math.abs(scrollY - heldAt) < 80) return;
  heldAt = null;
  const line = innerHeight * (innerWidth <= 820 ? .62 : .5);
  for (const set of sets) {
    let best = null, near = Infinity;
    for (const el of set.items) {
      const r = el.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - line);
      if (d < near) { near = d; best = el; }
    }
    if (near < innerHeight) choose(set, best);
  }
}
addEventListener("scroll", chooseByScroll, { passive: true });

/* ---------- 4. The 3D scene ---------- */
function start() {
  const canvas = document.getElementById("scene");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;

  const camera = new THREE.PerspectiveCamera(24, 1, 100, 9000);
  const sun = new THREE.DirectionalLight("#ffffff", 2.1);
  sun.castShadow = true;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  // An invisible wall just behind the pieces. It only shows their shadows.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: "#04103a", opacity: .3 }));
  wall.position.z = -46;
  wall.receiveShadow = true;
  scene.add(wall);

  const pieces = ICONS.map((icon, i) => {
    const mesh = new THREE.Mesh(inflate(icon), new THREE.MeshPhysicalMaterial({ color: WHITE, roughness: .34, clearcoat: .6, clearcoatRoughness: .25 }));
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    // now, speed: x y z  rotation x y z  size  thickness
    return { i, mesh, now: [0, 0, 400, 1, -2, 0, 0, 1], speed: new Array(8).fill(0), color: new THREE.Color(WHITE), spin: 0, spinTo: 0 };
  });

  let vw = 0, vh = 0;
  function resize() {
    vw = document.documentElement.clientWidth; vh = innerHeight;
    canvas.style.width = vw + "px"; canvas.style.height = vh + "px";
    renderer.setPixelRatio(Math.min(devicePixelRatio, vw < 820 ? 1.75 : 2));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.position.z = vh / 2 / Math.tan(THREE.MathUtils.degToRad(12)); // so that 1 unit = 1 pixel
    camera.updateProjectionMatrix();
    wall.scale.set(vw * 1.4, vh * 1.4, 1);
    sun.position.set(-vw * .22, vh * .5, 1100);
    const c = sun.shadow.camera, half = Math.max(vw, vh) * .72;
    c.left = c.bottom = -half; c.right = c.top = half; c.near = 10; c.far = 2600;
    c.updateProjectionMatrix();
    const size = vw < 820 ? 1024 : 2048;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    sun.shadow.bias = -.002;
    sun.shadow.normalBias = 2;
  }
  resize();
  addEventListener("resize", resize);

  const mouse = { x: 1e5, y: 1e5 };
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mouse.x = e.clientX - vw / 2; mouse.y = vh / 2 - e.clientY; } });
  document.addEventListener("pointerleave", () => { mouse.x = 1e5; });
  addEventListener("click", e => { // a click on a piece gives it a full turn
    const x = e.clientX - vw / 2, y = vh / 2 - e.clientY;
    for (const p of pieces) {
      const m = p.mesh.position;
      if (p.now[6] > 10 && Math.hypot(m.x - x, m.y - y) < p.now[6] * .55) p.spinTo += Math.PI * 2;
    }
  });

  const stages = [...document.querySelectorAll(".stage")];
  let current = null, cx = 0, cy = 0, last = performance.now(), wasVisible = true;
  const tint = new THREE.Color();

  function frame(ms) {
    requestAnimationFrame(frame);
    // small fixed steps, so slow computers see the same motion as fast ones
    const dt = Math.min(Math.max(ms - last, 0) / 1000, 1.5), steps = Math.max(1, Math.ceil(dt * 90)), h = dt / steps, t = reduce ? 0 : ms / 1000;
    last = ms;

    // find the stage nearest to the middle of the screen
    let best = null, near = Infinity, box = null;
    for (const el of stages) {
      const r = el.getBoundingClientRect();
      const d = Math.max(r.top - vh / 2, vh / 2 - r.bottom, 0);
      if (d < near) { near = d; best = el; box = r; }
    }
    // the footer is short, so it takes over at the very end of the page
    if (scrollY + vh > document.documentElement.scrollHeight - 60) { best = stages[stages.length - 1]; box = best.getBoundingClientRect(); }
    const nx = box.left + box.width / 2 - vw / 2, ny = vh / 2 - (box.top + box.height / 2);
    if (current && best !== current) for (const p of pieces) { p.now[0] += cx - nx; p.now[1] += cy - ny; }
    current = best; cx = nx; cy = ny;

    const visible = box.bottom > -200 && box.top < vh + 200;
    if (!visible && !wasVisible) return;
    wasVisible = visible;

    const name = best.dataset.stage, layout = LAYOUTS[name], item = chosen[name];
    for (const p of pieces) {
      const g = layout(p.i, box.width, box.height, item, t);
      let gx = g.x, gy = g.y, gz = g.z || 0, rx = g.rx || 0, ry = g.ry || 0, rz = g.rz || 0;
      if (!g.flat && g.s && !reduce) {
        rx += Math.sin(t * .9 + p.i * 1.7) * .13; ry += Math.cos(t * .7 + p.i * 2.3) * .2;
        // lean away from the mouse
        const dx = cx + g.x - mouse.x, dy = cy + g.y - mouse.y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / 240);
        gx += dx / d * f * 36; gy += dy / d * f * 36; gz += f * 60;
        ry += dx / d * f * .8; rx -= dy / d * f * .8;
      }
      const goal = [gx, gy, gz, rx, ry, rz, g.s, g.fat || 1];
      const stiff = 95 - (p.i % 10) * 5, damp = 2 * Math.sqrt(stiff) * .78;
      for (let k = 0; k < 8; k++) {
        if (reduce) { p.now[k] = goal[k]; continue; }
        for (let n = 0; n < steps; n++) {
          p.speed[k] += ((goal[k] - p.now[k]) * stiff - p.speed[k] * damp) * h;
          p.now[k] += p.speed[k] * h;
        }
      }
      p.spin += (p.spinTo - p.spin) * (reduce ? 1 : Math.min(1, dt * 5));
      const n = p.now, s = Math.max(n[6], .001);
      p.mesh.visible = s > .5;
      p.mesh.position.set(cx + n[0], cy + n[1], n[2]);
      p.mesh.rotation.set(n[3], n[4] + p.spin, n[5]);
      p.mesh.scale.set(s, s, s * n[7]);
      p.color.lerp(tint.set(g.color || WHITE), reduce ? 1 : Math.min(1, dt * 7));
      p.mesh.material.color.copy(p.color);
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

try { start(); } catch (err) {
  console.warn("3D is not available, showing the page without it.", err);
  document.documentElement.classList.add("no-3d");
}
