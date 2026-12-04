import React from "react";
import { Composition } from "remotion";
import "@fontsource/montserrat/800.css";
import "@fontsource/montserrat/900.css";
import { Napo } from "./napo/Napo";
import { TOTAL } from "./napo/story";

export const Root: React.FC = () => (
  <>
    <Composition id="Napoleon" component={Napo} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  </>
);
