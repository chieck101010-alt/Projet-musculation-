import React from "react";
import { Composition } from "remotion";
import "@fontsource/montserrat/800.css";
import "@fontsource/montserrat/900.css";
import { Pizza } from "./pizza/Pizza";
import { TOTAL } from "./pizza/story";
import { Sheet, SHEET_SIZE } from "./pizza/Sheet";
import { Cover } from "./pizza/Cover";

export const Root: React.FC = () => (
  <>
    <Composition id="PizzaBitcoin" component={Pizza} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{ frame: 24 }} />
    <Composition id="Sheet" component={Sheet} durationInFrames={1} fps={30} width={2400} height={4000} defaultProps={{ name: "cast" }}
      calculateMetadata={({ props }) => { const [width, height] = SHEET_SIZE(props.name); return { width, height }; }} />
  </>
);
