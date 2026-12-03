import React from "react";
import { Composition, Still } from "remotion";
import "@fontsource/montserrat/800.css";
import "@fontsource/montserrat/900.css";
import { Gimli } from "./gimli/Gimli";
import { TOTAL } from "./gimli/story";
import { Thumb, ThumbProps } from "./gimli/Thumb";

const THUMB: ThumbProps = {
  f: 1166, p: [165, 1.2, -22], l: [112, 6.0, 0], fov: 36, roll: 4, spark: [165, 1210, 660, -28],
  chars: [{ who: "kid", x: 830, y: 2300, h: 1600, pose: { mode: "stand", expr: "shock", prop: "icecream", seed: 61 } }],
};

export const Root: React.FC = () => (
  <>
    <Composition id="Gimli" component={Gimli} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
    <Still id="Thumb" component={Thumb} width={1080} height={1920} defaultProps={THUMB} />
  </>
);
