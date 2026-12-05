import React from "react";
import { Composition } from "remotion";
import "@fontsource/montserrat/800.css";
import "@fontsource/montserrat/900.css";
import { Eiffel } from "./eiffel/Eiffel";
import { TOTAL } from "./eiffel/story";
import { Sheet, SHEET_SIZE } from "./eiffel/Sheet";
import { Cover } from "./eiffel/Cover";

export const Root: React.FC = () => (
  <>
    <Composition id="TourEiffel" component={Eiffel} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{ frame: 1684 }} />
    <Composition id="Sheet" component={Sheet} durationInFrames={1} fps={30} width={2400} height={4000} defaultProps={{ name: "cast" }}
      calculateMetadata={({ props }) => { const [width, height] = SHEET_SIZE(props.name); return { width, height }; }} />
  </>
);
