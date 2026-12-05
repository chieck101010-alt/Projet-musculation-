// Personnages du short « L'homme qui a vendu la tour Eiffel » (dessinés au Pen, visages blancs, encre prune) :
// Victor Lustig (trois-pièces gris perle, chapeau mou, œillet rouge, fine moustache), André Poisson (ferrailleur rond,
// tweed brun, melon trop petit, grosse moustache), les autres ferrailleurs, le ferrailleur méfiant de la récidive,
// le chauffeur, le sergent de ville (képi, pèlerine), le guichetier des Postes (la bulle), les peintres de la tour,
// les passants de 1925, Lustig détenu. Plus les effets 2D (fumée, étincelles, pièces).
import { Pen, bodyFront, Outfit, Expr, SKINS, INK, mix, Prop } from "./toon";

/** Victor Lustig : costume trois-pièces gris perle, gilet anthracite, cravate bordeaux, œillet rouge, chapeau mou */
export const LUSTIG: Outfit = { jacket: "#aeb1ba", pants: "#9a9ea8", boots: "#16151b", hat: "fedora", cap: "#3b3742", hair: "#231c1e",
  tie: "#8a2236", shirt: "#f8f6f0", waist: "#5e616c", flower: "#e0323e", moustache: "#231c1e", skin: SKINS[0], brows: 0.95 };
/** Lustig sans chapeau (salon, miroir) */
export const LUSTIG_NU: Outfit = { ...LUSTIG, hat: "slick" };
/** Lustig à Alcatraz : chemise de toile bleue, cheveux plaqués */
export const LUSTIG_PRISON: Outfit = { jacket: "#6f86a8", pants: "#3e4d6c", boots: "#1a1a20", hat: "slick", hair: "#3a3236", buttons: "#d9dde3", number: "300",
  moustache: "#3a3236", skin: SKINS[0], brows: 0.95 };
/** André Poisson : tweed brun, gilet moutarde, cravate bleue, melon trop petit, grosse moustache */
export const POISSON: Outfit = { jacket: "#8a6644", pants: "#6e5038", boots: "#2a1e18", hat: "bowler", cap: "#2a2630", hair: "#3a2a22",
  tie: "#2f4f86", shirt: "#f4f1e8", waist: "#c8a04a", moustache: "#3a2a20", build: "stout", skin: SKINS[1], brows: 1.25 };
/** les autres gros ferrailleurs : costumes sombres, melons ou casquettes, moustaches */
export const dealer = (v = 0): Outfit => ({
  jacket: ["#3d4a5e", "#5a4632", "#4a4f46", "#6a3a34"][v % 4], pants: ["#30394a", "#4a3a2a", "#3c3f38", "#4a2e2a"][v % 4], boots: "#1c1a20",
  hat: v % 2 ? "cap" : "bowler", cap: ["#2a2630", "#5a5048", "#3a3430", "#4a4038"][v % 4], hair: "#3a2a22",
  tie: ["#c8a04a", "#2f6a4a", "#8a2236", "#2f4f86"][v % 4], shirt: "#f4f1e8", moustache: ["#4a3426", "#8a8580", "#2a201a", "#6a4a2a"][v % 4],
  build: v % 3 === 0 ? "stout" : v % 3 === 1 ? "tall" : "adult", skin: SKINS[(v + 1) % 4], brows: 1.15 });
/** le ferrailleur méfiant (la deuxième tentative) : grand, sec, favoris gris */
export const MEFIANT: Outfit = { jacket: "#2f3f36", pants: "#2a3530", boots: "#151519", hat: "bowler", cap: "#3a3028", hair: "#8a8580",
  sideburns: "#9a958e", tie: "#5a2a2a", shirt: "#f4f1e8", build: "tall", skin: SKINS[2], brows: 1.35 };
/** le chauffeur de la limousine */
export const CHAUFFEUR: Outfit = { jacket: "#25252e", pants: "#25252e", boots: "#111114", hat: "pilot", cap: "#25252e", buttons: "#e8c45a", skin: SKINS[3] };
/** le sergent de ville (1925) : képi, pèlerine bleu nuit, moustache */
export const SERGENT: Outfit = { jacket: "#1f2a4a", pants: "#1f2a4a", boots: "#111114", hat: "kepi", cap: "#1c2644", cape: "#26315a", buttons: "#d9dde3",
  moustache: "#2a201a", build: "stout", skin: SKINS[2] };
/** le guichetier des Postes (dans la bulle de Poisson) : lunettes rondes, manchettes, cheveux gris */
export const GUICHET: Outfit = { jacket: "#5d6068", pants: "#4a4d55", boots: "#1c1a20", hat: "slick", hair: "#9a958e", glasses: "#2a2228", tie: "#2a2a3a",
  shirt: "#f4f1e8", skin: SKINS[0] };
/** peintres de la tour (bleu de travail, casquette) */
export const painter = (v = 0): Outfit => ({ jacket: ["#3a5f9a", "#e8e2d2"][v % 2], pants: ["#33558c", "#ddd6c4"][v % 2], boots: "#3a2a20", hat: "cap",
  cap: ["#d63a2e", "#2f4f86"][v % 2], buttons: "#c9c4b6", skin: SKINS[v % 4], moustache: v % 2 ? "#4a3426" : undefined });
/** passants de 1925 : messieurs en canotier/melon, dames en robe droite et chapeau cloche */
export const passant = (v = 0): Outfit => v % 2
  ? { jacket: ["#c25a5a", "#3f6f8f", "#7a5aa8"][v % 3], dress: ["#c25a5a", "#3f6f8f", "#7a5aa8"][v % 3], pants: "#3b3f52", boots: "#2a1e18", hat: "hair",
    hair: ["#2a1e1a", "#6a4a2a", "#1c1a20"][v % 3], skin: SKINS[v % 4] }
  : { jacket: ["#4a5560", "#6a5a44", "#2f3a4a"][v % 3], pants: "#3a3a42", boots: "#1c1a20", hat: v % 4 === 0 ? "fedora" : "bowler",
    cap: ["#4f4a56", "#2a2630", "#5a4a3a"][v % 3], tie: "#7a3a2a", shirt: "#f4f1e8", moustache: v % 4 === 2 ? "#3a2a20" : undefined, skin: SKINS[v % 4] };

export type Pose = { expr?: Expr; mode?: "stand" | "sit" | "stroll"; blink?: number; look?: number; wave?: number; thumb?: boolean; point?: number;
  tilt?: number; headTilt?: number; seed?: number; facing?: -1 | 0 | 1; phase?: number;
  /** colère : visage rouge + vapeur ; t = image (animation des bouffées) */
  fume?: number; t?: number;
  /** honte : visage qui rougit jusqu'aux oreilles (0..1) */
  blush?: number;
  /** yeux qui sortent de la tête (0..1) */
  pop?: number;
  sweat?: number;
  /** « ? » au-dessus de la tête (0..1) ; ampoule allumée au-dessus de la tête (0 = éteinte, 1 = allumée) */
  quest?: number; bulb?: number;
  /** cigare au coin de la bouche */
  cigar?: boolean;
  /** gestes : paume tendue (0..1), poches retournées, chut, sifflet, chapeau sur le visage (0..1), journal ou plan tenu à deux mains */
  palm?: number; pockets?: boolean; shush?: boolean; whistle?: boolean; hide?: number; hold?: "sheet" | "grip" | null;
  item?: Prop };

export const drawChar = (p: Pen, o: Outfit, s: Pose) => {
  const fume = s.fume ?? 0, t = s.t ?? 0, blush = s.blush ?? 0;
  let oo = o;
  if (fume > 0) oo = { ...oo, skin: mix(o.skin ?? SKINS[0], "#ff6a52", 0.62 * fume) };
  if (blush > 0) oo = { ...oo, skin: mix(o.skin ?? SKINS[0], "#ff7a6e", 0.55 * blush) };
  if ((s.hide ?? 0) > 0) oo = { ...oo, hat: oo.hair ? "slick" : null };
  bodyFront(p, oo, {
    expr: s.expr ?? "neutral", mode: s.mode ?? "stand", blink: s.blink ?? 0, look: s.look ?? 0, wave: s.wave, thumb: s.thumb, point: s.point,
    prop: s.item ?? null, hold: s.hold ?? null, tilt: s.tilt ?? 0, headTilt: s.headTilt ?? 0, seed: s.seed ?? 3, facing: s.facing ?? 0,
    phase: s.phase ?? 0, palm: s.palm, pockets: s.pockets, shush: s.shush, whistle: s.whistle, hide: s.hide,
    after: (pp, k) => {
      const { cx, hc, u } = k;
      if (blush > 0.3 && !((s.hide ?? 0) > 0)) for (const sd of [-1, 1]) { // joues écarlates, petits traits de gêne
        pp.ell(cx + sd * 24 * u, hc + 10 * u, 9 * u, 5 * u, mix("#ff7a6e", "#e0323e", blush), 0);
        for (let i = 0; i < 3; i++) pp.stroke([[cx + sd * (18 + i * 5) * u, hc + 6 * u], [cx + sd * (21 + i * 5) * u, hc + 14 * u]], 1.6 * u, "#c22a36");
      }
      if (s.cigar) { // cigare et sa fumée
        const mx = cx + 14 * u, my = hc + 21 * u;
        pp.poly([[mx, my - 2.5 * u], [mx + 26 * u, my + 2 * u], [mx + 26 * u, my + 7 * u], [mx, my + 3 * u]], "#7a4a2a", 1.6 * u);
        pp.poly([[mx + 22 * u, my + 1.4 * u], [mx + 26 * u, my + 2 * u], [mx + 26 * u, my + 7 * u], [mx + 22 * u, my + 6.3 * u]], "#ff8a3a", 0);
        for (let i = 0; i < 3; i++) { const ph = (t * 0.05 + i / 3) % 1; pp.ell(mx + 30 * u + 6 * u * Math.sin(ph * 6), my - 6 * u - 40 * u * ph, (4 + 7 * ph) * u, (4 + 7 * ph) * u, null, 1.6 * u * (1 - ph)); }
      }
      if ((s.pop ?? 0) > 0) { // yeux qui jaillissent
        const k2 = s.pop!;
        for (const sd of [-1, 1]) {
          const ex = cx + sd * (13 + 4 * k2) * u, ey = hc - 2 * u - 6 * u * k2, r = (9 + 9 * k2) * u;
          pp.ell(ex, ey, r, r * 1.1, "#ffffff", 2.6 * u);
          pp.ell(ex + sd * u, ey + u, r * 0.35, r * 0.4, INK, 0);
        }
      }
      if (fume > 0) { // vapeur qui sort des oreilles
        for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
          const ph = ((t * 0.09 + i / 3 + (sd > 0 ? 0.17 : 0)) % 1), r = (8 + 16 * ph) * u * fume;
          pp.ell(cx + sd * (54 + 30 * ph) * u, hc - 4 * u - 40 * ph * u, r, r * 0.85, mix("#ffffff", "#dfe6ee", ph), 2.2 * u * (1 - ph * 0.6));
        }
      }
      if ((s.quest ?? 0) > 0) { // point d'interrogation qui surgit au-dessus de la tête
        const k2 = s.quest!, g = pp.g, y = hc - 92 * u - 10 * u * Math.sin(k2 * Math.PI) * (1 - k2);
        g.save(); g.font = `900 ${Math.round(70 * u * Math.min(1, k2 * 1.4))}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.lineJoin = "round"; g.lineWidth = 9 * u; g.strokeStyle = INK; g.strokeText("?", cx + 18 * u, y); g.fillStyle = "#ffc21f"; g.fillText("?", cx + 18 * u, y); g.restore();
      }
      if (s.bulb !== undefined) { // ampoule au-dessus de la tête : éteinte, puis allumée avec des rayons
        const on = s.bulb, bx = cx + 6 * u, by = hc - 104 * u;
        if (on > 0) for (let i = 0; i < 9; i++) { const a = (-160 + i * 17.5) * Math.PI / 180, r0 = 34 * u, r1 = (48 + 10 * on) * u;
          pp.line([[bx + r0 * Math.cos(a), by + r0 * Math.sin(a)], [bx + r1 * Math.cos(a), by + r1 * Math.sin(a)]], "#ffe14a", 4 * u * on, true); }
        pp.ell(bx, by, 24 * u, 26 * u, on > 0 ? mix("#fff6c0", "#ffe14a", 0.4) : "#e8eef4", 3 * u);
        pp.poly([[bx - 10 * u, by + 22 * u], [bx + 10 * u, by + 22 * u], [bx + 9 * u, by + 36 * u], [bx - 9 * u, by + 36 * u]], "#9aa0aa", 2.4 * u);
        pp.stroke([[bx - 7 * u, by + 6 * u], [bx - 3 * u, by - 4 * u], [bx + 3 * u, by + 6 * u], [bx + 7 * u, by - 4 * u]], 2.2 * u, on > 0 ? "#c88a1a" : "#8a909a");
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
export { INK };
