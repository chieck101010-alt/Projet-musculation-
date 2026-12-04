// Montage, caméras et événements du short « Lamborghini contre Ferrari », tous calés sur words.json (voix resserrée, 45,0 s).
// Chiffres : BIBLE_STYLE.md (mouvements ease-in-out 28-32 i, dérive lente entre les mouvements, roulis 1,5-6°,
// secousses de 7 i, fondu de 6 i, flash 6 i de montée / 9 i de descente).
import WORDS from "./words.json";
import { V3, glide, lerp, lerp3, clamp01, smooth } from "./kit";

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
const B = { s2: 29, s3: W("tu", 1) - 1, s3b: W("et", 0) - 1, s4: W("ses") - 1, s5: W("furieux") - 1, s5b: Math.min(W("enzo") - 1, W("furieux") + 31), /* avant que Ferruccio n'arrive dans l'objectif */ s6: W("eh") - 1, s7: W("alors") - 1, s8: W("trois") - 1,
  s9: W("le", 2) - 1, s10: W("venait") + 2, s11: W("cauchemar") + 10, s12: W("et", 3) - 1 };
export const BOUNDS = B;

// ---------- la GT de Ferruccio (partagée par le décor et la caméra qui la suit) ----------
/** table de distance parcourue par image, à partir d'une suite de (image, vitesse m/s) interpolée linéairement */
export const distTable = (keys: [number, number][], n = 1400) => {
  const d = new Float32Array(n); let acc = 0;
  for (let f = 0; f < n; f++) {
    let v = 0;
    if (f <= keys[0][0]) v = keys[0][1];
    else if (f >= keys[keys.length - 1][0]) v = keys[keys.length - 1][1];
    else for (let i = 0; i < keys.length - 1; i++) if (f >= keys[i][0] && f < keys[i + 1][0]) { const u = (f - keys[i][0]) / (keys[i + 1][0] - keys[i][0]); v = lerp(keys[i][1], keys[i + 1][1], u); }
    acc += v / 30; d[f] = acc;
  }
  return (f: number) => d[Math.max(0, Math.min(n - 1, Math.floor(f)))] + (d[Math.min(n - 1, Math.floor(f) + 1)] - d[Math.max(0, Math.floor(f))]) * (f - Math.floor(f));
};
export const GT_JOLTS = [W("lâche"), W("encore", 0), W("encore", 1)];
const fSaufG = W("sauf");
export const GT_PARK: V3 = [-10, 0, -8.5];
export const gtDist = distTable([[0, 0], [fSaufG - 4, 0], [fSaufG + 16, 9], [GT_JOLTS[0], 9], [GT_JOLTS[0] + 3, 5], [GT_JOLTS[1], 5.5], [GT_JOLTS[1] + 3, 3],
  [GT_JOLTS[2], 3], [GT_JOLTS[2] + 6, 0], [2000, 0]]);
/** position de la GT : garée dans la cour, elle rejoint la route (z = -1,6) sur 16 m */
export const gtAt = (f: number) => {
  const d = gtDist(f), x = GT_PARK[0] + d, v = clamp01(d / 16), z = lerp(GT_PARK[2], -1.6, smooth(v));
  return { x, z, yaw: -Math.atan(((-1.6 - GT_PARK[2]) * 6 * v * (1 - v)) / 16) };
};
// ---------- le soir doré : la GT file sur la route, la supercar la double ----------
export const goldGtX = (f: number) => 20 + (13 * (f - W("venait"))) / 30;
export const goldMiuraX = (f: number) => lerp(-4, 20 + 13 * 1.6, smooth((f - (W("cauchemar") - 22)) / 34)) + 26 * Math.max(0, (f - (W("cauchemar") + 12)) / 30);
/** clés de caméra échantillonnées toutes les `step` images (enchaînées en linéaire) */
const follow = (a: number, b: number, step: number, at: (f: number) => { p: V3; l: V3; fov: number; roll: number }): Key[] => {
  const out: Key[] = [];
  for (let f = a; f < b; f += step) out.push({ f, ...at(f), e: "l" });
  out.push({ f: b, ...at(b), e: "l" });
  out[0].e = undefined;
  return out;
};
/** caméra qui suit la GT : large trois-quarts avant pendant qu'elle file, puis serrée sur Ferruccio dès que l'embrayage lâche */
const gtCam = (f: number) => {
  const c = gtAt(f), k = smooth((f - (GT_JOLTS[0] - 6)) / 30), k2 = smooth((f - GT_JOLTS[2]) / 20);
  const off = lerp3(lerp3([5.6, 2.4, 6.6], [2.6, 1.85, 3.3], k), [2.1, 1.78, 2.75], k2);
  const lk = lerp3([0.5, 1.0, 0], [-0.5, 1.45, -0.3], k);
  return { p: [c.x + off[0], off[1], c.z + off[2]] as V3, l: [c.x + lk[0], lk[1], c.z + lk[2]] as V3, fov: lerp(46, 42, k), roll: lerp(-2, 3, k) + 1.5 * k2 };
};

// ---------- segments ----------
const L = "l" as const, I = "i" as const, O = "o" as const;
export const SEGS: Seg[] = [
  // 1. accroche : gros plan sur Enzo, lunettes noires, qui pointe le doigt, méprisant
  { a: 0, b: B.s2, set: "office", grade: "office", keys: [
    { f: 0, p: [-0.75, 1.62, 1.1], l: [0.1, 1.38, -1.75], fov: 42, roll: -3 },
    { f: B.s2, p: [-0.62, 1.62, 0.75], l: [0.1, 1.4, -1.75], fov: 40, roll: -4.5, e: O } ] },
  // 2. la grange : les portes s'ouvrent d'un coup, la supercar orange sort de l'ombre et file devant la caméra
  { a: B.s2, b: B.s3, set: "country", grade: "day", keys: [
    { f: B.s2, p: [143.6, 0.55, -2.6], l: [140, 2.0, -17], fov: 44, roll: 4 },
    { f: 76, p: [143.5, 0.52, -3.2], l: [140, 1.8, -17], roll: 4.5, e: L },
    { f: 96, p: [143.6, 0.6, -3.0], l: [140.2, 0.9, -5], fov: 50, roll: -3 },
    { f: B.s3, p: [143.7, 0.62, -2.9], l: [139.5, 0.8, 2], roll: -4, e: L } ] },
  // 3. (fondu) plan-séquence : la campagne, l'usine de tracteurs, Ferruccio fier, il saute dans sa GT, la caméra suit la voiture
  { a: B.s3, b: B.s3b, set: "country", grade: "day", fadeIn: 6, keys: [
    { f: B.s3 - 6, p: [-70, 46, 46], l: [-22, 3, -18], fov: 50, roll: 3 },
    { f: 150, p: [-12.3, 1.6, -6.1], l: [-15.6, 1.45, -12.5], fov: 44, roll: 2 },
    { f: B.s3b, p: [-12.6, 1.65, -6.7], l: [-15.7, 1.5, -12.6], roll: 3, e: L } ] },
  // 3b. coupe sur « Et il roule en Ferrari » : il court sauter dans sa GT, puis la caméra suit la voiture
  { a: B.s3b, b: B.s4, set: "country", grade: "day", keys: [
    { f: B.s3b, p: [-5.6, 1.9, -3.9], l: [-10.8, 1.1, -9.4], fov: 44, roll: -2 },
    { f: 236, p: [-5.5, 1.85, -3.7], l: [-10.5, 1.0, -9.1], roll: -2.5, e: L },
    ...follow(250, B.s4, 3, gtCam) ] },
  // 4. le garage : le mécano ouvre la GT, l'autre le tracteur, puis les deux disques côte à côte : « = »
  { a: B.s4, b: B.s5, set: "garage", grade: "day", keys: [
    { f: B.s4, p: [-0.6, 1.7, 2.4], l: [-1.6, 1.1, -0.6], fov: 46, roll: -2 },
    { f: 392, p: [-0.65, 1.68, 2.2], l: [-1.6, 1.1, -0.6], roll: -2.5, e: L },
    { f: 408, p: [1.1, 1.72, 2.0], l: [2.3, 1.0, -0.6], fov: 46, roll: 2 },
    { f: 420, p: [0, 1.35, 3.4], l: [0, 1.2, 0.25], fov: 44, roll: 2 },
    { f: B.s5, p: [0, 1.34, 3.0], l: [0, 1.22, 0.25], roll: 3, e: L } ] },
  // 5. (fondu) le bureau : la porte claque, Ferruccio entre furieux ; Enzo répond ; Ferruccio fulmine (vapeur)
  { a: B.s5, b: B.s5b, set: "office", grade: "office", fadeIn: 6, keys: [
    { f: B.s5 - 6, p: [-0.7, 1.62, -0.35], l: [2.6, 1.35, 1.0], fov: 52, roll: 2 },
    { f: B.s5b, p: [-0.62, 1.62, -0.42], l: [2.2, 1.35, 0.6], roll: 2.5, e: L } ] },
  { a: B.s5b, b: B.s6, set: "office", grade: "office", keys: [
    { f: B.s5b, p: [1.85, 1.74, 1.85], l: [0.1, 1.35, -1.6], fov: 46, roll: -2 },
    { f: 522, p: [1.6, 1.7, 1.45], l: [0.1, 1.38, -1.6], roll: -2.5, e: L },
    { f: 540, p: [-0.4, 1.66, -0.2], l: [0.05, 1.55, -1.75], fov: 40, roll: -3 },
    { f: 584, p: [-0.34, 1.65, -0.35], l: [0.05, 1.56, -1.75], roll: -4, e: L },
    { f: 600, p: [-0.15, 1.62, 0.75], l: [0.15, 1.4, -1.75], fov: 46, roll: 3 },
    { f: 640, p: [-0.12, 1.6, 0.5], l: [0.15, 1.42, -1.75], roll: 3.5, e: L },
    { f: 658, p: [-1.0, 1.6, 1.6], l: [0.95, 1.42, -0.35], fov: 44, roll: 4 },
    { f: B.s6, p: [-0.85, 1.6, 1.4], l: [0.95, 1.45, -0.35], fov: 42, roll: 5, e: L } ] },
  // 6. les étiquettes (10 lires / 1 000 lires), puis l'ampoule à 100 € et le client
  { a: B.s6, b: B.s7, set: "shop", grade: "day", keys: [
    { f: B.s6, p: [-2.2, 1.6, 4.4], l: [-2.2, 1.45, 0], fov: 48, roll: -2 },
    { f: 760, p: [-2.2, 1.58, 4.05], l: [-2.2, 1.45, 0], roll: -2.5, e: L },
    { f: 786, p: [-1.72, 1.45, 3.25], l: [-1.72, 1.3, 0], fov: 44, roll: 2 },
    { f: 818, p: [-1.72, 1.44, 3.0], l: [-1.72, 1.3, 0], roll: 2.5, e: L },
    { f: 846, p: [0.8, 1.55, 3.4], l: [0.8, 1.25, -0.3], fov: 46, roll: -2 },
    { f: 868, p: [0.78, 1.55, 3.15], l: [0.75, 1.28, -0.2], roll: -2.5, e: L },
    { f: B.s7, p: [0.5, 1.6, 2.1], l: [0.45, 1.48, 0.2], fov: 42, roll: 3 } ] },
  // 7. (fondu, lumière dorée) la nouvelle usine 1963, le peintre et le taureau, puis le ciel du Taureau
  { a: B.s7, b: B.s8, set: "factory", grade: "golden", fadeIn: 6, keys: [
    { f: B.s7 - 6, p: [0, 1.7, 25], l: [0, 4.8, 0], fov: 46, roll: 2 },
    { f: 935, p: [-0.4, 1.8, 23], l: [-0.4, 4.8, 0], roll: 2.5, e: L },
    { f: 966, p: [-5.6, 3.5, 8.2], l: [-6.0, 4.1, 0], fov: 46, roll: -2 },
    { f: 1018, p: [-5.7, 3.6, 7.1], l: [-6.0, 4.2, 0], roll: -3, e: L },
    { f: B.s8, p: [-5, 2.6, 10], l: [-6, 70, -26], fov: 52, roll: 2 } ] },
  // 8. la porte du garage se lève : la supercar, phares allumés ; elle sort sur « supercar » (flash)
  { a: B.s8, b: B.s9, set: "factory", grade: "golden", keys: [
    { f: B.s8, p: [9.8, 1.5, 10.5], l: [6, 1.4, -1], fov: 46, roll: 3 },
    { f: 1100, p: [9.4, 1.35, 9.6], l: [6, 1.2, -1.5], roll: 3.5, e: L },
    { f: FLASH_AT, p: [8.7, 0.6, 6.9], l: [6, 0.9, 0], fov: 46, roll: 4 },
    { f: B.s9, p: [9.0, 0.55, 7.4], l: [6, 0.9, 0.6], fov: 48, roll: 5, e: O } ] },
  // 9. rafale 1/3 : Ferruccio souriant sur son tracteur
  { a: B.s9, b: B.s10, set: "countryGold", grade: "golden", keys: [
    { f: B.s9, p: [67.6, 2.2, -10.8], l: [62.3, 1.9, -14], fov: 40, roll: 3 },
    { f: B.s10, p: [67.3, 2.15, -11.0], l: [62.3, 1.9, -14], fov: 39, roll: 3.5, e: L } ] },
  // 10. rafale 2/3 : la supercar double la GT
  { a: B.s10, b: B.s11, set: "countryGold", grade: "golden", keys: [
    ...follow(B.s10, B.s11, 3, (f) => { const g = goldGtX(f), u = clamp01((f - B.s10) / (B.s11 - B.s10));
      return { p: [g + 6.5, 0.85, 3.4] as V3, l: [g + 0.3, 0.95, -1.2] as V3, fov: 50, roll: lerp(-3, 3, u) }; }) ] },
  // 11. rafale 3/3 : les lunettes d'Enzo glissent sur son nez
  { a: B.s11, b: B.s12, set: "office", grade: "office", keys: [
    { f: B.s11, p: [-0.32, 1.64, 0.1], l: [0.04, 1.58, -1.75], fov: 38, roll: 2 },
    { f: B.s12, p: [-0.3, 1.64, -0.05], l: [0.04, 1.6, -1.75], fov: 37, roll: 3, e: L } ] },
  // 12. face à face au coucher du soleil, capot contre capot : team Ferrari ou team Lamborghini ?
  { a: B.s12, b: TOTAL, set: "countryGold", grade: "golden", keys: [
    { f: B.s12, p: [41.35, 2.2, 12], l: [41.35, 1.2, 0], fov: 46, roll: 0 },
    { f: TOTAL, p: [41.35, 2.3, 13], l: [41.35, 1.25, 0], fov: 46, roll: 0, e: L } ] },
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
