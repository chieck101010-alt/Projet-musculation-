# Cale une nouvelle prise ElevenLabs sur le minutage déjà monté (words.json de l'image) : chaque phrase de la nouvelle
# voix est accélérée ou ralentie d'un bloc (ffmpeg atempo, son rythme interne est gardé) pour tenir exactement dans le
# créneau de la même phrase dans l'ancien minutage. L'animation, calée sur les mots, reste donc synchronisée.
# Une phrase peut venir d'une prise de remplacement (ex. phrase régénérée seule parce qu'un mot était avalé).
# usage (depuis voice/) : python3 caler.py   -> voice.wav + words.json (orthographe correcte), ancien minutage gardé en words_will.json
import json, os, re, shutil, subprocess
import numpy as np

SR = 48000
TEXT = open("texte_voix_off.txt", encoding="utf-8").read().replace(" ", " ").strip()
TAKE = ("nicolas/nicolas_complet.mp3", "nicolas/nicolas_complet_alignment.json")
REPLACE = {"C'est comme payer": ("nicolas/ampoule_s7.mp3", "nicolas/ampoule_s7_alignment.json")}  # début de phrase -> autre prise
REF = "words_will.json"  # minutage de référence (celui sur lequel l'image a été montée)
PRE, POST = 0.04, 0.12
TOTAL = 1358 / 30

def load(path):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                        capture_output=True, check=True).stdout, np.float32).astype(np.float64)

def tokens(s):
    """mêmes mots que raccorder.py : la ponctuation isolée et ce qui suit « rejoignent le mot voisin"""
    out = []
    for m in re.finditer(r"\S+", s):
        t, a, b = m.group(), m.start(), m.end() - 1
        if out and (out[-1][0].endswith("«") or not re.search(r"\w", t)): out[-1] = (out[-1][0] + " " + t, out[-1][1], b)
        else: out.append((t, a, b))
    return out

class Take:
    def __init__(self, mp3, al):
        self.a = load(mp3)
        al = json.load(open(al, encoding="utf-8"))
        self.ch, self.cs, self.ce = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
        self.txt = "".join(self.ch)
    def part(self, p):
        i = self.txt.find(p)
        assert i >= 0, p
        let = [k for k in range(i, i + len(p)) if re.match(r"\w", self.ch[k])]
        words = []
        for t, a, b in tokens(p):
            idx = [k for k in range(i + a, i + b + 1) if re.match(r"\w", self.ch[k])] or list(range(i + a, i + b + 1))
            words.append((self.cs[idx[0]], self.ce[idx[-1]]))
        return self.cs[let[0]], self.ce[let[-1]], words

def speech_rms(x):
    f = x[: len(x) // 480 * 480].reshape(-1, 480); r = np.sqrt((f ** 2).mean(1))
    return float(np.sqrt((r[r > 0.02] ** 2).mean()))

def stretch(x, r):
    """durée divisée par r (r > 1 : plus rapide), sans changer la hauteur"""
    chain = []
    while r > 2.0: chain.append("atempo=2.0"); r /= 2.0
    while r < 0.5: chain.append("atempo=0.5"); r /= 0.5
    chain.append(f"atempo={r:.5f}")
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", ",".join(chain),
                                         "-f", "f64le", "-"], input=x.tobytes(), capture_output=True, check=True).stdout, np.float64)

if not os.path.exists(REF): shutil.copy("words.json", REF)
ref = json.load(open(REF, encoding="utf-8"))
main = Take(*TAKE)
alts = {k: Take(*v) for k, v in REPLACE.items()}
parts = re.split(r"(?<=[.?!…»:])\s+(?=[A-ZÉ«])", TEXT)

N = int(TOTAL * SR)
out, words, k, lv = np.zeros(N + SR), [], 0, []
ref_lv = None
for p in parts:
    src = next((alts[key] for key in alts if p.startswith(key)), main)
    s, e, ws = src.part(p)
    toks = tokens(p)
    tgt = ref[k: k + len(toks)]; k += len(toks)
    ts, te = tgt[0]["s"], tgt[-1]["e"]
    r = min(1.25, max(0.92, (e - s) / (te - ts)))  # jamais trop ralentie (voix traînante) ni trop accélérée ; elle commence toujours à l'heure
    a0, a1 = max(0.0, s - PRE), e + POST
    x = src.a[int(a0 * SR): int(a1 * SR)].copy()
    fade = int(0.008 * SR); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    if src is main: lv.append(speech_rms(x))
    else: x *= np.clip(np.median(lv or [speech_rms(x)]) / speech_rms(x), 0.6, 1.6)  # prise de remplacement au niveau de la principale
    y = stretch(x, r)
    pos = int(round((ts - (s - a0) / r) * SR))
    if pos < 0: y = y[-pos:]; pos = 0
    out[pos: pos + len(y)] += y[: max(0, len(out) - pos)]
    for (w, _, _), (w0, w1) in zip(toks, ws):
        words.append({"w": w, "s": round(ts + (w0 - s) / r, 3), "e": round(ts + (w1 - s) / r, 3)})
    flag = f"  (créneau {te - ts:.2f} s, phrase {(e - s) / r:.2f} s)" if abs((e - s) / r - (te - ts)) > 0.02 else ""
    print(f"x{r:.3f}  {ts:6.2f}-{te:6.2f}  {p[:60]}{flag}")
assert k == len(ref), (k, len(ref))
out = out[:N]
out *= 10 ** (-1.0 / 20) / max(1e-9, np.abs(out).max())  # crête à -1 dBFS
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", "voice.wav"],
               input=out.tobytes(), check=True)
json.dump(words, open("words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
d = max(abs(a["s"] - b["s"]) for a, b in zip(words, ref))
print(f"{len(parts)} phrases, {len(words)} mots, écart max d'un mot avec l'ancien minutage : {d:.2f} s ; voice.wav {N / SR:.2f} s")
