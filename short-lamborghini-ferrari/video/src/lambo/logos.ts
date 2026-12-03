// Logos redessinés en cartoon (demande de l'utilisateur) : écusson jaune au cheval cabré, écusson noir et or au taureau.
// Dessins originaux à l'encre, pas des copies des fichiers officiels ; usage informatif dans une histoire vraie.
type G = CanvasRenderingContext2D;
type P = [number, number];
export const LOGO_INK = "#1a1014";
export const F_YELLOW = "#ffd21f", F_GREEN = "#2f9a4a", F_RED = "#d8282e";
export const L_GOLD = "#e2b23c", L_GOLD_D = "#a87a1e", L_BLACK = "#16131a";

const blob = (g: G, pts: P[]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const limb = (g: G, pts: P[], w: number, col: string) => {
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = col; g.lineWidth = w;
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
};
const curveLimb = (g: G, a: P, c: P, b: P, w: number, col: string) => {
  g.lineCap = "round"; g.strokeStyle = col; g.lineWidth = w;
  g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]); g.stroke();
};
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot: number, col: string) => {
  g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, (rot * Math.PI) / 180, 0, Math.PI * 2); g.fill();
};

/** cheval cabré, tourné vers la gauche, dans une boîte 100 x 120 (origine en haut à gauche) */
export const horse = (g: G, x: number, y: number, s: number, col = LOGO_INK) => {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round";
  // queue relevée, en flamme
  blob(g, [[72, 66], [82, 58], [86, 44], [82, 30], [92, 34], [96, 48], [90, 62], [78, 74]]); g.fill();
  // jambes arrière, posées
  ell(g, 60, 82, 8, 10, -10, col);
  curveLimb(g, [60, 80], [53, 94], [57, 109], 8, col);
  curveLimb(g, [70, 78], [75, 94], [70, 109], 7, col);
  blob(g, [[51, 107], [62, 107], [63, 113], [50, 113]]); g.fill();
  blob(g, [[65, 107], [75, 107], [76, 113], [64, 113]]); g.fill();
  // corps en diagonale : croupe, ventre, poitrail
  ell(g, 64, 72, 15, 13, 0, col);
  ell(g, 53, 57, 25, 13, -48, col);
  ell(g, 42, 42, 12, 12, 0, col);
  // encolure arquée + crinière lisse
  blob(g, [[34, 42], [33, 28], [37, 16], [45, 8], [54, 12], [52, 26], [50, 40]]); g.fill();
  blob(g, [[46, 8], [56, 12], [59, 22], [57, 34], [52, 40], [51, 24]]); g.fill();
  // tête longue, chanfrein vers le bas à gauche
  blob(g, [[43, 4], [50, 8], [46, 18], [36, 30], [28, 37], [23, 33], [30, 22], [37, 10]]); g.fill();
  ell(g, 25, 34, 5.5, 4.5, 40, col);
  blob(g, [[42, 6], [42, -3], [47, 5]]); g.fill();   // oreilles
  blob(g, [[46, 7], [50, 0], [51, 9]]); g.fill();
  // jambes avant repliées en l'air (genou en avant, sabot en dessous)
  curveLimb(g, [40, 48], [26, 45], [25, 57], 8, col);
  blob(g, [[21, 56], [30, 56], [29, 62], [22, 62]]); g.fill();
  curveLimb(g, [46, 53], [33, 56], [33, 68], 8, col);
  blob(g, [[29, 67], [38, 67], [37, 73], [30, 73]]); g.fill();
  // oeil (creux)
  g.fillStyle = F_YELLOW; g.beginPath(); g.ellipse(40, 14, 1.7, 1.4, 0, 0, 7); g.fill();
  g.restore();
};

/** taureau qui charge, tourné vers la gauche, dans une boîte 100 x 70 */
export const bull = (g: G, x: number, y: number, s: number, col = L_GOLD) => {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round";
  // queue en fouet, relevée au-dessus de la croupe
  g.lineWidth = 3.6; g.beginPath(); g.moveTo(84, 30); g.bezierCurveTo(94, 26, 94, 12, 86, 8); g.stroke();
  blob(g, [[86, 8], [80, 2], [90, 4]]); g.fill();
  // pattes épaisses : avant tendue vers l'avant, arrière qui pousse
  curveLimb(g, [34, 44], [28, 52], [20, 60], 8, col);
  curveLimb(g, [44, 46], [44, 56], [40, 64], 8, col);
  curveLimb(g, [72, 42], [76, 52], [86, 58], 8, col);
  curveLimb(g, [64, 44], [62, 56], [64, 64], 8, col);
  for (const [hx, hy] of [[19, 61], [40, 65.5], [87, 59], [64, 65.5]] as P[]) ell(g, hx, hy, 4.5, 2.6, 0, col);
  // corps : épaules massives avec bosse, croupe plus basse
  ell(g, 42, 32, 19, 17, 0, col);
  ell(g, 72, 34, 15, 12, 0, col);
  blob(g, [[40, 16], [60, 22], [80, 24], [86, 36], [74, 46], [46, 48], [30, 40], [34, 20]]); g.fill();
  ell(g, 46, 19, 11, 6.5, -8, col); // bosse
  // tête basse, mufle en avant
  blob(g, [[30, 26], [20, 30], [10, 42], [12, 50], [22, 50], [32, 42]]); g.fill();
  ell(g, 12, 48, 7, 5.5, 15, col);
  // cornes en croissant vers l'avant
  g.lineWidth = 4.2;
  g.beginPath(); g.moveTo(22, 32); g.quadraticCurveTo(10, 30, 8, 18); g.stroke();
  g.beginPath(); g.moveTo(27, 29); g.quadraticCurveTo(22, 20, 27, 12); g.stroke();
  // oeil et naseau (creux)
  g.fillStyle = L_BLACK;
  g.beginPath(); g.ellipse(20, 38, 1.8, 1.5, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(9, 49, 1.4, 1.1, 0, 0, 7); g.fill();
  g.restore();
};

const shieldF = (x: number, y: number, w: number, h: number): P[] => {
  const pts: P[] = [[x, y], [x + w, y], [x + w, y + h * 0.62]];
  for (let i = 1; i <= 12; i++) { const t = i / 12; pts.push([x + w - (w / 2) * t * t, y + h * 0.62 + h * 0.38 * t]); }
  for (let i = 11; i >= 0; i--) { const t = i / 12; pts.push([x + (w / 2) * t * t, y + h * 0.62 + h * 0.38 * t]); }
  return pts;
};

/** écusson jaune, bande verte-blanche-rouge, cheval noir, lettres S F ; boîte w x 1.3w */
export const ferrariShield = (g: G, x: number, y: number, w: number) => {
  const h = 1.3 * w, ol = Math.max(2, w * 0.045), pts = shieldF(x, y, w, h);
  g.save();
  blob(g, pts); g.fillStyle = F_YELLOW; g.fill();
  g.save(); blob(g, pts); g.clip();
  const bh = h * 0.085;
  g.fillStyle = F_GREEN; g.fillRect(x, y, w / 3 + 1, bh);
  g.fillStyle = "#f6f3ea"; g.fillRect(x + w / 3, y, w / 3 + 1, bh);
  g.fillStyle = F_RED; g.fillRect(x + (2 * w) / 3, y, w / 3, bh);
  g.fillStyle = "rgba(255,255,255,0.28)"; g.beginPath(); g.ellipse(x + w * 0.28, y + h * 0.3, w * 0.12, h * 0.2, -0.2, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = LOGO_INK; g.lineWidth = ol * 0.8; g.beginPath(); g.moveTo(x, y + bh); g.lineTo(x + w, y + bh); g.stroke();
  horse(g, x + w * 0.2, y + h * 0.1, w * 0.6);
  g.fillStyle = LOGO_INK; g.font = `900 ${Math.round(w * 0.2)}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("S", x + w * 0.3, y + h * 0.76); g.fillText("F", x + w * 0.7, y + h * 0.76);
  blob(g, pts); g.strokeStyle = LOGO_INK; g.lineWidth = ol; g.lineJoin = "round"; g.stroke();
  g.restore();
};

const shieldL = (x: number, y: number, w: number, h: number): P[] => {
  const pts: P[] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([x + w * t, y + h * 0.04 * Math.sin(t * Math.PI)]); } // bord haut un peu bombé
  for (let i = 1; i <= 12; i++) { const t = i / 12; pts.push([x + w - w * 0.08 * t - (w * 0.42) * t ** 3, y + h * t]); }
  for (let i = 11; i >= 1; i--) { const t = i / 12; pts.push([x + w * 0.08 * t + (w * 0.42) * t ** 3, y + h * t]); }
  return pts;
};

/** écusson noir bordé d'or, nom en lettres d'or, taureau doré ; boîte w x 1.2w */
export const lamboShield = (g: G, x: number, y: number, w: number, name = true) => {
  const h = 1.2 * w, ol = Math.max(2, w * 0.045), pts = shieldL(x, y, w, h);
  g.save();
  blob(g, pts); g.fillStyle = L_BLACK; g.fill();
  g.save(); blob(g, pts); g.clip();
  g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.ellipse(x + w * 0.3, y + h * 0.35, w * 0.14, h * 0.22, -0.2, 0, 7); g.fill();
  g.restore();
  // filet d'or intérieur + bordure
  blob(g, pts); g.strokeStyle = L_GOLD; g.lineWidth = w * 0.06; g.lineJoin = "round"; g.stroke();
  blob(g, pts); g.strokeStyle = LOGO_INK; g.lineWidth = ol * 0.6; g.stroke();
  if (name) {
    g.fillStyle = L_GOLD; g.font = `900 ${Math.round(w * 0.1)}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("LAMBORGHINI", x + w / 2, y + h * 0.15);
  }
  bull(g, x + w * 0.12, y + h * (name ? 0.3 : 0.22), w * 0.76);
  g.restore();
};
