# Mix du short « Un escroc a vendu la tour Eiffel (1925) » : voix + bruitages + musique, niveaux de la bible de style (§ 8).
# usage : python3 mix.py   -> audio/mix.wav (48 kHz stéréo, -14 LUFS) + video/public/mix.wav
# Bruitages calés sur les mots de voice/words.json et sur les images de story.ts ; niveau = crête relative à la crête de la voix :
# médiane -14 dB, un seul climax à 0 dB (« un vrai ! » : flash). Musique continue à -19 dB sous la voix.
# Musique : « Jazz d'arnaque, Paris 1925 », musique originale ElevenLabs Music (voir music/CREDITS.md), pas de crédit à citer.
import json, os, re, shutil, subprocess, wave
import numpy as np

SR, FPS, TOTAL_F = 44100, 30, 1740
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

FLASH = WX("vrai")           # « un vrai ! » : flash blanc (story.ts FLASH_AT)
STAMP = 1696                 # VÉRIFIÉ (story.ts VERIFIED_AT)

# id, image de départ, crête relative à la voix (dB), options
# a = début dans le fichier (s), d = durée gardée (s), fo = fondu de sortie (s), r = vitesse (hauteur), env = enveloppe [(t, dB)]
CUES = [
    # accroche : l'écriteau VENDUE ! sous la tour ; Lustig tend l'argent, Poisson tient le contrat ; « plainte ? »
    ("clack",      1,                    -12, {"fo": 0.2}),
    ("caisse",     W("vendu") - 2,       -13, {"d": 0.9, "fo": 0.25}),
    ("swoosh",     31,                   -19, {"d": 0.45, "fo": 0.15}),
    ("moneybag",   W("l'acheteur") - 2,  -15, {"fo": 0.2}),
    ("gulp",       W("plainte") - 3,     -12, {"fo": 0.1}),
    # Paris 1925 : la terrasse du café, Lustig baisse le journal, clin d'œil, la une vers nous
    ("cafe",       158,                  -21, {"d": 3.0, "fo": 1.0}),
    ("pop",        W("1925") - 1,        -14, {"d": 0.4, "fo": 0.1}),
    ("newspaper",  199,                  -13, {"fo": 0.2}),
    ("plink",      W("lustig") - 3,      -15, {"d": 0.5, "fo": 0.15, "r": 1.3}),
    ("newspaper",  270,                  -12, {"fo": 0.2, "r": 1.08}),
    # la tour se ronge : les peintres suspendus, marteaux sur les poutrelles ; « une fortune »
    ("hammer",     W("coûte") - 4,       -13, {"fo": 0.3}),
    ("caisse",     W("fortune") - 1,     -14, {"d": 0.9, "fo": 0.25, "r": 0.95}),
    # le miroir : il se coiffe du chapeau, clin d'œil ; le tampon des P.T.T.
    ("swoosh",     410,                  -17, {"d": 0.45, "fo": 0.15, "r": 1.1}),
    ("plink",      414,                  -15, {"d": 0.5, "fo": 0.15, "r": 1.35}),
    ("stamp",      W("fonctionnaire") - 1, -9, {"fo": 0.15}),
    # la Concorde, l'hôtel de Crillon ; le salon doré
    ("swoosh",     454,                  -18, {"d": 0.45, "fo": 0.15}),
    ("shimmer",    W("palace") - 3,      -16, {"d": 1.2, "fo": 0.5}),
    # « Top secret » : chut ; le plan se déroule ; la balance géante, 7 000 t, les yeux qui sortent ; « à vendre ! »
    ("shush",      W("top") - 5,         -11, {"fo": 0.2}),
    ("flutter",    W("tour", 2) - 6,     -14, {"d": 1.0, "fo": 0.3}),
    ("creak",      W("démontée") - 2,    -15, {"fo": 0.3}),
    ("scale",      W("sept") + 5,        -11, {"fo": 0.3}),
    ("ding",       W("tonnes") - 1,      -13, {"d": 0.6, "fo": 0.2}),
    ("eyes_pop",   W("tonnes") + 7,      -12, {"fo": 0.15}),
    ("caisse",     W("vendre") - 1,      -12, {"d": 0.9, "fo": 0.25}),
    # la limousine fonce vers la tour ; Poisson rêve (camion, tour couchée), le contrat glisse
    ("engine",     W("l'un") - 2,        -19, {"d": 1.6, "fo": 0.5}),
    ("shimmer",    W("rêve") - 2,        -15, {"d": 1.3, "fo": 0.5}),
    ("swoosh",     W("contrat") - 6,     -16, {"d": 0.45, "fo": 0.15}),
    # « Mais comment… ? » : le point d'interrogation
    ("boing",      W("comment") - 1,     -13, {"fo": 0.15}),
    # le coin aux rideaux : poches vides, la main tendue (pot-de-vin)
    ("souffle",    W("eh") - 4,          -19, {"d": 0.6, "fo": 0.25}),
    ("plink",      W("mal") - 3,         -14, {"d": 0.5, "fo": 0.15, "r": 0.8}),
    ("ting",       W("réclame") - 6,     -15, {"d": 0.5, "fo": 0.15}),
    # Poisson comprend : l'ampoule, la bulle du guichet ; « un vrai ! » (CLIMAX : flash + tampon VRAI)
    ("ding",       W("preuve") - 1,      -11, {"d": 0.6, "fo": 0.2}),
    ("pop",        W("fonctionnaire", 1) - 4, -13, {"d": 0.4, "fo": 0.1}),
    ("stamp",      FLASH - 3,            -6,  {"fo": 0.15}),
    ("bigflash",   FLASH - 1,            0,   {"env": [(0, 0), (0.8, 0), (1.6, -8), (2.2, -14)], "fo": 0.4}),
    # il paie : les billets tombent ; une heure plus tard (l'horloge file), la limousine démarre en trombe
    ("flutter",    W("paie") - 4,        -14, {"d": 1.0, "fo": 0.3, "r": 1.1}),
    ("moneybag",   W("paie") + 2,        -14, {"fo": 0.2}),
    ("tick",       W("heure") - 6,       -15, {"d": 1.6, "fo": 0.4}),
    ("horn",       W("lustig", 2) - 2,   -14, {"fo": 0.2}),
    ("car_peel",   W("lustig", 2) + 6,   -12, {"fo": 0.6}),
    # le poste de police : il rougit, rabat son chapeau, ne porte jamais plainte
    ("gulp",       W("honte") - 2,       -12, {"fo": 0.1}),
    # un mois plus tard, il recommence ; le ferrailleur se méfie ; le sifflet ; il file en Amérique
    ("souffle",    W("mois") - 8,       -19, {"d": 0.6, "fo": 0.25}),
    ("laugh",      W("recommence") + 2,  -15, {"d": 1.2, "fo": 0.3}),
    ("boing",      W("méfie") - 1,       -13, {"fo": 0.15, "r": 0.9}),
    ("whistle",    W("et", 4) - 8,       -11, {"fo": 0.2}),
    ("swoosh",     W("file") - 2,        -14, {"d": 0.45, "fo": 0.15}),
    ("shiphorn",   W("amérique") - 7,       -13, {"fo": 0.6}),
    # Alcatraz la nuit : corne de brume ; la cellule claque ; la fiche d'écrou glisse, tampon
    ("foghorn",    W("il", 4) - 6,       -16, {"d": 2.4, "fo": 0.8}),
    ("cell_door",  W("pour", 2) - 4,     -10, {"fo": 0.3}),
    ("swoosh",     W("fausse") - 1,      -16, {"d": 0.45, "fo": 0.15}),
    ("stamp",      W("monnaie") - 1,     -11, {"fo": 0.15}),
    # retour à la tour : l'écriteau tombe, clin d'œil ; « Et toi, tu l'aurais achetée ? » + tampon VÉRIFIÉ
    ("sign_fall",  1666,                 -11, {"fo": 0.3}),
    ("plink",      W("l'aurais") - 1,    -14, {"d": 0.5, "fo": 0.15, "r": 1.35}),
    ("tampon",     STAMP - 1,            -7,  {"d": 0.5, "fo": 0.15}),
]

voice = load(os.path.join(ROOT, "voice", "voix.wav"))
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
m = load(os.path.join(HERE, "music", "jazz_arnaque.mp3"))[:N]
m = np.pad(m, (0, max(0, N - len(m))))
mdb, vd = win_db(m, 4410), win_db(voice, 4410)
k = min(len(mdb), len(vd)); speak = vd[:k] > -45
m = m * 10 ** (((np.median(vd[:k][speak]) - 19) - np.median(mdb[:k][speak])) / 20)
fade = int(1.2 * SR); m[-fade:] *= np.linspace(1, 0, fade) ** 1.5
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
