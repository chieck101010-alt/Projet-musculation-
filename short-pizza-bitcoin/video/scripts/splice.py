# Remplace des images de out/pizza_video_base.mp4 par celles des morceaux out/patch/p_A_B.mp4, par numéro d'image.
# usage : python3 scripts/splice.py   -> out/pizza_video.mp4
import glob, re, subprocess
W, H = 1080, 1920
N = W * H * 3
def reader(path):
    return subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, bufsize=N * 2)
patches = {}
for p in glob.glob("out/patch/p_*.mp4"):
    a, b = map(int, re.findall(r"p_(\d+)_(\d+)", p)[0]); patches[a] = (b, p)
base = reader("out/pizza_video_base.mp4")
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-pix_fmt", "yuvj420p", "out/pizza_video.mp4"], stdin=subprocess.PIPE)
f, swapped, cur = 0, 0, None
while True:
    fr = base.stdout.read(N)
    if len(fr) < N: break
    if f in patches: cur = (patches[f][0], reader(patches[f][1]))
    if cur:
        pf = cur[1].stdout.read(N)
        assert len(pf) == N, f"morceau trop court à l'image {f}"
        fr = pf; swapped += 1
        if f == cur[0]: cur[1].wait(); cur = None
    enc.stdin.write(fr); f += 1
enc.stdin.close(); enc.wait(); base.wait()
print(f"{f} images, {swapped} remplacées")
