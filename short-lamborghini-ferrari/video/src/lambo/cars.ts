// Véhicules du short : GT rouge des années 60 (Ferrari de Ferruccio), supercar orange basse (la Miura), tracteur vert,
// et le disque d'embrayage. Formes caricaturées, écussons redessinés (logos.ts).
// Repère : avant = +X, haut = +Y, droite du conducteur = +Z (conduite à gauche : siège en -Z), roues posées à y = 0.
import * as THREE from "three";
import { toon, flat, mesh, box, cyl, ctx } from "./kit";
import { ferrariShield, lamboShield } from "./logos";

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

const wireTex = () => ctx("wire", 256, 256, (g) => {
  g.fillStyle = "#c9ced6"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.strokeStyle = "#7d848e"; g.lineWidth = 3;
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; g.beginPath(); g.moveTo(128 + 22 * Math.cos(a), 128 + 22 * Math.sin(a)); g.lineTo(128 + 118 * Math.cos(a + 0.4), 128 + 118 * Math.sin(a + 0.4)); g.stroke(); }
  g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(128, 128, 26, 0, 7); g.fill();
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke();
});
const magTex = () => ctx("mag", 256, 256, (g) => {
  g.fillStyle = "#c8c0aa"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.fillStyle = "#3a3632";
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.beginPath(); g.ellipse(128 + 78 * Math.cos(a), 128 + 78 * Math.sin(a), 16, 26, a, 0, 7); g.fill(); }
  g.fillStyle = "#e2b23c"; g.beginPath(); g.arc(128, 128, 24, 0, 7); g.fill();
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke();
});
const tractorRimTex = () => ctx("trim", 256, 256, (g) => {
  g.fillStyle = "#d83a2a"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.fillStyle = "#8a2218"; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.arc(128 + 70 * Math.cos(a), 128 + 70 * Math.sin(a), 12, 0, 7); g.fill(); }
  g.fillStyle = "#f2efe6"; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill();
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke();
});
const treadTex = () => ctx("tread", 512, 64, (g) => {
  g.fillStyle = "#26272d"; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#3a3b42"; for (let i = 0; i < 24; i++) { const x = i * 21.3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, 32); g.lineTo(x, 64); g.lineTo(x + 6, 64); g.lineTo(x + 18, 32); g.lineTo(x + 6, 0); g.fill(); }
}, [1, 1]);

/** roue : pneu + jante peinte ; l'axe est Z, la roue tourne autour de Z */
const wheel = (r: number, w: number, rim: THREE.Texture, rimR: number, tread = false) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, w, 28), tread ? toon("#ffffff", { map: treadTex() }) : tyreM(), [0, 0, 0], [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) {
    const d = mesh(new THREE.CircleGeometry(rimR, 28), flat("#ffffff", { map: rim }), [0, 0, s * (w / 2 + 0.003)], [0, s > 0 ? 0 : Math.PI, 0]);
    g.add(d);
  }
  return g;
};

const badge = (key: string, draw: (g: CanvasRenderingContext2D) => void, w: number, h: number) =>
  new THREE.MeshBasicMaterial({ map: ctx(key, 256, Math.round((256 * h) / w), draw), transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
export const ferrariBadge = () => badge("badgeF", (g) => ferrariShield(g, 8, 8, 240), 1, 1.33);
export const lamboBadge = () => badge("badgeL", (g) => lamboShield(g, 8, 8, 240, false), 1, 1.25);

const lightMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3d0") });

// ---------- la GT rouge (front moteur, long capot, années 60) ----------
export const RED = "#c9221f";
export const buildGT = (): Car => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paint = toon(RED), W = 1.7;
  const prof = profile(0.27, [[-1.25, 0.4], [1.2, 0.4]],
    [[2.12, 0.3], [2.22, 0.46], [2.15, 0.64], [1.7, 0.75], [0.9, 0.82], [0.2, 0.86], [-0.8, 0.88], [-1.5, 0.86], [-1.95, 0.8], [-2.14, 0.66], [-2.17, 0.42]]);
  body.add(extrude(prof, W, 0.12, paint));
  // cabriolet : habitacle ouvert (on voit Ferruccio au volant), sièges en cuir fauve, volant en bois, petit pare-brise
  body.add(box(1.55, 0.04, 1.18, toon("#241612"), [-0.52, 0.975, 0]));
  body.add(box(1.62, 0.05, 0.06, chrome(), [-0.52, 0.99, 0.62]), box(1.62, 0.05, 0.06, chrome(), [-0.52, 0.99, -0.62]));
  for (const s of [-1, 1]) { // dossiers arrondis en cuir
    const back = mesh(new THREE.CapsuleGeometry(0.2, 0.08, 4, 14), toon("#8a5232"), [-1.0, 1.0, s * 0.3], [0, 0, 0.2]); back.scale.set(0.32, 1, 1); body.add(back);
  }
  const sw = mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 24), toon("#6a4026"), [0.02, 1.13, -0.3], [0, Math.PI / 2, 0]); sw.rotateX(0.5); body.add(sw);
  body.add(cyl(0.02, 0.02, 0.3, toon("#2a2a2e"), [0.14, 1.06, -0.3], [0, 0, 1.0]));
  const ws = mesh(new THREE.PlaneGeometry(1.3, 0.34), flat("#cfe6ff", { transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), [0.36, 1.12, 0], [0, 0, -0.6]);
  ws.rotation.set(0, Math.PI / 2, 0); ws.rotateX(-0.95); body.add(ws);
  for (const s of [-1, 1]) body.add(cyl(0.018, 0.018, 0.36, chrome(), [0.36, 1.12, s * 0.65], [0, 0, 0.95]));
  body.add(cyl(0.018, 0.018, 1.32, chrome(), [0.22, 1.22, 0], [Math.PI / 2, 0, 0]));
  // calandre ovale, phares ronds, pare-chocs, feux
  const grille = mesh(new THREE.SphereGeometry(0.3, 24, 12), toon("#16161b"), [2.17, 0.47, 0]); grille.scale.set(0.25, 0.42, 1.25); body.add(grille);
  const ring = mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 28), chrome(), [2.2, 0.47, 0], [0, Math.PI / 2, 0]); ring.scale.set(1.25, 0.42, 1); body.add(ring);
  const heads: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const h = mesh(new THREE.SphereGeometry(0.11, 16, 12), lightMat(), [2.05, 0.66, s * 0.6]); h.scale.set(0.6, 1, 1); body.add(h); heads.push(h);
    body.add(mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 20), chrome(), [2.08, 0.66, s * 0.6], [0, Math.PI / 2, 0]));
    body.add(cyl(0.025, 0.025, 0.5, chrome(), [2.2, 0.33, s * 0.5], [Math.PI / 2, 0, 0]));
    body.add(cyl(0.025, 0.025, 0.45, chrome(), [-2.2, 0.36, s * 0.52], [Math.PI / 2, 0, 0]));
    body.add(mesh(new THREE.CircleGeometry(0.06, 16), flat("#ff3a2a"), [-2.185, 0.62, s * 0.55], [0, -Math.PI / 2, 0]));
    // écusson sur l'aile avant
    const b = mesh(new THREE.PlaneGeometry(0.13, 0.17), ferrariBadge(), [1.45, 0.66, s * 0.86]); if (s < 0) b.rotation.y = Math.PI; body.add(b);
  }
  const nb = mesh(new THREE.PlaneGeometry(0.12, 0.16), ferrariBadge(), [2.14, 0.66, 0], [0, Math.PI / 2, 0]); nb.rotateX(-0.5); body.add(nb);
  // roues à rayons
  const wheels: THREE.Object3D[] = [];
  for (const x of [-1.25, 1.2]) for (const s of [-1, 1]) { const w = wheel(0.33, 0.22, wireTex(), 0.25); w.position.set(x, 0.33, s * 0.72); root.add(w); wheels.push(w); }
  return {
    root, body, wheels, seat: new THREE.Vector3(-0.5, 0.85, -0.3), exhaust: new THREE.Vector3(-2.25, 0.3, -0.45),
    spin: (a) => wheels.forEach((w) => (w.rotation.z = -a)),
    lights: (k) => heads.forEach((h) => (h.material as THREE.MeshBasicMaterial).color.set(new THREE.Color("#fff3d0").multiplyScalar(0.8 + 2.2 * k))),
  };
};

// ---------- la supercar orange (moteur central, très basse : la Miura caricaturée) ----------
export const ORANGE = "#ff7a14";
export const buildMiura = (): Car => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paint = toon(ORANGE), W = 1.78, dark = toon("#18181c");
  const prof = profile(0.24, [[-1.3, 0.41], [1.2, 0.4]],
    [[2.14, 0.27], [2.24, 0.42], [2.16, 0.55], [1.6, 0.66], [0.9, 0.74], [0.3, 0.8], [-0.6, 0.86], [-1.4, 0.86], [-1.95, 0.82], [-2.16, 0.66], [-2.18, 0.36]]);
  body.add(extrude(prof, W, 0.13, paint));
  const cab = outline([[0.55, 0.78], [-0.02, 1.06], [-0.6, 1.07], [-1.7, 0.86]]);
  body.add(extrude(cab, 1.36, 0.07, paint));
  const side = new THREE.ShapeGeometry(outline([[0.42, 0.84], [-0.02, 1.0], [-0.55, 1.01], [-0.8, 0.86]]));
  for (const s of [-1, 1]) { const m = mesh(side, glass(), [0, 0, s * 0.685]); if (s < 0) m.rotation.y = Math.PI, m.scale.x = -1; body.add(m); }
  seg([0.5, 0.81], [0.02, 1.04], 1.12, body, -1);
  // persiennes noires sur la lunette arrière (signature)
  for (let i = 0; i < 7; i++) { const x = -0.78 - i * 0.13, y = 1.04 - i * 0.026; body.add(box(0.05, 0.03, 1.12, dark, [x, y + 0.012, 0], [0, 0, 0.17])); }
  // prises d'air latérales derrière les portes
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) body.add(box(0.035, 0.24, 0.02, dark, [-0.86 - i * 0.07, 0.62, s * 0.9]));
  // phares couchés avec « cils »
  const heads: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(1.62, 0.66, s * 0.58); g.rotation.z = 0.95; body.add(g);
    const h = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 20), lightMat()); g.add(h); heads.push(h);
    g.add(mesh(new THREE.TorusGeometry(0.125, 0.02, 8, 20), dark, [0, 0.01, 0], [Math.PI / 2, 0, 0]));
    for (let k = 0; k < 5; k++) for (const e of [-1, 1]) g.add(box(0.045, 0.02, 0.012, dark, [e * 0.15, 0.015, (k - 2) * 0.05], [0, 0, 0]));
    body.add(box(0.02, 0.05, 0.42, toon("#e8e4d8"), [2.2, 0.4, s * 0.0]));
    body.add(box(0.03, 0.06, 0.32, flat("#ff3a2a"), [-2.19, 0.62, s * 0.48]));
  }
  body.add(box(0.04, 0.07, 1.0, dark, [2.21, 0.36, 0])); // calandre fente
  // bas de caisse noir, lignes de porte et filet de ceinture : la silhouette se lit même à contre-jour
  for (const s of [-1, 1]) {
    body.add(box(1.62, 0.1, 0.03, dark, [-0.05, 0.33, s * 0.895]));
    body.add(box(3.9, 0.025, 0.02, toon("#b84a0a"), [0, 0.6, s * 0.9]));
    for (const x of [0.5, -0.72]) body.add(box(0.02, 0.36, 0.02, toon("#a8420a"), [x, 0.6, s * 0.9]));
  }
  const nb = mesh(new THREE.PlaneGeometry(0.13, 0.16), lamboBadge(), [2.12, 0.58, 0], [0, Math.PI / 2, 0]); nb.rotateX(-0.9); body.add(nb);
  const wheels: THREE.Object3D[] = [];
  for (const [x, r] of [[-1.3, 0.34], [1.2, 0.33]] as const) for (const s of [-1, 1]) { const w = wheel(r, 0.26, magTex(), r * 0.72); w.position.set(x, r, s * 0.74); root.add(w); wheels.push(w); }
  return {
    root, body, wheels, seat: new THREE.Vector3(-0.3, 0.32, -0.32), exhaust: new THREE.Vector3(-2.24, 0.34, 0),
    spin: (a) => wheels.forEach((w) => (w.rotation.z = -a)),
    lights: (k) => heads.forEach((h) => (h.material as THREE.MeshBasicMaterial).color.set(new THREE.Color("#fff3d0").multiplyScalar(0.8 + 2.6 * k))),
  };
};

// ---------- le tracteur vert ----------
export const GREEN = "#3f9a4a";
export const buildTractor = (col = GREEN): Car => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paint = toon(col), dark = toon("#25262c"), red = toon("#d83a2a");
  body.add(box(1.5, 0.52, 0.6, paint, [0.95, 0.98, 0]));
  body.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.5, 20, 1, false, 0, Math.PI), paint, [0.95, 1.24, 0], [0, 0, Math.PI / 2]));
  const grille = ctx("tgrille", 256, 256, (g) => { g.fillStyle = "#e8e4d8"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#2a2b30"; for (let i = 0; i < 8; i++) g.fillRect(24, 20 + i * 28, 208, 16); g.strokeStyle = "#1a1a1a"; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242); });
  body.add(mesh(new THREE.PlaneGeometry(0.58, 0.66), flat("#ffffff", { map: grille }), [1.705, 1.0, 0], [0, Math.PI / 2, 0]));
  body.add(box(1.9, 0.22, 0.42, dark, [0.55, 0.6, 0]));
  body.add(cyl(0.05, 0.05, 0.7, dark, [1.2, 1.75, 0.18]));
  body.add(cyl(0.065, 0.05, 0.12, dark, [1.2, 2.12, 0.18]));
  body.add(cyl(0.035, 0.035, 0.12, chrome(), [0.6, 1.58, 0]));
  // ailes arrière, siège, volant
  for (const s of [-1, 1]) body.add(mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.36, 24, 1, true, -Math.PI / 2, Math.PI), paint, [-0.6, 0.72, s * 0.78], [Math.PI / 2, 0, 0]));
  body.add(box(0.7, 0.12, 1.2, paint, [-0.55, 1.05, 0]));
  body.add(box(0.42, 0.06, 0.42, red, [-0.62, 1.32, 0]), box(0.06, 0.36, 0.42, red, [-0.85, 1.5, 0], [0, 0, -0.15]));
  body.add(cyl(0.03, 0.03, 0.55, dark, [0.05, 1.45, 0], [0, 0, 0.75]));
  body.add(mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), dark, [-0.12, 1.66, 0], [0, Math.PI / 2, 0.75]));
  const wheels: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const r = wheel(0.72, 0.34, tractorRimTex(), 0.45, true); r.position.set(-0.6, 0.72, s * 0.8); root.add(r); wheels.push(r);
    const f = wheel(0.37, 0.18, tractorRimTex(), 0.22, true); f.position.set(1.35, 0.37, s * 0.62); root.add(f); wheels.push(f);
  }
  const lamps: THREE.Mesh[] = [];
  for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(0.07, 12, 10), lightMat(), [1.72, 1.32, s * 0.26]); body.add(l); lamps.push(l); }
  return {
    root, body, wheels, seat: new THREE.Vector3(-0.62, 1.35, 0), exhaust: new THREE.Vector3(1.2, 2.2, 0.18),
    spin: (a) => wheels.forEach((w, i) => (w.rotation.z = -a * (i % 2 ? 2 : 1))),
    lights: (k) => lamps.forEach((h) => (h.material as THREE.MeshBasicMaterial).color.set(new THREE.Color("#fff3d0").multiplyScalar(0.8 + 1.5 * k))),
  };
};

/** disque d'embrayage (axe Z, face vers la caméra), rayon ~0,14 m */
export const clutchDisc = () => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 32), toon("#b07a4a"), [0, 0, 0], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.026, 32), toon("#a9afb8"), [0, 0, 0], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 16), toon("#5d6472"), [0, 0, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, sp = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.045, 10), toon("#e2e4ea"), [0.062 * Math.cos(a), 0.062 * Math.sin(a), 0.018]);
    sp.rotation.z = a; g.add(sp);
  }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.add(mesh(new THREE.CircleGeometry(0.008, 8), flat("#3a2a1e"), [0.118 * Math.cos(a), 0.118 * Math.sin(a), 0.0105])); }
  return g;
};
