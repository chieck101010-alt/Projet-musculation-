// "The Molasses Wave": 60 s vertical short in the flat-characters-in-a-3D-toon-world style. One three.js world posed
// per frame from the timeline (story.ts). Post chain from the skill: InkPass -> lens blur (pre + main) -> bloom ->
// NEUTRAL tone map -> colour grade (blended noon -> night on "You see,"). Captions: 1-2 words, white Inter Black with a
// thin black outline, lower middle, hard swaps on each chunk (word timings from the voice).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect } from "./grade";
import { lightState } from "./lightmix";
import { TOTAL, SHOTS, layersAt, dofAt, lightAt, kickAt, FLASHES, CAPS } from "./story";

export const MOLASSES_FRAMES = TOTAL;
type PostToggles = { ink: boolean; lens: boolean; bloom: boolean; grade: boolean; msaa: number; audio: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, bloom: true, grade: true, msaa: 4, audio: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 5, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3();

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(lightState("day", 0).grade[0]),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => {
    const kids = [
      on.ink ? <primitive key="ink" object={fx.ink} dispose={null} /> : null,
      on.lens ? <primitive key="pre" object={fx.lens.pre} dispose={null} /> : null,
      on.lens ? <primitive key="lens" object={fx.lens.main} dispose={null} /> : null,
      on.bloom ? <primitive key="bloom" object={fx.bloom} dispose={null} /> : null,
      <primitive key="tone" object={fx.tone} dispose={null} />,
      on.grade ? <primitive key="grade" object={fx.grade} dispose={null} /> : null,
    ].filter(Boolean) as React.ReactElement[];
    return <EffectComposer multisampling={on.msaa}>{kids}</EffectComposer>;
  }, [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(id, f, cam, scene);
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, target.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  const ls = lightAt(f), g = lightState(ls.base, ls.k).grade;
  fx.grade.set(g[0], g[1], g[2] ?? 0); fx.grade.amount = 1;
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => {
  const f = useCurrentFrame();
  const [kx, ky] = kickAt(f);
  return (
    <AbsoluteFill style={{ opacity: alpha, transform: kx || ky ? `translate(${kx}px, ${ky}px) scale(1.03)` : undefined }}>
      <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.15, far: 1500 }}>
        <Inner id={id} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const Caption: React.FC = () => {
  const f = useCurrentFrame();
  const c = CAPS.find((k) => f >= k.a && f < k.b);
  if (!c) return null;
  const pop = Math.min(1, (f - c.a + 1) / 3);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", top: 1920 * 0.66 }}>
      <div style={{
        fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 92, color: "#ffffff", textTransform: "uppercase", letterSpacing: -1,
        WebkitTextStroke: "7px #120c14", paintOrder: "stroke fill", textAlign: "center", lineHeight: 1.0, maxWidth: 940,
        textShadow: "0 6px 0 rgba(18,12,20,0.55)", transform: `scale(${0.86 + 0.14 * pop})`,
      }}>{c.text}</div>
    </AbsoluteFill>
  );
};

export const MolassesShort: React.FC = () => {
  const f = useCurrentFrame();
  const on = toggles();
  let flash = 0;
  for (const fl of FLASHES) if (f >= fl && f < fl + 4) flash = Math.max(flash, [1, 0.75, 0.45, 0.2][f - fl]);
  return (
    <AbsoluteFill style={{ background: "#0d1020" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Caption />
      {on.audio ? <Audio src={staticFile("mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
export const shotCount = SHOTS.length;
