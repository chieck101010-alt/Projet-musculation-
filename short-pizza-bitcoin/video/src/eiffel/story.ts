// Montage, caméras et événements du short « L'homme qui a vendu la tour Eiffel », calés sur words.json (voix Paul K,
// 56,4 s). Chiffres : BIBLE_STYLE.md (mouvements ease-in-out 28-32 i, dérive lente entre les mouvements, roulis 1,5-6°,
// secousses de 7 i, fondu de 6 i, flash 6 i de montée / 9 i de descente, première coupe avant 1,2 s).
import WORDS from "./words.json";
import { V3, glide, lerp, lerp3, clamp01 } from "./kit";

export const FPS = 30;
export const TOTAL = 1740;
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

export type SetId = "tour" | "tourOr" | "paris" | "salon" | "paquebot" | "alcatraz";
export type GradeId = "salon" | "dusk" | "golden" | "day" | "night" | "studio";
/** ease : g = ease-in-out (défaut), l = linéaire (dérive), i = accélère, o = freine */
export type Key = { f: number; p: V3; l: V3; fov?: number; roll?: number; e?: "g" | "l" | "i" | "o" };
export type Seg = { a: number; b: number; set: SetId; grade: GradeId; keys: Key[]; fadeIn?: number };

// ---------- temps clés (images) ----------
export const T = {
  vendu: W("vendu"), plainte: W("plainte"), an: W("1925"), lustig: W("lustig"), lit: W("lit"), journal: W("journal"),
  coute: W("coûte"), fortune: W("fortune"), entretenir: W("entretenir"), fonct: W("fonctionnaire"), reunit: W("réunit"),
  palace: W("palace"), top: W("top"), tour2: WX("tour", 2), demontee: W("démontée"), sept: W("sept"), tonnes: W("tonnes"), vendre: W("vendre"),
  andre: W("andré"), reve: W("rêve"), contrat: W("contrat"), comment: W("comment"), eh: W("eh"), mal: W("mal"), et3: WX("et", 2),
  reclame: W("réclame"), pot: W("pot-de-vin"), preuve: W("preuve"), fonct2: W("fonctionnaire", 1), billet: W("billet"), vrai: W("vrai"),
  paie: W("paie"), heure: W("heure"), tard: W("tard"), lustig3: W("lustig", 2), quitte: W("quitté"), france: W("france"),
  poisson3: W("poisson", 2), honte: W("honte"), jamais: W("jamais"), plainte2: W("plainte", 1), mois: W("mois"), recommence: W("recommence"),
  mefie: W("méfie"), file: W("file"), amerique: W("amérique"), alcatraz: W("alcatraz"), fausse: W("fausse"), monnaie: W("monnaie"),
  toi2: WX("toi", 1), aurais: W("l'aurais"), achetee: W("achetée"),
};
export const FLASH_AT = T.vrai; // « c'est forcément un vrai ! » : la révélation
export const VERIFIED_AT = 1696;
export const YEARS: [string, number][] = [["1925", T.an]];
const B = {
  s2: 31, s3: WX("tu", 1) - 1, s4: WX("que", 1) - 1, s5: WX("il", 0) - 1, s5b: W("haut") - 1, s6: WX("et", 1) - 1, s7: WX("dans", 1) + 9,
  s7b: T.top - 3, s7c: T.tour2 - 8, s7d: T.sept - 2, s8: W("l'un") - 1, s8b: T.reve - 2, s9: WX("mais", 0) - 1, s10: T.eh - 1, s10b: T.et3 - 3,
  s11: W("pour", 1) - 1, s12: WX("il", 1) - 1, s12b: T.heure - 6, s13: T.poisson3 - 1, s14: WX("un", 6) - 1, s14b: WX("mais", 1) - 1, s14c: 1514,
  s14d: 1537, s15: WX("il", 3) - 1, s15b: WX("pour", 2) - 2, s16: WX("et", 5) - 1, s16b: VERIFIED_AT,
};
export const BOUNDS = B;

// ---------- positions partagées avec les décors ----------
/** la limousine sur le Champ-de-Mars (plan 8) : position z de l'avant de la voiture */
export const carZ = (f: number) => (f < B.s8b ? lerp(156, 131, clamp01((f - B.s8) / (B.s8b - B.s8))) : lerp(131, 126, glide((f - B.s8b) / (B.s9 - B.s8b))));
export const CAR_X = 6;
/** la limousine de la fuite (plan 12b), le long du boulevard vers -x */
export const fleeX = (f: number) => (f < T.lustig3 + 8 ? 2 : 2 - 0.12 * (f - T.lustig3 - 8) ** 1.5);
/** Lustig qui court (plan 14c) */
export const runX = (f: number) => lerp(-11.3, -16.0, clamp01((f - B.s14c) / (B.s14d - B.s14c)));

// ---------- segments ----------
const L = "l" as const;
const carKeys = (): Key[] => { const k: Key[] = []; for (let f = B.s8; f <= B.s8b; f += 6) { const z = carZ(f); k.push({ f, p: [CAR_X + 0.6, 1.9, z + 7.5], l: [CAR_X + 0.4, 3.5, z - 25], fov: 50, roll: lerp(-2, -3.5, (f - B.s8) / (B.s8b - B.s8)), e: L }); } return k; };
const carCU = (): Key[] => { const k: Key[] = []; for (let f = B.s8b; f <= B.s9; f += 6) { const z = carZ(f), q = (f - B.s8b) / (B.s9 - B.s8b); k.push({ f, p: [CAR_X + lerp(3.6, 3.2, q), 2.0, z + 1.2], l: [CAR_X + 0.3, 1.95, z + 1.1], fov: 42, roll: 2.5, e: L }); } return k; };
export const SEGS: Seg[] = [
  // 1. accroche : contre-plongée au crépuscule sur un pied de la tour, l'écriteau « VENDUE ! » cloué dessus
  { a: 0, b: B.s2, set: "tour", grade: "dusk", keys: [
    { f: 0, p: [48.3, 1.5, 67.0], l: [48.05, 3.45, 61.4], fov: 52, roll: -4 },
    { f: B.s2, p: [48.25, 1.45, 66.4], l: [48.05, 3.45, 61.4], fov: 50, roll: -5, e: L } ] },
  // 2. plan large au pied de la tour : Lustig compte la liasse, Poisson serre le contrat, regarde la tour… puis se cache
  { a: B.s2, b: B.s3, set: "tour", grade: "dusk", keys: [
    { f: B.s2, p: [0.1, 1.2, 82.2], l: [0.1, 6.5, 55], fov: 52, roll: 2 },
    { f: 112, p: [0.1, 1.22, 81.4], l: [0.1, 6.7, 55], roll: 2.5, e: L },
    { f: 140, p: [1.0, 1.45, 78.6], l: [0.95, 1.4, 74.6], fov: 44, roll: -3 },
    { f: B.s3, p: [1.0, 1.45, 78.1], l: [0.95, 1.4, 74.6], roll: -4, e: L } ] },
  // 3. (fondu) 1925, terrasse de café au crépuscule : Lustig baisse son journal, la tour au bout de la rue ; on plonge dans la une
  { a: B.s3, b: B.s4, set: "paris", grade: "dusk", fadeIn: 6, keys: [
    { f: B.s3 - 6, p: [9.6, 1.2, 4.5], l: [8.2, 3.5, -9], fov: 50, roll: 3 },
    { f: 222, p: [9.4, 1.2, 4.1], l: [8.2, 3.5, -9], roll: 3.5, e: L },
    { f: 250, p: [7.4, 1.25, 0.0], l: [7.6, 1.05, -3.0], fov: 44, roll: -2 },
    { f: 274, p: [7.45, 1.25, -0.3], l: [7.6, 1.05, -3.0], roll: -2.5, e: L },
    { f: B.s4, p: [7.6, 1.24, -1.55], l: [7.6, 1.24, -2.75], fov: 40, roll: 2 } ] },
  // 4. la tour : la caméra monte le long d'un pied, les peintres suspendus repeignent, les pièces tombent des seaux
  { a: B.s4, b: B.s5, set: "tour", grade: "dusk", keys: [
    { f: B.s4, p: [46.9, 15.5, 63], l: [46.1, 18.8, 55], fov: 50, roll: -3 },
    { f: B.s5, p: [49.2, 32, 57.5], l: [48.2, 34.2, 49], fov: 50, roll: 3 } ] },
  // 5. la chambre du palace : Lustig s'arrange devant le miroir…
  { a: B.s5, b: B.s5b, set: "salon", grade: "salon", keys: [
    { f: B.s5, p: [-2.9, 1.55, -1.8], l: [-5.0, 1.45, -1.85], fov: 46, roll: 2 },
    { f: B.s5b, p: [-3.15, 1.55, -1.82], l: [-5.0, 1.45, -1.85], roll: 2.5, e: L } ] },
  // 5b. …et tamponne la lettre à en-tête du ministère des Postes (« fonctionnaire » : le sceau)
  { a: B.s5b, b: B.s6, set: "salon", grade: "salon", keys: [
    { f: B.s5b, p: [-4.99, 1.74, 3.17], l: [-4.99, 0.79, 2.97], fov: 42, roll: -3 },
    { f: B.s6, p: [-4.99, 1.62, 3.15], l: [-4.99, 0.79, 2.97], roll: -4, e: L } ] },
  // 6. place de la Concorde : l'obélisque, puis la façade du Crillon où entrent les ferrailleurs
  { a: B.s6, b: B.s7, set: "paris", grade: "dusk", keys: [
    { f: B.s6, p: [396, 1.4, 24], l: [400, 17, 0], fov: 52, roll: -3 },
    { f: 470, p: [396.3, 1.45, 22.5], l: [400, 17.5, 0], roll: -3.5, e: L },
    { f: 500, p: [400.3, 1.6, -68.5], l: [400, 2.6, -90], fov: 50, roll: 2 },
    { f: B.s7, p: [400.3, 1.6, -71], l: [400, 2.6, -90], roll: 2.5, e: L } ] },
  // 7. le salon doré : la réunion secrète
  { a: B.s7, b: B.s7b, set: "salon", grade: "salon", keys: [
    { f: B.s7, p: [4.6, 1.9, 0.2], l: [-2.9, 1.25, 0], fov: 50, roll: -2 },
    { f: B.s7b, p: [4.25, 1.85, 0.15], l: [-2.9, 1.25, 0], roll: -2.5, e: L } ] },
  { a: B.s7b, b: B.s7c, set: "salon", grade: "salon", keys: [
    { f: B.s7b, p: [-1.0, 1.6, 0.25], l: [-2.85, 1.55, 0], fov: 40, roll: 3 },
    { f: B.s7c, p: [-1.15, 1.6, 0.25], l: [-2.85, 1.55, 0], roll: 4, e: L } ] },
  { a: B.s7c, b: B.s7d, set: "salon", grade: "salon", keys: [
    { f: B.s7c, p: [-0.15, 2.45, 0], l: [-0.72, 0.8, 0], fov: 46, roll: -2 },
    { f: B.s7d, p: [-0.2, 2.3, 0], l: [-0.72, 0.8, 0], roll: -3, e: L } ] },
  { a: B.s7d, b: B.s8, set: "salon", grade: "salon", keys: [
    { f: B.s7d, p: [4.4, 1.85, 0.2], l: [-2.2, 1.95, 1.05], fov: 52, roll: 2 },
    { f: 660, p: [4.2, 1.85, 0.2], l: [-2.2, 1.95, 1.05], roll: 2.5, e: L },
    { f: 682, p: [2.7, 1.35, 0.05], l: [0.4, 1.05, -0.2], fov: 46, roll: -2 },
    { f: B.s8, p: [2.6, 1.35, 0.05], l: [0.4, 1.05, -0.2], roll: -2.5, e: L } ] },
  // 8. la limousine fonce vers la tour sur le Champ-de-Mars ; gros plan sur Poisson qui rêve à la vitre
  { a: B.s8, b: B.s8b, set: "tour", grade: "dusk", keys: carKeys() },
  { a: B.s8b, b: B.s9, set: "tour", grade: "dusk", keys: carCU() },
  // 9. au pied de la tour, Poisson se tourne vers nous : « ? »
  { a: B.s9, b: B.s10, set: "tour", grade: "dusk", keys: [
    { f: B.s9, p: [1.2, 1.5, 78.0], l: [0.95, 1.45, 74.6], fov: 44, roll: -2 },
    { f: B.s10, p: [1.13, 1.5, 77.4], l: [0.95, 1.45, 74.6], fov: 42, roll: -3, e: L } ] },
  // 10. le salon, rideaux tirés : les poches vides… puis la main tendue sous la table
  { a: B.s10, b: B.s10b, set: "salon", grade: "night", keys: [
    { f: B.s10, p: [3.2, 1.5, 0.3], l: [3.2, 1.05, -3.2], fov: 48, roll: 2 },
    { f: 920, p: [3.2, 1.5, 0.0], l: [3.2, 1.05, -3.2], roll: 2.5, e: L },
    { f: 936, p: [2.85, 1.3, -1.4], l: [2.75, 1.1, -3.3], fov: 46, roll: -2 },
    { f: B.s10b, p: [2.85, 1.3, -1.55], l: [2.75, 1.1, -3.3], roll: -3, e: L } ] },
  { a: B.s10b, b: B.s11, set: "salon", grade: "night", keys: [
    { f: B.s10b, p: [3.75, 1.25, -1.6], l: [3.0, 0.95, -3.3], fov: 48, roll: 3 },
    { f: B.s11, p: [3.68, 1.25, -1.72], l: [3.0, 0.95, -3.3], roll: 4, e: L } ] },
  // 11. gros plan Poisson : l'ampoule, la bulle du guichet, le tampon « VRAI ! » (flash)
  { a: B.s11, b: B.s12, set: "salon", grade: "night", keys: [
    { f: B.s11, p: [3.72, 1.35, -1.5], l: [3.68, 1.4, -3.3], fov: 46, roll: -2 },
    { f: 1050, p: [3.74, 1.36, -1.65], l: [3.7, 1.42, -3.3], roll: -2.5, e: L },
    { f: T.fonct2 - 3, p: [3.9, 1.6, -0.9], l: [3.9, 1.75, -3.2], fov: 50, roll: 2 },
    { f: B.s12, p: [3.9, 1.6, -1.05], l: [3.9, 1.75, -3.2], roll: 2.5, e: L } ] },
  // 12. il paie (l'enveloppe change de main)… la limousine démarre en trombe, l'horloge avance d'une heure, « AUTRICHE »
  { a: B.s12, b: B.s12b, set: "salon", grade: "night", keys: [
    { f: B.s12, p: [3.2, 1.55, -0.2], l: [3.2, 1.05, -3.3], fov: 50, roll: -2 },
    { f: B.s12b, p: [3.2, 1.5, -0.45], l: [3.2, 1.05, -3.3], roll: -3, e: L } ] },
  { a: B.s12b, b: B.s13, set: "paris", grade: "dusk", keys: [
    { f: B.s12b, p: [-2.5, 2.8, 8.6], l: [-5.6, 3.7, 13.2], fov: 40, roll: 2 },
    { f: T.tard + 4, p: [-2.6, 2.75, 8.4], l: [-5.6, 3.7, 13.2], roll: 2.5, e: L },
    { f: T.lustig3 + 2, p: [5.6, 1.25, 9.6], l: [1.2, 1.35, 4.2], fov: 48, roll: -2 },
    { f: 1252, p: [4.6, 1.3, 9.8], l: [-6, 1.45, 4.6], fov: 48, roll: -3 },
    { f: B.s13, p: [4.0, 1.3, 10], l: [-34, 2.2, 5], fov: 48, roll: -3 } ] },
  // 13. (fondu) devant le poste de police : il hésite, rougit, fait demi-tour, le chapeau sur le visage
  { a: B.s13, b: B.s14, set: "paris", grade: "dusk", fadeIn: 6, keys: [
    { f: B.s13 - 6, p: [-18.4, 1.45, 6.2], l: [-21.6, 2.1, -5], fov: 48, roll: 2 },
    { f: 1306, p: [-18.6, 1.45, 5.6], l: [-21.6, 2.1, -5], roll: 2.5, e: L },
    { f: 1328, p: [-20.5, 1.55, 1.2], l: [-21.3, 1.55, -2.6], fov: 44, roll: -3 },
    { f: B.s14, p: [-20.5, 1.55, 1.6], l: [-21.0, 1.5, -2.0], roll: -4, e: L } ] },
  // 14. rafale : Lustig recommence avec un autre ferrailleur… qui se méfie ; le sergent de ville siffle ; le paquebot
  { a: B.s14, b: B.s14b, set: "salon", grade: "salon", keys: [
    { f: B.s14, p: [4.4, 1.85, -0.1], l: [-2.9, 1.25, -0.4], fov: 50, roll: 2 },
    { f: 1418, p: [4.1, 1.85, -0.1], l: [-2.9, 1.25, -0.4], roll: 2.5, e: L },
    { f: 1436, p: [-1.15, 1.6, 0.25], l: [-2.85, 1.5, 0], fov: 42, roll: -2 },
    { f: B.s14b, p: [-1.25, 1.6, 0.25], l: [-2.85, 1.5, 0], roll: -3, e: L } ] },
  { a: B.s14b, b: B.s14c, set: "salon", grade: "salon", keys: [
    { f: B.s14b, p: [0.3, 1.3, -0.45], l: [-1.3, 1.15, -1.08], fov: 44, roll: 3 },
    { f: B.s14c, p: [0.0, 1.3, -0.55], l: [-1.3, 1.15, -1.08], fov: 42, roll: 4, e: L } ] },
  { a: B.s14c, b: B.s14d, set: "paris", grade: "dusk", keys: [
    { f: B.s14c, p: [-10.8, 1.4, 5.6], l: [-11.2, 1.3, -1.5], fov: 55, roll: -3 },
    { f: B.s14d, p: [-12.0, 1.4, 5.6], l: [-12.4, 1.3, -1.5], roll: -4, e: L } ] },
  { a: B.s14d, b: B.s15, set: "paquebot", grade: "day", keys: [
    { f: B.s14d, p: [0.9, 1.55, 0.2], l: [-3, 4.5, 40], fov: 48, roll: 3 },
    { f: B.s15, p: [0.6, 1.55, 0.9], l: [-3, 4.0, 40], roll: 4, e: L } ] },
  // 15. (fondu) Alcatraz la nuit, le phare balaie la baie ; la cellule, le faux billet, la fiche d'écrou
  { a: B.s15, b: B.s15b, set: "alcatraz", grade: "night", fadeIn: 6, keys: [
    { f: B.s15 - 6, p: [-70, 14, 300], l: [0, 28, 0], fov: 40, roll: -2 },
    { f: B.s15b, p: [-46, 20, 215], l: [0, 30, 0], fov: 40, roll: -3.5 } ] },
  { a: B.s15b, b: B.s16, set: "alcatraz", grade: "dusk", keys: [
    { f: B.s15b, p: [1000.45, 1.5, 3.3], l: [1000.5, 1.45, -0.5], fov: 44, roll: 2 },
    { f: B.s16, p: [1000.45, 1.5, 2.8], l: [1000.5, 1.45, -0.5], roll: 3, e: L } ] },
  // 16. retour au pied de la tour au coucher du soleil : l'écriteau tombe, Lustig nous fait un clin d'œil ; la tour, intacte
  { a: B.s16, b: B.s16b, set: "tourOr", grade: "golden", keys: [
    { f: B.s16, p: [47.45, 1.55, 70.4], l: [47.4, 1.9, 62], fov: 48, roll: -2 },
    { f: B.s16b, p: [47.45, 1.52, 69.9], l: [47.4, 1.9, 62], roll: -3, e: L } ] },
  { a: B.s16b, b: TOTAL, set: "tourOr", grade: "golden", keys: [
    { f: B.s16b, p: [22, 2.2, 450], l: [0, 140, 0], fov: 40, roll: 0 },
    { f: TOTAL, p: [18, 2.2, 430], l: [0, 141, 0], fov: 40, roll: 0, e: L } ] },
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
export const KICKS: [number, number][] = [[2, 0.45], [T.fonct, 0.45], [T.sept, 0.4], [T.tonnes, 0.25], [T.pot, 0.25], [FLASH_AT, 0.8], [FLASH_AT + 6, 0.4],
  [T.heure, 0.3], [T.lustig3 + 6, 0.35], [T.jamais, 0.2], [T.recommence, 0.3], [T.mefie, 0.25], [T.amerique, 0.3], [T.alcatraz, 0.4], [T.fausse, 0.3], [1667, 0.45], [VERIFIED_AT, 0.35]];
export const kickAt = (f: number) => {
  let v = 0;
  for (const [k, amp] of KICKS) { const d = f - k; if (d >= 0 && d < 7) v += amp * (1 - d / 7) * (d % 2 ? -1 : 1); }
  return v;
};
