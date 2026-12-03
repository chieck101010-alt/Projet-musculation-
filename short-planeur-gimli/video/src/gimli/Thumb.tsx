// Miniature / couverture du short (1080×1920) : le vrai décor 3D de Gimli, à une image et sous un angle choisis,
// plus un titre Montserrat Black (blanc à contour noir, accent jaune) et une étiquette.
// Les textes restent dans la bande centrale 3:4 (y 240-1680) pour survivre au recadrage des grilles TikTok / Instagram.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen } from "./toon";
import { drawChar, sparks, KIDO, CAPTAIN, Pose } from "./cast";
import { SegView, useFonts } from "./Gimli";
import { Seg, GradeId } from "./story";
import { V3 } from "./kit";

export type ThumbProps = {
  f: number; p: V3; l: V3; fov: number; roll: number; grade?: GradeId;
  l1?: string; l2?: string; tag?: string; arrow?: [number, number, number] | null; guides?: boolean;
  /** personnages dessinés par-dessus (même dessin que les cartes du short) : x, y = pieds (px), h = hauteur de la carte (px) */
  chars?: { who: "kid" | "captain"; x: number; y: number; h: number; pose: Pose; flip?: boolean }[];
  /** gerbe d'étincelles dessinée au point de contact du nez : x, y, taille (px), angle (°) */
  spark?: [number, number, number, number] | null;
};

/** dessine une fonction Pen (repère 600 × 1000) dans un canvas HTML */
const PenCanvas: React.FC<{ x: number; y: number; w: number; h: number; draw: (p: Pen) => void; flip?: boolean; rot?: number }> = ({ x, y, w, h, draw, flip, rot = 0 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const g = cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(flip ? -w / 600 : w / 600, 0, 0, h / 1000, flip ? w : 0, 0);
    draw(new Pen(g));
  }, [w, h, draw, flip]);
  return <canvas ref={ref} width={w} height={h} style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)` }} />;
};

const ring = (s: number, col = "#000", n = 24) => {
  const sh: string[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; sh.push(`${(Math.cos(a) * s).toFixed(2)}px ${(Math.sin(a) * s).toFixed(2)}px 0 ${col}`); }
  return sh;
};

const Title: React.FC<{ text: string; size: number; color: string; top: number }> = ({ text, size, color, top }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center" }}>
    <div style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: -2, color, whiteSpace: "nowrap",
      textShadow: [...ring(size * 0.085), ...ring(size * 0.05), `0px ${size * 0.085 + 10}px 0 #000`].join(",") }}>{text}</div>
  </div>
);

export const Thumb: React.FC<ThumbProps> = ({ f, p, l, fov, roll, grade = "golden", l1 = "PANNE SÈCHE", l2 = "À 12 000 M", tag = "À CAUSE D’UNE MULTIPLICATION", arrow = null, guides = false, chars = [], spark = null }) => {
  const ok = useFonts();
  if (!ok) return null;
  const seg: Seg = { a: f, b: f + 1, set: "gimli", grade, keys: [{ f, p, l, fov, roll }, { f: f + 1, p, l, fov, roll }] };
  return (
    <AbsoluteFill style={{ background: "#0b1233" }}>
      <AbsoluteFill style={{ filter: "saturate(1.18) contrast(1.06)" }}>
        <SegView seg={seg} alpha={1} frame={f} />
      </AbsoluteFill>
      {spark ? (
        <>
          <div style={{ position: "absolute", left: spark[0] - spark[2] * 0.6, top: spark[1] - spark[2] * 0.75, width: spark[2] * 1.2, height: spark[2] * 1.2,
            background: "radial-gradient(circle, rgba(255,240,170,0.85) 0%, rgba(255,200,80,0.45) 30%, rgba(255,160,40,0) 65%)", mixBlendMode: "screen" }} />
          <PenCanvas x={spark[0] - spark[2] / 2} y={spark[1] - spark[2] * 0.8} w={spark[2]} h={spark[2] * 1000 / 600} rot={spark[3]} draw={(pp) => sparks(pp, 0.25, 3)} />
          <PenCanvas x={spark[0] - spark[2] * 0.35} y={spark[1] - spark[2] * 0.55} w={spark[2] * 0.7} h={spark[2] * 0.7 * 1000 / 600} rot={spark[3] + 14} draw={(pp) => sparks(pp, 0.55, 8)} />
        </>
      ) : null}
      {chars.map((c, i) => (
        <PenCanvas key={i} x={c.x - (c.h * 0.6) / 2} y={c.y - c.h} w={c.h * 0.6} h={c.h} flip={c.flip}
          draw={(pp) => drawChar(pp, c.who === "kid" ? KIDO : CAPTAIN, c.pose)} />
      ))}
      {/* assombrit le haut pour détacher le titre */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,8,30,0.55) 0%, rgba(10,8,30,0.25) 30%, rgba(10,8,30,0) 45%)" }} />
      <Title text={l1} size={134} color="#ffffff" top={282} />
      <Title text={l2} size={158} color="#ffd23f" top={432} />
      {tag ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center" }}>
          <div style={{ transform: "rotate(-3deg)", background: "#ff5a1f", border: "7px solid #000", borderRadius: 14, padding: "12px 26px 14px",
            boxShadow: "0 10px 0 #000", fontFamily: "Montserrat", fontWeight: 900, fontSize: 50, color: "#fff", letterSpacing: 0,
            textShadow: ring(4).join(",") }}>{tag}</div>
        </div>
      ) : null}
      {arrow ? (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <g transform={`translate(${arrow[0]} ${arrow[1]}) rotate(${arrow[2]})`}>
            <path d="M -230 -20 Q -120 -60 -40 -24 L -52 -70 L 40 6 L -70 54 L -52 18 Q -130 -12 -230 26 Z" fill="#ff2a1f" stroke="#000" strokeWidth={10} strokeLinejoin="round" />
          </g>
        </svg>
      ) : null}
      {guides ? (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 240, height: 1440, border: "3px dashed #0ff" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, background: "rgba(0,255,255,0.15)" }} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
