"""Original minimal pizzicato score for "The Molasses Wave" (60.000 s, 48 kHz stereo), synthesized with the skill's
instruments: a sneaky D-minor tiptoe ostinato (noon), urgency with timpani on the rivets and the wave, a dead stop on
"But wait.", a slow cold night section with music-box twinkles from "You see,", a comic sting on the anarchists, and a
warm D-major payoff whose last pluck lands on "sweet". Writes music.wav (bed level, mixed later under the voice)."""
import json, sys
import numpy as np
sys.path.insert(0, ".")
from dsp import SR, ns, rng, pan, place, fades, make_ir, convolve_st, write_wav, lp, hp, modal, tt
import instruments as I

D = 60.0
OUT = np.zeros((2, ns(D) + SR))
W = json.load(open(sys.argv[1]))["words"]
S = json.load(open(sys.argv[2]))
st = lambda n: S[n - 1]["start"]
r = rng(42)
BPM = 112.0
BEAT = 60.0 / BPM
m2f = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def pz(t, m, vel=0.6, p=0.0, dur=0.9, bright=0.45):
    if 0 <= t < D:
        place(OUT, pan(I.pluck(m2f(m), vel, r, dur, bright), p), t)


def wood(t, vel=0.35, p=0.3):
    if 0 <= t < D:
        y = modal(0.12, [(1850, 1.0, 0.018), (2900, 0.4, 0.01), (5200, 0.15, 0.005)], r)
        place(OUT, pan(fades(y * vel, 0.0003, 0.01), p), t)


def timp(t, m, vel=0.7):
    if 0 <= t < D:
        place(OUT, pan(I.timpani(m2f(m), vel, r), -0.1), t)


def bell(t, m, vel=0.35, p=0.2):
    if 0 <= t < D:
        place(OUT, pan(I.musicbox(m2f(m), vel, r), p), t)


# ---------------- A: noon tiptoe (0 -> rivets) ----------------
T_RIV = st(6)
motifs = [[62, None, 65, 69, 67, 65, 64, None], [62, None, 65, 69, 70, 69, 67, None], [64, None, 67, 70, 69, 67, 65, 64], [62, None, 61, 62, 65, None, 64, None]]
bass = [38, 45, 38, 45, 41, 45, 40, 45]
t, bar = 0.05, 0
while t < T_RIV - 0.05:
    for b in range(4):
        tb = t + b * BEAT
        if tb >= T_RIV:
            break
        pz(tb, bass[(bar * 4 + b) % 8 if b % 2 == 0 else (bar * 4 + b) % 8] - (0 if b % 2 == 0 else 0), 0.55, -0.35, 1.1, 0.35)
        wood(tb + BEAT / 2, 0.22 + 0.06 * (bar % 2))
    mot = motifs[bar % 4]
    for k, m in enumerate(mot):
        tk = t + k * BEAT / 2
        if m is not None and tk < T_RIV and (bar >= 1 or k < 4):
            pz(tk, m, 0.42 + 0.08 * (bar >= 4), 0.35, 0.7, 0.55)
    if bar >= 4:  # second voice a third below, every other note
        for k, m in enumerate(mot):
            if m is not None and k % 2 == 0 and t + k * BEAT / 2 < T_RIV:
                pz(t + k * BEAT / 2, m - 3, 0.28, -0.2, 0.6, 0.5)
    t += 4 * BEAT
    bar += 1

# ---------------- B: rivets + wave (urgency) -> "But wait." ----------------
T_WAIT = st(9)
riv = [w["start"] for w in W if w["start"] >= T_RIV and w["start"] < st(7)]
t = T_RIV
step = BEAT / 4
i = 0
pitches = [57, 57, 58, 57]
while t < T_WAIT - 0.05:
    climb = int((t - T_RIV) / (2 * BEAT))
    pz(t, pitches[i % 4] + climb % 6, 0.32 + 0.1 * (i % 4 == 0), 0.3 if i % 2 else -0.3, 0.35, 0.65)
    if i % 4 == 0:
        pz(t, 38 + climb % 6, 0.55, -0.4, 0.6, 0.3)
    t += step
    i += 1
for k, w in enumerate(riv[:6]):
    timp(w, 38 + (k % 3) * 2, 0.45 + 0.08 * k)
T_WAVE = st(7)
timp(T_WAVE, 33, 1.0)
timp(T_WAVE + BEAT, 33, 0.8)
place(OUT, pan(I.cymbal(0.55, r, 2.6), 0.2), T_WAVE + 0.02)

# ---------------- dead stop: "But wait." (silence) + one comic pluck on "How" ----------------
OUT[:, ns(T_WAIT): ns(T_WAIT) + ns(0.5)] *= np.linspace(1, 0, ns(0.5))[None, :]
OUT[:, ns(T_WAIT) + ns(0.5): ns(st(10))] = 0
pz(st(9) + 0.62, 50, 0.6, 0.0, 1.2, 0.4)

# ---------------- C: night ("You see,") -> payoff ----------------
T_YOU, T_END = st(10), st(17)
place(OUT, I.pad([m2f(50), m2f(57), m2f(62)], T_END - T_YOU - 0.4, 0.12, r, att=1.5, rel=0.6, warm=600), T_YOU)
night = [62, 65, 69, 65, 64, 60, 62, None]
t, n = T_YOU + 0.05, 0
while t < T_END - 0.1:
    m = night[n % 8]
    if m is not None:
        pz(t, m - 12, 0.4, -0.25 + 0.5 * ((n % 3) / 2), 1.2, 0.3)
    if n % 8 == 0:
        pz(t, 38, 0.5, -0.4, 1.6, 0.25)
    if n % 6 == 3:
        bell(t + 0.05, 86 - (n % 4) * 3, 0.22, 0.4)
    t += BEAT
    n += 1
T_ANA = st(15)
timp(T_ANA, 36, 0.55)
pz(T_ANA + 0.25, 49, 0.55, 0.0, 0.8, 0.4)
pz(T_ANA + 0.5, 48, 0.55, 0.0, 1.0, 0.4)

# ---------------- D: summer payoff, D major, last pluck on "sweet" ----------------
T_SWEET = [w["start"] for w in W][-1]
OUT[:, ns(T_END - 0.1):] *= 0.0
up = [62, 66, 69, 74, 69, 66, 69, 74, 78]
k = 0
t = T_END
while t < T_SWEET - BEAT / 2:
    pz(t, up[k % len(up)], 0.4, 0.3 * ((k % 2) * 2 - 1), 0.8, 0.6)
    if k % 2 == 0:
        pz(t, 50 if k % 4 == 0 else 57, 0.45, -0.35, 1.0, 0.35)
    if k % 3 == 1:
        place(OUT, pan(I.glock(m2f(86 + (k % 2) * 2), 0.18, r), 0.4), t)
    t += BEAT / 2
    k += 1
for m, p in [(50, -0.4), (57, -0.1), (62, 0.1), (66, 0.3), (74, 0.4)]:
    pz(T_SWEET, m, 0.5, p, 2.2, 0.5)
place(OUT, pan(I.glock(m2f(86), 0.3, r, 2.4), 0.3), T_SWEET)

# room + trim to exactly 60.000 s
ir = make_ir(1.1, 7, pre=0.01, hf=0.6)
wet = convolve_st(OUT, ir)[:, : OUT.shape[1]]
mix = OUT + 0.22 * wet
mix = mix[:, : ns(D)]
mix[:, -ns(0.4):] *= np.linspace(1, 0, ns(0.4))[None, :]
mix /= max(1e-9, np.max(np.abs(mix))) / 0.8
write_wav(sys.argv[3], mix)
print("music:", mix.shape[1] / SR, "s")
