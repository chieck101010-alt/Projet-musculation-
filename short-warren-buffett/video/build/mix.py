# Mixage du short : voix + musique (baissée automatiquement sous la voix) + bruitages calés sur l'image.
# Écrit les pistes du projet HyperFrames (assets/audio/voice.wav, music.wav, sfx.wav) et un master limité
# (build/master.wav, -14 LUFS, crête vraie <= -1 dBTP) qu'on remet sur le MP4 rendu.
# usage (depuis video/) : python3 build/mix.py musique.mp3 [--debut S] [--fin_morceau S] [--fondu S]
#   --debut : seconde du morceau où commencer ; --fin_morceau : seconde où commence la fin naturelle du morceau
#   --fondu : durée du fondu de sortie (2,5 s par défaut ; court quand le morceau finit tout seul pile à la fin)
import json, os, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
T = json.load(open(os.path.join(ROOT, "build", "timing.json")))
END, OFF = T["end"], T["voice_offset"]
N = int(round(END * SR))
SFX_DIR = os.path.join(ROOT, "..", "audio_src", "sfx")
music_src = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else None
arg = lambda k, d: float(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d

def load(path):  # -> float32 stéréo (n, 2) à 48 kHz
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32).reshape(-1, 2).copy()

def db(x): return 10 ** (x / 20)

def place(track, clip, t):
    i = int(round(t * SR))
    if i >= len(track): return
    n = min(len(clip), len(track) - i)
    track[i:i + n] += clip[:n]

def write(path, a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s16le", path],
                   input=np.clip(a, -1, 1).astype(np.float32).tobytes(), check=True)

def loudness(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    return float(j["input_i"]), float(j["input_tp"])

# --- voix
voice = np.zeros((N, 2), np.float32)
v = load(os.path.join(ROOT, "assets", "audio", "voice.mp3"))
place(voice, v, OFF)

# --- bruitages : chaque son ramené à une crête de -3 dB, puis posé à -12 dB + son réglage
sfx = np.zeros((N, 2), np.float32)
cache = {}
for e in T["sfx"]:
    if e["n"] not in cache:
        c = load(os.path.join(SFX_DIR, e["n"] + ".mp3"))
        c *= db(-3) / max(1e-6, np.abs(c).max())
        f = int(0.01 * SR); c[-f:] *= np.linspace(1, 0, f)[:, None]  # pas de clic en fin de son
        cache[e["n"]] = c
    place(sfx, cache[e["n"]] * db(-12 + e["db"]), e["t"])

# --- musique : début du morceau, puis sa vraie fin raccordée en fondu pour finir pile avec la vidéo
music = np.zeros((N, 2), np.float32)
if music_src:
    m = load(music_src)
    start = int(arg("--debut", 0.0) * SR)
    tail_at = arg("--fin_morceau", None)
    if tail_at is None:
        body = m[start:start + N]
        music[:len(body)] = body
        f = int(arg("--fondu", 2.5) * SR); music[N - f:] *= np.linspace(1, 0, f)[:, None]
    else:
        tail = m[int(tail_at * SR):]
        tail = tail[:N]
        x = int(1.5 * SR)  # fondu enchaîné de 1,5 s entre le corps et la fin
        cut = N - len(tail)
        body = m[start:start + cut + x]
        music[:len(body[:cut + x])] = body[:cut + x]
        ramp = np.linspace(1, 0, x)[:, None]
        music[cut:cut + x] = body[cut:cut + x] * ramp + tail[:x] * (1 - ramp)
        music[cut + x:] = tail[x:]
    # niveau de base, puis baisse automatique quand la voix parle (attaque 60 ms, relâche 450 ms)
    env = np.sqrt(np.convolve((voice ** 2).mean(1), np.ones(int(0.05 * SR)) / int(0.05 * SR), mode="same"))
    active = (env > db(-38)).astype(np.float32)
    g = np.empty(N, np.float32); cur = 0.0
    a_up, a_dn = np.exp(-1 / (0.06 * SR)), np.exp(-1 / (0.45 * SR))
    for i in range(N):  # suiveur d'enveloppe simple (déterministe)
        k = a_up if active[i] > cur else a_dn
        cur = k * cur + (1 - k) * active[i]; g[i] = cur
    duck = db(-7.0)  # 7 dB de moins sous la voix (musique ~15 dB sous la voix)
    music *= (db(-17) * (1 - g * (1 - duck)))[:, None]
    f = int(0.4 * SR); music[:f] *= np.linspace(0.3, 1, f)[:, None]

# --- niveau global : -14 LUFS sur la somme, mêmes gains sur les trois pistes
tmp = os.path.join(ROOT, "build", "_somme.wav")
write(tmp, voice + music + sfx)
I, TP = loudness(tmp)
gain = db(-14.0 - I)
voice, music, sfx = voice * gain, music * gain, sfx * gain
os.makedirs(os.path.join(ROOT, "assets", "audio"), exist_ok=True)
write(os.path.join(ROOT, "assets", "audio", "voice.wav"), voice[int(OFF * SR):int((OFF + len(v) / SR) * SR) + 1])
write(os.path.join(ROOT, "assets", "audio", "music.wav"), music)
write(os.path.join(ROOT, "assets", "audio", "sfx.wav"), sfx)
# master : même somme, avec un limiteur de sécurité à -2 dBFS (la crête vraie reste sous -1 dBTP après l'AAC)
master = os.path.join(ROOT, "build", "master.wav")
write(tmp, voice + music + sfx)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "alimiter=limit=0.79:attack=2:release=60:level=disabled",
                "-c:a", "pcm_s16le", master], check=True)
os.remove(tmp)
I2, TP2 = loudness(master)
print(f"somme avant réglage {I:.1f} LUFS ; master {I2:.1f} LUFS, crête vraie {TP2:.1f} dBTP ; {len(T['sfx'])} bruitages ; durée {END:.2f} s")
