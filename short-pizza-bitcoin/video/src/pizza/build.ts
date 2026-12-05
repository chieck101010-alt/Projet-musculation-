// Constructions en volume du short « Deux pizzas à un milliard » : boîtes à pizza (couvercle à charnière), pièces ₿
// (InstancedMesh, face frappée), palmiers, écran plat et tour de PC de 2010, bureau, cabriolet, cactus, mesas,
// réverbère moderne, skyline de Jacksonville, œuf (le bitcoin qui « vient de naître »).
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, V3 } from "./kit";
import { rng } from "./paint";
import * as A from "./art";

const glowM = (col: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) });
const lit = (m: THREE.Mesh) => { m.layers.set(NOINK); return m; };

// ---------- boîtes à pizza ----------
export const BOX_W = 0.42, BOX_H = 0.05;
export type PizzaKind = "gold" | "gold1" | "real" | "real2";
export const pizzaTex = (k: PizzaKind) => ctx("pizza_" + k, 512, 512, A.pizzaTop(k));
export const lidTex = () => ctx("boxLid", 512, 512, A.boxLid);
const CARD = "#f6efe0", CARD_IN = "#d8c6a2";
/** boîte à pizza ouverte/fermée : couvercle à charnière au fond (-z) ; open(k) 0 = fermé, 1 = grand ouvert */
export const pizzaBox = (kind: PizzaKind, glowGold = true) => {
  const g = new THREE.Group(), side = toon(CARD), inner = toon(CARD_IN), t = 0.006, W = BOX_W, H = BOX_H;
  g.add(box(W, t, W, inner, [0, t / 2, 0]));
  for (const [w, d, x, z] of [[W, t, 0, -W / 2], [W, t, 0, W / 2], [t, W, -W / 2, 0], [t, W, W / 2, 0]] as [number, number, number, number][]) g.add(box(w, H, d, side, [x, H / 2, z]));
  const gold = kind.startsWith("gold");
  const pm = gold && glowGold ? flat("#ffffff", { map: pizzaTex(kind) }) : toon("#ffffff", { map: pizzaTex(kind) });
  if (gold && glowGold) (pm as THREE.MeshBasicMaterial).color.setScalar(1.12);
  const top = plane(W - 0.012, W - 0.012, pm, [0, t + 0.003, 0], [-Math.PI / 2, 0, 0]); g.add(top);
  const lid = new THREE.Group(); lid.position.set(0, H, -W / 2); g.add(lid);
  const lidM = [side, side, toon("#ffffff", { map: lidTex() }), inner, side, side];
  lid.add(mesh(new THREE.BoxGeometry(W + 0.004, 0.008, W + 0.004), lidM as unknown as THREE.Material, [0, 0.004, W / 2]));
  const open = (k: number) => { lid.rotation.x = -1.95 * k; };
  return { g, lid, top, open };
};
/** pile de boîtes fermées (InstancedMesh, couvercle imprimé sur le dessus) */
const sideTex = () => ctx("boxSide", 512, 64, (g) => {
  g.fillStyle = CARD; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#d8282e"; g.fillRect(0, 6, 512, 7); g.fillRect(0, 51, 512, 7);
  g.font = "900 30px Montserrat, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PIZZA  ★  PIZZA", 256, 33);
});
export const boxStack = (n: number) => {
  const side = toon("#ffffff", { map: sideTex() }), mats = [side, side, toon("#ffffff", { map: lidTex() }), side, side, side];
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(BOX_W, BOX_H, BOX_W), mats as unknown as THREE.Material, n);
  m.frustumCulled = false; return m;
};

// ---------- pièces ₿ ----------
export const coinTex = () => ctx("coinFace", 256, 256, (g) => A.coinFace(g, 256));
/** n pièces (rayon r) : tranche dorée, deux faces frappées ₿ */
export const coins = (n: number, r = 0.05, shiny = 1.0) => {
  const face = flat("#ffffff", { map: coinTex() }); face.color.setScalar(shiny);
  const edge = toon("#d9a02a");
  const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, r * 0.16, 22), [edge, face, face] as unknown as THREE.Material, n);
  m.frustumCulled = false; return m;
};
/** un tas de pièces (cône bosselé texturé) */
export const coinHeap = (rad: number, h: number) => {
  const geo = new THREE.ConeGeometry(rad, h, 28, 6), pos = geo.attributes.position as THREE.BufferAttribute, r = rng(9);
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y > -h / 2 + 0.01 && y < h / 2 - 0.01) { const k = 1 + 0.06 * (r() - 0.5); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); } }
  geo.computeVertexNormals();
  const t = ctx("heap", 512, 512, A.heap, [3, 2]);
  return mesh(geo, toon("#ffffff", { map: t }), [0, h / 2, 0]);
};

// ---------- végétation, rue ----------
/** palmier : tronc segmenté légèrement courbé, palmes en cônes aplatis */
export const palm = (h: number, seed: number, dark = false) => {
  const g = new THREE.Group();
  const r = rng(seed), lean = (r() - 0.5) * 0.3, trunk = toon(dark ? "#4a3a30" : "#9a7a58"), ring = toon(dark ? "#3a2a24" : "#7a5a40");
  let px = 0, pz = 0;
  const n = 10;
  for (let i = 0; i < n; i++) {
    const y = (i + 0.5) * (h / n), k = i / n;
    px = lean * h * k * k; pz = lean * 0.4 * h * k * k;
    g.add(cyl(0.16 - 0.05 * k, 0.2 - 0.05 * k, (h / n) * 0.96, i % 2 ? trunk : ring, [px, y, pz], undefined, 10));
  }
  const top = new THREE.Vector3(px, h, pz), leaf = toon(dark ? "#1f3a2a" : "#3f8a4a"), leaf2 = toon(dark ? "#2a4a30" : "#5aa04a");
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + r() * 0.3, fr = new THREE.Group(); fr.position.copy(top); fr.rotation.y = a; g.add(fr);
    const l1 = mesh(new THREE.ConeGeometry(0.34, 2.3, 4), i % 2 ? leaf : leaf2, [0, 0, 1.05], [Math.PI / 2 + 0.35, 0, 0]); l1.scale.set(1, 1, 0.18); fr.add(l1);
    const l2 = mesh(new THREE.ConeGeometry(0.26, 1.9, 4), i % 2 ? leaf : leaf2, [0, -0.78, 2.65], [Math.PI / 2 + 1.0, 0, 0]); l2.scale.set(1, 1, 0.18); fr.add(l2);
    fr.rotation.x = -0.1 + 0.2 * r();
  }
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), toon("#6a4a2a"), [top.x + 0.16 * Math.cos(i * 2), top.y - 0.2, top.z + 0.16 * Math.sin(i * 2)]));
  return g;
};
/** buisson rond (2-3 boules) */
export const bush = (seed: number, s = 1, col = "#3f7a3a") => {
  const g = new THREE.Group(), r = rng(seed), m = toon(col);
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(s * (0.4 + 0.2 * r()), 10, 8), m, [(r() - 0.5) * s, s * 0.35, (r() - 0.5) * s * 0.6]));
  return g;
};
/** réverbère moderne (tête « cobra », lumière orangée) */
export const streetLamp = (k = 1.6) => {
  const g = new THREE.Group(), m = toon("#5a6070");
  g.add(cyl(0.08, 0.12, 7, m, [0, 3.5, 0], undefined, 8), cyl(0.05, 0.05, 1.6, m, [0, 6.9, 0.7], [Math.PI / 2 - 0.15, 0, 0], 6));
  g.add(box(0.36, 0.14, 0.7, m, [0, 6.95, 1.5]));
  g.add(lit(box(0.28, 0.04, 0.55, glowM("#ffc47a", k), [0, 6.87, 1.5])));
  return g;
};
/** skyline nocturne (immeubles, fenêtres allumées), en arc devant -z ; rayon d, centre (cx, cz) */
export const skyline = (seed: number, d: number, n: number, cx = 0, cz = 0, arc: [number, number] = [-0.5, 0.5]) => {
  const g = new THREE.Group(), r = rng(seed);
  const win = ctx("winNight", 256, 512, (gg) => {
    gg.fillStyle = "#1a2040"; gg.fillRect(0, 0, 256, 512); const rr = rng(3);
    for (let y = 12; y < 512; y += 26) for (let x = 10; x < 256; x += 22) { gg.fillStyle = rr() < 0.42 ? (rr() < 0.7 ? "#ffd890" : "#bfe0ff") : "#26305a"; gg.fillRect(x, y, 12, 14); }
  }, [1, 1]);
  for (let i = 0; i < n; i++) {
    const a = arc[0] + (arc[1] - arc[0]) * (i / Math.max(1, n - 1)) + (r() - 0.5) * 0.02, h = 30 + 110 * r() * r() + (Math.abs(i - n / 2) < n / 6 ? 60 * r() : 0), w = 14 + 16 * r();
    const t = win.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 14, h / 30);
    const mat = flat("#ffffff", { map: t, fog: false }); mat.color.setScalar(1.25);
    const b = mesh(new THREE.BoxGeometry(w, h, w), mat, [cx + Math.sin(a) * d, h / 2, cz - Math.cos(a) * d]); b.rotation.y = -a; b.layers.set(NOINK); g.add(b);
    if (r() < 0.25) { const tip = lit(mesh(new THREE.SphereGeometry(0.9, 8, 6), glowM("#ff4a3a", 2.2), [b.position.x, h + 4, b.position.z])); g.add(tip, lit(cyl(0.3, 0.3, 8, flat("#2a3050"), [b.position.x, h + 4, b.position.z], undefined, 6))); }
  }
  return g;
};

// ---------- bureau de Laszlo (2010) ----------
/** écran plat 16:10 sur pied ; screen = matériau de la dalle (map remplacée à chaque image) */
export const monitor = () => {
  const g = new THREE.Group(), dark = toon("#26262c");
  g.add(box(0.98, 0.66, 0.05, dark, [0, 0.43, 0]), box(0.08, 0.16, 0.06, dark, [0, 0.07, -0.02]), box(0.34, 0.02, 0.22, dark, [0, 0.01, -0.02]));
  const screen = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  g.add(plane(0.9, 0.5625, screen, [0, 0.45, 0.0265]));
  g.add(lit(mesh(new THREE.CircleGeometry(0.008, 10), glowM("#5aff8a", 2.5), [0.44, 0.13, 0.027])));
  return { g, screen, center: new THREE.Vector3(0, 0.45, 0.0265) };
};
/** tour de PC : façade avec lecteurs, grille de ventilateur, LED ; fente d'où sortent les pièces (dessus avant) */
export const pcTower = () => {
  const g = new THREE.Group(), dark = toon("#2e2e36"), mid = toon("#4a4a56");
  g.add(box(0.22, 0.48, 0.5, dark, [0, 0.24, 0]));
  g.add(box(0.2, 0.06, 0.01, mid, [0, 0.42, 0.252]), box(0.2, 0.06, 0.01, mid, [0, 0.35, 0.252]));
  g.add(plane(0.16, 0.16, flat("#ffffff", { map: ctx("fan", 128, 128, (gg) => { gg.fillStyle = "#1c1c22"; gg.fillRect(0, 0, 128, 128); gg.strokeStyle = "#5a5a66"; gg.lineWidth = 5; for (let r = 14; r < 64; r += 12) { gg.beginPath(); gg.arc(64, 64, r, 0, 7); gg.stroke(); } }) }), [0, 0.15, 0.2515]));
  const led = lit(mesh(new THREE.CircleGeometry(0.01, 10), glowM("#4aa0ff", 2.8), [0.07, 0.29, 0.2515])); g.add(led);
  return { g, led };
};
export const desk = (w = 1.7, d = 0.75) => {
  const g = new THREE.Group(), wood = toon("#8a6a4a"), legM = toon("#5a5a62");
  g.add(box(w, 0.04, d, wood, [0, 0.74, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.04, 0.72, 0.04, legM, [sx * (w / 2 - 0.05), 0.36, sz * (d / 2 - 0.05)]));
  // clavier, souris, tasse, pile de CD
  g.add(box(0.46, 0.02, 0.16, toon("#d8d8de"), [-0.15, 0.77, 0.15]), box(0.06, 0.02, 0.1, toon("#d8d8de"), [0.18, 0.77, 0.16]));
  g.add(cyl(0.045, 0.04, 0.1, toon("#e2453c"), [0.62, 0.81, 0.1], undefined, 12));
  for (let i = 0; i < 5; i++) g.add(cyl(0.06, 0.06, 0.012, toon(i % 2 ? "#c8d0dc" : "#9aa8c0"), [0.6, 0.766 + i * 0.013, -0.2], undefined, 16));
  return g;
};
export const officeChair = () => {
  const g = new THREE.Group(), m = toon("#2a2a32");
  g.add(box(0.5, 0.08, 0.48, m, [0, 0.48, 0]), box(0.48, 0.6, 0.07, m, [0, 0.85, -0.22]), cyl(0.03, 0.03, 0.4, toon("#8a8a96"), [0, 0.26, 0], undefined, 8));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(box(0.05, 0.03, 0.3, toon("#8a8a96"), [Math.sin(a) * 0.15, 0.05, Math.cos(a) * 0.15], [0, a, 0])); }
  return g;
};

// ---------- route ----------
/** cabriolet rouge des années 2000, avant vers +x, longueur 4,3 m ; seat = place du conducteur (côté +z) */
export const convertible = (col = "#d6342c") => {
  const g = new THREE.Group(), paint = toon(col), dark = toon("#1a1a20"), chrome = toon("#d8dde4"), seat = toon("#e8dcc0");
  const sh = new THREE.Shape();
  const P: [number, number][] = [[-2.15, 0.32], [2.1, 0.32], [2.2, 0.5], [2.12, 0.72], [1.1, 0.86], [0.55, 0.9], [0.4, 0.8], [-0.9, 0.8], [-1.1, 0.92], [-2.0, 0.92], [-2.18, 0.7]];
  sh.moveTo(...P[0]); for (const p of P.slice(1)) sh.lineTo(...p); sh.closePath();
  const W = 1.66, geo = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
  geo.translate(0, 0, -W / 2); g.add(mesh(geo, paint));
  g.add(box(1.25, 0.04, 1.45, toon("#3a2a24"), [-0.25, 0.82, 0]));
  for (const s of [-1, 1]) { g.add(box(0.12, 0.42, 0.5, seat, [-0.75, 1.0, s * 0.38], [0, 0, 0.18]), box(0.55, 0.12, 0.5, seat, [-0.5, 0.84, s * 0.38])); }
  g.add(mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 20), dark, [0.05, 0.98, 0.38], [0, Math.PI / 2, 0.5]));
  const ws = mesh(new THREE.PlaneGeometry(1.5, 0.4), flat("#cfe6ff", { transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }), [0.5, 1.07, 0], [0, Math.PI / 2, 0]); ws.rotateX(-0.6); g.add(ws);
  g.add(box(0.05, 0.04, 1.56, chrome, [0.38, 1.25, 0]));
  for (const s of [-1, 1]) {
    g.add(lit(mesh(new THREE.SphereGeometry(0.1, 12, 8), glowM("#fff3d0", 1.6), [2.12, 0.62, s * 0.6])));
    g.add(lit(box(0.04, 0.08, 0.22, glowM("#ff3a2a", 1.4), [-2.2, 0.66, s * 0.6])));
  }
  g.add(box(0.1, 0.12, 1.7, chrome, [2.22, 0.38, 0]), box(0.1, 0.12, 1.7, chrome, [-2.24, 0.38, 0]));
  // valises sur le coffre
  g.add(box(0.55, 0.3, 0.8, toon("#3a6ab0"), [-1.55, 1.08, -0.2], [0, 0.2, 0]), box(0.45, 0.24, 0.5, toon("#f2c230"), [-1.6, 1.32, 0.3], [0, -0.3, 0]));
  const wheels: THREE.Group[] = [];
  for (const x of [-1.35, 1.35]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x, 0.34, s * 0.78); g.add(w); wheels.push(w);
    w.add(cyl(0.34, 0.34, 0.24, dark, [0, 0, 0], [Math.PI / 2, 0, 0], 20), cyl(0.2, 0.2, 0.26, chrome, [0, 0, 0], [Math.PI / 2, 0, 0], 10));
  }
  return { g, wheels, seat: new THREE.Vector3(-0.45, 0.62, 0.38) };
};
/** saguaro (tronc + bras coudés) */
export const cactus = (seed: number, h = 3.2) => {
  const g = new THREE.Group(), r = rng(seed), m = toon("#4f8a4a");
  g.add(cyl(0.22, 0.26, h, m, [0, h / 2, 0], undefined, 10), mesh(new THREE.SphereGeometry(0.22, 10, 6), m, [0, h, 0]));
  for (const s of [-1, 1]) {
    if (r() < 0.25) continue;
    const y = h * (0.35 + 0.25 * r()), L = 0.5 + 0.2 * r(), up = h * (0.25 + 0.15 * r());
    g.add(cyl(0.14, 0.14, L, m, [s * L / 2, y, 0], [0, 0, Math.PI / 2], 8), cyl(0.14, 0.14, up, m, [s * L, y + up / 2, 0], undefined, 8), mesh(new THREE.SphereGeometry(0.14, 8, 6), m, [s * L, y + up, 0]));
  }
  return g;
};
/** mesa (butte à sommet plat, strates) */
export const mesa = (seed: number, w: number, h: number) => {
  const r = rng(seed), t = ctx("strata", 256, 256, (gg) => { const cols = ["#c8643a", "#d97a48", "#b85434", "#e08a5a", "#c06a40"]; for (let i = 0; i < 16; i++) { gg.fillStyle = cols[i % 5]; gg.fillRect(0, i * 16, 256, 16); } }, [4, 1]);
  const m = mesh(new THREE.CylinderGeometry(w * (0.55 + 0.1 * r()), w, h, 9, 1), toon("#ffffff", { map: t }), [0, h / 2, 0]);
  m.rotation.y = r() * 3; return m;
};

// ---------- l'œuf (le bitcoin « vient de naître ») ----------
export const egg = () => {
  const g = new THREE.Group(), shell = toon("#f6efe2");
  const top = new THREE.Group(), bot = new THREE.Group(); g.add(top, bot);
  const geoT = new THREE.SphereGeometry(0.05, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), geoB = new THREE.SphereGeometry(0.05, 20, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45);
  const mT = mesh(geoT, toon("#f6efe2", { side: THREE.DoubleSide })); mT.scale.set(1, 1.3, 1); top.add(mT);
  const mB = mesh(geoB, toon("#f6efe2", { side: THREE.DoubleSide })); mB.scale.set(1, 1.3, 1); bot.add(mB);
  g.add(cyl(0.04, 0.03, 0.05, toon("#3a7ad8"), [0, -0.06, 0], undefined, 16), cyl(0.032, 0.04, 0.012, toon("#3a7ad8"), [0, -0.09, 0], undefined, 16));
  void shell;
  return { g, top, bot };
};
export { glowM, lit };
export type { V3 };
