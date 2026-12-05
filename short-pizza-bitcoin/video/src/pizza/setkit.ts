// Outils communs des décors du short « Deux pizzas à un milliard » : cartes de personnages, bouffées, pop élastique,
// sprites face caméra, révélation de gauche à droite, étoiles, textes qui sautent.
import * as THREE from "three";
import { NOINK } from "./ink";
import { flat, plane, ctx, Card, clamp01, lerp, V3 } from "./kit";
import { makeSky, cloudSprite, SkyCfg, CloudPal } from "./env";
import { drawChar, puff, Pose } from "./cast";
import { Outfit, heightFrac } from "./toon";
import * as A from "./art";
import { rng } from "./paint";

export type SetObj = { root: THREE.Group; fog?: THREE.Fog; update: (f: number, cam: THREE.PerspectiveCamera) => void };

// ---------- petits outils ----------
/** hauteur de carte pour une taille réelle (sommet du crâne) en mètres */
export const hOf = (o: Outfit, m: number, seed: number) => m / heightFrac(o, seed);
export const card = (root: THREE.Object3D, h: number, p: V3) => { const c = new Card(0.62 * h, h); c.cloth = 1; c.mesh.position.set(...p); root.add(c.mesh); return c; };
export const pose = (c: Card, o: Outfit, s: Pose, cam: THREE.Camera) => { c.draw(JSON.stringify([o, s]), (p) => drawChar(p, o, s)); c.face(cam); };
export const fxCard = (root: THREE.Object3D, size: number) => { const c = new Card(size, size, 600, 600, 0.45, false); c.mesh.visible = false; root.add(c.mesh); return c; };
export const showPuff = (c: Card, t: number, p: V3, col: string, cam: THREE.Camera, drift: V3 = [0, 1, 0]) => {
  c.mesh.visible = t >= 0 && t < 1; if (!c.mesh.visible) return;
  c.draw("p" + col + Math.round(t * 24), (pp) => puff(pp, t, col));
  c.mesh.position.set(p[0] + drift[0] * t, p[1] + drift[1] * t, p[2] + drift[2] * t); c.face(cam);
};
export const talk = (f: number, a: number, b: number) => f >= a && f < b && Math.floor(f / 4) % 2 === 0;
/** pop élastique 0 -> 1 (léger dépassement), d images */
export const pop = (f: number, at: number, d = 7) => { const t = clamp01((f - at) / d); return t <= 0 ? 0 : 1 + 0.35 * Math.sin(t * Math.PI) * (1 - t); };
export const between = (f: number, a: number, b: number) => f >= a && f < b;
export const noiseTex = (key: string, base: string, rp: number, dark = 0.16, light = 0.16, n = 1600) => ctx("noise_" + key, 512, 512, (g) => {
  const r = rng(key.length * 17 + 3); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,40,50,${dark})` : `rgba(255,255,255,${light})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
}, [rp, rp]);
export const sky = (root: THREE.Object3D, cfg: SkyCfg) => { const s = makeSky(cfg); root.add(s); return s; };
export const clouds = (root: THREE.Object3D, n: number, pal: CloudPal, seed: number, y0: number, spread: number, arc: [number, number] = [0, Math.PI * 2]) => {
  const g = new THREE.Group(), r = rng(seed); root.add(g);
  for (let i = 0; i < n; i++) {
    const w = 60 + 110 * r(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: cloudSprite(1 + (i % 9), pal), transparent: true, depthWrite: false, fog: false }));
    const a = lerp(arc[0], arc[1], r()), d = spread * (0.6 + 0.4 * r());
    m.position.set(Math.sin(a) * d, y0 + 120 * r(), Math.cos(a) * d); m.lookAt(0, m.position.y, 0); m.layers.set(NOINK); g.add(m);
  }
  return g;
};
export const glow = (k: number, col = "#fff2c8") => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) });
/** panneau plat (canevas) qui fait toujours face à la caméra */
export const sprite = (root: THREE.Object3D, tex: THREE.Texture, w: number, h: number, p: V3) => {
  const m = plane(w, h, flat("#ffffff", { map: tex, transparent: true, depthWrite: true, alphaTest: 0.35, fog: false }), p); m.layers.set(NOINK); m.renderOrder = 4; root.add(m); return m;
};
export const faceCam = (m: THREE.Object3D, cam: THREE.Camera) => m.quaternion.copy(cam.quaternion);
/** plan dont le bord gauche est à l'origine (révélation de gauche à droite : scale.x + repeat.x) */
export const leftPlane = (w: number, h: number, m: THREE.Material) => { const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2, 0, 0); return new THREE.Mesh(g, m); };
export const reveal = (m: THREE.Mesh, k: number) => {
  const kk = Math.max(0.001, clamp01(k)); m.scale.x = kk; m.visible = k > 0;
  const map = (m.material as THREE.MeshBasicMaterial).map; if (map) { map.repeat.x = kk; }
};
export const pts = (n: number, seed: number, box3: [V3, V3], size: number, col = "#ffffff") => {
  const r = rng(seed), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = lerp(box3[0][k], box3[1][k], r());
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size, sizeAttenuation: false, fog: false })); p.layers.set(NOINK); return p;
};
/** texte « qui saute » (encré, sans fond) */
export const popTex = (key: string, t: string, fill = "#ffc21f", w = 1024, h = 300) => ctx("pop_" + key, w, h, (g) => { g.clearRect(0, 0, w, h); A.inked(g, t, w / 2, h / 2, h * 0.62, fill, A.INK2, 0.18); });
