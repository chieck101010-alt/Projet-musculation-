import React from "react";
import { Composition } from "remotion";
import "@fontsource/montserrat/800.css";
import "@fontsource/montserrat/900.css";
import { McDo } from "./mcdo/McDo";
import { TOTAL } from "./mcdo/story";

export const Root: React.FC = () => (
  <>
    <Composition id="McDo" component={McDo} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  </>
);
