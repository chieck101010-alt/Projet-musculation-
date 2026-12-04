// Décors du short « Lamborghini contre Ferrari ». Chaque décor = un groupe + update(f, caméra) qui pose tout pour l'image f.
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, Card, blinkAt, smooth, clamp01, lerp, V3 } from "./kit";
import { makeSky, makeLights, SKY, sunVec, cloudSprite, CLOUD_DAYP, CLOUD_GOLDP, SkyCfg } from "./env";
import { drawChar, ENZO, FERRUCCIO, MECHANIC, MECHANIC2, PAINTER, SHOPKEEPER, CLIENT, puff, straw, Pose } from "./cast";
import { buildGT, buildMiura, buildTractor, clutchDisc, Car, ferrariBadge } from "./cars";
import { ferrariShield, lamboShield, bull, L_GOLD, LOGO_INK } from "./logos";
import { W, gtAt, gtDist, GT_JOLTS, GT_PARK, goldGtX, goldMiuraX } from "./story";
import { rng, brick, planksHD, rep } from "./paint";

export type SetObj = { root: THREE.Group; fog?: THREE.Fog; update: (f: number, cam: THREE.PerspectiveCamera) => void };

// ---------- petits outils ----------
const card = (root: THREE.Object3D, w: number, h: number, p: V3) => { const c = new Card(w, h); c.mesh.position.set(...p); root.add(c.mesh); return c; };
const pose = (c: Card, o: typeof ENZO, s: Pose, cam: THREE.Camera) => { c.draw(JSON.stringify([o.jacket, s]), (p) => drawChar(p, o, s)); c.face(cam); };
const fxCard = (root: THREE.Object3D, size: number) => { const c = new Card(size, size, 600, 600, 0.45, false); c.mesh.visible = false; root.add(c.mesh); return c; };
/** bouffée qui grossit et s'efface (t de 0 à 1) */
const showPuff = (c: Card, t: number, p: V3, col: string, cam: THREE.Camera, drift: V3 = [0, 1, 0]) => {
  c.mesh.visible = t >= 0 && t < 1; if (!c.mesh.visible) return;
  c.draw("p" + col + Math.round(t * 24), (pp) => puff(pp, t, col));
  c.mesh.position.set(p[0] + drift[0] * t, p[1] + drift[1] * t, p[2] + drift[2] * t); c.face(cam);
};
const textTex = (key: string, lines: string[], o: { w?: number; h?: number; bg?: string; fg?: string; border?: string; size?: number; font?: string } = {}) =>
  ctx("txt_" + key, o.w ?? 512, o.h ?? 256, (g) => {
    const Wd = o.w ?? 512, H = o.h ?? 256;
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, Wd, H); }
    if (o.border) { g.lineWidth = Math.round(H * 0.05); g.strokeStyle = o.border; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, Wd - g.lineWidth, H - g.lineWidth); }
    g.fillStyle = o.fg ?? "#101010"; g.textAlign = "center"; g.textBaseline = "middle";
    const sz = Math.round((o.size ?? 0.36) * H);
    g.font = `900 ${sz}px Montserrat, sans-serif`;
    lines.forEach((l, i) => g.fillText(l, Wd / 2, H / 2 + (i - (lines.length - 1) / 2) * sz * 1.12 + H * 0.02));
  });
const cypress = (root: THREE.Object3D, x: number, z: number, h: number, col = "#2f5a34") => {
  root.add(cyl(0.12, 0.16, h * 0.15, toon("#5a3b2a"), [x, h * 0.075, z]));
  const c = mesh(new THREE.SphereGeometry(h * 0.16, 10, 12), toon(col), [x, h * 0.55, z]); c.scale.set(1, 2.9, 1); root.add(c);
};
const tree = (root: THREE.Object3D, x: number, z: number, h: number, col: string) => {
  root.add(cyl(0.2 * h / 8, 0.3 * h / 8, h * 0.4, toon("#5a3b2a"), [x, h * 0.2, z]));
  root.add(mesh(new THREE.IcosahedronGeometry(h * 0.34, 1), toon(col), [x, h * 0.64, z]));
};
const fieldsTex = (gold: boolean) => ctx("fields_" + gold, 1024, 1024, (g) => {
  const r = rng(gold ? 7 : 5), cols = gold ? ["#c9a24a", "#b8923e", "#8f8a3a", "#d6b65a", "#a57a3a", "#7d7a34"] : ["#9cb24a", "#c8b24e", "#7fa046", "#d9c467", "#8aa040", "#b5a04a"];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(i * 128, j * 128, 128, 128);
    g.strokeStyle = "rgba(60,50,20,0.22)"; g.lineWidth = 3; const vert = r() < 0.5;
    for (let k = 8; k < 128; k += 16) { g.beginPath(); if (vert) { g.moveTo(i * 128 + k, j * 128); g.lineTo(i * 128 + k, j * 128 + 128); } else { g.moveTo(i * 128, j * 128 + k); g.lineTo(i * 128 + 128, j * 128 + k); } g.stroke(); }
  }
  g.strokeStyle = "rgba(50,40,20,0.45)"; g.lineWidth = 5; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.moveTo(0, i * 128); g.lineTo(1024, i * 128); g.stroke(); }
}, [30, 30]);
const roadTex = () => ctx("road", 1024, 256, (g) => {
  const r = rng(11); g.fillStyle = "#e6dcc4"; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 1800; i++) { g.fillStyle = r() < 0.5 ? "rgba(150,130,100,0.25)" : "rgba(255,250,240,0.35)"; g.fillRect(r() * 1024, r() * 256, 3 + r() * 5, 3 + r() * 5); }
  g.fillStyle = "rgba(160,140,110,0.35)"; g.fillRect(0, 60, 1024, 30); g.fillRect(0, 166, 1024, 30);
  g.fillStyle = "#7d8a3a"; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 246, 1024, 10);
}, [40, 1]);
const gravelTex = (key: string, base: string) => ctx("gravel_" + key, 512, 512, (g) => {
  const r = rng(13); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,80,70,0.18)" : "rgba(255,255,255,0.2)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
}, [12, 12]);
const sky = (root: THREE.Object3D, cfg: SkyCfg) => { const s = makeSky(cfg); root.add(s); return s; };
const clouds = (root: THREE.Object3D, n: number, gold: boolean, seed: number, y0: number, spread: number) => {
  const g = new THREE.Group(), r = rng(seed); root.add(g);
  for (let i = 0; i < n; i++) {
    const w = 40 + 70 * r(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: cloudSprite(1 + (i % 9), gold ? CLOUD_GOLDP : CLOUD_DAYP), transparent: true, depthWrite: false }));
    m.position.set(-spread + 2 * spread * r(), y0 + 70 * r(), -spread * 0.6 - spread * r()); m.layers.set(NOINK); g.add(m);
  }
  return g;
};
const hills = (root: THREE.Object3D, col: string) => {
  const r = rng(31);
  for (let i = 0; i < 14; i++) {
    const h = mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(col), [-600 + i * 110 + 40 * r(), -2, -420 - 120 * r()]);
    h.scale.set(90 + 60 * r(), 25 + 30 * r(), 70); root.add(h);
  }
};

// =====================================================================================================
// 1. Campagne d'Émilie-Romagne : usine de tracteurs, route blanche, cyprès, grange (jour / soir doré)
// =====================================================================================================
const factoryFront = (key: string, text: string, wall: string, w: number, h: number, door: [number, number, number] | null) => ctx("ff_" + key, 2048, Math.round((2048 * h) / w), (g) => {
  const Wp = 2048, Hp = Math.round((2048 * h) / w), s = Wp / w;
  g.fillStyle = wall; g.fillRect(0, 0, Wp, Hp);
  g.fillStyle = "rgba(0,0,0,0.06)"; for (let y = 0; y < Hp; y += 0.5 * s) g.fillRect(0, y, Wp, 2);
  g.fillStyle = "#2a3550";
  for (let x = 1.2; x < w - 1; x += 2.6) {
    if (door && Math.abs(x + 0.6 - door[0]) < door[1] / 2 + 0.9) continue;
    g.fillRect(x * s, (h - 4.1) * s, 1.3 * s, 1.6 * s);
    g.strokeStyle = "#e8e2d2"; g.lineWidth = s * 0.12; g.strokeRect(x * s, (h - 4.1) * s, 1.3 * s, 1.6 * s); g.beginPath(); g.moveTo((x + 0.65) * s, (h - 4.1) * s); g.lineTo((x + 0.65) * s, (h - 2.5) * s); g.stroke();
  }
  g.fillStyle = "#b5432e"; g.fillRect(0, 0.25 * s, Wp, 1.35 * s);
  g.fillStyle = "#f8f2e2"; g.font = `900 ${Math.round(0.95 * s)}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, Wp / 2, 0.95 * s);
  g.strokeStyle = "#141414"; g.lineWidth = s * 0.1; g.strokeRect(0, 0.25 * s, Wp, 1.35 * s);
  if (door) { const [dx, dw, dh] = door; g.fillStyle = "#17161c"; g.fillRect((dx - dw / 2) * s, (h - dh) * s, dw * s, dh * s); g.strokeStyle = "#141414"; g.lineWidth = s * 0.14; g.strokeRect((dx - dw / 2) * s, (h - dh) * s, dw * s, dh * s); }
});

export const countrySet = (gold: boolean): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, gold ? { ...SKY.golden, sun: [200, 7] } : { ...SKY.day, sun: [140, 42] });
  if (gold) makeLights(root, { sun: sunVec(200, 10), sunCol: "#ffb36b", sunI: 3.0, skyCol: "#7a6ab0", gndCol: "#6a4a3a", hemiI: 0.8, amb: 0.08 });
  else makeLights(root, { sun: sunVec(140, 40), sunCol: "#fff0d8", sunI: 2.4, skyCol: "#8fb0e0", gndCol: "#6a6a4a", hemiI: 0.85, amb: 0.1 });
  root.add(mesh(new THREE.PlaneGeometry(6000, 6000), toon("#ffffff", { map: fieldsTex(gold) }), [0, -0.02, 0], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(900, 6), toon("#ffffff", { map: roadTex() }), [100, 0.01, 0], [-Math.PI / 2, 0, 0]));
  hills(root, gold ? "#8a6a6a" : "#6f8a5a");
  clouds(root, 18, gold, 41, 130, 500);
  for (let x = -60; x < 420; x += 11) { if (x > -34 && x < 12) continue; if (gold && x > 5 && x < 60) continue; cypress(root, x, -5.8, 11 + (x % 3), gold ? "#3a5030" : "#2f5a34"); cypress(root, x + 5, 5.8, 10 + (x % 2), gold ? "#3a5030" : "#2f5a34"); }
  for (let i = 0; i < 16; i++) tree(root, -120 + i * 36, -90 - (i % 3) * 25, 9 + (i % 4) * 2, gold ? "#6a7a34" : "#5f8a3a");
  // usine de tracteurs (façade vers +Z)
  const fac = new THREE.Group(); fac.position.set(-20, 0, -34); root.add(fac);
  const wallC = "#efe4c8";
  fac.add(box(44, 8, 18, toon(wallC), [0, 4, 0]));
  fac.add(plane(44, 8, toon("#ffffff", { map: factoryFront("trattori", "LAMBORGHINI TRATTORI", wallC, 44, 8, [22, 6.5, 5.2]) }), [0, 4, 9.02]));
  for (let i = 0; i < 6; i++) { // toit en dents de scie
    const t = mesh(new THREE.CylinderGeometry(2.2, 2.2, 18, 3, 1, false), toon(i % 2 ? "#a55a3e" : "#b5654a"), [-18.3 + i * 7.3, 9.1, 0], [Math.PI / 2, 0, 0]); t.scale.set(1.6, 1, 0.7); fac.add(t);
  }
  fac.add(box(6.5, 5.2, 0.4, toon("#17161c"), [0, 2.6, 8.9]));
  fac.add(cyl(0.6, 0.8, 16, toon("#b5654a"), [16, 8, -4]));
  root.add(mesh(new THREE.PlaneGeometry(50, 22), toon("#ffffff", { map: gravelTex("yard", "#d8ccb0") }), [-20, 0.005, -14], [-Math.PI / 2, 0, 0]));
  // grange (plan 2)
  const barn = new THREE.Group(); barn.position.set(140, 0, -24); root.add(barn);
  const barnC = toon("#a8422e");
  barn.add(box(12, 6, 14, barnC, [0, 3, 0]));
  const roofG = new THREE.CylinderGeometry(1, 1, 14.6, 3); const rf = mesh(roofG, toon("#5a3a30"), [0, 7.3, 0], [Math.PI / 2, 0, 0]); rf.scale.set(7.6, 1, 2.8); rf.rotation.y = Math.PI / 2; rf.rotation.set(Math.PI / 2, 0, Math.PI / 2); barn.add(rf);
  barn.add(box(5.4, 4.8, 0.3, toon("#140f10"), [0, 2.4, 6.9]));
  const doorTex = ctx("barndoor", 256, 512, (g) => { g.fillStyle = "#c9b48a"; g.fillRect(0, 0, 256, 512); g.strokeStyle = "#5a3a20"; g.lineWidth = 14; g.strokeRect(7, 7, 242, 498); g.beginPath(); g.moveTo(7, 7); g.lineTo(249, 505); g.moveTo(249, 7); g.lineTo(7, 505); g.stroke(); g.lineWidth = 4; for (let x = 32; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } });
  const doors: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(s * 2.7, 0, 7.1); barn.add(hinge);
    hinge.add(box(2.7, 4.8, 0.14, toon("#ffffff", { map: doorTex }), [-s * 1.35, 2.4, 0]));
    doors.push(hinge);
  }
  for (let i = 0; i < 5; i++) barn.add(box(1.4, 0.9, 1.0, toon("#e0c060"), [-4.5 + (i % 3) * 1.5, 0.45 + Math.floor(i / 3) * 0.9, -4 + (i % 2)]));
  // personnages, véhicules
  const ferr = card(root, 1.12, 1.82, [-14, 0, -11]);
  const gt = buildGT(); root.add(gt.root);
  const miura = buildMiura(); root.add(miura.root);
  const tractors: Car[] = []; for (let i = 0; i < 5; i++) { const t = buildTractor(); t.root.rotation.y = -Math.PI / 2; root.add(t.root); tractors.push(t); }
  const myTractor = buildTractor(); root.add(myTractor.root);
  const ferrSeat = new Card(1.02, 1.68); ferrSeat.mesh.visible = false; root.add(ferrSeat.mesh);
  const enzoSeat = new Card(1.02, 1.72); enzoSeat.mesh.visible = false; root.add(enzoSeat.mesh); // le soir doré : Enzo au volant de la GT
  const smokes = [fxCard(root, 2.4), fxCard(root, 2.4), fxCard(root, 2.4)];
  const exhaustP = [fxCard(root, 1.2), fxCard(root, 1.2)];
  const strawC = [fxCard(root, 7), fxCard(root, 6)];
  const dust = fxCard(root, 5);
  const fog = gold ? new THREE.Fog("#e4a07a", 160, 1500) : new THREE.Fog("#b9cfe6", 140, 1500);
  // temps
  const fRiche = W("riche"), fRoule = W("roule"), fSauf = W("sauf"), jolts = GT_JOLTS;
  // la GT de Ferruccio (trajectoire dans story.ts) : garée dans la cour, puis la route ; trois à-coups, puis arrêt
  // le doré : dépassement sur la route, puis face à face
  const fOv = W("venait"), fCau = W("cauchemar"), fTeam = W("et", 3);
  const seatEnzo = (expr: Pose["expr"], f: number, cam: THREE.Camera) => {
    const sp = gt.seat.clone().applyEuler(gt.root.rotation).add(gt.root.position);
    enzoSeat.mesh.visible = gt.root.visible; enzoSeat.mesh.position.set(sp.x, sp.y - 0.12, sp.z);
    pose(enzoSeat, ENZO, { mode: "sit", expr, blink: blinkAt(f, 9), seed: 9, shades: 0, nose: true }, cam);
  };
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      // grange : les portes s'ouvrent d'un coup, la supercar jaillit
      const fBurst = 33;
      const open = gold ? 1 : smooth((f - fBurst) / 4);
      doors.forEach((d, i) => (d.rotation.y = (i ? -1 : 1) * (Math.PI * 0.62) * open));
      // tracteurs qui sortent en file
      tractors.forEach((t, i) => {
        const z = -27 + (2.4 * (f - 120)) / 30 - 7.5 * i;
        t.root.visible = !gold && z > -29; t.root.position.set(-20, 0, z); t.spin((f * 2.4) / 30 / 0.72);
      });
      // Ferruccio : fier devant son usine, puis il saute dans sa GT
      const inCar = f >= fRoule - 4;
      ferr.mesh.visible = !gold && !inCar;
      if (ferr.mesh.visible) {
        const walk = clamp01((f - (fRoule - 26)) / 22);
        ferr.mesh.position.set(lerp(-14, GT_PARK[0] - 0.45, walk), 0, lerp(-11, GT_PARK[2] - 1.0, walk));
        pose(ferr, FERRUCCIO, { expr: f >= fRiche - 2 ? "proud" : "smile", blink: blinkAt(f, 4), seed: 4, thumb: f >= fRiche - 2 && f < fRoule - 26, wave: f >= fRiche - 2 && f < fRoule - 26 ? 0.5 : undefined,
          mode: walk > 0 && walk < 1 ? "stroll" : "stand", phase: (f % 16) / 16 }, cam);
      }
      // GT
      if (!gold) {
        const s = gtAt(f), j = jolts.map((jf) => (f >= jf && f < jf + 9 ? Math.sin(((f - jf) / 9) * Math.PI) * (1 - (f - jf) / 9) : 0)).reduce((a, b) => a + b, 0);
        gt.root.visible = true; gt.root.position.set(s.x, 0, s.z); gt.root.rotation.y = s.yaw;
        gt.body.rotation.z = 0.05 * j; gt.body.position.y = 0.04 * j; gt.spin(gtDist(f) / 0.33);
        gt.lights(0);
        ferrSeat.mesh.visible = inCar;
        if (inCar) {
          const hop = clamp01((f - (fRoule - 4)) / 5);
          const sp = gt.seat.clone().applyEuler(gt.root.rotation).add(gt.root.position);
          ferrSeat.mesh.position.set(sp.x, sp.y - 0.12 + 0.5 * Math.sin(hop * Math.PI) * (1 - hop), sp.z);
          const jk = jolts.findIndex((jf) => f >= jf && f < jf + 12);
          const angry = f >= jolts[0];
          pose(ferrSeat, FERRUCCIO, { mode: "sit", expr: angry ? (f >= jolts[2] ? "furious" : jk >= 0 ? "shock" : "stern") : "grin", blink: blinkAt(f, 4), seed: 4,
            wave: !angry && f < fSauf + 8 ? 0.7 : undefined, tilt: jk >= 0 ? -4 * Math.sin(((f - jolts[jk]) / 12) * Math.PI) : 0 }, cam);
        }
        jolts.forEach((jf, i) => showPuff(smokes[i], (f - jf) / 26, [gt.root.position.x - 1.2, 0.5, gt.root.position.z + 0.2], i === 2 ? "#2e2a33" : "#4a4550", cam, [-1.5, 2.2, 0]));
      } else gt.root.visible = ferrSeat.mesh.visible = false;
      // supercar : sortie de grange (jour) / dépassement et face à face (doré)
      if (!gold) {
        const t = f - 40, z = t < 0 ? -26 : -26 + 0.15 * t + 0.0044 * t * t;
        miura.root.visible = f < 110; miura.root.position.set(140, 0, z); miura.root.rotation.y = -Math.PI / 2; miura.spin(Math.max(0, z + 26) / 0.34);
        miura.lights(1); miura.body.rotation.z = t > 0 && t < 14 ? 0.05 * Math.sin((t / 14) * Math.PI) : 0;
        strawC.forEach((c, i) => { const u = (f - fBurst - i * 3) / 22; c.mesh.visible = u >= 0 && u < 1; if (c.mesh.visible) { c.draw("s" + i + Math.round(u * 22), (pp) => straw(pp, u, i + 3)); c.mesh.position.set(140 + (i ? 2 : -2), 1.5 + u * 2, -16 + u * 3); c.face(cam); } });
        dust.mesh.visible = false;
        myTractor.root.visible = false;
      } else {
        strawC.forEach((c) => (c.mesh.visible = false));
        // tracteur de Ferruccio (plan 9) dans le champ, Ferruccio souriant au volant
        myTractor.root.visible = f < fOv + 2; /* jusqu'à la fin du plan 9 (B.s10 = venait + 2) */ myTractor.root.position.set(62 + (f - 1176) * 0.05, 0, -14); myTractor.root.rotation.y = 0; myTractor.spin(f * 0.02);
        ferrSeat.mesh.visible = myTractor.root.visible;
        if (ferrSeat.mesh.visible) {
          const sp = myTractor.seat.clone().applyEuler(myTractor.root.rotation).add(myTractor.root.position);
          ferrSeat.mesh.position.set(sp.x, sp.y - 0.15, sp.z);
          pose(ferrSeat, FERRUCCIO, { mode: "sit", expr: "proud", blink: blinkAt(f, 4), seed: 4, wave: 0.6, thumb: true }, cam);
        }
        if (f < fTeam - 2) { // dépassement
          const tt = (f - fOv) / 30;
          gt.root.visible = true; gt.root.rotation.y = 0; gt.root.position.set(goldGtX(f), 0, -1.5); gt.spin((13 * tt) / 0.33); gt.lights(1);
          const mx = goldMiuraX(f);
          miura.root.visible = true; miura.root.rotation.y = 0; miura.root.position.set(mx, 0, 1.5); miura.spin(mx / 0.34); miura.lights(1);
          miura.body.rotation.z = 0.02;
          showPuff(dust, (f - fCau + 4) / 18, [miura.root.position.x - 2.6, 0.5, 1.6], "#e8d2b0", cam, [-3, 1, 0]);
          seatEnzo(f >= fCau - 4 ? "shock" : "sneer", f, cam);
        } else { // face à face au coucher du soleil, phares allumés, moteurs qui grondent
          gt.root.visible = miura.root.visible = true;
          const rumble = 0.008 * Math.sin(f * 2.1);
          gt.root.position.set(38.3, 0, 0); gt.root.rotation.y = 0; gt.body.position.y = rumble; gt.lights(1); gt.spin(0);
          miura.root.position.set(44.4, 0, 0); miura.root.rotation.y = Math.PI; miura.body.position.y = -rumble; miura.lights(1); miura.spin(0);
          exhaustP.forEach((c, i) => showPuff(c, ((f + i * 9) % 18) / 18, i ? [46.8, 0.35, 0] : [36.0, 0.3, 0.45], "#c9bcc8", cam, [i ? 1.5 : -1.5, 0.6, 0]));
          dust.mesh.visible = false;
          seatEnzo(f >= W("team", 1) ? "nervous" : "stern", f, cam);
        }
      }
      if (!gold) enzoSeat.mesh.visible = false;
    },
  };
};

// =====================================================================================================
// 2. Le bureau d'Enzo Ferrari (rouge sombre, stores, trophées, écusson au mur)
// =====================================================================================================
const blindsTex = () => ctx("blinds", 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#fff4d8"); gr.addColorStop(1, "#ffd9a0");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(120,70,40,0.55)"; for (let y = 10; y < 512; y += 34) g.fillRect(0, y, 512, 14);
  g.strokeStyle = "#2a1a14"; g.lineWidth = 22; g.strokeRect(11, 11, 490, 490); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
});
const frameTex = (key: string, draw: (g: CanvasRenderingContext2D) => void) => ctx(key, 512, 620, (g) => {
  g.fillStyle = "#3a2216"; g.fillRect(0, 0, 512, 620); g.fillStyle = "#f2ead6"; g.fillRect(34, 34, 444, 552);
  g.strokeStyle = "#c9a24a"; g.lineWidth = 10; g.strokeRect(22, 22, 468, 576); draw(g);
});
const trophy = (root: THREE.Object3D, x: number, y: number, z: number, s: number) => {
  const gold = toon("#e2b23c", { emissive: "#5a3a00", ei: 0.25 });
  root.add(cyl(0.07 * s, 0.09 * s, 0.06 * s, toon("#3a2216"), [x, y + 0.03 * s, z]));
  root.add(cyl(0.02 * s, 0.03 * s, 0.14 * s, gold, [x, y + 0.13 * s, z]));
  root.add(mesh(new THREE.SphereGeometry(0.1 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), gold, [x, y + 0.31 * s, z], [Math.PI, 0, 0]));
  for (const k of [-1, 1]) root.add(mesh(new THREE.TorusGeometry(0.05 * s, 0.012 * s, 6, 12, Math.PI), gold, [x + k * 0.11 * s, y + 0.27 * s, z], [0, 0, k * Math.PI / 2]));
};

export const officeSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(250, 30), sunCol: "#ffe2b8", sunI: 1.6, skyCol: "#ffd7b0", gndCol: "#5a2a24", hemiI: 1.25, amb: 0.25 });
  const wall = toon("#8a2826"), wain = toon("#4a1a18"), wood = toon("#5a3420");
  root.add(mesh(new THREE.PlaneGeometry(8, 8), toon("#ffffff", { map: rep(planksHD(), 3, 3) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  root.add(box(8, 0.1, 8, toon("#e8dcc4"), [0, 3.25, 0]));
  root.add(box(6.2, 3.3, 0.15, wall, [0, 1.65, -3.05]), box(6.2, 1.0, 0.18, wain, [0, 0.5, -2.98]));
  root.add(box(0.15, 3.3, 6.2, wall, [-3.05, 1.65, 0]), box(0.18, 1.0, 6.2, wain, [-2.98, 0.5, 0]));
  root.add(box(0.15, 3.3, 6.2, wall, [3.05, 1.65, 0]), box(0.18, 1.0, 6.2, wain, [2.98, 0.5, 0]));
  // fenêtre à stores (contre-jour chaud)
  root.add(plane(1.5, 1.6, flat("#ffffff", { map: blindsTex() }), [-2.96, 1.85, -0.5], [0, Math.PI / 2, 0]));
  // grand écusson encadré au mur
  root.add(plane(1.05, 1.27, toon("#ffffff", { map: frameTex("frameF", (g) => ferrariShield(g, 106, 90, 300)) }), [0.95, 1.95, -2.96]));
  // étagère de trophées (mur du fond, à gauche d'Enzo)
  root.add(box(1.7, 0.05, 0.35, wood, [-1.25, 1.5, -2.8]), box(1.7, 0.05, 0.35, wood, [-1.25, 2.15, -2.8]));
  for (let i = 0; i < 3; i++) { trophy(root, -1.85 + i * 0.6, 1.525, -2.8, 1 + (i % 2) * 0.3); trophy(root, -1.65 + i * 0.5, 2.175, -2.8, 0.9 + ((i + 1) % 2) * 0.35); }
  // photo d'une GT rouge encadrée (mur gauche)
  root.add(plane(0.9, 0.7, toon("#ffffff", { map: ctx("photoGT", 512, 400, (g) => { g.fillStyle = "#3a2216"; g.fillRect(0, 0, 512, 400); g.fillStyle = "#e8e0cc"; g.fillRect(24, 24, 464, 352); g.fillStyle = "#c9221f"; g.beginPath(); g.ellipse(256, 250, 170, 50, 0, Math.PI, 0); g.fill(); g.fillRect(86, 240, 340, 50); g.fillStyle = "#22232a"; for (const x of [150, 362]) { g.beginPath(); g.arc(x, 292, 34, 0, 7); g.fill(); } g.fillStyle = "#1f2a44"; g.font = "900 44px Montserrat"; g.textAlign = "center"; g.fillText("1° POSTO", 256, 110); }) }), [-2.96, 2.0, 1.3], [0, Math.PI / 2, 0]));
  // bureau
  root.add(box(2.2, 0.08, 1.0, wood, [0, 0.8, -1.15]), box(2.1, 0.76, 0.06, toon("#4a2a18"), [0, 0.38, -0.7]));
  for (const s of [-1, 1]) root.add(box(0.5, 0.76, 0.9, toon("#4a2a18"), [s * 0.8, 0.38, -1.15]));
  root.add(cyl(0.02, 0.02, 0.35, toon("#c9a24a"), [-0.75, 1.0, -1.3]));
  root.add(mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.12, 16, 1, true), toon("#2f7a4a", { side: THREE.DoubleSide }), [-0.75, 1.2, -1.3]));
  root.add(box(0.3, 0.02, 0.22, toon("#f6f2e8"), [0.3, 0.85, -1.0], [0, 0.2, 0]), box(0.28, 0.02, 0.2, toon("#f0eadc"), [0.35, 0.87, -0.98], [0, -0.1, 0]));
  root.add(box(0.22, 0.08, 0.16, toon("#1a1a1e"), [0.75, 0.88, -1.25]));
  const minicar = buildGT(); minicar.root.scale.setScalar(0.07); minicar.root.position.set(-0.2, 0.84, -0.95); minicar.root.rotation.y = 0.6; root.add(minicar.root);
  // porte (mur droit), qui s'ouvre d'un coup sur « Furieux »
  const doorH = new THREE.Group(); doorH.position.set(2.97, 0, 1.4); root.add(doorH);
  doorH.add(box(0.06, 2.2, 1.0, toon("#6a3a22"), [0, 1.1, -0.5]));
  doorH.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), toon("#e2b23c"), [-0.05, 1.05, -0.9]));
  root.add(box(0.1, 2.2, 1.0, toon("#2a1410"), [3.0, 1.1, 0.9]));
  // personnages
  const enzo = card(root, 1.15, 1.92, [0, 0, -1.75]);
  const ferr = card(root, 1.12, 1.82, [2.2, 0, 0.9]);
  const fog = new THREE.Fog("#5a2a24", 30, 80);
  const fFur = W("furieux"), fRep = W("répond"), fT = W("t'es"), fTr = W("tracteur", 2), fMon = W("monde"), fMais = W("mais"), fEh = W("eh");
  const fCau = W("cauchemar"), fFer = W("ferrari", 5);
  const talkAt = (f: number, a: number, b: number) => f >= a && f < b && Math.floor(f / 4) % 2 === 0;
  return {
    root, fog,
    update: (f, cam) => {
      // la porte claque (ouverte de 0 à 85° en 4 images, petit rebond)
      const op = f < fFur - 3 ? 0 : smooth((f - (fFur - 3)) / 4) - 0.12 * Math.sin(clamp01((f - fFur - 1) / 8) * Math.PI);
      doorH.rotation.y = -1.45 * op;
      // Enzo
      let ez: Pose = { expr: "stern", blink: blinkAt(f, 9), seed: 9, shades: 0, nose: true };
      if (f < 29) ez = { ...ez, expr: f < 18 ? "sneer" : "laugh", point: smooth(f / 6), look: -1 };
      else if (f < fFur + 20) ez = { ...ez, expr: "neutral" };
      else if (f < fT - 2) ez = { ...ez, expr: "sneer" };
      else if (f < fMon + 12) ez = { ...ez, expr: talkAt(f, fT - 2, fMon + 10) ? "talk" : "sneer", point: f >= fTr - 4 && f < fTr + 14 ? 1 : undefined,
        wave: f >= W("meilleures") - 4 && f < fMon + 12 ? 0.9 : undefined };
      else if (f < 1000) ez = { ...ez, expr: "smile" };
      else { // plan 11 : les lunettes glissent sur son nez
        const sl = smooth((f - (fCau + 6)) / 10);
        ez = { ...ez, shades: sl, expr: f >= fFer - 2 ? "shock" : "nervous", sweat: clamp01((f - fCau - 8) / 20) };
      }
      pose(enzo, ENZO, ez, cam);
      // Ferruccio entre furieux, puis fulmine (vapeur) sur « Mais pourquoi… »
      ferr.mesh.visible = f >= fFur - 1 && f < 1000;
      if (ferr.mesh.visible) {
        const w = smooth((f - fFur) / 22);
        ferr.mesh.position.set(lerp(2.2, 0.95, w), 0, lerp(0.9, -0.35, w));
        const fume = clamp01((f - (fMais - 6)) / 10);
        const fp: Pose = { expr: f < fFur + 24 ? "furious" : f < fT ? "stern" : f < fMais - 6 ? "shock" : "furious", blink: blinkAt(f, 4), seed: 4,
          mode: w > 0 && w < 1 ? "stroll" : "stand", phase: (f % 14) / 14, fume: f >= fMais - 6 ? fume : 0, t: f, look: -1, facing: -1 };
        if (f >= fRep && f < fMais - 6) fp.expr = f >= fTr - 2 ? "shock" : "stern";
        if (f >= fEh - 4) fp.expr = "furious";
        pose(ferr, FERRUCCIO, fp, cam);
      }
    },
  };
};

// =====================================================================================================
// 3. Le garage : la GT, le tracteur, deux mécanos, deux disques d'embrayage identiques
// =====================================================================================================
const pegTex = () => ctx("peg", 1024, 512, (g) => {
  g.fillStyle = "#c9b48a"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "rgba(80,60,40,0.4)"; for (let x = 16; x < 1024; x += 32) for (let y = 16; y < 512; y += 32) g.fillRect(x, y, 5, 5);
  g.strokeStyle = "#2a2b30"; g.lineWidth = 16; g.lineCap = "round";
  const tool = (x: number, y: number, l: number, a: number) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); g.stroke(); };
  for (let i = 0; i < 9; i++) { tool(80 + i * 100, 90, 160 + (i % 3) * 30, Math.PI / 2 + (i % 2 ? 0.1 : -0.1)); g.beginPath(); g.arc(80 + i * 100, 80, 22, 0, 7); g.stroke(); }
  g.fillStyle = "#d63a2e"; g.fillRect(60, 380, 260, 70); g.fillStyle = "#2f62ad"; g.fillRect(380, 380, 300, 70); g.fillStyle = "#f2c230"; g.fillRect(740, 380, 220, 70);
  g.strokeStyle = "#141414"; g.lineWidth = 8; g.strokeRect(60, 380, 260, 70); g.strokeRect(380, 380, 300, 70); g.strokeRect(740, 380, 220, 70);
});
const equalTex = () => ctx("equal", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#ffd21f"; g.strokeStyle = "#141414"; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#141414"; g.fillRect(66, 88, 124, 26); g.fillRect(66, 142, 124, 26);
});

export const garageSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(60, 35), sunCol: "#fff2dc", sunI: 1.5, skyCol: "#dfe8f4", gndCol: "#6a6460", hemiI: 1.3, amb: 0.2 });
  root.add(mesh(new THREE.PlaneGeometry(14, 12), toon("#ffffff", { map: gravelTex("concrete", "#9a978f") }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  root.add(box(14, 4, 0.2, toon("#d9cfb8"), [0, 2, -4.1]), box(14, 1.1, 0.24, toon("#5d7a8a"), [0, 0.55, -4.0]));
  root.add(plane(5.2, 2.6, toon("#ffffff", { map: pegTex() }), [-0.6, 2.2, -3.97]));
  root.add(box(0.2, 4, 10, toon("#d9cfb8"), [-6, 2, 1]), box(0.2, 4, 10, toon("#d9cfb8"), [6, 2, 1]));
  root.add(box(14, 0.12, 10, toon("#e8e2d2"), [0, 4.05, 1]));
  for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(0.25, 0.4, 0.2, 16, 1, true), toon("#2f4a3a", { side: THREE.DoubleSide }), [-3 + i * 3, 3.6, -0.5]); root.add(l); root.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff2cc").multiplyScalar(2) }), [-3 + i * 3, 3.5, -0.5])); }
  // établi
  root.add(box(2.6, 0.1, 0.8, toon("#8a5a34"), [0, 0.92, -3.4]), box(2.5, 0.85, 0.06, toon("#6a4a2a"), [0, 0.45, -3.05]));
  for (let i = 0; i < 3; i++) root.add(box(0.3, 0.2, 0.25, toon(["#d63a2e", "#2f62ad", "#f2c230"][i]), [-0.8 + i * 0.7, 1.07, -3.45]));
  // la GT (capot ouvert) et le tracteur
  const gt = buildGT(); gt.root.position.set(-2.9, 0, -0.9); gt.root.rotation.y = -0.5; root.add(gt.root); gt.lights(0);
  const tr = buildTractor(); tr.root.position.set(3.1, 0, -1.1); tr.root.rotation.y = Math.PI + 0.45; root.add(tr.root); tr.lights(0);
  const m1 = card(root, 1.1, 1.82, [-1.25, 0, 0.15]), m2 = card(root, 1.15, 1.8, [1.3, 0, 0.05]);
  const d1 = clutchDisc(), d2 = clutchDisc(); d1.scale.setScalar(1.6); d2.scale.setScalar(1.6); root.add(d1, d2);
  const eq = plane(0.36, 0.36, flat("#ffffff", { map: equalTex(), transparent: true, depthWrite: false }), [0, 1.25, 0.45]); eq.layers.set(NOINK); eq.renderOrder = 5; root.add(eq);
  const fog = new THREE.Fog("#cfc6b6", 30, 90);
  const fOuv = W("l'ouvrent"), fTrouv = W("trouvent"), fMeme = W("même"), fTr = W("tracteurs", 1);
  return {
    root, fog,
    update: (f, cam) => {
      // les disques sortent des machines et montent dans les mains des mécanos
      // 1) chaque mécano sort un disque de sa machine ; 2) sur « même », ils les rapprochent côte à côte au centre
      const up1 = smooth((f - (fOuv - 2)) / 14), up2 = smooth((f - (fTrouv - 2)) / 12), mid = smooth((f - (fMeme - 10)) / 12);
      d1.position.set(lerp(lerp(-1.9, -1.45, up1), -0.42, mid), lerp(lerp(0.35, 1.3, up1), 1.25, mid), lerp(lerp(-0.3, 0.2, up1), 0.3, mid));
      d1.rotation.set(0, lerp(lerp(1.2, 0.4, up1), 0.12, mid), 0.1 * up1);
      d2.position.set(lerp(lerp(2.1, 1.55, up2), 0.42, mid), lerp(lerp(0.8, 1.3, up2), 1.25, mid), lerp(lerp(-0.6, 0.15, up2), 0.3, mid));
      d2.rotation.set(0, lerp(lerp(-1.2, -0.4, up2), -0.12, mid), -0.1 * up2);
      m1.mesh.position.set(lerp(-1.25, -0.88, mid), 0, lerp(0.15, 0.05, mid)); m2.mesh.position.set(lerp(1.3, 0.9, mid), 0, 0.05);
      const eqk = clamp01((f - (fMeme - 2)) / 5);
      eq.visible = eqk > 0; eq.scale.set(eqk, eqk > 0 ? 0.7 + 0.3 * eqk + 0.15 * Math.sin(Math.min(1, eqk) * Math.PI) : 1, 1);
      pose(m1, MECHANIC, { expr: f >= fMeme ? "shock" : f >= fTrouv ? "whistle" : "neutral", blink: blinkAt(f, 21), seed: 21, wave: up1 > 0.1 ? 0.2 : undefined, look: 1 }, cam);
      pose(m2, MECHANIC2, { expr: f >= fTr - 4 ? "shock" : "neutral", blink: blinkAt(f, 24), seed: 24, wave: up2 > 0.1 ? 0.2 : undefined, look: -1, facing: -1 }, cam);
    },
  };
};

// =====================================================================================================
// 4. Les étiquettes de prix et la quincaillerie (l'ampoule à 100 €)
// =====================================================================================================
const tagTex = (key: string, l1: string, l2: string, bg: string, fg: string) => ctx("tag_" + key, 512, 340, (g) => {
  g.fillStyle = bg; g.beginPath(); g.moveTo(70, 10); g.lineTo(502, 10); g.lineTo(502, 330); g.lineTo(70, 330); g.lineTo(10, 170); g.closePath(); g.fill();
  g.strokeStyle = "#141414"; g.lineWidth = 12; g.stroke();
  g.fillStyle = "#f4efe2"; g.beginPath(); g.arc(70, 170, 18, 0, 7); g.fill(); g.stroke();
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  const fit = (t: string, px: number, y: number) => { g.font = `900 ${px}px Montserrat, sans-serif`; const w = g.measureText(t).width; if (w > 390) g.font = `900 ${Math.floor((px * 390) / w)}px Montserrat, sans-serif`; g.fillText(t, 290, y); };
  fit(l1, 64, 110); fit(l2, 96, 225);
});
const shelfTex = () => ctx("shelves", 1024, 1024, (g) => {
  const r = rng(17); g.fillStyle = "#c49a6a"; g.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 4; row++) {
    const y = 60 + row * 240; g.fillStyle = "#7a5230"; g.fillRect(0, y + 190, 1024, 26);
    for (let x = 20; x < 1000;) {
      const w = 50 + r() * 70, h = 70 + r() * 110; g.fillStyle = ["#d63a2e", "#2f62ad", "#f2c230", "#3f9a4a", "#e8e2d2", "#8a5a9a", "#e07a2a"][Math.floor(r() * 7)];
      g.fillRect(x, y + 190 - h, w, h); g.strokeStyle = "#1a1a1a"; g.lineWidth = 5; g.strokeRect(x, y + 190 - h, w, h);
      if (r() < 0.5) { g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(x + 8, y + 190 - h + 14, w - 16, 12); }
      x += w + 8;
    }
  }
});
export const shopSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(70, 40), sunCol: "#fff0d8", sunI: 1.5, skyCol: "#f4e8d4", gndCol: "#6a5040", hemiI: 1.3, amb: 0.22 });
  root.add(mesh(new THREE.PlaneGeometry(14, 10), toon("#ffffff", { map: rep(planksHD(), 4, 3) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  root.add(box(14, 4, 0.2, toon("#e8dcc0"), [0, 2, -2.6]));
  root.add(plane(5.5, 3.2, toon("#ffffff", { map: shelfTex() }), [1.6, 1.85, -2.48]));
  root.add(box(14, 0.12, 8, toon("#efe6d2"), [0, 4, 0]));
  // rail des disques avec étiquettes
  root.add(cyl(0.03, 0.03, 2.6, toon("#5d6472"), [-2.25, 2.75, 0], [0, 0, Math.PI / 2]));
  const discs = [clutchDisc(), clutchDisc()], tags: THREE.Mesh[] = [], strings: THREE.Mesh[] = [];
  const tagMats = [toon("#ffffff", { map: tagTex("tr", "TRACTEUR", "10 LIRES", "#f4efe2", "#2f6a3a"), side: THREE.DoubleSide }),
    toon("#ffffff", { map: tagTex("fe", "FERRARI", "1 000 LIRES", "#ffd21f", "#b01a18"), side: THREE.DoubleSide })];
  discs.forEach((d, i) => {
    d.scale.setScalar(2.4); root.add(d);
    const s = cyl(0.008, 0.008, 1, toon("#2a2a2a"), [0, 0, 0]); root.add(s); strings.push(s);
    const t = plane(0.9, 0.6, tagMats[i], [0, 0, 0]); root.add(t); tags.push(t);
  });
  const badgeF = plane(0.22, 0.29, ferrariBadge(), [0, 0, 0]); root.add(badgeF);
  // comptoir, ampoule, quincaillier, client
  root.add(box(2.6, 1.0, 0.8, toon("#8a5a34"), [1.4, 0.5, -0.6]), box(2.7, 0.08, 0.9, toon("#6a4026"), [1.4, 1.04, -0.6]));
  root.add(box(0.36, 0.3, 0.3, toon("#d9cfb8"), [2.3, 1.23, -0.7]), box(0.36, 0.06, 0.3, toon("#b9b09c"), [2.3, 1.4, -0.7]));
  const bulb = new THREE.Group(); bulb.position.set(1.0, 1.08, -0.35); root.add(bulb);
  bulb.add(mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff6c8") }), [0, 0.17, 0]));
  bulb.add(cyl(0.045, 0.04, 0.08, toon("#b9bec6"), [0, 0.05, 0]));
  const btag = [plane(0.36, 0.24, toon("#ffffff", { map: tagTex("b1", "AMPOULE", "1 €", "#f4efe2", "#141414"), side: THREE.DoubleSide }), [1.36, 1.25, -0.28]),
    plane(0.36, 0.24, toon("#ffffff", { map: tagTex("b100", "AMPOULE", "100 €", "#ff4a3a", "#ffffff"), side: THREE.DoubleSide }), [1.36, 1.25, -0.28])];
  btag.forEach((t) => root.add(t));
  const keeper = card(root, 1.15, 1.8, [1.95, 0, -1.4]);
  const client = card(root, 1.1, 1.78, [0.35, 0, 0.25]);
  const fog = new THREE.Fog("#e8dcc0", 30, 90);
  const fChez = W("chez"), fCent = W("cent", 0), fPay = W("payer"), fCent2 = W("cent", 1), fAmp = W("ampoule"), fVaut = W("vaut");
  return {
    root, fog,
    update: (f, cam) => {
      discs.forEach((d, i) => {
        const x = -2.75 + i * 1.0, sw = 0.12 * Math.sin((f - (i ? fChez : 700)) / 7) * Math.exp(-Math.max(0, f - (i ? fChez : 700)) / 40) * (f > (i ? fChez : 700) ? 1 : 0);
        const big = i === 1 ? 1 + 0.35 * smooth((f - (fCent - 3)) / 5) : 1;
        const hang = 2.75, len = 0.55;
        const px = x + Math.sin(sw) * len, py = hang - Math.cos(sw) * len;
        strings[i].position.set((x + px) / 2, (hang + py) / 2, 0); strings[i].scale.set(1, len, 1); strings[i].rotation.z = sw;
        d.position.set(px, py - 0.34, 0); d.rotation.set(0, 0.25 - i * 0.5, sw);
        tags[i].position.set(px + 0.05, py - 1.0 - 0.3 * (big - 1), 0.05 + 0.1 * i); tags[i].scale.setScalar(big); tags[i].rotation.set(0, 0.1 - i * 0.2, sw * 1.5);
        if (i === 1) { badgeF.position.set(px + 0.42 * big, py - 0.22, 0.08); badgeF.rotation.set(0, -0.1, sw); }
      });
      const flip = f >= fCent2 - 1;
      btag[0].visible = !flip; btag[1].visible = flip; btag[1].scale.setScalar(flip ? 1 + 0.25 * Math.max(0, 1 - (f - fCent2) / 6) : 1);
      pose(keeper, SHOPKEEPER, { expr: f >= fCent2 - 1 ? "grin" : "smile", blink: blinkAt(f, 31), seed: 31, thumb: f >= fCent2 + 2, wave: f >= fCent2 + 2 ? 0.4 : undefined, facing: -1 }, cam);
      const popk = clamp01((f - (fVaut - 6)) / 4);
      pose(client, CLIENT, { expr: f >= fAmp - 2 ? "shock" : f >= fPay ? "smile" : "neutral", blink: blinkAt(f, 33), seed: 33, pop: popk, look: 1, facing: 1 }, cam);
    },
  };
};

// =====================================================================================================
// 5. La nouvelle usine en briques (1963), le peintre et le taureau ; la porte du garage et la supercar ; ciel du Taureau
// =====================================================================================================
const bullPaint = (step: number) => ctx("bullpaint" + step, 512, 640, (g) => {
  g.clearRect(0, 0, 512, 640);
  g.save(); g.beginPath(); // coups de pinceau : on découvre le dessin de haut en bas, bord irrégulier
  const yEdge = 640 * (step / 10);
  g.moveTo(0, 0); g.lineTo(512, 0); for (let x = 512; x >= 0; x -= 32) g.lineTo(x, yEdge + (step < 10 ? 18 * Math.sin(x * 0.07 + step) : 40)); g.closePath(); g.clip();
  lamboShield(g, 16, 16, 480, true);
  g.restore();
});
const taurusTex = () => ctx("taurus", 1024, 1024, (g) => {
  g.clearRect(0, 0, 1024, 1024);
  const st: [number, number, number][] = [[512, 520, 1.6], [430, 470, 1], [380, 420, 1], [600, 470, 1], [660, 420, 1], [300, 300, 1.2], [760, 300, 1.2], [470, 600, 0.8], [560, 610, 0.8], [700, 640, 1.3], [760, 700, 1], [800, 660, 0.8], [740, 760, 0.8]];
  g.strokeStyle = "rgba(255,240,200,0.75)"; g.lineWidth = 5;
  const ln = (a: number, b: number) => { g.beginPath(); g.moveTo(st[a][0], st[a][1]); g.lineTo(st[b][0], st[b][1]); g.stroke(); };
  [[0, 1], [1, 2], [2, 5], [0, 3], [3, 4], [4, 6], [0, 7], [7, 8], [8, 0]].forEach(([a, b]) => ln(a, b));
  g.globalAlpha = 0.18; bull(g, 300, 330, 440, "#ffe8b0"); g.globalAlpha = 1;
  for (const [x, y, s] of st) { const gr = g.createRadialGradient(x, y, 0, x, y, 26 * s); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,240,200,0.9)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 26 * s, 0, 7); g.fill(); }
});
const starsTex = () => ctx("stars", 1024, 1024, (g) => { const r = rng(5); g.clearRect(0, 0, 1024, 1024); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,248,230,${0.3 + 0.6 * r()})`; g.beginPath(); g.arc(r() * 1024, r() * 1024, 1 + 2.2 * r(), 0, 7); g.fill(); } });
const slatsTex = () => ctx("slats", 256, 256, (g) => { g.fillStyle = "#b9bec6"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#7d848e"; for (let y = 0; y < 256; y += 21) g.fillRect(0, y, 256, 5); g.strokeStyle = "#1a1a1a"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246); });

export const factorySet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { ...SKY.golden, sun: [150, 6], top: "#141a4a", mid: "#5a4a8a" });
  makeLights(root, { sun: sunVec(60, 14), sunCol: "#ffb36b", sunI: 2.7, skyCol: "#7a6ab0", gndCol: "#6a4a3a", hemiI: 0.85, amb: 0.1 });
  root.add(mesh(new THREE.PlaneGeometry(6000, 6000), toon("#ffffff", { map: fieldsTex(true) }), [0, -0.03, 0], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(50, 30), toon("#ffffff", { map: gravelTex("yard2", "#9a8f84") }), [0, 0.005, 10], [-Math.PI / 2, 0, 0]));
  hills(root, "#8a6a6a"); clouds(root, 14, true, 51, 140, 500);
  for (let i = 0; i < 12; i++) { cypress(root, -40 + i * 7, 24 + (i % 2) * 3, 10 + (i % 3), "#3a5030"); }
  // bâtiment en briques ; ouverture de la porte de garage à x = 6
  const bm = toon("#ffffff", { map: rep(brick(), 6, 3) }), bmS = toon("#ffffff", { map: rep(brick(), 2, 3) });
  const DX = 6, DW = 4.4, DH = 3.3, H = 9;
  root.add(box(DX - DW / 2 + 15, H, 1, bm, [(-15 + DX - DW / 2) / 2, H / 2, -0.5]));
  root.add(box(15 - DX - DW / 2, H, 1, bmS, [(15 + DX + DW / 2) / 2, H / 2, -0.5]));
  root.add(box(DW, H - DH, 1, bmS, [DX, DH + (H - DH) / 2, -0.5]));
  const vol = toon("#a8543e"), xl = DX - DW / 2, xr = DX + DW / 2;
  root.add(box(xl + 15, H, 20, vol, [(-15 + xl) / 2, H / 2, -11]), box(15 - xr, H, 20, vol, [(15 + xr) / 2, H / 2, -11]), box(DW, H, 13.8, vol, [DX, H / 2, -14.1]));
  root.add(box(30.6, 0.5, 1.4, toon("#e8dcc4"), [0, H + 0.25, -0.5]));
  root.add(plane(9, 2.64, toon("#ffffff", { map: textTex("autolambo2", ["AUTOMOBILI", "LAMBORGHINI"], { w: 1024, h: 300, bg: "#16131a", fg: L_GOLD, border: L_GOLD, size: 0.34 }) }), [0.6, 7.15, 0.03]));
  root.add(plane(1.6, 0.8, toon("#ffffff", { map: textTex("1963", ["1963"], { w: 512, h: 256, bg: "#f4efe2", fg: "#16131a", border: "#16131a", size: 0.6 }) }), [DX - 3.4, 2.0, 0.03]));
  for (let i = 0; i < 4; i++) root.add(plane(1.6, 1.4, toon("#2a3550"), [-13 + i * 2.3, 2.4, 0.02]));
  // intérieur sombre du garage + la supercar
  root.add(box(DW, 0.05, 7, flat("#2a2630"), [DX, 0.02, -3.5]));
  root.add(box(0.2, DH, 7, flat("#1c1a22"), [DX - DW / 2 + 0.1, DH / 2, -3.5]), box(0.2, DH, 7, flat("#1c1a22"), [DX + DW / 2 - 0.1, DH / 2, -3.5]));
  root.add(box(DW, 0.2, 7, flat("#18161d"), [DX, DH, -3.5]), box(DW, DH, 0.2, flat("#141219"), [DX, DH / 2, -7]));
  const door = plane(DW, DH, toon("#ffffff", { map: rep(slatsTex(), 1, 3) }), [DX, DH / 2, 0.02]); root.add(door);
  const miura = buildMiura(); miura.root.position.set(DX, 0, -3.2); miura.root.rotation.y = -Math.PI / 2; root.add(miura.root);
  // la peinture du taureau + échafaudage + peintre
  const PX = -6.5, PY = 4.3, pw = 3.4, ph = 4.25;
  const paintM = new THREE.MeshBasicMaterial({ map: bullPaint(0), transparent: true, alphaTest: 0.05 });
  const paintP = plane(pw, ph, paintM, [PX, PY, 0.04]); paintP.layers.set(NOINK); root.add(paintP);
  root.add(box(4.5, 0.12, 1.0, toon("#c98a4a"), [PX + 1.2, 2.3, 0.7]));
  for (const sx of [-1, 1]) for (const sz of [0.3, 1.1]) root.add(cyl(0.05, 0.05, 2.3, toon("#7d848e"), [PX + 1.2 + sx * 2.1, 1.15, sz]));
  root.add(cyl(0.03, 0.03, 4.4, toon("#7d848e"), [PX + 1.2, 2.9, 1.15], [0, 0, Math.PI / 2]));
  const painter = card(root, 1.1, 1.8, [PX + 1.45, 2.36, 0.75]);
  root.add(cyl(0.16, 0.14, 0.3, toon("#e2b23c"), [PX + 2.3, 2.51, 0.5]));
  // ciel : étoiles + constellation du Taureau (vers le zénith, côté façade)
  const stars = plane(900, 900, new THREE.MeshBasicMaterial({ map: starsTex(), transparent: true, depthWrite: false, fog: false }), [0, 500, -300], [Math.PI / 2.6, 0, 0]);
  const taurus = plane(260, 260, new THREE.MeshBasicMaterial({ map: taurusTex(), transparent: true, depthWrite: false, fog: false, color: new THREE.Color("#ffffff").multiplyScalar(1.6) }), [-6, 420, -150], [Math.PI / 2.4, 0, 0]);
  for (const s of [stars, taurus]) { s.layers.set(NOINK); s.renderOrder = -5; root.add(s); }
  const glare = fxCard(root, 6);
  const fog = new THREE.Fog("#e4a07a", 120, 1400);
  const fLogo = W("logo"), fTau = W("taureau"), fSig = W("signe"), fMiu = W("miura"), fSup = W("supercar");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      // le peintre peint le taureau entre « logo » et « taureau »
      const step = Math.round(10 * clamp01((f - (fLogo - 26)) / (fTau - fLogo + 24)));
      paintM.map = bullPaint(step); paintP.visible = step > 0;
      const stroke = f < fTau ? 0.5 + 0.5 * Math.sin(f * 0.6) : 0.2;
      pose(painter, PAINTER, { expr: f >= fTau ? "proud" : "whistle", blink: blinkAt(f, 41), seed: 41, brush: f < fTau + 4 ? stroke : undefined, thumb: f >= fTau + 4, wave: f >= fTau + 4 ? 0.5 : undefined, facing: -1 }, cam);
      // constellation : apparaît sur « signe astrologique »
      const sk = clamp01((f - (fSig - 6)) / 12);
      (taurus.material as THREE.MeshBasicMaterial).opacity = sk; taurus.visible = sk > 0;
      (stars.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.5 * sk;
      // porte du garage qui se lève, la supercar phares allumés, sortie sur « supercar »
      const up = smooth((f - (fMiu - 8)) / 16);
      door.scale.y = Math.max(0.001, 1 - up); door.position.y = DH - (DH * (1 - up)) / 2;
      miura.lights(f >= fMiu - 2 ? 1 : 0);
      const out = smooth((f - fSup) / 30);
      miura.root.position.z = -3.2 + 4.6 * out; miura.spin(out * 4.6 / 0.34);
      miura.body.rotation.z = f >= fSup && f < fSup + 12 ? 0.04 * Math.sin(((f - fSup) / 12) * Math.PI) : 0;
      miura.body.position.y = f >= fMiu - 2 ? 0.006 * Math.sin(f * 2.3) : 0;
      glare.mesh.visible = false;
    },
  };
};
