"""Final mix of "The Molasses Wave": voice (unchanged), synthesized pizzicato bed ducked under the voice, ElevenLabs SFX
placed on the words / picture events, master to -14 LUFS integrated with a -1 dBTP ceiling. Exactly 60.000 s, 48 kHz.
usage: python3 mix_molasses.py words.json sentences.json vo.wav music.wav sfx_dir out_dir"""
import json, subprocess, sys
import numpy as np
sys.path.insert(0, ".")
from dsp import SR, ns, place, dbg, integrated, true_peak, write_wav, read_wav, lp

words_p, sent_p, vo_p, mus_p, sfx_dir, out = sys.argv[1:7]
W = json.load(open(words_p))["words"]
S = json.load(open(sent_p))
st = lambda n: S[n - 1]["start"]
FPS = 30
SF = lambda n: 0 if n == 1 else (round(S[n - 1]["start"] * FPS) - 2) / FPS


def wt(n, w, k=0):
    from_i, c = S[n - 1]["first"], 0
    for i in range(from_i, len(W)):
        if "".join(ch for ch in W[i]["w"].lower() if ch.isalnum() or ch == "'").startswith(w):
            if c == k:
                return W[i]["start"]
            c += 1
    return S[n - 1]["start"]


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64).reshape(-1, 2).T


D = 60.0
N = ns(D)
voice = np.zeros((2, N)); vo, _ = read_wav(vo_p) if vo_p.endswith(".wav") else (load(vo_p), SR)
v = vo[0] if vo.shape[0] == 1 else vo.mean(0)
if _ != SR:
    v = load(vo_p).mean(0)
place(voice, v, 0.0)
music = np.zeros((2, N)); m, _ = read_wav(mus_p); place(music, m, 0.0)
sfx = np.zeros((2, N))
lib = {}
def fx(name, t, db):
    if name not in lib:
        lib[name] = load(f"{sfx_dir}/{name}.mp3")
    if 0 <= t < D:
        place(sfx, lib[name], t, dbg(db))

RIV = [wt(6, "rivets"), wt(6, "start"), wt(6, "popping"), wt(6, "like"), wt(6, "gunshots")]
fx("whoosh_down", 0.0, -10); fx("boom_low", 0.02, -9)
fx("flash", SF(2), -12); fx("tank_creak", st(2), -14)
for w in ["leaks", "drips", "cups", "home"]:
    fx("drip", wt(3, w) + 0.1, -13)
fx("tank_groan", st(4) - 0.1, -8)
fx("brush", wt(5, "paint"), -12)
for k, t in enumerate(RIV):
    fx("rivet", t - 0.02, -5 + (k == 4) * 2)
fx("flash", RIV[0], -12)
fx("boom_low", SF(7), -6); fx("wave_roar", SF(7) - 0.05, -5)
fx("steel_bend", wt(8, "bends"), -8); fx("horse", wt(8, "horses"), -12)
fx("record_stop", st(9), -6); fx("boing", wt(9, "how") - 0.05, -11)
fx("shimmer_low", st(10) - 0.05, -10)
fx("thermo", SF(11) + 0.3, -12)
fx("fridge", SF(12) + 0.15, -10)
fx("ice_wind", SF(13), -15)
fx("suction", SF(14) + 0.2, -12)
fx("newspaper", wt(15, "company") - 2 / FPS + 22 / FPS, -8)
fx("gavel", wt(16, "court") - 0.03, -6); fx("flash", wt(16, "court"), -14)
fx("summer", SF(17), -15)

# ducking: music -7 dB while the voice speaks (50 ms attack / 300 ms release envelope)
env = np.abs(voice.mean(0))
env = lp(env, 8.0, 1)
env = np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)
duck = dbg(-5.0 * env)
voice_l = integrated(voice)
music *= dbg(voice_l - 9.5 - integrated(music)) * duck[None, :]
sfx *= dbg(voice_l - 7.0 - integrated(sfx)) if np.any(sfx) else 1
mix = voice + music + sfx
g = dbg(-14.0 - integrated(mix))
mix *= g
# look-ahead peak limiter to -1 dBTP (gain computed on 4x oversampled peaks, 5 ms attack, 80 ms release)
ceil = dbg(-1.7)
pk = np.max(np.abs(mix), axis=0)
need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
win = ns(0.005)
gmin = np.array([need[max(0, i - win): i + win + 1].min() for i in range(0, len(need), 64)])
gain = np.interp(np.arange(len(need)), np.arange(0, len(need), 64), gmin)
rel = np.exp(-1 / ns(0.08))
for i in range(1, len(gain)):
    gain[i] = min(gain[i], gain[i - 1] * rel + (1 - rel))
mix *= gain[None, :]
mix[:, -ns(0.15):] *= np.linspace(1, 0, ns(0.15))[None, :]
write_wav(f"{out}/mix.wav", mix)
for name, x in [("voice", voice * g), ("music", music * g), ("sfx", sfx * g)]:
    write_wav(f"{out}/stem_{name}.wav", x)
print(f"mix: {mix.shape[1] / SR:.3f} s | integrated {integrated(mix):.1f} LUFS | true peak {true_peak(mix):.2f} dBTP")
print(f"stems (LUFS): voice {integrated(voice * g):.1f}, music {integrated(music * g):.1f}, sfx {integrated(sfx * g):.1f}")
