// Dessins 2D du short « Napoléon n'était pas petit » (canevas, notre propre dessin) : la toise en ardoise, les traits de
// craie, la page du registre de Sainte-Hélène, l'estampe de 1803 (roi géant / Napoléon minuscule), le portrait de
// Napoléon, les deux règles (pouce français / pouce anglais), la page du dictionnaire, le papier peint aux abeilles,
// les panneaux. Certains passent ensuite par Adobe (public/adobe/), voir images.ts.
import { Pen, INK } from "./toon";
import { drawChar, NAPO, KING } from "./cast";
type G = CanvasRenderingContext2D;
export const CREAM = "#fbf3df", RED = "#c8282e", BLUE = "#26407a", GOLD = "#e8c45a", CHALK = "#f4f2ea", INK2 = "#1a1014";

const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const R = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 16807) % 2147483647; return (s % 10000) / 10000; }; };
export const inked = (g: G, t: string, x: number, y: number, px: number, fill: string, ol = INK2, olw = 0.16, weight = 900, align: CanvasTextAlign = "center") => {
  g.font = `${weight} ${Math.round(px)}px Montserrat, sans-serif`; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round";
  if (olw > 0) { g.lineWidth = px * olw; g.strokeStyle = ol; g.strokeText(t, x, y); }
  g.fillStyle = fill; g.fillText(t, x, y);
};
/** texte « à la craie » : grain irrégulier */
const chalkText = (g: G, t: string, x: number, y: number, px: number, align: CanvasTextAlign = "left") => {
  g.save(); g.font = `800 ${Math.round(px)}px Montserrat, sans-serif`; g.textAlign = align; g.textBaseline = "middle";
  g.fillStyle = "rgba(244,242,234,0.92)"; g.fillText(t, x, y);
  g.globalCompositeOperation = "destination-out"; const r = R(t.length * 7 + px);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + 0.4 * r()})`; g.fillRect(x - (align === "left" ? 0 : px * t.length * 0.35) + r() * px * t.length * 0.7, y - px / 2 + r() * px, 1 + 2 * r(), 1 + 2 * r()); }
  g.restore();
};

/** toise en ardoise (1,6 m x 2,3 m, 400 px/m), graduée de 1,00 à 2,20 m, cadre en bois */
export const TOISE = { w: 1.6, h: 2.3, px: 400 };
export const toiseBoard = (g: G) => {
  const W = TOISE.w * TOISE.px, H = TOISE.h * TOISE.px, y = (m: number) => H - m * TOISE.px;
  g.fillStyle = "#26302c"; g.fillRect(0, 0, W, H);
  const r = R(5);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.04 * r()})`; g.fillRect(r() * W, r() * H, 2 + 30 * r(), 1 + 3 * r()); } // traces d'effacement
  for (let cm = 100; cm <= 220; cm++) {
    const yy = y(cm / 100), big = cm % 10 === 0, mid = cm % 5 === 0;
    g.fillStyle = "rgba(244,242,234,0.85)"; g.fillRect(0, yy - 1.5, big ? 70 : mid ? 46 : 26, 3);
    g.fillRect(W - (big ? 70 : mid ? 46 : 26), yy - 1.5, big ? 70 : mid ? 46 : 26, 3);
    if (big) chalkText(g, (cm / 100).toFixed(2).replace(".", ","), 82, yy, 34);
  }
  g.lineWidth = 22; g.strokeStyle = "#7a4e2c"; g.strokeRect(11, 11, W - 22, H - 22);
  g.lineWidth = 5; g.strokeStyle = INK2; g.strokeRect(2.5, 2.5, W - 5, H - 5); g.strokeRect(22, 22, W - 44, H - 44);
};
/** trait de craie sur toute la largeur de la toise + étiquette alignée à droite, au-dessus (ou au-dessous) du trait.
 *  Canevas 1024 x 256 = 1,6 m x 0,4 m ; le trait est à y = MARK_Y */
export const MARK_Y = 200;
export const chalkMark = (g: G, label: string, col = CHALK, below = false) => {
  g.clearRect(0, 0, 1024, 256);
  const y0 = below ? 56 : MARK_Y, r = R(label.length * 13 + (below ? 5 : 0));
  g.strokeStyle = col; g.lineCap = "round";
  for (let k = 0; k < 3; k++) { g.lineWidth = 10 - k * 2.5; g.globalAlpha = 0.55 + 0.15 * k; g.beginPath(); g.moveTo(10, y0 + (r() - 0.5) * 4); for (let x = 10; x < 1016; x += 36) g.lineTo(x, y0 + (r() - 0.5) * 5); g.stroke(); }
  g.globalAlpha = 1; if (!label) return;
  g.font = "900 104px Montserrat, sans-serif"; g.textAlign = "right"; g.textBaseline = "middle";
  const ty = below ? y0 + 78 : y0 - 72;
  g.lineWidth = 14; g.strokeStyle = "rgba(20,24,22,0.95)"; g.lineJoin = "round"; g.strokeText(label, 1004, ty); g.fillStyle = col; g.fillText(label, 1004, ty);
};

/** papier peint Empire : vert profond, treillis doré, abeilles (motif répété) */
export const beeWallpaper = (g: G) => {
  g.fillStyle = "#23493b"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(232,196,90,0.35)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 128); g.lineTo(128, 0); g.lineTo(256, 128); g.lineTo(128, 256); g.closePath(); g.stroke();
  for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) {
    g.fillStyle = GOLD; g.beginPath(); g.ellipse(x, y + 4, 9, 14, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,240,200,0.75)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 13, y - 6, 10, 6, s * 0.5, 0, 7); g.fill(); }
    g.fillStyle = "#8a6a20"; g.fillRect(x - 8, y + 2, 16, 3); g.fillRect(x - 7, y + 9, 14, 3);
  }
};

/** page du registre (fond seulement : l'écriture est posée à part pour s'écrire en direct), 840 x 600 */
export const registerPage = (g: G) => {
  g.fillStyle = "#f3e7c8"; g.fillRect(0, 0, 840, 600);
  const r = R(21);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(150,110,60,${0.03 + 0.05 * r()})`; g.beginPath(); g.arc(r() * 840, r() * 600, 2 + 10 * r(), 0, 7); g.fill(); }
  g.strokeStyle = "rgba(120,90,60,0.35)"; g.lineWidth = 2; for (let y = 150; y < 580; y += 46) { g.beginPath(); g.moveTo(40, y); g.lineTo(800, y); g.stroke(); }
  g.strokeStyle = "rgba(180,60,50,0.5)"; g.beginPath(); g.moveTo(90, 0); g.lineTo(90, 600); g.stroke();
  g.fillStyle = "#3a2618"; g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.font = "italic 700 40px Georgia, 'DejaVu Serif', serif"; g.fillText("Sainte-Hélène, mai 1821", 110, 80);
  g.font = "italic 400 30px Georgia, 'DejaVu Serif', serif";
  g.fillText("Procès-verbal. L'Empereur Napoléon.", 110, 186);
  g.fillText("Taille :", 110, 278);
  g.strokeStyle = "rgba(58,38,24,0.55)"; g.lineWidth = 2.5;
  for (const [y, w] of [[324, 600], [370, 520], [416, 640], [462, 380]]) { g.beginPath(); g.moveTo(110, y); for (let x = 110; x < 110 + w; x += 18) g.lineTo(x, y + Math.sin(x * 0.3) * 3); g.stroke(); }
  g.lineWidth = 10; g.strokeStyle = "rgba(90,60,30,0.35)"; g.strokeRect(5, 5, 830, 590);
};
/** écriture à la plume (texte seul, fond transparent), 1024 x 128 */
export const quillText = (g: G, t: string) => {
  g.clearRect(0, 0, 1024, 128);
  g.fillStyle = "#24160e"; g.font = "italic 700 80px Georgia, 'DejaVu Serif', serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(t, 8, 66);
};

/** estampe de 1803 dans notre style : un roi géant tient un Napoléon minuscule dans sa paume et l'observe à la longue-vue.
 *  Papier vergé, cuvette de la plaque, couleurs posées à la main, titre gravé. 1024 x 1320 */
export const print1803 = (g: G) => {
  const W = 1024, H = 1320;
  g.fillStyle = "#efe2c2"; g.fillRect(0, 0, W, H);
  const r = R(33);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(140,100,50,${0.02 + 0.05 * r()})`; g.fillRect(r() * W, r() * H, 1 + 3 * r(), 1 + 3 * r()); }
  g.strokeStyle = "rgba(90,70,40,0.5)"; g.lineWidth = 4; g.strokeRect(60, 60, W - 120, H - 250); // cuvette
  // fond : rideau et salle du trône, hachures
  g.save(); g.beginPath(); g.rect(64, 64, W - 128, H - 258); g.clip();
  g.fillStyle = "#d8c49a"; g.fillRect(64, 64, W - 128, H - 258);
  g.strokeStyle = "rgba(90,60,30,0.28)"; g.lineWidth = 2; for (let x = -H; x < W; x += 14) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + H, H); g.stroke(); }
  g.fillStyle = "#a83a3a"; g.beginPath(); g.moveTo(64, 64); g.lineTo(330, 64); g.quadraticCurveTo(250, 500, 64, 760); g.closePath(); g.fill();
  g.strokeStyle = "rgba(40,10,10,0.4)"; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(90 + i * 40, 64); g.quadraticCurveTo(70 + i * 30, 380, 64, 600 - i * 50); g.stroke(); }
  // le roi géant (buste), tourné vers la droite
  g.save(); g.translate(-60, 150); g.scale(1.65, 1.65);
  drawChar(new Pen(g), KING, { expr: "grin", seed: 9, look: 1, facing: 1 });
  g.restore();
  // son bras droit (manche rouge, parement doré) jusqu'à la paume ouverte, à droite
  g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 92; g.beginPath(); g.moveTo(560, 860); g.quadraticCurveTo(650, 940, 740, 918); g.stroke();
  g.strokeStyle = "#c8282e"; g.lineWidth = 76; g.stroke();
  g.strokeStyle = INK; g.lineWidth = 58; g.beginPath(); g.moveTo(712, 922); g.lineTo(742, 916); g.stroke(); g.strokeStyle = "#e8c45a"; g.lineWidth = 44; g.stroke();
  g.fillStyle = "#fbefe0"; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.ellipse(835, 905, 120, 40, -0.06, 0, Math.PI * 2); g.fill(); g.stroke();
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(918 - i * 8, 872 + i * 16, 42, 15, -0.5 + i * 0.12, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(760, 862, 18, 42, 0.5, 0, Math.PI * 2); g.fill(); g.stroke();
  // Napoléon minuscule, debout dans la paume, furieux
  g.save(); g.translate(845 - 0.3 * 300, 896 - 0.3 * 975); g.scale(0.3, 0.3); drawChar(new Pen(g), NAPO, { expr: "furious", seed: 4, tuck: true, fume: 0.8, t: 7 }); g.restore();
  // la longue-vue du roi, de l'œil vers Napoléon
  const tube = (x0: number, y0: number, x1: number, y1: number, w: number, col: string) => {
    g.strokeStyle = INK; g.lineWidth = w + 12; g.lineCap = "butt"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  tube(500, 512, 600, 576, 46, "#c9a24a"); tube(596, 573, 690, 634, 34, "#e0bf6a"); tube(686, 631, 744, 669, 24, "#c9a24a");
  g.fillStyle = "#fff6d0"; g.beginPath(); g.ellipse(747, 671, 10, 14, -0.6, 0, Math.PI * 2); g.fill();
  g.restore();
  // titre gravé
  g.fillStyle = "#2a1c10"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "italic 700 40px Georgia, 'DejaVu Serif', serif"; g.fillText("The KING of BROBDINGNAG,", W / 2, H - 132); g.fillText("and GULLIVER.", W / 2, H - 84);
  g.font = "italic 400 28px Georgia, 'DejaVu Serif', serif"; g.fillText("London — 1803", W / 2, H - 40);
};

/** portrait de Napoléon (tableau) : fond brun, buste en redingote, 600 x 800 */
export const portraitNapo = (g: G) => {
  const gr = g.createRadialGradient(300, 330, 40, 300, 380, 520); gr.addColorStop(0, "#6a4a2e"); gr.addColorStop(1, "#221510");
  g.fillStyle = gr; g.fillRect(0, 0, 600, 800);
  g.save(); g.translate(-90, -10); g.scale(1.3, 1.3); drawChar(new Pen(g), NAPO, { expr: "stern", seed: 4, tuck: true }); g.restore();
  g.fillStyle = "rgba(30,18,10,0.5)"; g.fillRect(0, 700, 600, 100);
};

/** règle debout (512 x 2048) : graduée en pouces (1 pouce = pxU pixels), un trait par pied, étiquette d'unité ; la
 *  graduation part du bas. n = nombre de pouces jusqu'au sommet (5 pieds 2 pouces = 62). */
export const rulerTex = (g: G, kind: "fr" | "en") => {
  const W = 512, H = 2048, n = 62, pxU = (H - 40) / n;
  g.fillStyle = kind === "fr" ? "#f0d9a0" : "#e8e2d4"; g.fillRect(0, 0, W, H);
  const r = R(kind === "fr" ? 3 : 4);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,80,30,${0.04 + 0.05 * r()})`; g.fillRect(r() * W, r() * H, 2 + 40 * r(), 2 + 4 * r()); }
  for (let i = 0; i <= n; i++) {
    const y = H - 20 - i * pxU, foot = i % 12 === 0;
    g.fillStyle = INK2; g.fillRect(0, y - (foot ? 4 : 2), foot ? 300 : i % 6 === 0 ? 170 : 110, foot ? 8 : 4);
    if (foot && i > 0) inked(g, `${i / 12}`, 390, y, 110, kind === "fr" ? BLUE : RED, INK2, 0.08);
  }
  g.fillStyle = kind === "fr" ? BLUE : RED; g.fillRect(0, 0, W, 20);
  g.lineWidth = 14; g.strokeStyle = INK2; g.strokeRect(7, 7, W - 14, H - 14);
};

/** étiquette (panneau crème bordé d'encre) */
export const label = (g: G, w: number, h: number, lines: string[], col = INK2, bg = CREAM, size = 0.34) => {
  g.clearRect(0, 0, w, h);
  rr(g, 8, 8, w - 16, h - 16, h * 0.12); g.fillStyle = bg; g.fill(); g.lineWidth = Math.max(8, h * 0.05); g.strokeStyle = INK2; g.stroke();
  const px = h * size;
  lines.forEach((l, i) => inked(g, l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.1, i ? px * 0.7 : px, col, INK2, 0));
};
/** bulle de texte qui « saute » (texte encré sans fond), w x h */
export const popText = (g: G, w: number, h: number, t: string, fill = "#ffc21f") => {
  g.clearRect(0, 0, w, h); inked(g, t, w / 2, h / 2, h * 0.62, fill, INK2, 0.18);
};

/** page de dictionnaire (droite) : article « complexe de Napoléon », 800 x 1040 */
export const DICO_HL = { x: 60, y: 420, w: 680, h: 70 };
export const dicoPage = (g: G) => {
  g.fillStyle = "#f8f3e6"; g.fillRect(0, 0, 800, 1040);
  g.fillStyle = INK2; g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.font = "900 34px Montserrat, sans-serif"; g.fillText("COMPLAISANT — COMPLEXE", 60, 70);
  g.fillRect(60, 86, 680, 3);
  const lines = (y0: number, n: number) => { g.fillStyle = "rgba(26,16,20,0.55)"; for (let i = 0; i < n; i++) g.fillRect(60, y0 + i * 34, 640 - ((i * 37) % 120), 12); };
  g.font = "800 30px Montserrat, sans-serif"; g.fillStyle = INK2; g.fillText("complaisant, e", 60, 150); lines(172, 6);
  g.font = "900 44px Montserrat, sans-serif"; g.fillStyle = "#8a1f24"; g.fillText("complexe de Napoléon", 60, 470);
  g.font = "italic 400 28px Georgia, 'DejaVu Serif', serif"; g.fillStyle = INK2;
  g.fillText("n. m. — Se dit d'une personne de petite taille", 60, 530);
  g.fillText("qui compenserait en voulant tout dominer.", 60, 568);
  lines(620, 11);
  g.lineWidth = 6; g.strokeStyle = "rgba(90,60,30,0.3)"; g.strokeRect(3, 3, 794, 1034);
};

/** panneau de boutique londonienne (1024 x 256) */
export const shopSign = (g: G) => {
  g.fillStyle = "#1f3a2a"; g.fillRect(0, 0, 1024, 256);
  g.lineWidth = 14; g.strokeStyle = GOLD; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = GOLD; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "italic 700 78px Georgia, 'DejaVu Serif', serif"; g.fillText("Prints & Caricatures", 512, 132);
};
/** petite estampe d'étalage (caricature quelconque, sans texte lisible), 300 x 380 */
export const smallPrint = (g: G, seed: number) => {
  const r = R(seed);
  g.fillStyle = "#efe2c2"; g.fillRect(0, 0, 300, 380);
  g.fillStyle = ["#c8d6a8", "#e8c49a", "#b8c8e0"][seed % 3]; g.fillRect(20, 20, 260, 300);
  g.save(); g.translate(20 + 40 * r(), 40); g.scale(0.32, 0.32);
  drawChar(new Pen(g), { jacket: ["#c8282e", "#26407a", "#3a6a3a"][seed % 3], pants: "#efe2c2", boots: INK, hat: seed % 2 ? "tophat" : "hair", hair: "#5a3a2a" }, { expr: (["laugh", "grin", "shock", "sneer"] as const)[seed % 4], seed });
  g.restore();
  g.fillStyle = "rgba(42,28,16,0.7)"; for (let i = 0; i < 2; i++) g.fillRect(50 + i * 20, 336 + i * 16, 200 - i * 40, 8);
  g.lineWidth = 4; g.strokeStyle = "rgba(90,70,40,0.6)"; g.strokeRect(14, 14, 272, 312);
};
/** drapeau tricolore (256 x 170) */
export const tricolor = (g: G) => { const c = ["#2a4a9a", "#f6f3ea", "#d42f2f"]; c.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 256 / 3, 0, 256 / 3 + 1, 170); }); };
/** affichage de température (512 x 256) */
export const tempSign = (g: G, t: string, bg: string) => {
  g.clearRect(0, 0, 512, 256); rr(g, 10, 10, 492, 236, 30); g.fillStyle = bg; g.fill(); g.lineWidth = 14; g.strokeStyle = INK2; g.stroke();
  inked(g, t, 256, 134, 150, "#ffffff", INK2, 0.14);
};
/** façade d'immeuble new-yorkais : grille de fenêtres (256 x 512, répétée) */
export const nyWindows = (g: G) => {
  g.fillStyle = "#5a6478"; g.fillRect(0, 0, 256, 512);
  for (let y = 16; y < 512; y += 64) for (let x = 16; x < 256; x += 60) { g.fillStyle = (x * 7 + y * 3) % 5 === 0 ? "#ffe6a0" : "#2c3a52"; g.fillRect(x, y, 36, 40); }
};
