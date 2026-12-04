// Montage, caméras et événements du short « Les frères McDonald », tous calés sur words.json (voix Paul K resserrée, 55,0 s).
// Chiffres : BIBLE_STYLE.md (mouvements ease-in-out 28-32 i, dérive lente entre les mouvements, roulis 1,5-6°,
// secousses de 7 i, fondu de 6 i, flash 6 i de montée / 9 i de descente).
import WORDS from "./words.json";
import { V3, glide, lerp, lerp3, clamp01 } from "./kit";

export const FPS = 30;
export const TOTAL = 1680;
export type Word = { w: string; s: number; e: number };
export const WD = WORDS as Word[];
/** image du début du n-ième mot qui commence par `w` */
export const W = (w: string, n = 0) => {
  const hits = WD.filter((x) => x.w.toLowerCase().replace(/[.,:;?!«»…]/g, "").trim().startsWith(w.toLowerCase()));
  const h = hits[n] ?? hits[hits.length - 1];
  if (!h) throw new Error("mot introuvable " + w);
  return Math.round(h.s * FPS);
};
/** image du début du n-ième mot exactement égal à `w` (sans ponctuation) */
export const WX = (w: string, n = 0) => {
  const hits = WD.filter((x) => x.w.toLowerCase().replace(/[.,:;?!«»…]/g, "").trim() === w.toLowerCase());
  const h = hits[n];
  if (!h) throw new Error("mot introuvable " + w);
  return Math.round(h.s * FPS);
};

export type SetId = "stand" | "standDusk" | "standNight" | "office" | "phone" | "bigm" | "city";
export type GradeId = "dusk" | "day" | "golden" | "flashback" | "night" | "office";
/** ease : g = ease-in-out (défaut), l = linéaire (dérive), i = accélère, o = freine */
export type Key = { f: number; p: V3; l: V3; fov?: number; roll?: number; e?: "g" | "l" | "i" | "o" };
export type Seg = { a: number; b: number; set: SetId; grade: GradeId; keys: Key[]; fadeIn?: number };

// ---------- temps clés ----------
export const FLASH_AT = W("mcdonald", 3); // « Kroc ouvre un McDonald's à deux pas » : le McDonald's d'en face s'allume
export const YEARS: [string, number][] = [["1948", W("1948")], ["1954", W("1954")], ["1961", W("1961")]];
const B = { s2: 30, s2b: W("leur", 0) - 1, s3: W("tu", 1) - 1, s4: W("en", 2) - 1, s4b: W("ils", 0) - 1, s5: W("kroc", 1) - 1, s6: W("en", 4) - 1,
  s6b: W("les", 1) - 1, s7: W("mais") - 1, s7b: W("eh") - 1, s8: W("c'est") - 1, s9: W("leur", 3) - 1, s10: W("oui") - 1, s11: W("bref") - 1,
  s12: W("aujourd'hui") - 1, s12b: W("brille") - 1, s12c: W("45") - 1, s12d: W("sauf") - 1, s13: W("et", 5) - 1 };
export const BOUNDS = B;

// ---------- segments ----------
const L = "l" as const, O = "o" as const;
export const SEGS: Seg[] = [
  // 1. accroche : les deux frères, fiers, sous leur enseigne (contre-plongée)
  { a: 0, b: B.s2, set: "stand", grade: "day", keys: [
    { f: 0, p: [0.25, 1.2, 9.7], l: [0.0, 2.2, 5.0], fov: 54, roll: -3 },
    { f: B.s2, p: [0.22, 1.22, 9.35], l: [0.0, 2.22, 5.0], fov: 53, roll: -4, e: L } ] },
  // 2. les lettres de l'enseigne basculent une à une et s'écrasent devant eux
  { a: B.s2, b: B.s2b, set: "stand", grade: "day", keys: [
    { f: B.s2, p: [0.0, 3.4, 11.8], l: [0.0, 4.2, 4.5], fov: 54, roll: 2 },
    { f: 66, p: [0.0, 3.35, 11.4], l: [0.0, 4.15, 4.5], roll: 2.5, e: L },
    { f: 96, p: [-0.4, 2.2, 11.6], l: [0.0, 1.6, 5.5], fov: 52, roll: -2 },
    { f: B.s2b, p: [-0.45, 2.15, 11.2], l: [0.0, 1.6, 5.5], roll: -2.5, e: L } ] },
  // 2b. les visages des frères se décomposent, les dernières lettres tombent
  { a: B.s2b, b: B.s3, set: "stand", grade: "day", keys: [
    { f: B.s2b, p: [0.15, 1.45, 9.7], l: [0.0, 1.4, 5.5], fov: 42, roll: 3 },
    { f: B.s3, p: [0.12, 1.47, 9.3], l: [0.0, 1.42, 5.5], fov: 41, roll: 4, e: L } ] },
  // 3. (fondu) plan-séquence 1948 : vol au-dessus des palmiers, les frères au guichet, on passe le guichet, la cuisine-usine, « 15 ¢ »
  { a: B.s3, b: B.s4, set: "stand", grade: "day", fadeIn: 6, keys: [
    { f: B.s3 - 6, p: [-40, 27, 48], l: [0, 2, 2], fov: 50, roll: 3 },
    { f: 196, p: [-13, 7.5, 23], l: [0, 2.2, 3], fov: 48, roll: 4 },
    { f: 246, p: [-1.9, 1.9, 10.2], l: [0, 1.35, 4.4], fov: 48, roll: -2 },
    { f: 270, p: [-1.2, 1.8, 8.4], l: [0, 1.4, 3.8], roll: -2.5, e: L },
    { f: 300, p: [0, 1.74, 3.4], l: [0, 1.5, 0.0], fov: 50, roll: 2 },
    { f: 332, p: [2.3, 1.66, 1.4], l: [1.2, 1.15, -1.3], fov: 50, roll: 3 },
    { f: 382, p: [-0.4, 1.6, 1.1], l: [-1.4, 1.1, -0.8], roll: -2 },
    { f: 412, p: [-1.3, 1.6, 1.7], l: [-2.05, 1.35, -0.6], fov: 50, roll: -3 },
    { f: B.s4, p: [-1.35, 1.58, 1.45], l: [-2.05, 1.35, -0.6], roll: -3.5, e: L } ] },
  // 4. (fondu) 1954 : la berline de Ray Kroc arrive, il sort avec son carton de Multimixer et débarque
  { a: B.s4, b: B.s4b, set: "stand", grade: "day", fadeIn: 6, keys: [
    { f: B.s4 - 6, p: [8, 1.2, 14.5], l: [-6, 1.0, 9.6], fov: 46, roll: 2 },
    { f: 490, p: [6.5, 1.15, 14.0], l: [-5, 1.0, 9.6], roll: 2.5, e: L },
    { f: 520, p: [0.9, 1.45, 6.1], l: [-3.4, 1.25, 8.7], fov: 44, roll: -2 },
    { f: 552, p: [0.75, 1.47, 6.35], l: [-3.2, 1.28, 8.6], roll: -2.5, e: L },
    { f: B.s4b, p: [1.8, 1.65, 9.8], l: [-0.6, 1.45, 5.6], fov: 46, roll: 3 } ] },
  // 4b. dans la cuisine : travelling le long des huit Multimixer (1 à 8) jusqu'au visage de Kroc derrière la vitre
  { a: B.s4b, b: B.s5, set: "stand", grade: "day", keys: [
    { f: B.s4b, p: [1.6, 2.2, 1.6], l: [1.5, 1.1, 4.83], fov: 44, roll: -2 },
    { f: 600, p: [0.15, 2.28, 1.75], l: [0.05, 1.1, 4.83], roll: 1, e: L },
    { f: W("huit") - 2, p: [-1.14, 2.3, 1.8], l: [-1.14, 1.1, 4.83], fov: 42, roll: 3, e: L },
    { f: B.s5, p: [-1.14, 2.28, 2.0], l: [-1.14, 1.12, 4.83], fov: 40, roll: 4, e: L } ] },
  // 5. le bureau de Kroc : il devient leur agent ; les arches poussent sur la carte d'ouest en est
  { a: B.s5, b: B.s6, set: "office", grade: "office", keys: [
    { f: B.s5, p: [0.1, 1.75, 3.3], l: [-0.8, 1.25, -0.3], fov: 46, roll: -2 },
    { f: 676, p: [-0.1, 1.78, 3.0], l: [-0.85, 1.25, -0.3], roll: -2.5, e: L },
    { f: 706, p: [-1.4, 2.95, 1.75], l: [-1.4, 0.87, 0.2], fov: 46, roll: 3 },
    { f: B.s6, p: [-1.42, 2.65, 1.35], l: [-1.4, 0.87, 0.15], roll: 4, e: L } ] },
  // 6. (fondu) 1961 : Kroc signe le contrat, « VENDU »
  { a: B.s6, b: B.s6b, set: "office", grade: "office", fadeIn: 6, keys: [
    { f: B.s6 - 6, p: [-1.5, 1.85, 2.4], l: [0.6, 1.1, -0.9], fov: 46, roll: 2 },
    { f: 790, p: [-1.3, 1.82, 2.1], l: [0.6, 1.1, -0.9], roll: 2.5, e: L },
    { f: 812, p: [-0.65, 1.55, 0.95], l: [0.4, 1.0, -0.65], fov: 44, roll: -2 },
    { f: B.s6b, p: [-0.6, 1.54, 0.85], l: [0.4, 1.0, -0.65], roll: -2.5, e: L } ] },
  // 6b. les frères et leurs sacs : « Un million chacun, plus les impôts »
  { a: B.s6b, b: B.s7, set: "office", grade: "office", keys: [
    { f: B.s6b, p: [1.42, 1.5, 1.7], l: [1.42, 1.25, -1.2], fov: 46, roll: 2 },
    { f: B.s7, p: [1.42, 1.52, 1.3], l: [1.42, 1.28, -1.2], roll: 3, e: L } ] },
  // 7. « Mais pourquoi ils perdent leur nom ? » : points d'interrogation
  { a: B.s7, b: B.s7b, set: "office", grade: "office", keys: [
    { f: B.s7, p: [1.45, 1.62, 1.5], l: [1.42, 1.5, -1.7], fov: 44, roll: -3 },
    { f: B.s7b, p: [1.45, 1.62, 1.15], l: [1.42, 1.52, -1.7], roll: -4, e: L } ] },
  // 7b. le contrat : la ligne « NOM : McDONALD'S » s'allume et glisse vers Kroc, qui sourit
  { a: B.s7b, b: B.s8, set: "office", grade: "office", keys: [
    { f: B.s7b, p: [0.62, 1.5, -0.05], l: [0.5, 0.84, -0.64], fov: 40, roll: 2 },
    { f: 984, p: [0.6, 1.45, -0.12], l: [0.5, 0.84, -0.64], roll: 2.5, e: L },
    { f: 1004, p: [0.2, 1.45, 0.2], l: [-0.05, 0.95, -0.58], fov: 42, roll: -2 },
    { f: B.s8, p: [0.7, 1.62, 1.1], l: [-0.05, 1.5, -0.45], fov: 42, roll: 3 } ] },
  // 8. (fondu) la comparaison : le pseudo vendu puis « indisponible »
  { a: B.s8, b: B.s9, set: "phone", grade: "day", fadeIn: 6, keys: [
    { f: B.s8 - 6, p: [0.3, 1.25, 3.9], l: [0.05, 1.1, 0], fov: 46, roll: -2 },
    { f: 1056, p: [0.25, 1.24, 3.5], l: [0.05, 1.1, 0], roll: -2.5, e: L },
    { f: 1080, p: [-0.15, 1.3, 2.6], l: [-0.3, 1.15, 0], fov: 46, roll: 3 },
    { f: B.s9, p: [-0.12, 1.3, 2.4], l: [-0.3, 1.15, 0], roll: 4, e: L } ] },
  // 9. (fondu) 1961 : les employés hissent le panneau THE BIG M, les frères tristes dessous
  { a: B.s9, b: B.s10, set: "stand", grade: "day", fadeIn: 6, keys: [
    { f: B.s9 - 6, p: [2.8, 1.3, 12.0], l: [0, 2.6, 4.0], fov: 50, roll: 2 },
    { f: 1160, p: [2.4, 1.32, 11.4], l: [0, 2.8, 4.0], roll: 2.5, e: L },
    { f: 1192, p: [1.2, 1.5, 10.0], l: [0, 3.1, 3.8], fov: 50, roll: -2 },
    { f: B.s10, p: [1.1, 1.52, 9.6], l: [0, 3.15, 3.8], roll: -2.5, e: L } ] },
  // 10. (fondu) aujourd'hui : le Big M de chez nous s'allume ; la bulle avec la vieille photo, « sûrement » + « ? »
  { a: B.s10, b: B.s11, set: "bigm", grade: "dusk", fadeIn: 6, keys: [
    { f: B.s10 - 6, p: [-2.6, 1.3, 9.5], l: [0.3, 3.3, 0], fov: 50, roll: -2 },
    { f: 1262, p: [-2.2, 1.35, 9.0], l: [0.4, 3.2, 0.2], roll: -2.5, e: L },
    { f: 1292, p: [0.3, 2.2, 7.2], l: [0.8, 2.6, 1.8], fov: 48, roll: 3 },
    { f: B.s11, p: [0.4, 2.35, 6.4], l: [0.6, 2.85, 2.0], roll: 4, e: L } ] },
  // 11. (fondu, crépuscule) en face, le McDonald's de Kroc surgit et s'allume (flash) ; les clients traversent ; FERMÉ
  { a: B.s11, b: B.s12, set: "standDusk", grade: "golden", fadeIn: 6, keys: [
    { f: B.s11 - 6, p: [0.4, 1.35, 8.4], l: [1.5, 3.4, 31], fov: 48, roll: 2 },
    { f: 1372, p: [0.45, 1.4, 8.8], l: [1.5, 3.6, 31], roll: 2.5, e: L },
    { f: 1402, p: [1.0, 5.0, 4.6], l: [0.5, 0.6, 16], fov: 50, roll: -2 },
    { f: W("fermer") - 4, p: [0.95, 4.85, 5.1], l: [0.5, 0.6, 16], roll: -2.5, e: L },
    { f: W("fermer") - 3, p: [2.7, 1.5, 10.0], l: [0.3, 1.7, 4.4], fov: 46, roll: 3 },
    { f: B.s12, p: [2.5, 1.5, 9.4], l: [0.3, 1.75, 4.4], roll: 3.5, e: L } ] },
  // 12. rafale de nuit : la ville s'allume d'arches en vague
  { a: B.s12, b: B.s12b, set: "city", grade: "night", keys: [
    { f: B.s12, p: [-70, 75, 130], l: [0, 0, 0], fov: 50, roll: 3 },
    { f: B.s12b, p: [-52, 62, 104], l: [0, 0, 0], roll: 4, e: L } ] },
  { a: B.s12b, b: B.s12c, set: "city", grade: "night", keys: [
    { f: B.s12b, p: [-245, 4, 15.5], l: [-100, 5.5, 9], fov: 44, roll: -3 },
    { f: B.s12c, p: [-238, 4.4, 15.5], l: [-100, 6, 9], roll: -4, e: L } ] },
  { a: B.s12c, b: B.s12d, set: "city", grade: "night", keys: [
    { f: B.s12c, p: [0, 250, 340], l: [0, 0, -20], fov: 50, roll: 2 },
    { f: B.s12d, p: [0, 235, 318], l: [0, 0, -20], roll: 3, e: L } ] },
  // 12d. « sauf sur le leur » : le Big M éteint, les frères assis sur la marche ; en face, le McDonald's brille
  { a: B.s12d, b: B.s13, set: "standNight", grade: "night", keys: [
    { f: B.s12d, p: [1.0, 1.55, 9.4], l: [0.0, 2.3, 4.0], fov: 46, roll: -2 },
    { f: B.s13, p: [0.9, 1.55, 9.0], l: [0.0, 2.3, 4.0], roll: -2.5, e: L } ] },
  // 13. face caméra : « Et toi, tu aurais signé ? » Dick tend le stylo ; tampon VÉRIFIÉ
  { a: B.s13, b: TOTAL, set: "standNight", grade: "night", keys: [
    { f: B.s13, p: [0.05, 1.45, 8.1], l: [0.0, 1.45, 4.6], fov: 42, roll: 0 },
    { f: TOTAL, p: [0.05, 1.47, 7.6], l: [0.0, 1.47, 4.6], fov: 41, roll: 0, e: L } ] },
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
  return { p: lerp3(a.p, b.p, fu), l: lerp3(a.l, b.l, fu), fov: lerp(carry(i, "fov", 40), carry(ib, "fov", 40), fu), roll: lerp(carry(i, "roll", 0), carry(ib, "roll", 0), fu) };
};

/** secousses (impacts) : signe alterné à chaque image, amorties sur 7 images */
export const KICKS: [number, number][] = [[103, 0.15], [117, 0.18], [131, 0.2], [W("débarque"), 0.3], [W("huit"), 0.35], [W("tout"), 0.3],
  [WX("m", 0), 0.35], [FLASH_AT, 1.0], [FLASH_AT + 6, 0.5], [W("fermer"), 0.3], [W("45"), 0.4]];
export const kickAt = (f: number) => {
  let v = 0;
  for (const [k, amp] of KICKS) { const d = f - k; if (d >= 0 && d < 7) v += amp * (1 - d / 7) * (d % 2 ? -1 : 1); }
  return v;
};
