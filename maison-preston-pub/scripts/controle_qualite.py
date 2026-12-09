"""Maison Preston — contrôle qualité du rendu final.

1. Format : durée, images, cadence, résolution, piste audio.
2. Son : sonie intégrée, crête vraie, plage de sonie.
3. Proportions : pour plusieurs instants, on retrouve l'image source correspondante et on mesure
   la transformation (OpenCV, ORB + affine) entre la source et le rendu : l'échelle horizontale
   et l'échelle verticale doivent être identiques (rapport X/Y = 1,000 → aucune déformation).
4. Saccades : on cherche les images figées (différence quasi nulle avec la précédente) là où
   l'image doit bouger.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
VIDEO = ROOT / "renders" / "Maison_Preston_ClaudeCode_FINAL.mp4"
A = ROOT / "assets"

# (instant dans le rendu, fichier source, instant dans la source, rôle)
POINTS = [
    (0.40, "Maison_Preston_Assembly.mp4", 4.56, "accroche (plan A)"),
    (6.00, "Maison_Preston_Macro1.mp4", 2.00, "macro (plan B)"),
    (10.60, "Maison_Preston_Hero_4.mp4", 0.60, "rotation, plein cadre (plan D)"),
    (12.00, "Maison_Preston_Hero_4.mp4", 2.00, "rotation, pendant le recul"),
    (13.60, "Maison_Preston_Hero_4.mp4", 3.60, "rotation, sous la signature"),
]


def frame(path, t):
    out = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(path), "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.uint8).reshape(1920, 1080)


def echelles(src, dst):
    orb = cv2.ORB_create(6000)
    k1, d1 = orb.detectAndCompute(src, None)
    k2, d2 = orb.detectAndCompute(dst, None)
    m = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(d1, d2)
    p1 = np.float32([k1[x.queryIdx].pt for x in m])
    p2 = np.float32([k2[x.trainIdx].pt for x in m])
    M, inl = cv2.estimateAffine2D(p1, p2, ransacReprojThreshold=2.0, maxIters=20000, confidence=0.999)
    sx = float(np.hypot(M[0, 0], M[1, 0]))
    sy = float(np.hypot(M[0, 1], M[1, 1]))
    return sx, sy, int(inl.sum()), len(m)


def main():
    probe = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json",
                                       str(VIDEO)], capture_output=True, text=True, check=True).stdout)
    v = next(s for s in probe["streams"] if s["codec_type"] == "video")
    a = [s for s in probe["streams"] if s["codec_type"] == "audio"]
    nb = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
                         "stream=nb_read_frames", "-of", "csv=p=0", str(VIDEO)], capture_output=True, text=True).stdout.strip()
    print("== Format")
    print(f"  vidéo : {v['codec_name']} {v['width']}×{v['height']} {v['r_frame_rate']} i/s, {v['pix_fmt']}, {nb} images")
    print(f"  durée : {float(probe['format']['duration']):.3f} s, taille {int(probe['format']['size']) / 1e6:.1f} Mo")
    for s in a:
        print(f"  audio : {s['codec_name']} {s['sample_rate']} Hz {s.get('channels')} canaux, {int(s.get('bit_rate', 0)) // 1000} kb/s")

    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(VIDEO), "-map", "0:a", "-af", "ebur128=peak=true",
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    summ = r[r.rfind("Summary"):]
    i = re.search(r"I:\s*(-?[\d.]+)", summ).group(1)
    lra = re.search(r"LRA:\s*(-?[\d.]+)", summ).group(1)
    tp = re.search(r"Peak:\s*(-?[\d.]+)", summ).group(1)
    print("== Son")
    print(f"  sonie intégrée {i} LUFS · crête vraie {tp} dBTP · plage {lra} LU")

    print("== Proportions (source → rendu)")
    for t, src, ts, role in POINTS:
        sx, sy, inl, n = echelles(frame(A / src, ts), frame(VIDEO, t))
        print(f"  {t:5.2f} s {role:32s} échelle X {sx:.4f}  Y {sy:.4f}  rapport X/Y {sx / sy:.4f}  ({inl}/{n} points)")

    print("== Saccades (images figées)")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VIDEO), "-vf", "scale=270:480", "-f", "rawvideo",
                          "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, 480, 270).astype(np.float32)
    d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))
    figees = [k + 1 for k in range(len(d)) if (k + 1) / 25 >= 1.3 and d[k] < 0.08]
    print(f"  {len(f)} images analysées, images figées après 1,3 s : {len(figees)} {figees[:20]}")
    print("  mouvement moyen par plan :",
          {nom: round(float(d[int(a0 * 25):int(a1 * 25) - 1].mean()), 2)
           for nom, a0, a1 in [("A", 1.3, 4.0), ("B", 4.6, 7.5), ("C", 8.0, 9.9), ("D", 10.0, 15.0)]})


if __name__ == "__main__":
    if len(sys.argv) > 1:
        VIDEO = Path(sys.argv[1])
    main()
