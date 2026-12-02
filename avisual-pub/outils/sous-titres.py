"""Génère compositions/captions.html à partir de outils/sous-titres.json
(groupes courts de 2 à 4 mots : texte, début, fin en secondes du film)."""
import json, html, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
groups = json.loads((root / "outils" / "sous-titres.json").read_text())
items, anims = [], []
for i, g in enumerate(groups, 1):
    s, e = round(g["start"], 3), round(g["end"], 3)
    items.append(f'    <div id="cap-{i}" class="cap clip" data-start="{s}" data-duration="{round(e - s, 3)}"><span class="pill" id="cap-{i}-p">{html.escape(g["text"])}</span></div>')
    anims.append(f'    tl.fromTo("#cap-{i}-p", {{ opacity: 0, y: 10 }}, {{ opacity: 1, y: 0, duration: 0.12, ease: "power2.out" }}, {s});')
    anims.append(f'    tl.to("#cap-{i}-p", {{ opacity: 0, duration: 0.1, ease: "power2.in" }}, {round(e - 0.1, 3)});')
out = f'''<template>
  <style>
    @font-face {{ font-family: "Geist"; font-style: normal; font-weight: 100 900; font-display: block;
      src: url("assets/fonts/geist-latin-wght-normal.woff2") format("woff2"); }}
    #root {{ position: absolute; inset: 0; font-family: "Geist", sans-serif; -webkit-font-smoothing: antialiased; }}
    /* sous-titres courts : pastille blanche du site, centrée, en bas de la zone sûre TikTok + Reels (largeur max 470 px -> x <= 780) */
    .cap {{ position: absolute; left: 0; top: 1164px; width: 1080px; text-align: center; overflow: visible; }}
    .pill {{ display: inline-block; padding: 12px 26px 14px; border-radius: 40px; background: #ffffff; color: #18181b;
      font-size: 46px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.1; white-space: nowrap;
      box-shadow: 0 0 0 1.5px rgba(0,0,0,.08), 0 16px 36px -18px rgba(0,0,0,.45); }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
{chr(10).join(items)}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{chr(10).join(anims)}
    window.__timelines["captions"] = tl;
  </script>
</template>
'''
(root / "compositions" / "captions.html").write_text(out)
print(len(groups), "groupes de sous-titres")
