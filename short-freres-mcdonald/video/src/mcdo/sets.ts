// Décors du short « Les frères McDonald ». Chaque décor = un groupe + update(f, caméra) qui pose tout pour l'image f.
// Stand octogonal de San Bernardino (jour 1948-1954 / crépuscule 1961 / nuit), avec sa cuisine « usine » ; bureau de
// Ray Kroc (carte des États-Unis, contrat, sacs d'argent) ; téléphone géant (la comparaison du pseudo) ; le Big M
// d'aujourd'hui ; la ville de nuit et ses arches qui s'allument.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, Card, blinkAt, smooth, clamp01, lerp, V3 } from "./kit";
import { makeSky, makeLights, sunVec, cloudSprite, CLOUD_DAYP, CLOUD_GOLDP, SkyCfg } from "./env";
import { drawChar, DICK, MAC, KROC, worker, customer, TEEN, puff, Pose } from "./cast";
import { Outfit, Pen, INK } from "./toon";
import { build50s, Car } from "./cars";
import { SIGN_LETTERS, signLetters, arches, bigMSign, bigMNeon, krocSign, priceTag, KETCHUP, MUSTARD, CREAM, LOGO_INK } from "./logos";
import { W, WX, FLASH_AT } from "./story";
import { rng, planksHD, rep } from "./paint";
import { imgTex } from "./images";

export type SetObj = { root: THREE.Group; fog?: THREE.Fog; update: (f: number, cam: THREE.PerspectiveCamera) => void };

// ---------- petits outils ----------
const card = (root: THREE.Object3D, h: number, p: V3) => { const c = new Card(0.62 * h, h); c.mesh.position.set(...p); root.add(c.mesh); return c; };
const pose = (c: Card, o: Outfit, s: Pose, cam: THREE.Camera) => { c.draw(JSON.stringify([o.jacket, o.hair, o.dress ?? "", s]), (p) => drawChar(p, o, s)); c.face(cam); };
const fxCard = (root: THREE.Object3D, size: number) => { const c = new Card(size, size, 600, 600, 0.45, false); c.mesh.visible = false; root.add(c.mesh); return c; };
const showPuff = (c: Card, t: number, p: V3, col: string, cam: THREE.Camera, drift: V3 = [0, 1, 0]) => {
  c.mesh.visible = t >= 0 && t < 1; if (!c.mesh.visible) return;
  c.draw("p" + col + Math.round(t * 24), (pp) => puff(pp, t, col));
  c.mesh.position.set(p[0] + drift[0] * t, p[1] + drift[1] * t, p[2] + drift[2] * t); c.face(cam);
};
const talk = (f: number, a: number, b: number) => f >= a && f < b && Math.floor(f / 4) % 2 === 0;
/** pop élastique 0 -> 1 (léger dépassement), d images */
const pop = (f: number, at: number, d = 7) => { const t = clamp01((f - at) / d); return t <= 0 ? 0 : 1 + 0.35 * Math.sin(t * Math.PI) * (1 - t); };
const textTex = (key: string, lines: string[], o: { w?: number; h?: number; bg?: string; fg?: string; border?: string; size?: number; weight?: number } = {}) =>
  ctx("txt_" + key, o.w ?? 512, o.h ?? 256, (g) => {
    const Wd = o.w ?? 512, H = o.h ?? 256;
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, Wd, H); }
    if (o.border) { g.lineWidth = Math.round(H * 0.05); g.strokeStyle = o.border; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, Wd - g.lineWidth, H - g.lineWidth); }
    g.fillStyle = o.fg ?? "#101010"; g.textAlign = "center"; g.textBaseline = "middle";
    const sz = Math.round((o.size ?? 0.36) * H);
    g.font = `${o.weight ?? 900} ${sz}px Montserrat, sans-serif`;
    lines.forEach((l, i) => g.fillText(l, Wd / 2, H / 2 + (i - (lines.length - 1) / 2) * sz * 1.12 + H * 0.02));
  });
const noiseTex = (key: string, base: string, rep2: number, dark = 0.16, light = 0.16, n = 1600) => ctx("noise_" + key, 512, 512, (g) => {
  const r = rng(key.length * 17 + 3); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,40,50,${dark})` : `rgba(255,255,255,${light})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
}, [rep2, rep2]);
const sky = (root: THREE.Object3D, cfg: SkyCfg) => { const s = makeSky(cfg); root.add(s); return s; };
const clouds = (root: THREE.Object3D, n: number, gold: boolean, seed: number, y0: number, spread: number) => {
  const g = new THREE.Group(), r = rng(seed); root.add(g);
  for (let i = 0; i < n; i++) {
    const w = 40 + 70 * r(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: cloudSprite(1 + (i % 9), gold ? CLOUD_GOLDP : CLOUD_DAYP), transparent: true, depthWrite: false }));
    const a = r() * Math.PI * 2, d = spread * (0.6 + 0.4 * r());
    m.position.set(Math.sin(a) * d, y0 + 70 * r(), Math.cos(a) * d); m.lookAt(0, m.position.y, 0); m.layers.set(NOINK); g.add(m);
  }
  return g;
};
/** collines / montagnes de San Bernardino en couronne lointaine */
const mountains = (root: THREE.Object3D, col: string, snow: boolean) => {
  const r = rng(31);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, d = 520 + 80 * r();
    const h = mesh(new THREE.ConeGeometry(1, 1, 7, 1), toon(col), [Math.sin(a) * d, -2, Math.cos(a) * d]);
    h.scale.set(110 + 70 * r(), 70 + 90 * r(), 90); h.position.y = h.scale.y / 2 - 6; root.add(h);
    if (snow && i % 3 === 0) { const c = mesh(new THREE.ConeGeometry(1, 1, 7, 1), toon("#eef2f8"), [h.position.x, h.position.y + h.scale.y * 0.36, h.position.z]); c.scale.set(h.scale.x * 0.28, h.scale.y * 0.28, h.scale.z * 0.28); root.add(c); }
  }
};
/** palmier : tronc segmenté légèrement courbé, palmes en cônes aplatis */
const palm = (root: THREE.Object3D, x: number, z: number, h: number, seed: number, dark = false) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
  const r = rng(seed), lean = (r() - 0.5) * 0.25, trunk = toon(dark ? "#4a3a30" : "#9a7a58"), ring = toon(dark ? "#3a2a24" : "#7a5a40");
  let px = 0, pz = 0;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const y = (i + 0.5) * (h / n), k = i / n;
    px = lean * h * k * k; pz = lean * 0.4 * h * k * k;
    g.add(cyl(0.16 - 0.05 * k, 0.19 - 0.05 * k, h / n * 0.96, i % 2 ? trunk : ring, [px, y, pz]));
  }
  const top = new THREE.Vector3(px, h, pz), leaf = toon(dark ? "#1f3a2a" : "#3f8a4a"), leaf2 = toon(dark ? "#2a4a30" : "#5aa04a");
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.3, fr = new THREE.Group(); fr.position.copy(top); fr.rotation.y = a; g.add(fr);
    const l1 = mesh(new THREE.ConeGeometry(0.32, 2.2, 4), i % 2 ? leaf : leaf2, [0, 0, 1.0], [Math.PI / 2 + 0.35, 0, 0]); l1.scale.set(1, 1, 0.18); fr.add(l1);
    const l2 = mesh(new THREE.ConeGeometry(0.24, 1.8, 4), i % 2 ? leaf : leaf2, [0, -0.75, 2.55], [Math.PI / 2 + 1.0, 0, 0]); l2.scale.set(1, 1, 0.18); fr.add(l2);
    fr.rotation.x = -0.1 + 0.2 * r();
  }
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), toon("#6a4a2a"), [top.x + 0.15 * Math.cos(i * 2), top.y - 0.18, top.z + 0.15 * Math.sin(i * 2)]));
};
/** une arche en volume (tube le long d'une parabole) : hauteur h, demi-largeur a, dans le plan XY */
const archGeo = new Map<string, THREE.BufferGeometry>();
const arch3D = (h: number, a: number, mat: THREE.Material, thick: number) => {
  const key = [h, a, thick].join("_");
  if (!archGeo.has(key)) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector3(-a + 2 * a * t, h * (1 - (2 * t - 1) ** 2), 0)); }
    archGeo.set(key, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, thick, 8, false));
  }
  return new THREE.Mesh(archGeo.get(key)!, mat);
};
/** doubles arches jaunes (le « M ») hauteur h */
const arches3D = (h: number, mat: THREE.Material, thick = 0.09) => {
  const g = new THREE.Group(), a = h * 0.24;
  for (const s of [-1, 1]) { const m = arch3D(h, a, mat, h * thick); m.position.x = s * a * 0.97; g.add(m); }
  return g;
};
const lampMat = (k: number, col = "#fff2c8") => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) });

// =====================================================================================================
// 1. Le stand de San Bernardino (octogone, cuisine en chaîne), le parking, la rue ; le McDonald's de Kroc en face
// =====================================================================================================
const R8 = 4.2, AP = R8 * Math.cos(Math.PI / 8), FW = 2 * R8 * Math.sin(Math.PI / 8);
export const STAND = { AP, FW };
const tileTex = () => ctx("tiles", 512, 256, (g) => {
  g.fillStyle = "#f6f2ea"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#c9c4ba"; g.lineWidth = 3;
  for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 256); g.stroke(); }
  for (let y = 40; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = KETCHUP; g.fillRect(0, 0, 512, 40); g.fillStyle = "#141414"; g.fillRect(0, 36, 512, 6);
}, [2, 1]);
const glassTex = (key: string, lit: number) => ctx("glass_" + key, 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 512, 512);
  if (lit) { gr.addColorStop(0, "#ffe6a8"); gr.addColorStop(1, "#ffc46a"); } else { gr.addColorStop(0, "#5a86b0"); gr.addColorStop(0.5, "#2c4a74"); gr.addColorStop(1, "#203a5e"); }
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  if (!lit) { g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.moveTo(60, 512); g.lineTo(200, 0); g.lineTo(260, 0); g.lineTo(120, 512); g.fill(); }
  g.strokeStyle = "#e9edf2"; g.lineWidth = 26; g.strokeRect(13, 13, 486, 486);
  g.lineWidth = 14; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
  g.strokeStyle = "#141414"; g.lineWidth = 5; g.strokeRect(3, 3, 506, 506);
});
const fasciaTex = (key: string, text: string | null) => ctx("fascia_" + key, 1024, 256, (g) => {
  g.fillStyle = CREAM; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = KETCHUP; g.fillRect(0, 200, 1024, 40); g.fillStyle = "#141414"; g.fillRect(0, 196, 1024, 6); g.fillRect(0, 238, 1024, 18);
  if (text) { g.font = "900 120px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "#141414"; g.strokeText(text, 512, 104); g.fillStyle = KETCHUP; g.fillText(text, 512, 104); }
});
const floorTex = () => ctx("checker", 512, 512, (g) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#f4f1ea" : "#7fcab6"; g.fillRect(i * 64, j * 64, 64, 64); }
}, [6, 6]);
const lotTex = () => ctx("lot", 1024, 1024, (g) => {
  const r = rng(9); g.fillStyle = "#5f6876"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? "rgba(30,32,40,0.18)" : "rgba(255,255,255,0.12)"; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 4, 2 + r() * 4); }
  g.fillStyle = "rgba(245,245,240,0.85)"; for (let x = 0; x < 1024; x += 128) g.fillRect(x, 0, 8, 300);
}, [4, 4]);
const roadTex = () => ctx("road", 1024, 256, (g) => {
  const r = rng(11); g.fillStyle = "#464c58"; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 2400; i++) { g.fillStyle = r() < 0.5 ? "rgba(20,20,30,0.2)" : "rgba(255,255,255,0.1)"; g.fillRect(r() * 1024, r() * 256, 2 + r() * 4, 2 + r() * 4); }
  g.fillStyle = "#ffc21f"; for (let x = 0; x < 1024; x += 128) g.fillRect(x, 122, 80, 12);
}, [16, 1]);
const lawnTex = () => noiseTex("lawn", "#6aa64a", 20, 0.14, 0.12, 2600);
const concrete = () => noiseTex("concrete", "#d9d4c8", 20, 0.1, 0.18);

/** une face de l'octogone (repère local : face en z = AP, largeur FW) ; open = guichet ouvert (on passe la caméra dedans) */
const standFace = (g: THREE.Group, open: boolean, label: string | null, lit: boolean) => {
  const tile = toon("#ffffff", { map: tileTex() });
  g.add(box(FW, 1.05, 0.22, tile, [0, 0.525, AP]));
  if (!open) g.add(plane(FW - 0.1, 1.45, toon("#ffffff", { map: glassTex(lit ? "lit" : "day", lit ? 1 : 0) }), [0, 1.78, AP + 0.02]));
  else {
    g.add(box(FW + 0.2, 0.06, 0.55, toon("#c9ced6"), [0, 1.08, AP + 0.1])); // tablette inox du guichet
    for (const s of [-1, 1]) g.add(box(0.1, 1.45, 0.24, toon("#e9edf2"), [s * (FW / 2 - 0.05), 1.78, AP]));
  }
  g.add(plane(FW, 0.86, toon("#ffffff", { map: fasciaTex(label ?? "plain", label) }), [0, 2.93, AP + 0.12]));
  g.add(box(FW, 0.86, 0.2, toon(CREAM), [0, 2.93, AP]));
};

const burger = () => {
  const g = new THREE.Group();
  const b1 = mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.035, 18), toon("#e8a85a"), [0, 0.018, 0]); g.add(b1);
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 18), toon("#6a3a22"), [0, 0.05, 0]));
  const ch = box(0.15, 0.008, 0.15, toon("#ffc21f"), [0, 0.068, 0], [0, 0.6, 0]); g.add(ch);
  const top = mesh(new THREE.SphereGeometry(0.088, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon("#e8a85a"), [0, 0.072, 0]); top.scale.y = 0.62; g.add(top);
  for (let i = 0; i < 6; i++) { const a = i * 1.1; g.add(mesh(new THREE.SphereGeometry(0.008, 5, 4), toon("#fbf3df"), [0.045 * Math.cos(a), 0.12 - 0.012 * (i % 2), 0.045 * Math.sin(a)])); }
  return g;
};
const wrapped = () => { const g = new THREE.Group(); const p = mesh(new THREE.SphereGeometry(0.09, 10, 6), toon("#f4f0e4"), [0, 0.05, 0]); p.scale.set(1, 0.55, 1); g.add(p); g.add(box(0.12, 0.004, 0.03, toon(KETCHUP), [0, 0.098, 0])); return g; };
/** Multimixer : socle vert d'eau, colonne chromée, tête, cinq gobelets inox (la machine que Kroc vendait) */
const swirlTex = () => ctx("swirl", 128, 128, (g) => { g.fillStyle = "#f6e2d8"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = "#d98aa0"; g.lineWidth = 9; g.beginPath(); for (let a = 0; a < 12; a += 0.2) g.lineTo(64 + 4.6 * a * Math.cos(a), 64 + 4.6 * a * Math.sin(a)); g.stroke(); });
const mixer = () => {
  const g = new THREE.Group(), green = toon("#9fd8c4"), chromeM = toon("#d9dde3");
  g.add(box(0.3, 0.06, 0.22, green, [0, 0.03, 0]));
  g.add(cyl(0.025, 0.03, 0.46, chromeM, [0, 0.27, -0.08]));
  g.add(box(0.32, 0.08, 0.14, green, [0, 0.5, -0.02]));
  const spin: THREE.Object3D[] = [];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.062;
    g.add(cyl(0.004, 0.004, 0.2, chromeM, [x, 0.37, 0.0]));
    g.add(cyl(0.026, 0.02, 0.15, chromeM, [x, 0.14, 0.0]));
    const top = mesh(new THREE.CircleGeometry(0.024, 14), flat("#ffffff", { map: swirlTex() }), [x, 0.217, 0], [-Math.PI / 2, 0, 0]); g.add(top); spin.push(top);
  }
  return { g, spin };
};
const numTex = (n: number) => ctx("num" + n, 128, 128, (g) => {
  g.fillStyle = MUSTARD; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = "#141414"; g.stroke();
  g.font = "900 84px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = KETCHUP; g.fillText(String(n), 64, 70);
});
const signBoard = (key: string, draw: (g: CanvasRenderingContext2D) => void, w: number, h: number) =>
  ctx(key, w, h, draw);

/** le McDonald's de Kroc en face (1961) : bâtiment carrelé, toit en pente, deux grandes arches qui percent le toit, enseigne */
const krocStand = (lit: boolean) => {
  const g = new THREE.Group();
  const stripe = ctx("krocwall", 512, 256, (c) => { for (let x = 0; x < 512; x += 64) { c.fillStyle = (x / 64) % 2 ? "#f6f2ea" : KETCHUP; c.fillRect(x, 0, 64, 256); } c.strokeStyle = "#141414"; c.lineWidth = 4; for (let x = 0; x <= 512; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); } }, [3, 1]);
  g.add(box(11, 1.1, 6, toon("#ffffff", { map: stripe }), [0, 0.55, 0]));
  g.add(plane(10.6, 1.6, toon("#ffffff", { map: glassTex(lit ? "lit" : "day2", lit ? 1 : 0) }), [0, 1.9, 3.02]));
  if (lit) g.add(plane(10.4, 1.5, lampMat(1.6, "#ffd890"), [0, 1.9, 3.0]));
  const roof = mesh(new THREE.BoxGeometry(12, 0.3, 7.5), toon("#f6f2ea"), [0, 3.0, -0.3], [-0.12, 0, 0]); g.add(roof);
  g.add(box(12.1, 0.18, 0.2, toon(KETCHUP), [0, 3.2, 3.4]));
  const archM = toon(lit ? "#ffd23a" : "#e8b52a", lit ? { emissive: "#ffb21a", ei: 1.6 } : {});
  for (const s of [-1, 1]) { const a = arch3D(7.2, 3.6, archM, 0.32); a.position.set(s * 4.2, 0, 0.2); a.rotation.y = Math.PI / 2; g.add(a); }
  // enseigne sur mât
  g.add(cyl(0.12, 0.14, 7, toon("#d9dde3"), [7.2, 3.5, 2.6]));
  const sgn = plane(4.2, 2.6, flat("#ffffff", { map: signBoard("krocsign" + (lit ? 1 : 0), (c) => krocSign(c, lit ? 1 : 0), 1024, 640), transparent: true, alphaTest: 0.1 }), [7.2, 7.4, 2.7]);
  if (lit) (sgn.material as THREE.MeshBasicMaterial).color.setScalar(1.7);
  g.add(sgn);
  return g;
};

export type StandMode = "day" | "dusk" | "night";
export const standSet = (mode: StandMode): SetObj => {
  const root = new THREE.Group(), night = mode === "night", dusk = mode === "dusk";
  const skyCfg: SkyCfg = night ? { top: "#03050f", mid: "#0c1430", hor: "#26305a", low: "#10142a", glow: "#3a4a8a", sun: [200, -30], sunCol: "#000000", sunSize: 0.9999 }
    : dusk ? { top: "#2a2f6e", mid: "#8a5a9a", hor: "#ffad6b", low: "#6a4f7a", glow: "#ffb070", sun: [20, 5], sunCol: "#ffe2a8", sunSize: 0.9992 }
    : { top: "#2a78c4", mid: "#56aee0", hor: "#c4e8ef", low: "#a8c4c8", glow: "#fff6e0", sun: [210, 52], sunCol: "#fff6e0", sunSize: 0.9997 };
  const skyM = sky(root, skyCfg);
  if (night) makeLights(root, { sun: sunVec(60, 35), sunCol: "#8aa0ff", sunI: 0.9, skyCol: "#3a4a8a", gndCol: "#1a1a2a", hemiI: 0.75, amb: 0.12 });
  else if (dusk) makeLights(root, { sun: sunVec(20, 9), sunCol: "#ffb36b", sunI: 2.8, skyCol: "#7a6ab0", gndCol: "#6a4a3a", hemiI: 0.85, amb: 0.1 });
  else makeLights(root, { sun: sunVec(140, 48), sunCol: "#fff2dc", sunI: 2.3, skyCol: "#9fd0f0", gndCol: "#8a7a6a", hemiI: 0.9, amb: 0.12 });
  // sol : parking, trottoirs, rue, pelouses
  root.add(mesh(new THREE.PlaneGeometry(4000, 4000), toon("#ffffff", { map: lawnTex() }), [0, -0.03, 0], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(44, 22), toon("#ffffff", { map: lotTex() }), [0, 0.0, 0], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(600, 2.4), toon("#ffffff", { map: concrete() }), [0, 0.01, 12.2], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(600, 9), toon("#ffffff", { map: roadTex() }), [0, 0.005, 17.9], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(600, 2.4), toon("#ffffff", { map: concrete() }), [0, 0.01, 23.6], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.CircleGeometry(R8 + 1.4, 8, Math.PI / 8), toon("#ffffff", { map: concrete() }), [0, 0.012, 0], [-Math.PI / 2, 0, 0]));
  mountains(root, night ? "#1a2040" : dusk ? "#8a6a8a" : "#8a9cc8", !night);
  if (!night) clouds(root, 16, dusk, 41, 120, 520);
  // le stand
  const stand = new THREE.Group(); root.add(stand);
  for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(); g.rotation.y = (k * Math.PI) / 4; stand.add(g);
    standFace(g, k === 0, k === 0 ? "HAMBURGERS" : k === 1 || k === 7 ? "15¢" : null, false);
  }
  stand.add(mesh(new THREE.CircleGeometry(R8 - 0.05, 8, Math.PI / 8), toon("#ffffff", { map: floorTex() }), [0, 0.02, 0], [-Math.PI / 2, 0, 0]));
  stand.add(mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.26, 8, 1, false, Math.PI / 8), toon("#f6f2ea"), [0, 3.47, 0]));
  stand.add(mesh(new THREE.CylinderGeometry(5.26, 5.26, 0.1, 8, 1, false, Math.PI / 8), toon(KETCHUP), [0, 3.33, 0]));
  stand.add(mesh(new THREE.CylinderGeometry(1.4, 1.8, 0.6, 8, 1, false, Math.PI / 8), toon("#e9edf2"), [0, 3.9, -1.2]));
  // cuisine : comptoir central inox, plaque de cuisson, friteuse, plan de garniture, le rang des huit Multimixer
  const inox = toon("#c9ced6"), inoxD = toon("#9aa1ab");
  stand.add(box(5.4, 0.95, 0.7, inoxD, [0, 0.475, -0.6]), box(5.5, 0.05, 0.78, inox, [0, 0.97, -0.6]));
  stand.add(box(2.2, 0.9, 0.8, toon("#3a3a42"), [1.4, 0.45, -2.75]), box(2.2, 0.05, 0.8, toon("#22232a"), [1.4, 0.92, -2.75]));
  const patties: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) { const p = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 14), toon("#5a3220"), [0.5 + (i % 6) * 0.36, 0.96, -2.95 + Math.floor(i / 6) * 0.35]); stand.add(p); patties.push(p); }
  stand.add(box(1.2, 1.0, 0.8, inox, [-1.6, 0.5, -2.75]));
  stand.add(cyl(0.02, 0.02, 1.4, toon("#9aa1ab"), [1.4, 2.2, -2.75])); // hotte
  stand.add(box(2.4, 0.5, 1.0, inox, [1.4, 2.85, -2.75]));
  const counterF = box(3.1, 0.05, 0.55, inox, [0, 1.02, AP - 0.55]); stand.add(counterF);
  stand.add(box(3.1, 1.0, 0.5, inoxD, [0, 0.5, AP - 0.55]));
  const mixers = Array.from({ length: 8 }, (_, i) => { const m = mixer(); m.g.position.set(1.33 - i * 0.38, 1.045, AP - 0.62); stand.add(m.g); return m; });
  const nums = mixers.map((m, i) => { const p = plane(0.17, 0.17, flat("#ffffff", { map: numTex(i + 1), transparent: true, alphaTest: 0.1, depthWrite: false }), [m.g.position.x, 1.7, AP - 0.62]); p.layers.set(NOINK); p.renderOrder = 4; stand.add(p); return p; });
  // burgers qui glissent le long de la chaîne
  const NB = 12, burgers = Array.from({ length: NB }, () => { const b = burger(); b.scale.setScalar(0.95); stand.add(b); const w = wrapped(); w.scale.setScalar(0.95); stand.add(w); return { b, w }; });
  const hero = burger(); hero.scale.setScalar(1.15); hero.position.set(-2.05, 0.995, -0.42); stand.add(hero);
  const tag15 = plane(0.5, 0.5, flat("#ffffff", { map: signBoard("tag15", priceTag, 512, 512), transparent: true, alphaTest: 0.1 }), [-2.25, 1.72, -0.95], [0, 0.3, 0]);
  tag15.layers.set(NOINK); tag15.renderOrder = 4; stand.add(tag15);
  const steams = [fxCard(stand, 0.7), fxCard(stand, 0.7), fxCard(stand, 0.7)];
  // l'enseigne du toit : lettres une à une (elles tombent dans l'accroche), puis le panneau THE BIG M (hissé en 1961)
  const lettersTex = ctx("letters", 256 * SIGN_LETTERS.length, 320, (c) => signLetters(c, 0));
  const letterW = SIGN_LETTERS.map((ch) => (ch === "'" ? 0.24 : ch === "c" ? 0.46 : 0.58));
  const total = letterW.reduce((a, b) => a + b, 0);
  const LY = 0.38; // lettres posées sur un châssis, au bord avant du toit
  const rack = new THREE.Group(); rack.position.set(0, 3.6, 4.5); stand.add(rack);
  rack.add(box(total + 0.4, 0.08, 0.08, toon("#e9edf2"), [0, LY, -0.1]), box(total + 0.4, 0.07, 0.07, toon("#e9edf2"), [0, LY + 0.8, -0.1]));
  for (const x of [-total / 2, -total / 6, total / 6, total / 2]) rack.add(box(0.07, LY + 0.85, 0.07, toon("#e9edf2"), [x, (LY + 0.85) / 2, -0.1]));
  let cx0 = -total / 2;
  const letters = SIGN_LETTERS.map((_, i) => {
    const w = letterW[i], geo = new THREE.PlaneGeometry(0.62, 0.78);
    geo.translate(0, 0.39, 0);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / SIGN_LETTERS.length);
    const m = new THREE.Mesh(geo, toon("#ffffff", { map: lettersTex, transparent: true, side: THREE.DoubleSide }));
    (m.material as THREE.MeshToonMaterial).alphaTest = 0.3;
    const g = new THREE.Group(); g.add(m); const x = cx0 + w / 2; cx0 += w;
    g.position.set(x, LY + 0.02, 0); rack.add(g);
    return { g, x };
  });
  const bigM = plane(4.4, 2.2, toon("#ffffff", { map: imgTex("bigm_sign", () => signBoard("bigm0", (c) => bigMSign(c, 0), 1024, 512)), transparent: true }), [0, 0, 0]);
  (bigM.material as THREE.MeshToonMaterial).alphaTest = 0.3;
  const bigMG = new THREE.Group(); bigMG.add(bigM); bigM.position.y = 1.1; stand.add(bigMG);
  for (const x of [-1.5, 1.5]) bigMG.add(cyl(0.05, 0.05, 0.55, toon("#3a3f4a"), [x, -0.2, -0.03]));
  const ropes = [cyl(0.015, 0.015, 1, toon("#c9a46a"), [0, 0, 0]), cyl(0.015, 0.015, 1, toon("#c9a46a"), [0, 0, 0])]; ropes.forEach((r) => stand.add(r));
  const closed = plane(0.7, 0.42, toon("#ffffff", { map: textTex("ferme", ["FERMÉ"], { w: 512, h: 300, bg: CREAM, fg: KETCHUP, border: LOGO_INK, size: 0.5 }), side: THREE.DoubleSide }), [0, 0, 0]);
  const open = plane(0.7, 0.42, toon("#ffffff", { map: textTex("ouvert", ["OUVERT"], { w: 512, h: 300, bg: "#2f9a6a", fg: CREAM, border: LOGO_INK, size: 0.42 }), side: THREE.DoubleSide }), [0, 0, 0]);
  const board = new THREE.Group(); board.position.set(0.9, 2.0, AP + 0.25); board.add(closed, open); open.position.z = 0.004; closed.rotation.y = Math.PI; stand.add(board);
  // palmiers, lampadaires, voitures garées, bâtiments d'en face
  for (let x = -60; x <= 60; x += 12) { palm(root, x + 3, 10.6, 8.5 + (x % 3), 5 + x, night); if (Math.abs(x) > 8) palm(root, x - 2, 25.2, 9 + (x % 2), 9 + x, night); }
  for (const [x, z] of [[-9, -7], [9, -7], [-12, 2], [12, 2], [-6, -12], [6, -12]] as const) palm(root, x, z, 9, x * 3 + z, night);
  const lamps: THREE.Mesh[] = [];
  for (let x = -45; x <= 45; x += 18) { root.add(cyl(0.06, 0.08, 5.5, toon("#5d6472"), [x, 2.75, 13.2])); root.add(box(0.9, 0.06, 0.08, toon("#5d6472"), [x + 0.4, 5.5, 13.2])); const l = mesh(new THREE.SphereGeometry(0.16, 10, 8), lampMat(night ? 3 : 1.1), [x + 0.8, 5.4, 13.2]); root.add(l); lamps.push(l); }
  const carCols: [string, string][] = [["#3fb5b0", "#f4f1ea"], ["#f08aa8", "#f4f1ea"], ["#ffd86a", "#f4f1ea"], ["#d8282e", "#f4f1ea"], ["#8fd6c2", "#2a6a5a"], ["#5a7ad8", "#f4f1ea"]];
  const parked: Car[] = [];
  const spots: [number, number, number][] = [[-9.5, 4, Math.PI / 2], [-9.5, 7.2, Math.PI / 2], [9.5, 3.6, -Math.PI / 2], [9.5, 6.8, -Math.PI / 2], [-6.5, -6, 0.3], [6.8, -6.2, -0.4], [-13, 6, Math.PI / 2], [13, 7, -Math.PI / 2]];
  spots.forEach(([x, z, yaw], i) => { const c = build50s(...carCols[i % carCols.length]); c.root.position.set(x, 0, z); c.root.rotation.y = yaw; root.add(c.root); parked.push(c); });
  const shops = new THREE.Group(); root.add(shops);
  const shopCols = ["#f2d7a6", "#a8d8e0", "#f4c4b0", "#e8e0c8"];
  for (let i = 0; i < 8; i++) { const x = -70 + i * 18; if (x > -10 && x < 14) continue; const h = 4 + (i % 3); shops.add(box(14, h, 8, toon(shopCols[i % 4]), [x, h / 2, 33])); shops.add(box(14.2, 0.4, 8.2, toon(i % 2 ? KETCHUP : "#2f7a8a"), [x, h + 0.2, 33])); }
  shops.add(cyl(0.1, 0.12, 6, toon("#d9dde3"), [-24, 3, 27.5]));
  shops.add(plane(3.2, 1.2, toon("#ffffff", { map: textTex("motel", ["MOTEL"], { w: 512, h: 192, bg: "#2f9a8a", fg: CREAM, border: LOGO_INK, size: 0.55 }), side: THREE.DoubleSide }), [-24, 6.4, 27.5], [0, Math.PI, 0]));
  // le McDonald's de Kroc, en face (1961)
  const kroc = krocStand(dusk || night); kroc.position.set(1.5, 0, 31); kroc.rotation.y = Math.PI; root.add(kroc);
  const krocLit = krocStand(true); krocLit.position.copy(kroc.position); krocLit.rotation.y = Math.PI; root.add(krocLit);
  // personnages
  const dick = card(root, 1.95, [-0.62, 0, 5.3]), mac = card(root, 1.78, [0.62, 0, 5.4]);
  const krocC = card(root, 1.85, [-3, 0, 8.4]);
  const workers = [0, 1, 2, 3].map((i) => card(stand, 1.8, [-2.0 + i * 1.32, 0, -1.4]));
  const roofW = [card(stand, 1.8, [-2.3, 3.6, 2.4]), card(stand, 1.8, [2.3, 3.6, 2.4])];
  const NQ = 8, queue = Array.from({ length: NQ }, (_, i) => card(root, i % 5 === 4 ? 1.25 : 1.72 + 0.08 * (i % 3), [0, 0, 0]));
  const qSpot = (i: number): V3 => { const s = i % 2 ? 1 : -1, n = Math.floor(i / 2), a = (s * Math.PI) / 4, d = AP + 0.9 + n * 0.95; return [Math.sin(a) * d + s * 0.15 * (n % 2), 0, Math.cos(a) * d]; };
  const krocCar = build50s("#23392f", "#23392f", 1.12); root.add(krocCar.root);
  const tumble = fxCard(root, 0.9);
  const dust = fxCard(root, 1.6);
  const fog = night ? new THREE.Fog("#141a36", 90, 700) : dusk ? new THREE.Fog("#e4a07a", 120, 900) : new THREE.Fog("#c4e8ef", 130, 900);
  // temps
  const fPerdu = W("perdu"), fLeurN = W("leur", 0), fDick = W("dick"), fMac = W("mac"), fQuinze = W("quinze"), fUsine = W("usine"), fCuis = W("cuisine");
  const fRay = W("ray"), fVend = W("vendeur"), fDeb = W("débarque"), fIls = W("ils", 0), fHuit = W("huit");
  const fLeur3 = W("leur", 3), fBigM = W("big", 0), fM = WX("m", 0) /* « M ». */, fBref = W("bref"), fOuvre = W("ouvre", 1), fFerm = W("fermer");
  const fSauf = W("sauf"), fEtToi = W("et", 5), fSigne = W("signé");
  const letterFall = (i: number) => fPerdu + Math.round(i * 3.6);
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      const era61 = f >= fLeur3 - 4; // le Big M (1961) : plus de lettres, le panneau
      const hook = f < 140;
      // ---- lettres (tombent une à une dans l'accroche) ----
      rack.visible = !era61; // le châssis des lettres disparaît avec elles (sinon il barre le panneau)
      letters.forEach((L, i) => {
        L.g.visible = !era61;
        const t = f - letterFall(i);
        if (!hook || t < 0) { L.g.position.set(L.x, LY + 0.02, 0); L.g.rotation.set(0, 0, 0); return; }
        // la lettre bascule en avant, passe le bord du toit, puis tombe devant le guichet
        const tip = 7, gA = 9.8 / 900, y0 = LY + 0.02, drop = y0 + 3.57;
        if (t < tip) { const u = t / tip; L.g.rotation.set(0.7 * u * u, 0, 0); L.g.position.set(L.x, y0 + 0.06 * Math.sin(u * Math.PI), 0.6 * u * u); return; }
        const tf = t - tip, y = y0 - 0.5 * gA * tf * tf;
        if (y > -3.57) { L.g.position.set(L.x + 0.01 * tf * Math.sign(L.x), y, 0.6 + 0.035 * tf); L.g.rotation.set(0.7 + 0.09 * tf, 0, 0.02 * tf * (i % 2 ? 1 : -1)); }
        else { const tl = Math.sqrt((2 * drop) / gA); const bounce = Math.max(0, 0.12 * Math.sin(((tf - tl) / 6) * Math.PI)) * ((tf - tl) < 6 ? 1 : 0);
          L.g.position.set(L.x + 0.01 * tl * Math.sign(L.x), -3.57 + bounce, 0.6 + 0.035 * tl); L.g.rotation.set(Math.PI / 2, 0, 0.02 * tl * (i % 2 ? 1 : -1)); }
      });
      // ---- panneau THE BIG M : hissé avec des cordes, se pose sur « M » ----
      const hoist = smooth((f - (fLeur3 + 4)) / (fM - fLeur3 - 4));
      bigMG.visible = era61;
      const settle = f >= fM ? 0.04 * Math.sin(((f - fM) / 8) * Math.PI) * Math.max(0, 1 - (f - fM) / 16) : 0;
      bigMG.position.set(0, lerp(0.15, 4.05, hoist) - settle, AP - 0.62 + lerp(1.9, 0, hoist));
      bigMG.rotation.set(lerp(-0.35, 0, hoist), 0, 0.05 * Math.sin(f * 0.25) * (1 - hoist));
      const roofOn = era61 && f < fM + 30 && f < fBref;
      roofW.forEach((c, i) => {
        c.mesh.visible = roofOn;
        if (c.mesh.visible) pose(c, worker(i + 1), { expr: f >= fM ? "proud" : "stern", blink: blinkAt(f, 51 + i), seed: 51 + i, wave: f < fM ? 0.2 + 0.25 * Math.sin(f * 0.4 + i) : 0.8, thumb: f >= fM + 4, facing: i ? -1 : 1 }, cam);
      });
      ropes.forEach((r, i) => {
        r.visible = roofOn && f < fM + 2;
        if (!r.visible) return;
        const s = i ? 1 : -1, a = new THREE.Vector3(s * 2.0, bigMG.position.y + 2.1, bigMG.position.z), b = new THREE.Vector3(s * 2.3 - s * 0.35, 3.6 + 1.25, 2.4);
        const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
        r.position.copy(mid); r.scale.set(1, len, 1); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      });
      // ---- pancarte OUVERT / FERMÉ ----
      const flip = smooth((f - (fFerm - 3)) / 5);
      board.visible = era61 && f >= fBref;
      board.rotation.y = Math.PI * flip;
      // ---- cuisine : burgers en chaîne, vapeur, mélangeurs ----
      const chain = f >= 140 && f < fIls + 200;
      burgers.forEach(({ b, w }, i) => {
        const x = 2.5 - (((f * 0.045 + i * (5.0 / NB)) % 5.0 + 5.0) % 5.0);
        b.visible = chain && x > -1.0; w.visible = chain && x <= -1.0;
        b.position.set(x, 0.995, -0.62); w.position.set(x, 0.995, -0.62); b.rotation.y = i;
      });
      patties.forEach((p, i) => (p.position.y = 0.96 + (Math.floor(f / 6 + i) % 9 === 0 ? 0.04 : 0)));
      steams.forEach((s, i) => showPuff(s, ((f + i * 11) % 34) / 34, [0.7 + i * 0.6, 1.05, -2.85], "#f4f4f6", cam, [0, 0.9, 0.1]));
      const tk = pop(f, fQuinze - 2, 8);
      tag15.visible = tk > 0 && f < fIls; tag15.scale.setScalar(Math.max(0.001, tk));
      hero.visible = f > 300 && f < fIls;
      const spinOn = f >= fIls - 10 && f < 700;
      mixers.forEach((m, i) => {
        m.spin.forEach((s, j) => (s.rotation.z = spinOn ? f * 0.9 + j : j));
        m.g.position.y = 1.045 + (spinOn ? 0.004 * Math.sin(f * 3.1 + i) : 0);
        const nk = pop(f, fIls + 6 + i * ((fHuit - fIls - 6) / 7), 6);
        nums[i].visible = spinOn && nk > 0; nums[i].scale.setScalar(Math.max(0.001, nk)); nums[i].quaternion.copy(cam.quaternion);
      });
      workers.forEach((c, i) => {
        c.mesh.visible = !era61 && f >= 140 && f < 700;
        if (c.mesh.visible) pose(c, worker(i), { expr: i === 3 ? "whistle" : f >= fUsine - 2 && i % 2 ? "grin" : "neutral", blink: blinkAt(f, 61 + i), seed: 61 + i,
          wave: 0.15 + 0.3 * Math.abs(Math.sin(f * 0.22 + i * 1.7)), look: i < 2 ? 1 : -1 }, cam);
      });
      // ---- les frères ----
      let dp: Pose = { expr: "proud", blink: blinkAt(f, 3), seed: 3 }, mp: Pose = { expr: "proud", blink: blinkAt(f, 7), seed: 7 };
      let dPos: V3 = [-0.62, 0, 5.3], mPos: V3 = [0.62, 0, 5.4], bros = true;
      if (hook) {
        if (f < 30) { dPos = [-0.5, 0, 7.0]; mPos = [0.5, 0, 7.05]; } else { dPos = [-0.62, 0, 5.5]; mPos = [0.62, 0, 5.55]; }
        if (f < 30) { dp = { ...dp, thumb: true, wave: 0.7 }; mp = { ...mp, expr: "grin" }; }
        else if (f < fLeurN - 4) { dp = { ...dp, expr: "shock", look: 0 }; mp = { ...mp, expr: "shock" }; }
        else { dp = { ...dp, expr: f < fLeurN + 10 ? "shock" : "sad" }; mp = { ...mp, expr: f < fLeurN + 14 ? "pained" : "sad" }; }
      } else if (f < 449) { // plan-séquence 1948 : de part et d'autre du guichet, ils saluent
        dPos = [-1.15, 0, 4.75]; mPos = [1.2, 0, 4.8];
        dp = { ...dp, expr: f >= fDick - 3 ? "grin" : "smile", wave: f >= fDick - 3 && f < fCuis ? 0.9 : undefined };
        mp = { ...mp, expr: f >= fMac - 3 ? "grin" : "smile", wave: f >= fMac - 3 && f < fCuis ? 0.9 : undefined, facing: -1 };
      } else if (f < 700) { // 1954 : Kroc débarque
        dPos = [-1.4, 0, 4.6]; mPos = [1.3, 0, 4.6];
        dp = { ...dp, expr: f >= fDeb ? "smile" : "neutral", look: -1 }; mp = { ...mp, expr: f >= fDeb ? "smile" : "neutral", look: -1 };
        if (f >= fIls - 1) bros = false;
      } else if (f < fBref) { // 1961 : sous le panneau qu'on hisse
        dPos = [-0.9, 0, 5.6]; mPos = [0.7, 0, 5.7];
        dp = { ...dp, expr: f >= fBigM ? "sad" : "nervous", look: 0 }; mp = { ...mp, expr: f >= fBigM ? "sad" : "nervous" };
      } else if (f < fSauf - 1) { // le crépuscule : Kroc ouvre en face, les clients s'en vont
        dPos = [-1.25, 0, 5.0]; mPos = [1.25, 0, 5.1];
        const shocked = f >= FLASH_AT - 1;
        dp = { ...dp, expr: shocked ? (f >= fFerm - 2 ? "sad" : "shock") : "smile", facing: 1 }; mp = { ...mp, expr: shocked ? (f >= fFerm - 2 ? "pained" : "shock") : "smile", facing: -1 };
      } else { // la nuit : assis sur la marche, puis face caméra
        dPos = [-0.4, 0, 4.7]; mPos = [0.42, 0, 4.75];
        const face = f >= fEtToi - 1;
        dp = { ...dp, mode: face ? "stand" : "sit", expr: face ? (f >= fSigne - 2 ? "wink" : "neutral") : "sad", pen: face ? 0 : undefined };
        mp = { ...mp, mode: face ? "stand" : "sit", expr: face ? "sad" : "sad", look: face ? 0 : 1 };
        if (!face) { dPos = [-0.5, 0.05, 4.55]; mPos = [0.55, 0.05, 4.6]; }
      }
      dick.mesh.visible = mac.mesh.visible = bros;
      dick.mesh.position.set(...dPos); mac.mesh.position.set(...mPos);
      if (bros) { pose(dick, DICK, dp, cam); pose(mac, MAC, mp, cam); }
      // ---- Ray Kroc arrive en berline (1954) ----
      const fArr = fRay - 30, carX = f < fArr ? -40 : lerp(-40, -3.2, smooth((f - fArr) / 40) ** 0.7);
      krocCar.root.visible = f >= 440 && f < 700;
      krocCar.root.position.set(carX, 0, 9.6); krocCar.root.rotation.y = 0; krocCar.spin(carX / 0.38); krocCar.lights(0);
      krocCar.body.rotation.z = f >= fArr + 38 && f < fArr + 48 ? -0.03 * Math.sin(((f - fArr - 38) / 10) * Math.PI) : 0;
      const out = f >= fVend - 10;
      krocC.mesh.visible = krocCar.root.visible && out;
      if (krocC.mesh.visible) {
        const walk = smooth((f - (fDeb - 6)) / 26), atWin = f >= fIls - 1;
        const p0: V3 = [-3.6, 0, 8.4], p1: V3 = [-0.3, 0, 5.2];
        if (atWin) krocC.mesh.position.set(-1.14, 0, AP + 0.95); else krocC.mesh.position.set(lerp(p0[0], p1[0], walk), 0, lerp(p0[2], p1[2], walk));
        const popE = clamp01((f - (fHuit - 3)) / 4);
        pose(krocC, KROC, { expr: atWin ? (f >= fHuit - 3 ? "shock" : "grin") : f >= fDeb - 2 ? "grin" : "smile", blink: blinkAt(f, 13), seed: 13, box: !atWin && f < fIls,
          mode: walk > 0 && walk < 1 && !atWin ? "stroll" : "stand", phase: (f % 16) / 16, pop: atWin ? popE : 0, look: atWin ? -1 : 0 }, cam);
      }
      // ---- la file de clients (traverse la rue au crépuscule) ----
      queue.forEach((c, i) => {
        const base = qSpot(i);
        let pos: V3 = base, mode: Pose["mode"] = "stand", vis = f >= 140 && !(night) && !(f >= 449 && f < fIls + 60 && false);
        if (f >= fBref && dusk) {
          // dès que le McDonald's d'en face s'allume, chaque client part vers lui en s'écartant de l'axe central (les caméras y sont)
          const leave = FLASH_AT + 2 + Math.round(i * 2.5), k = clamp01((f - leave) / 50), side = i % 2 ? 1 : -1;
          pos = [lerp(base[0], side * (1.8 + Math.floor(i / 2) * 0.7), k), 0, lerp(base[2], 26 + (i % 3), k)];
          mode = k > 0 && k < 1 ? "stroll" : "stand";
          vis = k < 1;
        }
        if (hook) vis = false;
        c.mesh.visible = vis;
        if (vis) { c.mesh.position.set(...pos); pose(c, customer(i), { expr: f >= FLASH_AT && dusk ? "grin" : i % 3 ? "smile" : "neutral", blink: blinkAt(f, 71 + i), seed: 71 + i, mode, phase: ((f + i * 5) % 16) / 16, look: i % 2 ? -1 : 1 }, cam); }
      });
      // ---- en face : le McDonald's de Kroc surgit (« ouvre ») puis s'allume (« McDonald's », flash) ----
      const rise = f < fOuvre - 2 ? 0 : Math.min(1.08, smooth((f - (fOuvre - 2)) / 9) * 1.08) - 0.08 * smooth((f - (fOuvre + 7)) / 5);
      const showK = dusk || night;
      kroc.visible = showK && f < FLASH_AT && !night; krocLit.visible = showK && (f >= FLASH_AT || night);
      kroc.scale.set(1, Math.max(0.001, dusk ? rise : 1), 1);
      // ---- boule d'herbe sèche qui roule devant le Big M fermé ----
      const tt = (f - (fFerm - 20)) / 44;
      tumble.mesh.visible = dusk && tt >= 0 && tt < 1;
      if (tumble.mesh.visible) { tumble.draw("tw" + (Math.floor(f / 2) % 8), (pp) => tumbleweed(pp, f * 0.35)); tumble.mesh.position.set(lerp(-7, 7, tt), 0.0 + 0.25 * Math.abs(Math.sin(tt * 9)), 7.6); tumble.face(cam); }
      showPuff(dust, (f - (fOuvre - 2)) / 20, [1.5, 0.6, 27], "#e8d2b0", cam, [0, 1.6, -1]);
      dust.mesh.visible = dust.mesh.visible && dusk;
      lamps.forEach((l) => ((l.material as THREE.MeshBasicMaterial).color.set(new THREE.Color("#fff2c8").multiplyScalar(night || (dusk && f > FLASH_AT + 30) ? 3 : 1.05))));
      parked.forEach((c, i) => { c.root.visible = !(dusk && i < 4) && !night; });
    },
  };
};
/** boule d'herbe sèche (600 x 600) */
const tumbleweed = (p: Pen, a: number) => {
  const g = p.g; g.save(); g.translate(300, 330); g.rotate(a);
  g.strokeStyle = "#8a6a3a"; g.lineWidth = 9; g.lineCap = "round";
  for (let i = 0; i < 26; i++) { const t = i * 2.4; g.beginPath(); g.ellipse(0, 0, 220 - (i % 5) * 20, 160 + (i % 4) * 22, t, 0, Math.PI * 1.3); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 236, 0, 7); g.stroke();
  g.restore();
};

// =====================================================================================================
// 2. Le bureau de Ray Kroc : carte des États-Unis (arches qui poussent), bureau, contrat, sacs d'argent
// =====================================================================================================
/** contour simplifié des 48 États (longitude, latitude) */
const USA: [number, number][] = [[-124.7, 48.4], [-124.0, 46.3], [-124.1, 43.0], [-124.2, 41.9], [-123.8, 39.8], [-122.4, 37.8], [-121.9, 36.6], [-120.6, 34.5], [-118.5, 34.0],
  [-117.1, 32.5], [-114.7, 32.7], [-111.1, 31.3], [-108.2, 31.3], [-106.5, 31.8], [-104.5, 29.6], [-103.1, 29.0], [-101.4, 29.8], [-99.5, 27.5], [-97.4, 25.9], [-97.4, 27.8],
  [-95.0, 29.3], [-93.8, 29.7], [-91.0, 29.2], [-89.4, 29.0], [-89.6, 30.2], [-88.0, 30.4], [-86.5, 30.4], [-85.0, 29.7], [-84.0, 30.0], [-82.7, 28.0], [-81.8, 26.1],
  [-80.9, 25.2], [-80.1, 25.8], [-80.0, 27.0], [-80.6, 28.5], [-81.3, 30.5], [-81.0, 31.9], [-79.9, 32.7], [-78.5, 33.9], [-77.0, 34.7], [-75.5, 35.3], [-75.9, 36.9],
  [-76.0, 38.0], [-75.1, 38.8], [-74.0, 40.5], [-72.0, 41.0], [-70.7, 41.5], [-70.0, 41.8], [-70.6, 42.6], [-70.7, 43.1], [-69.0, 44.0], [-67.0, 44.8], [-67.8, 47.1],
  [-69.2, 47.4], [-71.5, 45.0], [-74.9, 45.0], [-76.8, 43.6], [-79.0, 43.3], [-79.2, 42.6], [-82.5, 41.7], [-83.5, 41.7], [-82.4, 43.0], [-82.5, 45.3], [-84.5, 46.5],
  [-88.0, 48.0], [-89.6, 48.0], [-95.2, 49.0], [-123.3, 49.0]];
const MAPW = 2048, MAPH = 1280;
const mapXY = (lon: number, lat: number): [number, number] => [((lon + 126) / 60) * MAPW, ((50.5 - lat) / 27) * MAPH];
/** villes (lon, lat) où les arches poussent, d'ouest en est */
const CITIES: [number, number][] = [[-117.3, 34.1], [-118.2, 34.05], [-122.4, 37.8], [-121.5, 38.6], [-117.2, 32.7], [-112.1, 33.4], [-115.1, 36.2], [-122.7, 45.5], [-122.3, 47.6],
  [-111.9, 40.8], [-104.9, 39.7], [-106.6, 35.1], [-97.5, 35.5], [-96.8, 32.8], [-95.4, 29.8], [-98.5, 29.4], [-94.6, 39.1], [-96.0, 41.3], [-93.3, 45.0], [-90.2, 38.6],
  [-87.6, 41.9], [-87.9, 42.05], [-88.0, 43.0], [-86.2, 39.8], [-84.5, 39.1], [-83.0, 40.0], [-83.0, 42.3], [-81.7, 41.5], [-80.0, 40.4], [-90.0, 35.1], [-86.8, 36.2],
  [-86.8, 33.5], [-84.4, 33.7], [-90.1, 29.95], [-81.4, 28.5], [-80.2, 25.8], [-80.8, 35.2], [-77.4, 37.5], [-77.0, 38.9], [-76.6, 39.3], [-75.2, 39.95], [-74.0, 40.7],
  [-73.2, 41.2], [-71.1, 42.35], [-71.4, 41.8], [-73.8, 42.65], [-78.9, 42.9], [-82.5, 27.9]];
export const usMap = () => ctx("usmap", MAPW, MAPH, (g) => {
  g.fillStyle = "#efe2c0"; g.fillRect(0, 0, MAPW, MAPH);
  const r = rng(3); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(140,110,60,${0.05 + 0.06 * r()})`; g.fillRect(r() * MAPW, r() * MAPH, 3 + 6 * r(), 3 + 6 * r()); }
  g.fillStyle = "#a8d8e8"; g.fillRect(0, 0, MAPW, MAPH);
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 3; g.beginPath(); const y = 30 + i * 33; for (let x = 0; x < MAPW; x += 40) g.lineTo(x, y + 6 * Math.sin(x * 0.02 + i)); g.stroke(); }
  g.beginPath(); USA.forEach(([lo, la], i) => { const [x, y] = mapXY(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
  g.fillStyle = "#f2e6c4"; g.fill(); g.lineWidth = 14; g.strokeStyle = LOGO_INK; g.lineJoin = "round"; g.stroke();
  g.save(); g.clip(); g.strokeStyle = "rgba(120,90,50,0.35)"; g.lineWidth = 4; g.setLineDash([16, 12]);
  for (const lo of [-120, -114, -109, -104, -97, -94, -90, -85, -80]) { g.beginPath(); const [x0, y0] = mapXY(lo, 50), [x1, y1] = mapXY(lo + 1.5, 25); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  for (const la of [45, 41, 37, 33]) { g.beginPath(); const [x0, y0] = mapXY(-126, la), [x1, y1] = mapXY(-66, la + 0.6); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.restore();
  g.fillStyle = "rgba(26,16,20,0.75)"; g.font = "900 120px Montserrat, sans-serif"; g.textAlign = "center"; g.fillText("U.S.A.", MAPW * 0.52, MAPH * 0.52);
  const [sx, sy] = mapXY(-117.3, 34.1); g.fillStyle = KETCHUP; g.beginPath(); g.arc(sx, sy, 26, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = LOGO_INK; g.stroke();
  g.lineWidth = 10; g.strokeStyle = "#5a3a20"; g.strokeRect(5, 5, MAPW - 10, MAPH - 10);
});
const contractTex = (stamp: boolean) => ctx("contract" + stamp, 640, 840, (g) => {
  g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, 640, 840);
  g.fillStyle = "#1a1014"; g.textAlign = "center"; g.font = "900 46px Montserrat, sans-serif"; g.fillText("CONTRAT DE VENTE", 320, 90);
  g.font = "700 26px Montserrat, sans-serif"; g.fillText("1961", 320, 132);
  g.strokeStyle = "#8a8f9a"; g.lineWidth = 7;
  for (let i = 0; i < 9; i++) { if (i === 3) continue; g.beginPath(); g.moveTo(70, 190 + i * 52); g.lineTo(570 - (i % 3) * 60, 190 + i * 52); g.stroke(); }
  g.fillStyle = "#e8e2d4"; g.fillRect(64, 326, 512, 56);
  g.strokeStyle = "#1a1014"; g.lineWidth = 4; for (const x of [120, 400]) { g.beginPath(); g.moveTo(x - 60, 760); g.lineTo(x + 100, 760); g.stroke(); }
  g.strokeStyle = "#1f3a8a"; g.lineWidth = 5; g.beginPath(); g.moveTo(80, 740); g.bezierCurveTo(120, 690, 150, 770, 190, 720); g.bezierCurveTo(210, 700, 230, 760, 250, 735); g.stroke();
  if (stamp) { g.save(); g.translate(430, 640); g.rotate(-0.25); g.strokeStyle = KETCHUP; g.lineWidth = 12; g.strokeRect(-150, -55, 300, 110); g.fillStyle = KETCHUP; g.font = "900 78px Montserrat, sans-serif"; g.textBaseline = "middle"; g.fillText("VENDU", 0, 4); g.restore(); }
});
const nameLine = (hi: number) => ctx("nameline" + hi, 640, 72, (g) => {
  g.fillStyle = hi ? MUSTARD : "#fbf7ee"; g.fillRect(0, 0, 640, 72);
  g.fillStyle = "#1a1014"; g.font = "900 38px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("NOM : « McDONALD'S »", 320, 38);
  if (hi) { g.strokeStyle = LOGO_INK; g.lineWidth = 6; g.strokeRect(3, 3, 634, 66); }
});
const bagTag = (txt: string, bg: string) => ctx("bag_" + txt, 512, 200, (g) => {
  g.fillStyle = bg; g.beginPath(); g.moveTo(40, 10); g.lineTo(502, 10); g.lineTo(502, 190); g.lineTo(40, 190); g.lineTo(6, 100); g.closePath(); g.fill();
  g.lineWidth = 10; g.strokeStyle = LOGO_INK; g.stroke();
  g.fillStyle = LOGO_INK; g.font = "900 74px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 272, 104);
});
const moneyBag = (txt: string, bg: string) => {
  const g = new THREE.Group(), sack = toon("#d9be86");
  const b = mesh(new THREE.SphereGeometry(0.2, 18, 14), sack, [0, 0.19, 0]); b.scale.set(1, 1.05, 0.9); g.add(b);
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.1, 12), sack, [0, 0.42, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.055, 0.016, 6, 14), toon("#8a5a2a"), [0, 0.4, 0], [Math.PI / 2, 0, 0]));
  const top = mesh(new THREE.ConeGeometry(0.09, 0.1, 10), sack, [0, 0.5, 0]); top.rotation.x = Math.PI; g.add(top);
  g.add(plane(0.16, 0.16, flat("#ffffff", { map: textTex("dollar", ["$"], { w: 128, h: 128, fg: "#2f7a3a", size: 0.9 }), transparent: true, alphaTest: 0.2 }), [0, 0.2, 0.181]));
  const t = plane(0.42, 0.164, toon("#ffffff", { map: bagTag(txt, bg), side: THREE.DoubleSide }), [0.02, 0.07, 0.23], [0, 0, -0.06]); g.add(t);
  return g;
};
const photoFrame = (root: THREE.Object3D, name: string, fallback: () => THREE.Texture, w: number, h: number, p: V3, r: V3) => {
  root.add(box(w + 0.12, h + 0.12, 0.04, toon("#3a2216"), p, r));
  const pl = plane(w, h, toon("#ffffff", { map: imgTex(name, fallback) }), [0, 0, 0], r); pl.position.set(...p);
  const n = new THREE.Vector3(0, 0, 0.025).applyEuler(new THREE.Euler(...r)); pl.position.add(n); root.add(pl);
};
const calTex = (year: string) => ctx("cal" + year, 400, 520, (g) => {
  g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, 400, 520); g.fillStyle = KETCHUP; g.fillRect(0, 0, 400, 150);
  g.fillStyle = "#fff"; g.font = "900 96px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(year, 200, 80);
  g.fillStyle = "#1a1014"; g.font = "700 30px Montserrat, sans-serif";
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.fillText(String(1 + r * 7 + c > 31 ? "" : 1 + r * 7 + c), 40 + c * 53, 200 + r * 66);
  g.lineWidth = 10; g.strokeStyle = LOGO_INK; g.strokeRect(5, 5, 390, 510);
});
const windowView = () => ctx("winview", 512, 640, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, "#3a8ad0"); gr.addColorStop(0.7, "#bfe6ee"); gr.addColorStop(1, "#d8c89a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 640);
  g.fillStyle = "#8a9cc8"; g.beginPath(); g.moveTo(0, 470); g.lineTo(140, 380); g.lineTo(260, 450); g.lineTo(400, 360); g.lineTo(512, 430); g.lineTo(512, 640); g.lineTo(0, 640); g.fill();
  g.strokeStyle = "#2a3a2a"; g.lineWidth = 9; for (const x of [110, 380]) { g.beginPath(); g.moveTo(x, 640); g.quadraticCurveTo(x + 10, 400, x + 24, 300); g.stroke(); g.fillStyle = "#2f6a3a"; for (let i = 0; i < 7; i++) { g.save(); g.translate(x + 24, 300); g.rotate(i * 0.9); g.beginPath(); g.ellipse(50, 0, 56, 12, 0.3, 0, 7); g.fill(); g.restore(); } }
  g.strokeStyle = "#f4efe2"; g.lineWidth = 30; g.strokeRect(15, 15, 482, 610); g.lineWidth = 16; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 640); g.moveTo(0, 320); g.lineTo(512, 320); g.stroke();
});

export const officeSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(230, 35), sunCol: "#fff0d8", sunI: 1.6, skyCol: "#f6e6cc", gndCol: "#5a3a2a", hemiI: 1.25, amb: 0.25 });
  const pan = toon("#7a4a2c"), up = toon("#efe3c8"), wood = toon("#5a3420");
  root.add(mesh(new THREE.PlaneGeometry(9, 9), toon("#ffffff", { map: rep(planksHD(), 3, 3) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  root.add(box(9, 0.1, 9, toon("#f4ecd8"), [0, 3.3, 0]));
  root.add(box(7.2, 3.3, 0.15, up, [0, 1.65, -3.05]), box(7.2, 1.2, 0.18, pan, [0, 0.6, -2.98]));
  root.add(box(0.15, 3.3, 7.2, up, [-3.05, 1.65, 0]), box(0.18, 1.2, 7.2, pan, [-2.98, 0.6, 0]));
  root.add(box(0.15, 3.3, 7.2, up, [3.05, 1.65, 0]), box(0.18, 1.2, 7.2, pan, [2.98, 0.6, 0]));
  root.add(plane(1.5, 1.85, flat("#ffffff", { map: windowView() }), [-0.4, 2.05, -2.96]));
  photoFrame(root, "photo_freres", () => textTex("phf", ["FRÈRES"], { bg: "#d8c8a8", fg: "#5a4a3a" }), 0.95, 0.72, [1.95, 2.32, -2.95], [0, 0, 0]); // au mur du fond, derrière les frères (1961)
  photoFrame(root, "photo_kroc", () => textTex("phk", ["KROC"], { bg: "#d8c8a8", fg: "#5a4a3a" }), 0.6, 0.78, [-1.8, 2.15, -2.95], [0, 0, 0]); // au mur du fond, à côté de la fenêtre, derrière Kroc
  const cal = plane(0.5, 0.65, toon("#ffffff", { map: calTex("1955") }), [2.95, 2.0, 0.2], [0, -Math.PI / 2, 0]); root.add(cal);
  const cal61 = calTex("1961");
  // table de la carte
  const MX = -1.4, MZ = 0.3, MW = 2.3, MH = (2.3 * MAPH) / MAPW;
  root.add(box(MW + 0.16, 0.08, MH + 0.16, wood, [MX, 0.82, MZ]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) root.add(box(0.08, 0.82, 0.08, wood, [MX + sx * (MW / 2 - 0.05), 0.41, MZ + sz * (MH / 2 - 0.05)]));
  root.add(plane(MW, MH, toon("#ffffff", { map: imgTex("usmap", usMap) }), [MX, 0.866, MZ], [-Math.PI / 2, 0, 0]));
  const archM = toon("#ffc21f", { emissive: "#7a4a00", ei: 0.25 });
  const pins = CITIES.map(([lo, la]) => {
    const [x, y] = mapXY(lo, la), a = arches3D(0.11, archM, 0.11);
    a.position.set(MX - MW / 2 + (x / MAPW) * MW, 0.866, MZ - MH / 2 + (y / MAPH) * MH); root.add(a);
    return { a, lo };
  });
  // bureau, contrat, sacs
  const DX = 1.4, DZ = -0.9;
  root.add(box(2.6, 0.08, 1.0, wood, [DX, 0.8, DZ]), box(2.5, 0.76, 0.06, toon("#4a2a18"), [DX, 0.38, DZ + 0.45]));
  for (const s of [-1, 1]) root.add(box(0.5, 0.76, 0.9, toon("#4a2a18"), [DX + s * 1.0, 0.38, DZ]));
  root.add(box(0.22, 0.09, 0.16, toon("#1a1a1e"), [DX + 1.05, 0.88, DZ - 0.3]));
  const CX = 0.55, CZ = -0.62;
  const contract = plane(0.48, 0.63, toon("#ffffff", { map: contractTex(false) }), [CX, 0.846, CZ], [-Math.PI / 2, 0, 0.12]); root.add(contract);
  const contractS = contractTex(true);
  const line = plane(0.46, 0.052, toon("#ffffff", { map: nameLine(0) }), [0, 0, 0]); root.add(line);
  const lineHi = nameLine(1);
  const bags = [moneyBag("1 000 000 $", "#bfe8c8"), moneyBag("1 000 000 $", "#bfe8c8"), moneyBag("IMPÔTS", "#ffd0c8")];
  bags.forEach((b, i) => { b.position.set(DX - 0.55 + i * 0.62, 0.84, DZ + 0.05); root.add(b); });
  // personnages
  const krocC = card(root, 1.85, [-1.4, 0, -0.95]);
  const dick = card(root, 1.95, [0.9, 0, 0.75]), mac = card(root, 1.78, [-0.15, 0, 1.05]);
  const fog = new THREE.Fog("#5a3a2a", 30, 80);
  const fDev = W("devient"), fOuvre = W("ouvre", 0), fPart = W("partout"), fRach = W("rachète"), fTout = W("tout"), fUn = WX("un", 0), fMil = W("million");
  const fCha = W("chacun"), fImp = W("impôts"), fPourq = W("pourquoi"), fNom2 = W("nom", 1), fNom3 = W("nom", 2), fPart2 = W("partie"), fVente = W("vente");
  const fEn61 = W("en", 4);
  return {
    root, fog,
    update: (f, cam) => {
      const y61 = f >= fEn61 - 8;
      (cal.material as THREE.MeshToonMaterial).map = y61 ? cal61 : calTex("1955");
      // arches qui poussent d'ouest en est entre « ouvre » et « partout »
      pins.forEach(({ a, lo }) => {
        const at = lerp(fOuvre - 2, fPart + 8, (lo + 123) / 53), k = pop(f, at, 6);
        a.visible = k > 0 && !y61; a.scale.setScalar(Math.max(0.001, k));
      });
      (contract.material as THREE.MeshToonMaterial).map = f >= fTout - 1 ? contractS : contractTex(false);
      contract.visible = y61;
      // la ligne « NOM : McDONALD'S » s'allume puis glisse vers Kroc
      const hi = f >= fNom3 - 2, sl = smooth((f - (fPart2 - 2)) / 18);
      (line.material as THREE.MeshToonMaterial).map = hi ? lineHi : nameLine(0);
      line.visible = y61;
      const lift = hi ? 0.012 + 0.05 * Math.sin(Math.min(1, sl) * Math.PI) : 0.0015;
      line.position.set(lerp(CX - 0.01, -0.12, sl), 0.846 + lift, lerp(CZ - 0.06, -0.62, sl));
      line.rotation.set(-Math.PI / 2, 0, lerp(0.12, -0.3, sl));
      line.scale.setScalar(1 + 0.12 * (hi ? 1 : 0) * (1 - sl));
      // sacs : « million », « chacun », « impôts »
      [fMil, fCha, fImp].forEach((at, i) => { const k = pop(f, at - 2, 7); bags[i].visible = y61 && k > 0; bags[i].scale.setScalar(Math.max(0.001, k)); });
      // Kroc
      if (!y61) {
        krocC.mesh.position.set(-1.4, 0, -0.95);
        pose(krocC, KROC, { expr: f >= fOuvre - 2 ? "grin" : "smile", blink: blinkAt(f, 13), seed: 13, wave: f >= fOuvre - 2 && f < fPart + 10 ? 0.8 : undefined, thumb: f >= fDev && f < fOuvre - 2, }, cam);
      } else {
        krocC.mesh.position.set(-0.05, 0, -0.45);
        const signing = f >= fRach - 4 && f < fTout + 4;
        pose(krocC, KROC, { expr: f >= fVente - 6 ? "grin" : signing ? "sneer" : "smile", blink: blinkAt(f, 13), seed: 13,
          pen: signing ? 0.45 + 0.4 * Math.abs(Math.sin(f * 0.7)) : f < fTout + 4 ? 0.2 : undefined, look: 1, facing: 1, thumb: f >= fVente, wave: f >= fVente ? 0.6 : undefined }, cam);
      }
      // les frères
      if (!y61) {
        dick.mesh.position.set(0.3, 0, 0.05); mac.mesh.position.set(0.45, 0, 0.9);
        pose(dick, DICK, { expr: "grin", blink: blinkAt(f, 3), seed: 3, look: -1, facing: -1, thumb: f >= fDev + 6, wave: f >= fDev + 6 ? 0.5 : undefined }, cam);
        pose(mac, MAC, { expr: "smile", blink: blinkAt(f, 7), seed: 7, look: -1, facing: -1 }, cam);
      } else {
        dick.mesh.position.set(DX - 0.45, 0, DZ - 0.75); mac.mesh.position.set(DX + 0.5, 0, DZ - 0.72);
        const q = clamp01((f - (fPourq - 4)) / 8), happy = f >= fUn - 2;
        const qk = f >= fPourq - 4 && f < fNom2 + 26 ? q : 0;
        pose(dick, DICK, { expr: qk > 0 ? "nervous" : happy ? (talk(f, fUn, fImp + 8) ? "talk" : "grin") : "neutral", blink: blinkAt(f, 3), seed: 3, quest: qk,
          wave: f >= fMil - 2 && f < fPourq - 6 ? 0.7 : undefined, thumb: f >= fCha - 2 && f < fPourq - 6 }, cam);
        pose(mac, MAC, { expr: qk > 0 ? "nervous" : happy ? (f >= fImp - 2 ? "laugh" : "grin") : "neutral", blink: blinkAt(f, 7), seed: 7, quest: f >= fNom2 - 3 && f < fNom2 + 26 ? clamp01((f - fNom2 + 3) / 8) : 0, facing: -1 }, cam);
      }
    },
  };
};

// =====================================================================================================
// 3. La comparaison : un téléphone géant, le pseudo vendu puis « indisponible »
// =====================================================================================================
const phoneScreen = (state: number, typed: number) => ctx(`phone_${state}_${typed}`, 540, 1080, (g) => {
  g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, 540, 1080);
  g.fillStyle = "#1a1014"; g.font = "700 30px Montserrat, sans-serif"; g.textAlign = "left"; g.fillText("9:41", 40, 52);
  g.textAlign = "center";
  if (state < 2) {
    g.fillStyle = "#f2d7a6"; g.fillRect(0, 90, 540, 230);
    g.fillStyle = MUSTARD; g.beginPath(); g.arc(270, 330, 110, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = LOGO_INK; g.stroke();
    g.fillStyle = "#e8a85a"; g.beginPath(); g.ellipse(270, 300, 70, 40, 0, Math.PI, 0); g.fill(); g.fillStyle = "#6a3a22"; g.fillRect(200, 312, 140, 24); g.fillStyle = "#e8a85a"; g.fillRect(205, 340, 130, 24);
    g.fillStyle = "#1a1014"; g.font = "900 52px Montserrat, sans-serif"; g.fillText("@mcdonald", 270, 520);
    g.font = "600 28px Montserrat, sans-serif"; g.fillStyle = "#5a5a66"; g.fillText("Burgers depuis 1948", 270, 570);
    g.fillStyle = "#3a6fd8"; g.beginPath(); g.roundRect(120, 610, 300, 70, 35); g.fill(); g.fillStyle = "#fff"; g.font = "800 30px Montserrat, sans-serif"; g.fillText("S'abonner", 270, 646);
    for (let i = 0; i < 6; i++) { g.fillStyle = ["#f2d7a6", "#a8d8e0", "#f4c4b0"][i % 3]; g.fillRect(20 + (i % 3) * 170, 720 + Math.floor(i / 3) * 170, 160, 160); }
    if (state === 1) { g.save(); g.translate(270, 470); g.rotate(-0.22); g.strokeStyle = KETCHUP; g.lineWidth = 16; g.strokeRect(-200, -70, 400, 140); g.fillStyle = KETCHUP; g.font = "900 110px Montserrat, sans-serif"; g.textBaseline = "middle"; g.fillText("VENDU", 0, 6); g.restore(); }
  } else {
    g.fillStyle = "#1a1014"; g.font = "900 46px Montserrat, sans-serif"; g.fillText("Nouveau compte", 270, 200);
    g.font = "600 28px Montserrat, sans-serif"; g.fillStyle = "#5a5a66"; g.fillText("Choisis ton pseudo", 270, 260);
    g.strokeStyle = state === 3 ? KETCHUP : "#9aa1ab"; g.lineWidth = 8; g.beginPath(); g.roundRect(50, 320, 440, 100, 20); g.stroke();
    g.fillStyle = "#1a1014"; g.font = "800 44px Montserrat, sans-serif"; g.textAlign = "left"; g.fillText("@mcdonald".slice(0, typed), 80, 384);
    if (typed < 9 || Math.floor(typed / 2) % 2) { const w = g.measureText("@mcdonald".slice(0, typed)).width; g.fillRect(84 + w, 340, 4, 56); }
    g.textAlign = "center";
    if (state === 3) {
      g.fillStyle = KETCHUP; g.beginPath(); g.roundRect(30, 460, 480, 130, 24); g.fill(); g.lineWidth = 8; g.strokeStyle = LOGO_INK; g.stroke();
      g.fillStyle = "#fff"; g.font = "900 46px Montserrat, sans-serif"; g.fillText("✕ Pseudo", 270, 510); g.fillText("indisponible", 270, 562);
    }
    g.fillStyle = "#d8dce4"; g.beginPath(); g.roundRect(50, 900, 440, 90, 45); g.fill(); g.fillStyle = "#fff"; g.font = "800 32px Montserrat, sans-serif"; g.fillText("Continuer", 270, 955);
  }
});
export const phoneSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(110, 45), sunCol: "#fff4e4", sunI: 1.7, skyCol: "#ffe6c8", gndCol: "#a04030", hemiI: 1.2, amb: 0.25 });
  const cyc = ctx("cyclo", 512, 1024, (g) => { const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#ffb84a"); gr.addColorStop(0.55, "#ff7a3a"); gr.addColorStop(1, "#e84a3a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
    g.fillStyle = "rgba(255,255,255,0.12)"; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc((i * 97) % 512, (i * 211) % 1024, 30 + (i % 4) * 14, 0, 7); g.fill(); } });
  const back = mesh(new THREE.CylinderGeometry(9, 9, 12, 48, 1, true, -Math.PI / 2 - 1.2, 2.4), toon("#ffffff", { map: cyc, side: THREE.BackSide }), [0, 6, 2]); root.add(back);
  root.add(mesh(new THREE.CircleGeometry(12, 48), toon("#e8563a"), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const phone = new THREE.Group(); phone.position.set(-0.35, 0.05, 0); root.add(phone);
  const body = mesh(new THREE.BoxGeometry(1.06, 2.12, 0.1), toon("#1c1b22"), [0, 1.06, 0]); phone.add(body);
  const scr = plane(0.96, 1.92, flat("#ffffff", { map: phoneScreen(0, 0) }), [0, 1.06, 0.052]); phone.add(scr);
  phone.add(box(0.3, 0.04, 0.02, toon("#0c0c10"), [0, 1.99, 0.055]));
  phone.add(box(0.5, 0.05, 0.4, toon("#2a2a32"), [0, 0.025, 0.1]));
  const teen = card(root, 1.72, [0.75, 0, 0.55]);
  const fog = new THREE.Fog("#ff9a5a", 40, 120);
  const fVend = W("vendre"), fTu = W("tu", 2), fNas = W("n'as"), fUti = W("l'utiliser");
  return {
    root, fog,
    update: (f, cam) => {
      const state = f < fVend - 1 ? 0 : f < fTu - 8 ? 1 : f < fNas - 1 ? 2 : 3;
      const typed = state === 2 ? Math.min(9, Math.floor((f - (fTu - 8)) / 1.2)) : state === 3 ? 9 : 0;
      (scr.material as THREE.MeshBasicMaterial).map = phoneScreen(state, typed);
      const buzz = state === 3 && f < fNas + 12 ? 0.03 * Math.sin(f * 2.6) * (1 - (f - fNas) / 12) : 0;
      phone.rotation.z = buzz; phone.position.x = -0.35 + buzz * 0.4;
      const sk = state === 1 ? 1 + 0.08 * Math.max(0, 1 - (f - fVend) / 6) : 1; phone.scale.setScalar(sk);
      pose(teen, TEEN, { expr: state === 3 ? (f >= fUti ? "pained" : "shock") : state === 1 ? "shock" : "smile", blink: blinkAt(f, 81), seed: 81, look: -1, facing: -1,
        point: state === 0 || state === 2 ? 0.6 : undefined, pop: state === 3 ? clamp01((f - fNas) / 4) * 0.6 : 0 }, cam);
    },
  };
};

// =====================================================================================================
// 4. Le Big M de chez nous (aujourd'hui, crépuscule) : enseigne néon, l'ado, la bulle avec la vieille photo
// =====================================================================================================
export const bigmSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { top: "#141a4a", mid: "#4a3a8a", hor: "#ff8a6a", low: "#3a2a4a", glow: "#ff9a7a", sun: [180, -3], sunCol: "#ffd0a0", sunSize: 0.9994 });
  makeLights(root, { sun: sunVec(200, 15), sunCol: "#ff9a7a", sunI: 1.2, skyCol: "#5a5aa8", gndCol: "#2a2030", hemiI: 1.0, amb: 0.15 });
  root.add(mesh(new THREE.PlaneGeometry(400, 400), toon("#ffffff", { map: noiseTex("asph2", "#3a3e4a", 40) }), [0, -0.01, 0], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(60, 4), toon("#ffffff", { map: noiseTex("side2", "#b9b4aa", 10) }), [0, 0.06, 1.5], [-Math.PI / 2, 0, 0]));
  root.add(box(60, 0.12, 0.2, toon("#8a8a90"), [0, 0.06, 3.5]));
  // l'immeuble (crépi clair, balcons) et la boutique vitrée
  const wallT = noiseTex("crepi", "#e8dcc8", 6, 0.08, 0.12, 1200);
  root.add(box(14, 12, 6, toon("#ffffff", { map: wallT }), [0, 6, -3]));
  for (let fl = 0; fl < 3; fl++) for (let i = 0; i < 4; i++) {
    const x = -5 + i * 3.4, y = 5.6 + fl * 2.6;
    root.add(plane(1.3, 1.6, toon("#ffffff", { map: glassTex((fl + i) % 3 ? "night" : "lit2", (fl + i) % 3 ? 0 : 1) }), [x, y, 0.02]));
    root.add(box(1.7, 0.08, 0.5, toon("#8a8a90"), [x, y - 0.85, 0.25]));
  }
  root.add(box(9, 3.6, 0.2, toon("#1c1b22"), [0, 1.8, 0.05]));
  root.add(plane(8.4, 2.9, lampMat(1.25, "#ffd6a0"), [0, 1.55, 0.17]));
  for (let i = 0; i < 5; i++) root.add(box(0.08, 2.9, 0.06, toon("#1c1b22"), [-4.2 + i * 2.1, 1.55, 0.2]));
  for (let i = 0; i < 4; i++) { root.add(box(0.5, 0.9, 0.5, toon("#c8242a"), [-3 + i * 1.6, 0.45, -0.8])); }
  const neonT = imgTex("bigm_neon", () => ctx("neon1", 1024, 384, (g) => bigMNeon(g, 1)));
  const neonOff = ctx("neon0", 1024, 384, (g) => bigMNeon(g, 0));
  const neonM = new THREE.MeshBasicMaterial({ map: neonT, transparent: true, alphaTest: 0.1 });
  const neon = plane(5.2, 1.95, neonM, [0, 4.35, 0.25]); root.add(neon);
  const glowL = new THREE.PointLight("#ffb860", 0, 12); glowL.position.set(0, 4.2, 2.5); root.add(glowL);
  for (const x of [-11, 11]) { root.add(cyl(0.07, 0.09, 5, toon("#4a4e58"), [x, 2.5, 3.2])); root.add(mesh(new THREE.SphereGeometry(0.18, 10, 8), lampMat(3), [x, 5.0, 3.2])); }
  root.add(box(14, 12, 6, toon("#c8b8a8"), [-15, 6, -3]), box(14, 10, 6, toon("#b8c0c8"), [15, 5, -3]));
  const teen = card(root, 1.72, [1.7, 0.06, 2.0]);
  // bulle de pensée avec la vieille photo du Big M (retouchée Adobe)
  const bubble = new THREE.Group(); root.add(bubble);
  const bubT = ctx("bubble", 640, 560, (g) => {
    g.fillStyle = "#ffffff"; g.strokeStyle = LOGO_INK; g.lineWidth = 14;
    g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.arc(320 + 250 * Math.cos(a), 250 + 190 * Math.sin(a), 70, a - 1.2, a + 1.2); } g.closePath(); g.fill(); g.stroke();
    for (const [x, y, r] of [[230, 500, 26], [190, 540, 14]] as const) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
  });
  const bub = plane(2.1, 1.84, flat("#ffffff", { map: bubT, transparent: true, alphaTest: 0.1 }), [0, 0, 0]); bubble.add(bub);
  const photo = plane(1.5, 1.0, flat("#ffffff", { map: imgTex("photo_bigm1961", () => textTex("ph61", ["THE BIG M", "1961"], { bg: "#c8b088", fg: "#4a3a2a" })) }), [0, 0.12, 0.01]); bubble.add(photo);
  const qm = plane(0.5, 0.5, flat("#ffffff", { map: textTex("qmark", ["?"], { w: 256, h: 256, fg: MUSTARD, size: 0.9 }), transparent: true, alphaTest: 0.2 }), [0.95, 0.75, 0.02]); bubble.add(qm);
  bubble.traverse((o) => { o.layers.set(NOINK); (o as THREE.Mesh).renderOrder = 6; });
  const fog = new THREE.Fog("#5a4a7a", 40, 220);
  const fOui = W("oui"), fChez = W("chez"), fEt = W("et", 3), fSur = W("sûrement");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      const on = f >= fOui - 2 && !(f >= fOui && f < fOui + 3) && !(f >= fOui + 6 && f < fOui + 8);
      neonM.map = on ? neonT : neonOff; neonM.color.setScalar(on ? 1.9 : 1); glowL.intensity = on ? 4 : 0;
      const bk = pop(f, fEt - 2, 9);
      bubble.visible = bk > 0; bubble.scale.setScalar(Math.max(0.001, bk));
      bubble.position.set(0.55, 3.0, 2.2); bubble.quaternion.copy(cam.quaternion);
      qm.visible = f >= fSur - 2; qm.position.y = 0.75 + 0.04 * Math.sin(f * 0.3);
      pose(teen, TEEN, { expr: f >= fEt - 2 ? (f >= fSur ? "wink" : "smile") : f >= fChez - 2 ? "wink" : "smile", blink: blinkAt(f, 81), seed: 81, look: -1, facing: -1,
        point: f >= fOui && f < fEt - 4 ? 0.9 : undefined, thumb: f >= fChez + 4 && f < fEt, wave: f >= fChez + 4 && f < fEt ? 0.6 : undefined }, cam);
    },
  };
};

// =====================================================================================================
// 5. La ville de nuit : des centaines d'enseignes à arches qui s'allument en vague
// =====================================================================================================
export const citySet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { top: "#0a1236", mid: "#1c2a66", hor: "#5a4c8e", low: "#141a30", glow: "#4a5aa8", sun: [200, -30], sunCol: "#000000", sunSize: 0.9999 });
  makeLights(root, { sun: sunVec(60, 40), sunCol: "#8a9aff", sunI: 1.1, skyCol: "#4a5aa8", gndCol: "#1a1a2a", hemiI: 1.0, amb: 0.25 });
  root.add(mesh(new THREE.PlaneGeometry(3000, 3000), toon("#2a3042"), [0, -0.02, 0], [-Math.PI / 2, 0, 0]));
  const r = rng(77), BL = 26, N = 8;
  const winT = ctx("citywin", 256, 512, (g) => { g.fillStyle = "#3a4468"; g.fillRect(0, 0, 256, 512); const rr2 = rng(4); for (let y = 16; y < 512; y += 40) for (let x = 16; x < 256; x += 40) { g.fillStyle = rr2() < 0.55 ? "#ffd890" : "#1e2640"; g.fillRect(x, y, 22, 24); } });
  const roadM = toon("#3a3f52");
  for (let i = -N; i <= N; i++) { root.add(mesh(new THREE.PlaneGeometry(2 * N * BL + BL, 6), roadM, [0, 0, i * BL + BL / 2], [-Math.PI / 2, 0, 0])); root.add(mesh(new THREE.PlaneGeometry(6, 2 * N * BL + BL), roadM, [i * BL + BL / 2, 0.001, 0], [-Math.PI / 2, 0, 0])); }
  const bldM = [toon("#ffffff", { map: rep(winT, 2, 2) }), toon("#ffffff", { map: rep(winT, 3, 3) })];
  const bldG: THREE.BufferGeometry[][] = [[], []];
  const signs: { g: THREE.Group; d: number; m: THREE.Mesh[] }[] = [];
  const offM = toon("#6a5a30"), onM = toon("#ffd23a", { emissive: "#ffb21a", ei: 2.6 });
  for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
    const cx = i * BL, cz = j * BL, d = Math.hypot(cx, cz);
    for (let k = 0; k < 4; k++) {
      const h = 4 + r() * (d < 60 ? 28 : 12), w = 6 + r() * 4;
      const bg = new THREE.BoxGeometry(w, h, w); bg.translate(cx + (k % 2 ? 5.5 : -5.5), h / 2, cz + (k < 2 ? 5.5 : -5.5)); bldG[k % 2].push(bg);
    }
    if (r() < 0.72) { // une enseigne à arches au coin du bloc
      const g = new THREE.Group(); g.position.set(cx + 10.5, 0, cz + 10.5); root.add(g);
      g.add(cyl(0.12, 0.15, 6, toon("#5d6472"), [0, 3, 0]));
      const a = arches3D(2.6, offM, 0.1); a.position.y = 6; g.add(a);
      const ms: THREE.Mesh[] = []; a.traverse((o) => { if ((o as THREE.Mesh).isMesh) ms.push(o as THREE.Mesh); });
      signs.push({ g, d: d + r() * 18, m: ms });
    }
  }
  bldG.forEach((gs, i) => root.add(new THREE.Mesh(mergeGeometries(gs), bldM[i])));
  const fog = new THREE.Fog("#2a3266", 150, 900);
  const fWave = W("aujourd'hui") + 6, fEnd = W("45") + 8;
  const maxD = Math.max(...signs.map((s) => s.d));
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      const front = lerp(-10, maxD + 10, clamp01((f - fWave) / (fEnd - fWave)));
      signs.forEach((s) => { const on = s.d < front; s.m.forEach((m) => (m.material = on ? onM : offM)); const k = on ? pop(f, fWave + ((s.d + 10) / (maxD + 20)) * (fEnd - fWave), 5) : 1; s.g.scale.setScalar(Math.max(0.6, k)); });
      void cam;
    },
  };
};
