// Light presets of the molasses short: winter noon (the skill's "day"), deep-blue night (from "You see,"), and a
// golden summer evening for the payoff, plus a blend so the day -> night change happens on screen over 1.5 s.
import * as THREE from "three";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { GradeParams, GRADES } from "./grade";
import type { Light } from "./story";

const NIGHT: LightPreset = {
  az: 55, el: 34,
  lit: [0.42, 0.55, 1.05], shade: [0.07, 0.09, 0.24], lift: [0.03, 0.05, 0.15], lambert: 0.35, sideK: 0.85, term: 0.2,
  charTint: [0.66, 0.76, 1.0], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.8, 0.86, 1.0],
  blob: [0.55, 0.6, 0.8], actorShadow: false,
  top: "#0a1640", hor: "#26457e", skyCurve: [0, 0.5, 0.6], fog: "#203b70", fogNear: 22, fogFar: 260, sunDisc: "#000000",
  sunCol: "#a8c0ff", sunI: 1.4, sky: "#3a5a9a", ground: "#1a1a30", hemiI: 0.4,
  bias: -0.00025, normalBias: 0.015,
};
const NIGHT_LOOK: WorldLook = {
  sky: { c: ["#2e4f8c", "#25437e", "#1b356c", "#13285a", "#0a1a44"], e: [0, 3, 8, 16, 40] },
  water: { near: "#123062", mid: "#0e2752", far: "#1d3c72", crest: "#4f7cc2", trough: "#081a3a", glint: "#c4dbff", shade: [0.5, 0.55, 0.8] },
  cloud: { lit: "#5a74b0", mid: "#3a5290", shade: "#22356a" },
  bounce: [0, 0, 0], sat: 1.0,
};
const SUMMER: LightPreset = { ...LIGHTS.golden, az: 38, el: 16, sunI: 4.6 };
export const PRESET: Record<Light, LightPreset> = { day: LIGHTS.day, night: NIGHT, golden: SUMMER };
export const LOOKS: Record<Light, WorldLook> = { day: LOOK.day, night: NIGHT_LOOK, golden: LOOK.golden };

export const GRADE_NIGHT: GradeParams = {
  ky: [0, 0.085, 0.235, 0.52, 0.8, 0.93, 1],
  sat: [1.0, 1.08, 1.0],
  tintS: [0.045, -0.012], tintM: [0.03, -0.006], tintH: [0.01, 0],
  vig: [0.26, 0.4],
};
export const GRADE_OF: Record<Light, GradeParams> = { day: GRADES.day, night: GRADE_NIGHT, golden: GRADES.golden };

const c1 = new THREE.Color(), c2 = new THREE.Color();
const mixHex = (a: string, b: string, t: number) => "#" + c1.set(a).lerp(c2.set(b), t).getHexString();
const mixArr = <T extends number[]>(a: T, b: T, t: number) => a.map((v, i) => v + (b[i] - v) * t) as T;
/** blend two presets (numbers, triples and colours); booleans switch at the midpoint */
export const mixPreset = (a: LightPreset, b: LightPreset, t: number): LightPreset => {
  if (t <= 0) return a; if (t >= 1) return b;
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(a) as (keyof LightPreset)[]) {
    const x = a[k], y = b[k];
    o[k] = typeof x === "number" ? x + ((y as number) - x) * t : typeof x === "string" ? mixHex(x, y as string, t)
      : Array.isArray(x) ? mixArr(x as number[], y as number[], t) : t < 0.5 ? x : y;
  }
  return o as LightPreset;
};
export const mixLook = (a: WorldLook, b: WorldLook, t: number): WorldLook => {
  if (t <= 0) return a; if (t >= 1) return b;
  return {
    sky: { c: a.sky.c.map((h, i) => mixHex(h, b.sky.c[i], t)), e: mixArr(a.sky.e, b.sky.e, t) },
    water: {
      near: mixHex(a.water.near, b.water.near, t), mid: mixHex(a.water.mid, b.water.mid, t), far: mixHex(a.water.far, b.water.far, t),
      crest: mixHex(a.water.crest, b.water.crest, t), trough: mixHex(a.water.trough, b.water.trough, t), glint: mixHex(a.water.glint, b.water.glint, t),
      shade: mixArr(a.water.shade, b.water.shade, t),
    },
    cloud: { lit: mixHex(a.cloud.lit, b.cloud.lit, t), mid: mixHex(a.cloud.mid, b.cloud.mid, t), shade: mixHex(a.cloud.shade, b.cloud.shade, t) },
    bounce: mixArr(a.bounce, b.bounce, t), sat: a.sat + (b.sat - a.sat) * t,
  };
};
/** preset + look + grade for a light state {base, k = night blend} */
export const lightState = (base: Light, k: number) => {
  if (base !== "day" || k <= 0) return { L: PRESET[base], look: LOOKS[base], grade: [GRADE_OF[base]] as [GradeParams, GradeParams?, number?] };
  return { L: mixPreset(PRESET.day, NIGHT, k), look: mixLook(LOOK.day, NIGHT_LOOK, k), grade: [GRADES.day, GRADE_NIGHT, k] as [GradeParams, GradeParams?, number?] };
};
