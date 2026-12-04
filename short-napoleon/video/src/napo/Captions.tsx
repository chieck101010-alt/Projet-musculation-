// Sous-titres incrustés (bible § 7) : 1 mot (2 si mots courts), Montserrat ExtraBold 74 px, blanc, contour noir 7 px,
// ombre dure 2 px / 6 px, centrés, ligne centrée à y = 1350, changement sec 1 image avant le mot.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { WD, FPS } from "./story";

type Cap = { t: string; a: number; b: number };
const SHORT = (w: string) => w.replace(/[^\p{L}\d']/gu, "").length <= 3 && !/[.,:;?!]$/.test(w) && !/\d,\d/.test(w);
/** nombres dits en toutes lettres -> affichés en chiffres (la voix les lit, l'écran les montre) */
const MERGE: [string[], string][] = [[["deux", "virgule", "sept"], "2,7"], [["deux", "virgule", "cinquante-quatre."], "2,54."],
  [["un", "mètre", "cinquante-sept !"], "1,57 m !"], [["un", "mètre", "soixante-neuf."], "1,69 m."], [["comme « trente"], "comme « 30"]];
const ONE: Record<string, string> = { "cinq": "5", "deux": "2", "pieds,": "pieds,", "1821,": "1821," };
const WDX = (() => {
  const out: { w: string; s: number; e: number }[] = [];
  for (let i = 0; i < WD.length; i++) {
    const m = MERGE.find(([seq]) => seq.every((x, k) => WD[i + k]?.w.toLowerCase() === x));
    if (m) { out.push({ w: m[1], s: WD[i].s, e: WD[i + m[0].length - 1].e }); i += m[0].length - 1; continue; }
    out.push({ ...WD[i], w: ONE[WD[i].w.toLowerCase()] ?? WD[i].w });
  }
  return out;
})();
export const CAPS: Cap[] = (() => {
  const out: Cap[] = [];
  const WD = WDX;
  for (let i = 0; i < WD.length; i++) {
    const w = WD[i];
    let t = w.w, j = i;
    if (SHORT(w.w) && i + 1 < WD.length && (w.w + " " + WD[i + 1].w).length <= 13 && WD[i + 1].s - w.e < 0.25) { t = w.w + " " + WD[i + 1].w; j = i + 1; }
    // espace insécable fine avant ? ! : ; » (le signe ne passe jamais seul à la ligne)
    t = t.replace(/ ([?!:;»])/g, "\u202F$1").replace(/« /g, "«\u202F");
    out.push({ t, a: Math.max(0, Math.round(w.s * FPS) - 1), b: 0 });
    i = j;
  }
  for (let k = 0; k < out.length; k++) out[k].b = k + 1 < out.length ? out[k + 1].a : Math.round(WDX[WDX.length - 1].e * FPS) + 6;
  return out;
})();

export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const { height } = useVideoConfig();
  const k = height / 1920;
  const c = CAPS.find((x) => f >= x.a && f < x.b);
  if (!c) return null;
  const s = 7 * k, sh: string[] = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; sh.push(`${(Math.cos(a) * s).toFixed(2)}px ${(Math.sin(a) * s).toFixed(2)}px 0 #000`); }
  sh.push(`${2 * k}px ${6 * k + s}px 0 #000`);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1350 * k, transform: "translateY(-50%)", display: "flex", justifyContent: "center" }}>
        <div style={{ maxWidth: 560 * k, textAlign: "center", fontFamily: "Montserrat", fontWeight: 800, fontSize: 74 * k, lineHeight: 1.05,
          color: "#ffffff", textShadow: sh.join(","), letterSpacing: 0, whiteSpace: "nowrap" }}>{c.t}</div>
      </div>
    </AbsoluteFill>
  );
};
