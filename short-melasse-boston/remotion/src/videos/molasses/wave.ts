// The molasses: a radial flood front leaving the burst tank (a grid in polar coordinates around the tank, rebuilt
// every frame from WaveState: front radius R, crest height H, a curling lip, tapered ends) and the sticky pool it
// leaves behind (a flat glossy sheet that stiffens and frosts at night). Dark glossy two-tone Phong so the ink pass
// draws its silhouette and the highlights read as syrup.
import * as THREE from "three";
import { twoTone } from "./shade";
import { ctex } from "./paint";
import { TANK, TANK_R, WaveState } from "./story";

const NT = 96, NP = 15;
const TH0 = -1.55, TH1 = 1.7;
/** crest profile (dr / H forward, y / H): front foot, steep face with a forward-leaning lip, crest, long back slope */
const PROF: [number, number][] = [[0.02, 0], [0.07, 0.22], [0.12, 0.5], [0.16, 0.76], [0.13, 0.93], [0.02, 1.0], [-0.16, 0.97], [-0.4, 0.88],
  [-0.75, 0.74], [-1.15, 0.6], [-1.6, 0.46], [-2.1, 0.34], [-2.7, 0.24], [-3.4, 0.16], [-4.2, 0.1]];

/** painted syrup: dark amber with flowing streaks, glossy highlight ribbons and a caramel crest band (v ~ .3) */
const flowTex = (crest: boolean) => ctex(crest ? "molWave2" : "molPool2", 512, 512, (g, r) => {
  const base = g.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, "#6a300d"); base.addColorStop(crest ? 0.22 : 0.5, crest ? "#a85a1c" : "#5a280b"); base.addColorStop(crest ? 0.4 : 1, crest ? "#6a300d" : "#4e2209"); base.addColorStop(1, "#4a2008");
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) {
    const x = r() * 512, w = 18 + r() * 40, dark = r() < 0.5;
    g.strokeStyle = dark ? "rgba(50,18,6,0.22)" : "rgba(200,120,56,0.25)"; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, -20);
    for (let y = 0; y <= 540; y += 40) g.lineTo(x + Math.sin(y / 90 + i) * 14, y);
    g.stroke();
  }
  for (let i = 0; i < 14; i++) { g.strokeStyle = "rgba(255,226,170,0.8)"; g.lineWidth = 5 + r() * 5; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y + 30, x + 6, y + 70 + r() * 60); g.stroke(); }
});
export const molassesMat = (crest = true) => {
  const t = flowTex(crest); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return twoTone(new THREE.MeshPhongMaterial({ color: "#ffffff", map: t, specular: "#ffd9a0", shininess: 55 }), 0.15);
};

export class Wave {
  mesh: THREE.Mesh; geo: THREE.BufferGeometry; pos: Float32Array;
  pool: THREE.Mesh; poolMat: THREE.MeshPhongMaterial; mat: THREE.MeshPhongMaterial;
  constructor(parent: THREE.Object3D) {
    this.mat = molassesMat() as THREE.MeshPhongMaterial;
    this.mat.side = THREE.DoubleSide;
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array((NT + 1) * NP * 3);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    const idx: number[] = [];
    for (let i = 0; i < NT; i++) for (let j = 0; j < NP - 1; j++) {
      const a = i * NP + j, b = (i + 1) * NP + j, c = (i + 1) * NP + j + 1, d = i * NP + j + 1;
      idx.push(a, d, b, b, d, c);
    }
    this.geo.setIndex(idx);
    const uv = new Float32Array((NT + 1) * NP * 2);
    for (let i = 0; i <= NT; i++) for (let j = 0; j < NP; j++) { uv[(i * NP + j) * 2] = (i / NT) * 6; uv[(i * NP + j) * 2 + 1] = 1 - j / (NP - 1); }
    this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    parent.add(this.mesh);
    // pool: one sheet over the street and the quay with a gentle static swell
    const pg = new THREE.PlaneGeometry(150, 80, 90, 48); pg.rotateX(-Math.PI / 2);
    const p = pg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.06 * Math.sin(x * 0.7 + z * 0.3) + 0.05 * Math.sin(z * 1.1 - x * 0.2)); }
    pg.computeVertexNormals();
    this.poolMat = molassesMat(false) as THREE.MeshPhongMaterial;
    this.poolMat.map!.repeat.set(10, 6);
    this.pool = new THREE.Mesh(pg, this.poolMat);
    this.pool.position.set(15, 0, -22); this.pool.receiveShadow = true;
    parent.add(this.pool);
  }
  update(s: WaveState, t: number) {
    this.mesh.visible = s.on && s.H > 0.05;
    if (this.mesh.visible) {
      const P = this.pos;
      for (let i = 0; i <= NT; i++) {
        const th = TH0 + ((TH1 - TH0) * i) / NT;
        const edge = Math.min(1, (th - TH0) / 0.3) * Math.min(1, (TH1 - th) / 0.3);
        const e = edge * edge * (3 - 2 * edge);
        const ripple = 1 + 0.07 * Math.sin(th * 9 + t * 2.1) + 0.04 * Math.sin(th * 23 - t * 3.3);
        for (let j = 0; j < NP; j++) {
          const [dr, y] = PROF[j];
          const r = Math.max(TANK_R * 0.4, s.R + dr * s.H * (0.6 + 0.4 * e));
          const h = Math.max(s.pool, y * s.H * e * ripple + s.pool * (1 - y));
          const o = (i * NP + j) * 3;
          P[o] = TANK[0] + r * Math.sin(th); P[o + 1] = h; P[o + 2] = TANK[2] + r * Math.cos(th);
        }
      }
      this.geo.attributes.position.needsUpdate = true;
      this.geo.computeVertexNormals();
    }
    this.pool.visible = s.pool > 0.02;
    this.pool.position.y = s.pool - 0.02;
    // frost: the night pool stiffens and whitens a little (lower gloss)
    this.poolMat.color.set("#ffffff").lerp(new THREE.Color("#c8c0e0"), 0.6 * s.frost);
    this.poolMat.shininess = 55 - 40 * s.frost;
  }
}
