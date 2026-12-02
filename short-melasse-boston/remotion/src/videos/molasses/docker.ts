// The dock worker: our own 1919 Boston docker, built as a cut-out PUPPET (separate parts: legs, torso, arms, head)
// in the skill's flat style (bean head h/w ~.94, ~3.5 head-heights, stick limbs with ink-dot hands, plum ink #241726,
// thick-thin outline away from the light, no blush, no catchlights). Every part is drawn by its own function and
// posed by a small rig (shoulder / elbow / hip angles, lean, head tilt), so the same parts are re-used for every pose,
// the expression sheet and the parts sheet. Design space 600 x 1000 units, soles at y = 975 (same as toon.ts).
import {
  Pen, INK, SKIN, Outfit, Expr, P2, headBlob, blobPts, thickAngle, curve, faceFront, mul, mix, shade, SH_SKIN, SH_CLOTH, DEF_LIGHT,
} from "./toon";

export const DOCKER: Outfit = { jacket: "#efe2c4", pants: "#7b5536", boots: "#2b2230", hat: "cap", cap: "#8a6440", skin: "#f3cfa6" };
export const RESCUER: Outfit = { jacket: "#2f3f63", pants: "#2b2f3a", boots: "#1f1b24", hat: "cap", cap: "#b8362e", skin: "#e8bd92" };
const SUSP = "#3d6b4a";

/** the six expressions of the brief -> faces of the toon face library (two added: shout, confused) */
export const EXPR = { happy: "grin", nervous: "nervous", shocked: "shock", shouting: "shout", confused: "confused", neutral: "neutral" } as const;
export type Mood = keyof typeof EXPR;

export type ArmPose = { a: number; e: number }; // shoulder angle (deg, 0 = hanging, 90 = straight out, 160 = up), elbow bend (deg)
export type HandProp = null | "sandwich" | "cup" | "brush" | "jar" | "rope";
export type Pose = {
  mood: Mood; blink?: number; look?: number;
  armL?: ArmPose; armR?: ArmPose; propR?: HandProp; propL?: HandProp;
  legs?: "stand" | "run" | "stuck" | "ladder"; phase?: number; lean?: number; headTilt?: number; bob?: number;
  light?: number; facing?: -1 | 0 | 1; seed?: number; o?: Outfit; question?: boolean;
};

const rad = (d: number) => (d * Math.PI) / 180;
const two = Math.PI * 2;
const rot = (q: P2, a: number, c: P2): P2 => [c[0] + (q[0] - c[0]) * Math.cos(a) - (q[1] - c[1]) * Math.sin(a), c[1] + (q[0] - c[0]) * Math.sin(a) + (q[1] - c[1]) * Math.cos(a)];

/** skeleton of the rig for a pose (all in design units) */
export const skeleton = (P: Pose) => {
  const seed = P.seed ?? 3, facing = P.facing ?? 0;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const sole = 975, legs = 1.4, torso = 1.1;
  const run = P.legs === "run" ? Math.abs(Math.cos(two * (P.phase ?? 0))) : 0;
  const bob = (P.bob ?? 0) + (P.legs === "run" ? 0.03 * 3.5 * HH * (run - 0.5) : 0);
  const torsoBot = sole - legs * HH - bob, chin = torsoBot - torso * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const Ta = (0.8 / 2) * W / 1.06, Tb = 0.5 * (torsoBot - (chin - 0.25 * HH));
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - Tb;
  return { H, W, HH, u, sole, torsoBot, chin, hc, hipY, Ta, Tb, tcx, tcy, seed, facing };
};

// ---------------- parts ----------------
/** legs + boots (baggy work trousers, rolled hem) */
export const partLegs = (p: Pen, P: Pose, o: Outfit) => {
  const S = skeleton(P), { u, HH, hipY, sole } = S, light = P.light ?? DEF_LIGHT, ph = P.phase ?? 0;
  const legCol = o.pants, legW = 10 * u, footW = 8 * u;
  p.rot = null;
  for (const [side, off] of [[-1, 0], [1, 0.5]] as const) {
    let hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u, kx = 0, ky = 0;
    if (P.legs === "run") {
      const up = Math.max(0, Math.sin(two * (ph + off))) * 0.38 * HH;
      fx = 300 + side * 17 * u; fy = sole - 4 * u - up;
      kx = side * (3 * u + up * 0.3); ky = -up * 0.45;
    } else if (P.legs === "ladder") {
      fy = sole - 4 * u - (side < 0 ? 0.28 * HH : 0); kx = side * 6 * u; ky = -(side < 0 ? 0.2 * HH : 0);
    }
    const k: P2 = [(hx + fx) / 2 + side * 2 * u + kx, (hipY + fy) / 2 + ky];
    const pts = curve([hx, hipY], k, [fx, fy]);
    p.line(pts, legCol, legW);
    p.stroke(pts.slice(-3), legW * 0.7, mul(legCol, SH_CLOTH)); // shaded inseam toward the hem
    // boot: a rounded toe pointing out
    const bt: P2[] = [[fx - side * 5 * u, fy - 4 * u], [fx + side * 14 * u, fy - 2 * u], [fx + side * 15 * u, fy + 3 * u], [fx - side * 6 * u, fy + 4 * u]];
    p.poly(bt, o.boots, 3.5 * u);
    void light; void footW;
  }
};

/** torso: shirt with rolled sleeves (sleeve tops drawn with the arms), suspenders, trouser waist, collar */
export const partTorso = (pen: Pen, Q: Pose, O: Outfit) => {
  const S = skeleton(Q), { u, HH, chin, torsoBot, tcx, tcy, Ta, Tb, seed, facing } = S, light = Q.light ?? DEF_LIGHT;
  const thick = thickAngle(light), ow = 5 * u;
  const T = { a: Ta, b: Tb, nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tp = blobPts(tcx, tcy, T);
  pen.gradFill(tp, O.jacket, mul(O.jacket, SH_CLOTH), light);
  pen.clip(tp, () => {
    // trouser waist
    pen.poly([[tcx - 2 * Ta, torsoBot - 0.2 * HH], [tcx + 2 * Ta, torsoBot - 0.2 * HH], [tcx + 2 * Ta, torsoBot + 0.2 * HH], [tcx - 2 * Ta, torsoBot + 0.2 * HH]], O.pants, 2.5 * u);
    // suspenders
    for (const s of [-1, 1]) pen.band([[tcx + s * 0.55 * Ta, chin - 0.02 * HH], [tcx + s * 0.38 * Ta, torsoBot - 0.18 * HH]], SUSP, 5 * u, 1.4 * u);
    // collar V + three buttons
    pen.stroke([[tcx - 10 * u, chin + 0.02 * HH], [tcx + 2 * u * facing, chin + 0.16 * HH], [tcx + 10 * u, chin + 0.02 * HH]], 2.6 * u);
    for (let i = 0; i < 3; i++) { pen.dot(tcx + 2 * u * facing, chin + (0.24 + i * 0.16) * HH, 2.6 * u, INK); pen.dot(tcx + 2 * u * facing, chin + (0.24 + i * 0.16) * HH, 1.8 * u, "#f7f1e1"); }
  });
  pen.inkRing(tp, ow, thick);
};

/** one arm: rolled shirt sleeve on the upper arm, bare forearm, ink-dot hand; returns the hand point */
export const armPts = (P: Pose, side: -1 | 1): [P2, P2, P2] => {
  const S = skeleton(P), { u, HH, chin, tcx, Ta } = S;
  const A = side < 0 ? P.armL ?? { a: 8, e: 10 } : P.armR ?? { a: 8, e: 10 };
  const Sh: P2 = [tcx + side * 0.85 * Ta, chin + 0.12 * HH], Lu = 0.48 * HH, Ll = 0.46 * HH;
  const a = rad(A.a), e = rad(A.e);
  const E: P2 = [Sh[0] + side * Lu * Math.sin(a), Sh[1] + Lu * Math.cos(a)];
  const Hd: P2 = [E[0] + side * Ll * Math.sin(a + e), E[1] + Ll * Math.cos(a + e)];
  void u;
  return [Sh, E, Hd];
};
export const partArm = (p: Pen, P: Pose, o: Outfit, side: -1 | 1) => {
  const { u } = skeleton(P), skin = o.skin ?? SKIN;
  const [Sh, E, Hd] = armPts(P, side);
  const mid: P2 = [(Sh[0] + E[0]) / 2, (Sh[1] + E[1]) / 2];
  p.line([E, [(E[0] + Hd[0]) / 2, (E[1] + Hd[1]) / 2], Hd], skin, 5.4 * u);                    // forearm
  p.line([Sh, mid, [E[0] * 0.85 + Sh[0] * 0.15, E[1] * 0.85 + Sh[1] * 0.15]], o.jacket, 11 * u); // sleeve
  p.stroke([[E[0] * 0.8 + Sh[0] * 0.2 - 6 * u, E[1] * 0.8 + Sh[1] * 0.2], [E[0] * 0.8 + Sh[0] * 0.2 + 6 * u, E[1] * 0.8 + Sh[1] * 0.2]], 2.4 * u); // roll line
  p.dot(Hd[0], Hd[1], 6.2 * u);
  return Hd;
};

/** props held in a hand (drawn over the hand) */
export const partProp = (p: Pen, P: Pose, at: P2, prop: HandProp, side: -1 | 1) => {
  const { u } = skeleton(P), [hx, hy] = at;
  if (prop === "sandwich") {
    p.poly([[hx - 20 * u, hy - 4 * u], [hx + 20 * u, hy - 10 * u], [hx + 22 * u, hy + 2 * u], [hx - 18 * u, hy + 8 * u]], "#e8c27a", 2.6 * u);
    p.stroke([[hx - 18 * u, hy + 1 * u], [hx + 20 * u, hy - 5 * u]], 3 * u, "#6fae4a");
  } else if (prop === "cup") {
    p.poly([[hx - 12 * u, hy - 26 * u], [hx + 12 * u, hy - 26 * u], [hx + 10 * u, hy + 2 * u], [hx - 10 * u, hy + 2 * u]], "#9aa3ad", 2.8 * u);
    p.ell(hx, hy - 26 * u, 12 * u, 3.5 * u, "#3a1c0c", 2.4 * u);
    p.arc(hx + side * 13 * u, hy - 13 * u, 6 * u, 7 * u, -90, 90, 2.6 * u);
  } else if (prop === "brush") {
    p.band([[hx, hy + 10 * u], [hx + side * 6 * u, hy - 60 * u]], "#a8724a", 5 * u, 1.6 * u, "round");
    p.poly([[hx + side * 6 * u - 14 * u, hy - 58 * u], [hx + side * 6 * u + 14 * u, hy - 58 * u], [hx + side * 6 * u + 16 * u, hy - 92 * u], [hx + side * 6 * u - 16 * u, hy - 92 * u]], "#6b3a1e", 2.6 * u);
  } else if (prop === "jar") {
    p.poly([[hx - 15 * u, hy - 34 * u], [hx + 15 * u, hy - 34 * u], [hx + 16 * u, hy + 6 * u], [hx - 16 * u, hy + 6 * u]], "#3b1a0b", 2.8 * u);
    p.poly([[hx - 13 * u, hy - 22 * u], [hx + 13 * u, hy - 22 * u], [hx + 13 * u, hy - 8 * u], [hx - 13 * u, hy - 8 * u]], "#f2e2b4", 1.6 * u);
    p.poly([[hx - 16 * u, hy - 42 * u], [hx + 16 * u, hy - 42 * u], [hx + 16 * u, hy - 34 * u], [hx - 16 * u, hy - 34 * u]], "#c8323a", 2.2 * u);
  }
  p.dot(hx, hy, 6.2 * u);
};

/** 1919 flat (newsboy) cap: a puffy crown a bit wider than the head, short dark brim across the forehead */
const flatCap = (p: Pen, H: { a: number; b: number }, hc: number, u: number, light: number, thick: number, ow: number, col: string, facing: number) => {
  const crown = hc - H.b, cut = crown + 0.4 * H.b, cx = 300 + 3 * u * facing, rx = 1.0 * H.a, ry = cut - crown + 6 * u;
  const pts: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = Math.PI + (Math.PI * i) / 40; pts.push([cx + rx * Math.cos(a) + 6 * u * Math.sin(a * 2) * facing, cut + ry * Math.sin(a) * (1 - 0.12 * Math.cos(a) ** 2)]); }
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([cx + rx - 2 * rx * t, cut + 4 * u * Math.sin(Math.PI * t)]); }
  p.shadedFill(pts, col, mul(col, SH_CLOTH), light, rx, 0.35);
  p.stroke([[cx - 0.55 * rx, cut - 0.55 * ry], [cx + 0.1 * rx, cut - 0.95 * ry]], 2.2 * u, mul(col, SH_CLOTH)); // panel seam
  p.inkRing(pts, ow, thick);
  p.ell(cx + 6 * u * facing, cut + 1 * u, 0.62 * H.a, 5 * u, shade(col, 0.62), 3 * u, 0, 180); // brim
  p.dot(cx, crown - 4 * u, 4 * u, INK); p.dot(cx, crown - 4 * u, 2.6 * u, shade(col, 0.8));
};

/** head: bean head, flat cap, face (one of the six moods), optional "?" for confused */
export const partHead = (p: Pen, P: Pose, o: Outfit) => {
  const S = skeleton(P), { H, W, u, hc, seed, facing } = S, light = P.light ?? DEF_LIGHT, thick = thickAngle(light), ow = 5 * u, skin = o.skin ?? SKIN;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  flatCap(p, H, hc, u, light, thick, ow, o.cap ?? "#8a6440", facing);
  faceFront(p, 300, hc, W, EXPR[P.mood] as Expr, facing, P.look ?? 0, P.blink ?? 0, true, skin);
  if (P.question || P.mood === "confused") {
    const qx = 300 + 50 * u, qy = hc - 58 * u;
    p.g.save(); p.g.font = `900 ${Math.round(64 * u)}px sans-serif`; p.g.textAlign = "center"; p.g.textBaseline = "middle";
    const [x, y] = p.P(qx, qy);
    p.g.lineWidth = 10 * u; p.g.strokeStyle = INK; p.g.strokeText("?", x, y); p.g.fillStyle = "#ffd84a"; p.g.fillText("?", x, y);
    p.g.restore();
  }
};

// ---------------- assembled puppet ----------------
/** full figure: legs -> back arm -> torso -> front arm -> head, upper body leaning about the hips */
export const drawDocker = (p: Pen, P: Pose) => {
  const o = P.o ?? DOCKER, S = skeleton(P);
  partLegs(p, P, o);
  const lean = P.lean ?? 0, run = P.legs === "run" ? 6 : 0, A = lean + run;
  p.rot = A ? [rad(A), 300, S.hipY] : null;
  const back: -1 | 1 = (P.facing ?? 0) > 0 ? -1 : 1;
  const hb = partArm(p, P, o, back === 1 ? -1 : 1);
  partProp(p, P, hb, back === 1 ? P.propL ?? null : P.propR ?? null, back === 1 ? -1 : 1);
  partTorso(p, P, o);
  const hf = partArm(p, P, o, back === 1 ? 1 : -1);
  partProp(p, P, hf, back === 1 ? P.propR ?? null : P.propL ?? null, back === 1 ? 1 : -1);
  const ht = P.headTilt ?? 0, c = rot([300, S.chin], rad(A), [300, S.hipY]);
  p.rot = A || ht ? [rad(A + ht), 300, S.chin, c[0] - 300, c[1] - S.chin] : null;
  partHead(p, P, o);
  p.rot = null;
};

/** canonical arm poses */
export const ARMS = {
  hang: { a: 8, e: 8 }, hips: { a: 35, e: 120 }, up: { a: 165, e: 10 }, out: { a: 95, e: 15 }, hold: { a: 20, e: 95 },
  point: { a: 100, e: 0 }, wave: { a: 150, e: 25 }, raise: { a: 130, e: 30 }, scratch: { a: 150, e: 120 }, pull: { a: 75, e: 25 },
} satisfies Record<string, ArmPose>;

export const moodColor = (m: Mood) => mix("#ffffff", m === "happy" ? "#ffe08a" : "#9fd4ff", 0.5);
