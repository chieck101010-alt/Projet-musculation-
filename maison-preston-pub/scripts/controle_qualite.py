"""Maison Preston — contrôle qualité du rendu final.

1. Format : durée, images, cadence, résolution, piste audio.
2. Son : sonie intégrée, crête vraie, plage de sonie.
3. Proportions : pour plusieurs instants, on retrouve l'image source correspondante et on mesure
   la transformation (OpenCV, ORB + affine) entre la source et le rendu : l'échelle horizontale
   et l'échelle verticale doivent être identiques (rapport X/Y = 1,000 → aucune déformation).
4. Saccades : on cherche les images figées (différence quasi nulle avec la précédente) là où
   l'image doit bouger.
5. Synchronisation : pour chaque événement visuel mesuré dans les plates (mouvement image par
   image) ou dans le rendu (apparition de la couronne), on cherche l'attaque du son dans la piste
   du MP4 et on mesure le décalage. Tolérance de diffusion (UIT-R BT.1359) : son au plus 45 ms
   en avance et 125 ms en retard.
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
    (0.20, "Maison_Preston_Assembly.mp4", 4.56, "accroche, poussée caméra (plan A)"),
    (5.00, "Maison_Preston_Macro1.mp4", 1.40, "macro (plan B)"),
    (10.90, "Maison_Preston_Hero_4.mp4", 0.90, "rotation, plein cadre (plan D)"),
    (12.00, "Maison_Preston_Hero_4.mp4", 2.00, "rotation, pendant la montée"),
    (13.60, "Maison_Preston_Hero_4.mp4", 3.60, "rotation, cadrage final"),
    (14.80, "Maison_Preston_Hero_4.mp4", 4.80, "rotation, dernière seconde"),
]
PLATES = ROOT / "montage" / "assets" / "plates"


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
    figees = [k + 1 for k in range(len(d)) if d[k] < 0.08]
    print(f"  {len(f)} images analysées, images figées : {len(figees)} {figees[:20]}")
    print("  mouvement moyen par plan :",
          {nom: round(float(d[int(a0 * 25):int(a1 * 25) - 1].mean()), 2)
           for nom, a0, a1 in [("A", 0.4, 3.6), ("B", 4.0, 6.6), ("C", 7.0, 9.8), ("D", 10.0, 15.0)]})


def mouvement(path, t0):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", "scale=270:480", "-f", "rawvideo",
                          "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, 480, 270).astype(np.float32)
    d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))
    t = t0 + (np.arange(len(d)) + 1) / 25
    return t, d


def evenements_visuels():
    """(nom, instant visuel, son attendu, méthode de mesure du son)."""
    ta, da = mouvement(PLATES / "plateA_accroche_desassemblage.mp4", 0.0)
    tc, dc = mouvement(PLATES / "plateC_reassemblage.mp4", 6.6)
    tr, dr = mouvement(VIDEO, 0.0)  # rendu complet : mouvements de caméra et transitions compris
    ev = []
    m = (ta > 0.28) & (da > 1.5)
    ev.append(("le verre décolle (début du désassemblage)", float(ta[m][0]) - 0.04, "déclic", "attaque aigus"))
    w = (ta >= 0.4) & (ta <= 1.6)
    ev.append(("pic de séparation des pièces", float(ta[w][np.argmax(da[w])]), "pièces", "attaque"))
    w = (tr >= 3.5) & (tr <= 4.2)
    ev.append(("plongée dans le mouvement (pic)", float(tr[w][np.argmax(dr[w])]), "souffle", "crête médiums"))
    w = (tr >= 6.4) & (tr <= 7.1)
    ev.append(("remontée hors de la macro (pic)", float(tr[w][np.argmax(dr[w])]), "souffle", "crête médiums"))
    w = (tc > 9.5) & (dc < 1.0)
    ev.append(("le verre se pose (arrêt net)", float(tc[w][0]) - 0.04, "clac", "attaque aigus"))
    ev.append(("raccord sur la rotation finale", 10.0, "impact", "attaque graves"))
    # couronne : 1re image où sa zone s'éclaire nettement, après le passage du bracelet (montée caméra)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", "11.9", "-t", "1.0", "-i", str(VIDEO), "-vf",
                          "crop=260:256:410:1335,scale=52:51", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True, check=True).stdout
    c = np.frombuffer(raw, np.uint8).reshape(-1, 51, 52).astype(np.float32).mean(axis=(1, 2))
    k0 = int(np.argmin(c))
    k = k0 + int(np.argmax((c[k0:] - c[k0]) > 4.0))
    ev.append(("apparition de la couronne", 11.9 + k / 25, "signature", "attaque"))
    return ev


def enveloppe(filtre):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VIDEO), "-map", "0:a", "-af", filtre or "anull", "-ac", "1",
                          "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    hop = 80  # 5 ms
    db = 20 * np.log10(np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, "same")[::hop] + 1e-12))
    return np.arange(len(db)) * hop / 16000, db


def synchro():
    env = {
        "attaque": enveloppe(None),
        "attaque aigus": enveloppe("highpass=f=3000,highpass=f=3000"),
        "crête médiums": enveloppe("bandpass=f=900:width_type=o:w=2.5"),
        "attaque graves": enveloppe("lowpass=f=150,lowpass=f=150"),
    }
    print("== Synchronisation son / image (décalage = son - image ; tolérance -45 / +125 ms, UIT-R BT.1359)")
    ok = True
    for nom, tv, son, methode in evenements_visuels():
        t, db = env[methode]
        if methode.startswith("crête"):
            w = (t >= tv - 0.15) & (t <= tv + 0.20)
            i = np.argmax(np.where(w, db, -1e9))
        else:  # attaque = plus forte montée d'énergie sur 15 ms
            w = (t >= tv - 0.10) & (t <= tv + 0.16)
            flux = np.convolve(np.r_[0, np.diff(db)], np.ones(3), "same")
            i = np.argmax(np.where(w, flux, -1e9))
        off = t[i] - tv
        bon = -0.045 <= off <= 0.125
        ok &= bon
        print(f"  {tv:6.2f} s  {nom:42s} « {son} » ({methode}) à {t[i]:6.3f} s  {off * 1000:+5.0f} ms  {'OK' if bon else 'HORS TOLÉRANCE'}")
    print("  synchronisation :", "conforme" if ok else "à reprendre")


if __name__ == "__main__":
    if len(sys.argv) > 1 and not sys.argv[1].startswith("--"):
        VIDEO = Path(sys.argv[1])
    if "--synchro" not in sys.argv:
        main()
    synchro()
