// Character deliverables rendered as transparent PNG stills: the 6-expression sheet, the cut-out parts sheet
// (head / torso / arms / legs, each on its own) and a pose sheet of the rig (QA).
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { Pen } from "./toon";
import { drawDocker, partHead, partTorso, partArm, partLegs, Pose, Mood, ARMS, DOCKER } from "./docker";

const useCanvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender("sheet"));
  useEffect(() => { const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, w, h); draw(g); continueRender(handle); }, [handle, w, h, draw]);
  return ref;
};

const MOODS: Mood[] = ["happy", "nervous", "shocked", "shouting", "confused", "neutral"];

/** 6 heads (head + shoulders), 3 x 2, transparent */
const drawExpr = (g: CanvasRenderingContext2D) => {
  MOODS.forEach((m, i) => {
    const cx = (i % 3) * 600, cy = Math.floor(i / 3) * 600;
    g.save(); g.beginPath(); g.rect(cx, cy, 600, 600); g.clip(); g.translate(cx, cy); g.scale(1.55, 1.55); g.translate(-107, -95);
    const pen = new Pen(g), P: Pose = { mood: m, seed: 3 };
    partTorso(pen, P, DOCKER); partHead(pen, P, DOCKER);
    g.restore();
  });
};
export const ExpressionSheet: React.FC = () => {
  const ref = useCanvas(1800, 1200, drawExpr);
  return <AbsoluteFill><canvas ref={ref} width={1800} height={1200} /></AbsoluteFill>;
};

/** the cut-out parts, separated: head, torso, left arm, right arm, legs */
const drawParts = (g: CanvasRenderingContext2D) => {
  const P: Pose = { mood: "neutral", seed: 3, armL: ARMS.hang, armR: ARMS.hang };
  const at = (x: number, y: number, k: number, fn: (p: Pen) => void) => { g.save(); g.translate(x, y); g.scale(k, k); fn(new Pen(g)); g.restore(); };
  at(-120, -160, 1.2, (p) => partHead(p, P, DOCKER));
  at(330, -180, 1.2, (p) => partTorso(p, P, DOCKER));
  at(700, -230, 1.2, (p) => partArm(p, P, DOCKER, -1));
  at(900, -230, 1.2, (p) => partArm(p, P, DOCKER, 1));
  at(1150, -560, 1.2, (p) => partLegs(p, P, DOCKER));
};
export const PartsSheet: React.FC = () => {
  const ref = useCanvas(1800, 700, drawParts);
  return <AbsoluteFill><canvas ref={ref} width={1800} height={700} /></AbsoluteFill>;
};

/** rig QA: the poses used in the film */
const POSES: Pose[] = [
  { mood: "happy", armR: ARMS.hold, propR: "sandwich" },
  { mood: "neutral", armL: ARMS.hang, armR: ARMS.point },
  { mood: "happy", armR: ARMS.raise, propR: "cup" },
  { mood: "shouting", legs: "run", phase: 0.15, armL: ARMS.up, armR: ARMS.up },
  { mood: "confused", armR: ARMS.hold, propR: "jar", armL: ARMS.scratch },
  { mood: "nervous", legs: "stuck", armL: ARMS.out, armR: ARMS.out },
  { mood: "shocked", armL: ARMS.raise, armR: ARMS.raise },
  { mood: "neutral", legs: "ladder", armR: ARMS.up, propR: "brush" },
];
const drawPoses = (g: CanvasRenderingContext2D) => {
  POSES.forEach((P, i) => { g.save(); g.translate((i % 4) * 450 - 75, Math.floor(i / 4) * 1000); g.scale(1, 1); drawDocker(new Pen(g), { seed: 3, ...P }); g.restore(); });
};
export const PoseSheet: React.FC = () => {
  const ref = useCanvas(1800, 2000, drawPoses);
  return <AbsoluteFill style={{ background: "#d9e6f2" }}><canvas ref={ref} width={1800} height={2000} /></AbsoluteFill>;
};
