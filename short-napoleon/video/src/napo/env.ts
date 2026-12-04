// Ciel, lumières et nuages communs aux décors.
import * as THREE from "three";
import { NOINK } from "./ink";
import { ctx } from "./kit";
import { rng } from "./paint";

export type SkyCfg = { top: string; mid: string; hor: string; low: string; glow: string; sun: [number, number]; sunCol?: string; sunSize?: number };
export const SKY: Record<string, SkyCfg> = {
  dusk: { top: "#060a22", mid: "#232860", hor: "#c96a58", low: "#2c2b58", glow: "#ff9a5a", sun: [200, 4], sunCol: "#ffd9a0", sunSize: 0.9994 },
  day: { top: "#2f5f9e", mid: "#5d8fcb", hor: "#b9cfe6", low: "#8aa1b9", glow: "#fff1d6", sun: [130, 45], sunCol: "#fff6e0", sunSize: 0.9997 },
  golden: { top: "#28306e", mid: "#7a5a9a", hor: "#ffb36b", low: "#6a4f7a", glow: "#ffb070", sun: [180, 6], sunCol: "#ffe2a8", sunSize: 0.9992 },
};

export const sunVec = (az: number, el: number) => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return new THREE.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
};

export const makeSky = (c: SkyCfg) => {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(c.top) }, mid: { value: new THREE.Color(c.mid) }, hor: { value: new THREE.Color(c.hor) },
      low: { value: new THREE.Color(c.low) }, glow: { value: new THREE.Color(c.glow) }, sunCol: { value: new THREE.Color(c.sunCol ?? "#ffffff") },
      sunDir: { value: sunVec(...c.sun) }, sunSize: { value: c.sunSize ?? 0.9995 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top, mid, hor, low, glow, sunCol, sunDir; uniform float sunSize; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = d.y;
        vec3 c = h > 0.0 ? mix(mix(hor, mid, smoothstep(0.0, 0.22, h)), top, smoothstep(0.22, 0.85, h)) : mix(hor, low, smoothstep(0.0, -0.25, h));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        c += glow * (pow(s, 6.0) * 0.55 + pow(s, 40.0) * 0.5) * (1.0 - smoothstep(0.2, 0.7, abs(h)));
        c = mix(c, sunCol * 2.2, smoothstep(sunSize, sunSize + 0.0003, s));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), m);
  sky.layers.set(NOINK);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
};

export const makeLights = (root: THREE.Object3D, o: { sun: THREE.Vector3; sunCol: string; sunI: number; skyCol: string; gndCol: string; hemiI: number; amb?: number }) => {
  const d = new THREE.DirectionalLight(o.sunCol, o.sunI);
  d.position.copy(o.sun.clone().multiplyScalar(100));
  d.target.position.set(0, 0, 0);
  const h = new THREE.HemisphereLight(o.skyCol, o.gndCol, o.hemiI);
  root.add(d, d.target, h);
  if (o.amb) root.add(new THREE.AmbientLight("#ffffff", o.amb));
  return { sun: d, hemi: h };
};

export type CloudPal = { lit: string; mid: string; shade: string };
export const CLOUD_DUSK: CloudPal = { lit: "#ffb98a", mid: "#9f7aaa", shade: "#3f4282" };
export const CLOUD_DAYP: CloudPal = { lit: "#fbf8f1", mid: "#dfe4f2", shade: "#b9c3e3" };
export const CLOUD_GOLDP: CloudPal = { lit: "#ffd2a8", mid: "#f2a08f", shade: "#8f7ab8" };

/** cumulus peint (sprite), pied plat ; pas de contour, comme les nuages des références */
export const cloudSprite = (seed: number, pal: CloudPal) => ctx(`cl_${pal.lit}_${seed}`, 512, 256, (g) => {
  const r = rng(seed * 7919 + 17), W = 512, H = 256, base = 200;
  const n = 6 + Math.floor(r() * 4), lobes: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, rad = (30 + 58 * Math.sin(Math.PI * t) ** 0.8) * (0.75 + 0.4 * r()); lobes.push({ x: 75 + t * 362 + (r() - 0.5) * 30, y: base - rad * (0.35 + 0.3 * r()), r: rad }); }
  for (let i = 0; i < n / 2; i++) { const t = 0.25 + 0.5 * r(), rad = 30 + 25 * r(); lobes.push({ x: 75 + t * 362, y: base - 75 - rad * (0.3 + 0.4 * r()), r: rad }); }
  const layer = (dx: number, dy: number, k: number, col: string, blur: number) => {
    g.save(); g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath();
    for (const l of lobes) { const x = l.x + dx * l.r, y = l.y + dy * l.r; g.moveTo(x + l.r * k, y); g.arc(x, y, l.r * k, 0, Math.PI * 2); }
    g.fill(); g.restore();
  };
  layer(0, 0, 1.0, pal.shade, 3); layer(-0.04, -0.12, 0.9, pal.mid, 4); layer(-0.1, -0.26, 0.72, pal.lit, 5);
  g.globalCompositeOperation = "destination-in";
  const m = g.createLinearGradient(0, base - 9, 0, base + 3);
  m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = m; g.fillRect(0, 0, W, H);
});

/** mer de nuages vue d'en haut : texture répétée de bosses claires sur fond moyen */
export const cloudSeaTex = (pal: CloudPal) => ctx("sea_" + pal.lit, 1024, 1024, (g) => {
  const r = rng(77);
  g.fillStyle = pal.shade; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 110; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 30 + 60 * r();
    const col = k === 0 ? pal.mid : k === 1 ? pal.lit : pal.lit;
    g.save(); g.filter = `blur(${10 - k * 3}px)`; g.fillStyle = col; g.globalAlpha = k === 2 ? 0.5 : 0.9;
    for (const [ox, oy] of [[0, 0], [-1024, 0], [1024, 0], [0, -1024], [0, 1024]]) { g.beginPath(); g.ellipse(x + ox - k * 6, y + oy - k * 8, rad * (1 - k * 0.25), rad * 0.7 * (1 - k * 0.25), 0, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
}, [6, 6]);
