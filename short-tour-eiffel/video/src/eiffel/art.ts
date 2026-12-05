// Dessins 2D du short « L'homme qui a vendu la tour Eiffel » (canevas, notre propre dessin, aucun document d'époque) :
// la une du journal (titre fictif), le faux papier à en-tête du ministère et son sceau, le plan de démontage « top
// secret », le contrat de vente, les billets (francs et faux dollars), la fiche d'écrou d'Alcatraz, les enseignes, les
// bulles de pensée de Poisson, le tampon « VRAI ! », l'horloge, le cadran de la balance, la texture de tissu des
// costumes. Les dessins listés dans ART sont exportés en PNG (composition « Sheet »), retouchés dans Adobe, puis
// relus depuis public/adobe/ (images.ts) ; le dessin canevas reste le repli.
import { Pen, INK } from "./toon";
import { drawChar, LUSTIG_PRISON, GUICHET } from "./cast";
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

/** gravure de la tour (traits fins), pour le journal, le plan et la bulle de Poisson ; base au point (x, y), hauteur h */
export const towerOutline = (g: G, x: number, y: number, h: number, col: string, lw: number, lattice = true) => {
  const half = (t: number) => h * (0.36 * Math.pow(1 - t, 2.1) + 0.022); // demi-largeur à la hauteur t (0 = sol)
  const P = (s: number, t: number): [number, number] => [x + s * half(t), y - t * h];
  g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "round"; g.lineCap = "round";
  for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = (i / 40) * 0.93; const [px, py] = P(s, t); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
  // arche du premier étage
  g.beginPath(); g.moveTo(...P(-0.82, 0)); g.quadraticCurveTo(x, y - h * 0.2, ...P(0.82, 0)); g.stroke();
  for (const t of [0.19, 0.4, 0.86]) { const [ax, ay] = P(-1.25, t), [bx] = P(1.25, t); g.lineWidth = lw * 1.6; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, ay); g.stroke(); g.lineWidth = lw; }
  if (lattice) { // treillis en croix le long de chaque pied (bord extérieur / bord intérieur)
    g.lineWidth = lw * 0.7;
    for (const s of [-1, 1]) {
      g.beginPath(); for (let i = 0; i <= 30; i++) { const t = (i / 30) * 0.86; const [px, py] = P(s * 0.62, t); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke();
      for (let i = 0; i < 24; i++) { const t0 = (i / 24) * 0.86, t1 = ((i + 1) / 24) * 0.86;
        g.beginPath(); g.moveTo(...P(s, t0)); g.lineTo(...P(s * 0.62, t1)); g.moveTo(...P(s * 0.62, t0)); g.lineTo(...P(s, t1)); g.stroke(); }
    }
    g.lineWidth = lw;
  }
  g.beginPath(); g.moveTo(...P(0, 0.93)); g.lineTo(x, y - h); g.stroke(); // antenne
};

// ---------- la une du journal (titre fictif) : 1024 x 1400 ----------
export const journal = (g: G) => {
  const W = 1024, H = 1400; paper(g, W, H, "#efe6cc", 3);
  serif(g, "LE PETIT QUOTIDIEN", W / 2, 96, 84, INK2, 700);
  g.fillStyle = INK2; g.fillRect(40, 160, W - 80, 5); g.fillRect(40, 214, W - 80, 2);
  serif(g, "PARIS — 1925", 60, 188, 26, INK2, 700, "left"); serif(g, "Quinze centimes", W - 60, 188, 26, INK2, 400, "right", true);
  serif(g, "LA TOUR EIFFEL", W / 2, 300, 108, INK2, 700);
  serif(g, "COÛTE UNE FORTUNE", W / 2, 410, 84, RED, 700);
  serif(g, "à entretenir !", W / 2, 494, 60, INK2, 400, "center", true);
  g.fillRect(40, 546, W - 80, 3);
  // gravure : la tour, un échafaudage et un peintre, la ville en bas
  g.save(); g.beginPath(); g.rect(60, 576, 520, 600); g.clip();
  g.fillStyle = "#e4d8b8"; g.fillRect(60, 576, 520, 600);
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(26,16,20,0.08)"; g.fillRect(60, 576 + i * 10, 520, 2); }
  towerOutline(g, 320, 1150, 540, INK2, 3.2);
  g.fillStyle = INK2; for (let i = 0; i < 9; i++) g.fillRect(70 + i * 58, 1110 - (i % 3) * 18, 44, 70 + (i % 3) * 18);
  g.restore(); g.lineWidth = 4; g.strokeStyle = INK2; g.strokeRect(60, 576, 520, 600);
  serif(g, "Rouille, peinture, réparations :", 320, 1210, 26, INK2, 400, "center", true);
  serif(g, "la Ville s'inquiète.", 320, 1244, 26, INK2, 400, "center", true);
  textLines(g, 610, 590, 360, 34, 18, 11);
  g.fillRect(40, 1290, W - 80, 2); textLines(g, 60, 1310, W - 120, 4, 18, 12);
  g.lineWidth = 6; g.strokeStyle = "rgba(90,60,30,0.35)"; g.strokeRect(3, 3, W - 6, H - 6);
};

// ---------- faux papier à en-tête : 1024 x 1400 (le sceau est un calque à part) ----------
export const entete = (g: G) => {
  const W = 1024, H = 1400; paper(g, W, H, "#f7f1e2", 5);
  serif(g, "RÉPUBLIQUE FRANÇAISE", W / 2, 90, 34, INK2, 700);
  g.fillStyle = "#2a4a9a"; g.fillRect(W / 2 - 90, 122, 60, 8); g.fillStyle = "#f6f3ea"; g.fillRect(W / 2 - 30, 122, 60, 8); g.fillStyle = "#d42f2f"; g.fillRect(W / 2 + 30, 122, 60, 8);
  serif(g, "MINISTÈRE DES POSTES", W / 2, 196, 60, BLUE, 700);
  serif(g, "ET TÉLÉGRAPHES", W / 2, 262, 60, BLUE, 700);
  g.fillStyle = BLUE; g.fillRect(140, 306, W - 280, 3);
  serif(g, "Le Directeur général adjoint", W - 80, 360, 30, INK2, 400, "right", true);
  serif(g, "Paris, le 1925", W - 80, 400, 26, INK2, 400, "right", true);
  serif(g, "Objet : démolition de la tour Eiffel", 80, 480, 34, INK2, 700, "left");
  serif(g, "Strictement confidentiel", 80, 524, 30, RED, 700, "left", true);
  serif(g, "Monsieur,", 80, 600, 30, INK2, 400, "left", true);
  textLines(g, 80, 640, W - 160, 22, 26, 21, "rgba(26,16,20,0.38)", 8);
  serif(g, "Le Directeur général adjoint", W - 120, 1240, 28, INK2, 400, "right", true);
  g.strokeStyle = "#1f2a5a"; g.lineWidth = 4; g.beginPath(); g.moveTo(640, 1300); g.bezierCurveTo(700, 1250, 720, 1330, 780, 1280); g.bezierCurveTo(820, 1250, 840, 1320, 900, 1290); g.stroke();
};
/** sceau rond rouge du ministère (512 x 512, transparent) */
export const sceau = (g: G) => {
  g.clearRect(0, 0, 512, 512); const col = "rgba(196,30,40,0.92)";
  g.strokeStyle = col; g.lineWidth = 18; g.beginPath(); g.arc(256, 256, 220, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 180, 0, 7); g.stroke();
  g.fillStyle = col; g.font = "900 40px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const ring = "MINISTÈRE DES POSTES ★ ET TÉLÉGRAPHES ★ ";
  for (let i = 0; i < ring.length; i++) { const a = -Math.PI / 2 + (i / ring.length) * Math.PI * 2; g.save(); g.translate(256 + 200 * Math.cos(a), 256 + 200 * Math.sin(a)); g.rotate(a + Math.PI / 2); g.font = "800 30px Montserrat, sans-serif"; g.fillText(ring[i], 0, 0); g.restore(); }
  g.font = "900 64px Montserrat, sans-serif"; g.fillText("P.T.T.", 256, 236); g.font = "800 34px Montserrat, sans-serif"; g.fillText("PARIS", 256, 300);
  g.globalCompositeOperation = "destination-out"; const r = R(9);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + 0.6 * r()})`; g.beginPath(); g.arc(r() * 512, r() * 512, 0.6 + 3 * r(), 0, 7); g.fill(); }
  g.globalCompositeOperation = "source-over";
};

// ---------- plan de démontage : 1400 x 1024 ----------
export const plan = (g: G) => {
  const W = 1400, H = 1024; g.fillStyle = "#1f4a86"; g.fillRect(0, 0, W, H);
  const r = R(4); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * r()})`; g.fillRect(r() * W, r() * H, 1 + 3 * r(), 1 + 3 * r()); }
  g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.lineWidth = 6; g.strokeStyle = "rgba(240,246,255,0.9)"; g.strokeRect(24, 24, W - 48, H - 48);
  towerOutline(g, 440, 930, 820, "rgba(240,246,255,0.95)", 3.4);
  // pointillés de découpe + ciseaux
  g.setLineDash([18, 12]); g.strokeStyle = "#ffd23a"; g.lineWidth = 5;
  for (const y of [770, 600, 380]) { g.beginPath(); g.moveTo(140, y); g.lineTo(740, y); g.stroke(); }
  g.setLineDash([]);
  // cote 300 m
  g.strokeStyle = "rgba(240,246,255,0.9)"; g.lineWidth = 3; g.beginPath(); g.moveTo(820, 930); g.lineTo(820, 110); g.stroke();
  for (const y of [930, 110]) { g.beginPath(); g.moveTo(800, y); g.lineTo(840, y); g.stroke(); }
  inked(g, "300 m", 870, 520, 48, "#f0f6ff", INK2, 0, 900, "left");
  // cartouche
  g.lineWidth = 4; g.strokeRect(930, 700, 420, 280); g.beginPath(); g.moveTo(930, 790); g.lineTo(1350, 790); g.stroke();
  inked(g, "TOUR EIFFEL", 1140, 748, 50, "#f0f6ff", INK2, 0);
  inked(g, "PLAN DE DÉMONTAGE", 1140, 830, 34, "#f0f6ff", INK2, 0, 800);
  inked(g, "FER : 7 000 t", 1140, 900, 46, "#ffd23a", INK2, 0);
  // tampon TOP SECRET
  g.save(); g.translate(1110, 330); g.rotate(-0.16);
  g.lineWidth = 12; g.strokeStyle = "#ff4a4a"; rr(g, -240, -80, 480, 160, 14); g.stroke();
  g.fillStyle = "#ff4a4a"; g.font = "900 92px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TOP SECRET", 0, 6);
  g.restore();
};

// ---------- contrat de vente : 1024 x 1400 (la signature est un calque à part) ----------
export const contrat = (g: G) => {
  const W = 1024, H = 1400; paper(g, W, H, "#f7f1e2", 8);
  g.lineWidth = 10; g.strokeStyle = "#8a6a2a"; g.strokeRect(30, 30, W - 60, H - 60); g.lineWidth = 3; g.strokeRect(48, 48, W - 96, H - 96);
  serif(g, "CONTRAT DE VENTE", W / 2, 150, 76, INK2, 700);
  g.fillStyle = INK2; g.fillRect(200, 200, W - 400, 3);
  serif(g, "Objet : la tour Eiffel", 100, 290, 44, INK2, 700, "left");
  serif(g, "(ferraille, environ 7 000 tonnes)", 100, 344, 34, INK2, 400, "left", true);
  serif(g, "Acquéreur : M. André Poisson", 100, 430, 40, INK2, 700, "left");
  textLines(g, 100, 500, W - 200, 18, 30, 33, "rgba(26,16,20,0.36)", 9);
  serif(g, "Lu et approuvé,", 600, 1100, 34, INK2, 400, "left", true);
  g.fillStyle = INK2; g.fillRect(600, 1250, 320, 3);
};
/** signature de Poisson (1024 x 256, transparent), révélée de gauche à droite */
export const signature = (g: G) => {
  g.clearRect(0, 0, 1024, 256); g.strokeStyle = "#1f2a6a"; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(60, 180); g.bezierCurveTo(90, 40, 150, 40, 140, 170); g.bezierCurveTo(170, 90, 230, 110, 230, 160);
  g.bezierCurveTo(260, 120, 300, 130, 310, 160); g.bezierCurveTo(340, 110, 380, 130, 400, 170); g.bezierCurveTo(430, 100, 470, 120, 500, 160);
  g.bezierCurveTo(540, 120, 580, 140, 620, 150); g.bezierCurveTo(720, 170, 820, 120, 960, 110); g.stroke();
};

// ---------- billets ----------
/** billet de cent francs (dessin libre, 1024 x 512) */
export const billet = (g: G) => {
  const W = 1024, H = 512; g.fillStyle = "#c9b7d8"; g.fillRect(0, 0, W, H);
  const r = R(6); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,60,120,${0.05 + 0.08 * r()})`; g.fillRect(r() * W, r() * H, 2 + 8 * r(), 1 + 2 * r()); }
  g.lineWidth = 16; g.strokeStyle = "#5a3f7a"; g.strokeRect(14, 14, W - 28, H - 28);
  g.lineWidth = 4; for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(90,60,120,0.35)`; g.beginPath(); g.ellipse(W / 2, H / 2, 160 + i * 8, 90 + i * 4, 0, 0, 7); g.stroke(); }
  g.fillStyle = "#efe4f4"; g.beginPath(); g.ellipse(W / 2, H / 2, 150, 150, 0, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = "#5a3f7a"; g.stroke();
  inked(g, "100", W / 2, H / 2, 140, "#5a3f7a", INK2, 0);
  for (const x of [130, W - 130]) inked(g, "100", x, 110, 70, "#5a3f7a", INK2, 0);
  serif(g, "CENT FRANCS", W / 2, 440, 50, "#3a2a5a", 700);
};
/** faux billet de cent dollars (1024 x 440), tampon « FAUX » */
export const faux = (g: G) => {
  const W = 1024, H = 440; g.fillStyle = "#cfdcc4"; g.fillRect(0, 0, W, H);
  const r = R(7); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(40,80,50,${0.05 + 0.08 * r()})`; g.fillRect(r() * W, r() * H, 2 + 8 * r(), 1 + 2 * r()); }
  g.lineWidth = 16; g.strokeStyle = "#2f5a3a"; g.strokeRect(14, 14, W - 28, H - 28);
  g.fillStyle = "#e8eedf"; g.beginPath(); g.ellipse(W / 2, H / 2, 130, 150, 0, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = "#2f5a3a"; g.stroke();
  g.fillStyle = "#4a6a52"; g.beginPath(); g.ellipse(W / 2, H / 2 + 20, 70, 90, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(W / 2, H / 2 - 70, 50, 55, 0, 0, 7); g.fill();
  for (const [x, y] of [[110, 90], [W - 110, 90], [110, H - 90], [W - 110, H - 90]]) inked(g, "100", x, y, 64, "#2f5a3a", INK2, 0);
  serif(g, "ONE HUNDRED DOLLARS", W / 2, 50, 34, "#2f5a3a", 700);
  g.save(); g.translate(W / 2 + 40, H / 2 + 10); g.rotate(-0.2); g.lineWidth = 14; g.strokeStyle = "rgba(210,30,40,0.92)"; rr(g, -210, -70, 420, 140, 14); g.stroke();
  g.fillStyle = "rgba(210,30,40,0.92)"; g.font = "900 104px Montserrat, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FAUX", 0, 6); g.restore();
};

// ---------- fiche d'écrou d'Alcatraz : 1024 x 1300 ----------
export const fiche = (g: G) => {
  const W = 1024, H = 1300; paper(g, W, H, "#ece4cf", 12);
  g.lineWidth = 6; g.strokeStyle = INK2; g.strokeRect(30, 30, W - 60, H - 60);
  serif(g, "U.S. PENITENTIARY", W / 2, 100, 54, INK2, 700); serif(g, "ALCATRAZ ISLAND", W / 2, 160, 44, INK2, 700);
  g.fillRect(60, 200, W - 120, 3);
  // photo d'identité : Lustig détenu devant la toise
  g.save(); g.beginPath(); g.rect(212, 240, 600, 640); g.clip();
  g.fillStyle = "#c9c6bc"; g.fillRect(212, 240, 600, 640);
  g.fillStyle = "rgba(26,16,20,0.5)"; for (let y = 280; y < 880; y += 60) g.fillRect(212, y, 600, 3);
  g.save(); g.translate(240, 210); g.scale(0.92, 0.92); drawChar(new Pen(g), LUSTIG_PRISON, { expr: "stern", seed: 7 }); g.restore();
  g.restore(); g.lineWidth = 5; g.strokeRect(212, 240, 600, 640);
  // ardoise du numéro
  g.fillStyle = "#26302c"; g.fillRect(372, 800, 280, 120); g.lineWidth = 6; g.strokeStyle = "#7a4e2c"; g.strokeRect(372, 800, 280, 120);
  inked(g, "300", 512, 862, 86, "#f4f2ea", INK2, 0);
  serif(g, "NOM : LUSTIG, Victor", 80, 1000, 44, INK2, 700, "left");
  serif(g, "MOTIF : FAUSSE MONNAIE", 80, 1070, 44, RED, 700, "left");
  serif(g, "PEINE : 20 ANS", 80, 1140, 44, INK2, 700, "left");
  textLines(g, 80, 1190, W - 160, 3, 22, 41);
};

// ---------- enseignes ----------
/** écriteau en bois « VENDUE ! » (1024 x 400) */
export const vendue = (g: G) => {
  const W = 1024, H = 400; g.clearRect(0, 0, W, H);
  g.save(); rr(g, 20, 20, W - 40, H - 40, 26); g.clip();
  g.fillStyle = "#c8995a"; g.fillRect(0, 0, W, H); const r = R(3);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(90,50,20,${0.15 + 0.2 * r()})`; g.lineWidth = 2 + 3 * r(); g.beginPath(); const y = r() * H; g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 10 * r(), W * 0.6, y - 10 * r(), W, y + 6 * r()); g.stroke(); }
  g.fillStyle = "rgba(90,50,20,0.35)"; g.fillRect(0, H / 2 - 3, W, 6);
  g.restore(); rr(g, 20, 20, W - 40, H - 40, 26); g.lineWidth = 16; g.strokeStyle = INK2; g.stroke();
  inked(g, "VENDUE !", W / 2, H / 2 + 8, 168, "#e0323e", INK2, 0.1);
  for (const [x, y] of [[70, 70], [W - 70, 70], [70, H - 70], [W - 70, H - 70]]) { g.fillStyle = "#6a6a72"; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = INK2; g.stroke(); }
};
/** enseigne dorée « HÔTEL DE CRILLON » (1400 x 240) */
export const crillon = (g: G) => {
  const W = 1400, H = 240; g.fillStyle = "#1c1a22"; g.fillRect(0, 0, W, H);
  g.lineWidth = 10; g.strokeStyle = GOLD; g.strokeRect(14, 14, W - 28, H - 28);
  const gr = g.createLinearGradient(0, 40, 0, 200); gr.addColorStop(0, "#fff0b0"); gr.addColorStop(0.5, "#e8c45a"); gr.addColorStop(1, "#a8802a");
  g.font = `700 120px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = gr; g.fillText("HÔTEL DE CRILLON", W / 2, H / 2 + 6);
};
/** store de café (1024 x 256) */
export const cafe = (g: G) => {
  const W = 1024, H = 256; for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f4efe2" : "#b8323a"; g.fillRect(i * 64, 0, 64, H); }
  g.fillStyle = "#1c1a22"; g.fillRect(140, 60, W - 280, 130); g.lineWidth = 6; g.strokeStyle = GOLD; g.strokeRect(146, 66, W - 292, 118);
  inked(g, "CAFÉ DE LA TOUR", W / 2, 126, 74, GOLD, INK2, 0, 900);
};
/** plaque « POLICE » (lanterne bleue, 1024 x 300) */
export const police = (g: G) => {
  const W = 1024, H = 300; g.fillStyle = "#1f3a7a"; rr(g, 10, 10, W - 20, H - 20, 30); g.fill(); g.lineWidth = 14; g.strokeStyle = INK2; g.stroke();
  inked(g, "POLICE", W / 2, H / 2 + 6, 170, "#ffffff", INK2, 0);
};
/** poteau indicateur « AUTRICHE → » (1024 x 300) */
export const autriche = (g: G) => {
  const W = 1024, H = 300; g.clearRect(0, 0, W, H);
  g.beginPath(); g.moveTo(20, 30); g.lineTo(W - 150, 30); g.lineTo(W - 20, H / 2); g.lineTo(W - 150, H - 30); g.lineTo(20, H - 30); g.closePath();
  g.fillStyle = "#f4f1e8"; g.fill(); g.lineWidth = 16; g.strokeStyle = INK2; g.stroke();
  g.lineWidth = 8; g.strokeStyle = BLUE; g.beginPath(); g.moveTo(46, 54); g.lineTo(W - 162, 54); g.lineTo(W - 56, H / 2); g.lineTo(W - 162, H - 54); g.lineTo(46, H - 54); g.closePath(); g.stroke();
  inked(g, "AUTRICHE", 440, H / 2 + 4, 130, BLUE, INK2, 0);
};
/** plaque de rue émaillée (bleu, bord vert), 1024 x 300 */
export const plaqueRue = (g: G, t1: string, t2: string) => {
  const W = 1024, H = 300; g.fillStyle = "#1f3f8a"; rr(g, 10, 10, W - 20, H - 20, 24); g.fill(); g.lineWidth = 14; g.strokeStyle = "#2f7a4a"; g.stroke();
  g.lineWidth = 5; g.strokeStyle = "#f4f1e8"; rr(g, 34, 34, W - 68, H - 68, 16); g.stroke();
  inked(g, t1, W / 2, 110, 54, "#f4f1e8", INK2, 0, 800); inked(g, t2, W / 2, 190, 76, "#f4f1e8", INK2, 0, 900);
};

// ---------- bulles de pensée de Poisson (1024 x 1024, transparentes) ----------
const thought = (g: G, fill = "#fbf7ee") => {
  g.clearRect(0, 0, 1024, 1024);
  const lobes: [number, number, number][] = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; lobes.push([512 + 360 * Math.cos(a), 450 + 290 * Math.sin(a), 110 + 18 * (i % 3)]); }
  const path = () => { g.beginPath(); for (const [x, y, r] of lobes) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.moveTo(512 + 380, 450); g.ellipse(512, 450, 380, 300, 0, 0, 7); };
  g.lineWidth = 22; g.strokeStyle = INK2; path(); g.stroke(); g.fillStyle = fill; path(); g.fill();
  for (const [x, y, r] of [[300, 880, 46], [220, 960, 26]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 10; g.strokeStyle = INK2; g.stroke(); }
};
/** le rêve : la tour couchée sur le camion de Poisson */
export const reveCamion = (g: G) => {
  thought(g);
  g.save(); g.translate(512, 470);
  // camion 1925 (plateau, cabine, roues à rayons)
  g.fillStyle = "#3a6a4a"; g.lineWidth = 8; g.strokeStyle = INK2;
  g.fillRect(-330, 30, 520, 50); g.strokeRect(-330, 30, 520, 50);
  g.beginPath(); g.moveTo(190, 80); g.lineTo(190, -60); g.lineTo(290, -60); g.lineTo(330, 0); g.lineTo(330, 80); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#cfe3f2"; g.fillRect(212, -44, 70, 46); g.strokeRect(212, -44, 70, 46);
  for (const x of [-250, 30, 260]) { g.fillStyle = "#2a2630"; g.beginPath(); g.arc(x, 96, 46, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#c9c4b6"; g.beginPath(); g.arc(x, 96, 16, 0, 7); g.fill(); }
  inked(g, "A. POISSON — FERRAILLE", -70, 56, 30, "#f4f1e8", INK2, 0, 800);
  // la tour couchée sur le plateau
  g.save(); g.translate(-345, 30 - 0.36 * 440 - 12); g.rotate(Math.PI / 2);
  towerOutline(g, 0, 0, 440, "#8a4f2e", 8, true); g.restore();
  g.restore();
  // petits cœurs / étoiles du rêve
  inked(g, "★", 250, 260, 60, "#ffd23a", INK2, 0.12); inked(g, "★", 800, 300, 46, "#ffd23a", INK2, 0.12);
};
/** la bulle du guichet : un fonctionnaire des Postes tend la main */
export const reveGuichet = (g: G) => {
  thought(g, "#f2ead6");
  g.save(); g.beginPath(); g.ellipse(512, 450, 360, 280, 0, 0, 7); g.clip();
  g.fillStyle = "#c8b48a"; g.fillRect(0, 0, 1024, 1024);
  g.save(); g.translate(290, 70); g.scale(0.75, 0.75); drawChar(new Pen(g), GUICHET, { expr: "sneer", palm: 1, seed: 6, look: 0 }); g.restore();
  // comptoir et grille du guichet
  g.fillStyle = "#6a4024"; g.fillRect(100, 630, 824, 300); g.lineWidth = 10; g.strokeStyle = INK2; g.strokeRect(100, 630, 824, 300);
  g.strokeStyle = "#c9a24a"; g.lineWidth = 7; for (let x = 160; x < 900; x += 56) { if (x > 380 && x < 700) continue; g.beginPath(); g.moveTo(x, 120); g.lineTo(x, 630); g.stroke(); }
  g.fillStyle = "#1f3a7a"; g.fillRect(200, 330, 180, 60); g.lineWidth = 6; g.strokeStyle = INK2; g.strokeRect(200, 330, 180, 60); inked(g, "POSTES", 290, 361, 38, "#ffffff", INK2, 0);
  g.restore();
};
/** gros tampon « VRAI ! » (1024 x 512, transparent) */
export const vrai = (g: G) => stamp(g, 1024, 512, "VRAI !", "rgba(214,30,44,0.95)", undefined, -0.14);

// ---------- horloge (512 x 512) et cadran de balance (1024 x 1024) ----------
export const horloge = (g: G) => {
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = "#c9a24a"; g.beginPath(); g.arc(256, 256, 246, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = INK2; g.stroke();
  g.fillStyle = "#fbf7ee"; g.beginPath(); g.arc(256, 256, 214, 0, 7); g.fill(); g.lineWidth = 6; g.stroke();
  const rom = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  rom.forEach((t, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; serif(g, t, 256 + 172 * Math.cos(a), 256 + 172 * Math.sin(a), 40, INK2, 700); });
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.fillStyle = INK2; g.fillRect(256 + 206 * Math.cos(a) - 2, 256 + 206 * Math.sin(a) - 2, 4, 4); }
};
export const cadran = (g: G) => {
  g.clearRect(0, 0, 1024, 1024);
  g.fillStyle = "#e8e2d2"; g.beginPath(); g.arc(512, 512, 490, 0, 7); g.fill(); g.lineWidth = 26; g.strokeStyle = INK2; g.stroke();
  g.lineWidth = 10; g.strokeStyle = "#c9a24a"; g.beginPath(); g.arc(512, 512, 460, 0, 7); g.stroke();
  // graduation 0 -> 8 000 t sur 270°
  for (let i = 0; i <= 80; i++) {
    const a = (-225 + (i / 80) * 270) * (Math.PI / 180), big = i % 10 === 0, r0 = big ? 340 : 380;
    g.strokeStyle = i >= 70 ? RED : INK2; g.lineWidth = big ? 10 : 4; g.beginPath(); g.moveTo(512 + r0 * Math.cos(a), 512 + r0 * Math.sin(a)); g.lineTo(512 + 420 * Math.cos(a), 512 + 420 * Math.sin(a)); g.stroke();
    if (big) inked(g, String(i / 10 * 1000).replace(/(\d)(\d{3})$/, "$1 $2"), 512 + 280 * Math.cos(a), 512 + 280 * Math.sin(a), 44, i >= 70 ? RED : INK2, INK2, 0, 800);
  }
  inked(g, "TONNES", 512, 700, 64, INK2, INK2, 0);
  inked(g, "FERRAILLE", 512, 780, 40, "#8a6a2a", INK2, 0, 800);
};

// ---------- tissu des costumes (retouché dans Adobe, appliqué en lumière douce sur les personnages) ----------
/** sergé de laine gris moyen (moyenne 50 %), motif répétable 512 x 512 */
export const tissu = (g: G) => {
  const W = 512; g.fillStyle = "#808080"; g.fillRect(0, 0, W, W); const r = R(17);
  for (let k = -W; k < W * 2; k += 6) { g.strokeStyle = k % 12 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.2)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(k, 0); g.lineTo(k + W, W); g.stroke(); }
  for (let i = 0; i < 9000; i++) { const x = r() * W, y = r() * W; g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.08 + 0.1 * r()})` : `rgba(255,255,255,${0.08 + 0.1 * r()})`; g.fillRect(x, y, 1 + 3 * r(), 1); }
  for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * W, l = 6 + 14 * r(); g.strokeStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},0.18)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * (r() - 0.5)); g.stroke(); }
};

/** registre des dessins exportables vers Adobe (nom -> taille et dessin) */
export const ART: Record<string, { size: [number, number]; draw: (g: G) => void }> = {
  journal: { size: [1024, 1400], draw: journal },
  entete: { size: [1024, 1400], draw: entete },
  plan: { size: [1400, 1024], draw: plan },
  contrat: { size: [1024, 1400], draw: contrat },
  billet: { size: [1024, 512], draw: billet },
  faux: { size: [1024, 440], draw: faux },
  fiche: { size: [1024, 1300], draw: fiche },
  vendue: { size: [1024, 400], draw: vendue },
  crillon: { size: [1400, 240], draw: crillon },
  cafe: { size: [1024, 256], draw: cafe },
  reveCamion: { size: [1024, 1024], draw: reveCamion },
  reveGuichet: { size: [1024, 1024], draw: reveGuichet },
  tissu: { size: [512, 512], draw: tissu },
};
