// Décors au sol : aéroport (1983), réservoir en coupe (retour en arrière), marché aux cerises, piste de Gimli.
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, signTex, Card, blinkAt, smooth, clamp01, lerp, V } from "./kit";
import { buildPlane, GROUND_Y } from "./plane";
import { makeSky, makeLights, SKY, sunVec, CLOUD_DAYP, CLOUD_GOLDP } from "./env";
import { drawChar, WORKER, MECHANIC, MERCHANT, CLIENT, KIDO, FOLKS, puff, sparks, Pose } from "./cast";
import { SetObj } from "./sets";
import { W } from "./story";
import { rng } from "./paint";
import { cloudSprite } from "./env";

// ---------- textures de sol ----------
const asphalt = () => ctx("asphalt", 1024, 1024, (g) => {
  const r = rng(3); g.fillStyle = "#6c6f78"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(40,42,50,0.25)" : "rgba(150,152,160,0.2)"; g.fillRect(r() * 1024, r() * 1024, 3 + r() * 6, 3 + r() * 6); }
  g.strokeStyle = "rgba(30,30,36,0.55)"; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 1024); g.moveTo(0, i * 256); g.lineTo(1024, i * 256); g.stroke(); }
}, [40, 40]);
const grass = (key: string, c0: string, c1: string) => ctx("grass_" + key, 512, 512, (g) => {
  const r = rng(9); g.fillStyle = c0; g.fillRect(0, 0, 512, 512);
  g.filter = "blur(18px)";
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? c1 : "rgba(0,0,0,0.10)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 40 + 60 * r(), 30 + 40 * r(), 0, 0, 7); g.fill(); }
  g.filter = "none";
  for (let i = 0; i < 300; i++) { g.strokeStyle = "rgba(30,40,10,0.25)"; g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 7); g.stroke(); }
}, [60, 60]);
const runwayTex = () => ctx("runway", 512, 2048, (g) => {
  g.fillStyle = "#8a8a8c"; g.fillRect(0, 0, 512, 2048);
  const r = rng(4); for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,58,60,0.22)" : "rgba(190,188,182,0.2)"; g.fillRect(r() * 512, r() * 2048, 3 + r() * 6, 3 + r() * 6); }
  g.strokeStyle = "rgba(50,48,50,0.5)"; g.lineWidth = 3; for (let y = 0; y <= 2048; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = "#f2efe6"; g.fillRect(16, 0, 10, 2048); g.fillRect(486, 0, 10, 2048);
  for (let y = 0; y < 2048; y += 512) g.fillRect(250, y + 60, 12, 260);
  g.fillStyle = "rgba(30,28,30,0.35)"; for (let i = 0; i < 6; i++) g.fillRect(150 + i * 40 + r() * 20, 300 + r() * 1200, 8, 300 + r() * 400);
}, [1, 12]);

const flagTex = () => ctx("flagCA", 512, 256, (g) => {
  g.fillStyle = "#d52b1e"; g.fillRect(0, 0, 128, 256); g.fillRect(384, 0, 128, 256);
  g.fillStyle = "#ffffff"; g.fillRect(128, 0, 256, 256);
  g.fillStyle = "#d52b1e"; g.beginPath();
  const pts = [[0, -95], [14, -62], [32, -70], [24, -24], [50, -52], [56, -40], [84, -46], [74, -16], [88, -8], [44, 26], [52, 46], [8, 40], [8, 90], [-8, 90], [-8, 40], [-52, 46], [-44, 26], [-88, -8], [-74, -16], [-84, -46], [-56, -40], [-50, -52], [-24, -24], [-32, -70], [-14, -62]];
  pts.forEach(([x, y], i) => (i ? g.lineTo(256 + x, 128 + y) : g.moveTo(256 + x, 128 + y))); g.closePath(); g.fill();
});

const tree = (root: THREE.Object3D, x: number, z: number, h: number, col: string) => {
  root.add(cyl(0.25 * h / 8, 0.35 * h / 8, h * 0.4, toon("#5a3b2a"), [x, h * 0.2, z]));
  root.add(mesh(new THREE.IcosahedronGeometry(h * 0.32, 0), toon(col), [x, h * 0.62, z]));
};

const fuelTruck = (root: THREE.Object3D, x: number, z: number, yaw: number, counter = false) => {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = yaw; root.add(t);
  const body = toon("#ff8a2a"), dark = toon("#2b2e36"), white = toon("#f3f1ec");
  t.add(box(2.6, 2.4, 2.5, body, [3.2, 1.7, 0]));
  t.add(box(1.0, 1.0, 2.3, flat("#3a5a8a"), [4.0, 2.3, 0]));
  t.add(mesh(new THREE.CylinderGeometry(1.25, 1.25, 7, 24), white, [-1.8, 2.0, 0], [0, 0, Math.PI / 2]));
  t.add(box(8.2, 0.4, 2.2, dark, [0.4, 0.6, 0]));
  for (const wx of [3.4, -0.8, -3.6]) for (const s of [-1, 1]) t.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 16), dark, [wx, 0.55, 1.1 * s], [Math.PI / 2, 0, 0]));
  t.add(box(7, 0.25, 0.04, toon("#1d2b57"), [-1.8, 1.6, 1.27]));
  if (counter) t.add(plane(1.6, 0.8, flat("#ffffff", { map: signTex("counter", "22 300", { w: 512, h: 256, bg: "#0e1a12", fg: "#7dff9a", size: 0.56, border: "#c9ced6" }) }), [1.2, 2.2, 1.27]));
  return t;
};

// ---------- 3. l'aéroport en 1983 (jour) ----------
export const airportSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = makeSky(SKY.day); root.add(skyM);
  makeLights(root, { sun: sunVec(130, 38), sunCol: "#fff0d8", sunI: 2.4, skyCol: "#8fb0e0", gndCol: "#5f6068", hemiI: 0.8, amb: 0.1 });
  root.add(mesh(new THREE.PlaneGeometry(1600, 1600), toon("#ffffff", { map: asphalt() }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const gr = mesh(new THREE.PlaneGeometry(6000, 6000), toon("#ffffff", { map: grass("day", "#6f8a46", "#86a052") }), [0, -0.25, 0], [-Math.PI / 2, 0, 0]); root.add(gr);
  // lignes jaunes de roulage
  for (let i = 0; i < 30; i++) root.add(box(4, 0.02, 0.35, toon("#f2c230"), [-60 + i * 6, 0.02, 9]));
  // aérogare + tour + drapeau
  const term = new THREE.Group(); term.position.set(10, 0, -55); root.add(term);
  const wallT = ctx("termwall", 1024, 256, (g) => { g.fillStyle = "#d9d2c2"; g.fillRect(0, 0, 1024, 256); g.fillStyle = "#2c3a58"; for (let i = 0; i < 24; i++) g.fillRect(16 + i * 42, 70, 28, 110); g.fillStyle = "#b9b09c"; g.fillRect(0, 0, 1024, 30); });
  term.add(box(120, 14, 22, toon("#ffffff", { map: wallT }), [0, 7, 0]));
  term.add(box(124, 1.2, 24, toon("#b9b09c"), [0, 14.6, 0]));
  term.add(cyl(3, 3.5, 30, toon("#cfc6b2"), [48, 15, 6]), cyl(6, 5, 5, toon("#3f5f86"), [48, 32, 6]), cyl(6.4, 6.4, 1, toon("#cfc6b2"), [48, 35, 6]));
  root.add(cyl(0.15, 0.15, 14, toon("#d9dde3"), [-14, 7, -36]));
  const flag = plane(6, 3, toon("#ffffff", { map: flagTex(), side: THREE.DoubleSide }), [-10.9, 12.3, -36]); root.add(flag);
  for (let i = 0; i < 9; i++) tree(root, -160 + i * 40 + (i % 2) * 9, -95 - (i % 3) * 12, 14 + (i % 3) * 4, "#4f7a3a");
  // le 767 garé, nez vers +X
  const pl = buildPlane(); pl.root.position.set(0, -GROUND_Y, 0); root.add(pl.root);
  fuelTruck(root, -6, 16, Math.PI, false);
  // panneau MILES -> KM + ouvrier
  const sign = new THREE.Group(); sign.position.set(-34, 0, 22); sign.rotation.y = 0.35; root.add(sign);
  sign.add(cyl(0.08, 0.08, 3.2, toon("#9aa0aa"), [-1.1, 1.6, 0]), cyl(0.08, 0.08, 3.2, toon("#9aa0aa"), [1.1, 1.6, 0]));
  const miles = plane(2.8, 1.3, toon("#ffffff", { map: signTex("miles", "MILES", { w: 512, h: 240, bg: "#f4f1e8", fg: "#1d2b57", size: 0.5, border: "#1d2b57" }) }), [0, 3.4, 0.1]);
  const km = plane(2.8, 1.3, toon("#ffffff", { map: signTex("km", "KM", { w: 512, h: 240, bg: "#2f7a4a", fg: "#ffffff", size: 0.62, border: "#ffffff" }) }), [0, 3.4, 0.12]);
  sign.add(miles, km);
  const ladder = new THREE.Group(); ladder.position.set(1.9, 0, 0.6); sign.add(ladder);
  for (const s of [-1, 1]) ladder.add(box(0.08, 3.0, 0.08, toon("#d9a441"), [0.3 * s, 1.5, 0]));
  for (let i = 0; i < 6; i++) ladder.add(box(0.6, 0.06, 0.06, toon("#d9a441"), [0, 0.4 + i * 0.5, 0]));
  const worker = new Card(1.1, 1.84); worker.mesh.position.set(1.9, 1.1, 0.9); sign.add(worker.mesh);
  const clouds = new THREE.Group(); root.add(clouds);
  const r = rng(21);
  for (let i = 0; i < 26; i++) {
    const w = 40 + 60 * r(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: cloudSprite(1 + (i % 9), CLOUD_DAYP), transparent: true, depthWrite: false }));
    m.position.set(-80 + 160 * r(), 120 + 60 * r(), -60 + 120 * r()); m.layers.set(NOINK); clouds.add(m);
  }
  const fog = new THREE.Fog("#b9cfe6", 120, 1500);
  const fMet = W("métrique"), fCan = W("canada");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      clouds.children.forEach((c) => c.lookAt(cam.position));
      flag.rotation.y = 0.1 * Math.sin(f / 9);
      pl.spin([0, 0]);
      // le panneau : MILES descend, KM arrive (sur « métrique »)
      const u = smooth((f - (fMet - 6)) / 8);
      miles.position.y = 3.4 - 3.2 * u; miles.rotation.z = 0.6 * u; miles.visible = u < 0.98;
      km.visible = f >= fMet - 2; km.scale.setScalar(f >= fMet - 2 ? Math.min(1, 0.7 + 0.3 * clamp01((f - fMet + 2) / 3)) : 1);
      const wp: Pose = { mode: "stand", expr: f >= fMet ? "grin" : f >= fCan ? "whistle" : "neutral", blink: blinkAt(f, 21), seed: 22, wave: f >= fMet - 8 && f < fMet + 10 ? 0.6 : undefined };
      worker.draw(JSON.stringify(wp), (p) => drawChar(p, WORKER, wp)); worker.face(cam);
    },
  };
};

// ---------- 4. retour en arrière : le plein (camion, bouchon, réservoir en coupe) ----------
export const tankSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = makeSky(SKY.day); root.add(skyM);
  makeLights(root, { sun: sunVec(140, 40), sunCol: "#fff0d8", sunI: 2.2, skyCol: "#a9bcd8", gndCol: "#5f6068", hemiI: 0.9, amb: 0.15 });
  root.add(mesh(new THREE.PlaneGeometry(1600, 1600), toon("#ffffff", { map: asphalt() }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  // bout d'aile vu du dessus avec le bouchon
  const wingM = toon("#c3c9d3");
  root.add(box(30, 0.6, 7, wingM, [0, 4.2, 0]));
  root.add(cyl(0.32, 0.32, 0.08, toon("#9aa0aa"), [0, 4.54, 0]), cyl(0.2, 0.2, 0.1, flat("#05060a"), [0, 4.56, 0]));
  const truck = fuelTruck(root, -2, 9, Math.PI / 2 + 0.25, true);
  void truck;
  // tuyau : tube du camion au bouchon + pistolet
  const curve = new THREE.CatmullRomCurve3([V(-0.6, 2.2, 7.2), V(-0.6, 3.4, 5.5), V(-0.3, 5.6, 2.5), V(0, 5.4, 1.0), V(0, 5.05, 0.62)]);
  root.add(mesh(new THREE.TubeGeometry(curve, 40, 0.09, 10), toon("#22242a")));
  root.add(box(0.22, 0.5, 0.2, toon("#ffb02e"), [0, 4.85, 0.5], [0.5, 0, 0]));
  // réservoir en coupe, plus bas (on y entre par le bouchon)
  const tank = new THREE.Group(); tank.position.set(0, -40, 0); root.add(tank);
  tank.add(mesh(new THREE.BoxGeometry(40, 30, 40), new THREE.MeshBasicMaterial({ color: "#141a2e", side: THREE.BackSide, fog: false }), [0, 3, 4]));
  const tw = toon("#3a4466"), tl = toon("#4c5880"), TW = 5.2, TH = 9;
  tank.add(box(TW, 0.3, 5, tw, [0, -0.15, 0]), box(TW, 0.3, 5, tw, [0, TH + 0.15, 0]), box(0.3, TH + 0.3, 5, tl, [-TW / 2 - 0.1, TH / 2, 0]), box(0.3, TH + 0.3, 5, tl, [TW / 2 + 0.1, TH / 2, 0]), box(TW + 0.5, TH + 0.3, 0.3, tw, [0, TH / 2, -2.6]));
  for (let i = 1; i < TH; i++) tank.add(box(0.06, 0.06, 4.9, toon("#2a3150"), [-TW / 2 + 0.2, i, 0]));
  // graduation : ligne « 22 300 KG » tout en haut
  const NEED = TH - 1.1;
  const need = new THREE.Group(); need.position.set(0, NEED, -2.42); tank.add(need);
  need.add(box(TW - 0.3, 0.1, 0.05, flat("#7dff9a"), [0, 0, 0]));
  need.add(plane(3.4, 0.85, flat("#ffffff", { map: signTex("need", "22 300 KG", { w: 640, h: 160, bg: "#0e1a12", fg: "#7dff9a", size: 0.62, border: "#7dff9a" }) }), [0, 0.6, 0.03]));
  const fuelM = toon("#ffa23a", { emissive: "#ff7a1a", ei: 0.35 });
  const liquid = box(TW - 0.1, 1, 4.9, fuelM, [0, 0.5, 0]); tank.add(liquid);
  const lb = plane(3.2, 0.8, flat("#ffffff", { map: signTex("lb", "22 300 LB", { w: 640, h: 160, bg: "#3a1a0a", fg: "#ffd27a", size: 0.62, border: "#ffd27a" }), transparent: true }), [-0.6, 0, -2.38]);
  tank.add(lb);
  const stream = cyl(0.16, 0.16, 1, fuelM, [1.7, 0, 0.3]); tank.add(stream);
  const drop = mesh(new THREE.SphereGeometry(0.14, 12, 10), fuelM, [1.7, TH, 0.3]); tank.add(drop);
  const fog = new THREE.Fog("#b9cfe6", 150, 1500);
  const fKg = W("kilos", 1), fMis = W("mis"), fLiv = W("livres");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      need.visible = f >= fKg - 2; need.scale.setScalar(need.visible ? Math.min(1, 0.6 + 0.4 * clamp01((f - fKg + 2) / 4)) : 1);
      const fill = smooth((f - fMis) / (fLiv - fMis)) * 0.5 * NEED + 0.25;
      liquid.scale.y = fill; liquid.position.y = fill / 2;
      lb.visible = f >= fLiv - 3; lb.position.y = fill + 0.45; lb.scale.setScalar(1 + 0.25 * Math.max(0, 1 - (f - fLiv + 3) / 6));
      stream.visible = f >= fMis - 4 && f < fLiv + 1;
      const top = TH, h = top - fill; stream.scale.y = h; stream.position.y = fill + h / 2;
      const d = (f - fLiv) / 12; drop.visible = d >= 0 && d < 1; drop.position.y = top - (top - fill) * d * d;
    },
  };
};

// ---------- 5. le marché aux cerises ----------
export const marketSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = makeSky(SKY.day); root.add(skyM);
  makeLights(root, { sun: sunVec(60, 45), sunCol: "#fff0d8", sunI: 2.3, skyCol: "#9fbde6", gndCol: "#6a5a4a", hemiI: 0.8, amb: 0.12 });
  const cob = ctx("cobbles", 512, 512, (g) => { const r = rng(6); g.fillStyle = "#8a7f74"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 32) { g.fillStyle = ["#a39585", "#988b7c", "#ab9e8e"][Math.floor(r() * 3)]; g.beginPath(); g.roundRect(x + 2 + ((y / 32) % 2) * 16, y + 2, 28, 28, 8); g.fill(); } }, [30, 30]);
  root.add(mesh(new THREE.PlaneGeometry(300, 300), toon("#ffffff", { map: cob }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  // étal
  const stall = new THREE.Group(); root.add(stall);
  stall.add(box(3.2, 0.9, 1.1, toon("#8a5a34"), [0, 0.45, 0]), box(3.3, 0.06, 1.2, toon("#f4efe6"), [0, 0.93, 0]));
  for (const s of [-1, 1]) stall.add(cyl(0.05, 0.05, 2.6, toon("#6b4a3a"), [1.55 * s, 1.3, -0.5]), cyl(0.05, 0.05, 2.3, toon("#6b4a3a"), [1.55 * s, 1.15, 0.55]));
  const awn = ctx("awning", 512, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4efe6" : "#d6403a"; g.fillRect(i * 64, 0, 64, 256); } });
  stall.add(mesh(new THREE.BoxGeometry(3.6, 0.06, 1.6), toon("#ffffff", { map: awn }), [0, 2.55, 0.1], [0.25, 0, 0]));
  const cherryTex = ctx("cherries", 256, 256, (g) => { const r = rng(8); g.fillStyle = "#5a1020"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 160; i++) { const x = r() * 256, y = r() * 256; g.fillStyle = ["#c0182a", "#a01022", "#d42a3a"][i % 3]; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(x - 4, y - 4, 3, 0, 7); g.fill(); } });
  for (const [x, z] of [[-1.1, -0.2], [-0.4, -0.25], [1.05, -0.2]]) { stall.add(box(0.6, 0.25, 0.45, toon("#b9874f"), [x, 1.08, z])); stall.add(box(0.56, 0.02, 0.41, toon("#ffffff", { map: cherryTex }), [x, 1.21, z])); }
  stall.add(plane(1.3, 0.5, toon("#ffffff", { map: signTex("prix", "CERISES 1 KG", { w: 640, h: 240, bg: "#2a2a2a", fg: "#ffffff", size: 0.36, border: "#d9a441" }) }), [-0.7, 1.55, -0.45]));
  // balance + sachet
  const scale = new THREE.Group(); scale.position.set(0.35, 0.96, 0.15); stall.add(scale);
  scale.add(box(0.5, 0.25, 0.4, toon("#e9e6dc"), [0, 0.125, 0]), box(0.56, 0.03, 0.46, toon("#c9ced6"), [0, 0.27, 0]));
  const dialT = ctx("scaledial", 512, 512, (g) => {
    g.fillStyle = "#fbf7ee"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.strokeStyle = "#1a1a1a"; g.lineWidth = 14; g.stroke();
    g.fillStyle = "#1a1a1a"; g.font = "800 46px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let k = 0; k <= 4; k++) { const a = -Math.PI * 0.75 + (k / 4) * Math.PI * 1.5 - Math.PI / 2 + Math.PI / 2; g.fillText(String(k * 250), 256 + 175 * Math.sin(a), 256 - 175 * Math.cos(a)); }
    g.font = "900 64px Montserrat, sans-serif"; g.fillText("g", 256, 380);
  });
  const dial = mesh(new THREE.CircleGeometry(0.17, 32), flat("#ffffff", { map: dialT }), [0, 0.13, 0.205]); scale.add(dial);
  const sneedle = new THREE.Group(); sneedle.position.set(0, 0.13, 0.21); scale.add(sneedle);
  sneedle.add(box(0.008, 0.13, 0.004, flat("#d6403a"), [0, 0.06, 0]));
  const readout = plane(0.36, 0.11, flat("#ffffff", { map: signTex("500g", "500 g", { w: 512, h: 160, bg: "#0e1a12", fg: "#7dff9a", size: 0.62, border: "#c9ced6" }) }), [0, 0.57, 0.0]);
  scale.add(readout);
  const bag = new THREE.Group(); scale.add(bag);
  const bagT = ctx("bag", 256, 256, (g) => { g.fillStyle = "#e8d2a8"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#8a6a3a"; g.lineWidth = 6; g.strokeRect(10, 10, 236, 236); g.fillStyle = "#c0182a"; g.beginPath(); g.arc(128, 140, 34, 0, 7); g.fill(); g.strokeStyle = "#3a6a2a"; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 106); g.quadraticCurveTo(140, 70, 170, 60); g.stroke(); });
  bag.add(box(0.14, 0.17, 0.1, toon("#ffffff", { map: bagT }), [0, 0.37, 0]));
  const merch = new Card(1.25, 2.08), client = new Card(1.1, 1.84);
  merch.mesh.position.set(0.2, 0, -0.9); client.mesh.position.set(-0.9, 0, 1.25); root.add(merch.mesh, client.mesh);
  // fond : façades
  const fac = ctx("facades", 1024, 512, (g) => { const cols = ["#d9a441", "#c25a4a", "#e6d2b0", "#7a9ab0"]; for (let i = 0; i < 4; i++) { g.fillStyle = cols[i]; g.fillRect(i * 256, 0, 256, 512); g.fillStyle = "#2c3a58"; for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) g.fillRect(i * 256 + 40 + k * 110, 60 + j * 140, 60, 90); g.strokeStyle = "#1a1a1a"; g.lineWidth = 6; g.strokeRect(i * 256, 0, 256, 512); } });
  root.add(box(30, 14, 1, toon("#ffffff", { map: fac }), [0, 7, -7]));
  const fog = new THREE.Fog("#b9cfe6", 60, 600);
  const fBag = W("repartir"), fLivre = W("livre", 1), fC = W("cerises");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      const u = clamp01((f - (fBag - 6)) / 7), land = u * u;
      bag.visible = f >= fBag - 6; bag.position.y = 0.8 * (1 - land); bag.position.x = 0;
      const settle = smooth((f - fBag + 1) / 18);
      sneedle.rotation.z = 0.75 * Math.PI * (1 - settle) + 0.1 * Math.sin((f - fBag) * 0.8) * (1 - settle) * (f > fBag ? 1 : 0);
      readout.visible = f >= fLivre - 2;
      const mp: Pose = { mode: "stand", expr: f >= fBag ? "smile" : "neutral", blink: blinkAt(f, 31), seed: 32, wave: f >= fBag - 10 && f < fBag + 6 ? 0.5 : undefined };
      const cp: Pose = { mode: "stand", expr: f >= fLivre ? "stern" : f >= fC ? "smile" : "neutral", blink: blinkAt(f, 41), seed: 42, look: f >= fBag ? 1 : 0 };
      merch.draw(JSON.stringify(mp), (p) => drawChar(p, MERCHANT, mp)); client.draw(JSON.stringify(cp), (p) => drawChar(p, CLIENT, cp));
      merch.face(cam); client.face(cam);
    },
  };
};

// ---------- 6. Gimli : l'ancienne base, la course de dragsters, l'atterrissage ----------
export const PLANE_STOP = 120;
export const planeAt = (f: number) => {
  // sol : de x=36 (image 1143, 4 m/i) à l'arrêt x=120 (1185) ; avant : 4 m/i, posé à 1138, descente depuis 1011
  if (f >= 1143) { const u = clamp01((f - 1143) / 42); return { x: 120 - 84 * (1 - u) ** 2, y: -GROUND_Y, pitch: -0.096 * smooth((f - 1143) / 4), v: 4 * (1 - u) }; }
  const x = 36 - 4 * (1143 - f);
  const air = clamp01((1138 - f) / 127);
  return { x, y: -GROUND_Y + 66 * air ** 1.3, pitch: f < 1138 ? 0.05 : 0.02, v: 4 };
};

const dragster = (col: string) => {
  const g = new THREE.Group(), c = toon(col), d = toon("#1f1f24");
  g.add(box(5.2, 0.35, 0.7, c, [0, 0.55, 0]), box(1.2, 0.5, 0.8, c, [-1.2, 0.85, 0]), box(0.5, 0.5, 1.6, d, [-2.5, 1.6, 0]));
  g.add(cyl(0.05, 0.05, 0.9, d, [-2.5, 1.1, 0]));
  for (const s of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.6, 18), d, [-1.9, 0.65, 0.75 * s], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 14), d, [2.3, 0.28, 0.45 * s], [Math.PI / 2, 0, 0])); }
  g.add(mesh(new THREE.SphereGeometry(0.3, 12, 10), toon("#f4f3ee"), [-1.1, 1.25, 0]));
  return g;
};

const chair = (root: THREE.Object3D, x: number, z: number) => {
  const m = toon("#3f8ab0"), fr = toon("#c9ced6");
  root.add(box(0.55, 0.05, 0.5, m, [x, 0.45, z]), box(0.55, 0.5, 0.05, m, [x, 0.72, z + 0.24]));
  for (const sx of [-1, 1]) root.add(box(0.03, 0.62, 0.03, fr, [x + 0.25 * sx, 0.3, z - 0.15]), box(0.03, 0.9, 0.03, fr, [x + 0.25 * sx, 0.45, z + 0.24]));
};

export const gimliSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = makeSky({ ...SKY.golden, sun: [185, 6] }); root.add(skyM);
  makeLights(root, { sun: sunVec(200, 9), sunCol: "#ffb36b", sunI: 3.0, skyCol: "#7a6ab0", gndCol: "#6a4a3a", hemiI: 0.75, amb: 0.08 });
  root.add(mesh(new THREE.PlaneGeometry(8000, 8000), toon("#ffffff", { map: grass("gold", "#7d7a3a", "#948c46") }), [0, -0.05, 0], [-Math.PI / 2, 0, 0]));
  const rw = mesh(new THREE.PlaneGeometry(46, 2400), toon("#ffffff", { map: runwayTex() }), [-700, 0, 0], [-Math.PI / 2, 0, Math.PI / 2]); root.add(rw);
  // glissière + pneus le long de la piste de course
  for (let i = 0; i < 60; i++) root.add(box(4, 0.35, 0.12, toon("#c9ced6"), [-40 + i * 4.2, 0.6, 21]), box(0.12, 0.6, 0.12, toon("#6b6f78"), [-40 + i * 4.2, 0.3, 21]));
  for (let i = 0; i < 14; i++) for (let k = 0; k < 2; k++) root.add(mesh(new THREE.TorusGeometry(0.4, 0.18, 8, 16), toon(i % 2 ? "#f4f3ee" : "#1f1f24"), [10 + i * 14, 0.2 + k * 0.32, 22.5], [Math.PI / 2, 0, 0]));
  // base militaire : hangars, tour, château d'eau, panneau GIMLI
  const hangarM = toon("#8a9098"), roofM = toon("#6b5a4a");
  for (let i = 0; i < 4; i++) {
    const hx = -160 + i * 75;
    root.add(box(48, 14, 30, hangarM, [hx, 7, -95]));
    root.add(mesh(new THREE.CylinderGeometry(15, 15, 48, 20, 1, false, 0, Math.PI), roofM, [hx, 14, -95], [0, 0, Math.PI / 2]));
    root.add(box(30, 11, 0.3, toon("#4a5058"), [hx, 5.5, -79.8]));
  }
  root.add(cyl(2.5, 3, 22, toon("#b9b09c"), [120, 11, -110]), cyl(4.5, 4, 4, toon("#3f5f86"), [120, 24, -110]));
  root.add(cyl(0.6, 0.6, 26, toon("#9aa0aa"), [250, 13, -130]), mesh(new THREE.SphereGeometry(7, 20, 14), toon("#d9dde3"), [250, 28, -130]));
  const gsign = new THREE.Group(); gsign.position.set(135, 0, -62); root.add(gsign);
  gsign.add(cyl(0.3, 0.3, 9, toon("#6b6f78"), [-7, 4.5, 0]), cyl(0.3, 0.3, 9, toon("#6b6f78"), [7, 4.5, 0]));
  gsign.add(box(18, 6, 0.4, toon("#f4f1e8"), [0, 10, 0]));
  gsign.add(plane(17, 5.2, toon("#ffffff", { map: signTex("gimli", "GIMLI", { w: 1024, h: 300, bg: "#f4f1e8", fg: "#c0241a", size: 0.72, border: "#1d2b57" }) }), [0, 10, 0.22]));
  for (let i = 0; i < 26; i++) tree(root, -300 + i * 26 + (i % 3) * 7, 95 + (i % 4) * 14, 12 + (i % 3) * 5, "#5f6a2a");
  // public : chaises pliantes, familles, campeurs, l'enfant à la glace
  const fam: { c: Card; o: number; sit: boolean; seed: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const x = 112 + i * 6.5 + (i % 2) * 1.5, z = 26 + (i % 3) * 2.2, sit = i % 4 !== 1;
    if (sit) chair(root, x, z + 0.15);
    const c = new Card(sit ? 1.1 : 1.1, sit ? 1.83 : 1.83); c.mesh.position.set(x, sit ? 0.08 : 0, z); root.add(c.mesh);
    fam.push({ c, o: i % FOLKS.length, sit, seed: 50 + i });
  }
  for (let i = 0; i < 5; i++) { const cx = 115 + i * 17; root.add(box(6, 2.6, 2.6, toon(["#f4f1e8", "#d9a441", "#7a9ab0", "#c25a4a", "#e6d2b0"][i]), [cx, 1.7, 40]), box(2.2, 1.6, 2.4, toon("#2c3a58"), [cx + 3.4, 1.2, 40])); }
  const kid = new Card(0.85, 1.42); kid.mesh.position.set(170, 0, 24); root.add(kid.mesh);
  // spectateurs accourus près de l'avion (tableau final)
  const run = [[166.1, 18.3], [162.4, 20.5], [161.8, 17.75], [159.1, 17.3], [156.5, 19.2]].map(([x, z], i) => {
    const c = new Card(1.1, 1.83); c.mesh.position.set(x, 0, z); root.add(c.mesh); return { c, o: (i + 2) % FOLKS.length, seed: 80 + i };
  });
  // dragsters
  const d1 = dragster("#f2c230"), d2 = dragster("#d6403a"); root.add(d1, d2);
  const smoke1 = new Card(4, 4, 600, 600, 0.4, false), smoke2 = new Card(4, 4, 600, 600, 0.4, false); root.add(smoke1.mesh, smoke2.mesh);
  // l'avion
  const pl = buildPlane(); root.add(pl.root);
  const spark = [new Card(5, 5, 600, 600, 0.45, false), new Card(4, 4, 600, 600, 0.45, false)]; spark.forEach((s) => root.add(s.mesh));
  const dust = new Card(9, 9, 600, 600, 0.4, false); root.add(dust.mesh);
  const fog = new THREE.Fog("#e4a07a", 180, 1800);
  const fVoit = W("voitures"), fPiste = W("piste"), fSurn = W("surnom"), fFam = W("familles");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      // avion
      const s = planeAt(f);
      pl.root.position.set(s.x, s.y, 0);
      pl.root.rotation.z = s.pitch;
      pl.setGear(true);
      pl.noseGear.visible = f < 1143;
      pl.spin([f * 0.15, f * 0.15 + 2]);
      // dragsters (sur « voitures »)
      const dx = (f - (fVoit - 14)) * 5.5;
      d1.position.set(60 + dx, 0, 11); d2.position.set(52 + dx * 0.97, 0, 14);
      d1.visible = d2.visible = f > fVoit - 40 && f < fVoit + 60;
      for (const [sm, d, k] of [[smoke1, d1, 0], [smoke2, d2, 1]] as const) {
        const t = ((f + k * 5) % 12) / 12; sm.mesh.visible = d.visible; sm.mesh.position.set(d.position.x - 3 - 6 * t, 0.6, d.position.z);
        if (sm.mesh.visible) { sm.draw("s" + Math.round(t * 12), (p) => puff(p, t, "#d9d4cc")); sm.face(cam); }
      }
      // étincelles et poussière sous le nez (après 1143)
      const nose = s.x + 23.5;
      const on = f >= 1143 && f < 1188;
      spark.forEach((sp, i) => {
        sp.mesh.visible = on; if (!on) return;
        const t = ((f + i * 3) % 7) / 7; sp.mesh.position.set(nose - 2 - i * 2, 0.2, 0.6 * (i ? -1 : 1));
        sp.draw("k" + Math.round(t * 7) + i, (p) => sparks(p, t, i + Math.floor(f / 7))); sp.face(cam);
      });
      dust.mesh.visible = f >= 1146 && f < 1215; if (dust.mesh.visible) { const t = clamp01((f - 1146) / 69); dust.mesh.position.set(nose - 6 - 10 * t, 1.5, 2); dust.draw("d" + Math.round(t * 30), (p) => puff(p, t, "#cfc0a8")); dust.face(cam); }
      // public
      for (const m of fam) {
        const look = f >= 1143 ? 1 : 0;
        const ps: Pose = { mode: m.sit ? "sit" : "stand", expr: f >= 1150 && f < 1188 ? "shock" : f >= 1188 ? "neutral" : f >= fFam ? "smile" : "neutral", blink: blinkAt(f, m.seed), seed: m.seed, look };
        m.c.draw(JSON.stringify(ps), (p) => drawChar(p, FOLKS[m.o], ps)); m.c.face(cam);
      }
      for (const m of run) {
        m.c.mesh.visible = f >= 1188; if (!m.c.mesh.visible) continue;
        const ps: Pose = { mode: "stand", expr: m.seed % 2 ? "grin" : "smile", wave: m.seed % 3 === 0 ? 0.8 : 0, blink: blinkAt(f, m.seed), seed: m.seed, look: 1 };
        m.c.draw(JSON.stringify(ps), (p) => drawChar(p, FOLKS[m.o], ps)); m.c.face(cam);
      }
      const kp: Pose = { mode: "stand", prop: "icecream", seed: 61, blink: blinkAt(f, 61),
        expr: f >= fSurn ? "lick" : f >= 1146 && f < 1190 ? "shock" : f >= fPiste - 4 ? "shock" : "smile", headTilt: f >= fPiste - 4 && f < 1143 ? -6 : 0 };
      kid.draw(JSON.stringify(kp), (p) => drawChar(p, KIDO, kp)); kid.face(cam);
    },
  };
};
export { lerp, CLOUD_GOLDP };
