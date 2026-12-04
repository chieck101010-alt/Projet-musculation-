// « Lamborghini contre Ferrari » : monde three.js posé image par image (story.ts), encre du monde (ink.ts),
// bloom des sources émissives, tone mapping NEUTRAL, étalonnage par ambiance (grade.ts), sous-titres, flash.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, EffectComposer, RenderPass, EffectPass } from "postprocessing";
import { InkPass, noInkFallback } from "./ink";
import { GradeEffect, GradeParams } from "./grade";
import { World } from "./world";
import { Seg, layersAt, FLASH_AT, GradeId, W, TOTAL } from "./story";
import { ferrariShield, lamboShield } from "./logos";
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

/** tampon « source » : la réplique d'Enzo vient du récit de son pilote d'essai */
const Stamp: React.FC<{ f: number }> = ({ f }) => {
  const a = W("répond"), b = W("mais") - 2;
  if (f < a || f >= b) return null;
  const k = Math.min(1, (f - a + 1) / 4), sc = 1.6 - 0.6 * k;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 250, height: 200, opacity: k }}>
      <div style={{ transform: `rotate(-7deg) scale(${sc})`, border: "7px solid #d8282e", borderRadius: 14, padding: "10px 26px", color: "#d8282e",
        fontFamily: "Montserrat", fontWeight: 900, fontSize: 40, letterSpacing: 2, background: "rgba(255,248,236,0.86)", textAlign: "center", lineHeight: 1.1 }}>
        RÉCIT DE SON<br />PILOTE D'ESSAI
      </div>
    </AbsoluteFill>
  );
};

/** écusson dessiné dans un canevas (mêmes dessins que dans la 3D) */
const Shield: React.FC<{ kind: "F" | "L"; w: number }> = ({ kind, w }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!;
    g.clearRect(0, 0, c.width, c.height);
    if (kind === "F") ferrariShield(g, 12, 12, w - 24); else lamboShield(g, 12, 12, w - 24, true);
  }, [kind, w]);
  return <canvas ref={ref} width={w} height={Math.round(w * 1.36)} style={{ width: w, height: Math.round(w * 1.36) }} />;
};

/** carton final : TEAM FERRARI ou TEAM LAMBORGHINI ? */
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const a = W("team", 0), b = W("team", 1);
  if (f < a - 2) return null;
  const pop = (s: number) => { const t = Math.max(0, Math.min(1, (f - s + 2) / 6)); return t <= 0 ? 0 : 1 + 0.25 * Math.sin(t * Math.PI) * (1 - t) + 0 * t; };
  const lab = (txt: string, col: string, size = 46) => (
    <div style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: size, color: col, textAlign: "center", lineHeight: 1.0, marginTop: 8,
      textShadow: "0 0 0 #000, 3px 3px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 0 6px 0 #000" }}>{txt}</div>
  );
  const pa = pop(a), pb = pop(b);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "flex-start", paddingTop: 230, gap: 40 }}>
      <div style={{ transform: `scale(${pa})`, opacity: pa > 0 ? 1 : 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Shield kind="F" w={250} />{lab("TEAM", "#ffffff")}{lab("FERRARI", "#ffd21f")}
      </div>
      <div style={{ alignSelf: "center", marginTop: -120, opacity: pb > 0 ? 1 : 0, fontFamily: "Montserrat", fontWeight: 900, fontSize: 58, color: "#fff",
        textShadow: "3px 3px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 0 6px 0 #000" }}>OU</div>
      <div style={{ transform: `scale(${pb})`, opacity: pb > 0 ? 1 : 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Shield kind="L" w={250} />{lab("TEAM", "#ffffff")}{lab("LAMBORGHINI", "#e2b23c", 38)}
      </div>
    </AbsoluteFill>
  );
};

export const Lambo: React.FC = () => {
  const f = useCurrentFrame();
  const ok = useFonts();
  const audio = (getInputProps() as { audio?: boolean }).audio;
  if (!ok) return null;
  const d = f - FLASH_AT;
  const flash = d >= 0 && d < 15 ? (d < 6 ? (d + 1) / 6 : 1 - (d - 5) / 10) : 0;
  void TOTAL;
  return (
    <AbsoluteFill style={{ background: "#0b1233" }}>
      {layersAt(f).map((l) => <SegView key={l.seg.a} seg={l.seg} alpha={l.alpha} />)}
      <Stamp f={f} />
      <EndCard f={f} />
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: Math.min(1, flash) }} />}
      <Captions />
      {audio ? <Audio src={staticFile("mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
