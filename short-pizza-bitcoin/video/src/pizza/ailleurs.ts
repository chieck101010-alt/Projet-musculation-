// Les autres décors : la supérette de 2010 (l'œuf qui éclot, la pièce ₿ qui ne vaut rien), la chambre de Jeremy en
// Californie (le téléphone, la carte), la carte des États-Unis (Californie -> Floride), le désert du road trip.
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, blinkAt, smooth, clamp01, lerp, V3 } from "./kit";
import { sunVec, makeLights, CLOUD_GOLDP, CLOUD_DAYP } from "./env";
import { JEREMY, VENDEUR } from "./cast";
import * as A from "./art";
import { T, BOUNDS as B, carX, CAR_Z } from "./story";
import { rng, planksHD } from "./paint";
import { imgTex } from "./images";
import { coins, egg, palm, pizzaBox, cactus, mesa, convertible, glowM, lit } from "./build";
import { SetObj, hOf, card, pose, fxCard, showPuff, pop, between, noiseTex, sky, clouds, sprite, faceCam, popTex, talk } from "./setkit";

const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3();
const setI = (m: THREE.InstancedMesh, i: number, p: V3, rx: number, ry: number, rz: number, sc = 1) => { e4.set(rx, ry, rz); q4.setFromEuler(e4); p4.set(...p); s4.setScalar(sc); m4.compose(p4, q4, s4); m.setMatrixAt(i, m4); };

// =====================================================================================================
// La supérette (2010, la nuit, néons) : comptoir en x -1,3..1,7 (dessus à y = 1,0), vendeur derrière
// =====================================================================================================
export const shopSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(80, 70), sunCol: "#f2fbff", sunI: 1.25, skyCol: "#e8f4ff", gndCol: "#7a8a8a", hemiI: 1.2, amb: 0.18 });
  const tiles = ctx("tiles", 256, 256, (g) => { g.fillStyle = "#e8e8e2"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#b8c4c8"; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }, [12, 10]);
  root.add(mesh(new THREE.PlaneGeometry(12, 10), toon("#ffffff", { map: tiles }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const wall = toon("#d4e8dc");
  root.add(box(12, 3.2, 0.1, wall, [0, 1.6, -2.7]), box(0.1, 3.2, 8, wall, [-4.5, 1.6, 0]), box(0.1, 3.2, 8, wall, [4.5, 1.6, 0]));
  root.add(mesh(new THREE.PlaneGeometry(12, 8), toon("#eef2f0"), [0, 3.2, 0], [Math.PI / 2, 0, 0]));
  for (const [x, z] of [[-1.8, -1], [1.8, -1], [-1.8, 1.5], [1.8, 1.5]]) root.add(lit(box(1.6, 0.06, 0.18, glowM("#f4fbff", 2.0), [x, 3.15, z])));
  // rayonnages du fond
  const shelfT = ctx("shelfTex", 512, 512, A.shelfTex, [1, 1]);
  for (const x of [-3.0, -1.3, 1.6, 3.3]) { root.add(box(1.6, 2.1, 0.5, toon("#9aa2ae"), [x, 1.05, -2.4])); root.add(plane(1.5, 2.0, toon("#ffffff", { map: shelfT }), [x, 1.05, -2.14])); }
  // frigo vitré (à droite)
  const fridgeT = ctx("fridge", 256, 512, (g) => { g.fillStyle = "#cfefff"; g.fillRect(0, 0, 256, 512); const r = rng(4), cols = ["#e2453c", "#3a7ad8", "#3fa07a", "#f2c230", "#ff8a3a"];
    for (let s = 0; s < 5; s++) { g.fillStyle = "#9ab8c8"; g.fillRect(0, s * 102 + 96, 256, 6); for (let x = 8; x < 250; x += 30) { g.fillStyle = cols[Math.floor(r() * 5)]; g.fillRect(x, s * 102 + 30, 22, 66); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(x + 4, s * 102 + 40, 5, 40); } }
    g.strokeStyle = "#e8eef2"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 502); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 512); g.stroke(); });
  const frM = flat("#ffffff", { map: fridgeT }); frM.color.setScalar(1.05);
  root.add(box(0.6, 2.3, 2.4, toon("#e8eef2"), [4.15, 1.15, -0.8]), lit(plane(2.2, 2.0, frM, [3.84, 1.15, -0.8], [0, -Math.PI / 2, 0])));
  // enseigne néon « OPEN 24/7 »
  const neonM = flat("#ffffff", { map: ctx("neon", 1024, 300, A.neon), transparent: true, depthWrite: false }); neonM.color.setScalar(1.7);
  const neon = lit(plane(1.8, 0.53, neonM, [0.2, 2.6, -2.63])); root.add(neon);
  // le comptoir, la caisse, les présentoirs
  const ctrT = ctx("counterFront", 512, 256, (g) => { g.fillStyle = "#c8302c"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#f4f1e8"; g.fillRect(0, 60, 512, 30); g.fillStyle = "#9a2420"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 100, 4, 156); }, [3, 1]);
  root.add(box(3.0, 0.96, 0.62, toon("#ffffff", { map: ctrT }), [0.2, 0.48, 0.2]), box(3.1, 0.05, 0.7, toon("#d8dce2"), [0.2, 0.985, 0.2]));
  const reg = new THREE.Group(); reg.position.set(1.15, 1.01, 0.1); root.add(reg);
  reg.add(box(0.42, 0.14, 0.36, toon("#3a3a44"), [0, 0.07, 0]), box(0.36, 0.06, 0.2, toon("#5a5a66"), [0, 0.17, 0.05], [-0.4, 0, 0]));
  reg.add(box(0.26, 0.18, 0.04, toon("#2a2a30"), [0, 0.3, -0.12]), lit(plane(0.22, 0.13, flat("#ffffff", { map: ctx("regScr", 256, 150, (g) => { g.fillStyle = "#0e2a18"; g.fillRect(0, 0, 256, 150); A.inked(g, "0,004 $", 128, 78, 54, "#5aff8a", A.INK2, 0, 800); }) }), [0, 0.3, -0.099])));
  root.add(box(0.36, 0.3, 0.22, toon("#f2c230"), [-1.0, 1.15, 0.25]), box(0.36, 0.06, 0.22, toon("#3a7ad8"), [-1.0, 1.33, 0.25]));
  for (let i = 0; i < 4; i++) root.add(box(0.08, 0.16, 0.05, toon(["#e2453c", "#3fa07a", "#ff8a3a", "#7a5ac9"][i]), [-1.12 + i * 0.08, 1.4, 0.25]));
  // l'œuf, la pièce, l'étiquette de prix
  const eg = egg(); eg.g.position.set(-0.25, 1.106, 0.15); root.add(eg.g);
  const coin = coins(1, 0.06, 1.15); root.add(coin);
  const tag = new THREE.Group(); tag.position.set(0.32, 1.0, 0.26); tag.rotation.y = -0.25; root.add(tag);
  const tagM = toon("#ffffff", { map: imgTex("prix", () => ctx("prix", 1024, 512, A.prix)) });
  const tagF = plane(0.44, 0.22, tagM, [0, 0.11, 0.035], [-0.3, 0, 0]); tag.add(tagF, plane(0.44, 0.22, toon("#fffbea"), [0, 0.11, -0.035], [0.3, Math.PI, 0]));
  const sparkle = sprite(root, popTex("crack", "CRAC !", "#ffffff", 1024, 300), 0.17, 0.051, [-0.31, 1.25, 0.2]);
  (sparkle.material as THREE.Material).depthTest = false; sparkle.renderOrder = 12; // l'onomatopée passe devant la pièce
  const vendor = card(root, hOf(VENDEUR, 1.72, 13), [0.25, 0, -0.55]);
  return {
    root, fog: new THREE.Fog("#c8dcd8", 30, 80),
    update: (f, cam) => {
      const crack = T.naitre - 2, k = clamp01((f - crack) / 5);
      eg.top.position.set(-0.03 * k, 0.05 * k + 0.02 * Math.sin(Math.PI * k), 0); eg.top.rotation.z = 0.9 * k;
      eg.bot.rotation.z = f >= crack - 8 && f < crack ? 0.12 * Math.sin(f * 2.2) : 0; eg.top.rotation.x = f >= crack - 8 && f < crack ? 0.1 * Math.sin(f * 2.2) : 0;
      const ck = sparkle.visible = between(f, crack, crack + 12); if (ck) { sparkle.scale.setScalar(pop(f, crack, 6)); faceCam(sparkle, cam); }
      // la pièce : jaillit de l'œuf, retombe à plat sur le comptoir, puis glisse au loin (« presque rien »)
      const t = f - crack;
      let p: V3 = [0, -50, 0], rx = 0, ry = 0;
      if (t >= 0) {
        if (t < 14) { const u = t / 14; p = [lerp(-0.25, -0.02, u), 1.13 + 0.2 * Math.sin(Math.PI * u) + lerp(0, -0.068, u), lerp(0.15, 0.3, u)]; rx = Math.PI / 2; ry = t * 0.9; }
        else { const s = f >= T.rien ? smooth(clamp01((f - T.rien) / 12)) : 0; p = [-0.02 - 1.1 * s, 1.062, 0.3]; rx = Math.PI / 2; ry = (f >= T.rien ? -1.1 * s / 0.06 : 0) + 0.15 * Math.sin(Math.max(0, t - 14) * 0.9) * Math.exp(-Math.max(0, t - 14) / 8); }
      }
      setI(coin, 0, p, rx, ry, 0, 1); coin.instanceMatrix.needsUpdate = true;
      const tk = f >= T.vaut - 2 ? pop(f, T.vaut - 2, 7) : 0; tag.visible = tk > 0; tag.scale.setScalar(Math.max(0.001, tk));
      const sh = f >= T.rien - 3;
      pose(vendor, VENDEUR, { expr: sh ? "sneer" : f >= T.vaut - 4 ? "suspicious" : f >= crack ? "shock" : "neutral", seed: 13, blink: f >= crack && f < crack + 20 ? 0 : blinkAt(f, 13),
        look: -1, pockets: sh, pop: between(f, crack, crack + 18) ? 0.7 : 0, headTilt: f >= T.vaut - 4 && !sh ? 6 : 0 }, cam);
    },
  };
};

// =====================================================================================================
// La chambre de Jeremy (Californie, fin d'après-midi) : Jeremy debout en (0, 0, 0)
// =====================================================================================================
export const jeremySet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(-60, 28), sunCol: "#ffe2b8", sunI: 1.7, skyCol: "#d8e8ff", gndCol: "#7a6a5a", hemiI: 1.15, amb: 0.15 });
  const wall = toon("#8ec2e6"), floorM = toon("#ffffff", { map: noiseTex("carpet", "#b8a48a", 8, 0.08, 0.08, 3000) });
  root.add(mesh(new THREE.PlaneGeometry(8, 8), floorM, [0, 0, 0], [-Math.PI / 2, 0, 0]));
  root.add(box(8, 2.9, 0.1, wall, [0, 1.45, -2.4]), box(0.1, 2.9, 8, wall, [-3.2, 1.45, 0]), box(0.1, 2.9, 8, wall, [3.2, 1.45, 0]));
  root.add(mesh(new THREE.PlaneGeometry(8, 8), toon("#f4f1e8"), [0, 2.9, 0], [Math.PI / 2, 0, 0]));
  // fenêtre : ciel de Californie, palmier
  const winT = ctx("calWin", 512, 400, (g) => { const gr = g.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, "#5aa8e8"); gr.addColorStop(1, "#ffd8a8"); g.fillStyle = gr; g.fillRect(0, 0, 512, 400);
    g.fillStyle = "#ffe8a0"; g.beginPath(); g.arc(380, 300, 40, 0, 7); g.fill();
    g.strokeStyle = "#3a2a24"; g.lineWidth = 14; g.beginPath(); g.moveTo(140, 400); g.quadraticCurveTo(150, 250, 120, 120); g.stroke();
    g.fillStyle = "#2a5a3a"; for (let i = 0; i < 7; i++) { const a = -Math.PI + (i / 6) * Math.PI; g.beginPath(); g.ellipse(120 + Math.cos(a) * 60, 120 + Math.sin(a) * 30 + 20, 70, 14, a, 0, 7); g.fill(); }
    g.fillStyle = "#ffffff"; g.fillRect(250, 0, 12, 400); g.fillRect(0, 194, 512, 12); });
  const wM = flat("#ffffff", { map: winT }); wM.color.setScalar(1.1);
  root.add(lit(plane(1.7, 1.3, wM, [-1.3, 1.6, -2.34])), box(1.9, 0.1, 0.18, toon("#f4f1e8"), [-1.3, 0.9, -2.3]), box(1.9, 0.1, 0.1, toon("#f4f1e8"), [-1.3, 2.3, -2.32]));
  root.add(plane(0.75, 1.05, toon("#ffffff", { map: ctx("poster", 512, 720, A.poster) }), [1.0, 1.75, -2.34]));
  root.add(box(1.4, 0.4, 2.0, toon("#5a4030"), [2.3, 0.2, -1.3]), box(1.35, 0.15, 1.9, toon("#3fa07a"), [2.3, 0.47, -1.25]), box(0.9, 0.14, 0.4, toon("#f4f1e8"), [2.3, 0.6, -2.1]));
  // bureau, ordinateur portable, guitare, skate
  root.add(box(1.3, 0.04, 0.6, toon("#c8a070"), [-2.2, 0.74, -1.9]), box(1.2, 0.72, 0.04, toon("#a8845a"), [-2.2, 0.36, -2.15]));
  root.add(box(0.36, 0.02, 0.26, toon("#c8ccd4"), [-2.2, 0.77, -1.85]), box(0.36, 0.24, 0.02, toon("#c8ccd4"), [-2.2, 0.89, -1.98], [-0.2, 0, 0]));
  const gtr = new THREE.Group(); gtr.position.set(2.85, 0, -0.1); gtr.rotation.z = 0.15; root.add(gtr);
  const body = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 20), toon("#ff8a3a"), [0, 0.35, 0], [Math.PI / 2, 0, 0]); body.scale.set(1, 1, 1.3); gtr.add(body);
  gtr.add(box(0.06, 0.75, 0.03, toon("#3a2a1a"), [0, 0.9, 0]));
  root.add(box(0.8, 0.03, 0.22, toon("#2a2a30"), [-1.0, 0.1, 0.9], [0, 0.4, 0]));
  for (const [x, z] of [[-1.3, 0.8], [-0.7, 1.0]]) root.add(cyl(0.035, 0.035, 0.05, toon("#f2c230"), [x, 0.035, z], [0, 0, Math.PI / 2], 10));
  const jeremy = card(root, hOf(JEREMY, 1.85, 17), [0, 0, 0]);
  const age = sprite(root, popTex("19ans", "19 ANS", "#ffd040", 1024, 300), 0.9, 0.26, [0.0, 2.2, 0.1]);
  return {
    root, fog: new THREE.Fog("#d8e8f8", 30, 80),
    update: (f, cam) => {
      const ak = between(f, T.dixneuf - 2, B.s7b) ? pop(f, T.dixneuf - 2, 7) : 0; age.visible = ak > 0; if (ak > 0) { age.scale.setScalar(ak); faceCam(age, cam); }
      const call = f >= T.commande - 2, cardOn = f >= T.tel - 4;
      pose(jeremy, JEREMY, { expr: call ? (talk(f, T.commande, B.s7c) ? "talk" : "grin") : f >= T.jeune ? "grin" : "smile", seed: 17, blink: blinkAt(f, 17), look: 0,
        wave: !call && between(f, T.jeune - 4, T.commande - 4) ? 1 : undefined, call, cardL: cardOn, t: f }, cam);
    },
  };
};

// =====================================================================================================
// La carte des États-Unis posée à plat (100 px = 1 m) ; une boîte à pizza vole de Los Angeles à Jacksonville
// =====================================================================================================
const mapW = (ll: [number, number]): V3 => { const [x, y] = A.mapXY(ll[0], ll[1]); return [x / 100 - A.MAPW / 200, 0, y / 100 - A.MAPH / 200]; };
export const carteSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(-50, 60), sunCol: "#fff4e0", sunI: 1.5, skyCol: "#f4ecd8", gndCol: "#5a4030", hemiI: 1.1, amb: 0.2 });
  root.add(mesh(new THREE.PlaneGeometry(60, 40), toon("#ffffff", { map: planksHD() }), [0, -0.05, 0], [-Math.PI / 2, 0, 0]));
  const mapM = toon("#ffffff", { map: imgTex("carte", () => ctx("carte", A.MAPW, A.MAPH, A.carte)) });
  root.add(mesh(new THREE.PlaneGeometry(A.MAPW / 100, A.MAPH / 100), mapM, [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const la = mapW(A.LA), jx = mapW(A.JAX);
  const N = 30, dots = coins(N, 0.09, 1.05); root.add(dots);
  const path = (u: number): V3 => [lerp(la[0], jx[0], u), 0.15 + 2.4 * Math.sin(Math.PI * u), lerp(la[2], jx[2], u) - 1.6 * Math.sin(Math.PI * u)];
  const bx = pizzaBox("real"); bx.g.scale.setScalar(2.6); root.add(bx.g);
  const pin = new THREE.Group(); root.add(pin); pin.position.set(jx[0], 0, jx[2]);
  pin.add(mesh(new THREE.ConeGeometry(0.09, 0.6, 10), toon("#d6342c"), [0, 0.3, 0], [Math.PI, 0, 0]), mesh(new THREE.SphereGeometry(0.2, 14, 10), toon("#d6342c"), [0, 0.7, 0]));
  const phone = sprite(root, popTex("ring", "DRING !", "#ffd040", 1024, 300), 1.6, 0.47, [la[0], 1.2, la[2]]);
  return {
    root, fog: new THREE.Fog("#3a2a20", 40, 90),
    update: (f, cam) => {
      const a = B.s7c, b = B.s8 - 4, u = smooth(clamp01((f - a - 2) / (b - a - 2)));
      for (let i = 0; i < N; i++) { const ui = i / (N - 1); const p = path(ui); setI(dots, i, ui <= u ? [p[0], 0.03, p[2]] : [0, -50, 0], 0, 0, 0, ui <= u ? 1 : 0.0001); }
      dots.instanceMatrix.needsUpdate = true;
      const p = path(u); bx.g.position.set(p[0], p[1], p[2]); bx.g.rotation.set(0.25 * Math.sin(f * 0.3), -0.5 + u * 0.8, 0.2 * Math.cos(f * 0.27));
      const pk = f >= b - 2 ? pop(f, b - 2, 7) : 0; pin.visible = pk > 0; pin.scale.setScalar(Math.max(0.001, pk));
      const rk = between(f, a, a + 16) ? pop(f, a, 6) : 0; phone.visible = rk > 0; if (rk > 0) { phone.scale.setScalar(rk); faceCam(phone, cam); }
    },
  };
};

// =====================================================================================================
// Le désert du road trip (heure dorée) : route le long de x (z -3,4..3,4), le cabriolet sur z = +1,6
// =====================================================================================================
export const desertSet = (): SetObj => {
  const root = new THREE.Group();
  sky(root, { top: "#3a5aa8", mid: "#8a8ac8", hor: "#ffc27a", low: "#a86a4a", glow: "#ffb060", sun: [250, 7], sunCol: "#fff0c0", sunSize: 0.9991 });
  makeLights(root, { sun: sunVec(250, 14), sunCol: "#ffd2a0", sunI: 2.0, skyCol: "#a8b8e8", gndCol: "#8a5a3a", hemiI: 1.05, amb: 0.12 });
  clouds(root, 14, CLOUD_GOLDP, 51, 110, 900, [Math.PI * 0.6, Math.PI * 1.4]); void CLOUD_DAYP;
  root.add(mesh(new THREE.PlaneGeometry(3000, 3000), toon("#ffffff", { map: noiseTex("sand", "#e2b07a", 300, 0.12, 0.12) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const road = ctx("road", 512, 256, (g) => { g.fillStyle = "#4a4a52"; g.fillRect(0, 0, 512, 256); const r = rng(6); for (let i = 0; i < 600; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.08)"; g.fillRect(r() * 512, r() * 256, 3, 3); }
    g.fillStyle = "#f4f1e8"; g.fillRect(0, 14, 512, 8); g.fillRect(0, 234, 512, 8); g.fillStyle = "#f2c230"; g.fillRect(0, 122, 300, 12); }, [100, 1]);
  root.add(mesh(new THREE.PlaneGeometry(1000, 6.8), toon("#ffffff", { map: road }), [0, 0.02, 0], [-Math.PI / 2, 0, 0]));
  for (const [x, z, w, h, s] of [[-140, -260, 90, 55, 1], [-20, -320, 140, 80, 2], [130, -240, 80, 48, 3], [260, -300, 120, 70, 4], [-300, -280, 110, 60, 5], [60, 280, 120, 60, 6]] as number[][]) { const m = mesa(s, w, h); m.position.set(x, 0, z); root.add(m); }
  const r = rng(31);
  for (let i = 0; i < 40; i++) { const side = r() < 0.5 ? -1 : 1, x = -120 + 240 * r(), z = side * (6 + 50 * r()); if (Math.abs(x - 10) < 4 && z < 0 && z > -9) continue; const c = cactus(i + 3, 2.4 + 2 * r()); c.position.set(x, 0, z); c.rotation.y = r() * 3; root.add(c); }
  for (let i = 0; i < 30; i++) { const rk = mesh(new THREE.DodecahedronGeometry(0.4 + 1.2 * r()), toon("#a8704a"), [-150 + 300 * r(), 0.2, (r() < 0.5 ? -1 : 1) * (5 + 40 * r())]); rk.scale.y = 0.6; root.add(rk); }
  // poteaux télégraphiques
  const poleM = toon("#6a4a30");
  for (let x = -150; x <= 150; x += 28) { root.add(cyl(0.12, 0.15, 7, poleM, [x, 3.5, -6.5], undefined, 8), box(1.6, 0.12, 0.12, poleM, [x, 6.6, -6.5])); }
  // le panneau ROAD TRIP
  const sign = new THREE.Group(); sign.position.set(10, 0, -4.6); root.add(sign);
  for (const s of [-1, 1]) sign.add(cyl(0.08, 0.08, 3.5, toon("#8a8f9c"), [s * 1.1, 1.75, -0.05], undefined, 8));
  sign.add(plane(3.0, 1.23, toon("#ffffff", { map: imgTex("roadtrip", () => ctx("roadtrip", 1024, 420, A.roadtrip)), transparent: true, alphaTest: 0.3 }), [0, 2.85, 0.02]));
  sign.add(box(3.0, 1.2, 0.05, toon("#8a8f9c"), [0, 2.85, -0.03]));
  // le cabriolet et Jeremy
  const car = convertible(); root.add(car.g);
  const jeremy = card(root, hOf(JEREMY, 1.85, 17), [0, 0, 0]);
  const dust = [0, 1, 2, 3, 4].map(() => fxCard(root, 1.4));
  const bills = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const m = plane(0.32, 0.15, toon("#ffffff", { map: ctx("bill", 256, 120, (g) => { g.fillStyle = "#8ac89a"; g.fillRect(0, 0, 256, 120); g.strokeStyle = "#3a7a4a"; g.lineWidth = 8; g.strokeRect(6, 6, 244, 108); A.inked(g, "$", 128, 62, 80, "#2a6a3a", A.INK2, 0, 900); }), side: THREE.DoubleSide }), [0, -50, 0]); root.add(m); m.userData.i = i; return m; });
  return {
    root, fog: new THREE.Fog("#f2c8a0", 120, 1100),
    update: (f, cam) => {
      const x = carX(f);
      car.g.position.set(x, 0, CAR_Z); car.g.position.y = 0.012 * Math.sin(f * 1.3);
      car.wheels.forEach((w) => (w.rotation.z = -x / 0.34));
      jeremy.mesh.position.set(x + car.seat.x, car.seat.y + 0.02, CAR_Z + car.seat.z);
      pose(jeremy, JEREMY, { expr: f >= T.depense ? "laugh" : "grin", mode: "sit", seed: 17, blink: blinkAt(f, 17), look: 0, wave: f < T.depense ? 1 : 0.6, t: f }, cam);
      dust.forEach((c, i) => { const age = ((f + i * 6) % 30) / 30, born = f - age * 30; showPuff(c, age, [carX(born) - 2.4, 0.4, CAR_Z - 0.2], "#e8c8a0", cam, [-0.5, 1.2, -0.4]); c.mesh.scale.setScalar(0.6 + 1.8 * age); });
      bills.forEach((m) => { const i = m.userData.i as number, t0 = T.depense + i * 5, t = f - t0;
        if (t < 0) { m.position.y = -50; return; }
        const bx = carX(t0) - 0.4 - 0.12 * t, rr = rng(i + 40); m.position.set(bx, 1.2 + 0.09 * t - 0.0012 * t * t + 0.3 * rr(), CAR_Z + (rr() - 0.5) * 1.2 + 0.03 * t); m.rotation.set(t * 0.3 + i, t * 0.2, t * 0.25); });
    },
  };
};
void NOINK; void glowM;
