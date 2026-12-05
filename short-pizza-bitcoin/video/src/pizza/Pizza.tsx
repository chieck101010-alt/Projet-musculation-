// « Deux pizzas à un milliard » : monde three.js posé image par image (story.ts), encre du monde (ink.ts),
// bloom des sources émissives, tone mapping NEUTRAL, étalonnage par ambiance (grade.ts), sous-titres, flash.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, EffectComposer, RenderPass, EffectPass } from "postprocessing";
import { InkPass, noInkFallback } from "./ink";
import { GradeEffect, GradeParams } from "./grade";
import { World } from "./world";
import { Seg, layersAt, FLASH_AT, GradeId, TOTAL, YEARS, VERIFIED_AT, T, BOUNDS } from "./story";
import { useFonts } from "./fonts";
import { imgUrl } from "./images";
import { preloadImages } from "./images";
import { Captions } from "./Captions";

const GR: Record<GradeId, GradeParams> = {
  night: { ky: [0, 0.075, 0.22, 0.5, 0.79, 0.95, 1], sat: [0.95, 1.0, 0.95], tintS: [0.035, -0.004], tintM: [0.008, 0], tintH: [-0.012, 0.012], vig: [0.24, 0.4] },
  room: { ky: [0, 0.08, 0.24, 0.53, 0.81, 0.95, 1], sat: [0.92, 0.98, 0.94], tintS: [0.02, 0.004], tintM: [0, 0.004], tintH: [-0.008, 0.008], vig: [0.26, 0.4] },
  shop: { ky: [0, 0.085, 0.25, 0.54, 0.82, 0.96, 1], sat: [0.9, 0.95, 0.92], tintS: [0.025, -0.006], tintM: [0.006, -0.004], tintH: [0, 0], vig: [0.22, 0.42] },
  day: { ky: [0, 0.085, 0.25, 0.55, 0.83, 0.96, 1], sat: [0.9, 0.96, 0.92], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [-0.006, 0.006], vig: [0.18, 0.42] },
  golden: { ky: [0, 0.08, 0.235, 0.52, 0.81, 0.95, 1], sat: [0.88, 0.95, 0.96], tintS: [0.025, 0.004], tintM: [0, 0], tintH: [-0.014, 0.008], vig: [0.22, 0.4] },
  studio: { ky: [0, 0.08, 0.24, 0.53, 0.82, 0.95, 1], sat: [0.92, 0.98, 0.95], tintS: [0.03, -0.004], tintM: [0, 0], tintH: [-0.004, 0.004], vig: [0.28, 0.38] },
};

type PostToggles = { ink: boolean; bloom: boolean; grade: boolean; msaa: number; ubyte: boolean };
const toggles = (): PostToggles => ({ ink: true, bloom: true, grade: true, msaa: 4, ubyte: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.6, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const Inner: React.FC<{ seg: Seg; frame?: number }> = ({ seg, frame }) => {
  const cur = useCurrentFrame();
  const f = frame ?? cur;
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => new World(seg.set), [seg.set]);
  const on = useMemo(toggles, []);
  const comp = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: on.msaa, frameBufferType: on.ubyte ? THREE.UnsignedByteType : THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    const ink = new InkPass(scene, camera as THREE.PerspectiveCamera);
    if (on.ink) c.addPass(ink);
    const effects = [];
    if (on.bloom) effects.push(makeBloom());
    effects.push(new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }));
    if (on.grade) effects.push(new GradeEffect(GR[seg.grade], 1));
    c.addPass(new EffectPass(camera, ...effects));
    return { c, ink };
  }, [gl, scene, camera, seg.grade, on]);
  useEffect(() => () => { comp.ink.dispose(); comp.c.dispose(); }, [comp]);
  const dpr = gl.getPixelRatio();
  useEffect(() => { comp.c.setSize(size.width, size.height); }, [comp, size.width, size.height, dpr]);
  const dbg = (getInputProps() as { debug?: number }).debug;
  world.update(seg, f, camera as THREE.PerspectiveCamera, scene);
  noInkFallback(world.root);
  useFrame(() => { gl.toneMapping = THREE.NoToneMapping; comp.c.render(); }, 1);
  if (dbg === 2) console.error("DBG", size.width, size.height, dpr);
  return (<primitive object={world.root} dispose={null} />);
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
export const SegView: React.FC<{ seg: Seg; alpha: number; frame?: number }> = ({ seg, alpha, frame }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})}
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 4000 }}>
      <Inner seg={seg} frame={frame} />
    </ThreeCanvas>
  </AbsoluteFill>
);


const ink = (w: number) => `${w}px ${w}px 0 #1a1014, -${w}px ${w}px 0 #1a1014, ${w}px -${w}px 0 #1a1014, -${w}px -${w}px 0 #1a1014, 0 ${w + 5}px 0 #1a1014`;
const easeOut = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

/** étiquette de lieu / d'année en haut à gauche (étiquette crème, bord encré), 1,6 s ; « 2010 -> 2025 » qui défile pendant l'envol */
const YearTag: React.FC<{ f: number }> = ({ f }) => {
  let txt: string | null = null, t0 = 0, dur = 48;
  const y = YEARS.find(([, at]) => f >= at - 2 && f < at + 48);
  if (y) { txt = y[0]; t0 = y[1] - 2; }
  const ra = T.envole - 2, rb = T.an25;
  if (f >= ra && f < T.depassent + 10) { const yr = Math.round(2010 + 15 * Math.min(1, (f - ra) / (rb - ra))); txt = String(yr); t0 = ra; dur = T.depassent + 10 - ra; }
  if (!txt) return null;
  const t = f - t0, k = Math.min(1, (t + 1) / 5), out = Math.max(0, (t - dur + 6) / 6);
  return (
    <AbsoluteFill style={{ top: 230, left: 80, width: 700, height: 160, opacity: 1 - out }}>
      <div style={{ transform: `rotate(-4deg) scale(${1.4 - 0.4 * k})`, transformOrigin: "left center", display: "inline-block", background: "#fbf3df", border: "7px solid #1a1014",
        borderRadius: 12, padding: "6px 26px", fontFamily: "Montserrat", fontWeight: 900, fontSize: txt.length > 8 ? 62 : 84, color: "#d8282e", letterSpacing: 2, boxShadow: "6px 8px 0 #1a1014" }}>{txt}</div>
    </AbsoluteFill>
  );
};

/** compteur doré en dollars (accroche : 0 -> 1 milliard ; puis 41 $ -> 1 milliard pendant l'envol) */
const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " $";
// valeur approximative des 10 000 ₿ selon l'année affichée (interpolation log), puis 9,2e8 -> 1e9 jusqu'au flash
const VAL: [number, number][] = [[2010, 41], [2011, 5e4], [2013, 5e6], [2017, 1.5e8], [2021, 5e8], [2025, 9.2e8]];
const valueAt = (f: number) => {
  const ra = T.envole - 2, rb = T.an25;
  if (f < ra) return 41;
  if (f >= rb) { const k = Math.min(1, (f - rb) / (FLASH_AT - rb)); return 9.2e8 + 0.8e8 * k ** 1.7; }
  const yr = 2010 + 15 * (f - ra) / (rb - ra);
  const i = Math.max(0, VAL.findIndex(([y]) => y > yr) - 1), [y0, v0] = VAL[i], [y1, v1] = VAL[i + 1];
  return v0 * Math.pow(v1 / v0, (yr - y0) / (y1 - y0));
};
const Counter: React.FC<{ f: number }> = ({ f }) => {
  let v = -1, a = 0;
  if (f >= T.plus - 2 && f < BOUNDS.s3) { a = T.plus - 2; const k = Math.min(1, (f - a) / (T.dollars - a)); v = 1e9 * easeOut(k) ** 2.2; }
  else if (f >= BOUNDS.s11 && f < BOUNDS.s12) { a = BOUNDS.s11; v = valueAt(f); }
  if (v < 0) return null;
  const k = Math.min(1, (f - a + 1) / 5), done = v >= 1e9 - 1;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: done ? 400 : 420 }}>
      <div style={{ transform: `scale(${(1.3 - 0.3 * k) * (done ? 1.12 : 1)}) rotate(-2deg)`, fontFamily: "Montserrat", fontWeight: 900, fontSize: done ? 104 : 92, color: done ? "#ffd23a" : "#ffffff",
        textShadow: ink(7), letterSpacing: 1, whiteSpace: "nowrap" }}>{fmt(v)}</div>
    </AbsoluteFill>
  );
};

/** nom du programmeur (« Laszlo Hanyecz ») */
const NameTag: React.FC<{ f: number }> = ({ f }) => {
  const a = T.laszlo - 2, b = T.ordi + 14;
  if (f < a || f >= b) return null;
  const k = easeOut((f - a + 1) / 6), out = Math.max(0, (f - b + 6) / 6);
  return (
    <AbsoluteFill style={{ top: 400, left: 80, opacity: 1 - out }}>
      <div style={{ transform: `translateX(${(1 - k) * -500}px) rotate(-2deg)`, display: "inline-block", fontFamily: "Montserrat", lineHeight: 1.0 }}>
        <div style={{ background: "#f7931a", border: "6px solid #1a1014", borderRadius: 10, padding: "8px 22px", fontSize: 58, fontWeight: 900, color: "#ffffff", textShadow: ink(3), boxShadow: "6px 8px 0 #1a1014" }}>LASZLO HANYECZ</div>
        <div style={{ display: "inline-block", marginTop: 10, marginLeft: 20, background: "#fbf3df", border: "5px solid #1a1014", borderRadius: 8, padding: "4px 16px", fontSize: 36, fontWeight: 800, color: "#1a1014" }}>programmeur</div>
      </div>
    </AbsoluteFill>
  );
};

/** la photo-flash des deux pizzas + tampon « 1er ACHAT EN BITCOIN » */
const Photo: React.FC<{ f: number }> = ({ f }) => {
  const a = T.vrai + 1, b = BOUNDS.s10 + 22;
  if (f < a || f >= b) return null;
  const k = easeOut((f - a + 1) / 7), out = easeOut((f - b + 8) / 8), st = f >= a + 6 ? Math.min(1, (f - a - 5) / 4) : 0;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 560 }}>
      <div style={{ position: "relative", transform: `translateY(${(1 - k) * 900 + out * -1400}px) rotate(${-6 + 3 * k}deg)` }}>
        <img src={imgUrl("photo")} style={{ width: 780, border: "6px solid #1a1014", boxShadow: "12px 16px 0 rgba(10,8,14,0.85)", display: "block" }} />
        {st > 0 && <div style={{ position: "absolute", left: 300, top: 330, transform: `rotate(-12deg) scale(${1.8 - 0.8 * st})`, opacity: st, border: "9px solid #d8282e", borderRadius: 14,
          padding: "6px 22px", fontFamily: "Montserrat", fontWeight: 900, fontSize: 52, color: "#d8282e", background: "rgba(251,243,223,0.85)", lineHeight: 1.0, textAlign: "center" }}>1<sup style={{ fontSize: 30 }}>er</sup> ACHAT<br />EN BITCOIN</div>}
      </div>
    </AbsoluteFill>
  );
};

/** tampon final « VÉRIFIÉ » (règle de la chaîne) + rappel des sources */
const Verified: React.FC<{ f: number }> = ({ f }) => {
  const a = VERIFIED_AT;
  if (f < a) return null;
  const k = Math.min(1, (f - a + 1) / 4), sc = 1.7 - 0.7 * k;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 250, height: 260, opacity: k }}>
      <div style={{ transform: `rotate(-8deg) scale(${sc})`, border: "9px solid #2f9a4a", borderRadius: 16, padding: "8px 34px", color: "#2f9a4a",
        fontFamily: "Montserrat", fontWeight: 900, fontSize: 92, letterSpacing: 4, background: "rgba(251,243,223,0.9)", textAlign: "center", lineHeight: 1.0 }}>
        VÉRIFIÉ ✓<div style={{ fontSize: 30, letterSpacing: 1, color: "#1a1014", marginTop: 6 }}>sources en description</div>
      </div>
    </AbsoluteFill>
  );
};

const useImages = () => {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => delayRender("images Adobe"));
  useEffect(() => { preloadImages().then(() => { setOk(true); continueRender(h); }); }, [h]);
  return ok;
};

export const Pizza: React.FC<{ frame?: number }> = ({ frame }) => {
  const cur = useCurrentFrame(), f = frame ?? cur; // frame : image imposée (couverture)
  const ok = useFonts();
  const imgs = useImages();
  const { audio, clean } = getInputProps() as { audio?: boolean; clean?: boolean };
  if (!ok || !imgs) return null;
  const d = f - FLASH_AT;
  const flash = d >= 0 && d < 15 ? (d < 6 ? (d + 1) / 6 : 1 - (d - 5) / 10) : 0;
  const dc = f - T.vrai;
  const camFlash = dc >= 0 && dc < 8 ? 0.85 * (dc < 2 ? 1 : 1 - (dc - 1) / 7) : 0;
  void TOTAL;
  return (
    <AbsoluteFill style={{ background: "#141018" }}>
      {layersAt(f).map((l) => <SegView key={l.seg.a} seg={l.seg} alpha={l.alpha} frame={frame} />)}
      {clean ? null : <>
        <YearTag f={f} />
        <NameTag f={f} />
        <Counter f={f} />
        <Photo f={f} />
        <Verified f={f} />
        {camFlash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: camFlash }} />}
        {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: Math.min(1, flash) }} />}
        <Captions />
      </>}
      {audio ? <Audio src={staticFile("mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
