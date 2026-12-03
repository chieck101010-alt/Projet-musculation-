// « Le planeur de Gimli » : monde three.js posé image par image (story.ts), encre du monde (ink.ts),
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
import { Seg, layersAt, FLASH_AT, GradeId } from "./story";
import { Captions } from "./Captions";

const GR: Record<GradeId, GradeParams> = {
  dusk: { ky: [0, 0.075, 0.22, 0.5, 0.79, 0.95, 1], sat: [0.9, 0.95, 0.92], tintS: [0.03, 0.0], tintM: [0.01, 0.0], tintH: [-0.01, 0.01], vig: [0.22, 0.4] },
  day: { ky: [0, 0.085, 0.25, 0.55, 0.83, 0.96, 1], sat: [0.88, 0.92, 0.88], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [0, 0], vig: [0.16, 0.42] },
  golden: { ky: [0, 0.08, 0.235, 0.52, 0.81, 0.95, 1], sat: [0.86, 0.94, 0.96], tintS: [0.025, 0.004], tintM: [0, 0], tintH: [-0.014, 0.008], vig: [0.22, 0.4] },
  flashback: { ky: [0.03, 0.12, 0.27, 0.53, 0.78, 0.9, 0.97], sat: [0.68, 0.72, 0.7], tintS: [0.01, 0.01], tintM: [-0.01, 0.015], tintH: [-0.02, 0.02], vig: [0.32, 0.35] },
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

export const Gimli: React.FC = () => {
  const f = useCurrentFrame();
  const ok = useFonts();
  const audio = (getInputProps() as { audio?: boolean }).audio;
  if (!ok) return null;
  const d = f - FLASH_AT;
  const flash = d >= 0 && d < 15 ? (d < 6 ? (d + 1) / 6 : 1 - (d - 5) / 10) : 0;
  const ALARM = 600, inAl = (f >= ALARM && f < 616) || (f >= 669 && f < 726);
  const alarm = inAl ? (Math.floor((f - ALARM) / 6) % 2 === 0 ? (f < 616 ? 0.75 : 0.35) : 0.12) : 0;
  return (
    <AbsoluteFill style={{ background: "#0b1233" }}>
      {layersAt(f).map((l) => <SegView key={l.seg.a} seg={l.seg} alpha={l.alpha} />)}
      {alarm > 0 && <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(255,40,20,0) 35%, rgba(255,30,10,0.9) 100%)", opacity: alarm, mixBlendMode: "screen" }} />}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: Math.min(1, flash) }} />}
      <Captions />
      {audio ? <Audio src={staticFile("mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
