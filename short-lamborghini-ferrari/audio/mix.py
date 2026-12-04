# Mix du short « Lamborghini contre Ferrari » : voix + bruitages + musique, niveaux de la bible de style (§ 8).
# usage : python3 mix.py   -> audio/mix.wav (48 kHz stéréo, -14 LUFS) + video/public/mix.wav
# Bruitages calés sur les mots de voice/words.json (même table que l'image) ; niveau = crête relative à la crête de la voix :
# médiane -14 dB, un seul climax à 0 dB (la supercar sort, flash). Musique continue à -19 dB sous la voix.
# Musique : « Sneaky Snitch », Kevin MacLeod (incompetech.com), licence Creative Commons Attribution (créditer en description).
import json, os, re, shutil, subprocess, wave
import numpy as np

SR, FPS, TOTAL_F = 44100, 30, 1358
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
def W(w, n=0):
    hits = [x for x in WORDS if re.sub(r"[.,:;?!«»…]", "", x["w"].lower()).strip().startswith(w.lower())]
    return round((hits[n] if n < len(hits) else hits[-1])["s"] * FPS)

# ---------- bruitages synthétisés (pas de fichier équivalent dans la bibliothèque) ----------
rng = np.random.default_rng(7)
def bandnoise(d, lo, hi):
    n = int(d * SR); X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, n)
def steam(d=1.5):
    """vapeur qui sort des oreilles : souffle aigu en bouffées + petit sifflet de bouilloire"""
    t = np.arange(int(d * SR)) / SR
    env = np.minimum(1, t / 0.06) * np.minimum(1, (d - t) / 0.35) * (0.65 + 0.35 * np.sin(2 * np.pi * 3.2 * t) ** 2)
    whistle = 0.25 * np.sin(2 * np.pi * (2300 * t + 40 * t * t + 6 * np.sin(2 * np.pi * 5 * t))) * np.minimum(1, t / 0.3)
    return env * (bandnoise(d, 2500, 9000) / 3 + whistle)
def shutter(d=0.9):
    """porte de garage à lames qui se lève : cliquetis métallique rapide + grondement"""
    t = np.arange(int(d * SR)) / SR
    clicks = (np.sin(2 * np.pi * 26 * t) > 0.6).astype(float) * bandnoise(d, 1500, 6000) / 2
    rumble = bandnoise(d, 60, 400) / 2
    return np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.25) * (clicks + rumble)
SYNTH = {"steam": steam, "shutter": shutter}

# id, image de départ, crête relative à la voix (dB), options
# a = début dans le fichier (s), d = durée gardée (s), fo = fondu de sortie (s), r = vitesse (hauteur), env = enveloppe [(t, dB)]
FLASH = W("supercar")
CUES = [
    ("shades",   3,                   -15, {"d": 0.6, "fo": 0.15}),               # Enzo, lunettes noires, méprisant
    ("stamp",    32,                  -9,  {"d": 0.45, "fo": 0.15}),              # les portes de la grange claquent
    ("v12",      W("insulte") - 8,    -12, {"env": [(0, -6), (0.8, 0), (1.6, 0), (2.5, -14)], "fo": 0.4}),  # la supercar sort et passe
    ("dive",     96,                  -20, {"d": 1.4, "fo": 0.5}),                # fondu : envol au-dessus de la campagne
    ("tractor",  128,                 -16, {"fo": 0.5}),                          # les tracteurs sortent de l'usine
    ("carillon", W("riche") - 1,      -17, {"d": 0.9, "fo": 0.3}),                # « riche »
    ("swoosh",   W("roule") - 6,      -14, {"d": 0.45, "fo": 0.15}),              # il saute dans sa GT
    ("v12",      W("sauf") - 6,       -13, {"a": 0.2, "fo": 0.6}),                # la GT démarre et file
    ("clutch",   W("lâche") - 1,      -7,  {}),                                   # l'embrayage lâche
    ("clutch",   W("encore", 0) - 1,  -8,  {"r": 0.94}),                          # « Encore. »
    ("clutch",   W("encore", 1) - 1,  -6,  {"r": 0.88, "fo": 0.3}),               # « Et encore. »
    ("cough",    W("encore", 1) + 8,  -16, {"d": 1.0, "fo": 0.4}),                # le moteur cale
    ("clack",    W("l'ouvrent") - 1,  -14, {"d": 0.45, "fo": 0.15}),              # le mécano sort le disque de la GT
    ("clack",    W("trouvent") - 1,   -15, {"d": 0.45, "fo": 0.15, "r": 0.9}),    # l'autre sort celui du tracteur
    ("ding",     W("même") - 1,       -10, {"d": 0.6, "fo": 0.2}),                # « = » : la même pièce
    ("tampon",   W("furieux") - 3,    -6,  {"d": 0.45, "fo": 0.15}),              # la porte du bureau claque
    ("tampon",   W("répond") - 1,     -13, {"d": 0.4, "fo": 0.15, "r": 1.15}),    # tampon « récit de son pilote d'essai »
    ("souffle",  W("tracteur", 2) - 4, -16, {"d": 0.5, "fo": 0.2}),               # Enzo pointe le doigt
    ("shades",   W("meilleures") - 2, -14, {"d": 0.6, "fo": 0.2}),                # « les meilleures du monde »
    ("steam",    W("mais") - 6,       -15, {"fo": 0.4}),                          # Ferruccio fulmine : vapeur
    ("ting",     W("cent", 0) - 3,    -12, {"d": 0.5, "fo": 0.15}),               # l'étiquette Ferrari grossit
    ("caisse",   W("cent", 1) - 2,    -10, {"d": 0.9, "fo": 0.25}),               # 1 € -> 100 €
    ("pop",      W("vaut") - 6,       -10, {"d": 0.4, "fo": 0.1}),                # les yeux du client jaillissent
    ("souffle",  W("alors") - 6,      -18, {"d": 0.5, "fo": 0.2}),                # fondu vers l'usine de 1963
    ("feutre",   W("logo") - 20,      -19, {"d": 1.1, "fo": 0.3}),                # le peintre peint le taureau
    ("ding",     W("taureau") - 1,    -12, {"d": 0.6, "fo": 0.2, "r": 0.9}),      # le taureau est fini
    ("carillon", W("signe") - 6,      -14, {"d": 1.2, "fo": 0.4}),                # la constellation du Taureau
    ("shutter",  W("miura") - 8,      -14, {}),                                   # la porte du garage se lève
    ("v12",      W("miura") + 4,      -20, {"a": 0.0, "d": 1.2, "fo": 0.5}),      # phares allumés, le moteur gronde
    ("dragster", FLASH,               0,   {"env": [(0, 0), (0.7, 0), (1.4, -8), (2.0, -14)], "fo": 0.4}),  # CLIMAX : la supercar sort
    ("tractor",  W("le", 2) - 1,      -16, {"d": 1.1, "fo": 0.35, "r": 1.05}),    # Ferruccio souriant sur son tracteur
    ("v12",      W("cauchemar") - 18, -9,  {"env": [(0, -10), (0.7, 0), (1.3, 0), (2.5, -16)], "fo": 0.4}),  # la supercar double la GT
    ("gulp",     W("cauchemar") + 12, -12, {"d": 0.45, "fo": 0.15}),              # les lunettes d'Enzo glissent
    ("plink",    W("ferrari", 5) + 2, -17, {"d": 0.45, "fo": 0.15}),              # goutte de sueur
    ("v12",      W("et", 3) + 2,      -20, {"a": 0.0, "d": 1.2, "fo": 0.5, "r": 0.9}),  # face à face : les moteurs grondent
    ("pop",      W("team", 0) - 1,    -12, {"d": 0.4, "fo": 0.1}),                # écusson TEAM FERRARI
    ("pop",      W("team", 1) - 1,    -12, {"d": 0.4, "fo": 0.1, "r": 1.12}),     # écusson TEAM LAMBORGHINI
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
m = load(os.path.join(HERE, "music", "sneaky_snitch.mp3"))[:N]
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
