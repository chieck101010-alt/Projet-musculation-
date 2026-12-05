// Couverture TikTok (1080 x 1920) : une image du film figée (la pizza en or ₿), sans sous-titres,
// titre dans la zone visible de la grille du profil (recadrage 3:4 centré : y 240 -> 1680), @compte en bas.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Pizza } from "./Pizza";

const ink = (w: number) => `${w}px ${w}px 0 #1a1014, -${w}px ${w}px 0 #1a1014, ${w}px -${w}px 0 #1a1014, -${w}px -${w}px 0 #1a1014, 0 ${w + 6}px 0 #1a1014`;

export const Cover: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ background: "#141018" }}>
    <Pizza frame={frame} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,16,24,0.78) 0%, rgba(20,16,24,0.0) 34%, rgba(20,16,24,0.0) 70%, rgba(20,16,24,0.7) 100%)" }} />
    <AbsoluteFill style={{ alignItems: "center", top: 300, fontFamily: "Montserrat", textAlign: "center", lineHeight: 0.98 }}>
      <div style={{ fontSize: 64, fontWeight: 900, color: "#ffc21f", textShadow: ink(5), letterSpacing: 2 }}>TU SAVAIS ?</div>
      <div style={{ fontSize: 108, fontWeight: 900, color: "#ffffff", textShadow: ink(7), marginTop: 26 }}>IL A PAYÉ<br />2 PIZZAS</div>
      <div style={{ fontSize: 132, fontWeight: 900, color: "#ffc21f", textShadow: ink(8), marginTop: 10 }}>1 MILLIARD $</div>
      <div style={{ marginTop: 30, fontSize: 54, fontWeight: 800, color: "#1a1014", background: "#fbf3df", padding: "6px 26px", borderRadius: 12, border: "6px solid #1a1014", transform: "rotate(-3deg)" }}>en bitcoins, 2010</div>
    </AbsoluteFill>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 150, fontFamily: "Montserrat" }}>
      <div style={{ fontSize: 50, fontWeight: 800, color: "#ffffff", textShadow: ink(4) }}>@loftuscheek08</div>
    </AbsoluteFill>
  </AbsoluteFill>
);
