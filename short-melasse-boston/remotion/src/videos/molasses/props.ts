// Props of the molasses short, all built in code: the riveted tank (intact, being painted brown, burst open), the
// elevated railway (spans that bend), the firehouse (crushes), barrels and crates (procedural), the giant
// thermometer, the kitchen (fridge, counter, honey jars), the judge's gavel and the untested water bucket.
// Every surface uses a hand-painted canvas texture and the skill's two-tone material (lam / twoTone).
import * as THREE from "three";
import { ctex, rng, jit, planksHD, stoneHD } from "./paint";
import { lam, boxGeo, V, Batch } from "./build";
import { twoTone } from "./shade";
import { TANK, TANK_R, TANK_H, FIRE, KITCHEN, V3 } from "./story";

const INKL = "rgba(36,22,38,0.9)";

// ---------------- painted textures ----------------
/** riveted steel plates, grey-green, with leak streaks running down the seams */
const tankTex = () => ctex("tankSteel", 2048, 512, (g, r) => {
  g.fillStyle = "#8f9a96"; g.fillRect(0, 0, 2048, 512);
  const cols = 14, rows = 5, pw = 2048 / cols, ph = 512 / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    g.fillStyle = jit(r, "#8f9a96", 0.07, 6, 0.2); g.fillRect(i * pw + 2, j * ph + 2, pw - 4, ph - 4);
  }
  g.strokeStyle = INKL; g.lineWidth = 3;
  for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(0, j * ph); g.lineTo(2048, j * ph); g.stroke(); }
  for (let i = 0; i <= cols; i++) { g.beginPath(); g.moveTo(i * pw, 0); g.lineTo(i * pw, 512); g.stroke(); }
  g.fillStyle = "#4b524f";
  for (let j = 0; j <= rows; j++) for (let x = 6; x < 2048; x += 14) { g.beginPath(); g.arc(x, j * ph + 6, 2.6, 0, 7); g.fill(); }
  for (let i = 0; i <= cols; i++) for (let y = 6; y < 512; y += 14) { g.beginPath(); g.arc(i * pw + 6, y, 2.6, 0, 7); g.fill(); }
  // molasses weeping from the seams
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(r() * cols) * pw + (r() - 0.5) * 6, y0 = Math.floor(r() * rows) * ph, L = 30 + r() * 150;
    g.strokeStyle = "rgba(70,32,10,0.85)"; g.lineWidth = 3 + r() * 4; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (r() - 0.5) * 6, y0 + L); g.stroke();
    g.fillStyle = "rgba(70,32,10,0.9)"; g.beginPath(); g.arc(x, y0 + L, 4, 0, 7); g.fill();
  }
  g.fillStyle = "rgba(255,255,255,0.08)"; for (let i = 0; i < 30; i++) g.fillRect(r() * 2048, r() * 512, 60 + r() * 120, 3);
});
/** the company's brown paint, brushy */
/** brown paint over riveted plates (2 plate rows x 4 plates per tile; tiled 10 x 2.5 around the tank) */
const paintTex = () => ctex("tankBrown2", 1024, 512, (g, r) => {
  g.fillStyle = "#7a4526"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "140,88,52" : "84,46,24"},0.4)`; g.lineWidth = 3 + r() * 7; const y = r() * 512; g.beginPath(); g.moveTo(r() * 1024, y); g.lineTo(r() * 1024, y + (r() - 0.5) * 10); g.stroke(); }
  g.strokeStyle = INKL; g.lineWidth = 4;
  for (const y of [2, 256, 510]) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (const x of [2, 256, 512, 768, 1022]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (const y of [14, 242, 270, 498]) for (let x = 12; x < 1024; x += 24) { g.fillStyle = "#3f2312"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = "#b07a4e"; g.beginPath(); g.arc(x - 2, y - 2, 2, 0, 7); g.fill(); }
  for (const x of [14, 242, 270, 498, 526, 754, 782, 1010]) for (let y = 30; y < 512; y += 24) { g.fillStyle = "#3f2312"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
});
const staveTex = () => ctex("barrel", 512, 256, (g, r) => {
  for (let x = 0; x < 512; x += 32) { g.fillStyle = jit(r, "#b27a45", 0.1, 4, 0.15); g.fillRect(x, 0, 32, 256); g.fillStyle = INKL; g.fillRect(x, 0, 2, 256); }
  for (const y of [24, 70, 186, 232]) { g.fillStyle = "#4a4a52"; g.fillRect(0, y, 512, 14); g.fillStyle = INKL; g.fillRect(0, y, 512, 2); g.fillRect(0, y + 12, 512, 2); }
});
const crateTex = () => ctex("crate", 256, 256, (g, r) => {
  for (let y = 0; y < 256; y += 51) { g.fillStyle = jit(r, "#c99a5c", 0.1, 4, 0.15); g.fillRect(0, y, 256, 51); g.fillStyle = INKL; g.fillRect(0, y, 256, 3); }
  g.strokeStyle = "#8a6034"; g.lineWidth = 22; g.strokeRect(11, 11, 234, 234);
  g.beginPath(); g.moveTo(20, 20); g.lineTo(236, 236); g.stroke();
  g.strokeStyle = INKL; g.lineWidth = 3; g.strokeRect(1, 1, 254, 254); g.strokeRect(22, 22, 212, 212);
  g.fillStyle = "#2d2630"; for (const [x, y] of [[12, 12], [244, 12], [12, 244], [244, 244]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
});
const firehouseTex = () => ctex("firehouse", 1024, 768, (g, r) => {
  g.fillStyle = "#e9d3b4"; g.fillRect(0, 0, 1024, 768);
  for (let y = 0, row = 0; y < 768; y += 16, row++) for (let x = -(row % 2) * 24; x < 1024; x += 48) { g.fillStyle = jit(r, "#b8452f", 0.12, 5, 0.12); g.fillRect(x + 2, y + 2, 44, 12); }
  // two arched engine doors
  for (const cx of [300, 724]) {
    g.fillStyle = "#f1e6cf"; g.beginPath(); g.moveTo(cx - 150, 768); g.lineTo(cx - 150, 430); g.arc(cx, 430, 150, Math.PI, 0); g.lineTo(cx + 150, 768); g.fill();
    g.fillStyle = "#8a2420"; g.beginPath(); g.moveTo(cx - 128, 768); g.lineTo(cx - 128, 440); g.arc(cx, 440, 128, Math.PI, 0); g.lineTo(cx + 128, 768); g.fill();
    g.strokeStyle = INKL; g.lineWidth = 5; g.stroke();
    g.fillStyle = "#cfe6ff"; for (let i = 0; i < 4; i++) g.fillRect(cx - 110 + i * 56, 470, 44, 60);
    g.fillStyle = "#6e1b18"; g.fillRect(cx - 4, 540, 8, 228);
  }
  g.fillStyle = "#f1e6cf"; g.fillRect(250, 60, 524, 120); g.strokeStyle = INKL; g.lineWidth = 6; g.strokeRect(250, 60, 524, 120);
  g.fillStyle = "#8a2420"; g.font = "900 78px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ENGINE 31", 512, 122);
  for (const x of [120, 904]) { g.fillStyle = "#cfe6ff"; g.fillRect(x - 50, 220, 100, 130); g.strokeStyle = INKL; g.lineWidth = 5; g.strokeRect(x - 50, 220, 100, 130); }
});
const thermoTex = () => ctex("thermo", 256, 1024, (g) => {
  g.fillStyle = "#f3e8cf"; g.fillRect(0, 0, 256, 1024);
  g.strokeStyle = "#3a2c34"; g.fillStyle = "#3a2c34"; g.font = "700 34px sans-serif"; g.textAlign = "right"; g.textBaseline = "middle";
  for (let i = 0; i <= 10; i++) { const y = 900 - i * 80; g.lineWidth = 6; g.beginPath(); g.moveTo(150, y); g.lineTo(196, y); g.stroke(); if (i % 2 === 0) g.fillText(`${i * 10}°`, 140, y); }
  g.font = "900 46px sans-serif"; g.textAlign = "center"; g.fillText("°F", 128, 60);
  g.lineWidth = 10; g.strokeRect(5, 5, 246, 1014);
});
const floorTex = () => ctex("kitchenFloor", 512, 512, (g) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#2f3a5a" : "#efe8d8"; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = "rgba(36,22,38,0.5)"; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
});
const wallpaperTex = () => ctex("wallpaper", 512, 512, (g, r) => {
  g.fillStyle = "#f2d995"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "#e9c978"; g.fillRect(x, 0, 24, 512); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(214,90,70,0.55)"; const x = r() * 512, y = r() * 512; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
});
export const newsTex = () => ctex("newspaper", 512, 680, (g, r) => {
  g.fillStyle = "#efe7d2"; g.fillRect(0, 0, 512, 680);
  g.fillStyle = "#1d1820"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.font = "900 54px serif"; g.fillText("THE BOSTON POST", 256, 70);
  g.fillRect(20, 86, 472, 5); g.font = "700 18px serif"; g.fillText("JANUARY 16, 1919 · TWO CENTS", 256, 112); g.fillRect(20, 122, 472, 3);
  g.font = "900 88px sans-serif"; g.fillText("ANARCHISTS!", 256, 220);
  g.font = "800 30px serif"; g.fillText("BOMB BLAMED FOR", 256, 268); g.fillText("MOLASSES TANK", 256, 304);
  for (let c = 0; c < 3; c++) for (let l = 0; l < 22; l++) { g.fillStyle = "rgba(30,24,32,0.55)"; g.fillRect(24 + c * 160, 340 + l * 14, 130 * (0.7 + r() * 0.3), 6); }
  g.strokeStyle = "#1d1820"; g.lineWidth = 6; g.strokeRect(3, 3, 506, 674);
});

// ---------------- builders ----------------
const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, at: V3 = [0, 0, 0], cast = true) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(...at); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
};

/** riveted tank: intact steel shell, the brown paint shell (grows while painted), and the burst version */
export class Tank {
  root = new THREE.Group(); intact: THREE.Group; burst: THREE.Group; paint: THREE.Mesh; private paintGeo: THREE.CylinderGeometry | null = null;
  private steel: THREE.Material; private brown: THREE.Material;
  constructor(parent: THREE.Object3D) {
    this.root.position.set(...TANK);
    this.steel = twoTone(new THREE.MeshPhongMaterial({ map: tankTex(), specular: "#9aa0a0", shininess: 25 }));
    const pt = paintTex(); pt.repeat.set(10, 2.5);
    this.brown = twoTone(new THREE.MeshPhongMaterial({ map: pt, specular: "#6a4a30", shininess: 18 }));
    const t = (this.steel as THREE.MeshPhongMaterial).map!; t.repeat.set(1, 1);
    const roofM = lam("tankRoof", () => ({ color: "#6f7874" }));
    this.intact = new THREE.Group();
    add(this.intact, new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 64, 1, true).translate(0, TANK_H / 2, 0), this.steel);
    add(this.intact, new THREE.ConeGeometry(TANK_R + 0.25, 2.2, 64).translate(0, TANK_H + 1.1, 0), roofM);
    add(this.intact, new THREE.CylinderGeometry(TANK_R + 0.35, TANK_R + 0.35, 0.5, 64).translate(0, 0.25, 0), lam("tankFoot", () => ({ map: stoneHD("copeHD") })));
    this.paint = add(this.intact, new THREE.BufferGeometry(), this.brown);
    this.burst = new THREE.Group();
    const gap = 0.62; // radians each side of the street direction (theta 0 = +z)
    add(this.burst, new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 64, 1, true, gap, Math.PI * 2 - 2 * gap).translate(0, TANK_H / 2, 0), this.brown);
    add(this.burst, new THREE.CylinderGeometry(TANK_R + 0.35, TANK_R + 0.35, 0.5, 64).translate(0, 0.25, 0), lam("tankFoot", () => ({ map: stoneHD("copeHD") })));
    // torn plates lying in front of the gap
    const r = rng(5);
    for (let i = 0; i < 5; i++) {
      const g = new THREE.CylinderGeometry(TANK_R, TANK_R, 4 + r() * 4, 10, 1, true, 0, 0.35 + r() * 0.25);
      const m = add(this.burst, g, this.brown, [(r() - 0.5) * 16, 0.6, TANK_R - 2 + r() * 6]);
      m.rotation.set(Math.PI / 2 - 0.15, r() * 6, (r() - 0.5) * 0.6); m.scale.setScalar(0.35);
    }
    this.root.add(this.intact, this.burst);
    parent.add(this.root);
  }
  /** painted share 0..1 of the street-facing front (the brush sweeps from the ladder side) */
  setPaint(u: number) {
    // a brown band that grows both ways from the painter's ladder (theta -0.38), then wraps the whole tank
    const L = u >= 1 ? Math.PI * 2 : Math.max(0.001, u) * 0.85, th0 = u >= 1 ? 0 : -0.38 - L / 2;
    if (this.paintGeo) this.paintGeo.dispose();
    this.paintGeo = new THREE.CylinderGeometry(TANK_R + 0.03, TANK_R + 0.03, TANK_H - 0.1, 64, 1, true, th0, L).translate(0, TANK_H / 2, 0) as THREE.CylinderGeometry;
    this.paint.geometry = this.paintGeo; this.paint.visible = u > 0;
  }
  state(burst: boolean, paint: number, bulge = 0) {
    this.intact.visible = !burst; this.burst.visible = burst;
    if (!burst) this.setPaint(paint);
    this.intact.scale.set(1 + bulge, 1, 1 + bulge);
  }
  /** world point on the shell at angle th (0 = facing the street) and height y */
  at(th: number, y: number, out = new THREE.Vector3()) { return out.set(TANK[0] + (TANK_R + 0.05) * Math.sin(th), y, TANK[2] + (TANK_R + 0.05) * Math.cos(th)); }
}

/** elevated railway along the street (z = -4): spans of 9 m that can sag and tilt one by one */
export class ElRail {
  spans: THREE.Group[] = [];
  constructor(parent: THREE.Object3D, x0 = 26, x1 = 108, z = -4, yd = 6.2) {
    const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3f4b5a", specular: "#8a8a8a", shininess: 40 }), 0.15);
    const tie = lam("elTie", () => ({ color: "#5b4636" }));
    for (let x = x0; x < x1; x += 9) {
      const g = new THREE.Group(); g.position.set(x + 4.5, 0, z);
      const b = new Batch();
      for (const dz of [-1.35, 1.35]) {
        b.add(boxGeo(V(-4.5, yd - 0.9, dz - 0.22), V(4.5, yd, dz + 0.22)), iron);               // plate girders
        b.add(boxGeo(V(-4.5, yd - 1.0, dz - 0.32), V(4.5, yd - 0.9, dz + 0.32)), iron);
        b.add(boxGeo(V(-4.32, 0, dz - 0.18), V(-3.96, yd - 0.9, dz + 0.18)), iron);             // column
        for (const s of [-1, 1]) b.add(boxGeo(V(-4.6, 0, dz - 0.3), V(-3.7, 0.25, dz + 0.3)), iron);
      }
      b.add(boxGeo(V(-4.32, yd - 1.0, -1.6), V(-3.96, yd - 0.55, 1.6)), iron);                 // cross beam
      b.add(boxGeo(V(-4.5, yd, -1.7), V(4.5, yd + 0.12, 1.7)), tie);                           // deck
      for (const dz of [-0.75, 0.75]) b.add(boxGeo(V(-4.5, yd + 0.12, dz - 0.06), V(4.5, yd + 0.3, dz + 0.06)), iron); // rails
      // lattice diagonals on the girder faces
      for (let k = -4; k < 4.5; k += 1.5) for (const dz of [-1.58, 1.58]) {
        const d = new THREE.BoxGeometry(0.08, 0.95, 0.04); d.rotateZ(0.7 * (Math.floor(k) % 2 ? 1 : -1));
        b.add(d, iron, new THREE.Matrix4().makeTranslation(k + 0.6, yd - 0.45, dz));
      }
      b.build(g);
      parent.add(g); this.spans.push(g);
    }
  }
  /** sag spans whose centre x lies in [xa, xb] by u (0..1) */
  bend(xa: number, xb: number, u: number) {
    for (const s of this.spans) {
      const x = s.position.x, inside = x >= xa && x <= xb;
      const k = inside ? u : 0, side = x < (xa + xb) / 2 ? 1 : -1;
      s.position.y = -1.4 * k; s.rotation.z = side * 0.1 * k; s.rotation.x = 0.05 * k;
    }
  }
}

/** Engine 31 firehouse (brick, two arched doors facing the street) that tilts and sinks when it is crushed */
export class Firehouse {
  g = new THREE.Group();
  constructor(parent: THREE.Object3D) {
    const front = lam("fireFront", () => ({ map: firehouseTex() }));
    const side = lam("fireSide", () => ({ map: (() => { const t = firehouseTex().clone(); t.repeat.set(0.25, 1); t.needsUpdate = true; return t; })() }));
    const roof = lam("fireRoof", () => ({ color: "#4a3a44" }));
    const b = new Batch(), w = 12, h = 9, d = 10;
    b.add(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2)), side);
    const fq = new THREE.PlaneGeometry(w, h); fq.translate(0, h / 2, d / 2 + 0.01);
    b.add(fq, front);
    b.add(boxGeo(V(-w / 2 - 0.3, h, -d / 2 - 0.3), V(w / 2 + 0.3, h + 0.6, d / 2 + 0.3)), roof);
    b.add(boxGeo(V(w / 2 - 3, h + 0.6, -2), V(w / 2 - 1, h + 4.5, 0)), side); // hose tower
    b.build(this.g);
    this.g.position.set(...FIRE);
    parent.add(this.g);
  }
  crush(u: number) { this.g.rotation.x = -0.16 * u; this.g.rotation.z = 0.06 * u; this.g.position.y = -1.8 * u; this.g.scale.y = 1 - 0.12 * u; }
}

/** procedural barrel (lathe with a bulge) and crate (box), placed with seeded variation */
const barrelGeo = (() => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.36 + 0.07 * Math.sin(Math.PI * t), t * 1.0)); } return new THREE.LatheGeometry(pts, 18); })();
export const barrelMat = () => lam("barrel", () => ({ map: staveTex() }));
export const crateMat = () => lam("crate", () => ({ map: crateTex() }));
export const BARREL = barrelGeo;
export const CRATE = new THREE.BoxGeometry(1, 1, 1);
export const cargo = (parent: THREE.Object3D, spots: { at: V3; n: number; seed: number }[]) => {
  const b = new Batch(), bm = barrelMat(), cm = crateMat(), lid = lam("barrelLid", () => ({ color: "#9c6a3c" }));
  for (const s of spots) {
    const r = rng(s.seed);
    for (let i = 0; i < s.n; i++) {
      const x = s.at[0] + (r() - 0.5) * 4, z = s.at[2] + (r() - 0.5) * 3, yaw = r() * 6;
      if (r() < 0.55) {
        const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, s.at[1], z);
        b.add(barrelGeo, bm, m); b.add(new THREE.CircleGeometry(0.36, 18).rotateX(-Math.PI / 2).translate(0, 1.0, 0), lid, m);
        if (r() < 0.3) { const m2 = new THREE.Matrix4().makeRotationY(yaw + 1).setPosition(x, s.at[1] + 1.0, z); b.add(barrelGeo, bm, m2); b.add(new THREE.CircleGeometry(0.36, 18).rotateX(-Math.PI / 2).translate(0, 1.0, 0), lid, m2); }
      } else {
        const sz = 0.8 + r() * 0.5;
        b.add(CRATE, cm, new THREE.Matrix4().compose(V(x, s.at[1] + sz / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V(sz, sz, sz)));
        if (r() < 0.35) b.add(CRATE, cm, new THREE.Matrix4().compose(V(x + 0.1, s.at[1] + sz * 1.45, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + 0.5, 0)), V(sz * 0.9, sz * 0.9, sz * 0.9)));
      }
    }
  }
  b.build(parent);
};

/** giant thermometer (board, glass tube, red column, bulb); level 0..1 */
export class Thermometer {
  g = new THREE.Group(); col: THREE.Mesh;
  constructor(parent: THREE.Object3D, at: V3) {
    add(this.g, new THREE.BoxGeometry(0.7, 3.2, 0.08).translate(0, 1.8, 0), lam("thermoBoard", () => ({ map: thermoTex() })));
    add(this.g, new THREE.CylinderGeometry(0.11, 0.11, 2.7, 16).translate(0.12, 1.9, 0.12), twoTone(new THREE.MeshPhongMaterial({ color: "#d7eef7", specular: "#ffffff", shininess: 90 })));
    add(this.g, new THREE.SphereGeometry(0.24, 20, 14).translate(0.12, 0.45, 0.12), lam("thermoRed", () => ({ color: "#d5302c" })));
    this.col = add(this.g, new THREE.CylinderGeometry(0.075, 0.075, 1, 12).translate(0, 0.5, 0), lam("thermoRed", () => ({ color: "#d5302c" })), [0.12, 0.55, 0.12]);
    this.g.position.set(...at);
    parent.add(this.g);
  }
  set(level: number, pop: number) { this.col.scale.y = 0.1 + 2.4 * level; this.g.scale.setScalar(Math.max(0.001, pop)); this.g.visible = pop > 0.001; }
}

/** kitchen mini-set: checker floor, wallpaper, counter, fridge with a hinged door, two honey jars */
export class Kitchen {
  g = new THREE.Group(); door: THREE.Group; warmJar: THREE.Group; stream: THREE.Mesh;
  constructor(parent: THREE.Object3D) {
    const [kx, , kz] = KITCHEN, b = new Batch();
    const fl = new THREE.PlaneGeometry(14, 12); fl.rotateX(-Math.PI / 2);
    const flm = lam("kfloor", () => ({ map: (() => { const t = floorTex().clone(); t.repeat.set(3.5, 3); t.needsUpdate = true; return t; })() }));
    b.add(fl, flm, new THREE.Matrix4().makeTranslation(kx, 0, kz));
    const wall = new THREE.PlaneGeometry(14, 4); wall.translate(0, 2, 0);
    const wm = lam("kwall", () => ({ map: (() => { const t = wallpaperTex().clone(); t.repeat.set(4, 1.2); t.needsUpdate = true; return t; })() }));
    b.add(wall, wm, new THREE.Matrix4().makeTranslation(kx, 0, kz - 3.6));
    b.add(wall.clone().rotateY(Math.PI / 2), wm, new THREE.Matrix4().makeTranslation(kx - 3.2, 0, kz));
    const counter = lam("kcounter", () => ({ color: "#4d7aa8" })), top = lam("ktop", () => ({ map: planksHD() }));
    b.add(boxGeo(V(kx + 0.3, 0, kz - 3.6), V(kx + 3.6, 0.9, kz - 2.95)), counter);
    b.add(boxGeo(V(kx + 0.25, 0.9, kz - 3.62), V(kx + 3.65, 0.98, kz - 2.9)), top);
    const fridgeM = twoTone(new THREE.MeshPhongMaterial({ color: "#e8f0f2", specular: "#ffffff", shininess: 60 }));
    b.add(boxGeo(V(kx - 1.6, 0, kz - 3.5), V(kx - 0.6, 1.95, kz - 2.75)), fridgeM);                 // fridge body
    b.add(boxGeo(V(kx - 1.55, 0.05, kz - 2.75), V(kx - 0.65, 1.9, kz - 2.72)), lam("fridgeIn", () => ({ color: "#cfe3ea" })));
    b.build(this.g);
    // door hinged on the left edge
    this.door = new THREE.Group(); this.door.position.set(kx - 1.6, 0, kz - 2.72);
    add(this.door, new THREE.BoxGeometry(1.0, 1.85, 0.08).translate(0.5, 1.0, 0.04), fridgeM);
    add(this.door, new THREE.BoxGeometry(0.06, 0.5, 0.08).translate(0.88, 1.2, 0.12), lam("handle", () => ({ color: "#9aa3ad" })));
    this.g.add(this.door);
    // honey: cold jar inside the fridge (stiff), warm jar on the counter (pouring)
    const honey = twoTone(new THREE.MeshPhongMaterial({ color: "#e09a1e", specular: "#fff0c0", shininess: 80 }));
    const jar = (at: V3) => { const j = new THREE.Group(); add(j, new THREE.CylinderGeometry(0.16, 0.16, 0.34, 20).translate(0, 0.17, 0), honey); add(j, new THREE.CylinderGeometry(0.17, 0.17, 0.06, 20).translate(0, 0.37, 0), lam("lid", () => ({ color: "#c8323a" }))); j.position.set(...at); this.g.add(j); return j; };
    jar([kx - 1.1, 1.15, kz - 3.1]);
    this.g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.6).translate(kx - 1.1, 1.13, kz - 3.1), lam("shelf", () => ({ color: "#ffffff" }))));
    this.warmJar = jar([kx + 1.6, 0.98, kz - 3.2]);
    this.stream = add(this.g, new THREE.CylinderGeometry(0.03, 0.05, 1, 10).translate(0, -0.5, 0), honey, [kx + 1.9, 1.3, kz - 3.2]);
    add(this.g, new THREE.CylinderGeometry(0.28, 0.2, 0.14, 20).translate(kx + 2.3, 1.05, kz - 3.15), lam("bowl", () => ({ color: "#f2f2f2" })));
    parent.add(this.g);
  }
  set(open: number, pour: number) {
    this.door.rotation.y = -1.9 * open;
    this.warmJar.rotation.z = -1.1 * pour; this.warmJar.position.x = KITCHEN[0] + 1.6 + 0.25 * pour; this.warmJar.position.y = 0.98 + 0.3 * pour;
    this.stream.visible = pour > 0.6; this.stream.scale.y = 0.3 + 0.12 * Math.max(0, pour - 0.6) * 10; this.stream.position.x = KITCHEN[0] + 2.25;
  }
}

/** judge's gavel over a sound block, and the bucket nobody filled */
export class Court {
  g = new THREE.Group(); gavel: THREE.Group; bucket: THREE.Group;
  constructor(parent: THREE.Object3D, at: V3, bucketAt: V3) {
    const wood = lam("gavel", () => ({ color: "#6d3d22" }));
    add(this.g, new THREE.CylinderGeometry(0.32, 0.34, 0.12, 24).translate(at[0], at[1] + 0.06, at[2]), wood);
    this.gavel = new THREE.Group(); this.gavel.position.set(at[0] + 0.55, at[1] + 0.12, at[2]);
    add(this.gavel, new THREE.CylinderGeometry(0.04, 0.05, 0.9, 10).rotateZ(Math.PI / 2).translate(0.15, 0.32, 0), wood);
    add(this.gavel, new THREE.CylinderGeometry(0.15, 0.15, 0.42, 18).translate(-0.35, 0.32, 0), wood);
    this.g.add(this.gavel);
    this.bucket = new THREE.Group(); this.bucket.position.set(...bucketAt);
    const tin = twoTone(new THREE.MeshPhongMaterial({ color: "#9aa3ad", specular: "#ffffff", shininess: 50, side: THREE.DoubleSide }));
    add(this.bucket, new THREE.CylinderGeometry(0.32, 0.25, 0.5, 20, 1, true).translate(0, 0.25, 0), tin);
    add(this.bucket, new THREE.CircleGeometry(0.25, 20).rotateX(-Math.PI / 2).translate(0, 0.02, 0), tin);
    add(this.bucket, new THREE.CircleGeometry(0.3, 20).rotateX(-Math.PI / 2).translate(0, 0.42, 0), lam("water", () => ({ color: "#5aa9d6" })));
    add(this.bucket, new THREE.TorusGeometry(0.32, 0.015, 6, 20, Math.PI).translate(0, 0.5, 0), tin);
    this.g.add(this.bucket);
    parent.add(this.g);
  }
  /** strike: 0 raised .. 1 down */
  strike(u: number) { this.gavel.rotation.z = 0.9 * (1 - u); }
}
