# Raccorde deux prises ElevenLabs de la même voix : les phrases avec des noms italiens viennent de la prise « à la française »
# (noms réécrits : Férari, Lamborguini…), les autres de la prise d'origine. Sortie : voix brute + mots (orthographe correcte),
# à passer ensuite dans resserrer.py pour la durée finale.
# usage : python3 raccorder.py   (depuis voice/)
import json, re, subprocess
import numpy as np

SR = 48000
TEXT = open("texte_voix_off.txt", encoding="utf-8").read().replace(" ", " ").strip()
FR = {"Ferruccio": "Férroutchio", "Lamborghini": "Lamborguini", "Ferrari": "Férari", "Miura": "Mioura"}
NAMES = re.compile("|".join(FR))
GAP_END, GAP_MID = 0.30, 0.20      # silence entre deux morceaux : après . ? ! » … / après « : »
PRE, POST = 0.05, 0.10             # marge gardée avant la première lettre et après la dernière

def load(mp3):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                        capture_output=True, check=True).stdout, np.float32).copy()

def tokens(s):
    """mêmes mots que voix_elevenlabs.py : la ponctuation isolée et ce qui suit « rejoignent le mot voisin"""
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
        s, e = self.cs[let[0]], self.ce[let[-1]]
        words = []
        for t, a, b in tokens(p):
            idx = [k for k in range(i + a, i + b + 1) if re.match(r"\w", self.ch[k])] or list(range(i + a, i + b + 1))
            words.append((self.cs[idx[0]], self.ce[idx[-1]]))
        return s, e, words

orig = Take("will/will_v4_complet.mp3", "will/will_v4_complet_alignment.json")
fr = Take("will_fr/will_noms_fr.mp3", "will_fr/will_noms_fr_alignment.json")
parts = re.split(r"(?<=[.?!…»:])\s+(?=[A-ZÉ«])", TEXT)

def speech_rms(x):
    f = x[: len(x) // 480 * 480].reshape(-1, 480)
    r = np.sqrt((f ** 2).mean(1))
    return float(np.sqrt((r[r > 0.02] ** 2).mean()))

pieces, out_words, t = [], [], 0.0
lv_orig = []
for p in parts:
    src, q = (fr, p) if NAMES.search(p) else (orig, p)
    if src is fr:
        for a, b in FR.items(): q = q.replace(a, b)
    s, e, ws = src.part(q)
    a0, a1 = max(0, s - PRE), e + POST
    x = src.a[int(a0 * SR): int(a1 * SR)].copy()
    fade = int(0.008 * SR); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    pieces.append([x, src is fr])
    if src is orig: lv_orig.append(speech_rms(x))
    toks = tokens(p)
    assert len(toks) == len(ws), (p, len(toks), len(ws))
    for (w, _, _), (ws0, we0) in zip(toks, ws):
        out_words.append({"w": w, "s": round(t + ws0 - a0, 3), "e": round(t + we0 - a0, 3)})
    gap = GAP_MID if p.endswith(":") else GAP_END
    t += len(x) / SR + gap
    pieces[-1].append(gap)

# niveau : les morceaux de la nouvelle prise sont ramenés au niveau moyen des morceaux d'origine (±4 dB au plus)
ref = float(np.median(lv_orig))
audio = []
for x, is_fr, gap in pieces:
    if is_fr:
        g = np.clip(ref / speech_rms(x), 10 ** (-4 / 20), 10 ** (4 / 20)); x = x * g
        print(f"  gain {20*np.log10(g):+.1f} dB")
    audio += [x, np.zeros(int(gap * SR), np.float32)]
audio = np.concatenate(audio)[: int((t - GAP_END) * SR)]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", "will_fr/voix_raccordee.wav"],
               input=audio.astype(np.float32).tobytes(), check=True)
json.dump(out_words, open("will_fr/voix_raccordee_words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"{len(parts)} morceaux, {sum(1 for x in pieces if x[1])} de la prise « à la française », {len(out_words)} mots, {len(audio)/SR:.2f} s")
