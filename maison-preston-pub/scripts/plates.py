"""Maison Preston — préparation des plates vidéo (traitement FFmpeg + OpenCV).

- Supprime les images dupliquées laissées par la conversion 24 -> 25 i/s
  et recalcule une cadence régulière (images intermédiaires par flux optique).
- Applique les inversions et rampes de vitesse du storyboard.
- Ajoute un flou de mouvement (moyenne de sous-images) sur les passages rapides,
  et les flous optiques des transitions (flou de zoom, mise au point).
Aucune déformation : seules des mises à l'échelle uniformes sont utilisées.

Usage : python3 scripts/plates.py  (depuis maison-preston-pub/)
"""
import json
import math
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

FPS = 25
W, H = 1080, 1920
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets"
OUT = ROOT / "montage" / "assets" / "plates"
OUT.mkdir(parents=True, exist_ok=True)

# Point du mouvement (rouages) dans la vue éclatée d'Assembly, en pixels source.
ANCHOR = (500.0, 1080.0)
GRID = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))


# ---------------------------------------------------------------- lecture
def read_frames(path):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)


class Source:
    """Clip source dédoublonné, échantillonnable à un temps fractionnaire."""

    def __init__(self, name):
        self.name = name
        frames = read_frames(SRC / f"Maison_Preston_{name}.mp4")
        small = [cv2.resize(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (270, 480)).astype(np.float32) for f in frames]
        d = np.array([0.0] + [np.abs(small[i] - small[i - 1]).mean() for i in range(1, len(small))])
        dups = []
        for i in range(1, len(d) - 1):
            local = np.median(np.r_[d[max(1, i - 4):i], d[i + 2:i + 6]])
            if local > 0.8 and d[i] < 0.65 * local and d[i + 1] > 1.15 * local:
                dups.append(i)
        # Une image dupliquée REMPLACE une image manquante : on la retire et on garde
        # l'horodatage réel des autres, l'image manquante est recalculée par interpolation.
        keep = [i for i in range(len(frames)) if i not in dups]
        self.frames = frames[keep]
        self.times = np.array(keep, dtype=np.float64) / FPS
        self.n = len(self.frames)
        self.span = (len(frames) - 1) / FPS
        self.dups = dups
        self.flows = {}
        self.dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
        print(f"{name}: {len(frames)} images, {len(dups)} images figées recalculées {dups}", flush=True)

    def _flow(self, a, b):
        key = (a, b)
        if key not in self.flows:
            ga = cv2.cvtColor(cv2.resize(self.frames[a], (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
            gb = cv2.cvtColor(cv2.resize(self.frames[b], (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
            f = self.dis.calc(ga, gb, None)
            self.flows[key] = cv2.resize(f, (W, H)) * 2.0
            if len(self.flows) > 24:
                self.flows.pop(next(iter(self.flows)))
        return self.flows[key]

    def sample(self, t):
        """Image au temps t (secondes, référentiel du clip d'origine)."""
        t = float(min(max(float(t), 0.0), self.span))
        a = int(np.searchsorted(self.times, t, side="right") - 1)
        a = min(max(a, 0), self.n - 1)
        w = 0.0 if a >= self.n - 1 else (t - self.times[a]) / (self.times[a + 1] - self.times[a])
        if a >= self.n - 1:
            return self.frames[-1].astype(np.float32)
        if w < 1e-3:
            return self.frames[a].astype(np.float32)
        if w > 1 - 1e-3:
            return self.frames[a + 1].astype(np.float32)
        fab = self._flow(a, a + 1)
        fba = self._flow(a + 1, a)
        w = np.float32(w)
        gx, gy = GRID
        A = cv2.remap(self.frames[a], (gx - w * fab[..., 0]).astype(np.float32), (gy - w * fab[..., 1]).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        B = cv2.remap(self.frames[a + 1], (gx - (1 - w) * fba[..., 0]).astype(np.float32), (gy - (1 - w) * fba[..., 1]).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return (1 - w) * A.astype(np.float32) + w * B.astype(np.float32)

    def sample_blur(self, t, speed):
        """Flou de mouvement d'obturateur 180° : moyenne de sous-images si le plan va vite."""
        shutter = 0.5 * abs(speed) / FPS
        k = int(np.clip(math.ceil(abs(speed) * 1.6), 1, 6)) if abs(speed) > 1.15 else 1
        if k == 1:
            return self.sample(t)
        ts = t + (np.arange(k) / (k - 1) - 0.5) * shutter * np.sign(speed)
        return np.mean([self.sample(x) for x in ts], axis=0)


# ---------------------------------------------------------------- effets optiques
def zoom_blur(img, strength, center=ANCHOR, k=9):
    if strength <= 0.002:
        return img
    acc = np.zeros_like(img, dtype=np.float32)
    cx, cy = center
    for i in range(k):
        s = 1.0 + strength * i / (k - 1)
        M = np.float32([[s, 0, cx - s * cx], [0, s, cy - s * cy]])
        acc += cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return acc / k


def defocus(img, sigma):
    if sigma <= 0.15:
        return img
    return cv2.GaussianBlur(img, (0, 0), sigma)


def smoothstep(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * (3 - 2 * u)


def bezier_ease(x1, y1, x2, y2):
    """Courbe d'accélération type CSS cubic-bezier, résolue numériquement."""
    ts = np.linspace(0, 1, 2001)
    bx = 3 * (1 - ts) ** 2 * ts * x1 + 3 * (1 - ts) * ts ** 2 * x2 + ts ** 3
    by = 3 * (1 - ts) ** 2 * ts * y1 + 3 * (1 - ts) * ts ** 2 * y2 + ts ** 3
    return lambda u: float(np.interp(min(max(u, 0.0), 1.0), bx, by))


# ---------------------------------------------------------------- écriture
def write_plate(name, frames_iter, nframes):
    path = OUT / f"{name}.mp4"
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "12", "-g", "1", "-pix_fmt", "yuv420p",
           "-movflags", "+faststart", str(path)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i, f in enumerate(frames_iter):
        p.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
        if i % 20 == 0:
            print(f"  {name}: {i + 1}/{nframes}", flush=True)
    p.stdin.close()
    p.wait()
    print(f"-> {path.relative_to(ROOT)}", flush=True)


def speed_of(fn, T, h=0.5 / FPS):
    return (fn(T + h) - fn(T - h)) / (2 * h)


# ---------------------------------------------------------------- version 2 (corrections client)
# Ouverture plus nerveuse, macro raccourcie (2,6 s), réassemblage plus posé,
# étoile lumineuse de Hero_4 atténuée. La rotation finale reste à vitesse d'origine.

# Plate A : accroche + désassemblage + entrée de plongée (0,00 -> 4,00 s)
#   0,00-0,28 : montre assemblée (miniature) ; 0,28-3,60 : désassemblage, départ à ~3x puis
#   décélération jusqu'au ralenti sur la vue éclatée ; 3,60-4,00 : plongée.
def _table_a():
    T = np.arange(0.0, 3.6005, 0.0005)
    u = np.clip((T - 0.28) / 0.12, 0, 1)
    r = u * u * (3 - 2 * u) * (0.10 + 0.90 * np.exp(-np.clip(T - 0.40, 0, None) / 0.85))
    v = r * (3.65 / np.trapezoid(r, T))
    s = 3.95 - np.concatenate([[0.0], np.cumsum((v[1:] + v[:-1]) / 2 * 0.0005)])
    return T, s


TA, SA = _table_a()


def map_a(T):
    if T < 0.28:
        return 4.40 - (T / 0.28) * 0.45
    if T < 3.60:
        return float(np.interp(T, TA, SA))
    return 0.30 - 0.30 * (T - 3.60) / 0.40


def plate_a(src):
    for f in range(0, 100):
        T = f / FPS
        img = src.sample_blur(map_a(T), speed_of(map_a, T))
        if T >= 3.72:  # flou de zoom croissant vers le mouvement
            img = zoom_blur(img, 0.10 * smoothstep((T - 3.72) / 0.28))
        yield img


# Plate B : macro (3,76 -> 6,84 s), plein écran de 4,00 à 6,60 s (2,6 s au lieu de 3,2 s)
def plate_b(src):
    for f in range(94, 171):
        T = f / FPS
        img = src.sample(0.40 + (T - 4.00))
        sigma = 9.0 * (1 - smoothstep((T - 3.76) / 0.60)) + 8.0 * smoothstep((T - 6.55) / 0.29)
        img = defocus(img, sigma)
        zb = 0.07 * (1 - smoothstep((T - 3.76) / 0.30)) + 0.05 * smoothstep((T - 6.60) / 0.24)
        img = zoom_blur(img, zb, center=(W / 2, H / 2))
        yield img


# Plate C : retour sur la vue éclatée + réassemblage (6,60 -> 10,00 s), verre posé à 9,84 s.
# Courbe qui accélère jusqu'au verrouillage : les pièces convergent de plus en plus vite et le
# verre se pose net (vitesse ~2,5x à l'arrivée), pile sur le « clac » du son.
EASE_C = bezier_ease(0.50, 0.05, 0.85, 0.70)


def map_c(T):
    if T < 7.00:
        return 0.30
    if T < 9.84:
        return 0.30 + (3.90 - 0.30) * EASE_C((T - 7.00) / 2.84)
    return 3.90 + 0.08 * (T - 9.84) / 0.16


def plate_c(src):
    for f in range(165, 250):
        T = f / FPS
        img = src.sample_blur(map_c(T), speed_of(map_c, T))
        if T < 6.96:
            img = zoom_blur(img, 0.10 * (1 - smoothstep((T - 6.60) / 0.36)))
        yield img


# Plate D : rotation finale, vitesse d'origine (10,00 -> 15,00 s).
# L'éclat en étoile du rendu CGI (coin de la lunette, images 4 à 19) est atténué de 80 % :
# on reconstruit l'image « sans étoile » par interpolation entre les images 3 et 20,
# puis on retire 80 % de la lumière en excès, uniquement autour de l'étoile.
STAR_C, STAR_R0, STAR_R1, STAR_ALPHA = (270.0, 724.0), 190.0, 290.0, 0.80


def plate_d(src):
    a, b = 3, 20
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    ga = cv2.cvtColor(cv2.resize(src.frames[a], (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
    gb = cv2.cvtColor(cv2.resize(src.frames[b], (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
    fab = cv2.resize(dis.calc(ga, gb, None), (W, H)) * 2.0
    fba = cv2.resize(dis.calc(gb, ga, None), (W, H)) * 2.0
    gx, gy = GRID
    r = np.hypot(gx - STAR_C[0], gy - STAR_C[1])
    mask = (1 - smoothstep_arr((r - STAR_R0) / (STAR_R1 - STAR_R0)))[..., None]
    for f in range(250, 375):
        k = f - 250
        img = src.sample(k / FPS)
        if a < k < b:
            w = np.float32((k - a) / (b - a))
            A = cv2.remap(src.frames[a], (gx - w * fab[..., 0]).astype(np.float32), (gy - w * fab[..., 1]).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            B = cv2.remap(src.frames[b], (gx - (1 - w) * fba[..., 0]).astype(np.float32), (gy - (1 - w) * fba[..., 1]).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            clean = (1 - w) * A.astype(np.float32) + w * B.astype(np.float32)
            diff = img - clean
            # Sur le fond noir : les rayons fins sont retirés finement (l'image propre y est noire).
            # Sur le métal : seul le halo diffus est retiré (différence très floutée), pour ne pas
            # créer de fantômes sur les arêtes qui ont bougé entre les images 3 et 20.
            lum = cv2.GaussianBlur(cv2.cvtColor(np.clip(clean, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 6)
            wb = (1 - smoothstep_arr((lum - 12.0) / 30.0))[..., None]
            fine = cv2.GaussianBlur(np.clip(diff, 0, None), (0, 0), 1.2)
            soft = np.clip(cv2.GaussianBlur(diff, (0, 0), 14), 0, None)
            excess = wb * fine + (1 - wb) * soft
            img = img - STAR_ALPHA * mask * excess
        yield img


def smoothstep_arr(u):
    u = np.clip(u, 0.0, 1.0)
    return u * u * (3 - 2 * u)


if __name__ == "__main__":
    which = sys.argv[1:] or ["a", "b", "c", "d"]
    report = {}
    if {"a", "c"} & set(which):
        asm = Source("Assembly")
        report["Assembly"] = asm.dups
        if "a" in which:
            write_plate("plateA_accroche_desassemblage", plate_a(asm), 100)
        if "c" in which:
            write_plate("plateC_reassemblage", plate_c(asm), 85)
        del asm
    if "b" in which:
        mac = Source("Macro1")
        report["Macro1"] = mac.dups
        write_plate("plateB_macro", plate_b(mac), 77)
        del mac
    if "d" in which:
        hero = Source("Hero_4")
        report["Hero_4"] = hero.dups
        write_plate("plateD_rotation", plate_d(hero), 125)
    (OUT / "doublons.json").write_text(json.dumps(report, indent=1))
