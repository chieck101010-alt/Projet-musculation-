// Montage, caméras et événements du short « Napoléon n'était pas petit », tous calés sur words.json (voix Paul K, 54,0 s).
// Chiffres : BIBLE_STYLE.md (mouvements ease-in-out 28-32 i, dérive lente entre les mouvements, roulis 1,5-6°,
// secousses de 7 i, fondu de 6 i, flash 6 i de montée / 9 i de descente).
import WORDS from "./words.json";
import { V3, glide, lerp, lerp3, clamp01 } from "./kit";

export const FPS = 30;
export const TOTAL = 1680;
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

export type SetId = "toise" | "helena" | "channel" | "london" | "bivouac" | "garde" | "regle" | "temp";
export type GradeId = "salon" | "dusk" | "golden" | "day" | "night" | "studio";
/** ease : g = ease-in-out (défaut), l = linéaire (dérive), i = accélère, o = freine */
export type Key = { f: number; p: V3; l: V3; fov?: number; roll?: number; e?: "g" | "l" | "i" | "o" };
export type Seg = { a: number; b: number; set: SetId; grade: GradeId; keys: Key[]; fadeIn?: number };

// ---------- temps clés ----------
export const FLASH_AT = W("soixante"); // « un mètre soixante-neuf » : la vraie taille s'affiche
export const YEARS: [string, number][] = [["1821", W("1821")], ["1803", WX("en", 1) + 4]];
const B = { s2: 33, s3: WX("tu", 1) - 1, s4: W("sauf") - 1, s4b: W("ça") - 1, s5: WX("en", 1) - 1, s5b: W("james") - 1, s5c: W("minuscule") - 1,
  s6: W("même") - 1, s7: WX("et", 1) - 1, s7b: WX("il", 0) - 1, s8: W("mais", 1) - 1, s9: W("eh") - 1, s10: WX("c'est", 2) - 1, s10b: WX("à", 3) - 1,
  s11: WX("en", 2) - 1, s11b: WX("plus", 2) - 1, s12: WX("et", 2) - 1, s12b: W("parle") - 1, s12c: WX("pour", 1) - 1, s13: WX("et", 3) - 1 };
export const BOUNDS = B;

/** la feuille du registre qui vole de Sainte-Hélène à Londres (au-dessus de la Manche) */
export const sheetAt = (f: number): V3 => { const t = f - B.s4; return [1.4 * Math.sin(t * 0.06), 7 + 0.7 * Math.sin(t * 0.11), 30 - 2.3 * t]; };
const follow = (a: number, b: number, off: V3, look: V3, step = 8): Key[] => {
  const k: Key[] = [];
  for (let f = a; f <= b; f += step) { const s = sheetAt(f), q = (f - a) / (b - a); k.push({ f, p: [s[0] * 0.6 + off[0], s[1] + off[1], s[2] + off[2]], l: [s[0] * 0.8 + look[0], s[1] + look[1], s[2] + look[2]], fov: 46, roll: lerp(-4, 4, q), e: "l" }); }
  return k;
};

// ---------- segments ----------
const L = "l" as const;
export const SEGS: Seg[] = [
  // 1. accroche : gros plan, Napoléon fier devant la toise, sa marque de craie au sommet du crâne
  { a: 0, b: B.s2, set: "toise", grade: "salon", keys: [
    { f: 0, p: [0.0, 1.66, 3.1], l: [-0.12, 1.62, 0.2], fov: 36, roll: -3 },
    { f: B.s2, p: [-0.02, 1.66, 2.8], l: [-0.12, 1.62, 0.2], fov: 35, roll: -4, e: L } ] },
  // 2. plan large : le gentleman anglais efface la marque et trace « 1,57 m » ; Napoléon fulmine
  { a: B.s2, b: B.s3, set: "toise", grade: "salon", keys: [
    { f: B.s2, p: [0.6, 1.25, 4.9], l: [-0.6, 1.22, 0.2], fov: 46, roll: 2 },
    { f: 84, p: [0.48, 1.27, 4.55], l: [-0.6, 1.24, 0.2], roll: 2.5, e: L },
    { f: 112, p: [0.16, 1.62, 3.75], l: [0.08, 1.56, 0.2], fov: 44, roll: -3 },
    { f: B.s3, p: [0.15, 1.62, 3.5], l: [0.08, 1.56, 0.2], roll: -4, e: L } ] },
  // 3. (fondu) plan-séquence 1821 : l'océan au crépuscule, l'île, la maison de Longwood, la fenêtre, le médecin qui écrit
  { a: B.s3, b: B.s4, set: "helena", grade: "dusk", fadeIn: 6, keys: [
    { f: B.s3 - 6, p: [95, 30, 310], l: [0, -2, 0], fov: 44, roll: 3 },
    { f: 172, p: [16, 7, 46], l: [0, 2.2, 4], fov: 46, roll: 4 },
    { f: 196, p: [6, 3.2, 20], l: [0, 1.8, 4], roll: 2.5, e: L },
    { f: 216, p: [0.15, 1.85, 6.4], l: [0.05, 1.7, 3], fov: 48, roll: -2 },
    { f: 236, p: [0.0, 1.56, 3.75], l: [-0.08, 1.2, 1.8], fov: 58, roll: -3 },
    { f: 254, p: [0.0, 1.55, 3.5], l: [-0.08, 1.18, 1.8], roll: -3.5, e: L },
    { f: 272, p: [0.33, 1.82, 2.86], l: [0.33, 0.985, 2.02], fov: 42, roll: 2 },
    { f: B.s4, p: [0.33, 1.76, 2.8], l: [0.33, 0.985, 2.02], fov: 41, roll: 3, e: L } ] },
  // 4. la feuille s'envole au-dessus de la Manche, vers les falaises blanches
  { a: B.s4, b: B.s4b, set: "channel", grade: "golden", keys: follow(B.s4, B.s4b + 8, [0.7, 0.75, 2.4], [0, -0.05, -2.2]) },
  // 4b. Londres : le gentleman l'attrape, mesure avec sa règle anglaise : « 1,57 m ! », il éclate de rire
  { a: B.s4b, b: B.s5, set: "london", grade: "day", keys: [
    { f: B.s4b, p: [3.0, 1.0, 9.6], l: [3.4, 3.8, 5.0], fov: 50, roll: -3 },
    { f: 398, p: [3.05, 1.45, 8.8], l: [3.2, 1.75, 5.5], fov: 46, roll: -3.5 },
    { f: 418, p: [3.3, 1.8, 8.3], l: [3.25, 1.85, 5.5], fov: 46, roll: 2 },
    { f: B.s5, p: [3.3, 1.82, 7.9], l: [3.25, 1.86, 5.5], roll: 3, e: L } ] },
  // 5. (fondu) 1803 : la vitrine de la boutique d'estampes, la foule qui rit
  { a: B.s5, b: B.s5b, set: "london", grade: "day", fadeIn: 6, keys: [
    { f: B.s5 - 6, p: [-3.6, 1.5, 9.6], l: [-0.6, 1.7, 0], fov: 48, roll: 2 },
    { f: 478, p: [-3.2, 1.52, 9.0], l: [-0.6, 1.7, 0], roll: 2.5, e: L },
    { f: B.s5b, p: [-1.4, 1.7, 5.0], l: [-1.0, 1.75, 0], fov: 46, roll: -2 } ] },
  // 5b. on passe la porte : Gillray grave l'estampe ; elle remplit l'écran (« minuscule »), la paume, le roi
  { a: B.s5b, b: B.s6, set: "london", grade: "day", keys: [
    { f: B.s5b, p: [1.25, 1.62, -0.3], l: [-0.9, 1.35, -2.6], fov: 50, roll: -2 },
    { f: 532, p: [1.05, 1.62, -0.7], l: [-0.9, 1.35, -2.6], roll: -2.5, e: L },
    { f: B.s5c - 6, p: [-0.1, 1.62, -1.25], l: [-0.75, 1.42, -2.7], fov: 46, roll: 2 },
    { f: B.s5c + 8, p: [-0.53, 1.5, -1.52], l: [-0.53, 1.47, -2.7], fov: 44, roll: -2 },
    { f: 590, p: [-0.52, 1.5, -1.6], l: [-0.53, 1.47, -2.7], roll: -2.5, e: L },
    { f: 600, p: [-0.38, 1.4, -2.15], l: [-0.37, 1.39, -2.7], fov: 42, roll: 2 },
    { f: 612, p: [-0.68, 1.6, -2.1], l: [-0.68, 1.62, -2.7], fov: 42, roll: -2 },
    { f: B.s6, p: [-0.68, 1.6, -2.02], l: [-0.68, 1.62, -2.7], roll: -2.5, e: L } ] },
  // 6. (fondu) bivouac de nuit : les soldats acclament « le petit caporal », des cœurs
  { a: B.s6, b: B.s7, set: "bivouac", grade: "night", fadeIn: 6, keys: [
    { f: B.s6 - 6, p: [-3.4, 1.0, 6.2], l: [0.4, 1.1, 0], fov: 46, roll: -2 },
    { f: 662, p: [-3.0, 1.05, 5.7], l: [0.4, 1.15, 0], roll: -2.5, e: L },
    { f: 690, p: [1.6, 1.3, 3.7], l: [-0.6, 1.3, -0.6], fov: 46, roll: 3 },
    { f: 718, p: [1.5, 1.32, 3.4], l: [-0.6, 1.32, -0.6], roll: 3.5, e: L },
    { f: 740, p: [0.9, 1.6, 3.2], l: [1.3, 1.45, 0.2], fov: 42, roll: -2 },
    { f: B.s7, p: [0.88, 1.6, 2.9], l: [1.3, 1.45, 0.2], roll: -2.5, e: L } ] },
  // 7. la Garde : travelling bas le long des grenadiers, on lève les yeux sur les bonnets ; Napoléon minuscule
  { a: B.s7, b: B.s7b, set: "garde", grade: "day", keys: [
    { f: B.s7, p: [8.4, 0.55, 3.4], l: [5.2, 1.5, 0], fov: 46, roll: 3 },
    { f: 805, p: [3.4, 0.55, 3.1], l: [0.6, 1.6, 0], roll: 2, e: L },
    { f: 834, p: [2.3, 0.55, 2.2], l: [1.5, 2.15, 0], fov: 50, roll: -3 },
    { f: B.s7b, p: [2.25, 0.58, 2.05], l: [1.5, 2.2, 0], roll: -3.5, e: L } ] },
  { a: B.s7b, b: B.s8, set: "garde", grade: "day", keys: [
    { f: B.s7b, p: [0.15, 1.6, 11.5], l: [0.15, 1.25, 0], fov: 30, roll: 0 },
    { f: B.s8, p: [0.15, 1.6, 10.6], l: [0.15, 1.25, 0], roll: 1.5, e: L } ] },
  // 8. Napoléon se tourne vers nous : « il mesurait combien ? »
  { a: B.s8, b: B.s9, set: "garde", grade: "day", keys: [
    { f: B.s8, p: [0.4, 1.58, 2.4], l: [0.15, 1.52, 0.35], fov: 40, roll: 2 },
    { f: B.s9, p: [0.35, 1.58, 1.95], l: [0.15, 1.52, 0.35], fov: 39, roll: 3, e: L } ] },
  // 9. les deux règles tombent : pouce français contre pouce anglais, Napoléon au milieu
  { a: B.s9, b: B.s10, set: "regle", grade: "studio", keys: [
    { f: B.s9, p: [0.0, 1.35, 5.0], l: [0, 1.15, 0], fov: 46, roll: -2 },
    { f: 1012, p: [0.0, 1.35, 4.6], l: [0, 1.15, 0], roll: -2.5, e: L },
    { f: 1040, p: [-0.5, 1.72, 2.7], l: [-0.42, 1.76, 0], fov: 44, roll: 2 },
    { f: 1084, p: [-0.48, 1.72, 2.5], l: [-0.42, 1.76, 0], roll: 2.5, e: L },
    { f: 1100, p: [0.48, 1.66, 2.7], l: [0.42, 1.68, 0], fov: 44, roll: -2 },
    { f: 1118, p: [0.0, 1.32, 4.3], l: [0.0, 1.28, 0], fov: 44, roll: 2 },
    { f: B.s10, p: [0.0, 1.34, 4.0], l: [0.0, 1.3, 0], roll: 3, e: L } ] },
  // 10. « 30 degrés » : le panneau, Paris-Plage... coup de fouet à 180° : New York sous la neige
  { a: B.s10, b: B.s10b, set: "temp", grade: "day", keys: [
    { f: B.s10, p: [1.1, 2.15, -3.0], l: [1.3, 2.2, -5.6], fov: 42, roll: -3 },
    { f: 1166, p: [1.05, 2.12, -3.3], l: [1.3, 2.2, -5.6], roll: -3.5, e: L },
    { f: 1194, p: [-1.0, 1.45, -0.9], l: [-2.6, 2.1, -9], fov: 48, roll: 2 },
    { f: B.s10b - 2, p: [-1.05, 1.42, -1.3], l: [-2.6, 2.1, -9], roll: 2.5, e: L } ] },
  { a: B.s10b, b: B.s11, set: "temp", grade: "day", keys: [
    { f: B.s10b, p: [-1.05, 1.42, -1.3], l: [-2.6, 2.1, -9], fov: 48, roll: 2, e: L },
    { f: B.s10b + 3, p: [-0.6, 1.55, -0.6], l: [9, 1.3, -1], roll: 8, e: L },
    { f: B.s10b + 6, p: [0.0, 1.6, 0.3], l: [1.4, 1.5, 9], fov: 46, roll: -3, e: "o" },
    { f: 1250, p: [0.2, 1.6, 1.5], l: [1.5, 1.45, 9], roll: -3.5, e: L },
    { f: B.s11, p: [0.9, 1.6, 4.2], l: [1.6, 1.5, 9], fov: 42, roll: -4 } ] },
  // 11. (fondu) retour à la toise : la marque remonte à 1,69 m (flash), le Français moyen de 1,65 m à côté
  { a: B.s11, b: B.s11b, set: "toise", grade: "salon", fadeIn: 6, keys: [
    { f: B.s11 - 6, p: [0.25, 1.3, 4.8], l: [-0.12, 1.3, 0.2], fov: 46, roll: -2 },
    { f: 1300, p: [0.2, 1.32, 4.5], l: [-0.12, 1.32, 0.2], roll: -2.5, e: L },
    { f: 1328, p: [0.2, 1.72, 3.75], l: [0.11, 1.68, 0.2], fov: 42, roll: 3 },
    { f: B.s11b, p: [0.18, 1.72, 3.48], l: [0.11, 1.69, 0.2], roll: 4, e: L } ] },
  { a: B.s11b, b: B.s12, set: "toise", grade: "salon", keys: [
    { f: B.s11b, p: [-0.3, 1.45, 4.7], l: [-0.22, 1.45, 0.2], fov: 44, roll: -2 },
    { f: B.s12, p: [-0.28, 1.47, 4.35], l: [-0.22, 1.47, 0.2], roll: -3, e: L } ] },
  // 12. rafale : le gentleman ouvre le dictionnaire, l'article « complexe de Napoléon », Napoléon fulmine
  { a: B.s12, b: B.s12b, set: "toise", grade: "salon", keys: [
    { f: B.s12, p: [-1.55, 1.55, 3.4], l: [-2.55, 1.2, 1.1], fov: 46, roll: 2 },
    { f: B.s12b, p: [-1.65, 1.55, 3.0], l: [-2.55, 1.2, 1.1], roll: 3, e: L } ] },
  { a: B.s12b, b: B.s12c, set: "toise", grade: "salon", keys: [
    { f: B.s12b, p: [-2.42, 1.86, 1.66], l: [-2.42, 1.2, 1.02], fov: 40, roll: -2 },
    { f: B.s12c, p: [-2.42, 1.76, 1.56], l: [-2.42, 1.2, 1.02], roll: -3, e: L } ] },
  { a: B.s12c, b: B.s13, set: "toise", grade: "salon", keys: [
    { f: B.s12c, p: [-0.2, 1.58, 2.3], l: [-0.32, 1.52, 0.2], fov: 40, roll: 4 },
    { f: B.s13, p: [-0.22, 1.58, 2.05], l: [-0.32, 1.52, 0.2], roll: 5, e: L } ] },
  // 13. face caméra : « Et toi, tu le croyais petit ? » ; tampon VÉRIFIÉ
  { a: B.s13, b: TOTAL, set: "toise", grade: "salon", keys: [
    { f: B.s13, p: [-0.12, 1.42, 3.4], l: [-0.12, 1.38, 0.2], fov: 42, roll: 0 },
    { f: TOTAL, p: [-0.12, 1.45, 2.9], l: [-0.12, 1.4, 0.2], fov: 41, roll: 0, e: L } ] },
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
export const KICKS: [number, number][] = [[W("anglais"), 0.3], [W("cinquante-sept"), 0.35], [W("minuscule"), 0.3], [W("caporal"), 0.2],
  [W("bonnets"), 0.2], [W("français"), 0.35], [W("l'anglais"), 0.35], [W("gèle"), 0.4], [FLASH_AT, 0.8], [FLASH_AT + 6, 0.4], [W("du", 1), 0.3], [W("petits"), 0.35]];
export const kickAt = (f: number) => {
  let v = 0;
  for (const [k, amp] of KICKS) { const d = f - k; if (d >= 0 && d < 7) v += amp * (1 - d / 7) * (d % 2 ? -1 : 1); }
  return v;
};
