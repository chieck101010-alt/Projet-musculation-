# Resserre la voix : raccourcit les silences entre les phrases, puis accélère légèrement l'ensemble (ffmpeg atempo).
# Les temps des mots suivent les mêmes opérations, pour que le montage reste calé mot à mot.
# usage : python3 resserrer.py voix.mp3 mots.json sortie.wav mots_sortie.json [--duree_cible S]
import json, subprocess, sys, re
import numpy as np

src, words_p, out_wav, out_words = sys.argv[1:5]
cible = float(sys.argv[sys.argv.index("--duree_cible") + 1]) if "--duree_cible" in sys.argv else 45.0
SR = 48000
FIN_PHRASE, VIRGULE = 0.30, 0.18  # silences gardés après . ? ! » … et après , :
XF = int(0.010 * SR)              # fondu de 10 ms à chaque coupe

a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                 capture_output=True, check=True).stdout, np.float32).copy()
w = json.load(open(words_p, encoding="utf-8"))

# 1) couper le milieu des silences trop longs
pieces, shifts, pos = [], [], 0  # shifts : (temps source à partir duquel on retire, durée retirée)
for i in range(len(w) - 1):
    e, s = w[i]["e"], w[i + 1]["s"]
    g = s - e
    keep = FIN_PHRASE if re.search(r"[.?!»…]$", w[i]["w"]) else VIRGULE
    if g <= keep + 0.03:
        continue
    cut_a = int((e + keep / 2) * SR)       # on garde keep/2 après le mot…
    cut_b = int((s - keep / 2) * SR)       # …et keep/2 avant le suivant
    # vérifier que la partie retirée est bien du silence
    rms = np.sqrt((a[cut_a:cut_b] ** 2).mean()) if cut_b > cut_a else 0
    if rms > 0.02:
        print(f"  attention : bruit dans la pause « {w[i]['w']} | {w[i+1]['w']} » (rms {rms:.3f}), pause gardée")
        continue
    pieces.append(a[pos:cut_a + XF].copy())
    pos = cut_b - XF
    shifts.append((e + keep / 2, (cut_b - cut_a) / SR))
pieces.append(a[pos:].copy())
out = pieces[0]
for p in pieces[1:]:
    ramp = np.linspace(1, 0, 2 * XF)
    head, tail = out[-2 * XF:], p[:2 * XF]
    out = np.concatenate([out[:-2 * XF], head * ramp + tail * (1 - ramp), p[2 * XF:]])
removed = sum(d for _, d in shifts)

def remap(t):
    return t - sum(d for t0, d in shifts if t >= t0)

# 2) accélération douce pour atteindre la durée cible (la voix finit 0,1 s après le dernier mot)
fin = remap(w[-1]["e"]) + 0.10
out = out[:int(fin * SR)]
F = max(1.0, fin / cible)
tmp = out_wav + ".tmp.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", tmp],
               input=out.astype(np.float32).tobytes(), check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"atempo={F:.4f}", "-ar", str(SR), "-c:a", "pcm_s16le", out_wav], check=True)
subprocess.run(["rm", "-f", tmp])
nw = [{"w": x["w"], "s": round(remap(x["s"]) / F, 3), "e": round(remap(x["e"]) / F, 3)} for x in w]
json.dump(nw, open(out_words, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out_wav],
                           capture_output=True, text=True).stdout)
print(f"silences retirés {removed:.2f} s ({len(shifts)} coupes) ; accélération x{F:.3f} ; durée {dur:.2f} s ; "
      f"débit {len(w)/dur:.2f} mots/s")
