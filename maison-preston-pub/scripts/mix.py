"""Maison Preston — mixage et mastering de la bande-son (FFmpeg).

Chaque bruitage est placé pour que sa crête tombe une image (40 ms) après l'action
à l'écran. Musique : ElevenLabs Music (proposition 3), automation de volume pour
porter l'intro feutrée puis laisser la montée naturelle. Mastering : passe-haut,
compression douce, limiteur de crêtes, loudnorm deux passes linéaire (-14 LUFS, crête vraie -1,5 dBTP).
"""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SFX = ROOT / "audio" / "sfx"
MUS = ROOT / "audio" / "musique"
OUT_DIR = ROOT / "montage" / "assets" / "audio"
OUT_DIR.mkdir(parents=True, exist_ok=True)
PREMIX = ROOT / "audio" / "premix.wav"
OUT = OUT_DIR / "maison_preston_mix.wav"
DUR = 15.0

# (fichier, début dans la vidéo en s, gain dB, [début, fin] dans le fichier ou None, fondu de sortie s)
PISTES = [
    # v2 : chaque attaque est calée sur l'événement mesuré dans l'image (flux d'images, voir controle_qualite.py)
    ("tick_open_2.mp3", 0.00, -3, (0.19, 0.50), 0.05),   # tic d'ouverture, attaque 0,03 s (1re image)
    ("glint_1.mp3", 0.00, -14, (0.07, 2.00), 0.3),       # ting du reflet atténué, crête 0,34 s (passage sur la lunette)
    ("unlock_2.mp3", 0.29, -8, None, 0.2),                # déclic, attaque 0,37 s = verre qui décolle (mouvement dès 0,36 s)
    ("parts_1.mp3", 0.36, -2, None, 0.3),                 # pièces qui se séparent, attaques 0,74 et 1,02 s (pic de mouvement 0,72-0,90 s)
    ("whoosh_in_1.mp3", 3.65, -9, None, 0.1),             # plongée, crête 3,84 s (pic de mouvement 3,84 s)
    ("balance_1.mp3", 3.90, -4, (0.0, 2.75), 0.25),       # tic-tac du balancier (macro 3,76-6,84 s)
    ("gears_1.mp3", 3.95, -12, (0.0, 2.65), 0.25),        # rouages
    ("whoosh_out_1.mp3", 6.44, -10, None, 0.1),           # remontée, crête 6,84 s (pic de mouvement 6,84 s)
    ("reassembly_2.mp3", 7.25, -2, None, 0.15),           # cascade de réassemblage, cliquetis 7,42-9,43 s (convergence)
    ("lock_2.mp3", 9.26, -6, None, 0.1),                  # clac (corps), crête 9,88 s
    ("lock_1.mp3", 9.81, 0, None, 0.1),                   # clac (attaque) 9,88 s = verre posé (arrêt net 9,84-9,88 s)
    ("impact_1.mp3", 9.97, -12, None, 0.6),               # impact grave du raccord, crête 10,05 s
    ("rotation_1.mp3", 10.30, 2, None, 0.6),              # frottement métallique discret (rotation + montée caméra)
    ("logo_2.mp3", 12.30, -6, None, 0.2),                 # signature : impact feutré 12,34 s (couronne à 12,30 s)
    ("logo_1.mp3", 12.32, -8, None, 0.5),                 # signature : carillon métallique
    ("glint_2.mp3", 12.64, -12, None, 0.3),               # reflet au centre de la couronne, crête 12,97 s
]
MUSIQUE = ("musique_3.mp3", 0.40)  # décalée : sommet vers 11,4–11,9 s, résolution sous le logo


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, check=True)


def premix():
    inputs, chains, labels = [], [], []
    for i, (f, start, gain, cut, fade) in enumerate(PISTES):
        inputs += ["-i", str(SFX / f)]
        c = f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo"
        if cut:
            c += f",atrim={cut[0]}:{cut[1]},asetpts=PTS-STARTPTS"
            length = cut[1] - cut[0]
            c += f",afade=t=out:st={max(0.0, length - fade):.3f}:d={fade}"
        c += f",volume={gain}dB,adelay={int(start * 1000)}|{int(start * 1000)}[s{i}]"
        chains.append(c)
        labels.append(f"[s{i}]")
    m = len(PISTES)
    inputs += ["-i", str(MUS / MUSIQUE[0])]
    d = int(MUSIQUE[1] * 1000)
    # Automation de volume (dB) : +8 dB sur l'intro très feutrée, ramené à 0 dB vers 10,5 s
    # (montée plus nette jusqu'au raccord et à la signature)
    gexpr = "8-4*min(max((t-3)/5,0),1)-4*min(max((t-8)/2.5,0),1)"
    chains.append(
        f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={d}|{d},"
        f"volume=eval=frame:volume='pow(10,({gexpr})/20)'[mus]"
    )
    labels.append("[mus]")
    chains.append(
        f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0,"
        f"atrim=0:{DUR},highpass=f=28,"
        f"acompressor=threshold=-20dB:ratio=2:attack=15:release=220:makeup=1,"
        # limiteur de crêtes transparent (-10,5 dBFS) : permet au loudnorm de rester linéaire
        f"alimiter=limit=0.30:attack=3:release=60:level=0,"
        f"afade=t=out:st={DUR - 0.45}:d=0.45[out]"
    )
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(chains), "-map", "[out]",
         "-ar", "48000", "-c:a", "pcm_s24le", str(PREMIX)])


def master():
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(PREMIX), "-af",
                        "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    meas = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S).group(0))
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}:"
          f"measured_LRA={meas['input_lra']}:measured_thresh={meas['input_thresh']}:"
          f"offset={meas['target_offset']}:linear=true,aresample=48000")
    run(["ffmpeg", "-v", "error", "-y", "-i", str(PREMIX), "-af", af, "-t", str(DUR), "-ar", "48000",
         "-c:a", "pcm_s24le", str(OUT)])
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(OUT), "-af", "ebur128=peak=true",
                        "-f", "null", "-"], capture_output=True, text=True)
    summ = r.stderr[r.stderr.rfind("Summary"):]
    print("mesure avant mastering :", {k: meas[k] for k in ("input_i", "input_tp", "input_lra")})
    print(re.sub(r"\s+", " ", summ))


if __name__ == "__main__":
    premix()
    master()
    print("->", OUT.relative_to(ROOT))
