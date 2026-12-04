# Mix du short « Napoléon n'était pas petit » : voix + bruitages + musique, niveaux de la bible de style (§ 8).
# usage : python3 mix.py   -> audio/mix.wav (48 kHz stéréo, -14 LUFS) + video/public/mix.wav
# Bruitages calés sur les mots de voice/words.json (même table que l'image) ; niveau = crête relative à la crête de la voix :
# médiane -14 dB, un seul climax à 0 dB (la vraie taille, 1,69 m, s'affiche : flash). Musique continue à -19 dB sous la voix.
# Musique : « Meatball Parade », Kevin MacLeod (incompetech.com), licence Creative Commons Attribution 4.0 (créditer en description).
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
norm = lambda w: re.sub(r"[.,:;?!«»…]", "", w.lower()).strip()
def WX(w, n=0):  # mot exact (n-ième occurrence), comme story.ts
    hits = [x for x in WORDS if norm(x["w"]) == w.lower()]
    return round(hits[n]["s"] * FPS)
def W(w, n=0):   # mot qui commence par w (n-ième occurrence), comme story.ts
    hits = [x for x in WORDS if norm(x["w"]).startswith(w.lower())]
    return round((hits[n] if n < len(hits) else hits[-1])["s"] * FPS)

FLASH = W("soixante")        # la marque monte à 1,69 m : flash blanc (story.ts FLASH_AT)
STAMP = WX("petit", 3) + 7   # le tampon VÉRIFIÉ se pose (Napo.tsx : apparition + 3 images)

# id, image de départ, crête relative à la voix (dB), options
# a = début dans le fichier (s), d = durée gardée (s), fo = fondu de sortie (s), r = vitesse (hauteur), env = enveloppe [(t, dB)]
CUES = [
    # accroche : la toise, Napoléon fier ; le gentleman efface la marque et trace 1,57 m ; Napoléon fume
    ("swoosh",     31,                   -18, {"d": 0.45, "fo": 0.15}),
    ("plink",      W("petit") - 2,       -16, {"d": 0.6, "fo": 0.2}),
    ("chalk",      W("faute") + 3,       -11, {"fo": 0.2}),
    ("eyes_pop",   W("anglais") - 1,     -12, {"fo": 0.15}),
    ("steam",      W("anglais") + 3,     -12, {"fo": 0.3}),
    ("laugh",      W("anglais") + 8,     -17, {"d": 1.0, "fo": 0.3}),
    # Sainte-Hélène, 1821 : la mer au crépuscule, on entre dans la chambre, le médecin écrit à la plume
    ("sea",        WX("tu", 1) - 7,      -17, {"d": 3.2, "fo": 0.9}),
    ("pop",        W("1821") - 1,        -14, {"d": 0.4, "fo": 0.1}),
    ("swoosh",     W("médecin") - 2,     -19, {"d": 0.5, "fo": 0.2, "r": 0.85}),
    ("quill",      W("cinq") - 3,        -13, {"d": 1.8, "fo": 0.4}),
    # la feuille traverse la Manche jusqu'en Angleterre
    ("flutter",    W("sauf") - 1,        -13, {"fo": 0.3}),
    ("flutter",    W("ça") - 2,          -15, {"d": 1.0, "fo": 0.3, "r": 1.1}),
    # Londres 1821 : le gentleman mesure à la règle anglaise, « 1,57 m ! », il rit
    ("ting",       WX("un", 1) - 3,      -15, {"d": 0.5, "fo": 0.15}),
    ("pop",        W("cinquante-sept") - 2, -10, {"d": 0.4, "fo": 0.1}),
    ("laugh",      W("cinquante-sept") + 3, -12, {"fo": 0.3}),
    # Londres 1803 : la boutique de Gillray, l'estampe du roi avec Napoléon minuscule, la foule rit
    ("pop",        WX("en", 1) + 3,      -14, {"d": 0.4, "fo": 0.1}),
    ("crowd_laugh", WX("en", 1) + 14,    -21, {"d": 1.4, "fo": 0.5}),
    ("quill",      W("dessine") - 2,     -15, {"d": 1.0, "fo": 0.3, "r": 1.1}),
    ("plink",      W("minuscule") - 1,   -11, {"d": 0.6, "fo": 0.2, "r": 1.35}),
    ("crowd_laugh", W("minuscule") + 8,  -13, {"fo": 0.5}),
    # le bivouac : le feu, les soldats l'appellent « le petit caporal », les cœurs
    ("campfire",   W("même") - 7,        -17, {"fo": 1.0}),
    ("cheer",      W("caporal") - 2,     -11, {"fo": 0.3}),
    ("pop",        W("affectueux") - 2,  -15, {"d": 0.35, "fo": 0.1, "r": 1.1}),
    ("shimmer",    W("affectueux"),      -16, {"d": 1.0, "fo": 0.4}),
    # la Garde : les grenadiers claquent des talons, les bonnets géants, il a l'air tout petit, « combien ? »
    ("stomp",      W("grenadiers") - 1,  -10, {"fo": 0.15}),
    ("boing",      W("bonnets") - 1,     -13, {"fo": 0.15}),
    ("plink",      W("petit", 2) - 1,    -15, {"d": 0.6, "fo": 0.2, "r": 1.45}),
    ("swoosh",     W("mais", 1) + 3,     -18, {"d": 0.4, "fo": 0.15, "r": 1.1}),
    ("pop",        W("combien") - 2,     -12, {"d": 0.4, "fo": 0.1}),
    # les deux pouces : les règles tombent, les étiquettes, les deux traits
    ("souffle",    W("eh") - 4,          -19, {"d": 0.6, "fo": 0.25}),
    ("ruler_drop", W("français") - 1,    -9,  {"fo": 0.2}),
    ("ruler_drop", W("l'anglais") - 1,   -9,  {"fo": 0.2, "r": 0.92}),
    ("ting",       WX("sept") - 1,       -14, {"d": 0.5, "fo": 0.15}),
    ("ting",       W("cinquante-quatre") - 1, -14, {"d": 0.5, "fo": 0.15, "r": 0.9}),
    # « 30 degrés » : la plage à Paris, coup de fouet vers New York, il gèle
    ("pop",        W("comme") - 1,       -13, {"d": 0.4, "fo": 0.1}),
    ("beach",      W("paris") - 8,       -16, {"d": 2.4, "fo": 0.6}),
    ("swoosh",     WX("à", 3) - 2,       -11, {"d": 0.45, "fo": 0.15}),
    ("wind",       WX("à", 3) + 2,       -15, {"d": 2.0, "fo": 0.6}),
    ("teeth",      W("york") - 1,        -14, {"d": 0.9, "fo": 0.2}),
    ("freeze",     W("gèle") - 1,        -7,  {"fo": 0.3}),
    # la vérité : la marque monte à 1,69 m (CLIMAX), le gentleman en sueur, la moyenne à 1,65 m
    ("souffle",    WX("en", 2) - 8,      -19, {"d": 0.6, "fo": 0.25}),
    ("rise",       WX("un", 2) - 1,      -11, {"d": 0.5, "fo": 0.1}),
    ("bigflash",   FLASH - 1,            0,   {"env": [(0, 0), (0.8, 0), (1.6, -8), (2.2, -14)], "fo": 0.4}),
    ("ding",       WX("plus", 2) - 1,    -15, {"d": 0.5, "fo": 0.15}),
    ("pop",        W("moyenne") - 3,     -13, {"d": 0.4, "fo": 0.1}),
    # le dictionnaire s'ouvre, « complexe de Napoléon » se surligne ; pour les petits, Napoléon fume, l'Anglais rit
    ("book",       WX("et", 2) + 4,      -12, {"fo": 0.3}),
    ("feutre",     W("du", 1) - 2,       -12, {"d": 0.7, "fo": 0.2}),
    ("steam",      WX("pour", 1) - 2,    -11, {"fo": 0.3}),
    ("laugh",      W("petits") - 4,      -14, {"fo": 0.3}),
    # face caméra : « Et toi, tu le croyais petit ? » + tampon VÉRIFIÉ
    ("souffle",    WX("et", 3) - 4,      -19, {"d": 0.6, "fo": 0.25}),
    ("steam",      WX("petit", 3) - 2,   -18, {"d": 0.6, "fo": 0.2, "r": 1.1}),
    ("tampon",     STAMP - 1,            -7,  {"d": 0.5, "fo": 0.15}),
]

voice = load(os.path.join(ROOT, "voice", "voice.wav"))
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
vdb = win_db(voice)
VREF = np.percentile(vdb[vdb > -50], 99)  # crête de la voix (fenêtres de 10 ms)

sfx_bus, report = np.zeros(N), []
for sid, f0, rel, o in CUES:
    x = load(os.path.join(HERE, "sfx", sid + ".mp3"), o.get("r", 1.0))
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

# musique : continue, -19 dB sous la voix (RMS médian là où la voix parle), sortie en fondu sur la dernière demi-seconde
m = load(os.path.join(HERE, "music", "meatball_parade.mp3"))[:N]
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
