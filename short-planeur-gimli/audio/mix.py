# Mix du short Gimli : voix + bruitages (+ musique facultative), niveaux de la bible de style.
# usage : python3 mix.py [musique.wav|mp3]   -> audio/mix.wav (48 kHz stéréo, -14 LUFS) + video/public/mix.wav
# Niveaux : bruitages à -14 dB (médiane) du niveau crête de la voix, climax à 0 dB,
# musique à -19 dB sous la voix (RMS médian), sortie normalisée à -14 LUFS (2 passes loudnorm).
import json, subprocess, sys, os, shutil
import numpy as np

SR, FPS = 44100, 30
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

def load(path, rate=1.0):
    af = f"asetrate={int(SR * rate)},aresample={SR}" if rate != 1.0 else "anull"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-af", af, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)

def win_db(x, w=441):
    n = len(x) // w
    if n == 0: return np.array([-120.0])
    e = np.sqrt(np.mean(x[: n * w].reshape(n, w) ** 2, axis=1) + 1e-12)
    return 20 * np.log10(e)

voice = load(os.path.join(ROOT, "voice", "voice.wav"))
TOTAL = 1250 / FPS
N = int(TOTAL * SR)
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
vdb = win_db(voice)
VREF = np.percentile(vdb[vdb > -50], 99)  # niveau crête de la voix (fenêtres de 10 ms)

# id, image de départ, niveau crête relatif à la voix (dB), options
# a = début dans le fichier (s), d = durée gardée (s), fo = fondu de sortie (s), r = facteur de vitesse, env = enveloppe [(t, dB)]
# w = (mot, n) : l'image a été réglée sur la première voix (words_chris.json) ; le bruitage suit ce mot dans voice/words.json
CUES = [
    ("beep", 12, -12, {}),                       # l'aiguille tombe, voyant LOW FUEL
    ("cough", 36, -18, {"fo": 0.4, "w": ("sèche", 0)}),              # « sèche » : le réacteur tousse
    ("dive", 96, -16, {"fo": 0.3}),               # plongée dans les nuages
    ("clack", 244, -12, {"d": 0.45, "fo": 0.15, "w": ("métrique", 0)}),                      # « métrique » : panneau KM
    ("chime", 372, -14, {"d": 0.45, "fo": 0.15, "w": ("kilos", 0)}),                      # « kilos » : écran KG
    ("stamp", 425, -12, {"d": 0.45, "fo": 0.15, "w": ("panne", 1)}),                      # « panne » : étiquette EN PANNE
    ("calc", 463, -16, {"w": ("main", 0)}),                       # « à la main » : calculatrice
    ("scribble", 518, -18, {"w": ("revérifient", 0)}),                   # « revérifient »
    ("ding", 550, -12, {"d": 0.45, "fo": 0.15, "w": ("résultat", 0)}),                       # « même résultat »
    ("alarm", 599, -14, {"fo": 0.3}),             # « une alarme »
    ("spooldown", 624, -14, {"fo": 0.3, "w": ("s'arr", 0)}),         # « s'arrête »
    ("spooldown", 648, -13, {"r": 0.9, "fo": 0.4, "w": ("deuxième", 0)}),  # « le deuxième »
    ("gulp", 713, -12, {"d": 0.45, "fo": 0.15}),                       # le commandant déglutit
    ("swoosh", 741, -14, {"d": 0.45, "fo": 0.15}),                     # plongée dans le bouchon
    ("glug", 806, -16, {"d": 1.7, "fo": 0.35, "w": ("mis", 0)}),   # « ils ont mis » : le carburant coule
    ("plink", 857, -12, {"d": 0.45, "fo": 0.15}),                      # la dernière goutte
    ("bag", 926, -12, {"d": 0.45, "fo": 0.15, "w": ("repartir", 0)}),                        # le sachet tombe sur la balance
    ("ting", 947, -13, {"d": 0.45, "fo": 0.15, "w": ("livre", 1)}),                       # « une livre »
    ("shades", 994, -12, {"d": 0.45, "fo": 0.15, "w": ("planeur", 0)}),                     # « planeur » : lunettes
    ("glide", 1006, -18, {"fo": 0.4}),            # « il pose l'avion » : vol plané
    ("dragster", 1096, -15, {"a": 0.5, "d": 1.0, "fo": 0.3}),  # « voitures »
    ("gasp", 1131, -14, {"w": ("piste", 0)}),                      # « sur la piste » : la foule
    ("scrape", 1144, 0, {"env": [(0, 0), (0.5, 0), (1.2, -10), (2.2, -14)], "fo": 0.5}),  # CLIMAX
    ("slurp", 1195, -12, {"d": 0.45, "fo": 0.15, "w": ("surnom", 0)}),                     # « surnom » : l'enfant lèche sa glace
    ("cheer", 1200, -18, {"fo": 0.6}),            # la foule applaudit
]

import re
def word_frame(path, w, n):
    ws = json.load(open(path))
    hits = [x for x in ws if re.sub(r"[.,:;?!]", "", x["w"].lower()).startswith(w.lower())]
    return round((hits[n] if n < len(hits) else hits[-1])["s"] * FPS)
REF, CUR = os.path.join(ROOT, "voice", "words_chris.json"), os.path.join(ROOT, "voice", "words.json")

sfx_bus = np.zeros(N)
report = []
for sid, f0, rel, o in CUES:
    if "w" in o: f0 += word_frame(CUR, *o["w"]) - word_frame(REF, *o["w"])
    x = load(os.path.join(HERE, "sfx", sid + ".mp3"), o.get("r", 1.0))
    a = int(o.get("a", 0) * SR); x = x[a:]
    if "d" in o: x = x[: int(o["d"] * SR)]
    if "env" in o:
        t = np.arange(len(x)) / SR; pts = o["env"]
        x = x * 10 ** (np.interp(t, [p[0] for p in pts], [p[1] for p in pts]) / 20)
    fo = int(o.get("fo", 0.02) * SR)
    if fo > 0 and fo < len(x): x[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    fi = int(0.004 * SR); x[:fi] *= np.linspace(0, 1, fi)
    pk = win_db(x).max()
    x = x * 10 ** ((VREF + rel - pk) / 20)
    s = int(f0 / FPS * SR); e = min(N, s + len(x))
    sfx_bus[s:e] += x[: e - s]
    report.append((sid, f0, rel, round(len(x) / SR, 2)))

bus = voice + sfx_bus
music_path = sys.argv[1] if len(sys.argv) > 1 else None
if music_path:
    m = load(music_path); m = np.pad(m, (0, max(0, N - len(m))))[:N]
    # musique à -19 dB sous la voix (RMS médian sur les fenêtres où la voix parle)
    mdb, vd = win_db(m, 4410), win_db(voice, 4410)
    k = min(len(mdb), len(vd)); speak = vd[:k] > -45
    gain = (np.median(vd[:k][speak]) - 19) - np.median(mdb[:k][speak])
    m = m * 10 ** (gain / 20)
    fade = int(0.25 * SR); m[-fade:] *= np.linspace(1, 0, fade)
    bus = bus + m

pre = os.path.join(HERE, "mix_pre.wav")
import wave
pk = np.abs(bus).max(); bus = bus / max(1.0, pk / 0.98)
with wave.open(pre, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(bus, -1, 1) * 32767).astype("<i2").tobytes())

# gain vers -14 LUFS puis limiteur à -1,5 dBTP, 48 kHz stéréo 24 bits
def lufs(path):
    t = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    t = t[t.rindex("Summary:"):]
    return float(t.split("I:")[1].split("LUFS")[0]), t
out = os.path.join(HERE, "mix.wav")
g = 0.0
for _ in range(7):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=2:release=60,aresample=48000",
                    "-ac", "2", "-c:a", "pcm_s24le", out], check=True)
    i, _t = lufs(out); print("passe", round(g, 2), i)
    if abs(i + 14) < 0.2: break
    g += -14 - i
os.remove(pre)
pub = os.path.join(ROOT, "video", "public"); os.makedirs(pub, exist_ok=True)
shutil.copy(out, os.path.join(pub, "mix.wav"))

# contrôle
st = subprocess.run(["ffmpeg", "-hide_banner", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
summ = st[st.rindex("Summary:"):]
print("musique :", music_path or "aucune")
print(f"bruitages : {len(CUES)} ({len(CUES) / TOTAL * 10:.1f} / 10 s), médiane relative {np.median([c[2] for c in CUES]):.0f} dB, durée médiane {np.median([r[3] for r in report]):.2f} s")
active = (win_db(sfx_bus) > VREF - 40).mean()
print(f"temps avec un bruitage : {active:.0%}")
print(" ".join(l.strip() for l in summ.splitlines() if any(k in l for k in ["I:", "LRA:", "Peak:"])))
