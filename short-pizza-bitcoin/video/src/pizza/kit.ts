// Gimli : briques communes des décors (matériaux toon, géométries, textes peints, cartes de personnages).
import * as THREE from "three";
import { NOINK } from "./ink";
import { Pen } from "./toon";

export type V3 = [number, number, number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------- matériaux : ombrage en 3 aplats (toon), comme le monde des références ----------
let GRAD: THREE.DataTexture | null = null;
const gradMap = () => {
  if (GRAD) return GRAD;
  const d = new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
  GRAD = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
  GRAD.needsUpdate = true;
  return GRAD;
};
const MATS = new Map<string, THREE.Material>();
export const toon = (col: string, o: { map?: THREE.Texture; emissive?: string; ei?: number; side?: THREE.Side; transparent?: boolean; alphaTest?: number } = {}) => {
  const key = col + (o.map ? o.map.uuid : "") + (o.emissive ?? "") + (o.ei ?? "") + (o.side ?? "") + (o.alphaTest ?? "");
  if (!o.map && MATS.has(key)) return MATS.get(key) as THREE.MeshToonMaterial;
  const m = new THREE.MeshToonMaterial({ color: col, gradientMap: gradMap(), map: o.map ?? null, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, alphaTest: o.alphaTest ?? 0 });
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (!o.map) MATS.set(key, m);
  return m;
};
export const flat = (col: string, o: { map?: THREE.Texture; transparent?: boolean; side?: THREE.Side; depthWrite?: boolean; opacity?: number; fog?: boolean; alphaTest?: number } = {}) =>
  new THREE.MeshBasicMaterial({ color: col, map: o.map ?? null, transparent: !!o.transparent, side: o.side ?? THREE.FrontSide,
    depthWrite: o.depthWrite ?? true, opacity: o.opacity ?? 1, fog: o.fog ?? true, alphaTest: o.alphaTest ?? 0 });

export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p?: V3, r?: V3) => {
  const x = new THREE.Mesh(g, m);
  if (p) x.position.set(...p);
  if (r) x.rotation.set(...r);
  x.castShadow = x.receiveShadow = false;
  return x;
};
export const box = (w: number, h: number, d: number, m: THREE.Material, p: V3, r?: V3) => mesh(new THREE.BoxGeometry(w, h, d), m, p, r);
export const cyl = (rt: number, rb: number, h: number, m: THREE.Material, p: V3, r?: V3, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, p, r);
/** poutre cylindrique entre deux points */
export const beam = (a: V3, b: V3, r: number, m: THREE.Material, seg = 6) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const x = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  x.position.copy(A).add(B).multiplyScalar(0.5);
  x.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return x;
};
export const noInk = (o: THREE.Object3D) => { o.traverse((c) => c.layers.set(NOINK)); return o; };

/** six-faced solid from 8 corners (0-3 bottom, 4-7 top, same order), flat normals: ailes, empennages, panneaux */
export const hexa = (c: THREE.Vector3[]) => {
  const f = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]];
  const pos: number[] = [], ctr = new THREE.Vector3();
  c.forEach((p) => ctr.add(p)); ctr.multiplyScalar(1 / 8);
  for (const [a, b, cc, d] of f) {
    const n = new THREE.Vector3().subVectors(c[b], c[a]).cross(new THREE.Vector3().subVectors(c[cc], c[a]));
    const fc = c[a].clone().add(c[b]).add(c[cc]).add(c[d]).multiplyScalar(0.25).sub(ctr);
    const ord = n.dot(fc) >= 0 ? [a, b, cc, a, cc, d] : [a, cc, b, a, d, cc];
    for (const i of ord) pos.push(c[i].x, c[i].y, c[i].z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};

/** surface de révolution autour de l'axe X : profil (x, r, yc), angle mesuré depuis +Y vers +Z. uv = (x, angle) */
export const lathe = (prof: [number, number, number][], a0: number, a1: number, segA = 32, dr = 0) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const nx = prof.length, x0 = prof[0][0], x1 = prof[nx - 1][0];
  for (let i = 0; i < nx; i++) {
    const [x, r, yc] = prof[i];
    for (let j = 0; j <= segA; j++) {
      const a = a0 + ((a1 - a0) * j) / segA;
      pos.push(x, yc + (r + dr) * Math.cos(a), (r + dr) * Math.sin(a));
      uv.push((x - x0) / (x1 - x0 || 1), j / segA);
    }
  }
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < segA; j++) {
    const a = i * (segA + 1) + j, b = a + segA + 1;
    if (x1 > x0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// ---------- textures peintes ----------
const TEX = new Map<string, THREE.CanvasTexture>();
export const ctx = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  if (TEX.has(key)) return TEX.get(key)!;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  TEX.set(key, t);
  return t;
};
/** panneau de texte : fond, bordure encrée, texte Montserrat */
export const signTex = (key: string, text: string, o: { w?: number; h?: number; bg?: string; fg?: string; size?: number; border?: string; weight?: number } = {}) =>
  ctx("sign_" + key, o.w ?? 512, o.h ?? 256, (g) => {
    const W = o.w ?? 512, H = o.h ?? 256;
    g.fillStyle = o.bg ?? "#f4f1e8"; g.fillRect(0, 0, W, H);
    g.lineWidth = Math.round(H * 0.06); g.strokeStyle = o.border ?? "#101010"; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth);
    g.fillStyle = o.fg ?? "#101010"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `${o.weight ?? 900} ${Math.round((o.size ?? 0.55) * H)}px Montserrat, sans-serif`;
    g.fillText(text, W / 2, H / 2 + H * 0.03);
  });
export const plane = (w: number, h: number, m: THREE.Material, p: V3, r?: V3) => mesh(new THREE.PlaneGeometry(w, h), m, p, r);

// ---------- cartes de personnages (billboards dessinés au Pen) ----------
export type CardDraw = (p: Pen) => void;
/** une carte qui fait face à la caméra (rotation Y seulement), redessinée quand sa clé change */
export class Card {
  mesh: THREE.Mesh;
  private cv: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private key = "";
  /** texture de tissu retouchée dans Adobe (public/adobe/tissu.png), posée en lumière douce sur les costumes */
  static fabric: HTMLImageElement | null = null;
  private static tmp: HTMLCanvasElement | null = null;
  /** force du tissu (0 = aucun ; 1 pour les personnages) */
  cloth = 0;
  constructor(public w: number, public h: number, private cw = 600, private ch = 1000, private res = 0.8, public upright = true) {
    this.cv = document.createElement("canvas");
    this.cv.width = Math.round(cw * res); this.cv.height = Math.round(ch * res);
    this.g = this.cv.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    const m = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.02, depthWrite: true, side: THREE.DoubleSide, fog: false });
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h / 2, 0); // pivot aux pieds
    this.mesh = new THREE.Mesh(geo, m);
    this.mesh.layers.set(NOINK);
    this.mesh.renderOrder = 2;
  }
  draw(key: string, fn: CardDraw) {
    if (key === this.key) return;
    this.key = key;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    fn(new Pen(g));
    if (this.cloth > 0 && Card.fabric) this.weave();
    this.tex.needsUpdate = true;
  }
  /** lumière douce : le blanc (visages, yeux) et le noir (encre) ne bougent pas, seuls les tons moyens (étoffes) prennent la trame */
  private weave() {
    const W = this.cv.width, H = this.cv.height;
    const t = (Card.tmp ??= document.createElement("canvas"));
    if (t.width !== W || t.height !== H) { t.width = W; t.height = H; }
    const tg = t.getContext("2d")!;
    tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = "source-over"; tg.clearRect(0, 0, W, H);
    const pat = tg.createPattern(Card.fabric!, "repeat")!;
    pat.setTransform(new DOMMatrix().scale(0.6 * this.res));
    tg.fillStyle = pat; tg.fillRect(0, 0, W, H);
    tg.globalCompositeOperation = "destination-in"; tg.drawImage(this.cv, 0, 0);
    const g = this.g;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "soft-light"; g.globalAlpha = Math.min(1, 0.95 * this.cloth);
    g.drawImage(t, 0, 0); g.restore();
  }
  tint(c: THREE.ColorRepresentation) { (this.mesh.material as THREE.MeshBasicMaterial).color.set(c); }
  face(cam: THREE.Camera) {
    if (!this.upright) { this.mesh.quaternion.copy(cam.quaternion); return; }
    const p = this.mesh.getWorldPosition(new THREE.Vector3());
    const c = cam.getWorldPosition(new THREE.Vector3());
    const parentRot = this.mesh.parent ? this.mesh.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    const yaw = Math.atan2(c.x - p.x, c.z - p.z);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.mesh.quaternion.copy(parentRot.invert().multiply(q));
  }
}

// ---------- temps ----------
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const blinkAt = (f: number, seed: number) => { const per = 45 + (seed * 37) % 40, ph = (f + seed * 13) % per; return ph < 4 ? [0.5, 1, 1, 0.5][ph] : 0; };
