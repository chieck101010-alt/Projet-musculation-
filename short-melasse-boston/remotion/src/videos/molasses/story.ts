// Timeline of "The Molasses Wave" (60 s, 30 fps): every shot starts 2 frames before the first word of its sentence
// (words.json = the real voice timings), camera keys glide with smootherstep (no hand-held float), holds always creep,
// impacts get 7-frame flip kicks. Light: winter noon -> deep blue from "You see," (over 1.5 s) -> golden summer at the end.
import SENT from "./sentences.json";
import WORDS from "./words.json";

export const FPS = 30;
export const TOTAL = 1800;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const smoother = (x: number) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

type W = { w: string; start: number; end: number };
export const WORDS_T: W[] = (WORDS as { words: W[] }).words;
type S = { n: number; start: number; end: number; first: number; text: string };
const SN: S[] = SENT as S[];
/** frame where sentence n (1-based) starts, minus a 2-frame lead */
export const SF = (n: number) => (n === 1 ? 0 : Math.round(SN[n - 1].start * FPS) - 2);
/** time (s) of the k-th word whose text starts with `w` (case-insensitive), searching from sentence n */
export const wordT = (n: number, w: string, k = 0) => {
  const from = SN[n - 1].first;
  let c = 0;
  for (let i = from; i < WORDS_T.length; i++) if (WORDS_T[i].w.toLowerCase().replace(/[^a-z0-9']/g, "").startsWith(w)) { if (c++ === k) return WORDS_T[i].start; }
  return SN[n - 1].start;
};
export const wordF = (n: number, w: string, k = 0) => Math.round(wordT(n, w, k) * FPS);

export type Light = "day" | "night" | "golden";
export type Set = "street" | "kitchen";
export type ShotDef = { id: number; a: number; b: number; set: Set };
export const SHOTS: ShotDef[] = Array.from({ length: 17 }, (_, i) => ({
  id: i + 1, a: SF(i + 1), b: i < 16 ? SF(i + 2) : TOTAL, set: i + 1 === 12 ? "kitchen" : "street",
}));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// light
export const NIGHT_AT = wordF(10, "you"); // "You see,"
export const NIGHT_LEN = 45;
export const SUMMER_AT = SHOTS[16].a;
/** 0 = day, 1 = night (blend); golden from the last shot */
export const nightK = (f: number) => (f >= SUMMER_AT ? 0 : smooth((f - NIGHT_AT) / NIGHT_LEN));
export const lightAt = (f: number): { base: Light; k: number } => (f >= SUMMER_AT ? { base: "golden", k: 0 } : { base: "day", k: nightK(f) });

// crossfades (frames) at place changes, white flashes
export const XFADE: Record<number, number> = { 12: 6, 13: 6, 17: 8 };
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const RIVETS = [wordF(6, "rivets"), wordF(6, "start"), wordF(6, "popping"), wordF(6, "like"), wordF(6, "gunshots")];
export const FLASHES = [SHOTS[1].a, RIVETS[0], wordF(16, "court")];

// ---------------- world places ----------------
export const TANK: V3 = [22, 0, -24];
export const TANK_R = 13.5, TANK_H = 15.2;
export const FIRE: V3 = [52, 0, -14];
export const KITCHEN: V3 = [-400, 0, 0];
export const HERO: V3 = [-4, 0, 2.5]; // the docker's street mark

// ---------------- the wave (radial flood from the tank) ----------------
/** front radius from the tank centre, crest height, "frozen" flag (hook / but wait), runny (fast glossy) */
export type WaveState = { R: number; H: number; on: boolean; pool: number; frost: number; burst: boolean };
const BURST = SHOTS[6].a;
export const waveAt = (f: number): WaveState => {
  const id = shotAt(f).id;
  if (id === 1) return { R: 33.6, H: 7.6, on: true, pool: 0, frost: 0, burst: true };                // the hook: frozen wall behind him
  if (id <= 6) return { R: 0, H: 0, on: false, pool: 0, frost: 0, burst: false };
  if (id === 7) { const u = (f - BURST) / (SHOTS[6].b - BURST); return { R: lerp(TANK_R, 34.5, easeOut(u)), H: lerp(7.6, 6.4, u), on: true, pool: lerp(0, 0.3, u), frost: 0, burst: true }; }
  if (id === 8) { const u = (f - SHOTS[7].a) / (SHOTS[7].b - SHOTS[7].a); return { R: lerp(34.5, 62, u), H: lerp(6.4, 3.4, u), on: true, pool: lerp(0.3, 0.6, u), frost: 0, burst: true }; }
  if (id === 9 || id === 10) return { R: 30, H: 6.2, on: true, pool: 0.35, frost: 0, burst: true };      // "but wait": frozen
  if (id === 11) { const u = (f - SHOTS[10].a) / (SHOTS[10].b - SHOTS[10].a); return { R: lerp(18, 46, u), H: lerp(5, 3.4, u), on: true, pool: 0.4, frost: 0, burst: true }; }
  if (id === 17) return { R: 0, H: 0, on: false, pool: 0, frost: 0, burst: false };
  // night, set: no wave, a stiff pool that frosts over
  const u = clamp01((f - SHOTS[12].a) / 120);
  return { R: 0, H: 0, on: false, pool: 0.62, frost: id >= 13 ? u : 0, burst: true };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Key = { f: number; pos: V3; look: V3; fov?: number; roll?: number };
const K = (f: number, pos: V3, look: V3, fov = 40, roll = 0): Key => ({ f, pos, look, fov, roll });
const path = (keys: Key[], f: number): Cam => {
  if (f <= keys[0].f) return { pos: keys[0].pos, look: keys[0].look, fov: keys[0].fov!, roll: keys[0].roll! };
  for (let i = 1; i < keys.length; i++) if (f <= keys[i].f) {
    const a = keys[i - 1], b = keys[i], t = smoother((f - a.f) / (b.f - a.f));
    return { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov!, b.fov!, t), roll: lerp(a.roll!, b.roll!, t) };
  }
  const z = keys[keys.length - 1];
  return { pos: z.pos, look: z.look, fov: z.fov!, roll: z.roll! };
};
const S_ = (n: number) => SHOTS[n - 1];
const H = HERO;
export const CAMS: Record<number, (f: number) => Cam> = {
  1: (f) => path([K(0, [-2.5, 44, 5.5], [-4, 0, -3.5], 52), K(70, [-3.8, 8.5, 6.6], [-4, 3.2, -3], 50), K(S_(1).b, [-4.7, 1.0, 7.0], [-3.9, 4.0, -4], 54)], f),
  2: (f) => path([K(S_(2).a, [12.2, 1.15, 0.6], [20, 6.2, -12], 52), K(S_(2).b, [12.9, 1.25, -0.4], [20.5, 7.4, -12], 50)], f),
  3: (f) => path([K(S_(3).a, [17.9, 1.75, -5.9], [19.4, 1.75, -9.6], 40), K(S_(3).b, [18.3, 1.8, -6.6], [19.5, 1.85, -9.7], 36)], f),
  4: (f) => path([K(S_(4).a, [11.6, 1.4, -0.6], [20, 4.6, -12], 52), K(S_(4).b, [12.2, 1.45, -1.4], [20, 4.9, -12], 50)], f),
  5: (f) => path([K(S_(5).a, [12.4, 2.9, -4.0], [17.3, 3.3, -10.2], 46), K(S_(5).b, [13.6, 3.2, -4.5], [18.4, 3.6, -10.4], 44)], f),
  6: (f) => path([K(S_(6).a, [20.4, 5.9, -5.2], [21.6, 6.1, -10.6], 44), K(RIVETS[4] - 6, [20.3, 5.8, -5.6], [21.6, 6.1, -10.6], 42),
    K(S_(6).b, [13.5, 1.8, -0.6], [18.5, 3.6, -9], 46)], f),
  7: (f) => path([K(S_(7).a, [-12, 2.2, 3.2], [8, 3.4, -6], 46), K(S_(7).b, [-21, 3.2, 4.2], [2, 3.2, -4], 50, 4.5)], f),
  8: (f) => path([K(S_(8).a, [27, 3.4, 4.6], [44, 4.2, -9], 46, -3), K(S_(8).b, [48, 4.2, 4.6], [60, 3.2, -12], 46, -4)], f),
  9: (f) => { const u = smoother((f - S_(9).a) / (S_(9).b - S_(9).a)), a = lerp(-0.45, 0.4, u), r = 4.4;
    return { pos: [H[0] + Math.sin(a) * r, 2.1, H[2] + Math.cos(a) * r], look: [H[0], 1.7, H[2] - 0.5], fov: 40, roll: 0 }; },
  10: (f) => path([K(S_(10).a, [-3.3, 1.7, 6.9], [-3.1, 1.6, 1.2], 44), K(S_(10).b, [-3.1, 2.1, 7.1], [-3.0, 1.7, 1.0], 50)], f),
  11: (f) => path([K(S_(11).a, [-14.0, 2.5, 6.6], [-8.0, 1.3, 2.4], 52), K(S_(11).b, [-14.8, 2.4, 6.5], [-8.3, 1.3, 2.2], 52)], f),
  12: (f) => path([K(S_(12).a, [KITCHEN[0] + 0.9, 1.65, 3.2], [KITCHEN[0] - 0.3, 1.25, -2.4], 42), K(S_(12).b, [KITCHEN[0] + 0.6, 1.6, 2.3], [KITCHEN[0] - 0.3, 1.25, -2.4], 40)], f),
  13: (f) => path([K(S_(13).a, [H[0], 5.2, H[2] + 4.6], [H[0], 0.6, H[2] - 0.6], 46), K(S_(13).b, [H[0] + 0.3, 2.6, H[2] + 4.3], [H[0], 1.0, H[2] - 0.4], 44)], f),
  14: (f) => path([K(S_(14).a, [H[0] + 0.85, 2.2, H[2] + 4.6], [H[0] + 0.85, 1.0, H[2] - 1.2], 56), K(S_(14).b, [H[0] + 0.85, 2.0, H[2] + 4.2], [H[0] + 0.85, 1.0, H[2] - 1.2], 52)], f),
  15: (f) => path([K(S_(15).a, [H[0] + 1.1, 2.4, H[2] + 4.2], [H[0] + 1.2, 0.8, H[2] + 1.0], 46), K(S_(15).b, [H[0] + 1.15, 1.9, H[2] + 2.9], [H[0] + 1.2, 0.7, H[2] + 1.0], 30)], f),
  16: (f) => path([K(S_(16).a, [13.0, 1.6, -3.4], [13.9, 1.1, -7.1], 44), K(S_(16).b - 20, [14.9, 1.8, -2.4], [15.3, 1.4, -7.6], 52), K(S_(16).b, [15.0, 1.8, -2.3], [15.3, 1.4, -7.6], 50)], f),
  17: (f) => path([K(S_(17).a, [H[0], 1.7, H[2] + 4.3], [H[0], 1.6, H[2] - 1], 40), K(S_(17).a + 75, [H[0] + 0.1, 1.8, H[2] + 3.6], [H[0], 1.6, H[2] - 1], 38), K(S_(17).b, [H[0] + 0.5, 6.5, H[2] + 4.3], [H[0] - 2, 5, -18], 46)], f),
};
/** impact kicks: (frame, strength px@1080) */
export const KICKS: [number, number][] = [...RIVETS.map((f) => [f, 10] as [number, number]), [S_(7).a + 4, 16], [wordF(8, "bends"), 9], [wordF(8, "crushes"), 12], [wordF(16, "court"), 8]];
export const kickAt = (f: number) => {
  let x = 0, y = 0;
  for (const [k, s] of KICKS) { const d = f - k; if (d >= 0 && d < 7) { const a = s * (1 - d / 7) * (d % 2 ? -1 : 1); x += a; y += a * 0.6; } }
  return [x, y];
};
export const camAt = (id: number, f: number): Cam => {
  const c = CAMS[id](f);
  // groan: a slow 3 Hz wobble during shot 4
  if (id === 4) { const t = (f - S_(4).a) / FPS; c.roll += 0.6 * Math.sin(t * 19) * Math.min(1, t * 2); }
  return c;
};

/** lens blur per shot (circle of confusion at infinity, px @1080) and an optional focus point */
export const dofAt = (f: number): { cInf: number; focus?: V3 } => {
  const id = shotAt(f).id;
  const T: Record<number, number> = { 1: 0, 2: 6, 3: 14, 4: 8, 5: 10, 6: 14, 7: 6, 8: 4, 9: 11, 10: 10, 11: 5, 12: 12, 13: 6, 14: 12, 15: 14, 16: 13, 17: 7 };
  const cInf = id === 1 ? lerp(0, 6, smooth((f - 80) / 40)) : T[id];
  return { cInf };
};

// ---------------- subtitles: 1-3 words, hard swaps on each chunk ----------------
export type Cap = { a: number; b: number; text: string };
export const CAPS: Cap[] = (() => {
  const out: Cap[] = [];
  let i = 0;
  while (i < WORDS_T.length) {
    let txt = WORDS_T[i].w, j = i + 1;
    const clean = (w: string) => w.replace(/[^A-Za-z0-9'-]/g, "");
    // join tiny words with the next one (max 2 words, max 14 chars), never across a sentence end
    while (j < WORDS_T.length && j - i < 2 && !/[.?!:]$/.test(WORDS_T[j - 1].w) && (clean(WORDS_T[j - 1].w).length <= 3) && (txt + " " + WORDS_T[j].w).length <= 14) { txt += " " + WORDS_T[j].w; j++; }
    out.push({ a: Math.round(WORDS_T[i].start * FPS), b: 0, text: txt.replace(/[,;]$/, "") });
    i = j;
  }
  for (let k = 0; k < out.length; k++) out[k].b = k + 1 < out.length ? out[k + 1].a : TOTAL;
  return out;
})();
