// Le 767 générique du short (aucun logo ni livrée réelle) : blanc, liseré orange et marine, dérive marine « 767 ».
// Repère : avant = +X, haut = +Y, aile droite = +Z. Roues au sol à y = -4.9 (train sorti).
import * as THREE from "three";
import { toon, flat, mesh, box, cyl, hexa, lathe, ctx, V } from "./kit";

export const WHITE = "#f3f1ec", BELLY = "#aeb6c4", ORANGE = "#ff7a2f", NAVY = "#1d2b57", WING = "#c3c9d3", COWL = "#e2e4ea";
export const GROUND_Y = -4.9;
const R = 2.8;

const fusProf = (): [number, number, number][] => {
  const p: [number, number, number][] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, x = -29 + 7 * t; p.push([x, 0.5 + (R - 0.5) * Math.sin((t * Math.PI) / 2) ** 0.9, 1.9 * (1 - t) ** 1.6]); }
  p.push([-10, R, 0], [6, R, 0]);
  for (let i = 0; i <= 14; i++) { const t = i / 14, x = 16 + 8.8 * t; p.push([x, R * Math.sqrt(Math.max(0, 1 - t ** 2.1)), -0.95 * t * t]); }
  return p;
};

const windowsTex = () => ctx("windows767", 4096, 64, (g) => {
  g.fillStyle = WHITE; g.fillRect(0, 0, 4096, 64);
  // profil : x de -29 à 24.8 m => 53.8 m sur 4096 px ; hublots de x = -19 à 14
  const px = (x: number) => ((x + 29) / 53.8) * 4096;
  g.fillStyle = "#1b2540";
  for (let x = -19; x < 14; x += 0.62) {
    if (Math.abs(x - 12.2) < 0.6 || Math.abs(x + 1) < 0.5 || Math.abs(x + 17.6) < 0.6) continue;
    const c = px(x);
    g.beginPath(); g.roundRect(c - 9, 18, 18, 28, 8); g.fill();
  }
  g.strokeStyle = "#20242e"; g.lineWidth = 5; // portes, peintes
  for (const x of [12.8, -1.2, -18.3]) { const c = px(x); g.beginPath(); g.roundRect(c - 18, 3, 36, 58, 7); g.stroke(); }
});

const windshieldTex = () => ctx("windshield767", 1024, 512, (g) => {
  g.clearRect(0, 0, 1024, 512);
  // u = x (avant -> droite de la texture), v = angle (gauche de l'avion en haut)
  const pane = (x0: number, x1: number, v0: number, v1: number) => {
    const gr = g.createLinearGradient(0, v0, 0, v1);
    gr.addColorStop(0, "#28345f"); gr.addColorStop(0.5, "#3f5a95"); gr.addColorStop(1, "#28345f");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0, v0 + 20); g.lineTo(x1, v0); g.lineTo(x1, v1); g.lineTo(x0, v1 - 20); g.closePath(); g.fill();
    g.lineWidth = 22; g.strokeStyle = "#141414"; g.stroke();
  };
  pane(170, 600, 40, 230); pane(170, 600, 282, 472);
  pane(640, 900, 0, 200); pane(640, 900, 312, 512);
});

export type Plane = {
  root: THREE.Group; body: THREE.Group; fans: THREE.Object3D[]; gear: THREE.Group; noseGear: THREE.Group;
  setGear: (down: boolean) => void; spin: (a: number[]) => void;
};

export const buildPlane = (): Plane => {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const prof = fusProf();
  const bands: [number, number, THREE.Material][] = [
    [0, 1.12, toon(WHITE)], [1.12, 1.4, toon("#ffffff", { map: windowsTex() })], [1.4, 1.45, toon(WHITE)],
    [1.45, 1.63, toon(ORANGE)], [1.63, 1.71, toon(NAVY)],
  ];
  for (const [a0, a1, m] of bands) {
    body.add(mesh(lathe(prof, a0, a1, a0 === 0 ? 20 : 6), m));
    body.add(mesh(lathe(prof, -a1, -a0, a0 === 0 ? 20 : 6), m));
  }
  body.add(mesh(lathe(prof, 1.71, 2 * Math.PI - 1.71, 24), toon(BELLY)));
  const wsProf = prof.filter((p) => p[0] >= 18.8 && p[0] <= 22.0);
  const ws = mesh(lathe(wsProf, -1.12, 1.12, 24, 0.035), new THREE.MeshBasicMaterial({ map: windshieldTex(), transparent: true, alphaTest: 0.3 }));
  body.add(ws);

  // ailes (dièdre 6°, flèche 31°) + empennages
  const wingMat = toon(WING);
  for (const s of [1, -1]) {
    const rLE = V(3, -1.3, 2.4 * s), rTE = V(-5.8, -1.3, 2.4 * s), tTE = V(-12.2, 1.0, 23.5 * s), tLE = V(-9.8, 1.0, 23.5 * s);
    const lo = (v: THREE.Vector3, h: number) => v.clone().add(V(0, -h, 0)), hi = (v: THREE.Vector3, h: number) => v.clone().add(V(0, h, 0));
    body.add(mesh(hexa([lo(rLE, 0.45), lo(rTE, 0.3), lo(tTE, 0.1), lo(tLE, 0.12), hi(rLE, 0.45), hi(rTE, 0.3), hi(tTE, 0.1), hi(tLE, 0.12)]), wingMat));
    // feu de bout d'aile
    body.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), flat(s > 0 ? "#6dff8a" : "#ff4a4a"), [-10.6, 1.05, 23.6 * s]));
    const sLE = V(-19.5, 0.9, 1.6 * s), sTE = V(-24.5, 0.9, 1.6 * s), uTE = V(-27.5, 1.6, 9.5 * s), uLE = V(-25.5, 1.6, 9.5 * s);
    body.add(mesh(hexa([lo(sLE, 0.25), lo(sTE, 0.18), lo(uTE, 0.07), lo(uLE, 0.08), hi(sLE, 0.25), hi(sTE, 0.18), hi(uTE, 0.07), hi(uLE, 0.08)]), wingMat));
  }
  // dérive
  const fin = hexa([V(-17.5, 2.0, -0.38), V(-25.5, 2.4, -0.3), V(-28.4, 11, -0.12), V(-24.6, 11, -0.14),
    V(-17.5, 2.0, 0.38), V(-25.5, 2.4, 0.3), V(-28.4, 11, 0.12), V(-24.6, 11, 0.14)]);
  body.add(mesh(fin, toon(NAVY)));
  const decal = ctx("fin767", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = ORANGE; g.beginPath(); g.moveTo(0, 330); g.lineTo(512, 250); g.lineTo(512, 300); g.lineTo(0, 380); g.fill();
    g.fillStyle = "#f6f3ea"; g.font = "900 150px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("767", 256, 170);
  });
  for (const s of [1, -1]) {
    const d = mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshBasicMaterial({ map: decal, transparent: true, alphaTest: 0.3, side: THREE.FrontSide }),
      [-24.2, 6.2, 0.29 * s], [0, s > 0 ? 0 : Math.PI, 0]);
    if (s < 0) d.scale.x = 1; // le texte se lit des deux côtés
    body.add(d);
  }

  // réacteurs
  const fans: THREE.Object3D[] = [];
  const spinTex = ctx("spinner", 256, 256, (g) => {
    g.fillStyle = "#f3f1ec"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#151515"; g.beginPath(); g.moveTo(0, 256); g.bezierCurveTo(60, 160, 100, 60, 128, 0); g.lineTo(170, 0); g.bezierCurveTo(130, 80, 90, 180, 60, 256); g.fill();
  });
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(0.3, -2.6, 7.8 * s);
    const np: [number, number, number][] = [[-3.2, 0.85, 0], [-2.6, 1.05, 0], [-1.0, 1.38, 0], [1.5, 1.45, 0], [2.8, 1.38, 0], [3.05, 1.18, 0]];
    e.add(mesh(lathe(np, 0, 2 * Math.PI, 28), toon(COWL)));
    e.add(mesh(lathe([[2.92, 1.16, 0], [3.06, 1.2, 0]], 0, 2 * Math.PI, 28), toon(ORANGE)));
    const inlet = mesh(new THREE.CircleGeometry(1.14, 28), flat("#141a26"), [2.7, 0, 0], [0, Math.PI / 2, 0]);
    e.add(inlet);
    const fan = new THREE.Group(); fan.position.set(2.75, 0, 0);
    for (let i = 0; i < 16; i++) {
      const b = box(0.05, 1.05, 0.2, toon("#5d6472"), [0, 0.55, 0], [0, 0.45, 0]);
      const arm = new THREE.Group(); arm.rotation.x = (i / 16) * Math.PI * 2; arm.add(b); fan.add(arm);
    }
    const spinner = mesh(new THREE.ConeGeometry(0.36, 0.75, 24), toon("#ffffff", { map: spinTex }), [0.35, 0, 0], [0, 0, -Math.PI / 2]);
    fan.add(spinner);
    e.add(fan); fans.push(fan);
    e.add(mesh(new THREE.ConeGeometry(0.55, 1.2, 20), toon("#5b606b"), [-3.6, 0, 0], [0, 0, Math.PI / 2]));
    // pylône
    e.add(mesh(hexa([V(1.6, 1.2, -0.18), V(-2.6, 1.0, -0.18), V(-3.4, 1.9, -0.14), V(0.6, 1.9, -0.14),
      V(1.6, 1.2, 0.18), V(-2.6, 1.0, 0.18), V(-3.4, 1.9, 0.14), V(0.6, 1.9, 0.14)]), toon(WING)));
    body.add(e);
  }

  // train d'atterrissage
  const gear = new THREE.Group(), noseGear = new THREE.Group();
  const tyre = toon("#24252b"), strut = toon("#b8bcc6");
  for (const s of [-1, 1]) {
    gear.add(cyl(0.18, 0.18, 2.8, strut, [-3.5, -2.6, 4.6 * s]));
    gear.add(box(2.2, 0.25, 0.3, strut, [-3.5, -4.15, 4.6 * s]));
    for (const dx of [-0.8, 0.8]) for (const dz of [-0.42, 0.42])
      gear.add(cyl(0.62, 0.62, 0.36, tyre, [-3.5 + dx, -4.28, 4.6 * s + dz], [Math.PI / 2, 0, 0], 20));
  }
  noseGear.add(cyl(0.14, 0.14, 1.9, strut, [17, -3.4, 0]));
  for (const dz of [-0.27, 0.27]) noseGear.add(cyl(0.45, 0.45, 0.3, tyre, [17, -4.45, dz], [Math.PI / 2, 0, 0], 18));
  body.add(gear, noseGear);

  return {
    root, body, fans, gear, noseGear,
    setGear: (down) => { gear.visible = down; noseGear.visible = down; },
    spin: (a) => fans.forEach((f, i) => { f.rotation.x = a[i] ?? 0; }),
  };
};
