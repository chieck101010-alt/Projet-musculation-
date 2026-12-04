# Mix du short « Les frères McDonald » : voix + bruitages + musique, niveaux de la bible de style (§ 8).
# usage : python3 mix.py   -> audio/mix.wav (48 kHz stéréo, -14 LUFS) + video/public/mix.wav
# Bruitages calés sur les mots de voice/words.json (même table que l'image) ; niveau = crête relative à la crête de la voix :
# médiane -14 dB, un seul climax à 0 dB (le McDonald's de Kroc s'allume, flash). Musique continue à -19 dB sous la voix.
# Musique : « Scheming Weasel (faster version) », Kevin MacLeod (incompetech.com), licence Creative Commons Attribution (créditer en description).
import json, os, re, shutil, subprocess, wave
import numpy as np

SR, FPS, TOTAL_F = 44100, 30, 1680
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
N = int(TOTAL_F / FPS * SR)

def load(path, rate=1.0):
    af = f"asetrate={int(SR * rate)},aresample={SR}" if rate != 1.0 else "anull"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-af", af, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)

def win_db(x, w=441):
    n = len(x) // w
    if n == 0: return np.array([-120.0])
    return 20 * np.log10(np.sqrt(np.mean(x[: n * w].reshape(n, w) ** 2, axis=1) + 1e-12))

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
def WX(w, n=0):
    hits = [x for x in WORDS if re.sub(r"[.,:;?!«»…]", "", x["w"].lower()).strip() == w.lower()]
    return round(hits[n]["s"] * FPS)
def W(w, n=0):
    hits = [x for x in WORDS if re.sub(r"[.,:;?!«»…]", "", x["w"].lower()).strip().startswith(w.lower())]
    return round((hits[n] if n < len(hits) else hits[-1])["s"] * FPS)

SYNTH = {}

# id, image de départ, crête relative à la voix (dB), options
# a = début dans le fichier (s), d = durée gardée (s), fo = fondu de sortie (s), r = vitesse (hauteur), env = enveloppe [(t, dB)]
FLASH = W("mcdonald", 3)
LAND = [69 + round(i * 3.6) + 34 for i in range(10)]          # les dix lettres touchent le sol (sets.ts : letterFall + chute)
BADGE = [W("ils", 0) + 6 + round(i * (W("huit") - W("ils", 0) - 6) / 7) for i in range(8)]  # pastilles 1 à 8 des mixeurs
CUES = [
    # accroche : l'enseigne grince, les lettres tombent une à une
    ("creak",     W("perdu") - 3,      -15, {"fo": 0.3}),
    ("letters",   LAND[0] - 1,         -6,  {"fo": 0.3}),
    ("clack",     LAND[4] - 1,         -11, {"d": 0.4, "fo": 0.15, "r": 0.85}),
    ("clack",     LAND[8] - 1,         -9,  {"d": 0.45, "fo": 0.15, "r": 0.75}),
    # 1948 : le stand, Dick et Mac, la cuisine-usine, le hamburger à 15 cents
    ("souffle",   W("tu", 1) - 4,      -19, {"d": 0.6, "fo": 0.25}),
    ("pop",       W("1948") - 1,       -14, {"d": 0.4, "fo": 0.1}),
    ("ding",      W("dick") - 1,       -17, {"d": 0.5, "fo": 0.15}),
    ("conveyor",  W("usine") - 4,      -15, {"fo": 0.5}),
    ("ting",      W("quinze") - 2,     -12, {"d": 0.5, "fo": 0.15}),
    ("caisse",    W("centimes") - 1,   -13, {"d": 0.9, "fo": 0.25}),
    # 1954 : Ray Kroc arrive en berline, sort avec son carton, huit mixeurs
    ("pop",       W("1954") - 1,       -14, {"d": 0.4, "fo": 0.1}),
    ("car_arrive", W("ray") - 30,      -10, {"env": [(0, -10), (0.9, 0), (2.2, 0), (3.0, -8)], "fo": 0.4}),
    ("tada",      W("débarque") - 2,   -10, {"fo": 0.2}),
    ("mixers",    W("ils", 0) - 1,     -13, {"env": [(0, -8), (0.4, 0), (2.0, 0), (2.5, -10)], "fo": 0.3}),
] + [("pop", b - 1, -17, {"d": 0.35, "fo": 0.1, "r": 1.0 + 0.05 * i}) for i, b in enumerate(BADGE)] + [
    ("eyes_pop",  W("huit") - 2,       -8,  {"fo": 0.15}),
    # le bureau de Kroc : il ouvre des McDonald's partout
    ("shimmer",   W("ouvre", 0),       -15, {"d": 1.6, "fo": 0.5}),
    # 1961 : il rachète tout, un million chacun
    ("pop",       W("1961") - 1,       -14, {"d": 0.4, "fo": 0.1}),
    ("feutre",    W("rachète") - 6,    -16, {"d": 0.9, "fo": 0.3}),
    ("tampon",    W("tout") - 1,       -6,  {"d": 0.5, "fo": 0.15}),
    ("moneybag",  W("million") - 1,    -11, {}),
    ("moneybag",  W("chacun") - 1,     -11, {"r": 0.94}),
    ("moneybag",  W("impôts") - 1,     -12, {"r": 1.06}),
    ("pop",       W("pourquoi") - 3,   -13, {"d": 0.35, "fo": 0.1, "r": 0.9}),
    ("pop",       W("nom", 1) - 3,     -13, {"d": 0.35, "fo": 0.1, "r": 1.1}),
    ("swoosh",    W("eh") - 3,         -17, {"d": 0.45, "fo": 0.15}),
    ("ting",      W("nom", 2) - 1,     -13, {"d": 0.5, "fo": 0.15, "r": 0.9}),
    ("swoosh",    W("partie") - 2,     -14, {"d": 0.45, "fo": 0.15, "r": 1.1}),
    # la comparaison : le pseudo vendu, puis « indisponible »
    ("souffle",   W("c'est") - 6,      -19, {"d": 0.6, "fo": 0.25}),
    ("tampon",    W("vendre") - 1,     -8,  {"d": 0.5, "fo": 0.15, "r": 1.08}),
    ("typing",    W("tu", 2) - 16,     -17, {"fo": 0.2}),
    ("phone_err", W("n'as") - 1,       -9,  {}),
    # 1961 : on hisse le panneau THE BIG M
    ("souffle",   W("leur", 3) - 5,    -19, {"d": 0.6, "fo": 0.25}),
    ("hoist",     W("leur", 3) + 6,    -15, {"fo": 0.5}),
    ("stamp",     WX("m", 0) - 1,      -7,  {"d": 0.5, "fo": 0.15}),
    # aujourd'hui : le Big M de chez nous s'allume ; « sûrement »
    ("neon",      W("oui") - 2,        -11, {"fo": 0.4}),
    ("pop",       W("sûrement") - 3,   -13, {"d": 0.4, "fo": 0.1}),
    # crépuscule : le McDonald's de Kroc surgit en face et s'allume (CLIMAX), les clients partent, FERMÉ
    ("souffle",   W("bref") - 5,       -19, {"d": 0.6, "fo": 0.25}),
    ("rise",      W("ouvre", 1) - 3,   -9,  {"fo": 0.3}),
    ("bigflash",  FLASH - 1,           0,   {"env": [(0, 0), (0.8, 0), (1.6, -8), (2.2, -14)], "fo": 0.4}),
    ("clack",     W("fermer") - 1,     -10, {"d": 0.45, "fo": 0.15}),
    # nuit : la ville s'allume d'arches en vague, 45 000 restaurants... sauf le leur
    ("shimmer",   W("aujourd'hui") + 6, -13, {"fo": 0.6}),
    ("ting",      W("45") - 1,         -10, {"d": 0.5, "fo": 0.15}),
    ("wind",      W("sauf") - 2,       -17, {"fo": 0.7}),
    # face caméra : « Et toi, tu aurais signé ? » + tampon VÉRIFIÉ
    ("tampon",    W("signé") + 3,      -8,  {"d": 0.5, "fo": 0.15}),
]

voice = load(os.path.join(ROOT, "voice", "voice.wav"))
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
vdb = win_db(voice)
VREF = np.percentile(vdb[vdb > -50], 99)  # crête de la voix (fenêtres de 10 ms)

sfx_bus, report = np.zeros(N), []
for sid, f0, rel, o in CUES:
    x = SYNTH[sid]() if sid in SYNTH else load(os.path.join(HERE, "sfx", sid + ".mp3"), o.get("r", 1.0))
    a = int(o.get("a", 0) * SR); x = x[a:].copy()
    if "d" in o: x = x[: int(o["d"] * SR)]
    if "env" in o:
        t = np.arange(len(x)) / SR; pts = o["env"]
        x = x * 10 ** (np.interp(t, [p[0] for p in pts], [p[1] for p in pts]) / 20)
    fo = int(o.get("fo", 0.02) * SR)
    if 0 < fo < len(x): x[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    fi = int(0.004 * SR); x[:fi] *= np.linspace(0, 1, fi)
    x = x * 10 ** ((VREF + rel - win_db(x).max()) / 20)
    s = int(f0 / FPS * SR); e = min(N, s + len(x))
    sfx_bus[s:e] += x[: e - s]
    report.append((sid, f0, rel, round(len(x) / SR, 2)))

# musique : continue, -19 dB sous la voix (RMS médian là où la voix parle), petite sortie en fondu sur la dernière demi-seconde
m = load(os.path.join(HERE, "music", "scheming_weasel.mp3"))[:N]
m = np.pad(m, (0, max(0, N - len(m))))
mdb, vd = win_db(m, 4410), win_db(voice, 4410)
k = min(len(mdb), len(vd)); speak = vd[:k] > -45
m = m * 10 ** (((np.median(vd[:k][speak]) - 19) - np.median(mdb[:k][speak])) / 20)
fade = int(0.5 * SR); m[-fade:] *= np.linspace(1, 0, fade)
bus = voice + sfx_bus + m

pre = os.path.join(HERE, "mix_pre.wav")
bus = bus / max(1.0, np.abs(bus).max() / 0.98)
with wave.open(pre, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(bus, -1, 1) * 32767).astype("<i2").tobytes())

def lufs(path):
    t = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    t = t[t.rindex("Summary:"):]
    return float(t.split("I:")[1].split("LUFS")[0]), t
out = os.path.join(HERE, "mix.wav")
g = 0.0
for _ in range(7):  # gain vers -14 LUFS puis limiteur (-1,5 dBTP), 48 kHz stéréo 24 bits
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=2:release=60,aresample=48000",
                    "-ac", "2", "-c:a", "pcm_s24le", out], check=True)
    i, summ = lufs(out); print("passe", round(g, 2), i)
    if abs(i + 14) < 0.2: break
    g += -14 - i
os.remove(pre)
pub = os.path.join(ROOT, "video", "public"); os.makedirs(pub, exist_ok=True)
shutil.copy(out, os.path.join(pub, "mix.wav"))

TOTAL = N / SR
with open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8") as fh:
    fh.write("# Bruitages (image de départ, crête relative à la voix)\n\n| image | s | bruitage | dB | durée |\n|---|---|---|---|---|\n")
    for sid, f0, rel, d in sorted(report, key=lambda r: r[1]): fh.write(f"| {f0} | {f0 / FPS:.2f} | {sid} | {rel} | {d} |\n")
print(f"bruitages : {len(CUES)} ({len(CUES) / TOTAL * 10:.1f} / 10 s), médiane relative {np.median([c[2] for c in CUES]):.0f} dB, durée médiane {np.median([r[3] for r in report]):.2f} s")
print(f"temps avec un bruitage : {(win_db(sfx_bus) > VREF - 40).mean():.0%}")
print(" ".join(l.strip() for l in summ.splitlines() if any(k in l for k in ["I:", "LRA:", "Peak:"])))
