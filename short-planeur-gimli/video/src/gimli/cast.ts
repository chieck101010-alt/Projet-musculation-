// Personnages du short (dessinés au Pen, visages blancs, encre prune) et effets 2D.
import { Pen, bodyFront, Outfit, Expr, SKINS, INK } from "./toon";

export const CAPTAIN: Outfit = { jacket: "#f4f3ee", pants: "#1f2a4a", boots: "#15151d", hat: "pilot", cap: "#1f2a4a", buttons: "#e8c45a", moustache: "#5a4632", build: "stout", skin: SKINS[0] };
export const FIRST: Outfit = { jacket: "#f4f3ee", pants: "#1f2a4a", boots: "#15151d", hat: "pilot", cap: "#1f2a4a", buttons: "#e8c45a", skin: SKINS[1] };
export const MECHANIC: Outfit = { jacket: "#ff8a2a", pants: "#e3741c", boots: "#3a2a20", hat: "cap", cap: "#2f5f9a", buttons: "#3a3a3a", skin: SKINS[2] };
export const WORKER: Outfit = { jacket: "#f2c230", pants: "#3b4a6b", boots: "#3a2a20", hat: "cap", cap: "#ff8a2a", buttons: "#3a3a3a", skin: SKINS[3], build: "stout", moustache: "#3a2a1e" };
export const MERCHANT: Outfit = { jacket: "#2f8a5a", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#c0353a", buttons: "#f4efe6", moustache: "#4a3020", build: "stout", skin: SKINS[0] };
export const CLIENT: Outfit = { jacket: "#4a63b5", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#5a3b2a", skin: SKINS[1] };
export const KIDO: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid", skin: SKINS[2] };
export const FOLKS: Outfit[] = [
  { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#3a2a1e", skin: SKINS[0] },
  { jacket: "#c25a7a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#a8642c", skin: SKINS[1], dress: "#d9a441" },
  { jacket: "#5d7a3a", pants: "#2f3546", boots: "#4a3426", hat: "cap", cap: "#f2c230", skin: SKINS[2], moustache: "#4a3426", build: "stout" },
  { jacket: "#8c3b4a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2a201a", skin: SKINS[3] },
  { jacket: "#2f5f6a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#e2453c", skin: SKINS[0], build: "kid" },
  { jacket: "#d9a441", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#5a3b2a", skin: SKINS[1], dress: "#5a8fc2" },
];

export type Pose = { expr?: Expr; mode?: "stand" | "sit" | "stroll"; blink?: number; look?: number; wave?: number; thumb?: boolean; hold?: "calc" | "sheet" | null;
  prop?: "icecream" | null; tilt?: number; headTilt?: number; glasses?: number; sweat?: number; seed?: number; facing?: -1 | 0 | 1 };

export const drawChar = (p: Pen, o: Outfit, s: Pose) => {
  const glasses = s.glasses ?? -1, sweat = s.sweat ?? -1;
  bodyFront(p, o, {
    expr: s.expr ?? "neutral", mode: s.mode ?? "stand", blink: s.blink ?? 0, look: s.look ?? 0, wave: s.wave, thumb: s.thumb, hold: s.hold ?? null,
    prop: s.prop ?? null, tilt: s.tilt ?? 0, headTilt: s.headTilt ?? 0, seed: s.seed ?? 3, facing: s.facing ?? 0,
    after: (pp, k) => {
      const { cx, hc, u } = k;
      if (glasses >= 0) { // lunettes d'aviateur qui descendent du front aux yeux (0 -> 1)
        const y = hc - 58 * u * (1 - glasses);
        for (const sd of [-1, 1]) pp.poly([[cx + sd * 4 * u, y - 6 * u], [cx + sd * 25 * u, y - 7 * u], [cx + sd * 24 * u, y + 5 * u], [cx + sd * 14 * u, y + 11 * u], [cx + sd * 5 * u, y + 4 * u]], "#1a2233", 2.6 * u);
        pp.stroke([[cx - 5 * u, y - 5 * u], [cx + 5 * u, y - 5 * u]], 2.4 * u, "#d6b46a");
        for (const sd of [-1, 1]) pp.stroke([[cx + sd * 15 * u, y - 4 * u], [cx + sd * 19 * u, y - 6 * u]], 2 * u, "#8fb0ff");
      }
      if (sweat >= 0) { // goutte de sueur qui glisse
        const y = hc - 34 * u + 30 * u * sweat;
        pp.poly([[cx + 44 * u, y - 9 * u], [cx + 49 * u, y + 2 * u], [cx + 44 * u, y + 6 * u], [cx + 39 * u, y + 2 * u]], "#9fd4ff", 2.2 * u);
      }
    },
  });
};

/** bouffée de fumée (sombre ou claire) sur un canevas 600 x 600 */
export const puff = (p: Pen, t: number, col = "#3a3442") => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, d = 60 + 120 * t, r = (70 + 30 * (i % 2)) * (1 - 0.55 * t);
    p.ell(300 + d * Math.cos(a), 300 + d * 0.7 * Math.sin(a), r, r * 0.85, col, 8 * (1 - t));
  }
};
/** étincelles rayonnantes (600 x 600) */
export const sparks = (p: Pen, t: number, seed: number) => {
  for (let i = 0; i < 14; i++) {
    const a = (-150 + (i * 120) / 13 + Math.sin(seed * 7 + i) * 8) * (Math.PI / 180), r0 = 40 + 200 * t, r1 = r0 + 90 + 60 * ((i * 7 + seed) % 3);
    p.line([[300 + r0 * Math.cos(a), 480 + r0 * Math.sin(a)], [300 + r1 * Math.cos(a), 480 + r1 * Math.sin(a)]], i % 3 ? "#ffd84a" : "#fff6c0", 12, true);
  }
};
/** onomatopée-symbole (pas de texte) : anneau d'impact */
export const ring = (p: Pen, t: number, col = "#fff3b0") => { p.ell(300, 300, 80 + 200 * t, 80 + 200 * t, null, 14 * (1 - t)); p.ell(300, 300, 70 + 190 * t, 70 + 190 * t, null, 0); void col; };
export { INK };
