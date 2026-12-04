// Enseignes et logos redessinés à notre façon (cartoon, encre) pour « Les frères McDonald » : lettres de l'enseigne
// des années 40, doubles arches jaunes, panneau « THE BIG M » de 1961, néon moderne « BIG M ».
// Dessins originaux, pas des copies des fichiers officiels ; usage informatif dans une histoire vraie.
type G = CanvasRenderingContext2D;
export const LOGO_INK = "#1a1014";
export const KETCHUP = "#d8282e", MUSTARD = "#ffc21f", CREAM = "#fbf3df", MINT = "#8fd6c2";

const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
/** texte avec contour encré épais (dessin d'enseigne) */
const inked = (g: G, t: string, x: number, y: number, px: number, fill: string, ol = LOGO_INK, olw = 0.16, weight = 900) => {
  g.font = `${weight} ${Math.round(px)}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = px * olw; g.strokeStyle = ol; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y);
};

/** les lettres de l'enseigne du toit, une par case (256 x 320), rangées sur une bande : on découpe les UV par lettre */
export const SIGN_LETTERS = ["M", "c", "D", "O", "N", "A", "L", "D", "'", "S"];
export const signLetters = (g: G, lit = 0) => {
  const n = SIGN_LETTERS.length;
  g.clearRect(0, 0, 256 * n, 320);
  SIGN_LETTERS.forEach((ch, i) => {
    const x = i * 256 + 128;
    if (ch === "'") { inked(g, "'", x, 150, 230, KETCHUP, "#ffffff", 0.12); return; }
    const px = ch === "c" ? 180 : 250;
    g.save(); g.shadowColor = lit ? "rgba(255,240,200,0.9)" : "rgba(0,0,0,0)"; g.shadowBlur = 30 * lit;
    inked(g, ch, x, ch === "c" ? 190 : 168, px, KETCHUP, "#fdf8ea", 0.2);
    g.restore();
    g.font = `900 ${px}px Montserrat, sans-serif`; g.lineWidth = 6; g.strokeStyle = LOGO_INK; g.strokeText(ch, x, ch === "c" ? 190 : 168);
  });
};

/** doubles arches jaunes (le « M » des années 60) dans une boîte w x h, origine en haut à gauche */
export const arches = (g: G, x: number, y: number, w: number, h: number, col = MUSTARD, ink = true) => {
  const t = w * 0.13;
  const arch = (x0: number, x1: number) => {
    g.beginPath(); g.moveTo(x0, y + h);
    g.bezierCurveTo(x0, y + h * 0.15, x0 + (x1 - x0) * 0.2, y, (x0 + x1) / 2, y);
    g.bezierCurveTo(x1 - (x1 - x0) * 0.2, y, x1, y + h * 0.15, x1, y + h);
  };
  g.lineCap = "butt";
  for (const pass of ink ? [0, 1] : [1]) {
    g.strokeStyle = pass ? col : LOGO_INK; g.lineWidth = pass ? t : t + w * 0.05;
    arch(x + t / 2, x + w / 2 + t * 0.05); g.stroke();
    arch(x + w / 2 - t * 0.05, x + w - t / 2); g.stroke();
  }
};

/** enseigne de 1961 « THE BIG M » (panneau rouge, lettres crème et moutarde), 1024 x 512 */
export const bigMSign = (g: G, lit = 0) => {
  g.clearRect(0, 0, 1024, 512);
  rr(g, 20, 40, 984, 432, 60); g.fillStyle = KETCHUP; g.fill(); g.lineWidth = 22; g.strokeStyle = LOGO_INK; g.stroke();
  rr(g, 52, 72, 920, 368, 40); g.lineWidth = 10; g.strokeStyle = CREAM; g.stroke();
  for (let i = 0; i < 22; i++) { // ampoules du cadre
    const a = i / 22, x = 80 + 864 * a;
    for (const yy of [92, 420]) { g.fillStyle = lit ? "#fff6c8" : "#f2e3b4"; g.beginPath(); g.arc(x, yy, 9, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = LOGO_INK; g.stroke(); }
  }
  inked(g, "THE", 512, 160, 92, CREAM, LOGO_INK, 0.14);
  inked(g, "BIG M", 512, 305, 210, MUSTARD, LOGO_INK, 0.13);
};

/** l'enseigne moderne « BIG M » en tubes néon (notre lettrage), 1024 x 384 ; k = allumage 0..1 */
export const bigMNeon = (g: G, k = 1) => {
  g.clearRect(0, 0, 1024, 384);
  rr(g, 24, 24, 976, 336, 40); g.fillStyle = "#16131c"; g.fill(); g.lineWidth = 16; g.strokeStyle = LOGO_INK; g.stroke();
  g.font = `900 230px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  const glow = (col: string, blur: number, a: number) => { g.save(); g.globalAlpha = a; g.shadowColor = col; g.shadowBlur = blur; g.strokeStyle = col; g.lineWidth = 16; g.strokeText("BIG M", 512, 200); g.restore(); };
  if (k > 0) { glow("#ff9a2e", 60, k); glow("#ffd86a", 24, k); }
  g.lineWidth = 12; g.strokeStyle = k > 0 ? `rgb(255,${Math.round(200 + 50 * k)},${Math.round(120 + 110 * k)})` : "#6a5a50"; g.strokeText("BIG M", 512, 200);
  g.lineWidth = 4; g.strokeStyle = k > 0 ? "#fffbe8" : "#8a7a70"; g.strokeText("BIG M", 512, 200);
};

/** enseigne du McDonald's de Kroc (1961) : arches + nom sur bandeau, 1024 x 640 */
export const krocSign = (g: G, lit = 0) => {
  g.clearRect(0, 0, 1024, 640);
  arches(g, 192, 20, 640, 380, lit ? "#ffd84a" : "#e8b52a");
  rr(g, 40, 380, 944, 220, 30); g.fillStyle = KETCHUP; g.fill(); g.lineWidth = 18; g.strokeStyle = LOGO_INK; g.stroke();
  inked(g, "McDONALD'S", 512, 492, 150, "#fffbe8", LOGO_INK, 0.12);
};

/** petite pancarte de prix « 15 ¢ » (512 x 512) */
export const priceTag = (g: G) => {
  g.clearRect(0, 0, 512, 512);
  g.save(); g.translate(256, 256); g.rotate(-0.08);
  g.beginPath(); for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 210 : 245; g.lineTo(r * Math.cos(a), r * Math.sin(a)); } g.closePath();
  g.fillStyle = MUSTARD; g.fill(); g.lineWidth = 16; g.strokeStyle = LOGO_INK; g.stroke();
  inked(g, "15¢", 0, 10, 190, KETCHUP, LOGO_INK, 0.1);
  inked(g, "HAMBURGER", 0, -128, 46, LOGO_INK, MUSTARD, 0);
  g.restore();
};
