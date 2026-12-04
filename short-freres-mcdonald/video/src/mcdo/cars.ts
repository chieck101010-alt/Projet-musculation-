// Voitures américaines des années 50 (bicolores, ailerons, pneus à flanc blanc) et la grosse berline de Ray Kroc.
// Formes caricaturées.
// Repère : avant = +X, haut = +Y, droite du conducteur = +Z (conduite à gauche : siège en -Z), roues posées à y = 0.
import * as THREE from "three";
import { toon, flat, mesh, box, cyl, ctx } from "./kit";

export type Car = {
  root: THREE.Group; body: THREE.Group; wheels: THREE.Object3D[]; seat: THREE.Vector3; exhaust: THREE.Vector3;
  spin: (a: number) => void; lights: (k: number) => void; hood?: THREE.Object3D;
};

const extrude = (shape: THREE.Shape, width: number, bevel: number, m: THREE.Material) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -(width - 2 * bevel) / 2);
  g.computeVertexNormals();
  return mesh(g, m);
};
/** contour latéral : bas avec passages de roue, puis le dessus en courbe lisse de l'avant vers l'arrière */
const profile = (bottom: number, arches: [number, number][], top: [number, number][]) => {
  const s = new THREE.Shape();
  const [x0, y0] = top[top.length - 1];
  s.moveTo(x0, bottom);
  for (const [cx, r] of arches) { s.lineTo(cx - r, bottom); s.absarc(cx, bottom + 0.04, r, Math.PI, 0, true); }
  s.lineTo(top[0][0], bottom);
  s.splineThru(top.map(([x, y]) => new THREE.Vector2(x, y)));
  s.lineTo(x0, y0); s.lineTo(x0, bottom);
  return s;
};
const outline = (pts: [number, number][]) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };

const glass = () => toon("#2c3a5e", { side: THREE.DoubleSide });
/** vitre plate posée sur la carrosserie : centre, normale extérieure (x, y), largeur, longueur */
const pane = (body: THREE.Object3D, w: number, len: number, c: [number, number], n: [number, number]) => {
  const m = mesh(new THREE.PlaneGeometry(w, len), glass(), [c[0] + 0.065 * n[0], c[1] + 0.065 * n[1], 0]);
  body.add(m); m.lookAt(m.position.x + n[0], m.position.y + n[1], 0); return m;
};
const seg = (a: [number, number], b: [number, number], w: number, body: THREE.Object3D, out: 1 | -1) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), n: [number, number] = [(-dy / L) * out, (dx / L) * out];
  return pane(body, w, L, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n);
};
const chrome = () => toon("#d9dde3");
const tyreM = () => toon("#22232a");

/** roue : pneu + jante peinte ; l'axe est Z, la roue tourne autour de Z */
const wheel = (r: number, w: number, rim: THREE.Texture, rimR: number) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, w, 28), tyreM(), [0, 0, 0], [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) {
    const d = mesh(new THREE.CircleGeometry(rimR, 28), flat("#ffffff", { map: rim }), [0, 0, s * (w / 2 + 0.003)], [0, s > 0 ? 0 : Math.PI, 0]);
    g.add(d);
  }
  return g;
};

const whitewall = () => ctx("whitewall", 256, 256, (g) => {
  g.fillStyle = "#22232a"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.fillStyle = "#f4f1ea"; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill();
  g.fillStyle = "#2a2b30"; g.beginPath(); g.arc(128, 128, 72, 0, 7); g.fill();
  g.fillStyle = "#d9dde3"; g.beginPath(); g.arc(128, 128, 60, 0, 7); g.fill();
  g.strokeStyle = "#8d949c"; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.moveTo(128 + 14 * Math.cos(a), 128 + 14 * Math.sin(a)); g.lineTo(128 + 52 * Math.cos(a), 128 + 52 * Math.sin(a)); g.stroke(); }
  g.fillStyle = "#f2c230"; g.beginPath(); g.arc(128, 128, 13, 0, 7); g.fill();
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 128, 60, 0, 7); g.stroke();
});
const lightMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3d0") });

/** voiture américaine des années 50 : caisse longue, toit d'une autre couleur, ailerons, chromes ; long = 1 (berline) ou 1.12 (Kroc) */
export const build50s = (col: string, roofCol: string, long = 1): Car => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paint = toon(col), W = 1.82;
  const L = (x: number) => x * long;
  const prof = profile(0.3, [[L(-1.5), 0.42], [L(1.45), 0.42]],
    [[L(2.42), 0.36], [L(2.48), 0.62], [L(2.36), 0.86], [L(1.6), 0.96], [L(0.5), 1.0], [L(-0.7), 0.99], [L(-1.9), 0.98], [L(-2.42), 0.98], [L(-2.5), 0.72], [L(-2.47), 0.4]]);
  body.add(extrude(prof, W, 0.14, paint));
  const cab = outline([[L(0.6), 0.97], [L(0.18), 1.5], [L(-0.95), 1.52], [L(-1.45), 0.97]]);
  body.add(extrude(cab, 1.56, 0.08, toon(roofCol)));
  const sideG = new THREE.ShapeGeometry(outline([[L(0.45), 1.02], [L(0.12), 1.42], [L(-0.9), 1.44], [L(-1.28), 1.02]]));
  for (const s of [-1, 1]) { const m = mesh(sideG, glass(), [0, 0, s * 0.79]); if (s < 0) m.rotation.y = Math.PI, m.scale.x = -1; body.add(m); }
  seg([L(0.58), 1.0], [L(0.18), 1.48], 1.3, body, -1);
  seg([L(-1.42), 1.0], [L(-0.96), 1.5], 1.3, body, 1);
  // ailerons arrière
  for (const s of [-1, 1]) { const fin = extrude(outline([[L(-1.5), 0.97], [L(-2.5), 1.2], [L(-2.5), 0.95]]), 0.16, 0.03, paint); fin.position.z = s * 0.82; body.add(fin); }
  // flanc : baguette chromée, bande de la couleur du toit
  for (const s of [-1, 1]) {
    body.add(box(L(4.4), 0.04, 0.02, chrome(), [L(-0.05), 0.74, s * 0.925]));
    body.add(box(L(2.6), 0.12, 0.015, toon(roofCol), [L(-1.0), 0.66, s * 0.922]));
  }
  // calandre, phares, pare-chocs, feux
  body.add(box(0.06, 0.26, 1.3, toon("#c9ced6"), [L(2.47), 0.5, 0]));
  for (let i = 0; i < 4; i++) body.add(box(0.07, 0.025, 1.24, toon("#5d6472"), [L(2.48), 0.41 + i * 0.06, 0]));
  const heads: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const h = mesh(new THREE.SphereGeometry(0.12, 16, 12), lightMat(), [L(2.42), 0.74, s * 0.66]); h.scale.set(0.5, 1, 1); body.add(h); heads.push(h);
    body.add(mesh(new THREE.TorusGeometry(0.125, 0.025, 8, 20), chrome(), [L(2.44), 0.74, s * 0.66], [0, Math.PI / 2, 0]));
    body.add(mesh(new THREE.CircleGeometry(0.07, 16), flat("#ff3a2a"), [L(-2.51), 0.9, s * 0.8], [0, -Math.PI / 2, 0]));
  }
  body.add(box(0.12, 0.12, 1.96, chrome(), [L(2.56), 0.36, 0]), box(0.12, 0.12, 1.96, chrome(), [L(-2.55), 0.38, 0]));
  const wheels: THREE.Object3D[] = [];
  for (const x of [L(-1.5), L(1.45)]) for (const s of [-1, 1]) { const w = wheel(0.38, 0.26, whitewall(), 0.36); w.position.set(x, 0.38, s * 0.8); root.add(w); wheels.push(w); }
  return {
    root, body, wheels, seat: new THREE.Vector3(L(-0.3), 0.55, -0.4), exhaust: new THREE.Vector3(L(-2.6), 0.3, -0.5),
    spin: (a) => wheels.forEach((w) => (w.rotation.z = -a)),
    lights: (k) => heads.forEach((h) => (h.material as THREE.MeshBasicMaterial).color.set(new THREE.Color("#fff3d0").multiplyScalar(0.8 + 2.2 * k))),
  };
};
