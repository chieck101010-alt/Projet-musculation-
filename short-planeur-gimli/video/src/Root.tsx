import React from "react";
import { Composition } from "remotion";
import "@fontsource/montserrat/800.css";
import "@fontsource/montserrat/900.css";
import { Gimli } from "./gimli/Gimli";
import { TOTAL } from "./gimli/story";

export const Root: React.FC = () => (
  <Composition id="Gimli" component={Gimli} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
);
