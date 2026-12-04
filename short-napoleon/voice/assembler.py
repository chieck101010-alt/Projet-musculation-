# Monte la voix complète à partir de la prise ElevenLabs principale, en remplaçant les phrases ratées par une prise
# régénérée seule (même voix, même réglages), au même niveau sonore. Les silences d'origine entre phrases sont gardés.
# usage (depuis voice/) : python3 assembler.py  -> paulk/voix_assemblee.wav + paulk/voix_assemblee_words.json
# puis : python3 resserrer.py paulk/voix_assemblee.wav paulk/voix_assemblee_words.json voice.wav words.json --duree_cible 55
import json, re, subprocess
import numpy as np

SR = 48000
TEXT = open("texte_voix_off.txt", encoding="utf-8").read().replace(" ", " ").strip()
TAKE = ("paulk/paulk_complet.mp3", "paulk/paulk_complet_alignment.json")
# début de phrase -> prise de remplacement (« Il devient » était prononcé « Ils deviennent »)
REPLACE = {"Kroc devient": ("paulk/agent_s7.mp3", "paulk/agent_s7_alignment.json")}

def load(path):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                        capture_output=True, check=True).stdout, np.float32).astype(np.float64)

def tokens(s):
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
    def find(self, p):
        i = self.txt.find(p); return i
    def part(self, p):
        i = self.txt.find(p); assert i >= 0, p
        let = [k for k in range(i, i + len(p)) if re.match(r"\w", self.ch[k])]
        words = []
        for t, a, b in tokens(p):
            idx = [k for k in range(i + a, i + b + 1) if re.match(r"\w", self.ch[k])] or list(range(i + a, i + b + 1))
            words.append((t, self.cs[idx[0]], self.ce[idx[-1]]))
        return self.cs[let[0]], self.ce[let[-1]], words

def speech_rms(x):
    f = x[: len(x) // 480 * 480].reshape(-1, 480); r = np.sqrt((f ** 2).mean(1))
    return float(np.sqrt((r[r > 0.02] ** 2).mean()))

main = Take(*TAKE)
alts = {k: Take(*v) for k, v in REPLACE.items()}
parts = re.split(r"(?<=[.?!…»:])\s+(?=[A-ZÉ«])", TEXT)
# créneaux de la prise principale : chaque phrase garde le silence qui la précède dans la prise d'origine
out, words, t, prev_end, lv = [], [], 0.0, 0.0, []
for p in parts:
    alt = next((alts[k] for k in alts if p.startswith(k)), None)
    src = alt or main
    s, e, ws = src.part(p)
    gap = 0.0 if not words else (0.45 if alt else max(0.0, s - prev_end))  # silence avant la phrase
    x = src.a[int(s * SR): int(e * SR) + int(0.02 * SR)].copy()
    fade = int(0.006 * SR); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    if alt is None: lv.append(speech_rms(x))
    else: x *= np.clip(np.median(lv or [speech_rms(x)]) / speech_rms(x), 0.6, 1.6)
    if alt is None and words: pass
    out.append(np.zeros(int(round(gap * SR)))); t += gap
    for w, w0, w1 in ws: words.append({"w": w, "s": round(t + w0 - s, 3), "e": round(t + w1 - s, 3)})
    out.append(x); t += len(x) / SR
    if alt is None: prev_end = e
    else: nxt = main.find(parts[parts.index(p) + 1]) if parts.index(p) + 1 < len(parts) else -1; prev_end = main.cs[nxt] - 0.45 if nxt >= 0 else e
    print(f"{'REMPLACÉE ' if alt else ''}{t:6.2f}  {p[:60]}")
y = np.concatenate(out + [np.zeros(int(0.3 * SR))])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", "paulk/voix_assemblee.wav"],
               input=y.tobytes(), check=True)
json.dump(words, open("paulk/voix_assemblee_words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(words), "mots,", round(len(y) / SR, 2), "s")
