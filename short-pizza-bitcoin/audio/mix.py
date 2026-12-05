# Mix du short « Deux pizzas à un milliard » (Bitcoin Pizza Day, 2010) : voix + bruitages + musique, niveaux de la bible de style (§ 8).
# usage : python3 mix.py   -> audio/mix.wav (48 kHz stéréo, -14 LUFS) + video/public/mix.wav
# Bruitages calés sur les mots de voice/words.json et sur les images de story.ts ; niveau = crête relative à la crête de la voix :
# médiane -14 dB, un seul climax à 0 dB (« le milliard » : flash + explosion de pièces). Musique continue à -19 dB sous la voix.
# Musique : « Geek caper », musique originale ElevenLabs Music (voir music/CREDITS.md), pas de crédit à citer.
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

FLASH = 1313                 # « le milliard » : flash blanc (story.ts FLASH_AT = T.milliard2)
STAMP = 1696                 # VÉRIFIÉ (story.ts VERIFIED_AT)

# id, image de départ, crête relative à la voix (dB), options
# a = début dans le fichier (s), d = durée gardée (s), fo = fondu de sortie (s), r = vitesse (hauteur), env = enveloppe [(t, dB)]
# images clés (story.ts) : pizzas 70, milliard 113, dollars 135, an 178, naître 238, vaut 265, rien 284, floride 305,
# laszlo 344, fabrique 380, jour 463, forum 507, comme 601, demain 645, jours 688, personne 706, accepte 716, jeune 759,
# dix-neuf 772, commande 795, tél 809, pourquoi 891, prouver 987, acheter 1042, vrai 1078, quarante 1146, envole 1212,
# an 2025 1247, milliard 1313, dépense 1394, road 1423, regrette 1479, été 1511, dizaines 1565, pizzas 1611, mangées 1663
CUES = [
    # 1. accroche : la boîte s'ouvre sur la pizza en or ₿ (« bling »)
    ("box_open",   1,     -11, {"fo": 0.2}),
    ("shimmer",    7,     -15, {"d": 1.0, "fo": 0.4}),
    # 2. le porche : pluie de pièces, le compteur roule jusqu'au milliard, Laszlo sursaute ; tiroir-caisse sur « dollars »
    ("swoosh",     31,    -19, {"d": 0.45, "fo": 0.15}),
    ("coins_pour", 60,    -18, {"d": 1.8, "fo": 0.6}),
    ("counter",    91,    -15, {"d": 1.5, "fo": 0.3}),
    ("eyes_pop",   112,   -12, {"fo": 0.15}),
    ("caisse",     134,   -11, {"d": 0.9, "fo": 0.25}),
    # 3. la supérette (2010) : l'œuf craque, la pièce saute, l'étiquette ; le vendeur souffle, la pièce roule
    ("pop",        176,   -14, {"d": 0.4, "fo": 0.1}),
    ("egg_crack",  235,   -11, {"fo": 0.15}),
    ("ting",       240,   -15, {"d": 0.5, "fo": 0.15}),
    ("pop",        262,   -14, {"d": 0.4, "fo": 0.1, "r": 1.2}),
    ("souffle",    279,   -17, {"d": 0.6, "fo": 0.25}),
    ("coin_roll",  284,   -14, {"fo": 0.3}),
    # 4-5. Floride, nuit : grillons ; le nom ; le PC s'emballe et crache des pièces ; plongée dans l'écran ; le message s'écrit
    ("crickets",   299,   -23, {"d": 3.0, "fo": 1.2}),
    ("pop",        303,   -14, {"d": 0.4, "fo": 0.1}),
    ("swoosh",     342,   -17, {"d": 0.45, "fo": 0.15}),
    ("pc_fans",    372,   -15, {"d": 2.0, "fo": 0.5}),
    ("coins_pour", 384,   -15, {"d": 2.0, "fo": 0.6}),
    ("rise",       452,   -17, {"d": 1.1, "fo": 0.3}),
    ("typing",     507,   -15, {"fo": 0.1}),
    ("typing",     543,   -15, {"fo": 0.1, "r": 1.05}),
    ("shimmer",    597,   -15, {"d": 1.3, "fo": 0.5}),
    ("typing",     618,   -16, {"d": 1.0, "fo": 0.2, "r": 0.97}),
    ("ding",       650,   -13, {"d": 0.6, "fo": 0.2}),
    # 6. plusieurs jours : l'horloge, le calendrier s'effeuille, « 0 RÉPONSE », il s'endort
    ("tick",       660,   -18, {"d": 1.6, "fo": 0.4}),
    ("flutter",    680,   -15, {"d": 1.2, "fo": 0.3}),
    ("boing",      704,   -13, {"fo": 0.15}),
    ("snore",      718,   -14, {"fo": 0.3}),
    # 7. Californie : Jeremy, 19 ans, commande par téléphone, la carte à la main ; la carte des États-Unis
    ("pop",        757,   -14, {"d": 0.4, "fo": 0.1}),
    ("pop",        770,   -13, {"d": 0.4, "fo": 0.1, "r": 1.15}),
    ("beep",       795,   -17, {"d": 0.6, "fo": 0.2}),
    ("ting",       809,   -15, {"d": 0.5, "fo": 0.15, "r": 1.1}),
    ("phone_ring", 834,   -12, {"d": 1.0, "fo": 0.3}),
    ("swoosh",     840,   -16, {"d": 0.45, "fo": 0.15}),
    ("pop",        857,   -13, {"d": 0.4, "fo": 0.1, "r": 0.9}),
    # 8. la sonnette, la porte s'ouvre ; le livreur se méfie (« ? »)
    ("doorbell",   864,   -11, {"fo": 0.3}),
    ("creak",      868,   -17, {"fo": 0.3}),
    ("boing",      891,   -13, {"fo": 0.15, "r": 0.9}),
    # 9. « Eh bien » : l'ampoule ; il croque ; le flash de l'appareil photo ; la photo et le tampon
    ("ding",       987,   -11, {"d": 0.6, "fo": 0.2}),
    ("munch",      1044,  -14, {"fo": 0.2}),
    ("camera",     1073,  -10, {"fo": 0.15}),
    ("swoosh",     1079,  -16, {"d": 0.45, "fo": 0.15}),
    ("stamp",      1085,  -11, {"fo": 0.15}),
    # 10. le ticket : cercle au feutre autour de 41 $, petit ka-ching
    ("feutre",     1146,  -14, {"fo": 0.2}),
    ("caisse",     1152,  -15, {"d": 0.8, "fo": 0.25, "r": 1.1}),
    # 11. CLIMAX : la boîte décolle, les années et le compteur défilent, flash sur « le milliard », explosion de pièces
    ("rocket",     1200,  -10, {"fo": 0.8}),
    ("counter",    1212,  -16, {"fo": 0.2}),
    ("counter",    1272,  -15, {"d": 1.4, "fo": 0.2, "r": 1.08}),
    ("wind",       1252,  -21, {"d": 2.0, "fo": 0.8}),
    ("rise",       1270,  -13, {"fo": 0.3}),
    ("bigflash",   FLASH - 1, 0, {"env": [(0, 0), (0.8, 0), (1.6, -8), (2.2, -14)], "fo": 0.4}),
    ("coins_pour", FLASH + 1, -9, {"fo": 0.6}),
    ("caisse",     FLASH + 4, -11, {"d": 0.9, "fo": 0.25}),
    # 12. le road trip de Jeremy : la décapotable, il rit, les billets s'envolent ; le panneau
    ("car_drive",  1356,  -12, {"fo": 0.6}),
    ("laugh",      1396,  -15, {"d": 1.2, "fo": 0.3}),
    ("flutter",    1398,  -14, {"d": 1.0, "fo": 0.3, "r": 1.1}),
    ("wind",       1405,  -21, {"d": 2.0, "fo": 0.8}),
    # 13. Laszlo ne regrette rien : il croque, clin d'œil ; l'été défile ; les piles de boîtes montent jusqu'au ciel
    ("munch",      1452,  -13, {"fo": 0.2}),
    ("slurp",      1470,  -15, {"fo": 0.1}),
    ("ting",       1480,  -15, {"d": 0.5, "fo": 0.15}),
    ("flutter",    1510,  -15, {"d": 0.9, "fo": 0.3}),
    ("gasp",       1531,  -14, {"d": 0.9, "fo": 0.2}),
    ("box_stack",  1536,  -12, {"fo": 0.3}),
    ("box_stack",  1562,  -13, {"fo": 0.3, "r": 0.95}),
    ("laugh",      1567,  -16, {"d": 1.2, "fo": 0.3, "r": 1.05}),
    ("box_stack",  1588,  -14, {"fo": 0.3, "r": 1.05}),
    ("wind",       1590,  -22, {"d": 1.6, "fo": 0.6}),
    # 14. la dernière part en or ; « Et toi, tu les aurais mangées ? » + tampon VÉRIFIÉ
    ("shimmer",    1632,  -14, {"d": 1.2, "fo": 0.5}),
    ("slurp",      1664,  -15, {"fo": 0.1, "r": 1.1}),
    ("plink",      1676,  -14, {"d": 0.5, "fo": 0.15, "r": 1.35}),
    ("tampon",     STAMP - 1, -7, {"d": 0.5, "fo": 0.15}),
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
m = load(os.path.join(HERE, "music", "geek_caper.mp3"))[:N]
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
