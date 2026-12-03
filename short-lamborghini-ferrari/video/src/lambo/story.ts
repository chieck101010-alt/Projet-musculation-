// Montage, caméras et événements du short « Lamborghini contre Ferrari », tous calés sur words.json (voix resserrée, 45,0 s).
// Chiffres : BIBLE_STYLE.md (mouvements ease-in-out 28-32 i, dérive lente entre les mouvements, roulis 1,5-6°,
// secousses de 7 i, fondu de 6 i, flash 6 i de montée / 9 i de descente).
import WORDS from "./words.json";
import { V3, glide, lerp, lerp3, clamp01 } from "./kit";

export const FPS = 30;
export const TOTAL = 1358;
export type Word = { w: string; s: number; e: number };
export const WD = WORDS as Word[];
/** image du début du n-ième mot qui commence par `w` */
export const W = (w: string, n = 0) => {
  const hits = WD.filter((x) => x.w.toLowerCase().replace(/[.,:;?!«»…]/g, "").trim().startsWith(w.toLowerCase()));
  const h = hits[n] ?? hits[hits.length - 1];
  if (!h) throw new Error("mot introuvable " + w);
  return Math.round(h.s * FPS);
};

export type SetId = "office" | "country" | "countryGold" | "garage" | "shop" | "factory";
export type GradeId = "dusk" | "day" | "golden" | "flashback" | "night" | "office";
/** ease : g = ease-in-out (défaut), l = linéaire (dérive), i = accélère, o = freine */
export type Key = { f: number; p: V3; l: V3; fov?: number; roll?: number; e?: "g" | "l" | "i" | "o" };
export type Seg = { a: number; b: number; set: SetId; grade: GradeId; keys: Key[]; fadeIn?: number };

// ---------- temps clés ----------
export const FLASH_AT = W("supercar");
const B = { s2: 29, s3: W("tu", 1) - 1, s4: W("ses") - 1, s5: W("furieux") - 1, s6: W("eh") - 1, s7: W("alors") - 1, s8: W("trois") - 1,
  s9: W("le", 2) - 1, s10: W("venait") + 2, s11: W("cauchemar") + 10, s12: W("et", 3) - 1 };
export const BOUNDS = B;

// ---------- segments ----------
const L = "l" as const, I = "i" as const, O = "o" as const;
export const SEGS: Seg[] = [
  // 1. accroche : gros plan sur Enzo, lunettes noires, qui pointe le doigt, méprisant
  { a: 0, b: B.s2, set: "office", grade: "office", keys: [
    { f: 0, p: [-0.75, 1.62, 1.1], l: [0.1, 1.38, -1.75], fov: 42, roll: -3 },
    { f: B.s2, p: [-0.62, 1.62, 0.75], l: [0.1, 1.4, -1.75], fov: 40, roll: -4.5, e: O } ] },
  // 2. la grange : les portes s'ouvrent d'un coup, la supercar orange jaillit dans la paille
  { a: B.s2, b: B.s3, set: "country", grade: "day", keys: [
    { f: B.s2, p: [143.2, 0.5, -6.5], l: [140, 2.1, -17], fov: 46, roll: 4 },
    { f: 54, p: [143.0, 0.48, -7.3], l: [140, 1.9, -17], roll: 4.5, e: L },
    { f: 72, p: [143.4, 0.6, -6.8], l: [137, 0.9, 2], fov: 50, roll: -3 },
    { f: B.s3, p: [143.6, 0.62, -6.6], l: [136, 0.8, 4], roll: -3.5, e: L } ] },
  // 3. (fondu) plan-séquence : la campagne, l'usine de tracteurs, Ferruccio fier, sa GT, trois à-coups
  { a: B.s3, b: B.s4, set: "country", grade: "day", fadeIn: 6, keys: [
    { f: B.s3 - 6, p: [-70, 46, 46], l: [-22, 3, -18], fov: 50, roll: 3 },
    { f: 150, p: [-8.2, 1.9, -2.6], l: [-12.2, 1.55, -10.5], fov: 44, roll: 2 },
    { f: 185, p: [-8.6, 2.0, -2.2], l: [-14, 1.7, -12], roll: 3, e: L },
    { f: 212, p: [-3.2, 2.2, -1.2], l: [-6.8, 1.0, -8.4], fov: 42, roll: -2 },
    { f: 244, p: [-2.8, 2.1, -0.8], l: [-6, 1.0, -8], roll: -2.5, e: L },
    { f: 272, p: [2.5, 2.0, 6.2], l: [-0.5, 1.0, -4.2], fov: 44, roll: -3 },
    { f: 300, p: [8.5, 1.8, 6.6], l: [4.6, 0.95, -2.4], roll: 2 },
    { f: 330, p: [12.5, 1.6, 5.6], l: [8.6, 0.95, -1.8], roll: 3.5 },
    { f: B.s4, p: [13.6, 1.45, 3.6], l: [10.8, 1.1, -1.6], fov: 40, roll: 4.5 } ] },
  // 4. le garage : les mécanos sortent les deux disques, « = »
  { a: B.s4, b: B.s5, set: "garage", grade: "day", keys: [
    { f: B.s4, p: [0, 1.95, 5.6], l: [0, 1.1, -0.6], fov: 50, roll: -2 },
    { f: 400, p: [0, 1.8, 4.9], l: [0, 1.12, -0.3], roll: -2.5, e: L },
    { f: 430, p: [0, 1.38, 2.6], l: [0, 1.22, 0.25], fov: 44, roll: 2 },
    { f: B.s5, p: [0, 1.36, 2.3], l: [0, 1.22, 0.25], roll: 3, e: L } ] },
  // 5. (fondu) le bureau : Ferruccio entre furieux, Enzo répond, Ferruccio fulmine (vapeur)
  { a: B.s5, b: B.s6, set: "office", grade: "office", fadeIn: 6, keys: [
    { f: B.s5 - 6, p: [-2.1, 1.85, 2.5], l: [0.9, 1.15, -0.5], fov: 54, roll: 2 },
    { f: 488, p: [-1.9, 1.8, 2.3], l: [0.8, 1.15, -0.55], roll: 2.5, e: L },
    { f: 518, p: [-0.95, 1.72, 1.0], l: [0.15, 1.45, -1.6], fov: 46, roll: -1 },
    { f: 538, p: [-0.4, 1.66, -0.2], l: [0.05, 1.55, -1.75], fov: 40, roll: -3 },
    { f: 584, p: [-0.34, 1.65, -0.35], l: [0.05, 1.56, -1.75], roll: -4, e: L },
    { f: 612, p: [-0.7, 1.75, 0.7], l: [-1.4, 1.6, -1.1], fov: 48, roll: 3 },
    { f: 642, p: [-0.62, 1.74, 0.55], l: [-1.4, 1.6, -1.1], roll: 3.5, e: L },
    { f: 660, p: [0.25, 1.62, 1.45], l: [1.05, 1.5, 0.05], fov: 40, roll: 4 },
    { f: B.s6, p: [0.42, 1.6, 1.15], l: [1.05, 1.5, 0.05], fov: 38, roll: 5, e: L } ] },
  // 6. les étiquettes (10 lires / 1 000 lires), puis l'ampoule à 100 € et le client
  { a: B.s6, b: B.s7, set: "shop", grade: "day", keys: [
    { f: B.s6, p: [-2.4, 1.6, 2.7], l: [-2.4, 1.4, 0], fov: 48, roll: -2 },
    { f: 760, p: [-2.35, 1.55, 2.5], l: [-2.35, 1.4, 0], roll: -2.5, e: L },
    { f: 790, p: [-1.8, 1.45, 1.9], l: [-1.65, 1.35, 0], fov: 44, roll: 2 },
    { f: 818, p: [-1.75, 1.44, 1.8], l: [-1.65, 1.35, 0], roll: 2.5, e: L },
    { f: 848, p: [0.9, 1.5, 2.5], l: [0.9, 1.25, -0.3], fov: 46, roll: -2 },
    { f: 868, p: [0.85, 1.52, 2.3], l: [0.75, 1.3, -0.1], roll: -2.5, e: L },
    { f: B.s7, p: [0.55, 1.6, 1.8], l: [0.35, 1.5, 0.3], fov: 42, roll: 3 } ] },
  // 7. (fondu, lumière dorée) la nouvelle usine 1963, le peintre et le taureau, puis le ciel du Taureau
  { a: B.s7, b: B.s8, set: "factory", grade: "golden", fadeIn: 6, keys: [
    { f: B.s7 - 6, p: [-1.5, 1.7, 25], l: [-1.5, 4.6, 0], fov: 46, roll: 2 },
    { f: 935, p: [-2, 1.9, 22.5], l: [-2, 4.6, 0], roll: 2.5, e: L },
    { f: 968, p: [-4.2, 3.3, 10.5], l: [-5.6, 4.2, 0], fov: 44, roll: -2 },
    { f: 1000, p: [-4.6, 3.6, 8.6], l: [-6.0, 4.3, 0], roll: -3, e: L },
    { f: 1018, p: [-4.7, 3.6, 8.4], l: [-6.0, 4.4, 0], roll: -3, e: L },
    { f: B.s8, p: [-5, 2.6, 10], l: [-6, 70, -26], fov: 52, roll: 2 } ] },
  // 8. la porte du garage se lève : la supercar, phares allumés ; flash sur « supercar »
  { a: B.s8, b: B.s9, set: "factory", grade: "golden", keys: [
    { f: B.s8, p: [7.3, 0.45, 7.0], l: [6, 1.35, 0], fov: 46, roll: 4 },
    { f: 1130, p: [6.9, 0.48, 5.4], l: [6, 1.15, -1], fov: 44, roll: 3, e: L },
    { f: B.s9, p: [7.2, 0.5, 6.6], l: [6, 0.9, 0], fov: 48, roll: 5, e: O } ] },
  // 9. rafale 1/3 : Ferruccio souriant sur son tracteur
  { a: B.s9, b: B.s10, set: "countryGold", grade: "golden", keys: [
    { f: B.s9, p: [65.8, 2.0, -9.8], l: [62.2, 1.9, -14], fov: 42, roll: 3 },
    { f: B.s10, p: [65.4, 1.98, -10.3], l: [62.2, 1.9, -14], fov: 41, roll: 3.5, e: L } ] },
  // 10. rafale 2/3 : la supercar double la GT
  { a: B.s10, b: B.s11, set: "countryGold", grade: "golden", keys: [
    { f: B.s10, p: [33, 0.6, 7.5], l: [27, 0.9, 0], fov: 50, roll: -3 },
    { f: B.s11, p: [33.5, 0.6, 7.5], l: [42, 0.9, 0], fov: 50, roll: 3, e: I } ] },
  // 11. rafale 3/3 : les lunettes d'Enzo glissent sur son nez
  { a: B.s11, b: B.s12, set: "office", grade: "office", keys: [
    { f: B.s11, p: [-0.28, 1.63, -0.5], l: [0.04, 1.58, -1.75], fov: 38, roll: 2 },
    { f: B.s12, p: [-0.24, 1.63, -0.62], l: [0.04, 1.6, -1.75], fov: 37, roll: 3, e: L } ] },
  // 12. face à face au coucher du soleil : team Ferrari ou team Lamborghini ?
  { a: B.s12, b: TOTAL, set: "countryGold", grade: "golden", keys: [
    { f: B.s12, p: [40.3, 1.0, 8.6], l: [40.3, 1.15, 0], fov: 50, roll: 0 },
    { f: TOTAL, p: [40.3, 1.35, 10.6], l: [40.3, 1.3, 0], fov: 50, roll: 0, e: L } ] },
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
export const KICKS: [number, number][] = [[W("lâche"), 0.3], [W("encore", 0), 0.3], [W("encore", 1), 0.35], [W("furieux"), 0.3], [W("tracteur", 2), 0.35],
  [FLASH_AT, 1.0], [FLASH_AT + 6, 0.5], [W("cauchemar"), 0.4]];
export const kickAt = (f: number) => {
  let v = 0;
  for (const [k, amp] of KICKS) { const d = f - k; if (d >= 0 && d < 7) v += amp * (1 - d / 7) * (d % 2 ? -1 : 1); }
  return v;
};
