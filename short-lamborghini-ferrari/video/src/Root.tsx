import React from "react";
import { Composition } from "remotion";
import "@fontsource/montserrat/800.css";
import "@fontsource/montserrat/900.css";
import { Lambo } from "./lambo/Lambo";
import { TOTAL } from "./lambo/story";

export const Root: React.FC = () => (
  <>
    <Composition id="Lambo" component={Lambo} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  </>
);
