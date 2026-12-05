// Décors du short « L'homme qui a vendu la tour Eiffel ». Chaque décor = un groupe + update(f, caméra) qui pose tout
// pour l'image f. La tour et le Champ-de-Mars (crépuscule, puis coucher de soleil) ; Paris en 1925 (la terrasse du café,
// le boulevard, le poste de police, la place de la Concorde et l'hôtel de Crillon) ; le salon doré du Crillon (miroir,
// bureau, grande table, coin aux rideaux) ; le pont du paquebot devant la statue de la Liberté ; Alcatraz la nuit.
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, beam, Card, blinkAt, smooth, clamp01, lerp, V3 } from "./kit";
import { makeSky, makeLights, sunVec, cloudSprite, CLOUD_DUSK, CLOUD_GOLDP, CLOUD_DAYP, SkyCfg, CloudPal } from "./env";
import { drawChar, LUSTIG, LUSTIG_NU, LUSTIG_PRISON, POISSON, dealer, MEFIANT, CHAUFFEUR, SERGENT, painter, passant, puff, Pose } from "./cast";
import { Outfit, INK, heightFrac } from "./toon";
import * as A from "./art";
import { T, BOUNDS as B, FLASH_AT, carZ, CAR_X, fleeX, runX } from "./story";
import { rng, planksHD, rep, stoneHD, cobbleHD, roofHD, facadeHD } from "./paint";
import { imgTex } from "./images";
import { buildTower, buildCar, buildLiberty, tree, lamp, streetClock, TW } from "./build";

export type SetObj = { root: THREE.Group; fog?: THREE.Fog; update: (f: number, cam: THREE.PerspectiveCamera) => void };

// ---------- petits outils ----------
/** hauteur de carte pour une taille réelle (sommet du crâne) en mètres */
const hOf = (o: Outfit, m: number, seed: number) => m / heightFrac(o, seed);
const card = (root: THREE.Object3D, h: number, p: V3) => { const c = new Card(0.62 * h, h); c.cloth = 1; c.mesh.position.set(...p); root.add(c.mesh); return c; };
const pose = (c: Card, o: Outfit, s: Pose, cam: THREE.Camera) => { c.draw(JSON.stringify([o, s]), (p) => drawChar(p, o, s)); c.face(cam); };
const fxCard = (root: THREE.Object3D, size: number) => { const c = new Card(size, size, 600, 600, 0.45, false); c.mesh.visible = false; root.add(c.mesh); return c; };
const showPuff = (c: Card, t: number, p: V3, col: string, cam: THREE.Camera, drift: V3 = [0, 1, 0]) => {
  c.mesh.visible = t >= 0 && t < 1; if (!c.mesh.visible) return;
  c.draw("p" + col + Math.round(t * 24), (pp) => puff(pp, t, col));
  c.mesh.position.set(p[0] + drift[0] * t, p[1] + drift[1] * t, p[2] + drift[2] * t); c.face(cam);
};
const talk = (f: number, a: number, b: number) => f >= a && f < b && Math.floor(f / 4) % 2 === 0;
/** pop élastique 0 -> 1 (léger dépassement), d images */
const pop = (f: number, at: number, d = 7) => { const t = clamp01((f - at) / d); return t <= 0 ? 0 : 1 + 0.35 * Math.sin(t * Math.PI) * (1 - t); };
const between = (f: number, a: number, b: number) => f >= a && f < b;
const noiseTex = (key: string, base: string, rp: number, dark = 0.16, light = 0.16, n = 1600) => ctx("noise_" + key, 512, 512, (g) => {
  const r = rng(key.length * 17 + 3); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,40,50,${dark})` : `rgba(255,255,255,${light})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
}, [rp, rp]);
const sky = (root: THREE.Object3D, cfg: SkyCfg) => { const s = makeSky(cfg); root.add(s); return s; };
const clouds = (root: THREE.Object3D, n: number, pal: CloudPal, seed: number, y0: number, spread: number, arc: [number, number] = [0, Math.PI * 2]) => {
  const g = new THREE.Group(), r = rng(seed); root.add(g);
  for (let i = 0; i < n; i++) {
    const w = 60 + 110 * r(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: cloudSprite(1 + (i % 9), pal), transparent: true, depthWrite: false, fog: false }));
    const a = lerp(arc[0], arc[1], r()), d = spread * (0.6 + 0.4 * r());
    m.position.set(Math.sin(a) * d, y0 + 120 * r(), Math.cos(a) * d); m.lookAt(0, m.position.y, 0); m.layers.set(NOINK); g.add(m);
  }
  return g;
};
const glow = (k: number, col = "#fff2c8") => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) });
/** panneau plat (canevas) qui fait toujours face à la caméra */
const sprite = (root: THREE.Object3D, tex: THREE.Texture, w: number, h: number, p: V3) => {
  const m = plane(w, h, flat("#ffffff", { map: tex, transparent: true, depthWrite: true, alphaTest: 0.35, fog: false }), p); m.layers.set(NOINK); m.renderOrder = 4; root.add(m); return m;
};
const faceCam = (m: THREE.Object3D, cam: THREE.Camera) => m.quaternion.copy(cam.quaternion);
/** plan dont le bord gauche est à l'origine (révélation de gauche à droite : scale.x + repeat.x) */
const leftPlane = (w: number, h: number, m: THREE.Material) => { const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2, 0, 0); return new THREE.Mesh(g, m); };
const reveal = (m: THREE.Mesh, k: number) => {
  const kk = Math.max(0.001, clamp01(k)); m.scale.x = kk; m.visible = k > 0;
  const map = (m.material as THREE.MeshBasicMaterial).map; if (map) { map.repeat.x = kk; }
};
const pts = (n: number, seed: number, box3: [V3, V3], size: number, col = "#ffffff") => {
  const r = rng(seed), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = lerp(box3[0][k], box3[1][k], r());
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size, sizeAttenuation: false, fog: false })); p.layers.set(NOINK); return p;
};
const gullTex = () => ctx("gull", 128, 64, (g) => {
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 12;
  g.beginPath(); g.moveTo(8, 22); g.quadraticCurveTo(36, 8, 64, 36); g.quadraticCurveTo(92, 8, 120, 22); g.stroke();
  g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.stroke();
});
/** crêtes de vagues peintes sur fond transparent, motif répétable */
const waveTex = () => ctx("waves", 512, 512, (g) => {
  const r = rng(77); g.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = r() * 512, w = 14 + 22 * r(), sag = w * 0.35, lw = 2 + 2 * r();
    for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      g.save(); g.translate(x + dx, y + dy);
      g.strokeStyle = "rgba(20,30,70,0.35)"; g.lineWidth = lw * 0.9; g.beginPath(); g.moveTo(-w / 2, lw * 1.6); g.quadraticCurveTo(0, lw * 1.6 - sag * 2, w / 2, lw * 1.6); g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = lw; g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(0, -sag * 2, w / 2, 0); g.stroke();
      g.restore();
    }
  }
}, [1, 1]);
const seaPlane = (root: THREE.Object3D, col: string, y: number, w: number, d: number, z: number, rp: number, lit = false, op = 0.8) => {
  root.add(mesh(new THREE.PlaneGeometry(w, d), lit ? toon(col) : flat(col), [0, y, z], [-Math.PI / 2, 0, 0]));
  const m = mesh(new THREE.PlaneGeometry(w, d), flat("#ffffff", { map: rep(waveTex(), rp, (rp * d) / w), transparent: true, depthWrite: false, opacity: op }), [0, y + 0.02, z], [-Math.PI / 2, 0, 0]);
  m.layers.set(NOINK); root.add(m); return m;
};
/** texte « qui saute » (encré, sans fond) */
const popTex = (key: string, t: string, fill = "#ffc21f", w = 1024, h = 300) => ctx("pop_" + key, w, h, (g) => { g.clearRect(0, 0, w, h); A.inked(g, t, w / 2, h / 2, h * 0.62, fill, A.INK2, 0.18); });
/** façade haussmannienne : plan texturé (pierre crème, persiennes gris-bleu), toit de zinc en retrait */
const HAUSS = { wall: "#e7dcc4", shutter: "#5d6878" };
const facadeRow = (root: THREE.Object3D, key: string, x0: number, x1: number, z: number, ry: number, h = 19, roof = true) => {
  const w = Math.abs(x1 - x0), cx = (x0 + x1) / 2, tile = 12;
  const tex = rep(facadeHD(key, tile, h, { ...HAUSS, door: true }), w / tile, 1);
  const p = plane(w, h, toon("#ffffff", { map: tex }), [0, h / 2, 0]);
  const g = new THREE.Group(); g.position.set(ry === 0 || Math.abs(ry) === Math.PI ? cx : z, 0, ry === 0 || Math.abs(ry) === Math.PI ? z : cx); g.rotation.y = ry; g.add(p);
  g.add(box(w, 0.35, 0.6, toon("#d8ccb2"), [0, h - 0.2, 0.2]), box(w, 0.25, 0.9, toon("#c9bea6"), [0, 7.3, 0.35]));
  if (roof) { const rf = mesh(new THREE.BoxGeometry(w, 4, 5), toon("#ffffff", { map: rep(roofHD("#7a8296", true), w / 6, 1) }), [0, h + 2, -2.6]); rf.rotation.x = 0; g.add(rf); }
  // quelques fenêtres allumées (le soir)
  const r = rng(key.length * 13 + Math.round(w));
  for (let i = 0; i < Math.round(w / 5); i++) { const wx = -w / 2 + 1.6 + r() * (w - 3.2), wy = 8.6 + Math.floor(r() * 4) * 2.75; if (r() < 0.45) { const m = plane(0.9, 1.5, glow(1.05, "#ffcf80"), [wx, wy, 0.04]); m.layers.set(NOINK); g.add(m); } }
  root.add(g); return g;
};

// =====================================================================================================
// 1. La tour Eiffel et le Champ-de-Mars (crépuscule ; gold = coucher de soleil de la fin)
// =====================================================================================================
const SIGN: V3 = [48, 3.2, TW(3.2) + 0.32];
export const tourSet = (gold = false): SetObj => {
  const root = new THREE.Group();
  sky(root, gold ? { top: "#24306e", mid: "#7a5c9a", hor: "#ffb06a", low: "#5a4a6a", glow: "#ffb070", sun: [252, 6], sunCol: "#ffe2a8", sunSize: 0.9992 }
    : { top: "#14204e", mid: "#43508e", hor: "#e8a27e", low: "#30365a", glow: "#ff9e6a", sun: [205, 3], sunCol: "#ffd9a0", sunSize: 0.9994 });
  makeLights(root, gold ? { sun: sunVec(252, 12), sunCol: "#ffc890", sunI: 1.9, skyCol: "#a08ac0", gndCol: "#5a4030", hemiI: 1.15, amb: 0.12 }
    : { sun: sunVec(205, 16), sunCol: "#ffc89a", sunI: 1.6, skyCol: "#8a9ad0", gndCol: "#4a3a3a", hemiI: 1.15, amb: 0.12 });
  clouds(root, 18, gold ? CLOUD_GOLDP : CLOUD_DUSK, 41, 160, 1100);
  // sol : sable du Champ-de-Mars, pelouses bordées de haies, allées
  root.add(mesh(new THREE.PlaneGeometry(4000, 4000), toon("#ffffff", { map: noiseTex("sable", "#cdb994", 400, 0.12, 0.12) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const lawn = toon("#ffffff", { map: noiseTex("herbe", "#5d8a48", 30, 0.18, 0.1) }), hedge = toon("#3f6a3a");
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const z0 = 100 + k * 110, x0 = s * 34;
    root.add(mesh(new THREE.PlaneGeometry(40, 95), lawn, [x0, 0.03, z0 + 47], [-Math.PI / 2, 0, 0]));
    root.add(box(40, 0.6, 0.5, hedge, [x0, 0.3, z0]), box(40, 0.6, 0.5, hedge, [x0, 0.3, z0 + 95]));
  }
  for (const s of [-1, 1]) for (let z = 92; z < 760; z += 17) { const t = tree(Math.round(z * 3 + s), 10 + (z % 3)); t.position.set(s * (62 + (z % 2) * 6), 0, z); root.add(t); }
  for (const s of [-1, 1]) for (let z = 84; z < 330; z += 24) { const l = lamp(1.25); l.position.set(s * 10, 0, z); root.add(l); }
  // Paris tout autour : immeubles le long des avenues, toits de zinc
  const r = rng(5);
  for (const s of [-1, 1]) for (let z = -260; z < 900; z += 46) {
    const h = 18 + 6 * r(), w = 40;
    const b = box(18, h, w, toon("#ffffff", { map: rep(facadeHD("cdm", 12, 20, { ...HAUSS }), 3, 1) }), [s * 128, h / 2, z]); root.add(b);
    root.add(box(18.5, 3, w, toon("#7a8296"), [s * 128, h + 1.5, z]));
  }
  for (let x = -300; x <= 300; x += 50) { const h = 20 + 8 * r(); root.add(box(46, h, 20, toon("#ffffff", { map: rep(facadeHD("cdm", 12, 20, { ...HAUSS }), 4, 1) }), [x, h / 2, -330 - 40 * r()])); }
  // la tour
  root.add(buildTower());
  // l'écriteau « VENDUE ! » cloué sur le pied (+x, +z)
  const sign = new THREE.Group(); sign.position.set(...SIGN); sign.rotation.x = -0.42; root.add(sign);
  const signP = new THREE.Group(); signP.position.set(-1.1, 0.43, 0); sign.add(signP); // pivot = clou en haut à gauche
  const signM = plane(2.3, 0.9, toon("#ffffff", { map: imgTex("vendue", () => ctx("vendue", 1024, 400, A.vendue)), transparent: true, alphaTest: 0.3 }), [1.15, -0.45, 0.02]); signP.add(signM);
  // personnages
  const lustig = card(root, hOf(LUSTIG, 1.78, 3), [-0.75, 0, 76.2]);
  const poisson = card(root, hOf(POISSON, 1.68, 5), [0.95, 0, 74.6]);
  const pass = [0, 1, 2, 3].map((i) => card(root, hOf(passant(i), [1.75, 1.62, 1.7, 1.64][i], 20 + i), [[-9, -7.6, 8.5, 10.2][i], 0, [64, 63.2, 66, 65.2][i]]));
  // les peintres suspendus (planche + cordes) devant la face du pied
  const PT: V3[] = [[45.4, 19, TW(19) + 1.2], [51.2, 26, TW(26) + 1.2], [47.6, 34, TW(34) + 1.2]];
  const painters = PT.map((p, i) => {
    const c = card(root, hOf(painter(i), 1.72, 30 + i), p);
    root.add(box(0.8, 0.07, 0.32, toon("#8a6a44"), [p[0], p[1] - 0.05, p[2]]));
    for (const s of [-1, 1]) root.add(beam([p[0] + s * 0.38, p[1], p[2]], [p[0] + s * 0.1, p[1] + 12, TW(p[1] + 12) + 0.6], 0.025, toon("#d8c8a0"), 4));
    root.add(cyl(0.14, 0.11, 0.24, toon("#c8c4bc"), [p[0] + 0.5, p[1] + 0.07, p[2] + 0.05], undefined, 10));
    return c;
  });
  // pièces qui tombent (« coûte une fortune »)
  const coinM = toon("#f0c040", { emissive: "#6a4a10", ei: 0.25 }), coins = Array.from({ length: 22 }, () => { const c = cyl(0.28, 0.28, 0.05, coinM, [0, -10, 0], undefined, 16); root.add(c); return c; });
  const cr = rng(9), coinP = coins.map(() => [43 + 10 * cr(), 30 + 16 * cr(), 1 + 2.5 * cr(), cr() * 6, 0.18 + 0.12 * cr()]);
  // la limousine (plan 8) et Poisson assis à l'arrière
  const car = buildCar("#5a1e2a", "#c9a24a"); root.add(car);
  const poissonCar = card(car, hOf(POISSON, 1.68, 5) * 0.97, [0.38, 0.62, 1.15]);
  const chauffeur = card(car, hOf(CHAUFFEUR, 1.72, 7) * 0.97, [0.38, 0.62, -0.7]);
  const dream = sprite(root, imgTex("reveCamion", () => ctx("reveCamion", 1024, 1024, A.reveCamion)), 0.52, 0.52, [0, 0, 0]);
  const fog = new THREE.Fog(gold ? "#c89a8a" : "#5a5a86", 220, 1600);
  return {
    root, fog,
    update: (f, cam) => {
      const end = f >= B.s16;
      // ---- l'écriteau ----
      const fall = end ? clamp01((f - 1662) / 12) : 0;
      signP.rotation.z = fall > 0 ? -Math.min(1.25, 1.6 * fall * fall) : f < 6 ? 0.06 * Math.sin(f * 2.2) * (1 - f / 6) : 0;
      sign.position.y = SIGN[1] - (fall > 0.55 ? (2.75 * (fall - 0.55)) / 0.45 : 0);
      sign.rotation.x = fall > 0.55 ? lerp(-0.42, -1.45, (fall - 0.55) / 0.45) : -0.42;
      // ---- Lustig ----
      lustig.mesh.visible = between(f, B.s2, B.s3) || end;
      if (end) {
        lustig.mesh.position.set(47.2, 0, 67.0);
        pose(lustig, LUSTIG, { expr: f >= T.aurais - 2 ? "wink" : "sneer", blink: blinkAt(f, 3), seed: 3, item: ["notes", 1], headTilt: f >= T.aurais ? -5 : 0, look: f >= T.toi2 ? 0 : -1 }, cam);
      } else {
        lustig.mesh.position.set(-0.75, 0, 76.2);
        pose(lustig, LUSTIG, { expr: f >= T.vendu ? "sneer" : "smile", blink: blinkAt(f, 3), seed: 3, item: ["notes", Math.floor(f / 5) % 3], look: 1, headTilt: f >= 100 ? -4 : 0 }, cam);
      }
      // ---- Poisson ----
      poisson.mesh.visible = between(f, B.s2, B.s3) || between(f, B.s9, B.s10);
      if (f < B.s3) {
        const hide = clamp01((f - 140) / 8);
        const s: Pose = f < 101 ? { expr: "dream", hold: "sheet", headTilt: -8, look: -1 }
          : hide <= 0 ? { expr: "nervous", hold: "sheet", sweat: clamp01((f - 101) / 40), look: 0 } : { expr: "nervous", hide, blush: 1 };
        pose(poisson, POISSON, { blink: blinkAt(f, 5), seed: 5, ...s }, cam);
      } else if (f < B.s10) {
        const turned = f >= T.comment - 4;
        pose(poisson, POISSON, { expr: turned ? "suspicious" : "dream", blink: blinkAt(f, 5), seed: 5, facing: turned ? 0 : 1, look: turned ? 0 : -1, headTilt: turned ? 6 : -8,
          quest: turned ? Math.min(1, pop(f, T.comment, 8)) : 0 }, cam);
      }
      pass.forEach((c, i) => { c.mesh.visible = between(f, B.s2, B.s3); if (!c.mesh.visible) return;
        c.mesh.position.x = [-9, -7.6, 8.5, 10.2][i] + (i < 2 ? 1 : -1) * 0.025 * (f - B.s2);
        pose(c, passant(i), { expr: i % 2 ? "smile" : "neutral", mode: "stroll", phase: f * 0.045 + i * 0.3, seed: 20 + i, blink: blinkAt(f, 20 + i), facing: i < 2 ? 1 : -1 }, cam); });
      // ---- peintres ----
      painters.forEach((c, i) => { c.mesh.visible = between(f, B.s4, B.s5);
        if (c.mesh.visible) pose(c, painter(i), { expr: i === 1 ? "grin" : "neutral", seed: 30 + i, item: ["brush", Math.floor(f / 3 + i) % 4], blink: blinkAt(f, 30 + i), mode: "sit" }, cam); });
      coins.forEach((c, i) => { const [x, y0, dz, ph, t0] = coinP[i], t = (f - T.coute + 4 - i * 2.2) / 30; c.visible = between(f, B.s4, B.s5) && t > 0 && t < 1.6;
        if (!c.visible) return; const y = y0 + 2 - 22 * t * t; c.position.set(x, y, TW(Math.max(0, y)) + dz); c.rotation.set(ph + f * 0.3, 0, ph + f * 0.21); void t0; });
      // ---- la limousine ----
      car.visible = between(f, B.s8, B.s9);
      if (car.visible) {
        car.position.set(CAR_X, f < B.s8b ? 0.02 * Math.sin(f * 1.3) : 0, carZ(f));
        pose(poissonCar, POISSON, { expr: "dream", mode: "sit", blink: blinkAt(f, 5), seed: 5, headTilt: -6, look: 1 }, cam);
        pose(chauffeur, CHAUFFEUR, { expr: "neutral", mode: "sit", seed: 7, blink: blinkAt(f, 7) }, cam);
      }
      const dk = between(f, T.reve - 2, B.s9) ? pop(f, T.reve - 2, 8) : 0;
      dream.visible = dk > 0;
      if (dream.visible) { dream.position.set(CAR_X + 1.55, 2.27 + 0.02 * Math.sin(f * 0.15), carZ(f) + 1.32); dream.scale.setScalar(dk); faceCam(dream, cam); }
    },
  };
};

// =====================================================================================================
// 2. Paris en 1925 : la terrasse du café, le boulevard, le poste de police (x = -21), la Concorde et le Crillon (x = 400)
// =====================================================================================================
const CX = 400; // place de la Concorde
export const parisSet = (): SetObj => {
  const root = new THREE.Group();
  sky(root, { top: "#121c48", mid: "#3a4886", hor: "#dc9a80", low: "#2a2e4e", glow: "#ff9a6a", sun: [212, 2], sunCol: "#ffd0a0", sunSize: 0.9994 });
  makeLights(root, { sun: sunVec(212, 14), sunCol: "#ffc08a", sunI: 1.25, skyCol: "#8a98d0", gndCol: "#4a3a40", hemiI: 1.25, amb: 0.14 });
  clouds(root, 16, CLOUD_DUSK, 23, 160, 1100);
  // sol : chaussée pavée, trottoirs, bordures
  root.add(mesh(new THREE.PlaneGeometry(4000, 4000), toon("#ffffff", { map: noiseTex("terre", "#a89c86", 300) }), [0, -0.02, 0], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(240, 12), toon("#ffffff", { map: rep(cobbleHD(), 60, 3) }), [0, 0, 6], [-Math.PI / 2, 0, 0]));
  const pave = toon("#ffffff", { map: rep(stoneHD("trottoir", ["#c8c0b0", "#bcb4a4", "#d0c8b8", "#b4ac9c"], "#8a8274"), 60, 2) });
  root.add(box(240, 0.16, 6, pave, [0, 0.08, -3]), box(240, 0.16, 6, pave, [0, 0.08, 15]));
  root.add(mesh(new THREE.PlaneGeometry(8, 700), toon("#ffffff", { map: rep(cobbleHD(), 2, 175) }), [10.5, 0, -356], [-Math.PI / 2, 0, 0]));
  // façades
  facadeRow(root, "sud1", -120, -26, -6, 0); facadeRow(root, "sud2", -16, -3, -6, 0); facadeRow(root, "sud3", 14.5, 120, -6, 0);
  facadeRow(root, "nord", -120, 120, 18, Math.PI);
  facadeRow(root, "rueG", -6, -150, 6.5, Math.PI / 2); facadeRow(root, "rueD", -6, -150, 14.5, -Math.PI / 2);
  // l'immeuble du café (x -3 -> 6,5) : étages + rez-de-chaussée en bois sombre, vitrines éclairées, store rayé
  const cafeUp = plane(9.5, 11.5, toon("#ffffff", { map: facadeHD("cafeUp", 9.5, 11.5, { ...HAUSS }) }), [1.75, 7.45 + 5.75 - 1.2, -6]); root.add(cafeUp);
  root.add(box(9.5, 4.2, 12, toon("#e7dcc4"), [1.75, 21.9 - 2.1, -12]), mesh(new THREE.BoxGeometry(9.5, 4, 5), toon("#ffffff", { map: rep(roofHD("#7a8296", true), 1.6, 1) }), [1.75, 21, -8.6]));
  const wood = toon("#3a1e18"), goldM = toon("#d8b04a");
  root.add(box(9.5, 3.8, 0.3, wood, [1.75, 1.9, -6.1]));
  for (const x of [-1.6, 1.0, 3.6]) { const w = plane(2.2, 2.4, glow(1.15, "#ffc878"), [x, 1.6, -5.94]); w.layers.set(NOINK); root.add(w); root.add(box(2.36, 0.08, 0.1, goldM, [x, 2.84, -5.9])); }
  root.add(plane(1.2, 2.6, toon("#5a2a1e"), [5.6, 1.3, -5.93]));
  root.add(plane(6.2, 0.75, toon("#ffffff", { map: imgTex("cafe", () => ctx("cafe", 1024, 256, A.cafe)) }), [1.6, 4.2, -5.92]));
  const stripes = ctx("stripes", 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4efe2" : "#b8323a"; g.fillRect(i * 32, 0, 32, 64); } }, [12, 1]);
  const awn = plane(9.4, 2.9, toon("#ffffff", { map: stripes, side: THREE.DoubleSide }), [1.75, 3.25, -4.75], [-1.12, 0, 0]); root.add(awn);
  root.add(plane(9.4, 0.4, toon("#ffffff", { map: rep(stripes, 1, 1), side: THREE.DoubleSide }), [1.75, 2.55, -3.45]));
  // terrasse : guéridons, chaises
  const table = (x: number, z: number) => {
    root.add(cyl(0.36, 0.36, 0.04, toon("#e8e2d2"), [x, 0.76, z], undefined, 20), cyl(0.04, 0.05, 0.74, toon("#2a2a30"), [x, 0.38, z], undefined, 8), cyl(0.22, 0.22, 0.03, toon("#2a2a30"), [x, 0.02, z], undefined, 12));
    root.add(cyl(0.035, 0.03, 0.1, toon("#f4f1e8"), [x + 0.12, 0.83, z + 0.08], undefined, 8), cyl(0.04, 0.04, 0.02, toon("#c9a24a"), [x - 0.1, 0.79, z - 0.05], undefined, 10));
  };
  const chair = (x: number, z: number) => { const c = toon("#8a5a34"); root.add(box(0.42, 0.04, 0.42, c, [x, 0.46, z]), box(0.42, 0.42, 0.04, c, [x, 0.7, z - 0.2])); for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) root.add(cyl(0.02, 0.02, 0.46, c, [x + dx, 0.23, z + dz], undefined, 6)); };
  table(7.6, -2.3); chair(7.6, -3.1); table(0.9, -2.5); chair(0.9, -3.1); chair(1.5, -2.0); table(-1.9, -2.2); chair(-1.9, -2.85);
  // le journal de Lustig
  const paper = plane(0.52, 0.71, toon("#ffffff", { map: imgTex("journal", () => ctx("journal", 1024, 1400, A.journal)), side: THREE.DoubleSide }), [0, 0, 0]); root.add(paper);
  // réverbères, horloge de rue, poteau « AUTRICHE »
  for (const x of [-48, -33, 8.5, 26, 44]) { const l = lamp(1.35); l.position.set(x, 0.16, -0.5); root.add(l); }
  for (const x of [-40, -20, 0, 20, 40]) { const l = lamp(1.35); l.position.set(x, 0.16, 12.6); root.add(l); }
  const clk = streetClock(ctx("horloge", 512, 512, A.horloge)); clk.g.position.set(-5.6, 0.16, 13.2); clk.g.rotation.y = 2.55; root.add(clk.g);
  const post = new THREE.Group(); post.position.set(-18, 0.16, 11.7); post.rotation.y = 1.7; root.add(post);
  post.add(cyl(0.06, 0.07, 3.0, toon("#e8e2d2"), [0, 1.5, 0], undefined, 8));
  post.add(plane(1.9, 0.56, toon("#ffffff", { map: ctx("autriche", 1024, 300, A.autriche), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), [0.75, 2.6, 0.08]));
  // le poste de police (x -26 -> -16)
  root.add(plane(10, 19, toon("#ffffff", { map: facadeHD("police", 10, 19, { wall: "#ddd2bc", shutter: "#4a5466", door: true }) }), [-21, 9.5, -6]));
  root.add(box(10, 3, 5, toon("#7a8296"), [-21, 20.5, -8.6]));
  root.add(box(2.0, 2.9, 0.2, toon("#2a2430"), [-21.5, 1.45, -5.95]), box(2.4, 0.3, 0.4, toon("#c9bea6"), [-21.5, 3.05, -5.85]));
  root.add(plane(2.2, 0.64, toon("#ffffff", { map: ctx("police", 1024, 300, A.police) }), [-21.5, 3.65, -5.82]));
  const lantern = box(0.42, 0.55, 0.42, glow(1.6, "#5a8aff"), [-21.5, 4.6, -5.55]); lantern.layers.set(NOINK); root.add(lantern, box(0.5, 0.08, 0.5, toon("#1c1c24"), [-21.5, 4.9, -5.55]), beam([-21.5, 4.9, -5.9], [-21.5, 4.9, -5.55], 0.03, toon("#1c1c24")));
  const flagT = ctx("tricolore", 256, 170, (g) => { ["#2a4a9a", "#f6f3ea", "#d42f2f"].forEach((c, i) => { g.fillStyle = c; g.fillRect((i * 256) / 3, 0, 256 / 3 + 1, 170); }); });
  root.add(beam([-19.6, 4.0, -6], [-18.6, 5.4, -5.0], 0.03, toon("#c9a24a")));
  const flag = mesh(new THREE.PlaneGeometry(1.1, 0.72, 12, 3), toon("#ffffff", { map: flagT, side: THREE.DoubleSide }), [-18.1, 5.0, -4.95]); root.add(flag);
  const flagPos = (flag.geometry as THREE.BufferGeometry).attributes.position as THREE.BufferAttribute, flag0 = Float32Array.from(flagPos.array as Float32Array);
  // la tour au bout de la rue
  const tower = buildTower(); tower.position.set(10.5, 0, -700); root.add(tower);
  // ---------- place de la Concorde ----------
  root.add(mesh(new THREE.PlaneGeometry(220, 200), toon("#ffffff", { map: rep(cobbleHD(), 55, 50) }), [CX, 0.01, -20], [-Math.PI / 2, 0, 0]));
  const granite = toon("#c9b2a0"), glyph = ctx("glyph", 128, 1024, (g) => { g.fillStyle = "#d4baa6"; g.fillRect(0, 0, 128, 1024); const r = rng(3); g.fillStyle = "rgba(90,50,40,0.55)"; for (let y = 20; y < 1000; y += 26) { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) g.fillRect(34 + r() * 50, y, 8 + r() * 14, 12 + r() * 6); } });
  root.add(box(4.6, 1.2, 4.6, toon("#8a8a90"), [CX, 0.6, 0]), box(3.6, 4.4, 3.6, toon("#b8b0a4"), [CX, 3.4, 0]));
  const shaft = cyl(1.2 * Math.SQRT2 * 0.72, 1.75 * Math.SQRT2 * 0.72, 21, toon("#ffffff", { map: glyph }), [CX, 16.1, 0], [0, Math.PI / 4, 0], 4); root.add(shaft);
  root.add(cyl(0.01, 1.2 * Math.SQRT2 * 0.72, 2, toon("#e8c45a", { emissive: "#6a4a10", ei: 0.3 }), [CX, 27.6, 0], [0, Math.PI / 4, 0], 4));
  void granite;
  for (const s of [-1, 1]) { // fontaines
    root.add(cyl(7, 7.4, 0.9, toon("#b8b0a4"), [CX + s * 42, 0.45, 2], undefined, 28), cyl(6.5, 6.5, 0.1, toon("#5a86b8"), [CX + s * 42, 0.85, 2], undefined, 28));
    root.add(cyl(0.6, 0.9, 3.2, toon("#5a6a5a"), [CX + s * 42, 2.2, 2], undefined, 12), cyl(2.6, 1.0, 0.5, toon("#5a6a5a"), [CX + s * 42, 3.9, 2], undefined, 20), cyl(0.3, 0.4, 2, toon("#5a6a5a"), [CX + s * 42, 5, 2], undefined, 10));
  }
  for (const [x, z] of [[-20, 14], [20, 14], [-24, -30], [24, -30], [-12, -60], [12, -60]]) { const l = lamp(1.4, 5.5); l.position.set(CX + x, 0, z); root.add(l); }
  // l'hôtel de Crillon (façade de Gabriel : arcades au rez-de-chaussée, colonnade, balustrade)
  const stone = toon("#ffffff", { map: rep(stoneHD("crillon", ["#e6dccb", "#ddd2c0", "#ebe2d2", "#d6cab8"], "#b8ac98"), 12, 3) });
  root.add(box(130, 22, 14, stone, [CX, 11, -98]));
  const arch = ctx("arcade", 256, 256, (g) => { g.fillStyle = "#e0d5c2"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#2a2430"; g.beginPath(); g.moveTo(48, 256); g.lineTo(48, 110); g.arc(128, 110, 80, Math.PI, 0); g.lineTo(208, 256); g.fill(); g.strokeStyle = "rgba(120,100,80,0.5)"; g.lineWidth = 4; for (let y = 30; y < 256; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } }, [26, 1]);
  root.add(plane(130, 6.4, toon("#ffffff", { map: arch }), [CX, 3.2, -90.9]));
  for (let i = 0; i < 12; i++) { const x = CX - 26 + i * 4.73; root.add(cyl(0.55, 0.62, 9, toon("#ece3d2"), [x, 11.4, -89.6], undefined, 14), box(1.4, 0.5, 1.4, toon("#e0d6c4"), [x, 16.1, -89.6]), box(1.4, 0.5, 1.4, toon("#e0d6c4"), [x, 6.9, -89.6])); }
  for (let i = 0; i < 11; i++) { const x = CX - 23.6 + i * 4.73; const w = plane(1.6, 3.0, i % 3 === 1 ? glow(1.1, "#ffcf80") : toon("#3a3442"), [x, 10.6, -90.95]); if (i % 3 === 1) w.layers.set(NOINK); root.add(w); root.add(plane(1.4, 1.4, toon("#3a3442"), [x, 14.4, -90.95])); }
  root.add(box(60, 1.8, 2.2, toon("#e6dccb"), [CX, 17.2, -89.8]), box(130, 1.4, 1.2, toon("#e6dccb"), [CX, 22.4, -90.4]));
  for (let i = 0; i < 60; i++) root.add(cyl(0.12, 0.16, 0.9, toon("#e6dccb"), [CX - 64 + i * 2.17, 23.5, -90.4], undefined, 8));
  for (const s of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-9, 0); tri.lineTo(9, 0); tri.lineTo(0, 3.4); tri.closePath(); const pe = mesh(new THREE.ExtrudeGeometry(tri, { depth: 1.6, bevelEnabled: false }), toon("#e6dccb"), [CX + s * 37, 18.1, -91]); root.add(pe); }
  root.add(plane(9, 1.55, toon("#ffffff", { map: imgTex("crillon", () => ctx("crillon", 1400, 240, A.crillon)) }), [CX, 5.6, -90.6]));
  const door = plane(3.2, 4.4, glow(1.3, "#ffd08a"), [CX, 2.2, -90.85]); door.layers.set(NOINK); root.add(door);
  const parked = buildCar("#1e1c26", "#2a3a5a"); parked.position.set(CX - 9, 0, -80); parked.rotation.y = -Math.PI / 2; root.add(parked);
  // personnages
  const lustig = card(root, hOf(LUSTIG, 1.78, 3), [7.6, 0.15, -3.05]);
  const patrons = [0, 1].map((i) => card(root, hOf(passant(i + 1), [1.62, 1.72][i], 40 + i), [[0.9, -1.9][i], 0, [-3.15, -2.9][i]]));
  const pass = [0, 1, 2].map((i) => card(root, hOf(passant(i + 3), [1.7, 1.64, 1.76][i], 50 + i), [[-8, 12, -14][i], 0, [-1.2, -0.8, 15][i]]));
  const poisson = card(root, hOf(POISSON, 1.68, 5), [-17.5, 0, 3.5]);
  const sergent = card(root, hOf(SERGENT, 1.76, 11), [-10.4, 0, -2.4]);
  const runner = card(root, hOf(LUSTIG, 1.78, 3), [0, 0, -0.9]);
  const dealers = [0, 1, 2].map((i) => card(root, hOf(dealer(i), [1.7, 1.78, 1.66][i], 60 + i), [CX - 3 + i * 3, 0, -80]));
  // la limousine de la fuite + Lustig qui salue + le chauffeur
  const car = buildCar("#5a1e2a", "#c9a24a"); car.rotation.y = Math.PI / 2; root.add(car);
  const lustigCar = card(car, hOf(LUSTIG, 1.78, 3) * 0.97, [-0.45, 0.62, 1.1]);
  const chauffeur = card(car, hOf(CHAUFFEUR, 1.72, 7) * 0.97, [0.38, 0.62, -0.7]);
  const fog = new THREE.Fog("#565a88", 90, 1400);
  return {
    root, fog,
    update: (f, cam) => {
      for (let i = 0; i < flagPos.count; i++) { const x = flag0[i * 3]; flagPos.setZ(i, 0.07 * Math.sin(x * 6 + f * 0.25) * (0.55 - x)); }
      flagPos.needsUpdate = true;
      // ---- terrasse (plan 3) ----
      const terr = between(f, B.s3 - 6, B.s4);
      lustig.mesh.visible = terr; paper.visible = terr;
      if (terr) {
        // journal levé (visage caché) -> baissé (le clin d'œil) -> relevé vers nous (la une)
        const down = smooth((f - 200) / 12) * (1 - smooth((f - 272) / 14));
        paper.position.set(7.6, lerp(1.08, 0.81, down), lerp(-2.72, -2.4, down)); paper.rotation.set(lerp(0, -1.45, down), 0, 0);
        pose(lustig, LUSTIG, { expr: f >= T.lustig - 3 && f < T.lustig + 16 ? "wink" : down > 0.5 ? "sneer" : "neutral", mode: "sit", hold: "grip", seed: 3, blink: blinkAt(f, 3), look: 0 }, cam);
      }
      patrons.forEach((c, i) => { c.mesh.visible = terr; if (terr) pose(c, passant(i + 1), { expr: i ? "smile" : "neutral", mode: "sit", seed: 40 + i, blink: blinkAt(f, 40 + i), facing: i ? 1 : -1 }, cam); });
      pass.forEach((c, i) => { c.mesh.visible = terr || between(f, B.s13 - 6, B.s14); if (!c.mesh.visible) return;
        c.mesh.position.x = [-8, 12, -14][i] + [0.03, -0.03, 0.025][i] * (f % 400);
        pose(c, passant(i + 3), { mode: "stroll", phase: f * 0.045 + i * 0.4, seed: 50 + i, blink: blinkAt(f, 50 + i), facing: [1, -1, 1][i] as 1 | -1, expr: "neutral" }, cam); });
      // ---- la fuite (plan 12b) ----
      const flee = between(f, B.s12b, B.s13);
      car.visible = flee; clk.hh.rotation.z = 0; clk.mm.rotation.z = 0;
      const hr = smooth((f - T.heure) / (T.tard + 2 - T.heure));
      clk.mm.rotation.z = -Math.PI * 2 * hr - Math.PI / 2 * 0; clk.hh.rotation.z = -Math.PI / 2 - (Math.PI / 6) * hr;
      if (flee) {
        car.position.set(fleeX(f), 0, 4.2);
        pose(lustigCar, LUSTIG, { expr: f >= T.lustig3 - 2 ? "grin" : "sneer", mode: "sit", seed: 3, blink: blinkAt(f, 3), wave: f >= T.lustig3 - 2 ? Math.floor(f / 4) % 2 : undefined, item: f < T.lustig3 - 2 ? ["envelope", 1] : null }, cam);
        pose(chauffeur, CHAUFFEUR, { expr: "neutral", mode: "sit", seed: 7, blink: blinkAt(f, 7) }, cam);
      }
      // ---- le poste de police (plan 13) ----
      const pol = between(f, B.s13 - 6, B.s14);
      poisson.mesh.visible = pol;
      if (pol) {
        const walk = clamp01((f - (B.s13 - 6)) / 30), back = clamp01((f - T.plainte2) / 18);
        const x = lerp(-17.5, -21.0, smooth(walk)), z = lerp(3.2, -3.0, smooth(walk)) + 2.4 * back;
        poisson.mesh.position.set(x, 0, z);
        const hide = clamp01((f - T.jamais + 4) / 8);
        const moving = walk < 1 || back > 0;
        pose(poisson, POISSON, { expr: f >= T.honte - 2 ? "nervous" : "neutral", blink: blinkAt(f, 5), seed: 5, mode: moving ? "stroll" : "stand", phase: f * 0.06,
          blush: clamp01((f - T.honte + 2) / 10), sweat: f >= T.honte ? clamp01((f - T.honte) / 30) : -1, hide, facing: back > 0 ? 0 : -1, look: back > 0 ? 0 : -1 }, cam);
      }
      // ---- le sergent de ville siffle, Lustig détale (plan 14c) ----
      const run = between(f, B.s14c, B.s14d);
      sergent.mesh.visible = run; runner.mesh.visible = run;
      if (run) {
        pose(sergent, SERGENT, { expr: "stern", whistle: true, seed: 11, blink: blinkAt(f, 11), facing: -1, fume: f >= T.file ? 0.4 : 0, t: f }, cam);
        runner.mesh.position.set(runX(f), 0, -0.9);
        pose(runner, LUSTIG, { expr: "shock", mode: "stroll", phase: f * 0.16, seed: 3, item: ["case", 1], facing: -1, sweat: clamp01((f - B.s14c) / 20) }, cam);
      }
      // ---- la Concorde (plan 6) ----
      const conc = between(f, B.s6, B.s7);
      dealers.forEach((c, i) => { c.mesh.visible = conc; if (!conc) return;
        const t = clamp01((f - 472 - i * 5) / 52); c.mesh.position.set(CX - 1.15 + i * 1.15, 0, lerp(-74, -86.5, t));
        pose(c, dealer(i), { expr: i === 0 ? "grin" : "neutral", mode: t < 1 ? "stroll" : "stand", phase: f * 0.05 + i, seed: 60 + i, blink: blinkAt(f, 60 + i), cigar: i === 0, t: f }, cam); });
    },
  };
};

// =====================================================================================================
// 3. Le salon doré de l'hôtel de Crillon (boiseries, lustre, grande table ; coin miroir, bureau ; coin aux rideaux)
// =====================================================================================================
const boiserie = () => ctx("boiserie", 512, 512, (g) => {
  g.fillStyle = "#efe3c8"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#d4ac4c"; g.lineWidth = 10; g.strokeRect(40, 40, 432, 300); g.strokeRect(40, 380, 432, 110);
  g.lineWidth = 4; g.strokeStyle = "#b8903a"; g.strokeRect(58, 58, 396, 264);
  g.fillStyle = "#d4ac4c"; for (const [x, y] of [[40, 40], [472, 40], [40, 340], [472, 340]]) { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
  g.fillStyle = "rgba(200,170,110,0.18)"; for (let i = 0; i < 40; i++) g.fillRect(70, 70 + i * 6.4, 372, 2);
}, [1, 1]);
export const salonSet = (): SetObj => {
  const root = new THREE.Group();
  const lights = makeLights(root, { sun: sunVec(40, 55), sunCol: "#ffe2b0", sunI: 1.55, skyCol: "#f6e2c0", gndCol: "#5a3a2a", hemiI: 1.15, amb: 0.2 });
  const WALL = toon("#ffffff", { map: rep(boiserie(), 5, 1.9) }), WALLS = toon("#ffffff", { map: rep(boiserie(), 4.2, 1.9) });
  const RH = 4.6;
  root.add(plane(12, RH, WALL, [0, RH / 2, -5]), plane(12, RH, WALL, [0, RH / 2, 5], [0, Math.PI, 0]));
  root.add(plane(10, RH, WALLS, [-6, RH / 2, 0], [0, Math.PI / 2, 0]), plane(10, RH, WALLS, [6, RH / 2, 0], [0, -Math.PI / 2, 0]));
  root.add(mesh(new THREE.PlaneGeometry(12, 10), toon("#ffffff", { map: rep(planksHD(), 4, 3.4) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(12, 10), toon("#f2e8d2"), [0, RH, 0], [Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(6.4, 3.4), toon("#7a2430"), [-0.4, 0.01, 0], [-Math.PI / 2, 0, 0]), mesh(new THREE.PlaneGeometry(6.0, 3.0), toon("#a83a40"), [-0.4, 0.015, 0], [-Math.PI / 2, 0, 0]));
  const goldM = toon("#d8b04a"), cream = toon("#efe3c8");
  for (const [w, p, r] of [[12, [0, RH - 0.15, -4.9], 0], [12, [0, RH - 0.15, 4.9], Math.PI], [10, [-5.9, RH - 0.15, 0], Math.PI / 2], [10, [5.9, RH - 0.15, 0], -Math.PI / 2]] as [number, V3, number][]) {
    root.add(box(w, 0.3, 0.2, goldM, p, [0, r, 0]), box(w, 0.25, 0.12, cream, [p[0], 0.12, p[2]], [0, r, 0]));
  }
  // fenêtres (ciel du soir), rideaux de velours : sur le mur du fond (z = -5) et le mur de face (z = +5)
  const winT = ctx("winSky", 128, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#2a3878"); gr.addColorStop(0.7, "#c88a90"); gr.addColorStop(1, "#ffb88a"); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); g.fillStyle = "#ffffff"; for (let i = 0; i < 4; i++) { g.fillRect(0, i * 64 - 3, 128, 6); } g.fillRect(61, 0, 6, 256); });
  const curt = toon("#8a1f2a"), curtD = toon("#6a1620");
  const curtains: THREE.Group[] = [];
  for (const [wx, wz] of [[-1.6, -1], [3.6, -1], [-1.6, 1]] as [number, number][]) {
    const g0 = new THREE.Group(); g0.position.set(wx, 0, wz * 5); g0.rotation.y = wz > 0 ? Math.PI : 0; root.add(g0);
    const w = plane(1.8, 3.0, flat("#ffffff", { map: winT }), [0, 2.2, 0.03]); w.layers.set(NOINK); g0.add(w);
    g0.add(box(2.1, 0.12, 0.12, goldM, [0, 3.75, 0.1]), box(2.0, 0.1, 0.25, cream, [0, 0.68, 0.12]), box(2.6, 0.3, 0.3, goldM, [0, 3.98, 0.25]));
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 1.05, 0, 0.25); g0.add(g); curtains.push(g); g.userData.s = s; g.userData.nook = wx > 0;
      for (let i = 0; i < 4; i++) g.add(cyl(0.11, 0.15, 3.9, i % 2 ? curtD : curt, [-s * i * 0.17, 1.95, (i % 2) * 0.06], undefined, 10));
    }
  }
  // au bout de la salle (mur x = -6, derrière Lustig) : cheminée de marbre, grand miroir doré
  root.add(box(0.5, 1.15, 1.9, toon("#e8e2da"), [-5.75, 0.58, 0]), box(0.3, 0.7, 1.0, toon("#2a1e1e"), [-5.6, 0.4, 0]), box(0.6, 0.1, 2.1, toon("#e8e2da"), [-5.72, 1.2, 0]));
  root.add(box(0.08, 2.1, 1.7, goldM, [-5.93, 2.45, 0]));
  const mirT = ctx("miroir", 128, 256, (g) => { const gr = g.createLinearGradient(0, 0, 128, 256); gr.addColorStop(0, "#c8d4dc"); gr.addColorStop(0.5, "#8a9aa8"); gr.addColorStop(1, "#b8c4cc"); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 10; g.beginPath(); g.moveTo(20, 80); g.lineTo(70, 30); g.moveTo(30, 120); g.lineTo(100, 50); g.stroke(); });
  root.add(plane(1.5, 1.9, flat("#ffffff", { map: mirT }), [-5.88, 2.45, 0], [0, Math.PI / 2, 0]));
  for (const z of [-0.75, 0.75]) root.add(cyl(0.04, 0.05, 0.3, goldM, [-5.7, 1.4, z], undefined, 8));
  // lustre
  const chand = new THREE.Group(); chand.position.set(-0.4, 3.6, 0); root.add(chand);
  chand.add(mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 24), goldM, [0, 0, 0], [Math.PI / 2, 0, 0]), cyl(0.03, 0.03, 0.9, goldM, [0, 0.5, 0], undefined, 6), mesh(new THREE.SphereGeometry(0.16, 12, 8), goldM, [0, -0.1, 0]));
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = mesh(new THREE.SphereGeometry(0.07, 10, 8), glow(2.2, "#ffe0a0"), [Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62]); b.layers.set(NOINK); chand.add(b); bulbs.push(b); chand.add(cyl(0.012, 0.012, 0.3, toon("#f2f4f8"), [Math.cos(a) * 0.5, -0.2, Math.sin(a) * 0.5], undefined, 4)); }
  for (const [x, z, r] of [[-3.5, -4.88, 0], [1.5, -4.88, 0], [-3.5, 4.88, Math.PI], [1.5, 4.88, Math.PI]] as [number, number, number][]) { // appliques
    root.add(box(0.12, 0.4, 0.12, goldM, [x, 2.3, z], [0, r, 0]));
    const b = mesh(new THREE.SphereGeometry(0.08, 10, 8), glow(2.0, "#ffe0a0"), [x, 2.55, z + (z < 0 ? 0.15 : -0.15)]); b.layers.set(NOINK); root.add(b); bulbs.push(b);
  }
  // la grande table (dans l'axe de la caméra), les chaises, cendriers, bougies
  const maho = toon("#5a2e1e"), uph = toon("#a83a40");
  root.add(box(4.4, 0.08, 1.4, maho, [-0.4, 0.76, 0]), box(4.5, 0.05, 1.5, goldM, [-0.4, 0.7, 0]));
  for (const x of [-2.4, -0.4, 1.6]) for (const z of [-0.6, 0.6]) root.add(cyl(0.05, 0.035, 0.72, maho, [x, 0.36, z], undefined, 8));
  const chairAt = (x: number, z: number, ry: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
    g.add(box(0.5, 0.1, 0.48, uph, [0, 0.47, 0]), box(0.5, 0.62, 0.06, uph, [0, 0.86, -0.24]), box(0.56, 0.06, 0.08, goldM, [0, 1.18, -0.24]));
    for (const [dx, dz] of [[-0.21, -0.2], [0.21, -0.2], [-0.21, 0.2], [0.21, 0.2]]) g.add(cyl(0.025, 0.02, 0.44, goldM, [dx, 0.22, dz], undefined, 6)); };
  const SEATS: [number, number][] = [[0.9, 1.08], [0.2, -1.08], [-0.6, 1.08], [-1.3, -1.08], [1.5, -1.08]]; // 4 ferrailleurs + Poisson (le plus proche, à droite)
  for (const [x, z] of SEATS) chairAt(x, z * 1.2, z > 0 ? Math.PI : 0);
  root.add(cyl(0.11, 0.08, 0.04, toon("#c8d4dc"), [0.6, 0.82, 0.35], undefined, 14), cyl(0.11, 0.08, 0.04, toon("#c8d4dc"), [-1.0, 0.82, -0.4], undefined, 14));
  for (const [x, z] of [[-1.9, 0.45], [1.2, -0.45]]) root.add(cyl(0.05, 0.05, 0.24, toon("#f4f1e8"), [x, 0.92, z], undefined, 8), cyl(0.06, 0.08, 0.06, goldM, [x, 0.8, z], undefined, 8));
  // le plan de démontage qui se déroule sur la table (texte lisible depuis la caméra en plongée, le haut vers Lustig)
  const planG = new THREE.Group(); planG.position.set(-0.75, 0.805, 0); planG.rotation.y = Math.PI / 2; root.add(planG);
  const planM = leftPlane(1.36, 1.0, flat("#ffffff", { map: imgTex("plan", () => ctx("plan", 1400, 1024, A.plan)) })); planM.rotation.x = -Math.PI / 2; planM.position.set(-0.68, 0, 0); planG.add(planM);
  const roll = cyl(0.045, 0.045, 1.0, toon("#e8e2d2"), [0, 0, 0], [0, 0, Math.PI / 2], 10); root.add(roll);
  // la balance géante dans le coin (un mini tour Eiffel sur le plateau, le cadran en haut), face à la caméra
  const scale = new THREE.Group(); scale.position.set(-4.3, 0, 1.75); scale.rotation.y = Math.PI / 2; root.add(scale);
  scale.add(box(1.7, 0.22, 1.2, toon("#3a3a44"), [0, 0.11, 0]), box(1.8, 0.06, 1.3, goldM, [0, 0.25, 0]), cyl(0.14, 0.18, 2.1, toon("#3a3a44"), [-1.0, 1.1, 0], undefined, 10));
  const mini = buildTower(); mini.scale.setScalar(0.0055); mini.position.set(0.15, 0.28, 0); scale.add(mini);
  const dial = new THREE.Group(); dial.position.set(-1.0, 2.75, 0.1); scale.add(dial);
  dial.add(plane(1.5, 1.5, flat("#ffffff", { map: ctx("cadran", 1024, 1024, A.cadran), transparent: true }), [0, 0, 0]));
  const needle = new THREE.Group(); needle.position.z = 0.02; dial.add(needle);
  needle.add(box(0.035, 0.6, 0.01, toon("#c8282e"), [0, 0.27, 0]), cyl(0.06, 0.06, 0.03, toon(INK), [0, 0, 0.01], [Math.PI / 2, 0, 0], 12));
  const p7000 = sprite(root, popTex("7000", "7 000 t !"), 1.5, 0.44, [-4.2, 3.75, 2.5]);
  // le bureau de Lustig (la lettre à en-tête, le tampon)
  root.add(box(1.5, 0.06, 0.85, maho, [-5.0, 0.76, 3.0]), box(1.4, 0.7, 0.75, maho, [-5.0, 0.38, 3.0]));
  const letter = plane(0.42, 0.575, toon("#ffffff", { map: imgTex("entete", () => ctx("entete", 1024, 1400, A.entete)) }), [-5.0, 0.792, 3.02], [-Math.PI / 2, 0, 0]); root.add(letter);
  const SEAL: V3 = [-4.9, 0.796, 2.98];
  const seal = plane(0.17, 0.17, flat("#ffffff", { map: ctx("sceau", 512, 512, A.sceau), transparent: true, depthWrite: false }), SEAL, [-Math.PI / 2, 0, 0.3]); seal.layers.set(NOINK); root.add(seal);
  const stampT = new THREE.Group(); root.add(stampT);
  stampT.add(box(0.1, 0.03, 0.08, toon("#2a2430"), [0, 0.015, 0]), cyl(0.018, 0.022, 0.07, toon("#6a4428"), [0, 0.065, 0], undefined, 8), mesh(new THREE.SphereGeometry(0.03, 10, 8), toon("#6a4428"), [0, 0.11, 0]));
  root.add(cyl(0.04, 0.05, 0.07, toon("#1c1c24"), [-5.45, 0.83, 3.25], undefined, 10), beam([-5.45, 0.86, 3.25], [-5.35, 1.02, 3.1], 0.008, toon("#e8e2d2")));
  // le miroir « vu de dedans » (plan 5) : un cadre doré ovale collé devant la caméra
  const ring = plane(0.34, 0.6, flat("#ffffff", { map: ctx("cadreMiroir", 512, 900, (g) => {
    g.clearRect(0, 0, 512, 900); g.fillStyle = "#c9a24a"; g.fillRect(0, 0, 512, 900);
    g.globalCompositeOperation = "destination-out"; g.beginPath(); g.ellipse(256, 450, 196, 360, 0, 0, 7); g.fill(); g.globalCompositeOperation = "source-over";
    g.lineWidth = 26; g.strokeStyle = "#8a6a2a"; g.beginPath(); g.ellipse(256, 450, 208, 372, 0, 0, 7); g.stroke();
    g.lineWidth = 10; g.strokeStyle = "#f2d880"; g.beginPath(); g.ellipse(256, 450, 232, 396, 0, 0, 7); g.stroke();
    g.fillStyle = "rgba(200,220,255,0.10)"; g.beginPath(); g.ellipse(256, 450, 196, 360, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 18; g.beginPath(); g.moveTo(110, 300); g.lineTo(220, 170); g.moveTo(130, 380); g.lineTo(270, 210); g.stroke();
  }), transparent: true, depthWrite: false, depthTest: false } as never), [0, 0, 0]);
  ring.layers.set(NOINK); ring.renderOrder = 20; root.add(ring);
  // coin aux rideaux (fond, à droite) : guéridon, lampe
  root.add(cyl(0.42, 0.42, 0.05, maho, [3.2, 0.56, -3.0], undefined, 24), cyl(0.07, 0.1, 0.54, maho, [3.2, 0.27, -3.0], undefined, 10), cyl(0.3, 0.3, 0.04, maho, [3.2, 0.02, -3.0], undefined, 16));
  root.add(cyl(0.18, 0.2, 0.04, goldM, [4.4, 0.02, -3.8], undefined, 14), cyl(0.022, 0.022, 1.6, goldM, [4.4, 0.8, -3.8], undefined, 6)); // lampadaire à côté de Poisson
  const shadeL = cyl(0.13, 0.21, 0.26, glow(1.6, "#ffcf80"), [4.4, 1.68, -3.8], undefined, 14); shadeL.layers.set(NOINK); root.add(shadeL);
  chairAt(2.75, -3.55, 0); chairAt(3.65, -3.55, 0);
  // personnages (assis = cartes surélevées de 0,2 m : le visage dépasse de la table)
  const SIT = 0.2;
  const lustig = card(root, hOf(LUSTIG, 1.78, 3), [-2.85, 0, 0]);
  const dealersC = [0, 1, 2, 3].map((i) => card(root, hOf(dealer(i), [1.7, 1.78, 1.66, 1.74][i], 60 + i), [SEATS[i][0], SIT, SEATS[i][1]]));
  const poisson = card(root, hOf(POISSON, 1.68, 5), [SEATS[4][0], SIT, SEATS[4][1]]);
  const smoke = [0, 1, 2].map(() => fxCard(root, 0.5));
  const bulbFx = sprite(root, imgTex("reveGuichet", () => ctx("reveGuichet", 1024, 1024, A.reveGuichet)), 1.0, 1.0, [3.95, 2.1, -3.1]);
  const vrai = sprite(root, ctx("vrai", 1024, 512, A.vrai), 0.95, 0.47, [3.95, 2.1, -3.0]);
  const fog = new THREE.Fog("#3a2a20", 40, 90);
  return {
    root, fog,
    update: (f, cam) => {
      const night = between(f, B.s10, B.s12b); // rideaux tirés, lumière basse
      curtains.forEach((g) => { const s = g.userData.s as number, shut = night && g.userData.nook; g.position.x = s * (shut ? 0.42 : 1.05); g.scale.x = shut ? 1.6 : 1; });
      lights.sun.intensity = night ? 0.75 : 1.55; lights.hemi.intensity = night ? 0.8 : 1.15;
      bulbs.forEach((b) => ((b.material as THREE.MeshBasicMaterial).color.set(new THREE.Color("#ffe0a0").multiplyScalar(night ? 1.2 : 2.2))));
      // ---- plan 5 : le miroir ; 5b : le tampon ----
      const mirror = between(f, B.s5, B.s5b);
      ring.visible = mirror;
      if (mirror) { const fw = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); ring.position.copy(cam.position).addScaledVector(fw, 0.5); ring.quaternion.copy(cam.quaternion); }
      const sk = clamp01((f - (T.fonct - 6)) / 6), up = clamp01((f - T.fonct - 3) / 6);
      stampT.position.set(SEAL[0], 0.79 + lerp(0.3, 0.003, sk * sk) + 0.7 * up * up, SEAL[2]);
      stampT.visible = between(f, B.s5b, B.s6);
      seal.visible = f >= T.fonct;
      // ---- Lustig ----
      lustig.mesh.visible = mirror || between(f, B.s7, B.s8) || between(f, B.s10, B.s12b) || between(f, B.s14, B.s14b);
      if (mirror) {
        lustig.mesh.position.set(-5.0, 0, -1.85);
        pose(lustig, f < 412 ? LUSTIG_NU : LUSTIG, { expr: f >= 414 ? "wink" : "sneer", hold: f < 412 ? "grip" : null, headTilt: -5, seed: 3, blink: blinkAt(f, 3), look: 0, thumb: f >= 414, wave: f >= 414 ? 0.6 : undefined }, cam);
      } else if (f < B.s8) {
        lustig.mesh.position.set(-2.85, 0, 0);
        const shush = between(f, T.top - 4, T.tour2 - 6), show = f >= T.tour2 - 6 && f < T.sept;
        pose(lustig, LUSTIG, { expr: shush ? "wink" : f >= T.vendre ? "grin" : "sneer", shush, point: show ? 1 : undefined, seed: 3, blink: shush ? 0 : blinkAt(f, 3), look: 0, headTilt: shush ? 4 : 0 }, cam);
      } else if (f < B.s12b) {
        lustig.mesh.position.set(2.75, SIT, -3.3);
        const pk = between(f, T.mal - 4, T.et3), palm = f >= T.et3 && f < B.s11;
        pose(lustig, LUSTIG, { expr: pk ? "sad" : palm ? "sneer" : f >= B.s12 ? "sneer" : "neutral", mode: "sit", pockets: pk, palm: palm ? 1 : undefined, seed: 3, blink: blinkAt(f, 3), look: 1,
          item: f >= T.paie + 8 ? ["envelope", 1] : null }, cam);
      } else {
        lustig.mesh.position.set(-2.85, 0, 0);
        const rub = f >= T.recommence - 4;
        pose(lustig, LUSTIG, { expr: rub ? "wink" : "sneer", hold: rub ? "grip" : null, seed: 3, blink: rub ? 0 : blinkAt(f, 3), look: 0, headTilt: rub ? -5 : 0 }, cam);
      }
      // ---- les ferrailleurs (plan 7) ----
      const meet = between(f, B.s7, B.s8);
      dealersC.forEach((c, i) => { c.mesh.visible = meet; if (!meet) return;
        const eyes = f >= T.tonnes + 8 ? Math.min(1, pop(f, T.tonnes + 8 + i * 2, 6)) : 0;
        pose(c, dealer(i), { expr: eyes > 0 ? "shock" : f >= T.top ? "neutral" : i === 0 ? "grin" : "neutral", mode: "sit", seed: 60 + i, blink: blinkAt(f, 60 + i), cigar: i === 0 || i === 3, t: f, pop: eyes, look: -1 }, cam); });
      smoke.forEach((c, i) => { const t = ((f + i * 22) % 66) / 66; if (meet && !between(f, B.s7c, B.s7d)) showPuff(c, t, [[0.9, -1.3, 0.2][i] + 0.2, 1.55, [1.08, -1.08, -1.08][i]], "#d8d4cc", cam, [0.1, 1.0, 0]); else c.mesh.visible = false; });
      // ---- Poisson ----
      poisson.mesh.visible = meet || between(f, B.s10, B.s12b);
      if (meet) {
        poisson.mesh.position.set(SEATS[4][0], SIT, SEATS[4][1]);
        const eyes = f >= T.tonnes + 8 ? Math.min(1, pop(f, T.tonnes + 8, 6)) : 0;
        pose(poisson, POISSON, { expr: eyes > 0 ? "shock" : "nervous", mode: "sit", seed: 5, blink: blinkAt(f, 5), pop: eyes, look: -1, sweat: eyes > 0 ? clamp01((f - T.tonnes) / 30) : -1 }, cam);
      } else if (poisson.mesh.visible) {
        poisson.mesh.position.set(3.65, SIT, -3.3);
        const bulbOn = f >= T.preuve, hasBulb = f >= T.preuve - 8 && f < FLASH_AT + 4;
        const env1 = between(f, B.s12, T.paie + 8);
        pose(poisson, POISSON, { expr: f >= FLASH_AT ? "grin" : bulbOn ? "dream" : f >= B.s11 ? "nervous" : f >= T.et3 ? "shock" : "nervous", mode: "sit", seed: 5, blink: blinkAt(f, 5), look: -1,
          bulb: hasBulb ? (bulbOn ? 1 : 0) : undefined, sweat: between(f, T.et3, B.s11) ? clamp01((f - T.et3) / 30) : -1, item: env1 ? ["envelope", 1] : null }, cam);
      }
      const bk = between(f, T.fonct2 - 4, B.s12) ? pop(f, T.fonct2 - 4, 8) : 0;
      bulbFx.visible = bk > 0; if (bk > 0) { bulbFx.scale.setScalar(bk); faceCam(bulbFx, cam); }
      const vk = clamp01((f - (FLASH_AT - 3)) / 4);
      vrai.visible = between(f, FLASH_AT - 3, B.s12); if (vrai.visible) { vrai.scale.setScalar(lerp(2.6, 1, vk * vk)); faceCam(vrai, cam); }
      // ---- le plan, la balance, « 7 000 t » ----
      const un = clamp01((f - (T.tour2 - 6)) / 22);
      reveal(planM, between(f, B.s7, B.s8) ? smooth(un) : 0);
      roll.visible = between(f, B.s7c - 2, B.s8) && un < 1; roll.position.set(-0.75, 0.85, 0.68 - 1.36 * smooth(un));
      const sc = between(f, B.s7d, B.s8) ? pop(f, T.sept - 1, 9) : 0;
      scale.visible = sc > 0; scale.scale.setScalar(Math.max(0.001, sc));
      const nd = clamp01((f - T.sept - 6) / 24), wob = f > T.sept + 30 ? 0.04 * Math.sin((f - T.sept) * 0.9) * Math.exp(-(f - T.sept - 30) / 10) : 0;
      needle.rotation.z = -(((-225 + 0.875 * 270 * smooth(nd)) + 90) * Math.PI) / 180 + wob;
      const pk7 = between(f, T.tonnes, B.s8) ? pop(f, T.tonnes, 8) : 0;
      p7000.visible = pk7 > 0; if (pk7 > 0) { p7000.scale.setScalar(pk7); faceCam(p7000, cam); }
      // ---- la récidive : le ferrailleur méfiant, à la place de Poisson (plan 14) ----
      const mf = between(f, B.s14, B.s14c);
      if (mf) {
        poisson.mesh.visible = true; poisson.mesh.position.set(SEATS[3][0], SIT, SEATS[3][1]);
        const sus = f >= T.mefie - 6;
        pose(poisson, MEFIANT, { expr: sus ? "suspicious" : f >= T.recommence ? "neutral" : "smile", mode: "sit", seed: 9, blink: sus ? 0 : blinkAt(f, 9), look: -1, headTilt: sus ? 6 : 0,
          quest: f >= T.mefie ? Math.min(1, pop(f, T.mefie, 8)) : 0 }, cam);
      }
    },
  };
};

// =====================================================================================================
// 4. Le pont du paquebot, la statue de la Liberté, New York au loin
// =====================================================================================================
export const paquebotSet = (): SetObj => {
  const root = new THREE.Group();
  sky(root, { top: "#2f5f9e", mid: "#6e98cc", hor: "#f2d8b8", low: "#8aa0b8", glow: "#fff0d0", sun: [128, 24], sunCol: "#fff6e0", sunSize: 0.9997 });
  makeLights(root, { sun: sunVec(140, 32), sunCol: "#fff0dc", sunI: 1.9, skyCol: "#b8c8e0", gndCol: "#4a5a6a", hemiI: 1.05, amb: 0.14 });
  clouds(root, 18, CLOUD_DAYP, 61, 90, 900);
  seaPlane(root, "#3f72a8", -11, 4000, 4000, 0, 90, true);
  // le pont : planches, bastingage, superstructure blanche, cheminée, canot
  root.add(mesh(new THREE.PlaneGeometry(26, 11), toon("#ffffff", { map: rep(planksHD(), 5, 2) }), [0, 0, -0.5], [-Math.PI / 2, 0, 0]));
  root.add(box(26, 11, 11, toon("#1c1c24"), [0, -5.6, -0.5]), box(26, 0.5, 11.2, toon("#c8282e"), [0, -10.9, -0.5]));
  const white = toon("#f4f1e8");
  for (let x = -12.5; x <= 12.5; x += 1.25) root.add(cyl(0.035, 0.035, 1.05, white, [x, 0.52, 4.6], undefined, 6));
  for (const y of [0.35, 0.7, 1.05]) root.add(box(26, 0.05, 0.07, white, [0, y, 4.6]));
  root.add(box(26, 0.1, 0.16, toon("#8a5a34"), [0, 1.1, 4.6]));
  const port = ctx("hublots", 256, 128, (g) => { g.fillStyle = "#f4f1e8"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 4; i++) { g.fillStyle = "#c9a24a"; g.beginPath(); g.arc(32 + i * 64, 60, 20, 0, 7); g.fill(); g.fillStyle = "#3a5a7a"; g.beginPath(); g.arc(32 + i * 64, 60, 14, 0, 7); g.fill(); } }, [6, 1]);
  root.add(box(24, 2.8, 3, toon("#ffffff", { map: port }), [0, 1.4, -5]));
  root.add(cyl(1.6, 1.8, 7, toon("#c8282e"), [-4, 6, -7], undefined, 20), cyl(1.62, 1.62, 1.4, toon("#1c1c24"), [-4, 9.2, -7], undefined, 20));
  root.add(cyl(0.3, 0.3, 2.2, white, [3, 3.9, -4.4], undefined, 10), mesh(new THREE.TorusGeometry(0.42, 0.22, 8, 16, Math.PI), white, [3, 5.0, -4.2], [0, 0, 0]));
  root.add(box(4.2, 0.9, 1.2, white, [7.5, 2.6, -2.8]), box(4.0, 0.1, 1.0, toon("#c8282e"), [7.5, 3.1, -2.8]));
  // la statue, son île, New York
  root.add(cyl(48, 52, 3, toon("#6a7a5a"), [-40, -11, 300], undefined, 24));
  const lib = buildLiberty(); lib.position.set(-40, -9.5, 300); root.add(lib);
  const ny = toon("#ffffff", { map: ctx("nyWin", 256, 512, (g) => { g.fillStyle = "#7a8498"; g.fillRect(0, 0, 256, 512); for (let y = 16; y < 512; y += 64) for (let x = 16; x < 256; x += 60) { g.fillStyle = (x * 7 + y * 3) % 5 === 0 ? "#ffe6a0" : "#3c4a62"; g.fillRect(x, y, 36, 40); } }, [2, 3]) });
  const r = rng(8);
  for (let i = 0; i < 26; i++) { const h = 30 + 90 * r() * r(), w = 14 + 16 * r(); root.add(box(w, h, 18, ny, [-260 + i * 21 + 6 * r(), -11 + h / 2, 720 + 60 * r()])); }
  // mouettes
  const gulls = [0, 1, 2, 3].map((i) => { const m = sprite(root, gullTex(), 1.1, 0.55, [0, 0, 0]); m.userData.i = i; return m; });
  const lustig = card(root, hOf(LUSTIG, 1.78, 3), [0, 0, 3.5]);
  const others = [0, 1].map((i) => card(root, hOf(passant(i + 6), [1.66, 1.74][i], 70 + i), [[-3.6, 4.2][i], 0, [3.6, 3.3][i]]));
  const fog = new THREE.Fog("#c8d4e2", 200, 1400);
  return {
    root, fog,
    update: (f, cam) => {
      root.position.y = 0.06 * Math.sin(f * 0.07); root.rotation.z = 0.004 * Math.sin(f * 0.05);
      pose(lustig, LUSTIG, { expr: f >= T.amerique ? "grin" : "sneer", seed: 3, blink: blinkAt(f, 3), item: ["case", 1], wave: f >= T.amerique - 2 ? Math.floor(f / 4) % 2 : undefined }, cam);
      others.forEach((c, i) => pose(c, passant(i + 6), { expr: "smile", seed: 70 + i, blink: blinkAt(f, 70 + i), wave: i === 0 ? Math.floor(f / 5) % 2 : undefined, facing: i ? -1 : 1 }, cam));
      gulls.forEach((m, i) => { const t = f * 0.03 + i * 1.7; m.position.set(-8 + i * 6 + 4 * Math.sin(t), 6 + i + Math.sin(t * 1.3), 18 + i * 7); faceCam(m, cam); m.scale.y = 0.7 + 0.3 * Math.sin(f * 0.6 + i); });
    },
  };
};

// =====================================================================================================
// 5. Alcatraz la nuit (l'île, le pénitencier, le phare) et la cellule de Lustig (x = 1000)
// =====================================================================================================
export const alcatrazSet = (): SetObj => {
  const root = new THREE.Group();
  sky(root, { top: "#040716", mid: "#0e1a3c", hor: "#2a3462", low: "#0a0f20", glow: "#5a6aa0", sun: [110, 22], sunCol: "#e8eeff", sunSize: 0.99985 });
  makeLights(root, { sun: sunVec(110, 30), sunCol: "#b8c8f0", sunI: 1.3, skyCol: "#5a6aa0", gndCol: "#1a1a2a", hemiI: 1.0, amb: 0.16 });
  root.add(pts(900, 4, [[-1200, 200, -1200], [1200, 900, -300]], 2, "#dfe6ff"));
  seaPlane(root, "#16224a", 0, 4000, 4000, 0, 80, true, 0.45);
  // l'île : falaises, plateau, pénitencier, phare
  const rock = toon("#ffffff", { map: noiseTex("roc", "#5a5662", 6, 0.22, 0.1) });
  root.add(cyl(62, 86, 22, rock, [0, 11, 0], undefined, 16), cyl(30, 62, 10, rock, [-6, 27, -8], undefined, 14));
  const cellT = ctx("cellhouse", 512, 256, (g) => { g.fillStyle = "#cfc9ba"; g.fillRect(0, 0, 512, 256); for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) { g.fillStyle = (i * 7 + r * 3) % 6 === 0 ? "#ffd890" : "#2a2a36"; g.fillRect(14 + i * 31, 40 + r * 70, 18, 46); g.fillStyle = "#1a1a22"; for (let k = 0; k < 3; k++) g.fillRect(17 + i * 31 + k * 6, 40 + r * 70, 2, 46); } }, [2, 1]);
  root.add(box(80, 15, 26, toon("#ffffff", { map: cellT }), [-6, 39.5, -8]), box(82, 1.2, 28, toon("#a8a294"), [-6, 47.6, -8]));
  root.add(box(14, 10, 12, toon("#cfc9ba"), [38, 37, -4]), cyl(4, 4, 12, toon("#8a8478"), [-44, 50, 4], undefined, 12));
  const LH: V3 = [30, 32, 22];
  root.add(cyl(1.8, 2.6, 24, toon("#f2efe6"), [LH[0], LH[1] + 12, LH[2]], undefined, 10), cyl(2.2, 2.2, 3, glow(2.4, "#fff2c0"), [LH[0], LH[1] + 25.5, LH[2]], undefined, 12), cyl(0.2, 2.6, 2.2, toon("#2a2a30"), [LH[0], LH[1] + 28.2, LH[2]], undefined, 10));
  const beamG = new THREE.Group(); beamG.position.set(LH[0], LH[1] + 25.5, LH[2]); root.add(beamG);
  const cone = new THREE.ConeGeometry(14, 160, 24, 1, true); cone.translate(0, -80, 0); cone.rotateZ(Math.PI / 2);
  const bm = mesh(cone, new THREE.MeshBasicMaterial({ color: "#fff1b0", transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); bm.layers.set(NOINK); beamG.add(bm);
  root.add(pts(300, 7, [[-900, 2, -900], [900, 14, -700]], 3, "#ffd890"));
  const moon = sprite(root, ctx("lune", 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, "rgba(255,250,230,1)"); gr.addColorStop(0.45, "rgba(255,250,230,1)"); gr.addColorStop(0.5, "rgba(200,210,255,0.35)"); gr.addColorStop(1, "rgba(200,210,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }), 70, 70, [-260, 260, -700]);
  void moon;
  // la cellule
  const CXc = 1000, conc = toon("#ffffff", { map: noiseTex("beton", "#9a988e", 4, 0.12, 0.08) });
  root.add(box(2.6, 0.1, 4.6, conc, [CXc, -0.05, 0.4]), plane(2.6, 2.7, conc, [CXc, 1.35, -1.45]));
  for (const s of [-1, 1]) root.add(plane(3.0, 2.7, conc, [CXc + s * 1.3, 1.35, 0], [0, -s * Math.PI / 2, 0]));
  root.add(mesh(new THREE.PlaneGeometry(2.6, 3), conc, [CXc, 2.7, 0], [Math.PI / 2, 0, 0]));
  root.add(box(0.8, 0.12, 1.9, toon("#7a8090"), [CXc - 0.85, 0.5, -0.4]), box(0.78, 0.1, 1.8, toon("#4a5a7a"), [CXc - 0.85, 0.6, -0.4]), box(0.05, 0.5, 0.05, toon("#3a3a44"), [CXc - 0.5, 0.25, 0.5]));
  root.add(box(0.4, 0.15, 0.3, toon("#e8e8e8"), [CXc + 0.95, 0.9, -1.25]));
  const bar = toon("#4a4e5a");
  for (let x = -1.25; x <= 1.26; x += 0.14) root.add(cyl(0.022, 0.022, 2.7, bar, [CXc + x, 1.35, 1.0], undefined, 6));
  for (const y of [0.15, 1.2, 2.3]) root.add(box(2.6, 0.06, 0.04, bar, [CXc, y, 1.0]));
  const bulb = mesh(new THREE.SphereGeometry(0.07, 10, 8), glow(2.4, "#fff2c8"), [CXc, 2.55, -0.3]); bulb.layers.set(NOINK); root.add(bulb);
  root.add(box(3.4, 0.1, 3, toon("#6a6a70"), [CXc, -0.05, 3.0]));
  const lustig = card(root, hOf(LUSTIG_PRISON, 1.78, 3), [CXc + 0.15, 0, -0.35]);
  const fauxS = sprite(root, imgTex("faux", () => ctx("faux", 1024, 440, A.faux)), 0.62, 0.27, [CXc + 0.15, 1.05, 0.45]);
  const fog = new THREE.Fog("#0c1430", 300, 1800);
  return {
    root, fog,
    update: (f, cam) => {
      beamG.rotation.y = -0.5 + f * 0.045;
      const cell = f >= B.s15b;
      lustig.mesh.visible = cell;
      if (cell) pose(lustig, LUSTIG_PRISON, { expr: f >= T.fausse ? "sneer" : "sad", seed: 3, blink: blinkAt(f, 3), item: ["notes", 1], look: 0 }, cam);
      const fk = between(f, T.fausse - 2, B.s16) ? pop(f, T.fausse - 2, 8) : 0;
      fauxS.visible = fk > 0; if (fk > 0) { fauxS.scale.setScalar(fk); fauxS.position.y = 1.05 + 0.02 * Math.sin(f * 0.2); faceCam(fauxS, cam); }
    },
  };
};
