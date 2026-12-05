// Dessins 2D du short « Deux pizzas à un milliard » (canevas, notre propre dessin, aucun logo ni document d'époque) :
// le forum de 2010 (cadre vide, le message s'écrit par-dessus), l'étiquette « 1 ₿ = 0,004 $ », le ticket « 10 000 ₿ = 41 $ »,
// la photo-flash des pizzas, la carte des États-Unis, le panneau « ROAD TRIP », la bulle du petit-déjeuner, les
// calendriers, la face des pièces ₿, les dessus de pizza (or / une part / vraie), le couvercle des boîtes, l'enseigne.
// Les dessins listés dans ART sont exportés en PNG (composition « Sheet »), retouchés dans Adobe, puis relus depuis
// public/adobe/ (images.ts) ; le dessin canevas reste le repli.
import { Pen, INK } from "./toon";
import { drawChar, LASZLO } from "./cast";
type G = CanvasRenderingContext2D;
export const CREAM = "#fbf3df", RED = "#c8282e", BLUE = "#26407a", GOLD = "#e8c45a", INK2 = "#1a1014", PAPER = "#f4ecd6";
const SERIF = "'Liberation Serif', 'DejaVu Serif', FreeSerif, serif";

const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
export const R = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 16807) % 2147483647; return (s % 10000) / 10000; }; };
export const inked = (g: G, t: string, x: number, y: number, px: number, fill: string, ol = INK2, olw = 0.16, weight = 900, align: CanvasTextAlign = "center", font = "Montserrat, sans-serif") => {
  g.font = `${weight} ${Math.round(px)}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round";
  if (olw > 0) { g.lineWidth = px * olw; g.strokeStyle = ol; g.strokeText(t, x, y); }
  g.fillStyle = fill; g.fillText(t, x, y);
};
const serif = (g: G, t: string, x: number, y: number, px: number, col = INK2, weight = 700, align: CanvasTextAlign = "center", italic = false) => {
  g.font = `${italic ? "italic " : ""}${weight} ${Math.round(px)}px ${SERIF}`; g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(t, x, y);
};
/** lignes de texte grisées (colonnes de journal, corps de lettre) */
const textLines = (g: G, x: number, y: number, w: number, n: number, gap: number, seed: number, col = "rgba(26,16,20,0.42)", hgt = 7) => {
  const r = R(seed); g.fillStyle = col;
  for (let i = 0; i < n; i++) { const ww = i % 7 === 6 ? w * (0.3 + 0.4 * r()) : w * (0.9 + 0.1 * r()); g.fillRect(x, y + i * gap, ww, hgt); }
};
/** papier crème légèrement fibré */
const paper = (g: G, w: number, h: number, base = PAPER, seed = 1) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = R(seed);
  for (let i = 0; i < (w * h) / 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,90,50,0.05)" : "rgba(255,255,255,0.12)"; g.fillRect(r() * w, r() * h, 2 + 18 * r(), 1 + 2 * r()); }
};
/** tampon encreur (texte dans un cadre, bords grignotés) */
export const stamp = (g: G, w: number, h: number, t: string, col: string, sub?: string, rot = -0.1) => {
  g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(rot);
  const bw = w * 0.86, bh = h * 0.7;
  g.lineWidth = h * 0.07; g.strokeStyle = col; rr(g, -bw / 2, -bh / 2, bw, bh, h * 0.08); g.stroke();
  g.lineWidth = h * 0.02; rr(g, -bw / 2 + h * 0.07, -bh / 2 + h * 0.07, bw - h * 0.14, bh - h * 0.14, h * 0.05); g.stroke();
  g.fillStyle = col; g.font = `900 ${Math.round(h * (sub ? 0.3 : 0.4))}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(t, 0, sub ? -h * 0.06 : h * 0.02);
  if (sub) { g.font = `800 ${Math.round(h * 0.1)}px Montserrat, sans-serif`; g.fillText(sub, 0, h * 0.2); }
  g.restore();
  g.globalCompositeOperation = "destination-out"; const r = R(t.length * 31 + w);
  for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + 0.6 * r()})`; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + 2.6 * r(), 0, 7); g.fill(); }
  g.globalCompositeOperation = "source-over";
};

export const BTC = "#f7931a", GOLDC = "#f2b632", GOLDD = "#b9781a", PIZRED = "#d6342c";
/** le symbole ₿ dessiné (B + deux barres en haut et en bas), centré en (x, y), hauteur px */
export const btc = (g: G, x: number, y: number, px: number, fill: string, ol = INK2, olw = 0.16) => {
  g.save(); g.lineJoin = "round"; g.lineCap = "round";
  const bar = (k: number) => { for (const dx of [-0.1, 0.12]) { g.beginPath(); g.moveTo(x + dx * px, y + k * 0.36 * px); g.lineTo(x + dx * px, y + k * 0.62 * px); if (olw > 0) { g.lineWidth = px * (0.1 + olw); g.strokeStyle = ol; g.stroke(); } g.lineWidth = px * 0.1; g.strokeStyle = fill; g.stroke(); } };
  bar(-1); bar(1);
  inked(g, "B", x + 0.02 * px, y + 0.03 * px, px, fill, ol, olw);
  g.restore();
};
/** face d'une pièce ₿ (or, bord cranté, symbole en relief) */
export const coinFace = (g: G, S = 256) => {
  const c = S / 2; g.clearRect(0, 0, S, S);
  g.fillStyle = GOLDD; g.beginPath(); g.arc(c, c, c - 2, 0, 7); g.fill();
  const gr = g.createRadialGradient(c * 0.7, c * 0.6, 4, c, c, c); gr.addColorStop(0, "#ffe68a"); gr.addColorStop(0.6, GOLDC); gr.addColorStop(1, "#d9921e");
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.88, 0, 7); g.fill();
  g.strokeStyle = "rgba(120,70,10,0.6)"; g.lineWidth = S * 0.02; g.beginPath(); g.arc(c, c, c * 0.74, 0, 7); g.stroke();
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9); g.lineTo(c + Math.cos(a) * c * 0.98, c + Math.sin(a) * c * 0.98); g.stroke(); }
  btc(g, c + S * 0.012, c + S * 0.015, S * 0.5, "rgba(140,80,10,0.55)", "rgba(0,0,0,0)", 0);
  btc(g, c, c, S * 0.5, "#fff4c4", GOLDD, 0.1);
};
/** pizza vue de dessus (r = rayon en px) : 8 parts ; or = parts en or frappées ₿ ; keep = parts restantes */
export const pizza = (g: G, cx: number, cy: number, r: number, gold: boolean, keep = 8, seed = 3) => {
  const rnd = R(seed);
  for (let i = 0; i < 8; i++) {
    if (i >= keep) continue;
    const a0 = (i / 8) * Math.PI * 2 - Math.PI / 2, a1 = a0 + Math.PI / 4;
    g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0, a1); g.closePath(); g.clip();
    if (gold) {
      const gr = g.createRadialGradient(cx, cy, r * 0.1, cx, cy, r); gr.addColorStop(0, "#ffe48a"); gr.addColorStop(0.75, GOLDC); gr.addColorStop(0.86, "#e0a02a"); gr.addColorStop(1, GOLDD);
      g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.strokeStyle = "rgba(150,90,10,0.5)"; g.lineWidth = r * 0.025; g.beginPath(); g.arc(cx, cy, r * 0.84, a0, a1); g.stroke();
      const am = (a0 + a1) / 2; g.save(); g.translate(cx + Math.cos(am) * r * 0.55, cy + Math.sin(am) * r * 0.55); g.rotate(am + Math.PI / 2);
      btc(g, 0, 0, r * 0.26, "#fff4c4", GOLDD, 0.12); g.restore();
      g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(cx + Math.cos(a0 + 0.25) * r * 0.4, cy + Math.sin(a0 + 0.25) * r * 0.4, r * 0.06, r * 0.025, a0, 0, 7); g.fill();
    } else {
      g.fillStyle = "#d98a3a"; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.fillStyle = "#ffcf4a"; g.beginPath(); g.arc(cx, cy, r * 0.86, 0, 7); g.fill();
      g.fillStyle = "rgba(255,240,170,0.7)"; for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(cx + (rnd() - 0.5) * 1.6 * r, cy + (rnd() - 0.5) * 1.6 * r, r * (0.04 + 0.05 * rnd()), 0, 7); g.fill(); }
      for (let k = 0; k < 4; k++) { const rr2 = r * (0.3 + 0.45 * rnd()), aa = a0 + (a1 - a0) * (0.2 + 0.6 * rnd()); g.fillStyle = PIZRED; g.beginPath(); g.arc(cx + Math.cos(aa) * rr2, cy + Math.sin(aa) * rr2, r * 0.075, 0, 7); g.fill(); g.strokeStyle = "rgba(90,20,20,0.6)"; g.lineWidth = r * 0.012; g.stroke(); }
    }
    g.restore();
    g.strokeStyle = gold ? "rgba(120,70,10,0.8)" : "rgba(130,60,20,0.7)"; g.lineWidth = r * 0.018;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); g.stroke();
  }
  if (keep >= 8) { g.strokeStyle = INK2; g.lineWidth = r * 0.03; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
};
/** dessus de la pizza du coffret (512 x 512) : fond carton, la pizza */
export const pizzaTop = (kind: "gold" | "gold1" | "real" | "real2") => (g: G) => {
  const S = 512; g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, S, S); const r = R(11);
  g.fillStyle = "rgba(140,100,50,0.12)"; for (let i = 0; i < 400; i++) g.fillRect(r() * S, r() * S, 2 + 6 * r(), 1 + 2 * r());
  if (kind === "gold1" || kind === "real2") { g.fillStyle = "rgba(200,130,60,0.5)"; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(80 + r() * 350, 80 + r() * 350, 3 + 5 * r(), 0, 7); g.fill(); } g.strokeStyle = "rgba(190,120,50,0.25)"; g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 212, 0, 7); g.stroke(); }
  pizza(g, 256, 256, 222, kind.startsWith("gold"), kind === "gold1" ? 1 : kind === "real2" ? 3 : 8);
};
/** couvercle des boîtes (512 x 512) : blanc, bande rouge, « PIZZA » générique, filets de vapeur (aucun logo) */
export const boxLid = (g: G) => {
  const S = 512; g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, S, S);
  g.fillStyle = PIZRED; g.fillRect(0, 196, S, 120);
  inked(g, "PIZZA", 256, 258, 96, "#fbf3df", INK2, 0.12);
  g.strokeStyle = PIZRED; g.lineWidth = 12; g.lineCap = "round";
  for (let i = 0; i < 3; i++) { g.beginPath(); const x = 196 + i * 60; g.moveTo(x, 170); g.bezierCurveTo(x - 24, 140, x + 24, 110, x, 80); g.stroke(); }
  inked(g, "HOT & FRESH", 256, 380, 40, PIZRED, INK2, 0);
  g.strokeStyle = "rgba(26,16,20,0.25)"; g.lineWidth = 6; g.strokeRect(14, 14, S - 28, S - 28);
};
/** forum de 2010 (1600 x 1000), cadre vide : barre de titre, menu, avatar, en-tête du sujet ; le texte s'écrit par-dessus */
export const forum = (g: G) => {
  const W = 1600, H = 1000;
  g.fillStyle = "#dfe6ef"; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, 0, 110); gr.addColorStop(0, "#36577f"); gr.addColorStop(1, "#1f3a5e"); g.fillStyle = gr; g.fillRect(0, 0, W, 110);
  btc(g, 70, 55, 66, BTC, "#0e1a2c", 0.12);
  inked(g, "FORUM BITCOIN", 130, 57, 50, "#ffffff", INK2, 0, 800, "left");
  inked(g, "Accueil  ·  Aide  ·  Recherche  ·  Membres", W - 60, 57, 28, "#c8d6ea", INK2, 0, 600, "right");
  g.fillStyle = "#c8d3e2"; g.fillRect(0, 110, W, 54); inked(g, "Forum › Économie › Échanges", 40, 137, 28, "#1f3a5e", INK2, 0, 700, "left");
  g.fillStyle = "#ffffff"; g.fillRect(30, 190, W - 60, H - 220); g.strokeStyle = "#8aa0bd"; g.lineWidth = 4; g.strokeRect(30, 190, W - 60, H - 220);
  g.fillStyle = "#e8eef6"; g.fillRect(30, 190, 300, H - 220); g.fillStyle = "#c8d3e2"; g.fillRect(30, 190, W - 60, 70);
  inked(g, "Sujet : Des pizzas contre des bitcoins ?", 970, 226, 38, "#1f3a5e", INK2, 0, 800);
  inked(g, "laszlo", 180, 300, 40, "#26407a", INK2, 0, 800);
  g.fillStyle = "#c9d5e6"; g.fillRect(100, 340, 160, 160); g.strokeStyle = "#5a6e8a"; g.lineWidth = 4; g.strokeRect(100, 340, 160, 160);
  g.fillStyle = "#8a9ab4"; g.beginPath(); g.arc(180, 400, 36, 0, 7); g.fill(); g.beginPath(); g.ellipse(180, 486, 56, 40, 0, Math.PI, 0); g.fill();
  inked(g, "Membre", 180, 540, 26, "#5a6e8a", INK2, 0, 600);
  inked(g, "Posté le 18 mai 2010", 1380, 300, 26, "#7a8aa6", INK2, 0, 600, "right");
  g.strokeStyle = "#c8d3e2"; g.lineWidth = 3; g.beginPath(); g.moveTo(560, 330); g.lineTo(1400, 330); g.stroke();
};
/** texte du message tel qu'il s'écrit : n lettres ; zero = bandeau « 0 réponse » (colonne centrée sur x = 970, cadrée par la caméra) */
export const FORUM_MSG = "Je paie 10 000 bitcoins pour deux grandes pizzas. Comme ça, il m'en restera pour demain !";
export const forumText = (g: G, n: number, zero: number) => {
  const txt = FORUM_MSG.slice(0, n), words = txt.split(" "), lines: string[] = []; let cur = "";
  g.font = "800 60px Montserrat, sans-serif";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > 760) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur);
  lines.forEach((l, i) => inked(g, l, 600, 400 + i * 78, 60, "#1a1014", INK2, 0, 800, "left"));
  if (n > 0 && n < FORUM_MSG.length && Math.floor(n / 3) % 2 === 0) { const last = lines[lines.length - 1]; g.font = "800 60px Montserrat, sans-serif"; const w = g.measureText(last).width; g.fillStyle = "#26407a"; g.fillRect(606 + w, 400 + (lines.length - 1) * 78 - 30, 7, 60); }
  if (zero > 0) {
    g.save(); g.globalAlpha = Math.min(1, zero); g.translate(970, 900); g.scale(0.6 + 0.4 * Math.min(1, zero), 0.6 + 0.4 * Math.min(1, zero));
    g.fillStyle = "#fbe3e0"; g.fillRect(-400, -62, 800, 124); g.strokeStyle = "#c8282e"; g.lineWidth = 8; g.strokeRect(-400, -62, 800, 124);
    inked(g, "0 RÉPONSE", 0, 2, 76, "#c8282e", INK2, 0, 900); g.restore();
  }
};
/** page d'été du calendrier (512 x 640) : mois, 2010, une part de pizza dessinée */
export const calSummer = (month: string, col: string) => (g: G) => {
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 512, 640); g.fillStyle = col; g.fillRect(0, 0, 512, 170);
  inked(g, month, 256, 92, 76, "#ffffff", INK2, 0, 900);
  inked(g, "2010", 256, 230, 54, "#5a5060", INK2, 0, 800);
  g.save(); g.translate(256, 440); g.rotate(-0.2);
  g.fillStyle = "#d98a3a"; g.beginPath(); g.moveTo(-120, -120); g.quadraticCurveTo(0, -170, 120, -120); g.lineTo(0, 150); g.closePath(); g.fill();
  g.fillStyle = "#ffcf4a"; g.beginPath(); g.moveTo(-100, -95); g.quadraticCurveTo(0, -135, 100, -95); g.lineTo(0, 130); g.closePath(); g.fill();
  for (const [x, y] of [[-40, -60], [35, -50], [0, 10], [-12, 70]]) { g.fillStyle = PIZRED; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); }
  g.lineWidth = 12; g.strokeStyle = INK2; g.lineJoin = "round"; g.beginPath(); g.moveTo(-120, -120); g.quadraticCurveTo(0, -170, 120, -120); g.lineTo(0, 150); g.closePath(); g.stroke();
  g.restore();
  g.strokeStyle = INK2; g.lineWidth = 12; g.strokeRect(6, 6, 500, 628);
  for (let i = 0; i < 6; i++) { g.fillStyle = "#3a3440"; g.beginPath(); g.arc(70 + i * 74, 20, 10, 0, 7); g.fill(); }
};
/** affiche de geek dans la chambre de Laszlo (512 x 720) : code vert sur fond noir */
export const geekPoster = (g: G) => {
  g.fillStyle = "#0e1a14"; g.fillRect(0, 0, 512, 720); g.font = "700 34px 'DejaVu Sans Mono', monospace"; g.textAlign = "left";
  const L = ["#include <pizza.h>", "", "while (faim) {", "  miner();", "  commander();", "}", "", "// 2010"];
  L.forEach((l, i) => { g.fillStyle = i === 7 ? "#7a9a8a" : "#5aff8a"; g.fillText(l, 34, 90 + i * 64); });
  btc(g, 400, 600, 120, BTC, INK2, 0.12);
  g.strokeStyle = "#f4f1e8"; g.lineWidth = 14; g.strokeRect(7, 7, 498, 706);
};
/** étiquette de prix sur le comptoir (1024 x 512) */
export const prix = (g: G) => {
  g.fillStyle = "#fffbea"; rr(g, 16, 16, 992, 480, 40); g.fill(); g.lineWidth = 18; g.strokeStyle = INK2; g.stroke();
  g.fillStyle = "#ffe25a"; rr(g, 50, 50, 924, 412, 26); g.fill();
  inked(g, "1", 150, 262, 150, INK2, INK2, 0);
  btc(g, 285, 262, 150, BTC, INK2, 0.14);
  inked(g, "= 0,004 $", 660, 268, 118, PIZRED, INK2, 0.08);
  inked(g, "(prix de mai 2010)", 512, 410, 40, "#5a5060", INK2, 0, 700);
};
/** ticket scotché sur la boîte (768 x 1024) */
export const ticket = (g: G) => {
  paper(g, 768, 1024, "#fbf8ee", 5);
  for (let x = 0; x < 768; x += 32) { g.fillStyle = "#1a1014"; g.beginPath(); g.moveTo(x, 1024); g.lineTo(x + 16, 1000); g.lineTo(x + 32, 1024); g.fill(); }
  inked(g, "COMMANDE N° 1", 384, 90, 56, INK2, INK2, 0, 800);
  g.strokeStyle = INK2; g.setLineDash([14, 10]); g.lineWidth = 5; g.beginPath(); g.moveTo(40, 150); g.lineTo(728, 150); g.stroke(); g.setLineDash([]);
  inked(g, "2 GRANDES PIZZAS", 384, 220, 58, INK2, INK2, 0, 800);
  inked(g, "Payé par :", 384, 330, 44, "#5a5060", INK2, 0, 600);
  inked(g, "10 000", 300, 470, 150, INK2, INK2, 0, 900); btc(g, 660, 470, 140, BTC, INK2, 0.12);
  inked(g, "=", 384, 610, 120, INK2, INK2, 0);
  inked(g, "41 $", 384, 770, 200, PIZRED, INK2, 0.06, 900);
  inked(g, "22 MAI 2010", 384, 920, 46, "#5a5060", INK2, 0, 700);
};
/** photo-flash (1024 x 800) : deux pizzas sur la table, reflet du flash, bord blanc */
export const photo = (g: G) => {
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 1024, 800);
  g.save(); g.beginPath(); g.rect(40, 40, 944, 640); g.clip();
  g.fillStyle = "#6a4a3a"; g.fillRect(40, 40, 944, 640);
  g.fillStyle = "#8a6248"; for (let i = 0; i < 9; i++) g.fillRect(40, 60 + i * 72, 944, 6);
  for (const [x, y] of [[300, 380], [720, 400]]) { g.fillStyle = "#efe6d2"; g.fillRect(x - 190, y - 190, 380, 380); g.strokeStyle = "#c8bca4"; g.lineWidth = 8; g.strokeRect(x - 190, y - 190, 380, 380); pizza(g, x, y, 165, false, 8, x); }
  const fl = g.createRadialGradient(560, 300, 10, 560, 300, 420); fl.addColorStop(0, "rgba(255,255,240,0.75)"); fl.addColorStop(0.35, "rgba(255,255,240,0.2)"); fl.addColorStop(1, "rgba(255,255,240,0)"); g.fillStyle = fl; g.fillRect(40, 40, 944, 640);
  g.restore();
  g.fillStyle = "#3a3440"; g.font = "italic 700 44px 'Liberation Serif', serif"; g.textAlign = "center"; g.fillText("Mes pizzas payées en bitcoins !", 512, 745);
};
/** carte des États-Unis (2048 x 1280), Californie -> Floride */
const USA: [number, number][] = [[-124.7, 48.4], [-124.0, 46.3], [-124.1, 43.0], [-124.2, 41.9], [-123.8, 39.8], [-122.4, 37.8], [-121.9, 36.6], [-120.6, 34.5], [-118.5, 34.0],
  [-117.1, 32.5], [-114.7, 32.7], [-111.1, 31.3], [-108.2, 31.3], [-106.5, 31.8], [-104.5, 29.6], [-103.1, 29.0], [-101.4, 29.8], [-99.5, 27.5], [-97.4, 25.9], [-97.4, 27.8],
  [-95.0, 29.3], [-93.8, 29.7], [-91.0, 29.2], [-89.4, 29.0], [-89.6, 30.2], [-88.0, 30.4], [-86.5, 30.4], [-85.0, 29.7], [-84.0, 30.0], [-82.7, 28.0], [-81.8, 26.1],
  [-80.9, 25.2], [-80.1, 25.8], [-80.0, 27.0], [-80.6, 28.5], [-81.3, 30.5], [-81.0, 31.9], [-79.9, 32.7], [-78.5, 33.9], [-77.0, 34.7], [-75.5, 35.3], [-75.9, 36.9],
  [-76.0, 38.0], [-75.1, 38.8], [-74.0, 40.5], [-72.0, 41.0], [-70.7, 41.5], [-70.0, 41.8], [-70.6, 42.6], [-70.7, 43.1], [-69.0, 44.0], [-67.0, 44.8], [-67.8, 47.1],
  [-69.2, 47.4], [-71.5, 45.0], [-74.9, 45.0], [-76.8, 43.6], [-79.0, 43.3], [-79.2, 42.6], [-82.5, 41.7], [-83.5, 41.7], [-82.4, 43.0], [-82.5, 45.3], [-84.5, 46.5],
  [-88.0, 48.0], [-89.6, 48.0], [-95.2, 49.0], [-123.3, 49.0]];
export const MAPW = 2048, MAPH = 1280;
export const mapXY = (lon: number, lat: number): [number, number] => [((lon + 126) / 60) * MAPW, ((50.5 - lat) / 27) * MAPH];
export const LA: [number, number] = [-118.2, 34.05], JAX: [number, number] = [-81.66, 30.33];
export const carte = (g: G) => {
  g.fillStyle = "#7ec4dc"; g.fillRect(0, 0, MAPW, MAPH);
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(255,255,255,0.3)"; g.lineWidth = 3; g.beginPath(); const y = 30 + i * 33; for (let x = 0; x < MAPW; x += 40) g.lineTo(x, y + 6 * Math.sin(x * 0.02 + i)); g.stroke(); }
  g.beginPath(); USA.forEach(([lo, la], i) => { const [x, y] = mapXY(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
  g.fillStyle = "#f2e2b4"; g.fill(); g.lineWidth = 14; g.strokeStyle = INK2; g.lineJoin = "round"; g.stroke();
  g.save(); g.clip(); const r = R(4);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(140,110,60,${0.05 + 0.06 * r()})`; g.fillRect(r() * MAPW, r() * MAPH, 3 + 6 * r(), 3 + 6 * r()); }
  g.strokeStyle = "rgba(120,90,50,0.35)"; g.lineWidth = 4; g.setLineDash([16, 12]);
  for (const lo of [-120, -114, -109, -104, -97, -94, -90, -85]) { g.beginPath(); const [x0, y0] = mapXY(lo, 50), [x1, y1] = mapXY(lo + 1.5, 25); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  for (const la of [45, 41, 37, 33]) { g.beginPath(); const [x0, y0] = mapXY(-126, la), [x1, y1] = mapXY(-66, la + 0.6); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.restore();
  // la Californie et la Floride en couleur
  for (const [lo, la, rad, col] of [[-119.5, 37, 150, "rgba(255,170,90,0.35)"], [-82, 29, 120, "rgba(90,200,150,0.35)"]] as [number, number, number, string][]) { const [x, y] = mapXY(lo, la); g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
  const [lx, ly] = mapXY(...LA), [jx, jy] = mapXY(...JAX);
  inked(g, "CALIFORNIE", lx + 60, ly + 120, 64, "#fbf3df", INK2, 0.2);
  inked(g, "FLORIDE", jx - 80, jy + 150, 64, "#fbf3df", INK2, 0.2);
  for (const [x, y] of [[lx, ly], [jx, jy]]) { g.fillStyle = PIZRED; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = INK2; g.stroke(); }
  g.lineWidth = 10; g.strokeStyle = "#3a2a1a"; g.strokeRect(5, 5, MAPW - 10, MAPH - 10);
};
/** panneau d'autoroute « ROAD TRIP » (1024 x 420) */
export const roadtrip = (g: G) => {
  g.clearRect(0, 0, 1024, 420);
  g.fillStyle = "#1f7a4a"; rr(g, 10, 10, 1004, 400, 40); g.fill(); g.lineWidth = 16; g.strokeStyle = INK2; g.stroke();
  g.strokeStyle = "#f4f1e8"; g.lineWidth = 10; rr(g, 34, 34, 956, 352, 26); g.stroke();
  inked(g, "ROAD TRIP", 512, 170, 150, "#f4f1e8", INK2, 0);
  inked(g, "← ÉTATS-UNIS  →", 512, 310, 64, "#f4f1e8", INK2, 0, 800);
};
/** bulle de pensée : Laszlo au petit-déjeuner, une part froide à la main (1024 x 1024) */
export const reveDej = (g: G) => {
  g.clearRect(0, 0, 1024, 1024);
  const bub = (x: number, y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); };
  g.fillStyle = "#fbf8ee"; g.strokeStyle = INK2; g.lineWidth = 16;
  bub(150, 930, 34, 30); bub(240, 840, 52, 46);
  g.beginPath(); const lobes = 11; for (let i = 0; i <= lobes; i++) { const a = (i / lobes) * Math.PI * 2, x = 560 + Math.cos(a) * 400, y = 440 + Math.sin(a) * 330; const a2 = ((i + 0.5) / lobes) * Math.PI * 2; g[i ? "quadraticCurveTo" : "moveTo"](...(i ? [560 + Math.cos(a2) * 470, 440 + Math.sin(a2) * 400, x, y] : [x, y]) as [number, number, number, number]); } g.closePath(); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.ellipse(560, 440, 380, 300, 0, 0, 7); g.clip();
  g.fillStyle = "#ffe9a8"; g.fillRect(150, 120, 820, 660);
  g.fillStyle = "#ffd04a"; g.beginPath(); g.arc(820, 240, 70, 0, 7); g.fill();
  g.fillStyle = "#b07a4a"; g.fillRect(150, 620, 820, 200);
  g.save(); g.translate(330, 150); g.scale(0.62, 0.62); drawChar(new Pen(g), LASZLO, { expr: "grin", seed: 4, item: ["slice", 0] }); g.restore();
  g.fillStyle = "#f4f1e8"; g.strokeStyle = INK2; g.lineWidth = 10; g.fillRect(680, 540, 110, 100); g.strokeRect(680, 540, 110, 100); g.beginPath(); g.arc(800, 590, 30, -1.2, 1.2); g.stroke();
  g.strokeStyle = "rgba(90,60,40,0.5)"; g.lineWidth = 6; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(710 + i * 40, 520); g.bezierCurveTo(690 + i * 40, 490, 730 + i * 40, 470, 710 + i * 40, 440); g.stroke(); }
  inked(g, "LE LENDEMAIN", 560, 200, 60, PIZRED, INK2, 0.14);
  g.restore();
};
/** page de calendrier (512 x 640) : mois + jour */
export const calPage = (month: string, day: string, col = PIZRED) => (g: G) => {
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 512, 640); g.fillStyle = col; g.fillRect(0, 0, 512, 170);
  inked(g, month, 256, 92, 70, "#ffffff", INK2, 0, 900);
  inked(g, day, 256, 410, 280, INK2, INK2, 0, 900);
  g.strokeStyle = INK2; g.lineWidth = 12; g.strokeRect(6, 6, 500, 628);
  for (let i = 0; i < 6; i++) { g.fillStyle = "#3a3440"; g.beginPath(); g.arc(70 + i * 74, 20, 10, 0, 7); g.fill(); }
};
/** tas de pièces (texture répétée, 512 x 512) */
export const heap = (g: G) => {
  g.fillStyle = "#c98a1e"; g.fillRect(0, 0, 512, 512); const r = R(8);
  for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512, rad = 18 + 14 * r(), sq = 0.45 + 0.5 * r();
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { g.fillStyle = "#8a5a10"; g.beginPath(); g.ellipse(x + ox, y + oy + 4, rad, rad * sq, 0, 0, 7); g.fill();
      g.fillStyle = r() < 0.5 ? "#f2b632" : "#ffd25a"; g.beginPath(); g.ellipse(x + ox, y + oy, rad, rad * sq, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(120,70,10,0.6)"; g.lineWidth = 2; g.beginPath(); g.ellipse(x + ox, y + oy, rad * 0.75, rad * sq * 0.75, 0, 0, 7); g.stroke(); } }
};
/** enseigne au néon « OPEN 24/7 » (1024 x 300), fond transparent */
export const neon = (g: G) => {
  g.clearRect(0, 0, 1024, 300); g.save(); g.shadowColor = "#ff3a6a"; g.shadowBlur = 30;
  inked(g, "OPEN 24/7", 512, 150, 170, "#ff8aa8", "#ff3a6a", 0.08); g.restore();
};
/** rayons de la supérette : produits colorés (512 x 512, répété) */
export const shelfTex = (g: G) => {
  g.fillStyle = "#e8ecf0"; g.fillRect(0, 0, 512, 512); const r = R(21), cols = ["#e2453c", "#3a7ad8", "#f2c230", "#3fa07a", "#ff8a3a", "#7a5ac9", "#f4f1e8"];
  for (let s = 0; s < 4; s++) { const y0 = s * 128; g.fillStyle = "#9aa2ae"; g.fillRect(0, y0 + 116, 512, 12);
    let x = 4; while (x < 508) { const w = 24 + 30 * r(), h = 50 + 56 * r(); g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y0 + 116 - h, w - 4, h); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(x + 4, y0 + 116 - h + 8, w - 12, 8); x += w; } }
};
/** affiche de la chambre de Jeremy (512 x 720) : une guitare électrique sur fond étoilé */
export const poster = (g: G) => {
  g.fillStyle = "#2a2a6a"; g.fillRect(0, 0, 512, 720); const r = R(2); g.fillStyle = "#ffffff"; for (let i = 0; i < 80; i++) g.fillRect(r() * 512, r() * 720, 3, 3);
  g.fillStyle = "#ff8a3a"; g.beginPath(); g.ellipse(256, 470, 120, 140, 0.3, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = INK2; g.stroke();
  g.fillStyle = "#3a2a1a"; g.save(); g.translate(256, 470); g.rotate(0.3); g.fillRect(-14, -360, 28, 300); g.restore();
  inked(g, "ROCK", 256, 110, 110, "#ffd25a", INK2, 0.14);
  g.strokeStyle = "#f4f1e8"; g.lineWidth = 14; g.strokeRect(7, 7, 498, 706);
};

/** sergé de laine gris moyen (moyenne 50 %), motif répétable 512 x 512 */
export const tissu = (g: G) => {
  const W = 512; g.fillStyle = "#808080"; g.fillRect(0, 0, W, W); const r = R(17);
  for (let k = -W; k < W * 2; k += 6) { g.strokeStyle = k % 12 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.2)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(k, 0); g.lineTo(k + W, W); g.stroke(); }
  for (let i = 0; i < 9000; i++) { const x = r() * W, y = r() * W; g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.08 + 0.1 * r()})` : `rgba(255,255,255,${0.08 + 0.1 * r()})`; g.fillRect(x, y, 1 + 3 * r(), 1); }
  for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * W, l = 6 + 14 * r(); g.strokeStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},0.18)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * (r() - 0.5)); g.stroke(); }
};

/** registre des dessins exportables vers Adobe (nom -> taille et dessin) */
export const ART: Record<string, { size: [number, number]; draw: (g: G) => void }> = {
  forum: { size: [1600, 1000], draw: forum },
  prix: { size: [1024, 512], draw: prix },
  ticket: { size: [768, 1024], draw: ticket },
  photo: { size: [1024, 800], draw: photo },
  carte: { size: [2048, 1280], draw: carte },
  roadtrip: { size: [1024, 420], draw: roadtrip },
  reveDej: { size: [1024, 1024], draw: reveDej },
  tissu: { size: [512, 512], draw: tissu },
};
