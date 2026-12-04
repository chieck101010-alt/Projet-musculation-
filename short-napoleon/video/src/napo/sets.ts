// Décors du short « Napoléon n'était pas petit ». Chaque décor = un groupe + update(f, caméra) qui pose tout pour l'image f.
// Le salon Empire et sa toise (accroche, la vraie taille, le dictionnaire, la fin) ; Sainte-Hélène en 1821 (l'océan,
// l'île, la maison de Longwood, la chambre où le médecin écrit) ; la Manche (la feuille qui vole) ; Londres (la rue,
// la boutique d'estampes, Gillray) ; le bivouac de nuit ; la cour de parade de la Garde ; la scène des deux règles ;
// Paris-Plage et New York sous la neige (les 30 degrés).
import * as THREE from "three";
import { NOINK } from "./ink";
import { toon, flat, mesh, box, cyl, plane, ctx, Card, blinkAt, smooth, clamp01, lerp, V3 } from "./kit";
import { makeSky, makeLights, sunVec, cloudSprite, CLOUD_DAYP, CLOUD_GOLDP, SkyCfg } from "./env";
import { drawChar, NAPO, GENT, DOC, GILLRAY, grenadier, soldier, PLAGE, GIVRE, MOYEN, puff, Pose } from "./cast";
import { Outfit, INK, heightFrac } from "./toon";
import * as A from "./art";
import { W, WX, FLASH_AT, sheetAt } from "./story";
import { rng, planksHD, rep, stoneHD, cobbleHD, roofHD, grassHD, facadeHD } from "./paint";
import { imgTex } from "./images";

export type SetObj = { root: THREE.Group; fog?: THREE.Fog; update: (f: number, cam: THREE.PerspectiveCamera) => void };

// ---------- petits outils ----------
/** hauteur de carte pour une taille réelle (sommet du crâne) en mètres */
const hOf = (o: Outfit, m: number, seed: number) => m / heightFrac(o, seed);
const card = (root: THREE.Object3D, h: number, p: V3) => { const c = new Card(0.62 * h, h); c.mesh.position.set(...p); root.add(c.mesh); return c; };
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
const noiseTex = (key: string, base: string, rep2: number, dark = 0.16, light = 0.16, n = 1600) => ctx("noise_" + key, 512, 512, (g) => {
  const r = rng(key.length * 17 + 3); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,40,50,${dark})` : `rgba(255,255,255,${light})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
}, [rep2, rep2]);
const sky = (root: THREE.Object3D, cfg: SkyCfg) => { const s = makeSky(cfg); root.add(s); return s; };
const clouds = (root: THREE.Object3D, n: number, gold: boolean, seed: number, y0: number, spread: number, arc: [number, number] = [0, Math.PI * 2]) => {
  const g = new THREE.Group(), r = rng(seed); root.add(g);
  for (let i = 0; i < n; i++) {
    const w = 40 + 70 * r(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: cloudSprite(1 + (i % 9), gold ? CLOUD_GOLDP : CLOUD_DAYP), transparent: true, depthWrite: false }));
    const a = lerp(arc[0], arc[1], r()), d = spread * (0.6 + 0.4 * r());
    m.position.set(Math.sin(a) * d, y0 + 70 * r(), Math.cos(a) * d); m.lookAt(0, m.position.y, 0); m.layers.set(NOINK); g.add(m);
  }
  return g;
};
const lampMat = (k: number, col = "#fff2c8") => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) });
/** panneau plat (canevas) qui fait toujours face à la caméra */
const sprite = (root: THREE.Object3D, tex: THREE.Texture, w: number, h: number, p: V3) => {
  const m = plane(w, h, flat("#ffffff", { map: tex, transparent: true, depthWrite: false, fog: false }), p); m.layers.set(NOINK); m.renderOrder = 4; root.add(m); return m;
};
const photoFrame = (root: THREE.Object3D, name: string, fallback: () => THREE.Texture, w: number, h: number, p: V3, r: V3, frameCol = "#c9a24a") => {
  root.add(box(w + 0.14, h + 0.14, 0.05, toon(frameCol), p, r));
  const pl = plane(w, h, toon("#ffffff", { map: imgTex(name, fallback) }), [0, 0, 0], r); pl.position.set(...p);
  const n = new THREE.Vector3(0, 0, 0.03).applyEuler(new THREE.Euler(...r)); pl.position.add(n); root.add(pl);
  return pl;
};
/** plan dont le bord gauche est à l'origine (pour les révélations de gauche à droite : scale.x + repeat.x) */
const leftPlane = (w: number, h: number, m: THREE.Material) => { const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2, 0, 0); return new THREE.Mesh(g, m); };
const reveal = (m: THREE.Mesh, k: number) => {
  const kk = Math.max(0.001, clamp01(k)); m.scale.x = kk; m.visible = k > 0;
  const map = (m.material as THREE.MeshBasicMaterial).map; if (map) { map.repeat.x = kk; }
};
/** flamme dessinée (4 variantes), canevas 128 x 256 */
const flameTex = (v: number) => ctx("flame" + v, 128, 256, (g) => {
  const r = rng(v * 7 + 1), w = 46 + 8 * r(), top = 18 + 20 * r(), lean = (r() - 0.5) * 30;
  const path = () => { g.beginPath(); g.moveTo(64, 250); g.bezierCurveTo(64 - w - 10, 240, 64 - w, 120, 64 + lean, top); g.bezierCurveTo(64 + w, 120, 64 + w + 10, 240, 64, 250); g.closePath(); };
  path(); g.fillStyle = "#ff7a1a"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#5a1a10"; g.stroke();
  g.save(); g.translate(64, 250); g.scale(0.62, 0.6); g.translate(-64, -250); path(); g.fillStyle = "#ffc43a"; g.fill(); g.restore();
  g.save(); g.translate(64, 250); g.scale(0.3, 0.3); g.translate(-64, -250); path(); g.fillStyle = "#fff4c0"; g.fill(); g.restore();
});
const heartTex = () => ctx("heart", 128, 128, (g) => {
  g.beginPath(); g.moveTo(64, 112); g.bezierCurveTo(10, 70, 8, 22, 40, 20); g.bezierCurveTo(54, 20, 62, 30, 64, 40); g.bezierCurveTo(66, 30, 74, 20, 88, 20); g.bezierCurveTo(120, 22, 118, 70, 64, 112); g.closePath();
  g.fillStyle = "#ff3a5a"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.ellipse(40, 40, 9, 6, -0.6, 0, 7); g.fill();
});
const gullTex = () => ctx("gull", 128, 64, (g) => {
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 12;
  g.beginPath(); g.moveTo(8, 22); g.quadraticCurveTo(36, 8, 64, 36); g.quadraticCurveTo(92, 8, 120, 22); g.stroke();
  g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.stroke();
});
const pts = (n: number, seed: number, box3: [V3, V3], size: number, col = "#ffffff") => {
  const r = rng(seed), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = lerp(box3[0][k], box3[1][k], r());
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size, sizeAttenuation: false, fog: false })); p.layers.set(NOINK); return p;
};
/** crêtes de vagues peintes (arcs clairs, creux sombres) sur fond transparent, motif répétable */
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
/** mer : aplat de couleur + calque transparent des crêtes (la texture des vagues n'a pas de fond) */
const seaPlane = (root: THREE.Object3D, col: string, y: number, w: number, d: number, z: number, rp: number, lit = false) => {
  root.add(mesh(new THREE.PlaneGeometry(w, d), lit ? toon(col) : flat(col), [0, y, z], [-Math.PI / 2, 0, 0]));
  const m = mesh(new THREE.PlaneGeometry(w, d), flat("#ffffff", { map: rep(waveTex(), rp, (rp * d) / w), transparent: true, depthWrite: false, opacity: 0.8 }), [0, y + 0.02, z], [-Math.PI / 2, 0, 0]);
  m.layers.set(NOINK); root.add(m);
};
/** bicorne en volume (posé sur un guéridon) */
const bicorne3D = () => {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(-0.3, 0); s.quadraticCurveTo(0, 0.05, 0.3, 0); s.quadraticCurveTo(0.14, 0.07, 0.02, 0.21); s.quadraticCurveTo(-0.12, 0.08, -0.3, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.11, bevelEnabled: false }); geo.translate(0, 0, -0.055);
  g.add(new THREE.Mesh(geo, toon("#1c1b22")));
  [["#d42f2f", 0.055], ["#f6f3ea", 0.037], ["#2a4a9a", 0.02]].forEach(([c, r], i) => g.add(mesh(new THREE.CircleGeometry(r as number, 20), toon(c as string), [-0.1, 0.1, 0.057 + i * 0.001])));
  return g;
};

// =====================================================================================================
// 1. Le salon Empire et sa toise (ardoise graduée) : Napoléon, le gentleman anglais, le Français moyen, le dictionnaire
// =====================================================================================================
const TW = A.TOISE.w, TH = A.TOISE.h;
/** Napoléon devant la toise, décalé à gauche pour laisser lisibles les étiquettes de droite */
export const NX = -0.32;
export const toiseSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(108, 38), sunCol: "#ffe6c4", sunI: 1.75, skyCol: "#f6e2c0", gndCol: "#5a3a2a", hemiI: 1.2, amb: 0.22 });
  const bees = ctx("bees", 256, 256, A.beeWallpaper, [12 / 1.1, 4.6 / 1.1]);
  root.add(plane(12, 4.6, toon("#ffffff", { map: bees }), [0, 2.3, 0]));
  root.add(mesh(new THREE.PlaneGeometry(14, 10), toon("#ffffff", { map: rep(planksHD(), 5, 4) }), [0, 0, 4], [-Math.PI / 2, 0, 0]));
  const dado = toon("#2b3f33"), gold = toon("#d8b04a"), cream = toon("#efe3c8");
  root.add(box(12, 0.92, 0.06, dado, [0, 0.46, 0.03]), box(12, 0.06, 0.09, gold, [0, 0.93, 0.045]), box(12, 0.28, 0.16, cream, [0, 4.46, 0.08]), box(12, 0.06, 0.2, gold, [0, 4.3, 0.1]));
  for (const s of [-1, 1]) { // murs latéraux
    root.add(plane(10, 4.6, toon("#ffffff", { map: bees }), [s * 5.2, 2.3, 4], [0, -s * Math.PI / 2, 0]));
    root.add(box(0.06, 0.92, 10, dado, [s * 5.17, 0.46, 4]));
  }
  for (const x of [-2.05, 2.05, -4.3, 4.3]) { // pilastres crème à chapiteau doré
    root.add(box(0.34, 4.2, 0.12, cream, [x, 2.1, 0.08]), box(0.46, 0.22, 0.18, gold, [x, 4.12, 0.1]), box(0.44, 0.16, 0.16, gold, [x, 0.08, 0.1]));
  }
  // la toise (ardoise dans un cadre en bois)
  root.add(plane(TW, TH, toon("#ffffff", { map: ctx("toise", TW * A.TOISE.px, TH * A.TOISE.px, A.toiseBoard) }), [0, TH / 2, 0.07]));
  root.add(box(TW + 0.06, TH + 0.04, 0.05, toon("#5a3a22"), [0, TH / 2 + 0.005, 0.04]));
  // marques de craie : trait sur toute la largeur de l'ardoise, étiquette à droite au-dessus du trait (au-dessous pour 1,65 m)
  const MW = TW, MH = TW / 4;
  const mark = (key: string, label: string, col: string, below = false) => {
    const m = leftPlane(MW, MH, flat("#ffffff", { map: ctx("mark_" + key, 1024, 256, (g) => A.chalkMark(g, label, col, below)), transparent: true, depthWrite: false }));
    m.position.set(-TW / 2, 0, 0.085); m.layers.set(NOINK); m.renderOrder = 1; root.add(m);
    const dy = MH * ((below ? 56 : A.MARK_Y) / 256 - 0.5);
    return { m, at: (y: number) => { m.position.y = y + dy; } };
  };
  const MT = mark("top", "", A.CHALK), M157 = mark("157", "1,57 m", A.CHALK), MR = mark("rise", "", "#ffd23a"), M169 = mark("169", "1,69 m", "#ffd23a"), M165 = mark("165", "1,65 m", "#9fd4ff", true);
  const mTop = MT.m, m157 = M157.m, mRise = MR.m, m169 = M169.m, m165 = M165.m;
  MT.at(1.69); M157.at(1.57); M169.at(1.69); M165.at(1.65);
  // portrait de l'Empereur (retouché dans Adobe), drapeau, rideau
  photoFrame(root, "portrait", () => ctx("portraitN", 600, 800, A.portraitNapo), 0.9, 1.2, [3.05, 2.35, 0.06], [0, 0, 0]);
  root.add(cyl(0.025, 0.025, 3.0, gold, [4.85, 1.5, 0.9]));
  const flag = mesh(new THREE.PlaneGeometry(1.0, 0.68, 16, 4), toon("#ffffff", { map: ctx("tricolor", 256, 170, A.tricolor), side: THREE.DoubleSide }), [4.35, 2.62, 0.9]);
  root.add(flag);
  const flagPos = (flag.geometry as THREE.BufferGeometry).attributes.position as THREE.BufferAttribute, flag0 = Float32Array.from(flagPos.array as Float32Array);
  const curtain = toon("#9a1f2a");
  for (let i = 0; i < 5; i++) root.add(cyl(0.12, 0.16, 4.3, curtain, [-4.95 + i * 0.19, 2.15, 0.25 + (i % 2) * 0.08]));
  root.add(box(1.3, 0.16, 0.3, gold, [-4.6, 4.3, 0.3]));
  // pupitre et dictionnaire (à gauche)
  const LX = -2.6, LZ = 1.0, wood = toon("#5a3420");
  root.add(cyl(0.08, 0.1, 1.0, wood, [LX, 0.5, LZ]), cyl(0.32, 0.36, 0.06, wood, [LX, 0.03, LZ]));
  const desk = new THREE.Group(); desk.position.set(LX, 1.12, LZ); desk.rotation.x = -Math.PI / 2 + 0.45; root.add(desk);
  desk.add(box(0.86, 0.6, 0.05, wood, [0, 0, -0.04]));
  const PW = 0.37, PH = 0.48;
  desk.add(box(PW * 2 + 0.04, PH + 0.03, 0.03, toon("#6a1a1e"), [0, 0, 0.0]));
  desk.add(plane(PW, PH, toon("#ffffff", { map: ctx("dicoL", 400, 520, (g) => { g.fillStyle = "#f8f3e6"; g.fillRect(0, 0, 400, 520); g.fillStyle = "rgba(26,16,20,0.5)"; for (let i = 0; i < 13; i++) g.fillRect(30, 40 + i * 36, 330 - ((i * 53) % 90), 10); }) }), [-PW / 2 - 0.003, 0, 0.02]));
  const leaf = new THREE.Group(); leaf.position.set(0, 0, 0.022); desk.add(leaf);
  leaf.add(plane(PW, PH, toon("#ffffff", { map: imgTex("dico", () => ctx("dicoR", 800, 1040, A.dicoPage)) }), [PW / 2 + 0.003, 0, 0]));
  leaf.add(plane(PW + 0.02, PH + 0.03, toon("#6a1a1e", { side: THREE.BackSide }), [PW / 2 + 0.003, 0, -0.002]));
  const hl = leftPlane(A.DICO_HL.w / 800 * PW, A.DICO_HL.h / 1040 * PH, flat("#ffe14a", { transparent: true, opacity: 0.5, depthWrite: false }));
  hl.position.set(PW / 2 + 0.003 - PW / 2 + (A.DICO_HL.x / 800) * PW, PH / 2 - ((A.DICO_HL.y + A.DICO_HL.h / 2) / 1040) * PH, 0.002); leaf.add(hl);
  // personnages
  const napo = card(root, hOf(NAPO, 1.69, 4), [NX, 0, 0.3]);
  const gent = card(root, hOf(GENT, 1.78, 9), [-1.3, 0, 0.55]);
  const moyen = card(root, hOf(MOYEN, 1.65, 5), [-0.9, 0, 0.32]);
  const fog = new THREE.Fog("#3a2a20", 30, 80);
  const fAng = W("anglais"), fFaute = W("faute"), fNapo2 = WX("napoléon", 1), fUn = WX("un", 2), fMoy = W("moyenne"), fPlus = WX("plus", 2);
  const fEt = WX("et", 2), fParle = W("parle"), fCompl = W("du", 1), fPour = WX("pour", 1), fPetits = W("petits"), fEtToi = WX("et", 3), fCroy = W("croyais");
  return {
    root, fog,
    update: (f, cam) => {
      const late = f >= 1200; // deuxième passage (vérité, dictionnaire, fin)
      for (let i = 0; i < flagPos.count; i++) { const x = flag0[i * 3]; flagPos.setZ(i, 0.07 * Math.sin(x * 6 + f * 0.25) * (0.5 - x)); }
      flagPos.needsUpdate = true;
      // ---- marques ----
      const erase = clamp01((f - (fFaute + 2)) / 6), draw = clamp01((f - (fAng - 6)) / 7);
      mTop.visible = !late && f < fFaute + 8; (mTop.material as THREE.MeshBasicMaterial).opacity = 1 - erase;
      if (!late) reveal(m157, draw); else reveal(m157, f < fUn ? 1 : 0);
      const rise = clamp01((f - fUn) / 13);
      mRise.visible = late && f >= fUn && f < FLASH_AT; MR.at(lerp(1.57, 1.69, smooth(rise)));
      m169.visible = late && f >= FLASH_AT; reveal(m169, f >= FLASH_AT ? 1 : 0);
      reveal(m165, late && f < fEt ? clamp01((f - fMoy + 1) / 6) : 0);
      // ---- Napoléon ----
      let np: Pose = { expr: "proud", blink: blinkAt(f, 4), seed: 4, tuck: true };
      if (!late) {
        if (f >= fAng + 1) np = { ...np, expr: f < fAng + 5 ? "shock" : "furious", tuck: false, fume: clamp01((f - fAng - 3) / 8), t: f, pop: f < fAng + 5 ? 0.6 : 0 };
        else if (f >= W("petit") - 2) np = { ...np, expr: "proud", headTilt: -4 };
      } else if (f < fEt) {
        np = { ...np, expr: f >= FLASH_AT ? "proud" : f >= fNapo2 - 2 ? "smile" : "stern", headTilt: f >= FLASH_AT ? -5 : 0, thumb: f >= fPlus && f < fEt, tuck: !(f >= fPlus && f < fEt), wave: f >= fPlus && f < fEt ? 0.5 : undefined };
      } else if (f < fPour) {
        np = { ...np, expr: "stern" };
      } else if (f < fEtToi) {
        np = { ...np, expr: "furious", tuck: false, fume: clamp01((f - fPour + 2) / 6), t: f };
      } else {
        np = { ...np, expr: f >= fCroy ? "sneer" : "stern", look: 0, fume: f >= W("petit", 4) - 2 ? 0.35 : 0, t: f };
      }
      pose(napo, NAPO, np, cam);
      // ---- le gentleman ----
      gent.mesh.visible = true;
      if (!late) {
        gent.mesh.position.set(-1.3, 0, 0.62);
        const swing = f >= fFaute - 4 && f < fAng + 2;
        pose(gent, GENT, { expr: f >= fAng + 2 ? "laugh" : swing ? "sneer" : "smile", blink: blinkAt(f, 9), seed: 9, facing: 1, look: 1,
          item: ["chalk", swing ? 0.25 + 0.5 * clamp01((f - fFaute + 4) / 14) : 0.15], wave: undefined }, cam);
      } else if (f < fEt - 1) { // le plan du dictionnaire commence une image avant « Et »
        gent.mesh.position.set(-1.75, 0, 0.7);
        pose(gent, GENT, { expr: f >= FLASH_AT ? (f < FLASH_AT + 10 ? "shock" : "nervous") : "smile", blink: blinkAt(f, 9), seed: 9, facing: 1, look: 1, pop: f >= FLASH_AT && f < FLASH_AT + 10 ? 0.8 : 0, sweat: f >= fMoy ? ((f - fMoy) % 30) / 30 : -1 }, cam);
      } else if (f < fParle) {
        gent.mesh.position.set(-3.22, 0, 1.05);
        pose(gent, GENT, { expr: f >= fEt + 14 ? "sneer" : "smile", blink: blinkAt(f, 9), seed: 9, facing: 1, look: 1, point: f >= fEt + 14 ? 0.6 : undefined }, cam);
      } else if (f < fEtToi) {
        gent.mesh.position.set(-1.2, 0, 0.8);
        pose(gent, GENT, { expr: "laugh", blink: 0, seed: 9, facing: 1, look: 1, tilt: 3 * Math.sin(f * 0.6) }, cam);
      } else gent.mesh.visible = false;
      // ---- le Français moyen (1,65 m) ----
      const mk = late && f < fEt ? pop(f, fMoy - 3, 7) : 0;
      moyen.mesh.visible = mk > 0; moyen.mesh.scale.setScalar(Math.max(0.001, mk));
      if (mk > 0) pose(moyen, MOYEN, { expr: "neutral", blink: blinkAt(f, 5), seed: 5, look: 1 }, cam);
      // ---- le dictionnaire s'ouvre, l'article se surligne ----
      leaf.rotation.y = f < fEt ? -Math.PI * 0.98 : -Math.PI * 0.98 * (1 - smooth((f - fEt - 6) / 12));
      reveal(hl, f >= fCompl - 2 ? clamp01((f - fCompl + 2) / 8) : 0);
      void fPetits;
    },
  };
};

// =====================================================================================================
// 2. Sainte-Hélène, mai 1821 : l'océan au crépuscule, l'île, la maison de Longwood, la chambre, le médecin qui écrit
// =====================================================================================================
const PAGE_W = 0.42, PAGE_H = 0.3;
/** la page du registre avec « 5 pieds 2 pouces » déjà écrit (pour la feuille qui vole) */
const registerFull = () => ctx("regFull", 840, 600, (g) => { g.drawImage(imgTex("register", () => ctx("register", 840, 600, A.registerPage)).image as CanvasImageSource, 0, 0, 840, 600); g.drawImage(ctx("quill", 1024, 128, (q) => A.quillText(q, "5 pieds 2 pouces")).image as HTMLCanvasElement, 222, 266 - 64); });
export const helenaSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { top: "#161c4c", mid: "#4a3f86", hor: "#f09a6a", low: "#2a2a5a", glow: "#ffa060", sun: [262, 4], sunCol: "#ffd8a8", sunSize: 0.9992 });
  makeLights(root, { sun: sunVec(262, 14), sunCol: "#ffb27a", sunI: 2.2, skyCol: "#7a72c0", gndCol: "#3a2a3a", hemiI: 0.95, amb: 0.12 });
  clouds(root, 14, true, 61, 60, 520, [Math.PI * 0.6, Math.PI * 1.4]);
  // la mer
  seaPlane(root, "#5a6cb8", -12, 4000, 4000, 0, 60, true);
  // l'île : plateau herbeux, falaises sombres, pics derrière
  const rock = toon("#7a6460"), rockD = toon("#5a4a52");
  const cliff = new THREE.CylinderGeometry(52, 70, 14, 28, 3, true);
  const cp = cliff.attributes.position as THREE.BufferAttribute, rr = rng(7);
  for (let i = 0; i < cp.count; i++) { const k = 1 + 0.12 * (rr() - 0.5); cp.setX(i, cp.getX(i) * k); cp.setZ(i, cp.getZ(i) * k); }
  cliff.computeVertexNormals();
  root.add(mesh(cliff, rock, [0, -6.6, -8]));
  root.add(mesh(new THREE.CircleGeometry(53, 28), toon("#ffffff", { map: rep(grassHD(), 24, 24) }), [0, 0.0, -8], [-Math.PI / 2, 0, 0]));
  for (const [x, z, h, r2] of [[-30, -48, 30, 22], [12, -55, 40, 26], [38, -38, 24, 18], [-8, -70, 52, 30]]) {
    const c = mesh(new THREE.ConeGeometry(r2, h, 9), x > 0 ? rock : rockD, [x, h / 2 - 2, z]); root.add(c);
    root.add(mesh(new THREE.ConeGeometry(r2 * 0.45, h * 0.4, 9), toon("#3f5a3a"), [x, h * 0.82 - 2, z]));
  }
  // arbres (gommiers) épars
  for (let i = 0; i < 16; i++) {
    const a = rr() * Math.PI * 2, d = 14 + 30 * rr(), x = Math.sin(a) * d, z = -8 + Math.cos(a) * d;
    if (z > 2 && Math.abs(x) < 12) continue;
    root.add(cyl(0.18, 0.25, 3, toon("#5a4030"), [x, 1.5, z]));
    const top = mesh(new THREE.SphereGeometry(2, 10, 8), toon(i % 2 ? "#2f4a34" : "#3a5a3a"), [x, 3.8, z]); top.scale.y = 0.7; root.add(top);
  }
  // la maison : long bâtiment bas, murs crème, volets verts, toit d'ardoise
  const wallC = "#efe2c4", wall = toon(wallC), trim = toon("#f6f3ea");
  const fac = (key: string, w: number) => toon("#ffffff", { map: facadeHD(key, w, 3.6, { wall: wallC, shutter: "#3f7a4a" }) });
  const HL = 7, HZ = 4, WH = 3.6;
  root.add(box(HL - 0.55, WH, 0.3, fac("lw_l", HL - 0.55), [-(HL + 0.55) / 2, WH / 2, HZ]));
  root.add(box(HL - 0.55, WH, 0.3, fac("lw_r", HL - 0.55), [(HL + 0.55) / 2, WH / 2, HZ]));
  root.add(box(1.1, 0.9, 0.3, wall, [0, 0.45, HZ]), box(1.1, WH - 2.7, 0.3, wall, [0, (WH + 2.7) / 2, HZ]));
  root.add(box(2 * HL, WH, 0.3, fac("lw_b", 2 * HL), [0, WH / 2, -HZ]));
  for (const s of [-1, 1]) root.add(box(0.3, WH, 2 * HZ, wall, [s * HL, WH / 2, 0]));
  // cadre et volets ouverts de la fenêtre centrale
  root.add(box(1.22, 0.08, 0.4, trim, [0, 0.9, HZ + 0.02]), box(1.22, 0.08, 0.36, trim, [0, 2.7, HZ]));
  for (const s of [-1, 1]) {
    root.add(box(0.06, 1.8, 0.36, trim, [s * 0.58, 1.8, HZ]));
    const sh = box(0.55, 1.78, 0.04, toon("#3f7a4a"), [s * (0.58 + 0.29), 1.8, HZ + 0.2], [0, s * 0.25, 0]); root.add(sh);
  }
  // toit à deux pans
  const rs = new THREE.Shape(); rs.moveTo(-HZ - 0.5, 0); rs.lineTo(0, 1.9); rs.lineTo(HZ + 0.5, 0); rs.lineTo(-HZ - 0.5, 0);
  const rg = new THREE.ExtrudeGeometry(rs, { depth: 2 * HL + 0.8, bevelEnabled: false }); rg.translate(0, 0, -(HL + 0.4));
  const roofM = mesh(rg, toon("#ffffff", { map: rep(roofHD("#6a6a7a", true), 4, 2) }), [0, WH, 0], [0, Math.PI / 2, 0]); root.add(roofM);
  root.add(box(0.5, 1.4, 0.5, toon("#d8c8a8"), [3.5, WH + 1.6, -1]));
  // l'intérieur : la chambre (murs chauds, plancher), le bureau haut, les bougies, le lit, le bicorne
  const IX = 2.6, IZ0 = 0.6, IZ1 = HZ - 0.16, IH = 3.2;
  const inW = toon("#8f8a7a"), inD = toon("#5a3e2a");
  root.add(plane(2 * IX, IH, inW, [0, IH / 2, IZ0]));
  for (const s of [-1, 1]) root.add(plane(IZ1 - IZ0, IH, inW, [s * IX, IH / 2, (IZ0 + IZ1) / 2], [0, -s * Math.PI / 2, 0]));
  root.add(plane(2 * IX, IH, toon("#7f7a6c", { side: THREE.BackSide }), [0, IH / 2, IZ1 - 0.01]));
  root.add(mesh(new THREE.PlaneGeometry(2 * IX, IZ1 - IZ0), toon("#ffffff", { map: rep(planksHD(), 2, 2) }), [0, 0.01, (IZ0 + IZ1) / 2], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(2 * IX, IZ1 - IZ0), toon("#d8c8a8", { side: THREE.BackSide }), [0, IH, (IZ0 + IZ1) / 2], [-Math.PI / 2, 0, 0]));
  root.add(box(2 * IX, 0.7, 0.04, inD, [0, 0.35, IZ0 + 0.02]));
  // lit à rideaux verts, fermé
  root.add(box(1.6, 0.6, 1.9, toon("#5a3a24"), [-1.6, 0.3, IZ0 + 1.05]), box(1.7, 2.4, 0.06, toon("#2f5a3a"), [-1.6, 1.6, IZ0 + 2.0]));
  for (const s of [-1, 1]) root.add(box(0.06, 2.4, 1.9, toon("#2f5a3a"), [-1.6 + s * 0.82, 1.6, IZ0 + 1.05]));
  // guéridon et bicorne
  root.add(cyl(0.3, 0.3, 0.04, inD, [1.75, 0.75, 1.3]), cyl(0.04, 0.06, 0.75, inD, [1.75, 0.375, 1.3]));
  const bic = bicorne3D(); bic.position.set(1.75, 0.77, 1.3); bic.rotation.y = 0.4; root.add(bic);
  // bureau haut et registre
  const DX = 0.2, DZ = 2.05, DY = 0.98;
  root.add(box(1.2, 0.05, 0.62, inD, [DX, DY - 0.025, DZ]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) root.add(box(0.05, DY - 0.05, 0.05, inD, [DX + sx * 0.55, (DY - 0.05) / 2, DZ + sz * 0.26]));
  const page = new THREE.Group(); page.position.set(DX + 0.05, DY + 0.003, DZ); page.rotation.set(-Math.PI / 2, 0, -0.06); root.add(page);
  page.add(plane(PAGE_W, PAGE_H, toon("#ffffff", { map: imgTex("register", () => ctx("register", 840, 600, A.registerPage)) }), [0, 0, 0]));
  const qTex = ctx("quill", 1024, 128, (q) => A.quillText(q, "5 pieds 2 pouces"));
  const QW = (PAGE_W * 1024) / 840, quill = leftPlane(QW, QW / 8, flat("#ffffff", { map: qTex, transparent: true, depthWrite: false }));
  quill.position.set(-PAGE_W / 2 + (222 / 840) * PAGE_W, PAGE_H / 2 - (266 / 600) * PAGE_H, 0.002); page.add(quill);
  root.add(cyl(0.035, 0.03, 0.06, toon("#2a2020"), [DX + 0.42, DY + 0.03, DZ - 0.16])); // encrier
  // bougies (flammes émissives + lumière)
  const flames: THREE.Mesh[] = [];
  for (const [x, z] of [[DX - 0.42, DZ - 0.18], [DX + 0.46, DZ + 0.12], [1.75, 1.42]]) {
    const y0 = x === 1.75 ? 0.77 : DY;
    root.add(cyl(0.05, 0.07, 0.04, toon("#c9a24a"), [x, y0 + 0.02, z]), cyl(0.022, 0.022, 0.2, toon("#f6f1e0"), [x, y0 + 0.14, z]));
    const fl = plane(0.06, 0.12, flat("#ffffff", { map: flameTex(flames.length), transparent: true, depthWrite: false, fog: false }), [x, y0 + 0.3, z]);
    (fl.material as THREE.MeshBasicMaterial).color.setScalar(2.2); fl.layers.set(NOINK); root.add(fl); flames.push(fl);
  }
  const candle = new THREE.PointLight("#ffb060", 2.2, 5, 1.8); candle.position.set(DX, 1.5, DZ + 0.3); root.add(candle);
  // fenêtres allumées des autres pièces (taches chaudes)
  for (const x of [-4.6, -2.4, 2.4, 4.6]) root.add(plane(0.7, 1.2, lampMat(1.25, "#ffc070"), [x, 1.75, HZ + 0.16]));
  const doc = card(root, hOf(DOC, 1.72, 6), [-0.45, 0, 1.72]);
  const fog = new THREE.Fog("#a8708a", 140, 900);
  const fMed = W("médecin"), fNote = W("note"), fCinq = W("cinq"), fPouces = W("pouces"), fSauf = W("sauf");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      flames.forEach((fl, i) => { fl.scale.set(1 + 0.08 * Math.sin(f * 1.3 + i), 1 + 0.15 * Math.sin(f * 0.9 + i * 2), 1); (fl.material as THREE.MeshBasicMaterial).map = flameTex(Math.floor(f / 3 + i) % 4); fl.quaternion.copy(cam.quaternion); });
      candle.intensity = 2.2 + 0.25 * Math.sin(f * 0.8);
      const writing = f >= fCinq - 3 && f < fPouces + 12;
      reveal(quill, clamp01((f - (fCinq - 2)) / (fPouces + 8 - fCinq)) * (660 / 1024) + (f >= fPouces + 8 ? 1 - 660 / 1024 : 0));
      pose(doc, DOC, { expr: f >= fNote - 2 ? "neutral" : f >= fMed - 2 ? "sad" : "sad", blink: writing ? 0.5 : blinkAt(f, 6), seed: 6, look: 1, facing: 1,
        item: ["quill", writing ? 0.55 + 0.12 * Math.sin(f * 1.1) : 0.35] }, cam);
      void fSauf;
    },
  };
};

// =====================================================================================================
// 3. La Manche au soleil levant : la feuille du registre vole vers les falaises blanches de Douvres
// =====================================================================================================
export const channelSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { top: "#2a4282", mid: "#7a86c4", hor: "#ffc89a", low: "#5a5a8a", glow: "#ffb070", sun: [270, 7], sunCol: "#ffe2b0", sunSize: 0.9991 });
  makeLights(root, { sun: sunVec(270, 18), sunCol: "#ffcf9a", sunI: 2.4, skyCol: "#8a9ad8", gndCol: "#3a4a6a", hemiI: 1.0, amb: 0.14 });
  clouds(root, 18, true, 71, 50, 500, [Math.PI * 0.55, Math.PI * 1.45]);
  seaPlane(root, "#6a8ccc", 0, 4000, 4000, 0, 160);
  // falaises de craie, herbe sur le dessus, phare
  const chalk = toon("#ffffff", { map: noiseTex("chalk", "#eeeae0", 10, 0.12, 0.1, 2400) }), green = toon("#5a8a4a");
  const r = rng(13);
  for (let i = 0; i < 18; i++) {
    const x = -170 + i * 20 + 6 * r(), h = 20 + 8 * r(), d = 30 + 10 * r(), z = -330 - 8 * r();
    root.add(box(22, h, d, chalk, [x, h / 2 - 1, z]), box(22.4, 1.6, d + 0.4, green, [x, h - 0.4, z]));
  }
  root.add(cyl(2.2, 2.8, 14, toon("#ffffff"), [22, 34, -335]), cyl(2.4, 2.4, 2.2, toon("#d42f2f"), [22, 32, -335]), cyl(1.6, 1.6, 2.4, lampMat(1.5, "#fff0b0"), [22, 42, -335]));
  root.add(mesh(new THREE.ConeGeometry(2.2, 2.2, 12), toon("#d42f2f"), [22, 44.3, -335]));
  // voiliers au loin
  for (const [x, z] of [[-40, -90], [35, -60], [-18, -130]]) {
    root.add(box(5, 1.2, 1.6, toon("#5a3a2a"), [x, 0.4, z]));
    const sail = new THREE.Shape(); sail.moveTo(0, 0); sail.lineTo(0, 6); sail.lineTo(3.6, 0.4);
    root.add(mesh(new THREE.ShapeGeometry(sail), toon("#f4efe2", { side: THREE.DoubleSide }), [x - 1.5, 1, z]));
  }
  // la feuille + les mouettes
  const sheet = plane(1.0, 0.71, toon("#ffffff", { map: registerFull(), side: THREE.DoubleSide }), [0, 0, 0]); root.add(sheet);
  const gulls = [0, 1, 2, 3].map(() => sprite(root, gullTex(), 0.9, 0.45, [0, 0, 0]));
  const fog = new THREE.Fog("#e8b89a", 120, 900);
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      const s = sheetAt(f);
      sheet.position.set(...s);
      sheet.rotation.set(-1.05 + 0.32 * Math.sin(f * 0.27), 0.5 * Math.sin(f * 0.09), 0.35 * Math.sin(f * 0.17));
      gulls.forEach((g, i) => {
        g.position.set(s[0] + [-4, 5, -7, 3][i] + 1.5 * Math.sin(f * 0.05 + i), s[1] + [1.5, 2.5, 3.2, -1.2][i] + 0.3 * Math.sin(f * 0.3 + i), s[2] - [6, 9, 14, 18][i]);
        g.quaternion.copy(cam.quaternion); g.scale.y = 0.7 + 0.3 * Math.sin(f * 0.6 + i * 2);
      });
    },
  };
};

// =====================================================================================================
// 4. Londres : la rue géorgienne, la boutique d'estampes (vitrine, foule), Gillray à son chevalet ; le gentleman
// =====================================================================================================
const londoner = (v: number): Outfit => ({ jacket: ["#3a5a3a", "#5a3a5a", "#2a3a5a", "#7a4a2a", "#4a4a4a"][v % 5], pants: ["#cdb58a", "#4a3a2a", "#e0d8c0"][v % 3], boots: "#1c1a20",
  hat: v % 2 ? "tophat" : "hair", hair: ["#3a2a20", "#8a5a30", "#d8d2ca", "#2a2020", "#b0642c"][v % 5], cravat: "#ffffff", skin: ["#ffffff", "#fff4ea", "#fbf0e6", "#ffffff"][v % 4], build: v % 3 === 2 ? "stout" : "adult" });
export const londonSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { top: "#4a6a9e", mid: "#86a2c6", hor: "#dfe2e2", low: "#9aa4ae", glow: "#fff4e0", sun: [120, 42], sunCol: "#fff6e0", sunSize: 0.9997 });
  makeLights(root, { sun: sunVec(125, 44), sunCol: "#fff0dc", sunI: 2.0, skyCol: "#b8c8e0", gndCol: "#6a6058", hemiI: 1.0, amb: 0.14 });
  clouds(root, 16, false, 81, 70, 480);
  root.add(mesh(new THREE.PlaneGeometry(80, 40), toon("#ffffff", { map: rep(cobbleHD(), 20, 10) }), [0, 0, 8], [-Math.PI / 2, 0, 0]));
  root.add(box(80, 0.16, 2.2, toon("#ffffff", { map: rep(stoneHD("pave", ["#c8c0b0", "#bcb4a4", "#d0c8b8", "#b4ac9c"], "#8a8274"), 30, 1) }), [0, 0.08, 1.1]));
  // maisons géorgiennes en brique de part et d'autre
  for (const [x, w, h, br] of [[-12.5, 7, 11, 1], [-6.5, 5, 10, 1], [6.25, 6.5, 10.5, 0], [12.75, 6.5, 12, 1], [-19, 6, 10, 0], [19.5, 7, 11, 1]] as [number, number, number, number][]) {
    root.add(box(w, h, 10, toon("#ffffff", { map: facadeHD("ld" + x, w, h, { wall: br ? "#c88a68" : "#e6dccb", shutter: "#2a3a3a", door: true, brick: !!br }) }), [x, h / 2, -5]));
    root.add(box(w + 0.2, 0.3, 0.4, toon("#e8e0d0"), [x, h - 0.4, 0.1]));
  }
  // la maison de la boutique : étages en brique, rez-de-chaussée = devanture verte
  const SW = 6, green = toon("#1f3a2a"), gold = toon("#d8b04a");
  root.add(box(SW, 7.2, 10, toon("#ffffff", { map: facadeHD("shopUp", SW, 7.2, { wall: "#c88a68", shutter: "#2a3a3a", brick: true }) }), [0, 3.2 + 3.6, -5]));
  root.add(box(SW, 0.5, 0.36, green, [0, 2.95, 0.02]));
  root.add(plane(4.0, 1.0, toon("#ffffff", { map: ctx("shopSign", 1024, 256, A.shopSign) }), [0, 2.95, 0.21]));
  root.add(box(0.3, 2.7, 0.3, green, [-2.85, 1.35, 0.0]), box(0.3, 2.7, 0.3, green, [2.85, 1.35, 0.0]), box(0.24, 2.7, 0.3, green, [0.0, 1.35, 0.0]));
  root.add(box(2.6, 0.6, 0.3, green, [-1.42, 0.3, 0.0]), box(1.2, 0.3, 0.3, green, [0.72, 2.55, 0.0]), box(0.24, 2.7, 0.3, green, [1.44, 1.35, 0.0]));
  root.add(box(1.14, 2.7, 0.3, green, [2.13, 1.35, 0.0]), box(0.84, 1.08, 0.04, gold, [2.13, 1.55, 0.16]));
  root.add(plane(0.76, 0.96, toon("#ffffff", { map: ctx("sp5", 300, 380, (g) => A.smallPrint(g, 5)) }), [2.13, 1.55, 0.185]));
  for (let i = 0; i < 3; i++) root.add(box(0.04, 2.0, 0.06, green, [-2.05 + i * 0.6, 1.6, 0.0])); // petits bois de la vitrine
  root.add(box(2.6, 0.04, 0.06, green, [-1.42, 1.6, 0.0]));
  // estampes accrochées dans la vitrine
  for (let i = 0; i < 8; i++) root.add(plane(0.42, 0.53, toon("#ffffff", { map: ctx("sp" + i, 300, 380, (g) => A.smallPrint(g, i)) }), [-2.45 + (i % 4) * 0.68, i < 4 ? 2.15 : 1.0, -0.14]));
  // la porte ouverte
  const door = box(1.15, 2.3, 0.06, green, [0, 0, 0]); door.geometry.translate(0.575, 0, 0); door.position.set(0.16, 1.15, -0.1); door.rotation.y = 1.75; root.add(door);
  // l'intérieur : murs vert d'eau couverts d'estampes, plancher, chevalet
  const inW = toon("#a8b89a");
  root.add(plane(SW - 0.4, 3.2, inW, [0, 1.6, -4]));
  for (const s of [-1, 1]) root.add(plane(4, 3.2, inW, [s * (SW / 2 - 0.2), 1.6, -2], [0, -s * Math.PI / 2, 0]));
  root.add(mesh(new THREE.PlaneGeometry(SW - 0.4, 4), toon("#ffffff", { map: rep(planksHD(), 2, 2) }), [0, 0.01, -2], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.PlaneGeometry(SW - 0.4, 4), toon("#e8e0cc", { side: THREE.BackSide }), [0, 3.2, -2], [-Math.PI / 2, 0, 0]));
  for (let i = 0; i < 6; i++) root.add(plane(0.4, 0.5, toon("#ffffff", { map: ctx("sp" + ((i + 3) % 8), 300, 380, (g) => A.smallPrint(g, (i + 3) % 8)) }), [-2.3 + (i % 3) * 0.5 + (i > 2 ? 3.0 : 0), 2.2 - (i % 2) * 0.62, -3.98]));
  const EX = -0.62, EZ = -2.72, PW = 0.8, PH = 1.03;
  const wood = toon("#6a4428");
  root.add(box(0.06, 2.1, 0.06, wood, [EX - 0.38, 1.0, EZ - 0.05], [0, 0, 0.08]), box(0.06, 2.1, 0.06, wood, [EX + 0.38, 1.0, EZ - 0.05], [0, 0, -0.08]));
  root.add(box(0.06, 2.0, 0.06, wood, [EX, 0.95, EZ - 0.45], [0.25, 0, 0]), box(0.95, 0.06, 0.12, wood, [EX, 0.92, EZ + 0.02]));
  root.add(box(PW + 0.06, PH + 0.06, 0.03, toon("#3a2a1a"), [EX, 1.47, EZ - 0.02]));
  root.add(plane(PW, PH, toon("#ffffff", { map: imgTex("print1803", () => ctx("print1803", 1024, 1320, A.print1803)) }), [EX, 1.47, EZ]));
  // personnages
  const gill = card(root, hOf(GILLRAY, 1.72, 8), [-1.42, 0, -2.45]);
  const gent = card(root, hOf(GENT, 1.78, 9), [3.3, 0, 5.5]);
  const crowd = [0, 1, 2, 3, 4].map((i) => card(root, hOf(londoner(i), [1.74, 1.66, 1.8, 1.7, 1.62][i], 20 + i), [[-3.3, -2.5, -1.7, -0.9, -3.9][i], 0, [1.6, 2.2, 1.7, 2.3, 2.6][i]]));
  const sheet = plane(0.56, 0.4, toon("#ffffff", { map: registerFull(), side: THREE.DoubleSide }), [0, 0, 0]); root.add(sheet);
  const p157 = sprite(root, ctx("pop157", 1024, 300, (g) => A.popText(g, 1024, 300, "1,57 m !")), 1.2, 0.35, [3.3, 2.5, 5.8]);
  const fog = new THREE.Fog("#d8dde0", 60, 600);
  const fCa = W("ça"), fUn = WX("un", 1), fCinq = W("cinquante-sept"), fEn = WX("en", 1), fJames = W("james"), fDess = W("dessine"), fMin = W("minuscule");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      const era03 = f >= fEn - 8; // 1803 (la boutique) ; avant : 1821 (le gentleman et la feuille)
      // ---- la feuille tombe du ciel dans la main du gentleman, il mesure avec sa règle ----
      const land = clamp01((f - fCa) / 16);
      sheet.visible = !era03;
      const sx = lerp(3.9, 2.88, smooth(land)), sy = lerp(7.5, 1.2, 1 - (1 - land) ** 2), sz = lerp(4.6, 5.75, land);
      sheet.position.set(sx + (land < 1 ? 0.25 * Math.sin(f * 0.5) : 0), sy, sz);
      sheet.rotation.set(land < 1 ? -0.25 + 0.35 * Math.sin(f * 0.4) : -0.15, land < 1 ? 0.4 * Math.sin(f * 0.23) : 0.15, land < 1 ? 0.3 * Math.sin(f * 0.31) : 0.05);
      const pk = pop(f, fCinq - 2, 8);
      p157.visible = !era03 && pk > 0; p157.scale.setScalar(Math.max(0.001, pk)); p157.quaternion.copy(cam.quaternion);
      gent.mesh.visible = true;
      if (!era03) {
        gent.mesh.position.set(3.3, 0, 5.5);
        pose(gent, GENT, { expr: f >= fCinq + 2 ? "laugh" : f >= fUn - 2 ? "sneer" : land < 1 ? "shock" : "smile", blink: blinkAt(f, 9), seed: 9, look: land < 1 ? 0 : -1,
          item: ["ruler", f >= fUn - 4 ? 0.15 + 0.06 * Math.sin(f * 0.3) : 0.6], tilt: f >= fCinq + 2 ? 3 * Math.sin(f * 0.7) : 0, headTilt: land < 1 ? -10 : 0 }, cam);
      } else {
        gent.mesh.position.set(-0.45, 0, 2.35);
        pose(gent, GENT, { expr: "laugh", blink: 0, seed: 9, facing: -1, look: -1, tilt: 3 * Math.sin(f * 0.6 + 1), point: 0.5 }, cam);
      }
      // ---- la foule devant la vitrine (1803) ----
      crowd.forEach((c, i) => {
        c.mesh.visible = era03;
        if (era03) pose(c, londoner(i), { expr: (["laugh", "grin", "laugh", "sneer", "laugh"] as const)[i], blink: blinkAt(f, 20 + i), seed: 20 + i, facing: i % 2 ? 1 : -1, look: i % 2 ? 1 : -1,
          tilt: 2.5 * Math.sin(f * 0.5 + i), point: i === 1 ? 0.7 : undefined, wave: i === 4 ? 0.3 + 0.2 * Math.sin(f * 0.4) : undefined }, cam);
      });
      // ---- Gillray grave ----
      gill.mesh.visible = era03;
      if (era03) pose(gill, GILLRAY, { expr: f >= fMin - 2 ? "grin" : f >= fDess - 2 ? "sneer" : "neutral", blink: blinkAt(f, 8), seed: 8, facing: 1, look: 1,
        item: ["pen", f >= fJames - 4 ? 0.3 + 0.25 * Math.abs(Math.sin(f * 0.5)) : 0.2] }, cam);
    },
  };
};

// =====================================================================================================
// 5. Le bivouac de nuit : feu de camp, tentes, fusils en faisceau, les soldats acclament « le petit caporal »
// =====================================================================================================
export const bivouacSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { top: "#04061a", mid: "#0e1640", hor: "#2a3466", low: "#0c1028", glow: "#3a4a8a", sun: [200, -30], sunCol: "#000000", sunSize: 0.9999 });
  root.add(pts(900, 5, [[-700, 80, -700], [700, 600, -100]], 2.2, "#dfe6ff"));
  makeLights(root, { sun: sunVec(60, 40), sunCol: "#8aa0ff", sunI: 0.8, skyCol: "#3a4a8a", gndCol: "#141428", hemiI: 0.7, amb: 0.1 });
  root.add(mesh(new THREE.PlaneGeometry(400, 400), toon("#4a5a4a", { map: rep(grassHD(), 80, 80) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  // collines sombres
  const r = rng(91);
  for (let i = 0; i < 14; i++) { const a = -1.4 + (i / 13) * 2.8, d = 120 + 40 * r(), h = mesh(new THREE.SphereGeometry(1, 12, 8), toon("#1c2438"), [Math.sin(a) * d, -4, -Math.cos(a) * d]); h.scale.set(40 + 30 * r(), 14 + 12 * r(), 30); root.add(h); }
  // tentes
  const canvasM = toon("#d8ccb0"), canvasD = toon("#b8aa8c");
  for (const [x, z, ry] of [[-4.5, -5.5, 0.3], [-1.2, -7.5, -0.1], [2.8, -6.2, 0.2], [6.5, -8.5, -0.3], [-7.5, -9.5, 0.4], [9.5, -4.5, -0.6]]) {
    const t = mesh(new THREE.ConeGeometry(1.6, 2.0, 4, 1), (x as number) > 0 ? canvasM : canvasD, [x, 1.0, z], [0, ry + Math.PI / 4, 0]); t.scale.set(1, 1, 1.6); root.add(t);
    root.add(cyl(0.03, 0.03, 2.3, toon("#5a3a22"), [x, 1.15, z]));
  }
  // fusils en faisceau
  for (const [cx, cz] of [[-3.2, -1.8], [3.6, -2.4]]) for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2, g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = a; root.add(g);
    const rifle = cyl(0.025, 0.035, 1.6, toon("#6a4428"), [0.22, 0.78, 0], [0, 0, 0.28]); g.add(rifle);
    g.add(cyl(0.012, 0.012, 0.5, toon("#9aa0a8"), [0.02, 1.62, 0], [0, 0, 0.28]));
  }
  // le feu : bûches, pierres, flammes, braises, lumière
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, st = mesh(new THREE.DodecahedronGeometry(0.13), toon("#3e3a44"), [Math.cos(a) * 0.62, 0.06, Math.sin(a) * 0.62]); st.scale.y = 0.6; root.add(st); }
  for (let i = 0; i < 4; i++) root.add(cyl(0.07, 0.08, 0.9, toon("#4a2e1c"), [0, 0.16, 0], [Math.PI / 2 - 0.4, (i * Math.PI) / 2, 0]));
  const flames = [0, 1, 2, 3, 4].map((i) => { const m = plane(0.5, 1.0, flat("#ffffff", { map: flameTex(i % 4), transparent: true, depthWrite: false, fog: false }), [0, 0, 0]); (m.material as THREE.MeshBasicMaterial).color.setScalar(1.8); m.layers.set(NOINK); m.renderOrder = 3; root.add(m); return m; });
  const embers = pts(40, 3, [[-0.4, 0.3, -0.4], [0.4, 3.5, 0.4]], 3.5, "#ffb040");
  root.add(embers);
  const emb0 = Float32Array.from((embers.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array);
  const fire = new THREE.PointLight("#ff9a40", 28, 14, 1.6); fire.position.set(0, 0.8, 0); root.add(fire);
  root.add(mesh(new THREE.CircleGeometry(4.5, 32), new THREE.MeshBasicMaterial({ color: "#ff8a30", transparent: true, opacity: 0.16, depthWrite: false }), [0, 0.02, 0], [-Math.PI / 2, 0, 0]));
  const smoke = [0, 1, 2].map(() => fxCard(root, 0.9));
  // les soldats et Napoléon
  const SP: V3[] = [[-1.55, 0, -0.55], [-0.75, 0, -1.35], [0.55, 0, -1.45], [-2.25, 0, 0.55], [1.55, 0, -0.95]];
  const sold = SP.map((p, i) => { const c = card(root, hOf(soldier(i), [1.68, 1.72, 1.65, 1.74, 1.7][i], 30 + i), p); c.tint("#ffd9b8"); return c; });
  const napo = card(root, hOf(NAPO, 1.69, 4), [1.35, 0, 0.25]); napo.tint("#ffe0c4");
  const hearts = [0, 1, 2].map(() => sprite(root, heartTex(), 0.32, 0.32, [0, 0, 0]));
  const fog = new THREE.Fog("#0c1028", 30, 260);
  const fSold = W("soldats"), fApp = W("l'appellent"), fPet = W("petit", 1), fCap = W("caporal"), fMais = WX("mais", 0), fAff = W("affectueux");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      flames.forEach((m, i) => {
        const a = (i / 5) * Math.PI * 2 + f * 0.05, rr2 = i ? 0.18 : 0;
        m.position.set(Math.cos(a) * rr2, 0.15, Math.sin(a) * rr2);
        const k = (i ? 0.75 : 1.15) * (1 + 0.12 * Math.sin(f * 1.1 + i * 1.7));
        m.scale.set(k, k * (1 + 0.1 * Math.sin(f * 0.7 + i)), 1); m.geometry.translate(0, 0, 0);
        (m.material as THREE.MeshBasicMaterial).map = flameTex((Math.floor(f / 3) + i) % 4);
        m.quaternion.copy(cam.quaternion); m.position.y = 0.12 + 0.5 * k;
      });
      fire.intensity = 28 + 5 * Math.sin(f * 0.9) + 3 * Math.sin(f * 2.3);
      const ep = embers.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < ep.count; i++) { const y = ((emb0[i * 3 + 1] - 0.3 + f * 0.03 * (1 + (i % 3) * 0.3)) % 3.2) + 0.3; ep.setY(i, y); ep.setX(i, emb0[i * 3] * (1 + y * 0.4) + 0.1 * Math.sin(f * 0.1 + i)); }
      ep.needsUpdate = true;
      smoke.forEach((s, i) => showPuff(s, ((f + i * 20) % 60) / 60, [0.1, 1.5, 0], "#7a7a8a", cam, [0.5, 2.0, -0.3]));
      const cheer = f >= fApp - 2 && f < fMais + 4, big = f >= fPet - 2 && f < fCap + 22;
      sold.forEach((c, i) => {
        const bob = cheer ? 0.04 * Math.abs(Math.sin(f * 0.35 + i)) : 0;
        c.mesh.position.set(SP[i][0], bob, SP[i][2]);
        pose(c, soldier(i), { expr: f >= fAff - 2 ? "smile_closed" : big ? "laugh" : cheer ? "grin" : f >= fSold - 2 ? "smile" : "neutral", blink: blinkAt(f, 30 + i), seed: 30 + i,
          wave: big ? 0.75 + 0.2 * Math.sin(f * 0.6 + i) : cheer ? 0.4 : undefined, facing: SP[i][0] < 1.3 ? 1 : -1, look: 1, mode: i === 3 ? "sit" : "stand" }, cam);
      });
      pose(napo, NAPO, { expr: f >= fMais - 2 ? "smile_closed" : f >= fPet - 2 ? "smile" : "neutral", blink: blinkAt(f, 4), seed: 4, tuck: true, facing: -1, look: -1, headTilt: f >= fAff - 2 ? 6 : 0 }, cam);
      hearts.forEach((h, i) => {
        const at = fAff - 2 + i * 4, k = pop(f, at, 7), p = SP[[0, 1, 4][i]];
        h.visible = k > 0; h.scale.setScalar(Math.max(0.001, k));
        h.position.set(p[0] + 0.1, 2.25 + 0.12 * Math.min(1, (f - at) / 20), p[2] + 0.1); h.quaternion.copy(cam.quaternion);
      });
    },
  };
};

// =====================================================================================================
// 6. La cour de parade : la Garde en bonnet à poil, Napoléon qui passe en revue
// =====================================================================================================
export const gardeSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { top: "#2a68b8", mid: "#5aa0dc", hor: "#cfe6f0", low: "#a8b8c4", glow: "#fff6e0", sun: [65, 48], sunCol: "#fff6e0", sunSize: 0.9997 });
  makeLights(root, { sun: sunVec(65, 46), sunCol: "#fff2dc", sunI: 2.3, skyCol: "#9fd0f0", gndCol: "#8a7a6a", hemiI: 0.95, amb: 0.12 });
  clouds(root, 16, false, 101, 90, 500);
  root.add(mesh(new THREE.PlaneGeometry(400, 400), toon("#ffffff", { map: noiseTex("gravel", "#dcc9a2", 90, 0.14, 0.14, 2600) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  // le palais au fond
  const stoneC = "#e8dcc4";
  root.add(box(80, 15, 10, toon("#ffffff", { map: facadeHD("palace", 80, 15, { wall: stoneC, shutter: "#7a8a98" }) }), [0, 7.5, -24]));
  root.add(box(80, 3, 10.4, toon("#ffffff", { map: rep(roofHD("#5a6070", true), 16, 1) }), [0, 16.5, -24]));
  root.add(box(14, 22, 11, toon("#ffffff", { map: facadeHD("pavillon", 14, 22, { wall: "#efe3cc", shutter: "#7a8a98" }) }), [0, 11, -23.5]));
  const dome = mesh(new THREE.SphereGeometry(6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon("#4a5464"), [0, 22, -23.5]); dome.scale.y = 1.2; root.add(dome);
  root.add(cyl(0.4, 0.6, 3, toon("#d8b04a"), [0, 30, -23.5]));
  // drapeaux
  const flags: { m: THREE.Mesh; p0: Float32Array }[] = [];
  for (const x of [-8.5, 8.5]) {
    root.add(cyl(0.06, 0.08, 7, toon("#d8b04a"), [x, 3.5, -3]), mesh(new THREE.SphereGeometry(0.16, 10, 8), toon("#d8b04a"), [x, 7.1, -3]));
    const m = mesh(new THREE.PlaneGeometry(2.4, 1.6, 20, 6), toon("#ffffff", { map: ctx("tricolor", 256, 170, A.tricolor), side: THREE.DoubleSide }), [x + 1.2, 6.0, -3]);
    root.add(m); flags.push({ m, p0: Float32Array.from((m.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array) });
  }
  // la ligne des grenadiers
  const GX = [-6, -4.5, -3, -1.5, 1.5, 3, 4.5, 6, 7.5, 9];
  const gren = GX.map((x, i) => card(root, hOf(grenadier(i), 1.92, 40 + i), [x, 0, 0]));
  const napo = card(root, hOf(NAPO, 1.69, 4), [0.15, 0, 0.35]);
  const fog = new THREE.Fog("#cfe6f0", 120, 700);
  const fGren = W("grenadiers"), fBon = W("bonnets"), fTout = W("tout"), fMais = W("mais", 1), fComb = W("combien");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      flags.forEach(({ m, p0 }, k) => { const pp = m.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pp.count; i++) { const x = p0[i * 3]; pp.setZ(i, 0.12 * Math.sin(x * 2.6 - f * 0.22 + k) * (x + 1.2) / 2.4); } pp.needsUpdate = true; });
      gren.forEach((c, i) => pose(c, grenadier(i), { expr: f >= fTout - 2 && f < fMais ? (i % 2 ? "smile_closed" : "stern") : "stern", blink: blinkAt(f, 40 + i), seed: 40 + i, look: f >= fBon - 4 && f < fMais ? 1 : 0 }, cam));
      const turn = f >= fMais + 4;
      pose(napo, NAPO, { expr: turn ? (f >= fComb - 2 ? "sneer" : "neutral") : f >= fTout - 2 ? "nervous" : "stern", blink: blinkAt(f, 4), seed: 4, tuck: !turn || f < fComb - 2, facing: turn ? 0 : -1, look: turn ? 0 : -1,
        quest: f >= fComb - 2 ? clamp01((f - fComb + 2) / 8) : 0, headTilt: f >= fBon - 2 && !turn ? -8 : 0 }, cam);
      void fGren;
    },
  };
};

// =====================================================================================================
// 7. La scène des deux règles : 62 pouces français (1,68 m) contre 62 pouces anglais (1,57 m), Napoléon au milieu
// =====================================================================================================
const POUCE_FR = 0.02707, POUCE_EN = 0.0254;
export const regleSet = (): SetObj => {
  const root = new THREE.Group();
  makeLights(root, { sun: sunVec(100, 40), sunCol: "#fff0dc", sunI: 1.8, skyCol: "#c8d0f0", gndCol: "#3a2a3a", hemiI: 1.1, amb: 0.2 });
  const bg = ctx("studioBg", 512, 1024, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#0e1a4a"); gr.addColorStop(0.65, "#26407a"); gr.addColorStop(1, "#3a5ab0"); g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
    g.globalAlpha = 0.22; const b = ctx("bees", 256, 256, A.beeWallpaper).image as HTMLCanvasElement;
    for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 512; x += 256) { g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.drawImage(b, x, y); g.restore(); }
    g.globalAlpha = 1;
  });
  root.add(plane(9, 6, flat("#ffffff", { map: bg }), [0, 3, -1.6]));
  root.add(mesh(new THREE.PlaneGeometry(12, 10), toon("#ffffff", { map: rep(planksHD(), 4, 3) }), [0, 0, 2], [-Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.CircleGeometry(1.8, 40), new THREE.MeshBasicMaterial({ color: "#fff2c8", transparent: true, opacity: 0.18, depthWrite: false }), [0, 0.01, 0.1], [-Math.PI / 2, 0, 0]));
  const ruler = (kind: "fr" | "en") => {
    const unit = kind === "fr" ? POUCE_FR : POUCE_EN, Hm = (62 * unit * 2048) / 2008;
    const side = toon(kind === "fr" ? "#d8b878" : "#cfc8b8"), face = toon("#ffffff", { map: ctx("ruler" + kind, 512, 2048, (g) => A.rulerTex(g, kind)) });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, Hm, 0.035), [side, side, side, side, face, side]);
    const g = new THREE.Group(); m.position.y = Hm / 2 - (20 / 2048) * Hm; g.add(m); root.add(g);
    return { g, top: 62 * unit };
  };
  const fr = ruler("fr"), en = ruler("en");
  fr.g.position.set(-0.5, 0, 0); en.g.position.set(0.5, 0, 0);
  // lignes des sommets (62 pouces) qui traversent jusqu'à Napoléon
  const lineTo = (y: number, col: string, x0: number, x1: number) => { const l = leftPlane(x1 - x0, 0.016, flat(col)); l.position.set(x0, y, 0.2); l.renderOrder = 5; l.layers.set(NOINK); root.add(l); return l; };
  const lFr = lineTo(fr.top, "#ffd23a", -0.6, 0.3), lEn = lineTo(en.top, "#ff5a4a", -0.3, 0.6);
  const lab = (key: string, lines: string[], col: string) => sprite(root, ctx("lab" + key, 900, 260, (g) => A.label(g, 900, 260, lines, col)), 0.8, 0.231, [0, 0, 0]);
  const labFr = lab("fr", ["1 pouce = 2,7 cm", "pouce français"], A.BLUE), labEn = lab("en", ["1 inch = 2,54 cm", "pouce anglais"], A.RED);
  const napo = card(root, hOf(NAPO, 1.69, 4), [0, 0, 0.12]);
  const fog = new THREE.Fog("#1a2a5a", 30, 90);
  const fFr = W("français"), fEn = W("l'anglais"), fDeux = WX("deux", 2), fDeux2 = WX("deux", 3), fCin = W("cinquante-quatre"), fEh = W("eh");
  const drop = (f: number, at: number) => { const t = f - (at - 8); if (t < 0) return 99; if (t < 8) return 3.2 * (1 - (t / 8) ** 2); const u = t - 8; return u < 8 ? 0.06 * Math.sin((u / 8) * Math.PI) * (1 - u / 8) : 0; };
  return {
    root, fog,
    update: (f, cam) => {
      const dF = drop(f, fFr), dE = drop(f, fEn);
      fr.g.visible = dF < 50; fr.g.position.y = dF < 50 ? dF : 0;
      en.g.visible = dE < 50; en.g.position.y = dE < 50 ? dE : 0;
      const kF = pop(f, fDeux - 2, 7), kE = pop(f, fDeux2 - 2, 7);
      labFr.visible = kF > 0; labFr.scale.setScalar(Math.max(0.001, kF)); labFr.position.set(-0.45, 2.08, 0.15); labFr.quaternion.copy(cam.quaternion);
      labEn.visible = kE > 0; labEn.scale.setScalar(Math.max(0.001, kE)); labEn.position.set(0.45, 1.86, 0.15); labEn.quaternion.copy(cam.quaternion);
      reveal(lFr, clamp01((f - (fCin - 4)) / 8)); reveal(lEn, clamp01((f - (fCin + 2)) / 8));
      pose(napo, NAPO, { expr: f >= fCin ? "proud" : f >= fFr ? "smile" : "neutral", blink: blinkAt(f, 4), seed: 4, tuck: true, look: f >= fDeux2 - 2 && f < fCin ? 1 : f >= fDeux - 2 && f < fDeux2 - 2 ? -1 : 0, headTilt: f >= fCin ? -5 : 0 }, cam);
      void fEh;
    },
  };
};

// =====================================================================================================
// 8. « 30 degrés » : Paris-Plage (Celsius, la Seine, la tour Eiffel) puis New York sous la neige (Fahrenheit)
// =====================================================================================================
export const tempSet = (): SetObj => {
  const root = new THREE.Group();
  const skyM = sky(root, { top: "#2a78c4", mid: "#56aee0", hor: "#cfeaf2", low: "#a8c4c8", glow: "#fff6e0", sun: [250, 50], sunCol: "#fff6e0", sunSize: 0.9996 });
  makeLights(root, { sun: sunVec(240, 50), sunCol: "#fff2dc", sunI: 2.4, skyCol: "#9fd0f0", gndCol: "#c8b48a", hemiI: 1.0, amb: 0.14 });
  clouds(root, 10, false, 111, 90, 480, [Math.PI * 0.6, Math.PI * 1.4]);
  // ---- Paris (vers -z) : sable, parapet du quai, la Seine, l'autre rive, la tour Eiffel ----
  root.add(mesh(new THREE.PlaneGeometry(40, 12), toon("#ffffff", { map: noiseTex("sand", "#f0d8a0", 14, 0.1, 0.18, 2600) }), [0, 0, -4], [-Math.PI / 2, 0, 0]));
  root.add(box(40, 0.9, 0.5, toon("#ffffff", { map: rep(stoneHD(), 16, 1) }), [0, 0.45, -10]));
  seaPlane(root, "#4a8ab8", -1.2, 200, 60, -40, 20, true);
  for (let i = 0; i < 8; i++) {
    const x = -48 + i * 12;
    root.add(box(11.6, 10, 8, toon("#ffffff", { map: facadeHD("hauss" + i, 11.6, 10, { wall: "#f0e4cc", shutter: "#5a6470" }) }), [x, 4, -80]));
    const rf = mesh(new THREE.CylinderGeometry(4, 5.6, 2.4, 4, 1), toon("#6a7488"), [x, 10.2, -80], [0, Math.PI / 4, 0]); rf.scale.set(1.45, 1, 0.98); root.add(rf);
  }
  // la tour Eiffel (silhouette simplifiée, au loin)
  const tour = new THREE.Group(); tour.position.set(-16, -1, -190); root.add(tour);
  const iron = toon("#7a5a48");
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tour.add(mesh(new THREE.CylinderGeometry(0.8, 1.6, 22, 4), iron, [sx * 9, 11, sz * 9], [sz * 0.36, 0, -sx * 0.36]));
  tour.add(box(14, 1.6, 14, iron, [0, 20, 0]), mesh(new THREE.CylinderGeometry(2.2, 6.5, 26, 4), iron, [0, 34, 0], [0, Math.PI / 4, 0]), box(6, 1.2, 6, iron, [0, 47, 0]));
  tour.add(mesh(new THREE.CylinderGeometry(0.5, 2.2, 30, 4), iron, [0, 62, 0], [0, Math.PI / 4, 0]), cyl(0.15, 0.15, 6, iron, [0, 80, 0]));
  // transat, parasol, panneau « 30° »
  const tr = new THREE.Group(); tr.position.set(-2.4, 0, -5.4); tr.rotation.y = 0.35; root.add(tr);
  const stripes = ctx("transat", 128, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#2a6ac8"; g.fillRect(i * 16, 0, 16, 256); } });
  tr.add(plane(0.6, 1.3, toon("#ffffff", { map: stripes, side: THREE.DoubleSide }), [0, 0.45, 0], [-1.05, 0, 0]));
  tr.add(box(0.04, 0.04, 1.2, toon("#b08050"), [-0.3, 0.42, 0], [-1.05 + Math.PI / 2, 0, 0]), box(0.04, 0.04, 1.2, toon("#b08050"), [0.3, 0.42, 0], [-1.05 + Math.PI / 2, 0, 0]));
  const para = new THREE.Group(); para.position.set(-3.3, 0, -6.0); root.add(para);
  para.add(cyl(0.025, 0.025, 2.4, toon("#f4f1ea"), [0, 1.2, 0]));
  const pc = mesh(new THREE.ConeGeometry(1.3, 0.5, 8, 1, true), toon("#ffffff", { map: ctx("para", 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#ff5a3a"; g.fillRect(i * 32, 0, 32, 64); } }), side: THREE.DoubleSide }), [0, 2.35, 0]); para.add(pc);
  root.add(cyl(0.04, 0.04, 2.3, toon("#3a4a5a"), [1.3, 1.15, -5.65]));
  root.add(plane(1.0, 0.5, toon("#ffffff", { map: ctx("t30c", 512, 256, (g) => A.tempSign(g, "30°", "#ff8a2a")) }), [1.3, 2.2, -5.6]));
  root.add(box(1.06, 0.56, 0.04, toon("#1a1014"), [1.3, 2.2, -5.64]));
  // ---- New York (vers +z) : neige, immeubles, panneau « 30°F », flocons ----
  const nyBg = mesh(new THREE.CylinderGeometry(180, 180, 300, 32, 1, true, -Math.PI / 2, Math.PI), flat("#ffffff", { map: ctx("nysky", 64, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#7a8aa0"); gr.addColorStop(0.5, "#b8c4d4"); gr.addColorStop(1, "#dde4ee"); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); }), side: THREE.BackSide, fog: false }), [0, 100, 0]);
  nyBg.layers.set(NOINK); root.add(nyBg);
  root.add(mesh(new THREE.PlaneGeometry(60, 30), toon("#ffffff", { map: noiseTex("snow", "#eef2f8", 12, 0.06, 0.2, 1800) }), [0, 0.02, 16], [-Math.PI / 2, 0, 0]));
  const r = rng(121);
  for (let i = 0; i < 9; i++) {
    const x = -16 + i * 4.2, h = 14 + 22 * r(), w = 4;
    root.add(box(w, h, 6, toon("#ffffff", { map: rep(ctx("nywin", 256, 512, A.nyWindows), 1, Math.round(h / 4)) }), [x, h / 2, 16 + 3 * r()]));
    root.add(box(w + 0.1, 0.25, 6.1, toon("#f4f8fc"), [x, h + 0.12, 16 + 3 * r()]));
  }
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.SphereGeometry(0.6, 10, 6), toon("#f4f8fc"), [-3 + i * 1.6, 0, 9 + (i % 2)]); m.scale.y = 0.4; root.add(m); }
  root.add(cyl(0.04, 0.04, 2.3, toon("#3a4a5a"), [2.05, 1.15, 7.7]));
  root.add(plane(1.0, 0.5, toon("#ffffff", { map: ctx("t30f", 512, 256, (g) => A.tempSign(g, "30°F", "#3a8ad8")) }), [2.05, 2.2, 7.66], [0, Math.PI, 0]));
  root.add(box(1.06, 0.56, 0.04, toon("#1a1014"), [2.05, 2.2, 7.7]));
  const snow = pts(700, 9, [[-4, 0, 1], [6, 5, 14]], 4.5, "#ffffff"); root.add(snow);
  const sn0 = Float32Array.from((snow.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array);
  // personnages
  const plage = card(root, hOf(PLAGE, 1.72, 50), [-2.35, 0.12, -5.25]);
  const givre = card(root, hOf(GIVRE, 1.75, 51), [1.45, 0, 6.6]);
  const breath = fxCard(root, 0.5);
  const fog = new THREE.Fog("#d8e6ee", 80, 500);
  const fNY = W("new"), fGele = W("gèle"), fPlage = W("plage");
  return {
    root, fog,
    update: (f, cam) => {
      skyM.position.copy(cam.position);
      const sp = snow.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sp.count; i++) { sp.setY(i, (((sn0[i * 3 + 1] - f * 0.025 * (1 + (i % 4) * 0.2)) % 5) + 5) % 5); sp.setX(i, sn0[i * 3] + 0.15 * Math.sin(f * 0.05 + i)); }
      sp.needsUpdate = true;
      pose(plage, PLAGE, { expr: f >= fPlage - 2 ? "smile_closed" : "smile", blink: 0, seed: 50, mode: "sit", shades: 0, look: 1 }, cam);
      const frozen = f >= fGele - 1;
      givre.mesh.position.set(1.45 + (frozen ? 0 : 0.012 * (f % 2 ? 1 : -1)), 0, 6.6);
      givre.tint(frozen ? "#cfe6ff" : "#ffffff");
      pose(givre, GIVRE, { expr: frozen ? "dazed" : f >= fNY - 2 ? "nervous" : "shock", blink: frozen ? 0 : blinkAt(f, 51), seed: 51, look: -1, sweat: undefined }, cam);
      showPuff(breath, f >= fNY ? ((f - fNY) % 24) / 24 : -1, [1.3, 1.45, 6.45], "#ffffff", cam, [-0.25, 0.25, -0.2]);
    },
  };
};
