// Décors du short. Chaque décor = un groupe + update(f, caméra) qui pose tout pour l'image f.
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, signTex, Card, blinkAt, smooth, clamp01, lerp, V3 } from "./kit";
import { buildPlane, Plane } from "./plane";
import { makeSky, makeLights, SKY, sunVec, cloudSprite, cloudSeaTex, CLOUD_DUSK, CLOUD_DAYP, CLOUD_GOLDP, CloudPal } from "./env";
import { drawChar, CAPTAIN, FIRST, MECHANIC, puff, Pose } from "./cast";
import { W, T } from "./story";
import { rng } from "./paint";

export type SetObj = { root: THREE.Group; fog?: THREE.Fog; update: (f: number, cam: THREE.PerspectiveCamera) => void };

// ---------- nuages en sprites, qui défilent ----------
type CloudField = { group: THREE.Group; update: (f: number, cam: THREE.Camera) => void };
const cloudField = (n: number, pal: CloudPal, box3: [number, number, number, number, number, number], size: [number, number], speed: number, seed = 1): CloudField => {
  const group = new THREE.Group(), r = rng(seed), items: { m: THREE.Mesh; x0: number }[] = [];
  const [x0, x1, y0, y1, z0, z1] = box3;
  for (let i = 0; i < n; i++) {
    const w = size[0] + (size[1] - size[0]) * r(), tex = cloudSprite(1 + (i % 9), pal);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true }));
    m.position.set(x0 + (x1 - x0) * r(), y0 + (y1 - y0) * r(), z0 + (z1 - z0) * r());
    m.layers.set(NOINK); m.renderOrder = 1;
    group.add(m); items.push({ m, x0: m.position.x });
  }
  return {
    group,
    update: (f, cam) => {
      const span = x1 - x0;
      for (const it of items) {
        let x = it.x0 - speed * (f / 30) - x0;
        x = ((x % span) + span) % span + x0;
        it.m.position.x = x;
        const c = cam.position;
        it.m.rotation.set(0, Math.atan2(c.x - x, c.z - it.m.position.z), 0);
      }
    },
  };
};

// ---------- 1. le 767 en vol au crépuscule ----------
export const flightSet = (): SetObj => {
  const root = new THREE.Group(), sky = SKY.dusk;
  const skyM = makeSky({ ...sky, sun: [30, 6] }); root.add(skyM);
  makeLights(root, { sun: sunVec(30, 14), sunCol: "#ffb98a", sunI: 2.6, skyCol: "#5b67b8", gndCol: "#8a6a8a", hemiI: 1.1, amb: 0.15 });
  const pl = buildPlane(); pl.setGear(false); root.add(pl.root);
  const sea = mesh(new THREE.PlaneGeometry(5000, 5000), flat("#ffffff", { map: cloudSeaTex(CLOUD_DUSK) }), [0, -105, 0], [-Math.PI / 2, 0, 0]);
  sea.layers.set(NOINK); root.add(sea);
  const low = cloudField(70, CLOUD_DUSK, [-700, 700, -104, -80, -700, 500], [60, 160], 55, 3);
  const far = cloudField(24, CLOUD_DUSK, [-900, 900, -60, 40, -900, -350], [120, 260], 20, 5);
  const dive = cloudField(14, CLOUD_DUSK, [-60, 20, -112, -70, -40, 30], [50, 90], 0, 9);
  root.add(low.group, far.group, dive.group);
  const fog = new THREE.Fog("#6e5a8e", 250, 1600);
  // fumée du réacteur droit sur « sèche », bouffées à l'arrêt des moteurs
  const smoke = new Card(14, 14, 600, 600, 0.5, false); smoke.mesh.position.set(-5, -3, 7.8); root.add(smoke.mesh);
  const pffs = [new Card(9, 9, 600, 600, 0.5, false), new Card(9, 9, 600, 600, 0.5, false)]; pffs.forEach((p) => root.add(p.mesh));
  const fSec = W("sèche"), stops = [W("s'arr"), W("deuxième")];
  const spinOf = (f: number, fs: number) => (f < fs ? f * 1.7 : fs * 1.7 + 1.7 * 12 * (1 - Math.exp(-(f - fs) / 12)));
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      low.update(f, cam); far.update(f, cam); dive.update(f, cam);
      pl.spin(f > 600 ? [spinOf(f, stops[0]), spinOf(f, stops[1]) + 1] : [f * 1.7, f * 1.7 + 1]);
      pffs.forEach((pc, i) => {
        const t = (f - stops[i]) / 20; pc.mesh.visible = f > 600 && t >= 0 && t < 1;
        if (pc.mesh.visible) { pc.draw("q" + Math.round(t * 20), (p) => puff(p, t, "#cfc8d6")); pc.mesh.position.set(-4 - 10 * t, -2.6, 7.8 * (i ? 1 : -1)); pc.face(cam); }
      });
      pl.root.position.y = 0.25 * Math.sin(f / 22);
      pl.root.rotation.x = 0.015 * Math.sin(f / 30);
      const t = (f - fSec) / 24;
      smoke.mesh.visible = t >= 0 && t < 1;
      if (smoke.mesh.visible) { smoke.draw("p" + Math.round(t * 24), (p) => puff(p, t)); smoke.mesh.position.set(-5 - 14 * t, -2.6, 7.8); smoke.face(cam); }
    },
  };
};

// ---------- 2. le cockpit (sol / vol / soir doré) ----------
const panelTex = () => ctx("panel", 2048, 512, (g) => {
  g.fillStyle = "#2a2f3a"; g.fillRect(0, 0, 2048, 512);
  g.strokeStyle = "#0c0d10"; g.lineWidth = 10; g.strokeRect(5, 5, 2038, 502);
  const dial = (x: number, y: number, r: number) => {
    g.fillStyle = "#101216"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = "#e9e6dc"; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r - 6, 0, 7); g.stroke();
    for (let k = 0; k < 10; k++) { const a = -Math.PI * 1.25 + (k / 9) * Math.PI * 1.5; g.beginPath(); g.moveTo(x + (r - 10) * Math.cos(a), y + (r - 10) * Math.sin(a)); g.lineTo(x + (r - 24) * Math.cos(a), y + (r - 24) * Math.sin(a)); g.stroke(); }
    g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r - 26) * Math.cos(-0.6 + x * 0.01), y + (r - 26) * Math.sin(-0.6 + x * 0.01)); g.stroke();
  };
  const crt = (x: number, y: number, w: number, h: number, kind: number) => {
    g.fillStyle = "#0b0d12"; g.fillRect(x - 8, y - 8, w + 16, h + 16);
    if (kind === 0) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#3b7fd6"); gr.addColorStop(0.5, "#3b7fd6"); gr.addColorStop(0.5, "#9a5a2a"); gr.addColorStop(1, "#7a4420"); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.strokeStyle = "#f6e04a"; g.lineWidth = 8; g.beginPath(); g.moveTo(x + w * 0.25, y + h / 2); g.lineTo(x + w * 0.42, y + h / 2); g.moveTo(x + w * 0.58, y + h / 2); g.lineTo(x + w * 0.75, y + h / 2); g.stroke(); }
    else { g.fillStyle = "#06120c"; g.fillRect(x, y, w, h); g.strokeStyle = "#57e08a"; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + w / 2, y + h * 0.95, h * (0.25 + i * 0.2), Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } }
  };
  for (const s of [0, 1]) {
    const ox = s ? 1290 : 70;
    crt(ox, 70, 250, 220, 0); crt(ox + 300, 70, 250, 220, 1);
    for (let i = 0; i < 3; i++) dial(ox + 90 + i * 200, 400, 70);
    dial(ox + 620, 180, 60);
  }
});

export type CockpitVariant = "ground" | "flight" | "golden";
export const cockpitSet = (v: CockpitVariant): SetObj => {
  const root = new THREE.Group();
  const skyCfg = v === "ground" ? SKY.day : v === "golden" ? SKY.golden : SKY.dusk;
  const skyM = makeSky({ ...skyCfg, sun: v === "flight" ? [10, 6] : skyCfg.sun }); root.add(skyM);
  if (v === "ground") makeLights(root, { sun: sunVec(150, 40), sunCol: "#fff1dc", sunI: 1.4, skyCol: "#a9c4ee", gndCol: "#6b6a70", hemiI: 1.5, amb: 0.25 });
  else if (v === "flight") makeLights(root, { sun: sunVec(20, 12), sunCol: "#ffb07a", sunI: 1.6, skyCol: "#56609e", gndCol: "#3a3550", hemiI: 1.25, amb: 0.2 });
  else makeLights(root, { sun: sunVec(30, 10), sunCol: "#ffc07a", sunI: 2.2, skyCol: "#8a74b8", gndCol: "#6a4a50", hemiI: 1.2, amb: 0.2 });
  const wall = toon("#b7bcc8"), dark = toon("#30343f"), seatM = toon("#6b4a3a"), floorM = toon("#3a3f4c"), trim = toon("#8d93a2");
  root.add(box(3.2, 0.05, 3.4, floorM, [0, -0.025, 0]));
  root.add(box(3.4, 0.08, 3.4, wall, [-0.1, 2.05, 0]));
  // murs latéraux avec fenêtres
  for (const s of [-1, 1]) {
    root.add(box(2.8, 1.0, 0.08, wall, [-0.2, 0.5, 1.62 * s]));
    root.add(box(2.8, 0.42, 0.08, wall, [-0.2, 1.84, 1.62 * s]));
    root.add(box(0.12, 0.62, 0.1, trim, [0.95, 1.31, 1.6 * s]), box(0.12, 0.62, 0.1, trim, [-0.35, 1.31, 1.6 * s]), box(0.12, 0.62, 0.1, trim, [-1.55, 1.31, 1.6 * s]));
    root.add(box(1.2, 0.9, 0.08, wall, [-1.6, 0.45, 1.0 * s]));
  }
  root.add(box(0.08, 2.1, 3.3, wall, [-1.62, 1.05, 0]));
  root.add(box(0.06, 1.85, 0.75, toon("#8d93a2"), [-1.56, 0.93, 0]));
  // tableau de bord + auvent + pare-brise
  const panel = new THREE.Group(); panel.position.set(1.28, 0.98, 0); panel.rotation.z = -0.2; root.add(panel);
  panel.add(box(0.1, 0.72, 3.0, dark, [0, 0, 0]));
  const pface = plane(3.0, 0.72, flat("#d8dbe4", { map: panelTex() }), [-0.052, 0, 0], [0, -Math.PI / 2, 0]); panel.add(pface);
  root.add(box(0.5, 0.1, 3.1, dark, [1.18, 1.38, 0]));
  root.add(box(0.1, 0.62, 0.1, trim, [1.5, 1.72, 0]), box(0.1, 0.62, 0.1, trim, [1.42, 1.72, 0.9]), box(0.1, 0.62, 0.1, trim, [1.42, 1.72, -0.9]));
  root.add(box(0.12, 0.62, 0.1, trim, [1.25, 1.72, 1.5]), box(0.12, 0.62, 0.1, trim, [1.25, 1.72, -1.5]));
  // voyants d'alarme sur l'auvent
  const alarmMat = new THREE.MeshBasicMaterial({ color: "#5a1010" });
  if (v === "flight") for (const s of [-1, 1]) root.add(mesh(new THREE.BoxGeometry(0.04, 0.09, 0.3), alarmMat, [0.92, 1.38, 0.5 * s]));
  // jauge de carburant : cadran + aiguille + voyant
  const gauge = new THREE.Group(); gauge.position.set(1.22, 0.86, 0); gauge.rotation.z = -0.2; root.add(gauge);
  const gtex = ctx("fuelgauge", 512, 512, (g) => {
    g.fillStyle = "#14161b"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#0b0c0f"; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.fill();
    g.strokeStyle = "#f3efe2"; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 226, 0, 7); g.stroke();
    g.fillStyle = "#f3efe2"; g.font = "800 44px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let k = 0; k <= 5; k++) { const a = Math.PI * 0.75 + (k / 5) * Math.PI * 1.5; g.lineWidth = 9; g.beginPath(); g.moveTo(256 + 200 * Math.cos(a), 256 + 200 * Math.sin(a)); g.lineTo(256 + 168 * Math.cos(a), 256 + 168 * Math.sin(a)); g.stroke();
      g.fillText(String(k * 4), 256 + 135 * Math.cos(a), 256 + 135 * Math.sin(a)); }
    g.font = "900 56px Montserrat, sans-serif"; g.fillText("FUEL", 256, 330); g.font = "800 34px Montserrat, sans-serif"; g.fillText("x1000 KG", 256, 384);
  });
  gauge.add(plane(0.32, 0.32, flat("#ffffff", { map: gtex }), [-0.06, 0, 0], [0, -Math.PI / 2, 0]));
  const needle = new THREE.Group(); needle.position.set(-0.07, 0, 0); gauge.add(needle);
  needle.add(mesh(new THREE.BoxGeometry(0.008, 0.12, 0.014), flat("#ff6a3a"), [0, 0.055, 0]));
  needle.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 16), flat("#d9d4c6"), [0, 0, 0], [0, 0, Math.PI / 2]));
  const lamp = mesh(new THREE.BoxGeometry(0.01, 0.05, 0.1), new THREE.MeshBasicMaterial({ color: "#3a0c0c" }), [-0.065, -0.13, 0.13]); gauge.add(lamp);
  const lampTxt = plane(0.1, 0.05, flat("#ffffff", { map: signTex("lowfuel", "LOW FUEL", { w: 256, h: 128, bg: "#ff2a1a", fg: "#2a0505", size: 0.42, border: "#2a0505" }), transparent: true }), [-0.072, -0.13, 0.13], [0, -Math.PI / 2, 0]);
  lampTxt.visible = false; gauge.add(lampTxt);
  // écran « KG » et étiquette « EN PANNE »
  const kgScreen = plane(0.26, 0.18, flat("#ffffff", { map: signTex("kgscreen", "FUEL  KG", { w: 512, h: 352, bg: "#06120c", fg: "#57e08a", size: 0.3, border: "#0b0d12" }) }), [1.2, 1.12, 0.0], [0, -Math.PI / 2, 0.2]);
  kgScreen.visible = false; root.add(kgScreen);
  const kgTexA = signTex("kgscreen0", "FUEL  - -", { w: 512, h: 352, bg: "#06120c", fg: "#57e08a", size: 0.3, border: "#0b0d12" });
  const kgTexB = (kgScreen.material as THREE.MeshBasicMaterial).map;
  const tag = plane(0.22, 0.13, flat("#ffffff", { map: signTex("enpanne", "EN PANNE", { w: 512, h: 300, bg: "#fff4c2", fg: "#c0241a", size: 0.33, border: "#c0241a" }), transparent: true }), [1.135, 0.86, 0.0], [0, -Math.PI / 2, 0.2]);
  tag.visible = false; root.add(tag);
  // pupitre central, manettes, manches, sièges
  root.add(box(0.8, 0.75, 0.36, dark, [0.62, 0.375, 0]));
  for (const s of [-1, 1]) {
    root.add(box(0.05, 0.22, 0.04, trim, [0.5, 0.86, 0.07 * s], [0, 0, 0.3]));
    root.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), toon("#202020"), [0.46, 0.97, 0.07 * s]));
    root.add(cyl(0.03, 0.03, 0.75, trim, [0.82, 0.375, 0.55 * s]));
    root.add(box(0.05, 0.05, 0.36, dark, [0.82, 0.76, 0.55 * s]));
    for (const e of [-1, 1]) root.add(box(0.05, 0.14, 0.05, dark, [0.82, 0.83, 0.55 * s + 0.16 * e]));
    const seat = new THREE.Group(); seat.position.set(-0.3, 0, 0.55 * s); root.add(seat);
    seat.add(box(0.55, 0.42, 0.55, dark, [0, 0.21, 0]), box(0.55, 0.12, 0.55, seatM, [0, 0.48, 0]));
    seat.add(box(0.14, 0.95, 0.55, seatM, [-0.3, 0.95, 0], [0, 0, -0.12]), box(0.12, 0.22, 0.36, seatM, [-0.38, 1.52, 0], [0, 0, -0.12]));
  }
  // dehors
  if (v === "flight") {
    const sea = mesh(new THREE.PlaneGeometry(4000, 4000), flat("#ffffff", { map: cloudSeaTex(CLOUD_DUSK) }), [0, -120, 0], [-Math.PI / 2, 0, 0]);
    sea.layers.set(NOINK); root.add(sea);
  } else if (v === "golden") {
    const land = mesh(new THREE.PlaneGeometry(6000, 6000), flat("#ffffff", { map: fieldsTex() }), [0, -300, 0], [-Math.PI / 2, 0, 0]);
    land.layers.set(NOINK); root.add(land);
  } else {
    const gnd = mesh(new THREE.PlaneGeometry(800, 800), flat("#7d7f86"), [0, -3.6, 0], [-Math.PI / 2, 0, 0]); gnd.layers.set(NOINK); root.add(gnd);
    const term = mesh(new THREE.PlaneGeometry(160, 40), flat("#ffffff", { map: terminalTex() }), [70, 12, 0], [0, -Math.PI / 2, 0]); term.layers.set(NOINK); root.add(term);
  }
  const clouds = v === "flight" ? cloudField(40, CLOUD_DUSK, [-500, 500, -118, -90, -500, 500], [40, 110], 60, 11) : v === "golden" ? cloudField(20, CLOUD_GOLDP, [-900, 900, -200, -80, -900, 900], [80, 200], 30, 12) : null;
  if (clouds) root.add(clouds.group);
  // personnages
  const cap = new Card(1.02, 1.7), fo = new Card(1.0, 1.66), mech = new Card(1.15, 1.92);
  cap.mesh.position.set(-0.08, 0.32, -0.55); fo.mesh.position.set(-0.08, 0.32, 0.55); mech.mesh.position.set(-0.85, 0, 0);
  root.add(cap.mesh, fo.mesh); if (v === "ground") root.add(mech.mesh);
  const roomLight = v === "ground" ? "#ffffff" : v === "golden" ? "#ffe6c8" : "#e2e4ff";
  for (const c of [cap, fo, mech]) c.tint(roomLight);
  const fog = new THREE.Fog(v === "ground" ? "#b9cfe6" : v === "golden" ? "#e4a07a" : "#6e5a8e", 300, 2500);
  // temps
  const fAl = W("alarme"), fKil = W("kilos"), fPan = W("panne", 1), fMain = W("main"), fMec = W("mécanos"), fPil = W("pilotes"), fRes = W("résultat");
  const fPlan = W("planeur"), fCar = W("carburant", 1);
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      if (clouds) clouds.update(f, cam);
      // jauge (accroche) : l'aiguille tombe à 0, le voyant clignote
      const fall = v === "flight" ? smooth((f - 2) / 24) : 0;
      const kNeedle = 0.55 * (1 - fall) + 0.012 * Math.sin(f * 0.9) * (1 - fall);
      needle.rotation.x = Math.PI * 0.75 + 1.5 * Math.PI * kNeedle + Math.PI / 2;
      const blink = v === "flight" && f < 40 && f > 10 && Math.floor(f / 4) % 2 === 0;
      (lamp.material as THREE.MeshBasicMaterial).color.set(blink ? "#ff2a1a" : "#3a0c0c"); lampTxt.visible = blink;
      // alarme rouge en vol
      const al = v === "flight" && f >= fAl - 1 && f < T.engineCut + 80 ? (Math.floor((f - fAl) / 5) % 2 === 0 ? 1 : 0.35) : 0;
      alarmMat.color.set(al ? new THREE.Color("#ff2a1a").multiplyScalar(al * 3) : new THREE.Color("#5a1010"));
      // écran KG, étiquette EN PANNE (au sol)
      kgScreen.visible = v === "ground";
      (kgScreen.material as THREE.MeshBasicMaterial).map = f >= fKil - 1 ? kgTexB : kgTexA;
      kgScreen.scale.setScalar(1 + 0.18 * Math.max(0, 1 - Math.abs(f - fKil - 1) / 5));
      const tp = v === "ground" ? clamp01((f - fPan + 1) / 4) : 0;
      tag.visible = tp > 0; tag.scale.setScalar(tp > 0 ? 0.6 + 0.4 * Math.min(1, tp) + 0.15 * Math.sin(Math.min(1, tp) * Math.PI) : 1);
      // personnages
      const capPose: Pose = { mode: "sit", expr: "neutral", blink: blinkAt(f, 3), seed: 5 };
      const foPose: Pose = { mode: "sit", expr: "neutral", blink: blinkAt(f, 7), seed: 8 };
      const mPose: Pose = { mode: "stand", expr: "neutral", blink: blinkAt(f, 11), seed: 12 };
      if (v === "ground") {
        if (f >= fMain - 2) { mPose.hold = "calc"; mPose.expr = f < fMec + 18 ? "stern" : "smile"; }
        if (f >= fPil - 1) { foPose.hold = "sheet"; foPose.expr = "stern"; foPose.look = -1; }
        if (f >= fRes - 3) { capPose.wave = 0.4; capPose.thumb = true; capPose.expr = "grin"; foPose.hold = null; foPose.wave = 0.4; foPose.thumb = true; foPose.expr = "grin"; mPose.expr = "grin"; }
      } else if (v === "flight") {
        if (f >= fAl) { capPose.expr = "shock"; foPose.expr = "shock"; }
        if (f >= T.capCut && f < 900) { capPose.expr = "nervous"; capPose.sweat = clamp01((f - T.capCut) / 50); foPose.expr = "nervous"; foPose.look = -1; }
        if (f >= fCar) capPose.expr = "nervous";
      } else {
        capPose.expr = f >= fPlan ? "smile" : "neutral";
        capPose.glasses = smooth((f - (fPlan - 12)) / 12);
        if (f < fPlan + 2) { capPose.wave = 0.9; }
        foPose.expr = f >= fPlan + 6 ? "shock" : "neutral";
      }
      const key = (p: Pose) => JSON.stringify(p);
      cap.draw(key(capPose), (p) => drawChar(p, CAPTAIN, capPose));
      fo.draw(key(foPose), (p) => drawChar(p, FIRST, foPose));
      mech.draw(key(mPose), (p) => drawChar(p, MECHANIC, mPose));
      for (const c of [cap, fo, mech]) { c.face(cam); c.mesh.visible = cam.position.x > c.mesh.position.x - 0.05; }
      if (v !== "ground") mech.mesh.visible = false;
    },
  };
};

// ---------- textures de fond ----------
export const terminalTex = () => ctx("terminal", 2048, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#9ec0e6"); gr.addColorStop(1, "#d5e2ee");
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
  g.fillStyle = "#d9d2c2"; g.fillRect(200, 250, 1500, 200); g.fillStyle = "#3a4a66";
  for (let i = 0; i < 26; i++) g.fillRect(230 + i * 56, 290, 36, 60);
  g.fillStyle = "#cfc6b2"; g.fillRect(1500, 120, 70, 200); g.fillStyle = "#3a6a8a"; g.fillRect(1480, 90, 110, 50);
  g.fillStyle = "#6f7177"; g.fillRect(0, 440, 2048, 72);
  g.strokeStyle = "#101010"; g.lineWidth = 6; g.strokeRect(200, 250, 1500, 200); g.strokeRect(1500, 120, 70, 200); g.strokeRect(1480, 90, 110, 50);
});
export const fieldsTex = () => ctx("fields", 1024, 1024, (g) => {
  const r = rng(5), cols = ["#8a7a3a", "#9a8a46", "#6f7a3a", "#a88a4a", "#7d6a3a", "#5f6a34"];
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = "rgba(40,30,20,0.35)"; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 1024); g.moveTo(0, i * 64); g.lineTo(1024, i * 64); g.stroke(); }
}, [8, 8]);

export const CLOUDS = { CLOUD_DAYP };
export { lerp };
export type { V3, Plane };
