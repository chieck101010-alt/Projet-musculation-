// Flat 2D effect drawings (unlit cards in the 3D scene) in the skill's style: molasses drops and splashes, flying
// rivets with a spark burst, frost sparkles, sweet-smell swirls, and the horses caught in the flood.
import { Pen, INK, P2, fxBurst } from "./toon";

const MOL = "#4a220c", MOLHI = "#a8642e";
export const drop = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, r = 40 * (1 - 0.55 * Math.max(0, -Math.sin(a)) ** 1.5); pts.push([64 + r * Math.cos(a), 78 + r * Math.sin(a) - 8 * Math.max(0, -Math.sin(a)) ** 3 * 4]); }
  p.poly(pts, MOL, 6); p.ell(52, 74, 8, 12, MOLHI, 0);
};
export const splash = (p: Pen, t: number, seed = 1) => {
  const k = Math.min(1, t);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.1 + 0.8 * ((i * 0.37 + seed * 0.13) % 1)), d = 40 + 140 * k * (0.6 + 0.4 * ((i * 0.71) % 1));
    const r = 26 * (1 - 0.6 * k) * (0.6 + 0.6 * ((i * 0.53) % 1));
    p.ell(256 + Math.cos(a) * d, 300 + Math.sin(a) * d * 1.1 + 120 * k * k, r, r * 1.15, MOL, 5);
    p.ell(256 + Math.cos(a) * d - r * 0.3, 300 + Math.sin(a) * d * 1.1 + 120 * k * k - r * 0.3, r * 0.3, r * 0.35, MOLHI, 0);
  }
  p.ell(256, 330, 150 * (0.6 + 0.4 * k), 40, MOL, 6);
};
export const rivet = (p: Pen) => {
  for (const s of [0, 1, 2]) p.stroke([[30 + s * 6, 44 + s * 14], [70, 64]], 5, "rgba(255,255,255,0.8)");
  p.ell(88, 64, 26, 26, "#5d6460", 6); p.ell(80, 56, 8, 8, "#c4ccc8", 0);
};
export const spark = (p: Pen, t: number) => fxBurst(p, t, "#fff3b0", 12, 30, 230);
export const sparkle = (p: Pen, k: number) => {
  const r = 60 * k, c = 128;
  p.poly([[c, c - r], [c + r * 0.18, c - r * 0.18], [c + r, c], [c + r * 0.18, c + r * 0.18], [c, c + r], [c - r * 0.18, c + r * 0.18], [c - r, c], [c - r * 0.18, c - r * 0.18]], "#f4fbff", 3);
};
export const swirl = (p: Pen, ph: number) => {
  const pts: P2[] = [];
  for (let i = 0; i < 60; i++) { const t = i / 59, a = t * 9 + ph; pts.push([128 + Math.sin(a) * 40 * (1 - t * 0.4), 480 - t * 440]); }
  p.stroke(pts, 18, INK); p.stroke(pts, 10, "#ffe4a8");
};
/** cartoon horse, side view (facing right), scared; legs are hidden by the pool when it sits low */
export const horse = (p: Pen, coat = "#8a5a36") => {
  const mane = "#3a2418";
  p.ell(470, 520, 230, 120, coat, 12);                                        // body
  p.poly([[640, 470], [700, 300], [760, 230], [820, 250], [790, 360], [720, 520]], coat, 12); // neck
  p.ell(820, 260, 90, 55, coat, 12, 0, 360, 25);                              // head
  p.ell(870, 300, 32, 26, "#c99a78", 8);                                      // muzzle
  p.poly([[745, 205], [765, 150], [790, 210]], coat, 10);                     // ear
  p.ell(800, 245, 18, 20, "#ffffff", 6); p.dot(806, 248, 8);                  // wide scared eye
  for (const [x0, x1] of [[660, 720], [700, 760], [740, 790]]) p.poly([[x0, 230], [x1, 200], [x1 - 20, 300], [x0 - 20, 320]], mane, 8);
  p.stroke([[250, 470], [190, 560], [215, 650]], 26, INK); p.stroke([[250, 470], [190, 560], [215, 650]], 14, mane); // tail
  for (const x of [330, 400, 560, 620]) { p.line([[x, 600], [x + 6, 720], [x, 860]], coat, 34); p.ell(x, 870, 26, 14, "#2b2230", 8); }
};
