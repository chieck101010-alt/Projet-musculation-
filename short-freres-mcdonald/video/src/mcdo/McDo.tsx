// « Les frères McDonald » : monde three.js posé image par image (story.ts), encre du monde (ink.ts),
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
import { Seg, layersAt, FLASH_AT, GradeId, W, TOTAL, YEARS } from "./story";
import { preloadImages } from "./images";
import { Captions } from "./Captions";

const GR: Record<GradeId, GradeParams> = {
  dusk: { ky: [0, 0.075, 0.22, 0.5, 0.79, 0.95, 1], sat: [0.9, 0.95, 0.92], tintS: [0.03, 0.0], tintM: [0.01, 0.0], tintH: [-0.01, 0.01], vig: [0.22, 0.4] },
  day: { ky: [0, 0.085, 0.25, 0.55, 0.83, 0.96, 1], sat: [0.88, 0.92, 0.88], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [0, 0], vig: [0.16, 0.42] },
  golden: { ky: [0, 0.08, 0.235, 0.52, 0.81, 0.95, 1], sat: [0.86, 0.94, 0.96], tintS: [0.025, 0.004], tintM: [0, 0], tintH: [-0.014, 0.008], vig: [0.22, 0.4] },
  flashback: { ky: [0.03, 0.12, 0.27, 0.53, 0.78, 0.9, 0.97], sat: [0.68, 0.72, 0.7], tintS: [0.01, 0.01], tintM: [-0.01, 0.015], tintH: [-0.02, 0.02], vig: [0.32, 0.35] },
  office: { ky: [0, 0.08, 0.24, 0.53, 0.81, 0.95, 1], sat: [0.9, 0.95, 0.92], tintS: [0.02, 0.006], tintM: [0, 0.004], tintH: [-0.006, 0.006], vig: [0.24, 0.4] },
  night: { ky: [0, 0.07, 0.2, 0.47, 0.76, 0.92, 1], sat: [1, 1.05, 1], tintS: [0.03, 0], tintM: [0.01, 0], tintH: [0, 0], vig: [0.25, 0.4] },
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

export const useFonts = () => {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all([document.fonts.load("800 100px Montserrat"), document.fonts.load("900 100px Montserrat")]).then(() => { setOk(true); continueRender(h); });
  }, [h]);
  return ok;
};

/** étiquette d'année en haut à gauche (vieille étiquette crème, bord encré), 1,6 s */
const YearTag: React.FC<{ f: number }> = ({ f }) => {
  const y = YEARS.find(([, at]) => f >= at - 2 && f < at + 48);
  if (!y) return null;
  const t = f - (y[1] - 2), k = Math.min(1, (t + 1) / 5), out = Math.max(0, (t - 42) / 6);
  return (
    <AbsoluteFill style={{ top: 230, left: 80, width: 420, height: 160, opacity: 1 - out }}>
      <div style={{ transform: `rotate(-4deg) scale(${1.4 - 0.4 * k})`, transformOrigin: "left center", display: "inline-block", background: "#fbf3df", border: "7px solid #1a1014",
        borderRadius: 12, padding: "6px 26px", fontFamily: "Montserrat", fontWeight: 900, fontSize: 84, color: "#d8282e", letterSpacing: 2, boxShadow: "6px 8px 0 #1a1014" }}>{y[0]}</div>
    </AbsoluteFill>
  );
};

/** compteur des restaurants (rafale de nuit) : file jusqu'à 45 356 (fin 2025) */
const Counter: React.FC<{ f: number }> = ({ f }) => {
  const a = W("brille"), b = W("45"), end = W("sauf") - 1;
  if (f < a || f >= end) return null;
  const n = Math.round(45356 * Math.min(1, ((f - a) / (b + 6 - a)) ** 1.6));
  const sc = f >= b && f < b + 6 ? 1.18 - 0.03 * (f - b) : 1;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 240, height: 260 }}>
      <div style={{ transform: `scale(${sc})`, fontFamily: "Montserrat", fontWeight: 900, fontSize: 150, color: "#ffd23a", lineHeight: 1,
        textShadow: "0 0 30px rgba(255,180,40,0.8), 5px 5px 0 #1a1014, -5px -5px 0 #1a1014, 5px -5px 0 #1a1014, -5px 5px 0 #1a1014, 0 10px 0 #1a1014" }}>
        {n.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ")}</div>
      <div style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 52, color: "#fff", marginTop: 6, letterSpacing: 4,
        textShadow: "3px 3px 0 #1a1014, -3px -3px 0 #1a1014, 3px -3px 0 #1a1014, -3px 3px 0 #1a1014" }}>RESTAURANTS</div>
    </AbsoluteFill>
  );
};

/** tampon final « VÉRIFIÉ » (règle de la chaîne) + rappel des sources */
const Verified: React.FC<{ f: number }> = ({ f }) => {
  const a = W("signé") + 4;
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

export const McDo: React.FC = () => {
  const f = useCurrentFrame();
  const ok = useFonts();
  const imgs = useImages();
  const { audio, clean } = getInputProps() as { audio?: boolean; clean?: boolean };
  if (!ok || !imgs) return null;
  const d = f - FLASH_AT;
  const flash = d >= 0 && d < 15 ? (d < 6 ? (d + 1) / 6 : 1 - (d - 5) / 10) : 0;
  void TOTAL;
  return (
    <AbsoluteFill style={{ background: "#0b1233" }}>
      {layersAt(f).map((l) => <SegView key={l.seg.a} seg={l.seg} alpha={l.alpha} />)}
      {clean ? null : <>
        <YearTag f={f} />
        <Counter f={f} />
        <Verified f={f} />
        {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: Math.min(1, flash) }} />}
        <Captions />
      </>}
      {audio ? <Audio src={staticFile("mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
