// Décor principal : la maison de Laszlo à Jacksonville (Floride), la nuit. Façade vers +z (z = 0) : chambre à gauche
// (x -7,8..-1,6 ; fenêtre ouverte en x -5,6..-3,4 par où la caméra entre), porte en x 1,5..2,5, porche en x 0,6..7,6
// (table, ventilateur), séjour éclairé à droite. Pelouse, trottoir, rue (z 9..16), palmiers, voisins, skyline au loin,
// tapis de lumières de la ville (vu d'en haut quand la boîte-fusée décolle).
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, Card, blinkAt, smooth, clamp01, lerp, V3 } from "./kit";
import { sunVec, cloudSprite } from "./env";
import { LASZLO, LIVREUR, puff } from "./cast";
import * as A from "./art";
import { T, BOUNDS as B, FLASH_AT, TABLE, rocket, LAUNCH, VERIFIED_AT } from "./story";
import { rng, planksHD, roofHD } from "./paint";
import { imgTex, imgEl } from "./images";
import { pizzaBox, boxStack, coins, coinHeap, palm, bush, streetLamp, skyline, monitor, pcTower, desk, officeChair, glowM, lit, BOX_H, BOX_W } from "./build";
import { SetObj, hOf, card, pose, fxCard, showPuff, pop, between, noiseTex, sky, glow, sprite, faceCam, pts, popTex } from "./setkit";
import { makeLights } from "./env";

const SIT = 0.2;
const [TX, TY, TZ] = TABLE;
/** toit en croupe (faîtage le long de x), base à y = 0 ; UV monde pour la texture de bardeaux */
const hipRoof = (hx: number, hz: number, h: number, mat: THREE.Material) => {
  const r = hx - hz, P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const c = [P(-hx, 0, -hz), P(hx, 0, -hz), P(hx, 0, hz), P(-hx, 0, hz)], t = [P(-r, h, 0), P(r, h, 0)];
  const tris = [[c[3], c[2], t[1]], [c[3], t[1], t[0]], [c[1], c[0], t[0]], [c[1], t[0], t[1]], [c[2], c[1], t[1]], [c[0], c[3], t[0]]];
  const pos: number[] = [], uv: number[] = [];
  for (const tri of tris) for (const p of tri) { pos.push(p.x, p.y, p.z); uv.push(p.x * 0.35, (p.z + p.y) * 0.35); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
};
/** mur percé : boîtes autour des ouvertures [x0, x1, y0, y1] ; mur de x0..x1, hauteur h, épaisseur e, face avant en z */
const wallWithHoles = (root: THREE.Object3D, m: THREE.Material, x0: number, x1: number, h: number, z: number, e: number, holes: [number, number, number, number][]) => {
  const hs = [...holes].sort((a, b) => a[0] - b[0]); let x = x0;
  const B2 = (a: number, b: number, y0: number, y1: number) => { if (b - a > 0.001 && y1 - y0 > 0.001) root.add(box(b - a, y1 - y0, e, m, [(a + b) / 2, (y0 + y1) / 2, z - e / 2])); };
  for (const [a, b, y0, y1] of hs) { B2(x, a, 0, h); B2(a, b, 0, y0); B2(a, b, y1, h); x = b; }
  B2(x, x1, 0, h);
};
/** cadre blanc d'ouverture (montants + linteau + appui) */
const frame = (root: THREE.Object3D, x0: number, x1: number, y0: number, y1: number, z: number, m: THREE.Material, sill = true) => {
  const w = 0.09;
  root.add(box(w, y1 - y0 + w * 2, 0.08, m, [x0 - w / 2, (y0 + y1) / 2, z + 0.03]), box(w, y1 - y0 + w * 2, 0.08, m, [x1 + w / 2, (y0 + y1) / 2, z + 0.03]));
  root.add(box(x1 - x0 + w * 2, w, 0.1, m, [(x0 + x1) / 2, y1 + w / 2, z + 0.03]));
  if (sill) root.add(box(x1 - x0 + w * 4, 0.07, 0.2, m, [(x0 + x1) / 2, y0 - 0.035, z + 0.08]));
};
/** volet à lames (aplat + rainures peintes) */
const shutterTex = (col: string) => ctx("shutter" + col, 128, 256, (g) => { g.fillStyle = col; g.fillRect(0, 0, 128, 256); g.fillStyle = "rgba(0,0,0,0.22)"; for (let y = 10; y < 256; y += 16) g.fillRect(8, y, 112, 5); g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 8; g.strokeRect(4, 4, 120, 248); });
/** maison voisine simplifiée (murs pastel, toit en croupe, fenêtres allumées), façade vers +z dans son repère */
const neighbour = (seed: number, col: string, roofCol: string) => {
  const g = new THREE.Group(), r = rng(seed), w = 12 + 3 * r(), d = 8, h = 2.9;
  g.add(box(w, h, d, toon(col), [0, h / 2, -d / 2]));
  const rf = hipRoof(w / 2 + 0.5, d / 2 + 0.5, 1.5, toon("#ffffff", { map: roofHD(roofCol) })); rf.position.set(0, h, -d / 2); g.add(rf);
  for (let i = 0; i < 3; i++) { const x = -w / 2 + 2 + i * (w - 4) / 2, on = r() < 0.6; g.add(lit(plane(1.5, 1.1, on ? glowM("#ffcf80", 1.05) : flat("#20284a"), [x, 1.6, 0.01]))); g.add(box(1.7, 0.08, 0.12, toon("#f4f1e8"), [x, 1.0, 0.05])); }
  return g;
};
/** tapis de la ville vue de nuit : îlots sombres, rues orangées, points de lumière */
const cityTex = () => ctx("cityNight", 1024, 1024, (g) => {
  const r = rng(77); g.fillStyle = "#0c1024"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16; i++) { const x = i * 64 + 30 * r() - 15; g.fillStyle = "rgba(255,170,80,0.55)"; g.fillRect(x, 0, 3, 1024); g.fillRect(0, x, 1024, 3); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.75 ? `rgba(255,${190 + 50 * r()},${110 + 60 * r()},${0.5 + 0.5 * r()})` : "rgba(190,220,255,0.8)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(10,14,34,0.9)"; g.fillRect(r() * 1024, r() * 1024, 40 + 80 * r(), 40 + 80 * r()); }
}, [24, 24]);

export const maisonSet = (): SetObj => {
  const root = new THREE.Group();
  sky(root, { top: "#050a24", mid: "#14215c", hor: "#38407e", low: "#0e1230", glow: "#7a86d8", sun: [262, 30], sunCol: "#f6f0dc", sunSize: 0.99905 });
  const stars = pts(900, 21, [[-900, 120, -900], [900, 700, -150]], 1.6, "#e8ecff"); root.add(stars);
  root.add(pts(500, 22, [[-900, 160, 150], [900, 700, 900]], 1.5, "#e8ecff"));
  makeLights(root, { sun: sunVec(262, 30), sunCol: "#a8b8ff", sunI: 1.05, skyCol: "#5a6aaa", gndCol: "#1a1a30", hemiI: 1.0, amb: 0.12 });
  const porchL = new THREE.PointLight("#ffb870", 3.4, 10, 1.4); porchL.position.set(2.6, 2.3, 1.2); root.add(porchL);
  const tableL = new THREE.PointLight("#ffc890", 1.6, 4, 1.4); tableL.position.set(TX, 2.2, TZ + 0.4); root.add(tableL);
  const stackL = new THREE.PointLight("#ffd0a0", 0, 24, 1.1); stackL.position.set(2.2, 5.5, 9.5); root.add(stackL);
  const roomL = new THREE.PointLight("#ffd9a8", 9, 9, 1.1); roomL.position.set(-4.3, 2.45, -2.0); root.add(roomL);
  const deskL = new THREE.PointLight("#bfe0ff", 2.2, 3, 1.5); deskL.position.set(-4.7, 1.25, -3.6); root.add(deskL);
  // ---- sol : la ville (lumières), la pelouse, l'allée, le trottoir, la rue ----
  const city = mesh(new THREE.PlaneGeometry(6000, 6000), flat("#ffffff", { map: cityTex() }), [0, -0.3, 0], [-Math.PI / 2, 0, 0]); city.layers.set(NOINK); root.add(city);
  const lawnM = toon("#ffffff", { map: noiseTex("lawnNight", "#3f6a46", 60, 0.16, 0.08) });
  root.add(mesh(new THREE.PlaneGeometry(160, 120), lawnM, [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const conc = toon("#b8b4ac"), asph = toon("#ffffff", { map: noiseTex("asphalt", "#3a3c46", 40, 0.2, 0.06) });
  root.add(mesh(new THREE.PlaneGeometry(160, 7), asph, [0, 0.02, 12.5], [-Math.PI / 2, 0, 0]));
  root.add(box(160, 0.12, 1.5, conc, [0, 0.06, 8.25]), box(160, 0.12, 1.5, conc, [0, 0.06, 16.75]), box(1.0, 0.04, 4.6, conc, [3.2, 0.02, 5.3]));
  for (let x = -78; x < 80; x += 6) root.add(box(2.8, 0.01, 0.14, toon("#e8d26a"), [x, 0.03, 12.5]));
  // ---- la maison ----
  const stucco = toon("#ffffff", { map: noiseTex("stucco", "#d4e2e4", 6, 0.08, 0.1, 2200) }), white = toon("#f6f3ea");
  const H = 3.0;
  wallWithHoles(root, stucco, -8, 8, H, 0, 0.2, [[-5.6, -3.4, 0.95, 2.25], [1.5, 2.5, 0.12, 2.25], [4.1, 6.5, 0.9, 2.2]]);
  root.add(box(0.2, H, 9, stucco, [-7.9, H / 2, -4.5]), box(0.2, H, 9, stucco, [7.9, H / 2, -4.5]), box(16, H, 0.2, stucco, [0, H / 2, -8.9]));
  root.add(box(16.2, 0.25, 0.25, toon("#a8b8c0"), [0, 0.12, 0.08]));
  const roof = hipRoof(8.55, 5.0, 1.7, toon("#ffffff", { map: roofHD("#8a8f9c") })); roof.position.set(0, H, -4.5); root.add(roof);
  root.add(box(17.2, 0.22, 0.12, white, [0, H - 0.05, 0.5]), box(17.2, 0.22, 0.12, white, [0, H - 0.05, -9.5]));
  for (const s of [-1, 1]) root.add(box(0.12, 0.22, 10.1, white, [s * 8.6, H - 0.05, -4.5]));
  root.add(mesh(new THREE.PlaneGeometry(17.1, 10), toon("#e8e2d6", { side: THREE.DoubleSide }), [0, H - 0.08, -4.5], [Math.PI / 2, 0, 0]));
  // fenêtres, volets, porte
  frame(root, -5.6, -3.4, 0.95, 2.25, 0, white); frame(root, 4.1, 6.5, 0.9, 2.2, 0, white); frame(root, 1.5, 2.5, 0.12, 2.25, 0, white, false);
  const shut = toon("#ffffff", { map: shutterTex("#e2765a") });
  for (const [x, y] of [[-6.05, 1.6], [-2.95, 1.6], [3.65, 1.55], [6.95, 1.55]]) root.add(box(0.7, 1.45, 0.05, shut, [x, y, 0.04]));
  // séjour éclairé (rideaux, lampe) derrière la fenêtre de droite
  const salonT = ctx("salonWin", 512, 280, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 280); gr.addColorStop(0, "#ffd89a"); gr.addColorStop(1, "#e89a5a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 280);
    g.fillStyle = "#b8483a"; g.beginPath(); g.moveTo(0, 0); g.lineTo(120, 0); g.quadraticCurveTo(60, 140, 90, 280); g.lineTo(0, 280); g.fill(); g.beginPath(); g.moveTo(512, 0); g.lineTo(392, 0); g.quadraticCurveTo(452, 140, 422, 280); g.lineTo(512, 280); g.fill();
    g.fillStyle = "#3a2a24"; g.fillRect(230, 150, 50, 130); g.fillStyle = "#fff2c8"; g.beginPath(); g.moveTo(215, 150); g.lineTo(295, 150); g.lineTo(275, 95); g.lineTo(235, 95); g.fill();
    g.fillStyle = "#ffffff"; g.fillRect(253, 0, 6, 280); g.fillRect(0, 137, 512, 6);
  });
  const salonM = flat("#ffffff", { map: salonT }); salonM.color.setScalar(1.05); root.add(lit(plane(2.4, 1.3, salonM, [5.3, 1.55, -0.12])));
  const hall = flat("#ffffff", { map: ctx("hall", 256, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#f2c88a"); gr.addColorStop(1, "#b8784a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512); g.fillStyle = "#7a4a30"; g.fillRect(150, 160, 70, 352); g.fillStyle = "#e8d8b8"; g.fillRect(30, 120, 80, 100); }) });
  root.add(lit(plane(1.4, 2.3, hall, [2.0, 1.2, -1.4])), box(0.08, 2.3, 1.3, stucco, [1.42, 1.15, -0.75]), box(0.08, 2.3, 1.3, stucco, [2.58, 1.15, -0.75]));
  const doorP = new THREE.Group(); doorP.position.set(1.5, 0.12, -0.08); root.add(doorP);
  const doorM = toon("#2f6f8a"); doorP.add(box(1.0, 2.12, 0.06, doorM, [0.5, 1.06, 0]), box(0.06, 0.06, 0.06, toon("#d8b04a"), [0.88, 1.0, 0.05]));
  for (const [y, hh] of [[0.55, 0.7], [1.55, 0.8]]) doorP.add(box(0.7, hh, 0.02, toon("#3a82a0"), [0.5, y, 0.035]));
  const bell = lit(mesh(new THREE.CircleGeometry(0.03, 12), glowM("#ffe0a0", 1.6), [2.7, 1.25, 0.012])); root.add(bell);
  for (const x of [1.15, 2.85]) { root.add(box(0.12, 0.3, 0.12, toon("#2a2a30"), [x, 1.95, 0.08])); root.add(lit(cyl(0.07, 0.07, 0.2, glowM("#ffcf88", 2.2), [x, 1.95, 0.14], undefined, 8))); }
  // ---- le porche : dalle, toit plat, poteaux, ventilateur, table, chaises, plantes ----
  root.add(box(7.0, 0.12, 3.0, conc, [4.1, 0.06, 1.5]), box(1.2, 0.06, 0.5, conc, [3.2, 0.03, 3.2]));
  const porchRoof = box(7.2, 0.16, 3.2, white, [4.1, 2.8, 1.5]); root.add(porchRoof);
  for (const x of [0.8, 4.0, 7.4]) root.add(box(0.14, 2.7, 0.14, white, [x, 1.43, 2.85]));
  const fan = new THREE.Group(); fan.position.set(3.4, 2.55, 1.5); root.add(fan);
  fan.add(cyl(0.02, 0.02, 0.18, toon("#d8d4cc"), [0, 0.1, 0], undefined, 6), cyl(0.09, 0.09, 0.08, toon("#d8d4cc"), [0, 0, 0], undefined, 12));
  const blades = new THREE.Group(); fan.add(blades);
  for (let i = 0; i < 4; i++) blades.add(box(0.62, 0.012, 0.12, toon("#8a6a4a"), [Math.cos(i * Math.PI / 2) * 0.36, -0.02, Math.sin(i * Math.PI / 2) * 0.36], [0, -i * Math.PI / 2, 0]));
  const tableM = toon("#f4f1e8");
  root.add(box(1.05, 0.04, 0.78, tableM, [TX, TY - 0.02, TZ]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) root.add(cyl(0.02, 0.02, 0.62, tableM, [TX + sx * 0.46, 0.43, TZ + sz * 0.33], undefined, 6));
  const chair = (x: number, z: number, ry: number) => { const g = new THREE.Group(); g.position.set(x, 0.12, z); g.rotation.y = ry; root.add(g);
    g.add(box(0.48, 0.05, 0.46, tableM, [0, 0.45, 0]), box(0.48, 0.55, 0.04, tableM, [0, 0.75, -0.22]));
    for (const [dx, dz] of [[-0.21, -0.2], [0.21, -0.2], [-0.21, 0.2], [0.21, 0.2]]) g.add(cyl(0.018, 0.018, 0.44, tableM, [dx, 0.22, dz], undefined, 6)); };
  chair(TX, TZ - 0.72, 0); chair(TX + 0.95, TZ + 0.15, -Math.PI / 2);
  root.add(cyl(0.22, 0.17, 0.4, toon("#c8643a"), [7.1, 0.32, 0.4], undefined, 12), bush(3, 0.7, "#3f8a4a").translateX(7.1).translateY(0.45).translateZ(0.4));
  // jardin : palmiers, buissons, boîte aux lettres, réverbères
  for (const [x, z, h, s] of [[-9.6, 4.6, 7.5, 1], [9.4, 5.4, 6.8, 2], [12.6, 3.0, 8.2, 3], [-14.5, 7.2, 7.0, 4], [-6.5, 19.6, 7.4, 5], [8.2, 20.2, 6.6, 6], [22, 19.4, 7.8, 7], [-24, 6.4, 7.2, 8], [-7.2, 3.6, 6.6, 9], [-0.5, 5.7, 7.6, 10]] as [number, number, number, number][]) { const p = palm(h, s); p.position.set(x, 0, z); root.add(p); }
  for (const [x, z] of [[-7.4, 0.6], [-1.8, 0.6], [-0.6, 0.7], [8.4, 0.6]] as [number, number][]) { const b = bush(Math.round(x * 7), 0.8); b.position.set(x, 0, z); root.add(b); }
  const mb = new THREE.Group(); mb.position.set(-1.3, 0, 7.5); root.add(mb);
  mb.add(cyl(0.04, 0.04, 1.0, toon("#f4f1e8"), [0, 0.5, 0], undefined, 6), box(0.24, 0.24, 0.48, toon("#2a3a6a"), [0, 1.1, 0]), box(0.03, 0.14, 0.05, toon("#e2453c"), [0.13, 1.25, -0.1]));
  for (const x of [-13, 14]) { const l = streetLamp(); l.position.set(x, 0, 8.0); root.add(l); }
  // voisins (de part et d'autre, et en face)
  for (const [x, z, ry, col, s] of [[-21, 0, 0, "#a8d4c8", 1], [21, 0, 0, "#f2e2a0", 2], [-14, 26, Math.PI, "#f0c0b0", 3], [2, 26, Math.PI, "#c8d8f0", 4], [18, 26, Math.PI, "#e8d0f0", 5]] as [number, number, number, string, number][]) {
    const n = neighbour(s, col, "#7a7f8c"); n.position.set(x, 0, z); n.rotation.y = ry; root.add(n);
  }
  root.add(skyline(12, 330, 30, 0, -40, [-0.85, 0.85]));
  // ---- la chambre de Laszlo (intérieur) ----
  const wallIn = toon("#e6dcc8"), floorM = toon("#ffffff", { map: planksHD() });
  (floorM.map as THREE.Texture).repeat.set(2, 1.5);
  root.add(mesh(new THREE.PlaneGeometry(6.2, 4.4), floorM, [-4.7, 0.01, -2.4], [-Math.PI / 2, 0, 0]));
  root.add(box(6.2, 2.8, 0.1, wallIn, [-4.7, 1.4, -4.65]), box(0.12, 2.8, 4.5, wallIn, [-1.55, 1.4, -2.4]), box(0.1, 2.8, 4.5, wallIn, [-7.75, 1.4, -2.4]));
  root.add(mesh(new THREE.PlaneGeometry(6.2, 4.5), toon("#f2ece0"), [-4.7, 2.8, -2.4], [Math.PI / 2, 0, 0]));
  root.add(lit(mesh(new THREE.CircleGeometry(0.22, 20), glowM("#fff0d0", 1.8), [-4.4, 2.78, -2.0], [Math.PI / 2, 0, 0])));
  const dk = desk(); dk.position.set(-4.5, 0, -4.15); root.add(dk);
  const mon = monitor(); mon.g.position.set(-4.75, 0.76, -4.3); root.add(mon.g);
  const scr = document.createElement("canvas"); scr.width = 1600; scr.height = 1000;
  const sg = scr.getContext("2d")!, scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 8;
  mon.screen.map = scrTex; mon.screen.color.setScalar(1.08); mon.screen.needsUpdate = true;
  let scrKey = "";
  const drawScreen = (n: number, zero: number) => { const k = n + "_" + zero.toFixed(2); if (k === scrKey) return; scrKey = k; const bg = imgEl("forum"); if (bg) sg.drawImage(bg, 0, 0, 1600, 1000); else A.forum(sg); A.forumText(sg, n, zero); scrTex.needsUpdate = true; };
  root.add(lit(mesh(new THREE.SphereGeometry(0.05, 10, 8), glowM("#fff2c8", 2.4), [-5.25, 1.12, -4.35])), cyl(0.012, 0.012, 0.34, toon("#3a3a44"), [-5.25, 0.94, -4.35], undefined, 6));
  const pc = pcTower(); pc.g.position.set(-2.95, 0, -4.15); root.add(pc.g);
  const ch = officeChair(); ch.position.set(-3.85, 0, -3.3); root.add(ch);
  // lit, affiche, étagère
  root.add(box(1.5, 0.35, 2.1, toon("#5a4030"), [-6.95, 0.18, -3.45]), box(1.45, 0.14, 2.0, toon("#3a6ab0"), [-6.95, 0.42, -3.4]), box(0.9, 0.14, 0.4, toon("#f4f1e8"), [-6.95, 0.52, -4.25]));
  root.add(plane(0.75, 1.05, toon("#ffffff", { map: ctx("geekPoster", 512, 720, A.geekPoster) }), [-7.69, 1.6, -3.2], [0, Math.PI / 2, 0]));
  root.add(box(0.3, 1.8, 0.9, toon("#8a6a4a"), [-1.75, 0.9, -1.2]));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) root.add(box(0.2, 0.28, 0.08, toon(["#c8302c", "#3a7ad8", "#f2c230", "#3fa07a"][(i + k) % 4]), [-1.75, 0.3 + i * 0.42, -1.55 + k * 0.1]));
  // calendrier mural (pages qui tournent)
  const CAL: V3 = [-3.95, 1.95, -4.59];
  const calBack = plane(0.4, 0.5, toon("#ffffff", { map: ctx("calMai22", 512, 640, A.calPage("MAI 2010", "18")) }), CAL); root.add(calBack);
  const calFlipP = new THREE.Group(); calFlipP.position.set(CAL[0], CAL[1] + 0.25, CAL[2] + 0.005); root.add(calFlipP);
  const calFlip = plane(0.4, 0.5, toon("#ffffff", { side: THREE.DoubleSide }), [0, -0.25, 0]); calFlipP.add(calFlip);
  const calPages: Record<string, THREE.Texture> = {};
  const calT = (k: string) => (calPages[k] ??= k.startsWith("S") ? ctx("calS" + k, 512, 640, A.calSummer(k.slice(1), k === "SJUIN" ? "#3fa07a" : k === "SJUILLET" ? "#f2a630" : "#d6342c")) : ctx("cal" + k, 512, 640, A.calPage("MAI 2010", k)));
  // le tas de pièces, les pièces qui jaillissent du PC
  const heap = coinHeap(1, 1); const heapG = new THREE.Group(); heapG.position.set(-2.35, 0.01, -3.0); heapG.add(heap); root.add(heapG);
  const spit = coins(36, 0.045); root.add(spit);
  // la bulle du petit-déjeuner
  const bubble = sprite(root, imgTex("reveDej", () => ctx("reveDej", 1024, 1024, A.reveDej)), 0.85, 0.85, [-3.25, 1.92, -3.0]);
  // ---- les boîtes à pizza sur la table ----
  const bGold = pizzaBox("gold"), bGold1 = pizzaBox("gold1"), bReal = pizzaBox("real"), bReal2 = pizzaBox("real"), bHalf = pizzaBox("real2"), bTicket = pizzaBox("real", false);
  for (const b of [bGold, bGold1, bReal, bReal2, bHalf, bTicket]) { b.g.position.set(TX, TY, TZ); root.add(b.g); }
  const halo = sprite(root, ctx("halo", 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, "rgba(255,220,120,0.9)"); gr.addColorStop(0.4, "rgba(255,190,60,0.35)"); gr.addColorStop(1, "rgba(255,160,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }), 0.9, 0.9, [TX, TY + 0.1, TZ]);
  (halo.material as THREE.MeshBasicMaterial).blending = THREE.AdditiveBlending; (halo.material as THREE.MeshBasicMaterial).depthWrite = false; (halo.material as THREE.MeshBasicMaterial).alphaTest = 0;
  // le ticket scotché sur le couvercle (enfant du couvercle : il décolle avec la boîte), le cercle rouge autour de « 41 $ »
  const tk = plane(0.17, 0.227, flat("#ffffff", { map: imgTex("ticket", () => ctx("ticket", 768, 1024, A.ticket)) }), [0.02, 0.0095, BOX_W / 2 + 0.01], [-Math.PI / 2, 0, 0.12]); bTicket.lid.add(tk);
  for (const dx of [-0.07, 0.09]) bTicket.lid.add(plane(0.07, 0.025, flat("#fff8d8", { transparent: true, opacity: 0.6 }), [dx + 0.02, 0.0098, BOX_W / 2 + 0.01 - 0.105 + (dx > 0 ? 0.02 : -0.01)], [-Math.PI / 2, 0, 0.12 + (dx > 0 ? -0.5 : 0.5)]));
  const circleC = document.createElement("canvas"); circleC.width = 512; circleC.height = 256; const ccg = circleC.getContext("2d")!, circleT = new THREE.CanvasTexture(circleC); circleT.colorSpace = THREE.SRGBColorSpace;
  const circ = plane(0.15, 0.075, flat("#ffffff", { map: circleT, transparent: true, depthWrite: false }), [0.02 + 0.01, 0.0102, BOX_W / 2 + 0.01 + 0.06], [-Math.PI / 2, 0, 0.12]); bTicket.lid.add(circ); circ.layers.set(NOINK);
  let circK = -1;
  const drawCircle = (k: number) => { const q = Math.round(k * 20) / 20; if (q === circK) return; circK = q; ccg.clearRect(0, 0, 512, 256); if (q <= 0) { circleT.needsUpdate = true; return; }
    ccg.strokeStyle = "#e0241c"; ccg.lineWidth = 16; ccg.lineCap = "round"; ccg.beginPath(); ccg.ellipse(256, 128, 220, 96, -0.05, -2.6, -2.6 + q * 6.9); ccg.stroke(); circleT.needsUpdate = true; };
  // la flamme et la fumée de la boîte-fusée, l'explosion de pièces
  const flame = new THREE.Group(); root.add(flame);
  const fl1 = lit(mesh(new THREE.ConeGeometry(0.16, 0.9, 12), glowM("#ffb040", 2.4), [0, -0.5, 0], [Math.PI, 0, 0])), fl2 = lit(mesh(new THREE.ConeGeometry(0.08, 0.5, 10), glowM("#fff0b0", 3.0), [0, -0.3, 0], [Math.PI, 0, 0]));
  flame.add(fl1, fl2);
  const smoke = [0, 1, 2, 3, 4, 5].map(() => fxCard(root, 1.6));
  const burst = coins(240, 0.13, 1.15); root.add(burst);
  const nightPal = { lit: "#8f9ad0", mid: "#4a5590", shade: "#232a5a" };
  for (let i = 0; i < 9; i++) { const r = rng(300 + i), y = 110 + 120 * r(), w = 40 + 40 * r(), c = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: cloudSprite(1 + i, nightPal), transparent: true, depthWrite: false, fog: false }));
    c.position.set(-20 + 40 * r(), y, -25 + 30 * r()); c.layers.set(NOINK); root.add(c); c.userData.cloud = true; }
  // ---- pièces qui pleuvent (accroche, « un milliard ») ----
  const rain = coins(140, 0.06, 1.1); root.add(rain);
  // ---- les piles de boîtes (rafale finale) ----
  const STACKS: [number, number, number][] = [[3.3, 4.3, 6.4], [4.15, 5.05, 8.7], [5.0, 4.15, 7.3], [5.95, 4.85, 9.6], [6.8, 4.25, 6.0], [4.85, 5.95, 8.0]];
  const NPER = 200, stack = boxStack(STACKS.length * NPER); root.add(stack);
  // ---- personnages ----
  const laszlo = card(root, hOf(LASZLO, 1.8, 7), [0, 0, 0]);
  const livreur = card(root, hOf(LIVREUR, 1.75, 11), [2.95, 0.12, 1.25]);
  const zzzFx = fxCard(root, 0.6); void zzzFx;
  const ideaPop = sprite(root, popTex("idee", "!", "#ffd040", 512, 512), 0.4, 0.4, [TX + 0.42, 1.95, TZ - 0.6]);
  const zeroPop = sprite(root, popTex("zero", "0 RÉPONSE", "#ff4a3a", 1400, 300), 0.85, 0.182, [-4.55, 1.62, -4.0]);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), s4 = new THREE.Vector3(1, 1, 1), p4 = new THREE.Vector3();
  const setI = (m: THREE.InstancedMesh, i: number, p: V3, rx: number, ry: number, rz: number, sc = 1) => { e4.set(rx, ry, rz); q4.setFromEuler(e4); p4.set(...p); s4.setScalar(sc); m4.compose(p4, q4, s4); m.setMatrixAt(i, m4); };
  const hide = (m: THREE.InstancedMesh, from = 0) => { for (let i = from; i < m.count; i++) setI(m, i, [0, -50, 0], 0, 0, 0, 0.0001); };
  const fog = new THREE.Fog("#121838", 80, 900);
  return {
    root, fog,
    update: (f, cam) => {
      const inRoom = cam.position.z < -0.1 && cam.position.x < -1.5 && cam.position.y < 2.8;
      roomL.intensity = inRoom ? 10 : 7; deskL.intensity = inRoom ? 2.2 : 0;
      blades.rotation.y = -f * 0.22;
      stackL.intensity = between(f, B.s13c, B.s14) ? 12 : 0; if (stackL.intensity > 0) stackL.position.set(cam.position.x - 0.8, cam.position.y + 1.2, cam.position.z + 0.6);
      const ik = between(f, T.prouver, T.acheter - 4) ? pop(f, T.prouver, 7) : 0; ideaPop.visible = ik > 0; if (ik > 0) { ideaPop.scale.setScalar(ik); faceCam(ideaPop, cam); }
      const zk = between(f, T.personne - 2, B.s7) ? pop(f, T.personne - 2, 8) : 0; zeroPop.visible = zk > 0; if (zk > 0) { zeroPop.scale.setScalar(zk); faceCam(zeroPop, cam); }
      // ---- écran : le forum ----
      const nTyped = Math.round(A.FORUM_MSG.length * clamp01((f - 505) / (652 - 505)));
      const zero = f >= T.personne - 2 ? clamp01((f - T.personne + 2) / 6) : 0;
      if (f >= 470) drawScreen(nTyped, zero);
      else {
        const k = "boot" + Math.floor(f / 4) % 4;
        if (k !== scrKey) { scrKey = k; sg.fillStyle = "#13284a"; sg.fillRect(0, 0, 1600, 1000); A.btc(sg, 970, 420, 300, A.BTC, A.INK2, 0.1);
          A.inked(sg, "MINAGE EN COURS" + ".".repeat(Math.floor(f / 4) % 4), 620, 760, 58, "#e8eef6", A.INK2, 0, 800, "left");
          sg.fillStyle = "#2a4a7a"; sg.fillRect(620, 830, 700, 40); sg.fillStyle = "#5aff8a"; sg.fillRect(620, 830, 700 * ((f % 40) / 40), 40); scrTex.needsUpdate = true; }
      }
      // ---- calendrier ----
      calFlip.visible = false;
      const flipAt = (pages: string[], t0: number, step: number) => {
        const i = Math.max(0, Math.min(pages.length - 1, Math.floor((f - t0) / step))), u = clamp01(((f - t0) % step) / 6);
        (calBack.material as THREE.MeshToonMaterial).map = calT(pages[Math.min(pages.length - 1, i + (f >= t0 && u < 1 && i < pages.length - 1 ? 1 : 0))]); (calBack.material as THREE.MeshToonMaterial).needsUpdate = true;
        if (f >= t0 && u < 1 && i < pages.length - 1) { calFlip.visible = true; (calFlip.material as THREE.MeshToonMaterial).map = calT(pages[i]); (calFlip.material as THREE.MeshToonMaterial).needsUpdate = true; calFlipP.rotation.x = -2.8 * smooth(u); }
      };
      if (f < B.s13b) flipAt(["18", "19", "20", "21", "22"], T.jours - 8, 9);
      else flipAt(["SJUIN", "SJUILLET", "SAOÛT"], B.s13b - 2, 9);
      // ---- tas de pièces, pièces crachées par le PC ----
      const hk = smooth(clamp01((f - T.fabrique + 4) / 80));
      heapG.visible = hk > 0.01; heap.scale.set(0.05 + 0.6 * hk, 0.05 + 0.72 * hk, 0.05 + 0.6 * hk); heap.position.y = (0.05 + 0.72 * hk) / 2;
      const spitOn = between(f, T.fabrique - 2, 470) || between(f, B.s6, B.s7);
      for (let i = 0; i < spit.count; i++) {
        const per = 22, t = ((f + i * (per / spit.count) * 3.1) % per) / per, r = rng(i + 5);
        if (!spitOn) { setI(spit, i, [0, -50, 0], 0, 0, 0, 0.0001); continue; }
        const vx = 0.4 + 0.5 * r(), vz = 0.6 + 0.9 * r(), vy = 2.2 + 0.8 * r(), tt = t * 0.75;
        setI(spit, i, [-2.95 + vx * tt, 0.5 + vy * tt - 4.9 * tt * tt, -3.92 + vz * tt], f * 0.3 + i, i, f * 0.2, 1);
      }
      spit.instanceMatrix.needsUpdate = true;
      pc.led.visible = Math.floor(f / 3) % 2 === 0;
      bubble.visible = between(f, T.restera - 8, B.s6); if (bubble.visible) { bubble.scale.setScalar(pop(f, T.restera - 8, 8)); faceCam(bubble, cam); }
      // ---- boîtes sur la table ----
      const S1 = f < B.s2, S9 = between(f, B.s9, B.s10), S10 = between(f, B.s10, B.s11) || between(f, B.s11, FLASH_AT), S13 = between(f, B.s13, B.s13b), S14 = f >= B.s14;
      bGold.g.visible = S1; bGold.open(smooth(clamp01((f - 3) / 18)));
      halo.visible = S1 && f > 8; if (halo.visible) { halo.scale.setScalar(lerp(0.4, 1.1, clamp01((f - 8) / 14)) * (1 + 0.04 * Math.sin(f * 0.7))); faceCam(halo, cam); }
      bReal.g.visible = S9; bReal2.g.visible = S9;
      if (S9) { bReal.g.position.set(TX - 0.25, TY, TZ + 0.04); bReal.g.rotation.y = Math.PI / 2 + 0.06; bReal2.g.position.set(TX + 0.25, TY, TZ + 0.02); bReal2.g.rotation.y = -Math.PI / 2 - 0.1;
        const o = smooth(clamp01((f - B.s9 + 6) / 14)); bReal.open(o); bReal2.open(o); }
      bHalf.g.visible = S13; bHalf.open(1); bHalf.g.position.set(TX + 0.14, TY, TZ + 0.06); bHalf.g.rotation.y = -Math.PI / 2 - 0.08;
      bGold1.g.visible = S14; bGold1.open(1); bGold1.g.position.set(TX + 0.14, TY, TZ + 0.06); bGold1.g.rotation.y = -Math.PI / 2 - 0.08;
      bTicket.g.visible = S10; bTicket.open(0);
      drawCircle(clamp01((f - T.quarante + 2) / 12));
      const flying = f >= LAUNCH && f < FLASH_AT;
      porchRoof.visible = fan.visible = !between(f, LAUNCH + 7, B.s12); // la boîte-fusée traverse le toit du porche
      if (S10) {
        const p = rocket(f); bTicket.g.position.set(p[0], p[1], p[2]);
        const t = Math.max(0, f - LAUNCH); bTicket.g.rotation.set(flying ? 0.25 * Math.sin(t * 0.21) : 0, flying ? t * 0.05 : 0, flying ? 0.2 * Math.sin(t * 0.17) : 0);
        // tremblement avant le décollage
        if (f >= T.envole - 14 && f < LAUNCH) bTicket.g.position.x += 0.006 * (f % 2 ? 1 : -1);
      }
      flame.visible = flying || between(f, T.envole - 10, LAUNCH);
      if (flame.visible) { const p = rocket(f), k = f < LAUNCH ? 0.35 : 1; flame.position.set(p[0], p[1] - 0.02, p[2]); flame.rotation.copy(bTicket.g.rotation); flame.scale.set(k * (0.9 + 0.2 * Math.sin(f * 1.7)), k * (1 + 0.35 * Math.sin(f * 2.3)), k * (0.9 + 0.2 * Math.sin(f * 1.7))); }
      smoke.forEach((c, i) => {
        if (!(f >= LAUNCH - 6 && f < FLASH_AT + 10)) { c.mesh.visible = false; return; }
        const age = (f - LAUNCH + i * 5) % 30, born = f - age, p = rocket(Math.max(LAUNCH, Math.min(born, FLASH_AT)));
        const early = born < LAUNCH + 12; // fumée sur la table : petite, elle s'étale sur les côtés (la caméra est tout près)
        if (early) showPuff(c, age / 30, [p[0], p[1] - 0.05, p[2]], "#c8ccd8", cam, [0.75 * (i % 2 ? 1 : -1), 0.12, -0.35]);
        else showPuff(c, age / 30, [p[0], p[1] - 0.4, p[2]], "#c8ccd8", cam, [0.3, -1.5, 0.2]);
        c.mesh.scale.setScalar(early ? 0.15 + 0.4 * (age / 30) : 0.5 + 2.6 * (age / 30) * (born > LAUNCH + 30 ? 3 : 1));
      });
      const bt = f - FLASH_AT, b0 = rocket(FLASH_AT);
      for (let i = 0; i < burst.count; i++) {
        if (bt < 0 || f >= B.s12) { setI(burst, i, [0, -50, 0], 0, 0, 0, 0.0001); continue; }
        const r = rng(i * 7 + 1), th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), sp = 0.05 + 0.16 * r(), d = Math.min(bt, 60);
        const dx = Math.sin(ph) * Math.cos(th) * sp, dy = Math.cos(ph) * sp + 0.25, dz = Math.sin(ph) * Math.sin(th) * sp;
        setI(burst, i, [b0[0] + dx * d, b0[1] + dy * d * 0.5 - 0.0015 * d * d, b0[2] + dz * d], f * 0.25 + i, i * 0.7, f * 0.18 + i, 1);
      }
      burst.instanceMatrix.needsUpdate = true;
      // ---- pluie de pièces (plan 2) ----
      for (let i = 0; i < rain.count; i++) {
        const r = rng(i * 3 + 11), t0 = T.milliard - 10 + r() * 34, t = f - t0;
        if (t < 0 || f >= B.s3) { setI(rain, i, [0, -50, 0], 0, 0, 0, 0.0001); continue; }
        const x = 1.3 + 4.2 * r(), z = 0.4 + 2.3 * r(), y0 = 3.4 + 1.5 * r(), y = Math.max(0.135 + (i % 5) * 0.012, y0 - 0.012 * t * t);
        const landed = y0 - 0.012 * t * t <= 0.135;
        setI(rain, i, [x, y, z], landed ? Math.PI / 2 : f * 0.4 + i, i * 1.3, landed ? 0 : f * 0.3, 1);
      }
      rain.instanceMatrix.needsUpdate = true;
      // ---- piles de boîtes ----
      const grow = (k: number) => smooth(clamp01((f - B.s13c - k * 3) / (B.s13d - B.s13c - 18)));
      let ii = 0;
      STACKS.forEach(([x, z, hmax], k) => {
        const on = f >= B.s13c && f < B.s14, n = on ? Math.floor((hmax / BOX_H) * grow(k)) : 0, r = rng(k * 13 + 2);
        for (let j = 0; j < NPER; j++, ii++) {
          if (j >= n) { setI(stack, ii, [0, -50, 0], 0, 0, 0, 0.0001); continue; }
          const drop = j === n - 1 && n < hmax / BOX_H ? 0.25 : 0;
          setI(stack, ii, [x + 0.04 * Math.sin(j * 0.37 + k), j * BOX_H + BOX_H / 2 + drop, z + 0.04 * Math.cos(j * 0.29 + k)], 0, (r() - 0.5) * 0.5 + 0.06 * Math.sin(j * 1.7), 0);
        }
      });
      stack.instanceMatrix.needsUpdate = true;
      // ---- porte ----
      doorP.rotation.y = 1.45 * smooth(clamp01((f - B.s8 - 4) / 10)) * (between(f, B.s8, B.s9) ? 1 : 0);
      (bell.material as THREE.MeshBasicMaterial).color.set(new THREE.Color("#ffe0a0").multiplyScalar(between(f, B.s8 - 2, B.s8 + 6) ? 3 : 1.6));
      // ---- Laszlo ----
      const L = laszlo;
      L.mesh.visible = true;
      if (f < B.s2) L.mesh.visible = false;
      else if (f < B.s3) {
        L.mesh.position.set(3.2, 0.12, 1.15);
        const shock = f >= T.milliard;
        pose(L, LASZLO, { expr: shock ? "shock" : f >= T.pizzas ? "proud" : "grin", hold: "pizza", seed: 7, blink: shock ? 0 : blinkAt(f, 7), look: 0, pop: shock ? Math.min(1, pop(f, T.milliard, 6)) : 0, sweat: shock ? clamp01((f - T.milliard) / 25) : -1 }, cam);
      } else if (f < B.s7) {
        L.mesh.position.set(-3.85, SIT, -3.2);
        const typing = between(f, 500, T.comme), dream = f >= T.restera - 10, asleep = f >= T.accepte;
        pose(L, LASZLO, { expr: asleep ? "neutral" : dream ? "dream" : f >= B.s6 ? (f >= T.personne ? "sad" : "neutral") : typing ? (Math.floor(f / 5) % 2 ? "smile_closed" : "smile") : f >= T.fabrique ? "grin" : "smile",
          mode: "sit", seed: 7, blink: asleep ? 1 : blinkAt(f, 7), look: dream ? 0 : -1, zzz: asleep ? clamp01((f - T.accepte) / 10) : 0, t: f, headTilt: asleep ? 14 : 0 }, cam);
      } else if (between(f, B.s8, B.s9)) {
        const out = f >= B.s8 + 6;
        L.mesh.visible = out; L.mesh.position.set(1.95, 0.12, 0.15);
        const got = f >= T.laszlo2 + 18;
        if (out) pose(L, LASZLO, { expr: got ? "grin" : "smile", hold: got ? "pizza" : null, seed: 7, blink: blinkAt(f, 7), look: 1, wave: !got && f < T.laszlo2 + 14 ? 0.8 : undefined }, cam);
      } else if (between(f, B.s9, B.s10) || S13 || S14) {
        L.mesh.position.set(TX, SIT, TZ - 0.72);
        if (S9) {
          const idea = between(f, T.veut, T.acheter - 4), slice = between(f, T.acheter - 4, 1062), camOn = f >= 1062;
          const flash = f >= T.vrai - 1 && f < T.vrai + 4 ? 1 : 0;
          pose(L, LASZLO, { expr: idea ? "proud" : slice ? "lick" : camOn ? "grin" : "smile", mode: "sit", seed: 7, blink: blinkAt(f, 7), look: 0,
            bulb: idea ? (f >= T.prouver ? 1 : 0) : undefined, item: slice ? ["slice", 1] : camOn ? ["camera", flash] : null, t: f }, cam);
        } else if (S13) {
          const bite = Math.floor((f - B.s13) / 9) % 2 === 0 && f < T.regrette;
          pose(L, LASZLO, { expr: f >= T.regrette ? "wink" : bite ? "lick" : "laugh", mode: "sit", seed: 7, blink: f >= T.regrette ? 0 : blinkAt(f, 7), look: 0, item: ["slice", 1], thumb: f >= T.regrette }, cam);
        } else {
          const pt = between(f, T.toi2 - 2, T.mangees), q = f >= T.ces2;
          pose(L, LASZLO, { expr: f >= VERIFIED_AT ? "wink" : pt ? "grin" : f >= T.mangees && f < T.ces2 ? "lick" : q ? "smile" : "smile", mode: "sit", seed: 7, blink: f >= VERIFIED_AT ? 0 : blinkAt(f, 7), look: 0,
            point: pt ? 1 : undefined, quest: q && f < VERIFIED_AT ? Math.min(1, pop(f, T.ces2, 7)) : 0, thumb: f >= VERIFIED_AT }, cam);
        }
      } else if (between(f, B.s13c, B.s14)) {
        if (f < B.s13d) { L.mesh.position.set(3.6, 0, 6.9); pose(L, LASZLO, { expr: f >= T.dizaines ? "laugh" : "shock", seed: 7, blink: blinkAt(f, 7), look: 1, item: ["slice", 1], pop: f < T.dizaines ? 0.6 : 0 }, cam); }
        else { const [x, z, h] = STACKS[3]; L.mesh.position.set(x, h + 0.02, z); pose(L, LASZLO, { expr: "laugh", seed: 7, blink: blinkAt(f, 7), look: 0, wave: 1, item: ["slice", 1] }, cam); }
      } else L.mesh.visible = false;
      // ---- le livreur ----
      livreur.mesh.visible = between(f, B.s8, B.s9);
      if (livreur.mesh.visible) {
        const gave = f >= T.laszlo2 + 18, q = f >= T.pourquoi;
        pose(livreur, LIVREUR, { expr: q ? "suspicious" : "smile", hold: gave ? null : "pizza", seed: 11, blink: q ? 0 : blinkAt(f, 11), look: -1, quest: q ? Math.min(1, pop(f, T.pourquoi, 7)) : 0, headTilt: q ? 8 : 0, palm: gave && !q ? 0.6 : undefined }, cam);
      }
      void puff; void cyl; void Card;
    },
  };
};
