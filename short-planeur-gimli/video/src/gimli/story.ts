// Montage, caméras et événements du short, tous calés sur words.json (voix resserrée, 41,57 s).
// Chiffres : BIBLE_STYLE.md (mouvements ease-in-out 28-32 i, dérive lente entre les mouvements, roulis 1,5-6°,
// secousses de 7 i, fondu de 6 i, flash 6 i de montée / 9 i de descente).
import WORDS from "./words.json";
import { V3, glide, lerp, lerp3, clamp01 } from "./kit";

export const FPS = 30;
export const TOTAL = 1250;
export type Word = { w: string; s: number; e: number };
export const WD = WORDS as Word[];
/** image du début du n-ième mot qui commence par `w` */
export const W = (w: string, n = 0) => {
  const hits = WD.filter((x) => x.w.toLowerCase().replace(/[.,:;?!]/g, "").startsWith(w.toLowerCase()));
  const h = hits[n] ?? hits[hits.length - 1];
  if (!h) throw new Error("mot introuvable " + w);
  return Math.round(h.s * FPS);
};

export type SetId = "gauge" | "flight" | "airport" | "cockpitGround" | "cockpitFlight" | "cockpitGolden" | "tank" | "market" | "gimli";
export type GradeId = "dusk" | "day" | "golden" | "flashback" | "night";
/** ease : g = ease-in-out (défaut), l = linéaire (dérive), i = accélère, o = freine */
export type Key = { f: number; p: V3; l: V3; fov?: number; roll?: number; e?: "g" | "l" | "i" | "o" };
export type Seg = { a: number; b: number; set: SetId; grade: GradeId; keys: Key[]; fadeIn?: number };

// ---------- temps clés ----------
export const T = { engineCut: 616, capCut: 669 };
export const FLASH_AT = 1146;

// ---------- segments (positions réglées sur les images-test) ----------
const G = "g" as const, L = "l" as const, I = "i" as const, O = "o" as const;
export const SEGS: Seg[] = [
  // 1. cadran carburant : l'aiguille tombe à 0 (accroche)
  { a: 0, b: 32, set: "gauge", grade: "dusk", keys: [
    { f: 0, p: [0.42, 1.0, 0.16], l: [1.22, 0.78, 0], fov: 40, roll: -3 },
    { f: 32, p: [0.55, 0.97, 0.09], l: [1.22, 0.79, 0], fov: 38, roll: -1.5, e: O } ] },
  // 2. le 767 au-dessus des nuages au crépuscule, toux du réacteur, plongée dans les nuages
  { a: 32, b: 123, set: "flight", grade: "dusk", keys: [
    { f: 32, p: [34, 8, 36], l: [0, -1, 4], fov: 40, roll: 3 },
    { f: 75, p: [22, 5, 30], l: [-4, -1.5, 6], roll: 4, e: L },
    { f: 100, p: [12, 3, 32], l: [-6, -6, 8], fov: 44, roll: 3 },
    { f: 123, p: [-4, -75, 22], l: [-8, -160, 0], fov: 60, roll: 8, e: I } ] },
  // 3. plan-séquence : sortie des nuages, aéroport 1983, panneau MILES -> KM, le 767 tout neuf
  { a: 123, b: 350, set: "airport", grade: "day", keys: [
    { f: 123, p: [-20, 175, 60], l: [-25, 40, 10], fov: 60, roll: 6 },
    { f: 165, p: [-30, 40, 58], l: [-32, 3, 18], fov: 46, roll: 2, e: O },
    { f: 205, p: [-40, 4.2, 33], l: [-34, 3.0, 22], fov: 40, roll: 1 },
    { f: 240, p: [-38, 3.8, 29.5], l: [-34.2, 3.1, 22], roll: 1.5, e: L },
    { f: 266, p: [-37.6, 3.7, 29], l: [-34.2, 3.1, 22], roll: 2, e: L },
    { f: 286, p: [2, 16, 44], l: [10, 5, 0], fov: 44, roll: -1 },
    { f: 304, p: [42, 8, 26], l: [12, 5.5, 0], fov: 42, roll: -2 },
    { f: 330, p: [34, 7.5, 16], l: [16, 6.5, 0], roll: -2.5, e: L },
    { f: 350, p: [26, 7.3, 6], l: [19, 7.0, -0.6], fov: 40, roll: -3, e: I } ] },
  // 4. cockpit au sol : écran KG, étiquette EN PANNE, calculatrice, vérifications, pouces levés
  { a: 350, b: 567, set: "cockpitGround", grade: "day", keys: [
    { f: 350, p: [0.3, 1.32, 0.0], l: [1.2, 1.1, 0], fov: 54, roll: 2 },
    { f: 372, p: [0.5, 1.2, 0.0], l: [1.2, 1.08, 0], fov: 50, roll: 1, e: O },
    { f: 405, p: [0.55, 1.19, 0.02], l: [1.2, 1.08, 0], roll: 1.5, e: L },
    { f: 422, p: [0.6, 1.02, 0.08], l: [1.22, 0.79, 0], fov: 42, roll: -2 },
    { f: 446, p: [0.66, 0.99, 0.07], l: [1.22, 0.8, 0], roll: -2.5, e: L },
    { f: 452, p: [0.675, 0.986, 0.07], l: [1.22, 0.8, 0], roll: -2.6, e: L },
    { f: 453, p: [0.9, 1.35, 0.22], l: [-0.85, 1.25, 0], fov: 46, roll: 2 },
    { f: 505, p: [0.76, 1.33, 0.18], l: [-0.85, 1.3, 0], roll: 3, e: L },
    { f: 506, p: [0.98, 1.2, 0.86], l: [-0.08, 0.98, 0.55], fov: 46, roll: -3 },
    { f: 545, p: [0.84, 1.17, 0.79], l: [-0.08, 0.98, 0.55], roll: -4, e: L },
    { f: 546, p: [1.05, 1.28, -0.95], l: [-0.08, 1.02, -0.3], fov: 50, roll: 1 },
    { f: 567, p: [0.98, 1.27, -0.89], l: [-0.08, 1.02, -0.3], roll: 1.5, e: L } ] },
  // 5. (fondu) en vol : alarme, la caméra file vers le pare-brise
  { a: 567, b: 616, set: "cockpitFlight", grade: "dusk", fadeIn: 6, keys: [
    { f: 561, p: [1.0, 1.27, -0.9], l: [-0.08, 1.02, -0.3], fov: 50, roll: 1.5 },
    { f: 598, p: [0.88, 1.24, -0.82], l: [-0.08, 1.02, -0.3], roll: 2, e: L },
    { f: 599, p: [0.8, 1.16, 0.8], l: [-0.08, 1.0, 0.42], fov: 46, roll: -4 },
    { f: 616, p: [0.66, 1.13, 0.72], l: [-0.08, 1.0, 0.42], roll: -5.5, e: L } ] },
  // 6. dehors : un moteur s'arrête, puis le deuxième
  { a: 616, b: 669, set: "flight", grade: "dusk", keys: [
    { f: 616, p: [30, 1.5, -6], l: [10, -1, -7], fov: 50, roll: -4 },
    { f: 629, p: [8, -1.2, -15], l: [0.5, -2.6, -7.8], fov: 44, roll: -5, e: O },
    { f: 638, p: [8.4, -1.0, -14.6], l: [0.5, -2.6, -7.8], roll: -5.5, e: L },
    { f: 645, p: [8, 9, 0], l: [0.5, -1, 0], fov: 48, roll: 0, e: I },
    { f: 651, p: [8, -1.0, 15], l: [0.5, -2.6, 7.8], fov: 44, roll: 5, e: O },
    { f: 669, p: [7, 0.6, 14], l: [0.5, -2.6, 7.8], roll: 6, e: L } ] },
  // 7. gros plan sur le commandant qui transpire (question)
  { a: 669, b: 726, set: "cockpitFlight", grade: "dusk", keys: [
    { f: 669, p: [0.8, 1.12, -0.42], l: [-0.08, 1.0, -0.55], fov: 44, roll: 4 },
    { f: 726, p: [0.6, 1.1, -0.47], l: [-0.08, 1.0, -0.55], fov: 42, roll: 4.5, e: L } ] },
  // 8. retour en arrière : compteur du camion, tuyau, plongée dans le bouchon
  { a: 726, b: 752, set: "tank", grade: "flashback", keys: [
    { f: 726, p: [1.6, 2.45, 6.8], l: [-1.07, 2.2, 7.52], fov: 40, roll: -2 },
    { f: 732, p: [1.45, 2.42, 6.95], l: [-1.07, 2.2, 7.52], roll: -2.5, e: L },
    { f: 733, p: [1.35, 6.5, 2.2], l: [0, 4.6, 0.1], fov: 44, roll: 2 },
    { f: 740, p: [1.2, 6.2, 1.9], l: [0, 4.6, 0.1], roll: 2.5, e: L },
    { f: 752, p: [0.0, 4.66, 0.0], l: [0.01, 0, 0.05], fov: 56, roll: 6, e: I } ] },
  // 9. le réservoir en coupe : 22 300 KG en haut, le carburant s'arrête à mi-hauteur
  { a: 752, b: 866, set: "tank", grade: "flashback", keys: [
    { f: 752, p: [0.2, -32.0, 0.6], l: [0, -38, -0.6], fov: 60, roll: 4 },
    { f: 780, p: [0, -35.3, 14.5], l: [0, -35.6, -2], fov: 48, roll: 1, e: O },
    { f: 846, p: [0, -35.5, 13.2], l: [0, -35.7, -2], roll: -1, e: L },
    { f: 866, p: [0, -35.6, 12.8], l: [0, -35.75, -2], roll: -1.5, e: L } ] },
  // 10. le marché : un kilo de cerises demandé, une livre sur la balance
  { a: 866, b: 963, set: "market", grade: "day", keys: [
    { f: 866, p: [3.6, 1.9, 6.0], l: [-0.4, 1.15, 0.2], fov: 50, roll: -2 },
    { f: 902, p: [3.2, 1.85, 5.4], l: [-0.4, 1.15, 0.2], roll: -2.5, e: L },
    { f: 926, p: [0.95, 1.42, 1.65], l: [0.35, 1.25, 0.15], fov: 40, roll: 1 },
    { f: 963, p: [0.78, 1.35, 1.25], l: [0.35, 1.22, 0.15], roll: 2, e: L } ] },
  // 11. le commandant met ses lunettes d'aviateur (lumière dorée)
  { a: 963, b: 1011, set: "cockpitGolden", grade: "golden", keys: [
    { f: 963, p: [0.82, 1.12, -0.4], l: [-0.08, 1.0, -0.55], fov: 42, roll: -3 },
    { f: 1011, p: [0.6, 1.1, -0.47], l: [-0.08, 1.0, -0.55], roll: -3.5, e: L } ] },
  // 12. Gimli : le planeur silencieux arrive sur l'ancienne base
  { a: 1011, b: 1064, set: "gimli", grade: "golden", keys: [
    { f: 1011, p: [-432, 74, 26], l: [-492, 71, 0], fov: 40, roll: -4 },
    { f: 1035, p: [-338, 58, 30], l: [-396, 55, 0], roll: -4.5, e: L },
    { f: 1064, p: [-215, 44, 34], l: [60, 0, -40], fov: 46, roll: -2 } ] },
  // 13. les familles, la course de dragsters, l'enfant à la glace
  { a: 1064, b: 1143, set: "gimli", grade: "golden", keys: [
    { f: 1064, p: [126, 1.1, 25.2], l: [176, 1.4, 29.5], fov: 44, roll: 2 },
    { f: 1095, p: [127.5, 1.1, 25.0], l: [177, 1.4, 29.5], roll: 2.5, e: L },
    { f: 1096, p: [150, 0.9, 17.8], l: [100, 1.2, 11.5], fov: 46, roll: -3 },
    { f: 1121, p: [151, 0.9, 18], l: [125, 1.0, 11], roll: -4, e: L },
    { f: 1122, p: [172.6, 0.95, 24.6], l: [-16, 7, -5.3], fov: 50, roll: 4 },
    { f: 1143, p: [172.4, 0.93, 24.7], l: [-16, 6, -5.3], roll: 4.5, e: L } ] },
  // 14. CLIMAX : le nez racle la piste (flash)
  { a: 1143, b: 1188, set: "gimli", grade: "golden", keys: [
    { f: 1143, p: [78, 0.55, 11.5], l: [59, 1.2, 0], fov: 42, roll: -6 },
    { f: 1160, p: [79, 0.6, 12], l: [100, 1.5, 0], roll: -4 },
    { f: 1188, p: [80, 0.7, 12.3], l: [138, 2.2, 0], roll: -2, e: L } ] },
  // 15. l'avion arrêté devant le public, panneau GIMLI au fond
  { a: 1188, b: 1250, set: "gimli", grade: "golden", keys: [
    { f: 1188, p: [173.5, 1.0, 25.4], l: [132, 3.0, 0], fov: 54, roll: 1 },
    { f: 1250, p: [174.3, 1.05, 25.9], l: [132, 3.2, 0], fov: 55, roll: 1.5, e: L } ] },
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
export const KICKS: [number, number][] = [[38, 0.25], [629, 0.35], [651, 0.35], [1146, 1.0], [1152, 0.5]];
export const kickAt = (f: number) => {
  let v = 0;
  for (const [k, amp] of KICKS) { const d = f - k; if (d >= 0 && d < 7) v += amp * (1 - d / 7) * (d % 2 ? -1 : 1); }
  return v;
};
