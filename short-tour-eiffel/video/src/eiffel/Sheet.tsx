// Planches de contrôle et d'export : "cast" = tous les personnages dans leurs poses ; sinon un dessin d'art.ts
// (exporté en PNG pour la retouche Adobe, puis déposé dans public/adobe/).
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen } from "./toon";
import { drawChar, LUSTIG, LUSTIG_NU, LUSTIG_PRISON, POISSON, dealer, MEFIANT, CHAUFFEUR, SERGENT, GUICHET, painter, passant, Pose } from "./cast";
import { ART } from "./art";
import { useFonts } from "./fonts";

const CAST: [Parameters<typeof drawChar>[1], Pose][] = [
  [LUSTIG, { expr: "sneer", item: ["notes", 1] }], [LUSTIG, { expr: "wink", shush: true }], [LUSTIG, { expr: "sad", pockets: true }],
  [LUSTIG, { expr: "sneer", palm: 1 }], [LUSTIG, { expr: "grin", item: ["case", 1], wave: 1 }], [LUSTIG_NU, { expr: "sneer" }],
  [POISSON, { expr: "dream", hold: "sheet" }], [POISSON, { expr: "shock", pop: 1 }], [POISSON, { expr: "suspicious", quest: 1 }],
  [POISSON, { expr: "nervous", hide: 1, blush: 1 }], [POISSON, { expr: "grin", bulb: 1 }], [POISSON, { expr: "nervous", item: ["envelope", 1], sweat: 0.4 }],
  [dealer(0), { expr: "grin", cigar: true }], [dealer(1), { expr: "neutral" }], [dealer(2), { expr: "shock", pop: 0.8 }], [dealer(3), { expr: "smile" }],
  [MEFIANT, { expr: "suspicious" }], [CHAUFFEUR, { expr: "neutral" }], [SERGENT, { expr: "stern", whistle: true }], [GUICHET, { expr: "smile", palm: 1 }],
  [painter(0), { expr: "grin", item: ["brush", 1] }], [painter(1), { expr: "neutral" }], [passant(1), { expr: "smile" }], [LUSTIG_PRISON, { expr: "sad", item: ["notes", 1] }],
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
