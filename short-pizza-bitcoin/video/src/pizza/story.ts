// Montage, caméras et événements du short « Deux pizzas à un milliard », calés sur words.json (voix Paul K,
// 56,3 s). Chiffres : BIBLE_STYLE.md (mouvements ease-in-out 28-32 i, dérive lente entre les mouvements, roulis 1,5-6°,
// secousses de 7 i, fondu de 6 i, flash 6 i de montée / 9 i de descente, première coupe avant 1,2 s).
import WORDS from "./words.json";
import { V3, glide, lerp, lerp3, clamp01 } from "./kit";

export const FPS = 30;
export type Word = { w: string; s: number; e: number };
export const WD = WORDS as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[.,:;?!«»…]/g, "").trim();
/** image du début du n-ième mot qui commence par `w` */
export const W = (w: string, n = 0) => {
  const hits = WD.filter((x) => norm(x.w).startsWith(w.toLowerCase()));
  const h = hits[n] ?? hits[hits.length - 1];
  if (!h) throw new Error("mot introuvable " + w);
  return Math.round(h.s * FPS);
};
/** image du début du n-ième mot exactement égal à `w` (sans ponctuation) */
export const WX = (w: string, n = 0) => {
  const hits = WD.filter((x) => norm(x.w) === w.toLowerCase());
  const h = hits[n];
  if (!h) throw new Error("mot introuvable " + w);
  return Math.round(h.s * FPS);
};

export type SetId = "maison" | "shop" | "jeremy" | "carte" | "desert";
export type GradeId = "night" | "room" | "shop" | "day" | "golden" | "studio";
/** ease : g = ease-in-out (défaut), l = linéaire (dérive), i = accélère, o = freine */
export type Key = { f: number; p: V3; l: V3; fov?: number; roll?: number; e?: "g" | "l" | "i" | "o" };
export type Seg = { a: number; b: number; set: SetId; grade: GradeId; keys: Key[]; fadeIn?: number };

// ---------- temps clés (images) ----------
export const T = {
  pizzas: W("pizzas"), plus: W("plus"), milliard: W("milliard"), dollars: W("dollars"),
  an: W("2010"), bitcoin: W("bitcoin"), naitre: W("naître"), vaut: W("vaut"), rien: W("rien"),
  floride: W("floride"), laszlo: W("laszlo"), fabrique: W("fabrique"), milliers: W("milliers"), ordi: W("ordinateur"),
  jour: W("jour"), poste: W("poste"), forum: W("forum"), dix: W("dix"), comme: W("comme"), restera: W("restera"), demain: W("demain"),
  pendant: W("pendant"), jours: W("jours"), personne: W("personne"), accepte: W("n'accepte"),
  puis: W("puis"), jeune: W("jeune"), dixneuf: W("dix-neuf"), commande: W("commande"), tel: W("téléphone"), et: WX("et", 1), livrer: W("livrer"), laszlo2: W("laszlo", 1),
  mais: W("mais"), pourquoi: W("pourquoi"), payer: W("payer"), monnaie: W("monnaie"), rien2: W("rien", 1),
  eh: W("eh"), veut: W("veut"), prouver: W("prouver"), acheter: W("acheter"), vrai: W("vrai"),
  epoque: W("l'époque"), valaient: W("valaient"), quarante: W("quarante"), dollars2: W("dollars", 1),
  puis2: W("puis", 1), prix: W("prix"), envole: W("s'envole"), an25: W("2025"), depassent: W("dépassent"), milliard2: W("milliard", 1), dollars3: W("dollars", 2),
  jeune2: W("jeune", 1), depense: W("dépensé"), road: W("road"),
  laszlo3: W("laszlo", 2), regrette: W("regrette"), rien3: W("rien", 2), ete: W("été-là"), depense2: W("dépensé", 1), dizaines: W("dizaines"), milliers2: W("milliers", 1), pizzas3: W("pizzas", 2),
  toi2: WX("toi", 1), mangees: W("mangées"), ces2: W("ces", 1), pizzas4: W("pizzas", 3),
};
export const FLASH_AT = T.milliard2; // « ils dépassent le milliard de dollars ! » : la boîte-fusée explose en pièces
export const VERIFIED_AT = 1696;
export const TOTAL = 1740;
/** étiquettes de lieu / d'année (en haut à gauche) */
export const YEARS: [string, number][] = [["2010", T.an], ["FLORIDE", T.floride], ["CALIFORNIE", T.jeune], ["22 MAI 2010", T.laszlo2 - 2]];
const B = {
  s2: 31, s3: WX("tu", 1) - 1, s4: WX("en", 1) - 1, s6: T.pendant - 1, s7: T.puis - 1, s7b: T.commande - 1, s7c: T.et - 1, s8: T.laszlo2 - 1,
  s8b: T.pourquoi + 2, s9: T.eh - 1, s10: WX("à", 0) - 1, s11: T.puis2 - 1, s11b: T.an25 - 1, s12: WX("et", 4) - 1, s12b: T.depense - 1,
  s13: T.laszlo3 - 1, s13b: T.ete - 1, s13c: WX("il", 5) - 1, s13d: T.milliers2 - 1, s14: WX("et", 5) - 1,
};
export const BOUNDS = B;

// ---------- positions partagées avec les décors ----------
/** la table du porche (centre du plateau) */
export const TABLE: V3 = [5.2, 0.76, 1.55];
/** la boîte-fusée : décollage de la table, accélère, puis monte à vitesse constante ; explose à FLASH_AT */
export const LAUNCH = T.envole - 3;
export const rocket = (f: number): V3 => {
  const t = Math.max(0, f - LAUNCH);
  const y = t < 40 ? 0.035 * t * t : 56 + 2.8 * (t - 40);
  return [TABLE[0] - 0.03 * t, TABLE[1] + 0.03 + y, TABLE[2] + 0.06 - 0.05 * t];
};
/** le cabriolet de Jeremy (avant vers +x), sur la voie z = +1,6 */
export const carX = (f: number) => 0.42 * (f - 1405);
export const CAR_Z = 1.6;

// ---------- segments ----------
const L = "l" as const;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const launchKeys = (): Key[] => { const k: Key[] = []; for (let f = B.s11; f <= B.s11b; f += 3) { const r = rocket(f), up = Math.max(0, r[1] - TABLE[1] - 0.1);
  k.push({ f, p: [r[0] + 0.85 + 0.04 * up, Math.max(1.12, r[1] - 0.9), r[2] + 1.45 + 0.05 * up], l: [r[0], r[1] + 0.08, r[2]], fov: 50, roll: lerp(-3, 4, clamp01((f - B.s11) / (B.s11b - B.s11))), e: L }); } return k; };
const skyKeys = (): Key[] => { const k: Key[] = []; for (let f = B.s11b; f <= B.s12; f += 3) { const r = rocket(Math.min(f, FLASH_AT)), q = clamp01((f - FLASH_AT) / 40);
  k.push({ f, p: add(r, [lerp(1.25, 2.6, q), lerp(0.8, 0.6, q), lerp(1.9, 4.4, q)]), l: add(r, [0, lerp(0.05, 0.5, q), 0]), fov: 50, roll: lerp(-4, -2, q), e: L }); } return k; };
const carKeys = (): Key[] => { const k: Key[] = []; for (let f = B.s12; f <= B.s12b; f += 3) { const x = carX(f), q = (f - B.s12) / (B.s12b - B.s12);
  k.push({ f, p: [x + lerp(2.4, 1.6, q), 1.75, CAR_Z + 3.7], l: [x - 0.3, 1.0, CAR_Z + 0.2], fov: 46, roll: lerp(2, 3.5, q), e: L }); } return k; };
const [TX, TY, TZ] = TABLE;
export const SEGS: Seg[] = [
  // 1. accroche : la boîte s'ouvre sur la table du porche, la pizza en or ₿ brille
  { a: 0, b: B.s2, set: "maison", grade: "night", keys: [
    { f: 0, p: [TX + 0.06, TY + 0.56, TZ + 0.62], l: [TX, TY + 0.02, TZ - 0.06], fov: 46, roll: -4 },
    { f: B.s2, p: [TX + 0.04, TY + 0.46, TZ + 0.5], l: [TX, TY + 0.02, TZ - 0.06], fov: 44, roll: -5, e: L } ] },
  // 2. Laszlo sur son porche, les deux boîtes dans les bras ; « un milliard » : pluie de pièces
  { a: B.s2, b: B.s3, set: "maison", grade: "night", keys: [
    { f: B.s2, p: [2.45, 1.45, 5.0], l: [3.2, 1.3, 1.15], fov: 48, roll: 2 },
    { f: 92, p: [2.5, 1.45, 4.65], l: [3.2, 1.3, 1.15], roll: 2.5, e: L },
    { f: 120, p: [3.0, 1.55, 2.95], l: [3.2, 1.5, 1.15], fov: 46, roll: -3 },
    { f: B.s3, p: [3.02, 1.55, 2.75], l: [3.2, 1.5, 1.15], roll: -4, e: L } ] },
  // 3. (fondu) une supérette, 2010 : un œuf éclot sur le comptoir, il en sort une pièce ₿… qui ne vaut presque rien
  { a: B.s3, b: B.s4, set: "shop", grade: "shop", fadeIn: 6, keys: [
    { f: B.s3 - 6, p: [0.5, 1.75, 3.6], l: [0.1, 1.25, 0], fov: 50, roll: 2 },
    { f: 196, p: [0.45, 1.72, 3.3], l: [0.1, 1.25, 0], roll: 2.5, e: L },
    { f: 226, p: [-0.12, 1.2, 0.95], l: [-0.25, 1.08, 0.12], fov: 44, roll: -3 },
    { f: 252, p: [-0.12, 1.19, 0.85], l: [-0.25, 1.08, 0.12], roll: -3.5, e: L },
    { f: 276, p: [0.25, 1.45, 2.2], l: [0.05, 1.22, -0.2], fov: 46, roll: 2 },
    { f: B.s4, p: [0.25, 1.45, 2.05], l: [0.05, 1.22, -0.2], roll: 3, e: L } ] },
  // 4-5. (fondu) plan-séquence : la rue en Floride la nuit -> la fenêtre -> la chambre, le PC crache des pièces ->
  //      plongée dans l'écran : le message s'écrit -> on recule : Laszlo rêve de son petit-déjeuner
  { a: B.s4, b: B.s6, set: "maison", grade: "night", fadeIn: 6, keys: [
    { f: B.s4 - 6, p: [-1.6, 1.6, 17.5], l: [-3.4, 2.2, 0], fov: 50, roll: -2 },
    { f: 318, p: [-1.8, 1.6, 16.6], l: [-3.4, 2.2, 0], roll: -2.5, e: L },
    { f: 352, p: [-4.45, 1.6, 2.3], l: [-4.3, 1.4, -4.0], fov: 48, roll: 2 },
    { f: 366, p: [-4.42, 1.58, 1.25], l: [-4.25, 1.38, -4.0], roll: 2.5, e: L },
    // on traverse la fenêtre en son milieu (x -5,6..-3,4), puis on glisse vers la droite dans la chambre
    { f: 382, p: [-4.3, 1.57, -0.35], l: [-4.1, 1.3, -4.0], roll: 1, e: L },
    { f: 400, p: [-2.75, 1.55, -0.5], l: [-3.5, 0.95, -3.8], fov: 52, roll: -2, e: "o" },
    { f: 446, p: [-2.85, 1.52, -0.7], l: [-3.5, 0.95, -3.8], roll: -3, e: L },
    { f: 480, p: [-4.66, 1.22, -2.5], l: [-4.66, 1.21, -4.27], fov: 44, roll: 1 },
    { f: 506, p: [-4.655, 1.215, -3.04], l: [-4.655, 1.215, -4.27], fov: 40, roll: 0 },
    { f: 598, p: [-4.655, 1.21, -3.14], l: [-4.655, 1.21, -4.27], roll: -1.5, e: L },
    { f: 626, p: [-2.45, 1.52, -0.35], l: [-3.7, 1.45, -3.9], fov: 50, roll: 2 },
    { f: B.s6, p: [-2.5, 1.52, -0.5], l: [-3.7, 1.45, -3.9], roll: 3, e: L } ] },
  // 6. plusieurs jours : « 0 réponse », le calendrier défile, Laszlo s'endort
  { a: B.s6, b: B.s7, set: "maison", grade: "room", keys: [
    { f: B.s6, p: [-2.3, 1.62, -0.7], l: [-4.35, 1.45, -4.3], fov: 54, roll: -2 },
    { f: B.s7, p: [-2.45, 1.6, -0.95], l: [-4.35, 1.45, -4.3], roll: -3, e: L } ] },
  // 7. (fondu) Californie : Jeremy, 19 ans ; il commande par téléphone, la carte à la main
  { a: B.s7, b: B.s7b, set: "jeremy", grade: "day", fadeIn: 6, keys: [
    { f: B.s7 - 6, p: [0.4, 1.6, 4.3], l: [0, 1.3, 0], fov: 50, roll: 2 },
    { f: B.s7b, p: [0.35, 1.6, 3.8], l: [0, 1.3, 0], roll: 3, e: L } ] },
  { a: B.s7b, b: B.s7c, set: "jeremy", grade: "day", keys: [
    { f: B.s7b, p: [0.6, 1.72, 2.1], l: [0.05, 1.62, 0], fov: 46, roll: -2 },
    { f: B.s7c, p: [0.55, 1.72, 1.9], l: [0.05, 1.62, 0], roll: -3, e: L } ] },
  // 7c. la carte : de la Californie à la Floride
  { a: B.s7c, b: B.s8, set: "carte", grade: "studio", keys: [
    { f: B.s7c, p: [-5.6, 14.5, 12.0], l: [-5.2, 0, 1.2], fov: 46, roll: 2 },
    { f: B.s8, p: [3.6, 14.0, 12.5], l: [3.7, 0, 2.0], fov: 46, roll: -2 } ] },
  // 8. 22 mai 2010 : le livreur sonne, Laszlo ouvre ; « pourquoi payer avec une monnaie qui ne vaut rien ? »
  { a: B.s8, b: B.s8b, set: "maison", grade: "night", keys: [
    { f: B.s8, p: [1.55, 1.5, 4.7], l: [2.45, 1.3, 0.7], fov: 48, roll: 2 },
    { f: B.s8b, p: [1.62, 1.5, 4.35], l: [2.45, 1.3, 0.7], roll: 2.5, e: L } ] },
  { a: B.s8b, b: B.s9, set: "maison", grade: "night", keys: [
    { f: B.s8b, p: [3.45, 1.62, 3.15], l: [2.95, 1.5, 1.25], fov: 46, roll: -2 },
    { f: B.s9, p: [3.42, 1.62, 2.95], l: [2.95, 1.5, 1.25], roll: -3, e: L } ] },
  // 9. la table du porche : l'idée (ampoule), la part qui file, l'appareil photo… flash !
  { a: B.s9, b: B.s10, set: "maison", grade: "night", keys: [
    { f: B.s9, p: [TX + 0.2, 1.35, 3.55], l: [TX, 1.08, TZ - 0.6], fov: 48, roll: 2 },
    { f: 1030, p: [TX + 0.15, 1.33, 3.2], l: [TX, 1.08, TZ - 0.6], roll: 2.5, e: L },
    { f: 1052, p: [TX - 0.05, 1.32, 2.85], l: [TX, 1.2, TZ - 0.7], fov: 46, roll: -2 },
    { f: B.s10, p: [TX - 0.05, 1.32, 2.7], l: [TX, 1.2, TZ - 0.7], roll: -3, e: L } ] },
  // 10. le ticket scotché sur la boîte : « 10 000 ₿ = 41 $ » (plongée verticale)
  { a: B.s10, b: B.s11, set: "maison", grade: "night", keys: [
    { f: B.s10, p: [TX + 0.01, TY + 0.72, TZ + 0.2], l: [TX, TY + 0.05, TZ + 0.12], fov: 44, roll: -6 },
    { f: B.s11, p: [TX + 0.01, TY + 0.5, TZ + 0.17], l: [TX, TY + 0.05, TZ + 0.12], fov: 44, roll: 2, e: L } ] },
  // 11. « le prix s'envole » : la boîte décolle comme une fusée, monte au-dessus de la ville… et explose en pièces
  { a: B.s11, b: B.s11b, set: "maison", grade: "night", keys: launchKeys() },
  { a: B.s11b, b: B.s12, set: "maison", grade: "night", keys: skyKeys() },
  // 12. (fondu) le jeune : road trip dans le désert, puis le panneau
  { a: B.s12, b: B.s12b, set: "desert", grade: "golden", fadeIn: 6, keys: carKeys() },
  { a: B.s12b, b: B.s13, set: "desert", grade: "golden", keys: [
    { f: B.s12b, p: [16.5, 1.3, 10.5], l: [10.2, 2.1, -2.0], fov: 46, roll: -2 },
    { f: B.s13, p: [16.0, 1.32, 10.0], l: [10.2, 2.1, -2.0], roll: -3, e: L } ] },
  // 13. (fondu) rafale : Laszlo croque sa part ; le calendrier de l'été ; les piles de boîtes ; la dernière boîte
  { a: B.s13, b: B.s13b, set: "maison", grade: "night", fadeIn: 6, keys: [
    { f: B.s13 - 6, p: [TX + 0.3, 1.36, 2.9], l: [TX + 0.05, 1.12, TZ - 0.6], fov: 46, roll: 2 },
    { f: B.s13b, p: [TX + 0.25, 1.35, 2.7], l: [TX + 0.05, 1.12, TZ - 0.6], roll: 3, e: L } ] },
  { a: B.s13b, b: B.s13c, set: "maison", grade: "room", keys: [
    { f: B.s13b, p: [-3.95, 1.98, -3.55], l: [-3.95, 1.95, -4.6], fov: 44, roll: -3 },
    { f: B.s13c, p: [-3.95, 1.97, -3.7], l: [-3.95, 1.95, -4.6], roll: -4, e: L } ] },
  { a: B.s13c, b: B.s13d, set: "maison", grade: "night", keys: [
    { f: B.s13c, p: [2.2, 1.2, 8.7], l: [4.6, 1.3, 5.0], fov: 50, roll: 2 },
    { f: B.s13d, p: [1.4, 4.4, 10.2], l: [4.8, 5.6, 5.0], fov: 50, roll: 3 } ] },
  { a: B.s13d, b: B.s14, set: "maison", grade: "night", keys: [
    { f: B.s13d, p: [8.1, 11.1, 8.9], l: [5.95, 10.45, 4.85], fov: 48, roll: -3 },
    { f: B.s14, p: [7.95, 11.15, 8.6], l: [5.95, 10.5, 4.85], roll: -4, e: L } ] },
  // 14. la dernière part en or : « Et toi, tu les aurais mangées ? »
  { a: B.s14, b: TOTAL, set: "maison", grade: "night", keys: [
    { f: B.s14, p: [TX + 0.15, 1.36, 3.3], l: [TX + 0.06, 1.06, TZ - 0.4], fov: 48, roll: -2 },
    { f: VERIFIED_AT, p: [TX + 0.12, 1.33, 2.95], l: [TX + 0.06, 1.06, TZ - 0.4], roll: -3 },
    { f: TOTAL, p: [TX + 0.1, 1.32, 2.85], l: [TX + 0.06, 1.06, TZ - 0.4], roll: -3.5, e: L } ] },
];

export const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
export const layersAt = (f: number): { seg: Seg; alpha: number }[] => {
  const s = segAt(f), i = SEGS.indexOf(s), nx = SEGS[i + 1];
  if (nx?.fadeIn && f >= nx.a - nx.fadeIn) return [{ seg: s, alpha: 1 }, { seg: nx, alpha: (f - (nx.a - nx.fadeIn) + 1) / (nx.fadeIn + 1) }];
  return [{ seg: s, alpha: 1 }];
};

export type Cam = { p: V3; l: V3; fov: number; roll: number };
const ease = (e: Key["e"], u: number) => (e === "l" ? clamp01(u) : e === "i" ? clamp01(u) ** 2 : e === "o" ? 1 - (1 - clamp01(u)) ** 2 : glide(u));
export const camOf = (seg: Seg, f: number): Cam => {
  const k = seg.keys;
  let i = 0;
  while (i < k.length - 2 && f >= k[i + 1].f) i++;
  const a = k[i], b = k[Math.min(i + 1, k.length - 1)];
  const u = b.f === a.f ? 1 : ease(b.e, (f - a.f) / (b.f - a.f));
  const fu = f < a.f ? 0 : f > b.f ? 1 : u;
  // une clé sans fov / roulis garde la valeur de la clé précédente (sinon saut de focale d'une image)
  const carry = (j: number, key: "fov" | "roll", def: number) => { for (let n = j; n >= 0; n--) if (k[n][key] !== undefined) return k[n][key] as number; return def; };
  const ib = Math.min(i + 1, k.length - 1);
  return { p: lerp3(a.p, b.p, fu), l: lerp3(a.l, b.l, fu), fov: lerp(carry(i, "fov", 44), carry(ib, "fov", 44), fu), roll: lerp(carry(i, "roll", 0), carry(ib, "roll", 0), fu) };
};

/** secousses (impacts) : signe alterné à chaque image, amorties sur 7 images */
export const KICKS: [number, number][] = [[2, 0.45], [T.milliard, 0.5], [T.dollars, 0.25], [T.naitre, 0.35], [T.rien, 0.25], [T.fabrique, 0.25], [T.dix, 0.2],
  [T.accepte, 0.2], [T.commande, 0.2], [T.laszlo2 + 4, 0.3], [T.vrai, 0.5], [T.quarante, 0.3], [T.envole, 0.45], [T.an25, 0.25], [FLASH_AT, 0.8], [FLASH_AT + 6, 0.4],
  [T.road, 0.3], [T.regrette, 0.2], [T.dizaines, 0.3], [T.pizzas3, 0.4], [T.toi2, 0.2], [VERIFIED_AT, 0.35]];
export const kickAt = (f: number) => {
  let v = 0;
  for (const [k, amp] of KICKS) { const d = f - k; if (d >= 0 && d < 7) v += amp * (1 - d / 7) * (d % 2 ? -1 : 1); }
  return v;
};
