// Flat hand-painted backdrop (sky + far harbour) on an open cylinder around the set: distant shore hills, brick
// skyline with steeples, ship masts and funnels, puffy comic clouds; the top fades out into the shader sky.
// Three paintings (noon, night, summer); the material crossfades noon -> night on "You see,".
import * as THREE from "three";
import { ctex, rng } from "./paint";
import { NOINK } from "./ink";
import type { Light } from "./story";

type Pal = { sky0: string; sky1: string; hill: string; hill2: string; city: string; cityHi: string; roof: string; win: string | null; cloud: [string, string, string]; mast: string; stars: boolean; moon: boolean; haze: string };
const PALS: Record<Light, Pal> = {
  day: { sky0: "#a9c9ec", sky1: "#5d97dc", hill: "#7d9ec0", hill2: "#94b2cf", city: "#a8765f", cityHi: "#c58f73", roof: "#6d5a62", win: null, cloud: ["#fbf8f1", "#e1e5f3", "#c3cbe9"], mast: "#5a4a52", stars: false, moon: false, haze: "rgba(200,220,240,0.35)" },
  night: { sky0: "#2a4a86", sky1: "#0d1d4c", hill: "#1d3260", hill2: "#25407a", city: "#24304f", cityHi: "#2e3c62", roof: "#18203a", win: "#ffd36b", cloud: ["#4e68a6", "#34508c", "#22356a"], mast: "#0f1730", stars: true, moon: true, haze: "rgba(60,90,150,0.3)" },
  golden: { sky0: "#ffcf8a", sky1: "#e8967c", hill: "#b07a86", hill2: "#c98f8a", city: "#b9654a", cityHi: "#e08a5c", roof: "#7a4c5a", win: null, cloud: ["#ffd9b0", "#f2a08f", "#a98fc4"], mast: "#5a3a48", stars: false, moon: false, haze: "rgba(255,200,150,0.3)" },
};

const W = 4096, H = 1024;
const INKC = "rgba(30,22,34,0.9)";
const paint = (light: Light) => ctex("backdrop_" + light, W, H, (g, r0) => {
  const P = PALS[light], r = rng(7);
  void r0;
  // sky gradient, transparent at the very top (shader sky continues above)
  const gr = g.createLinearGradient(0, H, 0, 0);
  gr.addColorStop(0, P.sky0); gr.addColorStop(0.55, P.sky1);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (P.stars) for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,240,${0.4 + r() * 0.6})`; const s = 1 + r() * 2.4; g.fillRect(r() * W, r() * H * 0.62, s, s); }
  if (P.moon) { g.fillStyle = "#f5f0d8"; g.beginPath(); g.arc(W * 0.62, H * 0.2, 46, 0, 7); g.fill(); g.fillStyle = P.sky1; g.beginPath(); g.arc(W * 0.62 + 22, H * 0.2 - 10, 40, 0, 7); g.fill(); }
  // comic clouds: stacked circles, lit top / mid / shaded base, thin ink rim
  const cloud = (x: number, y: number, s: number) => {
    const blobs: [number, number, number][] = [];
    for (let i = 0; i < 7; i++) blobs.push([x + (i - 3) * 38 * s + (r() - 0.5) * 20 * s, y - Math.sin((i / 6) * Math.PI) * 42 * s - r() * 14 * s, (34 + r() * 26) * s]);
    g.save(); g.lineWidth = 5; g.strokeStyle = INKC;
    for (const [bx, by, br] of blobs) { g.beginPath(); g.arc(bx, by, br + 2.5, 0, 7); g.stroke(); }
    for (const [i, c] of P.cloud.entries()) {
      g.fillStyle = [P.cloud[2], P.cloud[1], P.cloud[0]][i];
      for (const [bx, by, br] of blobs) { g.beginPath(); g.arc(bx, by - i * 7 * s, br - i * 5 * s, 0, 7); g.fill(); }
      void c;
    }
    g.fillStyle = P.cloud[2]; g.fillRect(x - 150 * s, y, 300 * s, 6 * s);
    g.restore();
  };
  for (let i = 0; i < 16; i++) cloud(((i + r() * 0.6) / 16) * W, H * (0.18 + r() * 0.3), 0.7 + r() * 0.8);
  // far hills (two layers, hazy)
  const hills = (base: number, amp: number, col: string, seed: number) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin(x / 260 + seed) * Math.sin(x / 610 + seed * 2)));
    g.lineTo(W, H); g.closePath(); g.fill();
    g.strokeStyle = INKC; g.lineWidth = 3; g.stroke();
  };
  hills(H * 0.78, 70, P.hill2, 1.3); hills(H * 0.83, 46, P.hill, 4.1);
  // skyline: brick blocks, flat roofs with cornices, chimneys, steeples, lit windows at night
  let x = 0;
  while (x < W) {
    const w = 40 + r() * 90, h = 50 + r() * 110, y = H * 0.9 - h;
    g.fillStyle = r() < 0.5 ? P.city : P.cityHi; g.fillRect(x, y, w, h + 120);
    g.fillStyle = P.roof; g.fillRect(x - 3, y - 6, w + 6, 8);
    if (r() < 0.4) { g.fillStyle = P.roof; g.fillRect(x + w * 0.3, y - 26, 10, 22); }
    if (P.win) for (let wy = y + 12; wy < H * 0.92; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 18) if (r() < 0.35) { g.fillStyle = P.win; g.fillRect(wx, wy, 7, 10); }
    g.strokeStyle = INKC; g.lineWidth = 3; g.strokeRect(x, y, w, h + 120);
    if (r() < 0.07) { // steeple
      const sx = x + w / 2; g.fillStyle = P.cityHi; g.fillRect(sx - 14, y - 90, 28, 90); g.strokeRect(sx - 14, y - 90, 28, 90);
      g.fillStyle = P.roof; g.beginPath(); g.moveTo(sx - 16, y - 90); g.lineTo(sx, y - 190); g.lineTo(sx + 16, y - 90); g.closePath(); g.fill(); g.stroke();
    }
    x += w + (r() < 0.2 ? 30 + r() * 60 : 0);
  }
  // harbour: ships with masts and funnels on the water line
  for (let i = 0; i < 22; i++) {
    const sx = r() * W, sy = H * 0.95, L = 90 + r() * 120;
    g.fillStyle = P.mast; g.strokeStyle = INKC; g.lineWidth = 3;
    g.beginPath(); g.moveTo(sx - L / 2, sy - 22); g.lineTo(sx + L / 2, sy - 22); g.lineTo(sx + L / 2 - 14, sy); g.lineTo(sx - L / 2 + 10, sy); g.closePath(); g.fill(); g.stroke();
    if (r() < 0.5) { g.fillRect(sx - 8, sy - 70, 16, 48); g.strokeRect(sx - 8, sy - 70, 16, 48); }
    else for (const m of [-0.25, 0.2]) { g.fillRect(sx + m * L - 2, sy - 150, 4, 128); g.fillRect(sx + m * L - 26, sy - 110, 52, 3); }
  }
  // haze over the lowest band + water line
  g.fillStyle = P.haze; g.fillRect(0, H * 0.86, W, H * 0.14);
  // top fade to transparent
  g.globalCompositeOperation = "destination-in";
  const fade = g.createLinearGradient(0, 0, 0, H * 0.3); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = fade; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
});

export class Backdrop {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial;
  tex: Record<Light, THREE.Texture>;
  constructor(parent: THREE.Object3D, center: THREE.Vector3, radius = 430, height = 190) {
    this.tex = { day: paint("day"), night: paint("night"), golden: paint("golden") };
    for (const t of Object.values(this.tex)) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(2, 1); }
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tA: { value: this.tex.day }, tB: { value: this.tex.night }, k: { value: 0 }, gain: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv * vec2(2.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform sampler2D tA, tB; uniform float k, gain; varying vec2 vUv; void main(){ vec4 a = texture2D(tA, vUv), b = texture2D(tB, vUv); vec4 c = mix(a, b, k); if (c.a < 0.02) discard; gl_FragColor = vec4(c.rgb * gain, c.a); }",
      side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    });
    const geo = new THREE.CylinderGeometry(radius, radius, height, 96, 1, true);
    geo.translate(0, height / 2 - 6, 0);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.position.copy(center); this.mesh.renderOrder = -0.8; this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  set(base: Light, k: number) {
    const u = this.mat.uniforms;
    if (base === "golden") { u.tA.value = this.tex.golden; u.k.value = 0; }
    else { u.tA.value = this.tex.day; u.tB.value = this.tex.night; u.k.value = k; }
  }
}
