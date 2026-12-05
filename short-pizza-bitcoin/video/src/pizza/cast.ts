// Personnages du short « Deux pizzas à un milliard » (dessinés au Pen, visages blancs, encre prune ; têtes en haricot de
// la série, pas des portraits ressemblants) : Laszlo (programmeur, lunettes rectangulaires, barbe de trois jours, sweat
// gris à capuche, chaussures dépareillées), Jeremy (19 ans, maigre, cheveux en bataille, t-shirt trop grand, casque
// autour du cou), le livreur (casquette rouge sans logo), le vendeur de la supérette, des voisins. Plus les effets 2D.
import { Pen, bodyFront, Outfit, Expr, SKINS, INK, mix, Prop } from "./toon";

/** Laszlo : sweat gris à capuche, jean, lunettes rectangulaires, barbe de trois jours, chaussures dépareillées */
export const LASZLO: Outfit = { jacket: "#8e939e", pants: "#3c4f78", boots: "#d6342c", boots2: "#2f6fc8", hat: "hair", hair: "#5a3e2c",
  glasses: "#2a2228", rect: true, stubble: "#6a5244", hood: "#9aa0ab", skin: SKINS[0], brows: 1.05 };
/** Jeremy : 19 ans, maigre, t-shirt vert trop grand, casque audio autour du cou, cheveux en bataille */
export const JEREMY: Outfit = { jacket: "#3fa07a", pants: "#2e3446", boots: "#f2efe6", hat: "hair", hair: "#2a1e1a", phones: "#e2453c",
  build: "tall", skin: SKINS[1], brows: 0.9 };
/** le livreur : polo rouge, casquette rouge sans logo */
export const LIVREUR: Outfit = { jacket: "#c8302c", pants: "#2a2c36", boots: "#1c1a20", hat: "cap", cap: "#d6342c", buttons: "#f2efe6",
  skin: SKINS[2], build: "stout" };
/** le vendeur de la supérette : chemise bleue, tablier vert, moustache */
export const VENDEUR: Outfit = { jacket: "#4a78b0", pants: "#2a2c36", boots: "#1c1a20", hat: "hair", hair: "#3a2a22", apron: "#3f8a5a",
  moustache: "#3a2a22", skin: SKINS[3], build: "stout", brows: 1.2 };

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
  palm?: number; pockets?: boolean; shush?: boolean; whistle?: boolean; hide?: number; hold?: "sheet" | "grip" | "pizza" | null;
  /** téléphone à l'oreille ; carte bancaire dans la main gauche ; « Zzz » (endormi) 0..1 ; sourcil levé */
  call?: boolean; cardL?: boolean; zzz?: number;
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
    phase: s.phase ?? 0, palm: s.palm, pockets: s.pockets, shush: s.shush, whistle: s.whistle, hide: s.hide, call: s.call, cardL: s.cardL,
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
      if ((s.zzz ?? 0) > 0) { // « Z z z » qui montent en biais
        const g = pp.g, k2 = s.zzz!;
        for (let i = 0; i < 3; i++) { const ph = (t * 0.03 + i / 3) % 1, a = Math.min(1, k2 * 3 - i);
          if (a <= 0) continue;
          g.save(); g.globalAlpha = a * (1 - ph * 0.6); g.font = `900 ${Math.round((26 + 22 * ph) * u)}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
          g.lineJoin = "round"; g.lineWidth = 6 * u; g.strokeStyle = INK; const x = cx + (40 + 40 * ph) * u, y = hc - (60 + 70 * ph) * u;
          g.strokeText("Z", x, y); g.fillStyle = "#9fd4ff"; g.fillText("Z", x, y); g.restore(); }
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
