import React from "react";
import { Composition } from "remotion";
import { ExpressionSheet, PartsSheet, PoseSheet } from "./videos/molasses/Sheet";
import { MolassesShort, MOLASSES_FRAMES } from "./videos/molasses/Molasses";

export const Root: React.FC = () => (
  <>
    <Composition id="MolassesShort" component={MolassesShort} durationInFrames={MOLASSES_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ExpressionSheet" component={ExpressionSheet} durationInFrames={1} fps={30} width={1800} height={1200} />
    <Composition id="PartsSheet" component={PartsSheet} durationInFrames={1} fps={30} width={1800} height={700} />
    <Composition id="PoseSheet" component={PoseSheet} durationInFrames={1} fps={30} width={1800} height={2000} />
  </>
);
