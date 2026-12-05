// Planches de contrôle et d'export : "cast" = tous les personnages dans leurs poses ; sinon un dessin d'art.ts
// (exporté en PNG pour la retouche Adobe, puis déposé dans public/adobe/).
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen } from "./toon";
import { drawChar, LASZLO, JEREMY, LIVREUR, VENDEUR, Pose } from "./cast";
import { ART } from "./art";
import { useFonts } from "./fonts";

const CAST: [Parameters<typeof drawChar>[1], Pose][] = [
  [LASZLO, { expr: "grin", hold: "pizza" }], [LASZLO, { expr: "shock", pop: 1, hold: "pizza", sweat: 0.6 }], [LASZLO, { expr: "smile", mode: "sit" }], [LASZLO, { expr: "neutral", mode: "sit", blink: 1, zzz: 1, headTilt: 14 }],
  [LASZLO, { expr: "dream", mode: "sit" }], [LASZLO, { expr: "proud", mode: "sit", bulb: 1 }], [LASZLO, { expr: "lick", mode: "sit", item: ["slice", 1] }], [LASZLO, { expr: "grin", mode: "sit", item: ["camera", 1] }],
  [LASZLO, { expr: "wink", mode: "sit", item: ["slice", 1], thumb: true }], [LASZLO, { expr: "grin", mode: "sit", point: 1 }], [LASZLO, { expr: "laugh", wave: 1, item: ["slice", 1] }], [LASZLO, { expr: "smile", mode: "sit", quest: 1 }],
  [JEREMY, { expr: "grin", wave: 1 }], [JEREMY, { expr: "talk", call: true, cardL: true }], [JEREMY, { expr: "laugh", mode: "sit", wave: 1 }], [JEREMY, { expr: "smile" }],
  [LIVREUR, { expr: "smile", hold: "pizza" }], [LIVREUR, { expr: "suspicious", quest: 1, headTilt: 8 }], [VENDEUR, { expr: "suspicious", headTilt: 6 }], [VENDEUR, { expr: "sneer", pockets: true }],
];

export const SHEET_SIZE = (name: string): [number, number] => name === "cast" ? [2400, 4000] : (ART[name]?.size ?? [1024, 1024]);

const Draw: React.FC<{ name: string }> = ({ name }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [w, h] = SHEET_SIZE(name);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    if (name === "cast") {
      g.fillStyle = "#d9dde6"; g.fillRect(0, 0, w, h);
      CAST.forEach(([o, s], i) => {
        g.save(); g.translate((i % 4) * 600, Math.floor(i / 4) * 660 - 200); g.scale(1, 1);
        drawChar(new Pen(g), o, { seed: 3 + i, ...s }); g.restore();
      });
    } else ART[name].draw(g);
  }, [name, w, h]);
  return <canvas ref={ref} width={w} height={h} style={{ width: "100%", height: "100%" }} />;
};

export const Sheet: React.FC<{ name: string }> = ({ name }) => {
  const ok = useFonts();
  if (!ok) return null;
  return <AbsoluteFill style={{ background: "transparent" }}><Draw name={name} /></AbsoluteFill>;
};
