# Recale une nouvelle prise de voix sur la chronologie existante du short (words_chris.json) :
# chaque début de phrase retombe sur son image d'origine ; à l'intérieur, les pauses sont raccourcies
# selon la ponctuation, puis la parole est étirée/compressée (atempo de ffmpeg, hauteur conservée).
# usage : python3 warp_voice.py take.mp3 take_words.json  -> voice.wav + words.json (+ warp_report.txt)
import json, re, subprocess, sys, difflib, wave
import numpy as np

SR = 44100
take, take_words = sys.argv[1], sys.argv[2]
OLD = json.load(open("words_chris.json"))
NEW = json.load(open(take_words))

def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
x = load(take)

# 1. silences de la prise (ffmpeg silencedetect, comme pour la première voix)
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", take, "-af", "silencedetect=n=-38dB:d=0.1", "-f", "null", "-"], capture_output=True, text=True).stderr
st = [float(v) for v in re.findall(r"silence_start: ([\d.]+)", log)]
en = [float(v) for v in re.findall(r"silence_end: ([\d.]+)", log)]
SIL = [(a, b) for a, b in zip(st, en) if b - a >= 0.1]

# 2. alignement des mots (nouvelle prise -> ancienne chronologie)
norm = lambda w: re.sub(r"[^a-z0-9àâäéèêëîïôöùûüç]", "", w.lower().replace("œ", "oe"))
def merged(words):  # « d » + « 'une » -> « d'une », « jour » + « -là » -> « jour-là »
    out = []
    for w in words:
        if out and (w["w"].startswith("'") or (w["w"].startswith("-") and out[-1]["w"].lower().rstrip(",.") in ("jour",))):
            out[-1] = {"w": out[-1]["w"] + w["w"], "s": out[-1]["s"], "e": w["e"]}
        else:
            out.append(dict(w, w=w["w"].lstrip("-")))
    return out
NW = merged(NEW)
a, b = [norm(w["w"]) for w in OLD], [norm(w["w"]) for w in NW]
sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
match = {}
for blk in sm.get_matching_blocks():
    for k in range(blk.size): match[blk.a + k] = blk.b + k
print(f"mots alignés : {len(match)} / {len(OLD)}")

# 3. ancres : débuts de phrase / de proposition (le mot précédent finit par . , ? : …) présents des deux côtés
ancres = [0]
for i in range(1, len(OLD)):
    if i in match and re.search(r"[.,?!:…]$", OLD[i - 1]["w"]): ancres.append(i)
def snap(t):  # cale l'ancre sur la fin du silence qui la précède (si proche)
    for s0, s1 in SIL:
        if abs(s1 - t) < 0.15: return s1
    return t
src_pts = [snap(NW[match[i]]["s"]) for i in ancres]
dst_pts = [OLD[i]["s"] for i in ancres]
src_pts[0] = 0.0; dst_pts[0] = 0.0
end_src = NW[match[len(OLD) - 1]]["e"] if len(OLD) - 1 in match else NW[-1]["e"]
src_pts.append(end_src + 0.05); dst_pts.append(OLD[-1]["e"] + 0.05)
dst0 = list(dst_pts)

def pause_target(t):  # cible selon la ponctuation du mot qui précède le silence
    prev = [w for w in NW if w["e"] <= t + 0.05]
    p = prev[-1]["w"] if prev else ""
    return 0.24 if p.endswith(("…", "...")) else 0.2 if p.endswith((".", "?", "!")) else 0.12 if p.endswith((",", ":")) else 0.06

def fit(Ls, pauses, T):
    """Pour un segment de durée de sortie T : rapport r (sortie/entrée) de la parole et durée de chaque pause.
    pauses = [(durée d'origine, cible selon la ponctuation)]"""
    tg = [t for _, t in pauses]
    r = (T - sum(tg)) / Ls if Ls > 0 else 1
    if r > 1.12:  # la nouvelle voix est plus rapide : on rend du temps aux pauses
        if not pauses: return T / Ls, tg, T / Ls
        r = 1.12; extra = T - Ls * r - sum(tg)
        room = [o - t for o, t in pauses]; R = sum(room)
        tg = [t + extra * (rm / R if R > 1e-6 else 1 / len(tg)) for t, rm in zip(tg, room)]
    elif r < 0.74:  # trop long : on raccourcit les pauses juste assez pour rester à x1,35
        lo = [min(t, 0.04) for t in tg]; need = T - Ls * 0.74
        if sum(tg) > sum(lo) and need >= sum(lo):
            k = (need - sum(lo)) / (sum(tg) - sum(lo)); tg = [l + (t - l) * k for l, t in zip(lo, tg)]; r = 0.74
        else:
            tg = lo; raw = (T - sum(tg)) / Ls
            return max(0.6, raw), tg, raw
    return r, tg, r

def seg_parts(A, B):
    sils = [(max(A, s0), min(B, s1)) for s0, s1 in SIL if s1 > A and s0 < B and min(B, s1) - max(A, s0) > 0.02]
    parts, cur = [], A
    for s0, s1 in sils:
        if s0 > cur: parts.append([cur, s0, "p"])
        parts.append([s0, s1, "s"]); cur = s1
    if cur < B: parts.append([cur, B, "p"])
    Ls = sum(p[1] - p[0] for p in parts if p[2] == "p")
    pauses = [(p[1] - p[0], min(p[1] - p[0], pause_target(p[0]))) for p in parts if p[2] == "s"]
    return parts, Ls, pauses

# 3 bis. lissage des vitesses : les ancres peuvent glisser un peu pour qu'aucun passage ne soit accéléré
# beaucoup plus que ses voisins (sur une coupe de plan : -0,07 / +0,3 s ; ailleurs ±0,35 s).
CUTS = [sh["a"] / 30 for sh in json.load(open("../video/qa_shots.json"))["shots"]]
SEG = [seg_parts(src_pts[k], src_pts[k + 1]) for k in range(len(src_pts) - 1)]
if "--no-smooth" not in sys.argv:
    from scipy.optimize import minimize
    orig = np.array(dst_pts)
    near = np.array([min(abs(t - c) for c in CUTS) < 0.15 for t in orig])
    lo, hi = orig - np.where(near, 0.07, 0.35), orig + np.where(near, 0.3, 0.35)
    lo[-1], hi[-1] = orig[-1], min(41.45, orig[-1] + 0.2)  # la fin peut déborder un peu (vidéo : 41,67 s)
    sc = (hi - lo) / 2
    def cost(z):
        d = np.concatenate([[0.0], z]); c = 0.0
        for k, (_, Ls, pauses) in enumerate(SEG):
            T = d[k + 1] - d[k]
            if T <= 0.05: return 1e6
            _, _, raw = fit(Ls, pauses, T)
            if raw <= 0.05: return 1e6
            c += Ls * (1 / raw) ** 6
        return c + 0.3 * float(np.sum(((z - orig[1:]) / sc[1:]) ** 2))
    bnds = list(zip(lo[1:], hi[1:]))
    res = min((minimize(cost, orig[1:], method="L-BFGS-B", bounds=bnds, options={"maxiter": 5000}),
               minimize(cost, orig[1:], method="Powell", bounds=bnds, options={"maxiter": 40000, "xtol": 1e-4, "ftol": 1e-9})), key=lambda r: r.fun)
    print("lissage :", res.message, round(res.fun, 2))
    dst_pts = [0.0] + list(res.x)

# 4. plan de montage : segments (src0, src1, durée de sortie, nature)
plan, report = [], []
for k, (parts, Ls, pauses) in enumerate(SEG):
    A, B, a0, b0 = src_pts[k], src_pts[k + 1], dst_pts[k], dst_pts[k + 1]
    r, tg, _ = fit(Ls, pauses, b0 - a0); it = iter(tg)
    for p in parts:
        plan.append((p[0], p[1], (p[1] - p[0]) * r if p[2] == "p" else next(it), p[2]))
    report.append(f"{OLD[ancres[k]]['w'] if k < len(ancres) else 'fin':>16s} src {A:6.2f}-{B:6.2f} -> {a0:6.2f}-{b0:6.2f} (prévu {dst0[k]:6.2f})  vitesse x{1 / r:.2f}")

# 5. rendu : atempo de ffmpeg sur chaque bloc de parole, silences raccourcis par le milieu
def atempo(seg, speed):
    if abs(speed - 1) < 0.01: return seg
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={speed:.5f}", "-f", "f32le", "-"],
                       input=seg.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(p, np.float32).astype(np.float64)
out = []
for s0, s1, L, kind in plan:
    seg = x[int(s0 * SR): int(s1 * SR)]
    n = max(0, int(round(L * SR)))
    if kind == "p":
        y = atempo(seg, (s1 - s0) / max(L, 1e-4))
        y = np.pad(y, (0, max(0, n - len(y))))[:n]
    else:
        if n <= len(seg):
            h = n // 2; y = np.concatenate([seg[:h], seg[len(seg) - (n - h):]]) if n > 0 else seg[:0]
        else:
            y = np.concatenate([seg[: len(seg) // 2], np.zeros(n - len(seg)), seg[len(seg) // 2:]])
    f = min(88, len(y) // 2)  # 2 ms de fondu aux bords
    if f > 1: y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    out.append(y)
y = np.concatenate(out)

# 6. temps des mots dans la nouvelle chronologie (fonction de correspondance src -> dst)
xs, ys, t = [0.0], [0.0], 0.0
for s0, s1, L, kind in plan:
    xs += [s0, s1]; ys += [t, t + L]; t += L
warp = lambda s: float(np.interp(s, xs, ys))
words = []
for i, w in enumerate(OLD):
    if i in match: nw = NW[match[i]]; words.append({"w": w["w"], "s": round(warp(nw["s"]), 3), "e": round(warp(nw["e"]), 3)})
    else: words.append({"w": w["w"], "s": None, "e": None})
for i, w in enumerate(words):  # mots non alignés : interpolés entre voisins
    if w["s"] is None:
        p = next(words[j] for j in range(i - 1, -1, -1) if words[j]["s"] is not None)
        n = next((words[j] for j in range(i + 1, len(words)) if words[j]["s"] is not None), None)
        w["s"] = p["e"]; w["e"] = n["s"] if n else p["e"] + 0.2

# 7. niveau : compression douce (bible : LRA de la voix 2-2,4 LU) puis même loudness que la première voix
tmp = "/tmp/voice_raw_warp.wav"
with wave.open(tmp, "wb") as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR)
    wv.writeframes((np.clip(y / max(1.0, np.abs(y).max() / 0.95), -1, 1) * 32767).astype("<i2").tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "acompressor=threshold=-22dB:ratio=2:attack=4:release=90:makeup=1,loudnorm=I=-22.2:TP=-2:LRA=4",
                "-ar", str(SR), "-c:a", "pcm_s24le", "voice.wav"], check=True)
json.dump(words, open("words.json", "w"), ensure_ascii=False, indent=0)
open("warp_report.txt", "w").write("\n".join(report))
print("\n".join(report))
print(f"durée {len(y) / SR:.2f} s ; dernier mot fini à {words[-1]['e']:.2f} s")
