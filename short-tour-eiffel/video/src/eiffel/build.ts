// Constructions en volume du short « L'homme qui a vendu la tour Eiffel » : la tour (échelle réelle, 300 m : quatre
// pieds en treillis qui se rejoignent, arches, deux étages, campanile), une limousine des années 1920, la statue de la
// Liberté (simplifiée), des arbres, des réverbères, une horloge de rue, un poteau indicateur.
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, beam, V3 } from "./kit";
import { rng } from "./paint";
import { INK } from "./toon";

export const TOWER_COL = "#8a5a3c";
/** demi-largeur extérieure de la tour à la hauteur y (m) : 62,5 m au sol, 40 m au 1er étage (57 m), 23 m au 2e (115 m) */
export const TW = (y: number) => 4 + 58.5 * Math.pow(Math.max(0, 1 - y / 300), 2.3);
/** demi-largeur du vide entre les pieds (0 au-dessus de 180 m : les pieds se rejoignent) */
export const TI = (y: number) => (y >= 180 ? 0 : 37.5 * Math.pow(1 - y / 180, 1.4));

/** treillis (croix de Saint-André dans un cadre), fond transparent, motif répétable */
const latticeTex = () => ctx("lattice", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.strokeStyle = "#ffffff"; g.lineCap = "square";
  g.lineWidth = 22; g.strokeRect(0, 0, 256, 256);
  g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 256); g.moveTo(256, 0); g.lineTo(0, 256); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke();
}, [1, 1]);
/** frise du premier étage : arcades ajourées (fond transparent) */
const friezeTex = () => ctx("frieze", 512, 128, (g) => {
  g.clearRect(0, 0, 512, 128); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 22); g.fillRect(0, 106, 512, 22);
  for (let i = 0; i < 4; i++) { g.save(); g.translate(i * 128, 0); g.fillRect(0, 0, 14, 128); g.beginPath(); g.moveTo(14, 22); g.lineTo(114, 22); g.lineTo(114, 60); g.arc(64, 60, 50, 0, Math.PI, true); g.closePath(); g.fill(); g.restore(); }
}, [1, 1]);

/** la tour Eiffel complète, base au sol en (0, 0, 0), échelle 1 = 1 m */
export const buildTower = (col = TOWER_COL) => {
  const g = new THREE.Group();
  const latM = new THREE.MeshToonMaterial({ color: col, map: latticeTex(), alphaTest: 0.15, side: THREE.DoubleSide });
  (latM as THREE.MeshToonMaterial).gradientMap = (toon(col) as THREE.MeshToonMaterial).gradientMap;
  const solid = toon(col), dark = toon(new THREE.Color(col).multiplyScalar(0.7).getStyle());
  const pos: number[] = [], uv: number[] = [];
  const quad = (a: V3, b: V3, c: V3, d: V3, ua: number, ub: number, va: number, vc: number) => { // a-b en bas, d-c en haut
    pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(ua, va, ub, va, ub, vc, ua, va, ub, vc, ua, vc);
  };
  const LY = [0, 5, 11, 18, 26, 35, 45, 57, 68, 80, 92, 104, 115, 130, 145, 162, 180];
  const S = 7; // taille d'une maille (m)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const corner = (y: number, ox: boolean, oz: boolean): V3 => { const o = TW(y), i = TI(y); return [sx * (ox ? o : i), y, sz * (oz ? o : i)]; };
    for (let k = 0; k < LY.length - 1; k++) {
      const y0 = LY[k], y1 = LY[k + 1];
      const w0 = TW(y0) - TI(y0), w1 = TW(y1) - TI(y1);
      // 4 faces : extérieure z, extérieure x, intérieure z, intérieure x
      quad(corner(y0, false, true), corner(y0, true, true), corner(y1, true, true), corner(y1, false, true), 0, w0 / S, y0 / S, y1 / S);
      quad(corner(y0, true, false), corner(y0, true, true), corner(y1, true, true), corner(y1, true, false), 0, w0 / S, y0 / S, y1 / S);
      if (TI(y1) > 0.5) {
        quad(corner(y0, false, false), corner(y0, true, false), corner(y1, true, false), corner(y1, false, false), 0, w0 / S, y0 / S, y1 / S);
        quad(corner(y0, false, false), corner(y0, false, true), corner(y1, false, true), corner(y1, false, false), 0, w0 / S, y0 / S, y1 / S);
      }
      void w1;
      // arêtes : grosses poutres d'angle
      for (const [ox, oz] of [[true, true], [true, false], [false, true], [false, false]] as [boolean, boolean][]) {
        if (!ox && !oz && TI(y1) < 0.5) continue;
        g.add(beam(corner(y0, ox, oz), corner(y1, ox, oz), ox && oz ? 0.75 : 0.5, solid));
      }
    }
    // socle de maçonnerie sous chaque pied
    const cx = sx * (TW(0) + TI(0)) / 2, cz = sz * (TW(0) + TI(0)) / 2;
    g.add(box(30, 1.6, 30, toon("#cbbfa6"), [cx, 0.3, cz]));
  }
  // fût au-dessus de 180 m
  const SY = [180, 200, 222, 246, 266, 276];
  for (let k = 0; k < SY.length - 1; k++) {
    const y0 = SY[k], y1 = SY[k + 1], o0 = TW(y0), o1 = TW(y1);
    for (let f = 0; f < 4; f++) {
      const rot = (p: V3): V3 => { const a = (f * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]; };
      quad(rot([-o0, y0, o0]), rot([o0, y0, o0]), rot([o1, y1, o1]), rot([-o1, y1, o1]), 0, (2 * o0) / S, y0 / S, y1 / S);
      g.add(beam(rot([o0, y0, o0]), rot([o1, y1, o1]), 0.55, solid));
    }
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); lg.computeVertexNormals();
  g.add(new THREE.Mesh(lg, latM));
  // arches décoratives (une par face), sous le premier étage
  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const t = (i / 32) * Math.PI, y = 9 + 39 * Math.sin(t), x = -Math.cos(t) * TI(9) * 0.98, z = TW(y) - 1.2;
      pts.push(new THREE.Vector3(x * c - z * s, y, x * s + z * c));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.9, 6), solid));
    const pts2 = pts.map((p) => p.clone().setY(p.y + 4.5).multiplyScalar(1));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 48, 0.5, 6), solid));
  }
  // étages : anneau + frise ajourée
  const fr = new THREE.MeshToonMaterial({ color: col, map: friezeTex(), alphaTest: 0.15, side: THREE.DoubleSide });
  fr.gradientMap = (toon(col) as THREE.MeshToonMaterial).gradientMap;
  const deck = (y: number, h: number, o: number, inner: number) => {
    for (let f = 0; f < 4; f++) {
      const a = (f * Math.PI) / 2, w = 2 * o;
      const rim = box(w, 1.2, o - inner, dark, [0, y, (o + inner) / 2]); rim.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); rim.rotation.y = a; g.add(rim);
      const fz = plane(w, h, fr, [0, y + h / 2 + 0.6, o + 0.05]); fz.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); fz.rotation.y = a;
      const m = fz.material as THREE.MeshToonMaterial; if (m.map) m.map.repeat.set(w / (h * 4), 1); g.add(fz);
      const top = box(w + 1, 0.6, 1.2, solid, [0, y + h + 0.9, o]); top.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); top.rotation.y = a; g.add(top);
    }
  };
  deck(57, 5, TW(57) + 2.5, TI(57) * 0.6);
  deck(115, 3.5, TW(115) + 1.5, 6);
  // sommet : campanile, lanterne, antenne
  g.add(box(18, 1.0, 18, dark, [0, 276, 0]), box(13, 6, 13, toon("#c9a77a"), [0, 279.5, 0]), box(15, 0.8, 15, dark, [0, 283, 0]));
  g.add(cyl(2.5, 5.5, 8, solid, [0, 287.5, 0], undefined, 8), cyl(1.6, 1.6, 4, toon("#fff2c8", { emissive: "#ffd890", ei: 0.6 }), [0, 293, 0], undefined, 12));
  g.add(cyl(0.6, 1.2, 4, solid, [0, 297, 0], undefined, 8), cyl(0.18, 0.35, 14, solid, [0, 306, 0], undefined, 6));
  return g;
};

/** limousine 1925 : capot long, calandre chromée, phares ronds, ailes, marchepieds, roues à rayons, habitacle ouvert
 *  (vitres sans verre : on voit les passagers). Avant vers -z, longueur 5 m, roues au sol. */
export const buildCar = (body = "#1e1c26", trim = "#6a1f2a") => {
  const g = new THREE.Group(), B = toon(body), T = toon(trim), chrome = toon("#d8dde4"), blackM = toon("#141418"), seat = toon("#5a2a24");
  g.add(box(1.62, 0.34, 4.9, B, [0, 0.62, 0]));                  // caisse basse
  g.add(box(1.04, 0.62, 1.75, B, [0, 1.06, -1.55]));               // capot
  g.add(box(1.08, 0.08, 1.75, T, [0, 1.38, -1.55]));               // filet du capot
  g.add(box(1.12, 0.92, 0.12, chrome, [0, 1.02, -2.46]));          // calandre
  g.add(plane(0.9, 0.74, flat("#ffffff", { map: ctx("grille", 128, 128, (gg) => { gg.fillStyle = "#3a3a44"; gg.fillRect(0, 0, 128, 128); gg.fillStyle = "#a8aeb8"; for (let x = 6; x < 128; x += 12) gg.fillRect(x, 0, 5, 128); }) }), [0, 1.02, -2.525], [0, Math.PI, 0]));
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(0.17, 16, 12), chrome, [s * 0.62, 1.2, -2.38]));
    const lamp = mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff2c8").multiplyScalar(1.6) }), [s * 0.62, 1.2, -2.555], [0, Math.PI, 0]); lamp.layers.set(NOINK); g.add(lamp);
    // ailes (quarts de cylindre) au-dessus des roues + marchepied
    for (const z of [-1.62, 1.55]) {
      const fender = mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.42, 16, 1, false, 0, Math.PI), B, [s * 0.72, 0.5, z], [0, 0, Math.PI / 2]); fender.rotation.set(Math.PI / 2, 0, Math.PI / 2); fender.rotation.order = "ZYX"; g.add(fender);
    }
    g.add(box(0.36, 0.06, 2.0, blackM, [s * 0.86, 0.42, 0]));
    // roues à rayons
    for (const z of [-1.62, 1.55]) {
      const w = new THREE.Group(); w.position.set(s * 0.78, 0.44, z); g.add(w);
      w.add(mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 24), blackM, [0, 0, 0], [0, Math.PI / 2, 0]));
      w.add(cyl(0.3, 0.3, 0.06, toon("#c9a24a"), [0, 0, 0], [0, 0, Math.PI / 2], 20));
      for (let i = 0; i < 8; i++) w.add(box(0.05, 0.56, 0.04, toon("#e8e2d2"), [s * 0.04, 0, 0], [(i * Math.PI) / 8, 0, 0]));
      w.add(cyl(0.08, 0.08, 0.12, chrome, [0, 0, 0], [0, 0, Math.PI / 2], 12));
    }
  }
  // habitacle : bas de caisse, montants, toit (pas de vitre : on voit dedans)
  const CZ = 0.55, CL = 2.7, CW = 1.6;
  g.add(box(CW, 0.5, CL, B, [0, 1.04, CZ]));
  g.add(box(CW + 0.02, 0.07, CL, T, [0, 1.3, CZ]));
  for (const s of [-1, 1]) for (const z of [CZ - CL / 2 + 0.04, CZ - 0.05, CZ + CL / 2 - 0.04]) g.add(box(0.08, 0.95, 0.09, B, [s * (CW / 2 - 0.04), 1.78, z]));
  g.add(box(0.08, 0.95, 0.09, B, [0, 1.78, CZ - CL / 2 + 0.04]));
  g.add(box(CW + 0.1, 0.12, CL + 0.12, B, [0, 2.3, CZ]), box(CW - 0.1, 0.1, CL - 0.1, T, [0, 2.38, CZ]));
  g.add(box(CW - 0.08, 0.95, 0.06, toon("#2a2830"), [0, 1.78, CZ + CL / 2 - 0.03])); // lunette arrière pleine
  g.add(box(CW - 0.1, 0.6, 0.5, seat, [0, 1.0, CZ + 0.85]), box(CW - 0.1, 0.8, 0.14, seat, [0, 1.45, CZ + 1.15]));
  g.add(box(CW - 0.1, 0.5, 0.45, seat, [0, 0.95, CZ - 0.95]));
  // pare-brise (cadre) et volant
  g.add(box(CW - 0.1, 0.06, 0.06, chrome, [0, 2.2, CZ - CL / 2 - 0.02]));
  g.add(mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 16), blackM, [0.38, 1.45, CZ - 1.0], [-0.9, 0, 0]));
  // roue de secours à l'arrière
  g.add(mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 20), blackM, [0, 1.0, 2.55]));
  return g;
};

/** statue de la Liberté simplifiée (cuivre vert) sur son piédestal, hauteur totale ~46 m (demi-échelle) */
export const buildLiberty = () => {
  const g = new THREE.Group(), cu = toon("#6fae95"), cuD = toon("#4f8a75"), stone = toon("#c9bea6");
  g.add(box(26, 4, 26, toon("#9a8f7a"), [0, 2, 0]), box(14, 18, 14, stone, [0, 13, 0]), box(16, 2, 16, stone, [0, 22.5, 0]));
  g.add(cyl(2.6, 4.2, 13, cu, [0, 29.5, 0], undefined, 14));                 // robe
  g.add(cyl(1.6, 2.4, 3, cuD, [0, 37, 0], undefined, 14));                  // buste
  g.add(mesh(new THREE.SphereGeometry(1.5, 16, 12), cu, [0, 40, 0]));       // tête
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + ((i - 3) / 3) * 1.3; const c = mesh(new THREE.ConeGeometry(0.28, 2.2, 6), cu); c.position.set(Math.cos(a) * 1.5, 41.2, Math.sin(a) * 1.5 * -1); c.lookAt(c.position.clone().multiplyScalar(2).setY(46)); c.rotateX(Math.PI / 2); g.add(c); }
  g.add(beam([1.2, 37.5, 0], [2.2, 45, 0.4], 0.6, cu));                     // bras levé
  g.add(cyl(0.5, 0.35, 1.6, toon("#c9a24a"), [2.3, 45.8, 0.4]));
  const flame = mesh(new THREE.ConeGeometry(0.55, 1.6, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd060").multiplyScalar(2.2) }), [2.3, 47.3, 0.4]); flame.layers.set(NOINK); g.add(flame);
  g.add(box(1.6, 2.4, 0.5, cuD, [-1.9, 35, 0.6], [0, 0, 0.2]));            // tablette
  return g;
};

/** marronnier (tronc + houppier en boules) */
export const tree = (seed: number, h = 9) => {
  const g = new THREE.Group(), r = rng(seed), leaf = toon(["#3f6a3a", "#4a7a3e", "#355e36"][seed % 3]);
  g.add(cyl(0.28, 0.4, h * 0.45, toon("#5a4030"), [0, h * 0.22, 0], undefined, 8));
  for (let i = 0; i < 5; i++) g.add(mesh(new THREE.SphereGeometry(h * (0.22 + 0.08 * r()), 10, 8), leaf, [(r() - 0.5) * h * 0.4, h * (0.6 + 0.2 * r()), (r() - 0.5) * h * 0.4]));
  return g;
};
/** réverbère parisien (fonte vert sombre, lanterne allumée) */
export const lamp = (k = 1.3, h = 4.2) => {
  const g = new THREE.Group(), m = toon("#263a30");
  g.add(cyl(0.22, 0.3, 0.6, m, [0, 0.3, 0], undefined, 10), cyl(0.07, 0.1, h, m, [0, h / 2, 0], undefined, 8));
  g.add(cyl(0.16, 0.24, 0.12, m, [0, h, 0], undefined, 6), cyl(0.3, 0.16, 0.12, m, [0, h + 0.62, 0], undefined, 6));
  const glass = cyl(0.24, 0.16, 0.5, new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd890").multiplyScalar(k) }), [0, h + 0.32, 0], undefined, 6); glass.layers.set(NOINK); g.add(glass);
  return g;
};
/** horloge de rue sur colonne ; renvoie aussi les aiguilles (rotation.z) */
export const streetClock = (face: THREE.Texture) => {
  const g = new THREE.Group(), m = toon("#263a30");
  g.add(cyl(0.12, 0.2, 3.6, m, [0, 1.8, 0], undefined, 10), cyl(0.3, 0.36, 0.4, m, [0, 0.2, 0], undefined, 10));
  g.add(cyl(0.48, 0.48, 0.22, m, [0, 4.1, 0], [Math.PI / 2, 0, 0], 24));
  g.add(plane(0.84, 0.84, flat("#ffffff", { map: face, transparent: true }), [0, 4.1, 0.115]));
  const hand = (len: number, w: number) => { const p = new THREE.Group(); p.position.set(0, 4.1, 0.13); const b = box(w, len, 0.02, toon(INK), [0, len / 2 - 0.04, 0]); p.add(b); g.add(p); return p; };
  const hh = hand(0.22, 0.045), mm = hand(0.33, 0.03);
  g.add(cyl(0.035, 0.035, 0.04, toon("#c9a24a"), [0, 4.1, 0.15], [Math.PI / 2, 0, 0], 8));
  return { g, hh, mm };
};
