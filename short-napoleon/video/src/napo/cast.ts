// Personnages du short « Napoléon n'était pas petit » (dessinés au Pen, visages blancs, encre prune) : Napoléon (redingote
// grise, gilet blanc, bicorne en bataille, mèche), le gentleman anglais (haut-de-forme, monocle, favoris), le Dr Antommarchi,
// James Gillray, les grenadiers de la Garde (bonnet à poil), les soldats du bivouac (shako), le roi de l'estampe, les passants
// d'aujourd'hui (Paris, New York), la silhouette du Français moyen. Plus les effets 2D (fumée, vapeur, étincelles).
import { Pen, bodyFront, Outfit, Expr, SKINS, INK, mix, Prop } from "./toon";

/** Napoléon : taille moyenne (build adult), redingote grise ouverte sur le gilet blanc, culotte blanche, bottes, bicorne */
export const NAPO: Outfit = { jacket: "#8e9098", vest: "#f6f3ea", pants: "#f1ede2", boots: "#17151b", hat: "bicorne", hair: "#3a2a22", forelock: true,
  cravat: "#f6f3ea", skin: SKINS[0], brows: 1.1 };
/** le gentleman anglais : habit brun, gilet moutarde, culotte chamois, haut-de-forme, monocle, favoris roux */
export const GENT: Outfit = { jacket: "#6a4030", vest: "#e8b84a", pants: "#cdb58a", boots: "#2a201a", hat: "tophat", hair: "#b0642c", sideburns: "#b0642c",
  monocle: true, cravat: "#ffffff", build: "stout", skin: SKINS[1], brows: 1.15 };
/** le Dr Antommarchi : habit noir, cravate blanche */
export const DOC: Outfit = { jacket: "#2a2a33", pants: "#2a2a33", boots: "#141418", hat: "hair", hair: "#2a2020", cravat: "#f6f3ea", skin: SKINS[2], brows: 1.1 };
/** James Gillray : habit tabac, cheveux poudrés */
export const GILLRAY: Outfit = { jacket: "#7a5434", pants: "#4a3a2a", boots: "#1c1a20", hat: "hair", hair: "#d8d2ca", cravat: "#f6f3ea", skin: SKINS[3], glasses: "#2a2228" };
/** grenadier à pied de la Garde : habit bleu à épaulettes rouges, buffleteries blanches, bonnet à poil, moustache */
export const grenadier = (v = 0): Outfit => ({ jacket: "#26407a", pants: "#efece2", boots: INK, hat: "bearskin", belt: "#f4f1e8", buttons: "#e8c45a", rifle: true,
  epaulettes: "#d42f2f", moustache: ["#2a201a", "#4a3426", "#1e1a1a"][v % 3], build: "tall", skin: SKINS[v % 4] });
/** fantassin du bivouac : habit bleu, shako */
export const soldier = (v = 0): Outfit => ({ jacket: ["#2f4a8a", "#2a4282", "#34508f"][v % 3], pants: "#efece2", boots: INK, hat: "shako", belt: "#f4f1e8", buttons: "#d9dde0",
  moustache: v % 2 ? "#3a2a20" : undefined, skin: SKINS[v % 4], build: v % 4 === 3 ? "stout" : "adult" });
/** le roi de l'estampe (George III version Brobdingnag) */
export const KING: Outfit = { jacket: "#c8282e", pants: "#f1ede2", boots: INK, hat: "crown", hair: "#e8e2d8", epaulettes: "#e8c45a", cravat: "#ffffff", build: "stout", skin: SKINS[1] };
/** passants d'aujourd'hui (la comparaison des 30 degrés) */
export const PLAGE: Outfit = { jacket: "#ff7a4a", pants: "#2f8ac8", boots: "#f4f1ea", hat: "hair", hair: "#2a2020", skin: SKINS[3] };
export const GIVRE: Outfit = { jacket: "#3a6fd8", pants: "#2f3a5a", boots: "#4a3426", hat: "cap", cap: "#d8282e", skin: "#e4eef8" };
/** la silhouette du Français moyen (1,65 m) */
export const MOYEN: Outfit = { jacket: "#7d8494", pants: "#6b7282", boots: "#4a505c", hat: "hair", hair: "#5a606c", skin: "#a9afbb" };

export type Pose = { expr?: Expr; mode?: "stand" | "sit" | "stroll"; blink?: number; look?: number; wave?: number; thumb?: boolean; point?: number;
  brush?: number; tilt?: number; headTilt?: number; seed?: number; facing?: -1 | 0 | 1; phase?: number;
  /** lunettes noires : 0 = sur les yeux, 1 = glissées au bout du nez ; absent = pas de lunettes */
  shades?: number;
  /** grand nez (Enzo) */
  nose?: boolean;
  /** colère : 0..1 visage rouge + vapeur qui sort des oreilles ; t = image pour animer la vapeur */
  fume?: number; t?: number;
  /** yeux qui sortent de la tête (0..1) */
  pop?: number;
  sweat?: number;
  /** stylo-plume dans la main droite (0 = levé, 1 = posé) ; carton du Multimixer tenu à deux mains ; « ? » au-dessus de la tête (0..1) */
  pen?: number; box?: boolean; quest?: number;
  /** Napoléon : main dans le gilet ; objet tenu dans la main droite (plume, règle, craie, longue-vue) */
  tuck?: boolean; item?: Prop };

export const drawChar = (p: Pen, o: Outfit, s: Pose) => {
  const fume = s.fume ?? 0, t = s.t ?? 0;
  const oo = fume > 0 ? { ...o, skin: mix(o.skin ?? SKINS[0], "#ff6a52", 0.62 * fume) } : o;
  bodyFront(p, oo, {
    expr: s.expr ?? "neutral", mode: s.mode ?? "stand", blink: s.blink ?? 0, look: s.look ?? 0, wave: s.wave, thumb: s.thumb, point: s.point,
    prop: s.item ?? (s.brush !== undefined ? ["brush", s.brush] : s.pen !== undefined ? ["pen", s.pen] : null), tuck: s.tuck, hold: s.box ? "box" : null, tilt: s.tilt ?? 0, headTilt: s.headTilt ?? 0, seed: s.seed ?? 3, facing: s.facing ?? 0,
    phase: s.phase ?? 0,
    after: (pp, k) => {
      const { cx, hc, u } = k;
      if (s.nose) { // nez long et busqué
        pp.stroke([[cx + 2 * u, hc + 1 * u], [cx + 7 * u, hc + 9 * u], [cx + 8 * u, hc + 13 * u], [cx + 3 * u, hc + 14 * u]], 2.6 * u);
      }
      if (s.shades !== undefined) { // lunettes noires d'Enzo
        const y = hc - 5 * u + 13 * u * s.shades;
        for (const sd of [-1, 1]) {
          const x0 = cx + sd * 3 * u, x1 = cx + sd * 24 * u;
          pp.poly([[x0, y - 6 * u], [x1, y - 7 * u], [x1 - sd * u, y + 4 * u], [cx + sd * 16 * u, y + 9 * u], [cx + sd * 6 * u, y + 6 * u]], "#121216", 2.6 * u);
          pp.stroke([[cx + sd * 15 * u, y - 3 * u], [cx + sd * 20 * u, y - 4 * u]], 1.8 * u, "#7a86a8");
        }
        pp.stroke([[cx - 4 * u, y - 4 * u], [cx + 4 * u, y - 4 * u]], 2.6 * u, "#121216");
        pp.stroke([[cx - 24 * u, y - 6 * u], [cx - 33 * u, y - 4 * u]], 2.4 * u, "#121216");
        pp.stroke([[cx + 24 * u, y - 6 * u], [cx + 33 * u, y - 4 * u]], 2.4 * u, "#121216");
      }
      if ((s.pop ?? 0) > 0) { // yeux qui jaillissent
        const k2 = s.pop!;
        for (const sd of [-1, 1]) {
          const ex = cx + sd * (13 + 4 * k2) * u, ey = hc - 2 * u - 6 * u * k2, r = (9 + 9 * k2) * u;
          pp.ell(ex, ey, r, r * 1.1, "#ffffff", 2.6 * u);
          pp.ell(ex + sd * u, ey + u, r * 0.35, r * 0.4, INK, 0);
        }
      }
      if (fume > 0) { // vapeur qui sort des oreilles, en bouffées qui montent
        for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
          const ph = ((t * 0.09 + i / 3 + (sd > 0 ? 0.17 : 0)) % 1), r = (8 + 16 * ph) * u * fume;
          const x = cx + sd * (54 + 30 * ph) * u, y = hc - 4 * u - 40 * ph * u;
          pp.ell(x, y, r, r * 0.85, mix("#ffffff", "#dfe6ee", ph), 2.2 * u * (1 - ph * 0.6));
        }
        if (fume > 0.5) for (const sd of [-1, 1]) pp.stroke([[cx + sd * 30 * u, hc - 56 * u], [cx + sd * 36 * u, hc - 70 * u]], 2.6 * u); // traits de colère
      }
      if ((s.quest ?? 0) > 0) { // point d'interrogation qui surgit au-dessus de la tête
        const k2 = s.quest!, g = pp.g, y = hc - 92 * u - 10 * u * Math.sin(k2 * Math.PI) * (1 - k2);
        g.save(); g.font = `900 ${Math.round(70 * u * Math.min(1, k2 * 1.4))}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.lineJoin = "round"; g.lineWidth = 9 * u; g.strokeStyle = INK; g.strokeText("?", cx + 18 * u, y); g.fillStyle = "#ffc21f"; g.fillText("?", cx + 18 * u, y); g.restore();
      }
      if ((s.sweat ?? -1) >= 0) {
        const y = hc - 34 * u + 30 * u * s.sweat!;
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
/** brins de paille qui volent (600 x 600) */
export const straw = (p: Pen, t: number, seed: number) => {
  for (let i = 0; i < 16; i++) {
    const a = ((i * 137 + seed * 31) % 360) * (Math.PI / 180), d = 40 + 240 * t * (0.6 + 0.4 * ((i * 7) % 5) / 4);
    const x = 300 + d * Math.cos(a), y = 300 + d * Math.sin(a) * 0.7 + 120 * t * t, r = ((i * 53) % 90) * (Math.PI / 180);
    p.line([[x - 26 * Math.cos(r), y - 26 * Math.sin(r)], [x + 26 * Math.cos(r), y + 26 * Math.sin(r)]], i % 2 ? "#f2cf6a" : "#e0b04a", 7, true);
  }
};
export { INK };
