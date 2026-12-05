# usage : python3 scripts/sheet.py <dossier> <sortie.jpg> [colonnes] [pas]  — planche-contact numérotée
import sys, os, re
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 10; step = int(sys.argv[4]) if len(sys.argv) > 4 else 25
fs = sorted(os.listdir(d), key=lambda x: int(re.findall(r"\d+", x)[-1]))
ims = [Image.open(os.path.join(d, f)) for f in fs]
w, h = ims[0].size; tw = 200; th = int(h * tw / w)
rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * tw, rows * (th + 18)), "white"); D = ImageDraw.Draw(S)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * tw, (i // cols) * (th + 18)
    S.paste(im.resize((tw, th)), (x, y + 18)); D.text((x + 4, y + 3), f"f{int(re.findall(r'\d+', f)[-1]) * step}", fill="black")
S.save(out, quality=85)
