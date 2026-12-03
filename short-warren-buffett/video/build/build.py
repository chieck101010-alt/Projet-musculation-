# Génère le short « Warren Buffett » (HyperFrames) à partir des temps des mots de la voix off.
# Chaque scène démarre sur un mot repère : changer de voix = relancer ce script avec le nouveau words.json.
# usage (depuis short-warren-buffett/video) : python3 build/build.py ../voice/words.json [voix.wav]
import json, os, re, sys, subprocess
sys.path.insert(0, os.path.dirname(__file__))
from chars import buffett, kid, boil_tl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORDS = json.load(open(sys.argv[1], encoding="utf-8"))
VOICE = sys.argv[2] if len(sys.argv) > 2 else None
OFF = 0.2  # la voix démarre à 0,2 s : l'image 0 montre déjà l'accroche
W, H = 1080, 1920
NAVY, CREAM, GREEN, YEL, RED, INK = "#0E1A2B", "#F3EBDD", "#2E7D4F", "#FFD23F", "#D7263D", "#0b0f1a"

# ---------- temps des mots repères ----------
def nrm(w): return re.sub(r"[^a-z0-9àâäéèêëîïôöùûüçœ'-]", "", w.lower().replace("’", "'"))
_pos = [0]
def cue(prefix, which="s"):
    """premier mot (après le précédent repère) qui commence par prefix ; temps absolu dans la vidéo"""
    for i in range(_pos[0], len(WORDS)):
        if nrm(WORDS[i]["w"]).startswith(prefix):
            _pos[0] = i
            return round(WORDS[i][which] + OFF, 3)
    raise SystemExit(f"mot repère introuvable : {prefix}")

C = {}
for key, pre in [("onze", "onze"), ("warren", "warren"), ("achetait", "achetait"), ("premieres", "premières"),
                 ("vingt", "vingt"), ("tard", "tard"), ("americain", "américain"), ("omaha", "d'omaha"), ("prenait", "prenait"),
                 ("berkshire", "berkshire"), ("textile", "textile"), ("difficulte", "difficulté"),
                 ("il", "il"), ("geant", "géant"), ("investissait", "investissait"), ("entreprises", "entreprises"), ("comme", "comme"), ("coca", "coca"),
                 ("son", "son"), ("simple", "simple"), ("reperer", "repérer"), ("acheter", "acheter"), ("garder", "garder"), ("pendant", "pendant"),
                 ("cette", "cette"), ("lui", "lui"), ("oracle", "d'oracle"), ("mort", "mort"), ("donner", "donner"), ("fortune", "fortune"), ("oeuvres", "œuvres")]:
    C[key] = cue(pre)
LAST_END = round(WORDS[-1]["e"] + OFF, 3)

S = {  # scènes : (début, fin) absolus
    "s1": (0.0, C["vingt"] - 0.06),
    "s2": (C["vingt"] - 0.06, max(C["prenait"] - 0.06, C["berkshire"] - 0.5)),
    "s3": (max(C["prenait"] - 0.06, C["berkshire"] - 0.5), C["il"] - 0.06),
    "s4": (C["il"] - 0.06, C["son"] - 0.06),
    "s5": (C["son"] - 0.06, C["lui"] - 0.06),
    "s6": (C["lui"] - 0.06, C["mort"] - 0.06),
    "s7": (C["mort"] - 0.06, LAST_END + 0.45),
}
S["s8"] = (S["s7"][1], S["s7"][1] + 4.4)  # carton final : laisse sonner le dernier accord de la musique
END = round(S["s8"][1], 3)

# bruitages calés sur les actions à l'écran (temps absolus), mixés par build/mix.py
SFX_EV = []
def sfx(cid, name, t_local, db=0.0):
    SFX_EV.append({"n": name, "t": round(S[cid][0] + t_local, 3), "db": db})

# ---------- briques communes ----------
FONTS = """
@font-face{font-family:"Playfair Display";font-weight:900;font-style:normal;src:url("assets/fonts/playfair-display-latin-900-normal.woff2") format("woff2");}
@font-face{font-family:"Playfair Display";font-weight:700;font-style:normal;src:url("assets/fonts/playfair-display-latin-700-normal.woff2") format("woff2");}
@font-face{font-family:"Playfair Display";font-weight:700;font-style:italic;src:url("assets/fonts/playfair-display-latin-700-italic.woff2") format("woff2");}
@font-face{font-family:"Montserrat";font-weight:600;src:url("assets/fonts/montserrat-latin-600-normal.woff2") format("woff2");}
@font-face{font-family:"Montserrat";font-weight:800;src:url("assets/fonts/montserrat-latin-800-normal.woff2") format("woff2");}
@font-face{font-family:"Montserrat";font-weight:900;src:url("assets/fonts/montserrat-latin-900-normal.woff2") format("woff2");}
"""
BASE_CSS = f"""
#root{{position:absolute;inset:0;overflow:hidden;font-family:Montserrat,sans-serif;color:{NAVY};}}
.abs{{position:absolute;}}
.frame{{position:absolute;background:#fbf8f1;padding:16px;box-shadow:0 20px 44px rgba(14,26,43,.30),0 2px 4px rgba(14,26,43,.25);}}
.ph{{position:relative;width:100%;height:100%;overflow:hidden;background:#222;}}
.ph img{{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;}}
.tape{{position:absolute;width:150px;height:44px;background:rgba(233,219,176,.82);box-shadow:0 1px 2px rgba(0,0,0,.12);}}
.credit{{position:absolute;right:22px;bottom:20px;font:600 22px Montserrat;color:#fff;background:rgba(0,0,0,.45);padding:3px 8px;}}
.tag{{position:absolute;background:{NAVY};color:{CREAM};font:900 54px Montserrat;padding:10px 26px 12px;letter-spacing:1px;white-space:nowrap;}}
.serif{{font-family:"Playfair Display",serif;font-weight:900;}}
.center{{left:0;right:0;text-align:center;}}
"""

def fmt(v):
    return json.dumps(v, ensure_ascii=False)

class TL:
    """écrit les lignes GSAP d'une scène (temps locaux à la scène)"""
    # Les états de départ (t = 0, et le « from » de la première entrée d'un élément) sont posés
    # avec gsap.set au chargement : un tl.set à 0 ne s'affiche pas quand la tête de lecture est pile à 0.
    def __init__(self): self.L = []; self.init = []; self.seen = set()
    def set(self, sel, props, t=0):
        if t <= 0.0005: self.init.append(f"gsap.set({fmt(sel)}, {fmt(props)});")
        else: self.L.append(f"tl.set({fmt(sel)}, {fmt(props)}, {t:.3f});"); self.seen.add(fmt(sel))
    def ft(self, sel, a, b, t, d=0.4, ease="power3.out"):
        k = fmt(sel)
        if t <= 0.0005:
            b = dict(b, duration=d, ease=ease)
        else:
            b = dict(b, duration=d, ease=ease, immediateRender=False)
            if k not in self.seen: self.init.append(f"gsap.set({k}, {fmt(a)});")
        self.seen.add(k)
        self.L.append(f"tl.fromTo({k}, {fmt(a)}, {fmt(b)}, {max(t, 0):.3f});")
    def to(self, sel, b, t, d=0.4, ease="power3.out"):
        b = dict(b, duration=d, ease=ease)
        self.seen.add(fmt(sel))
        self.L.append(f"tl.to({fmt(sel)}, {fmt(b)}, {t:.3f});")
    def raw(self, s): self.L.append(s)
    def blink(self, p, t):
        self.set(f"#{p}-eyes", {"opacity": 0}, t); self.set(f"#{p}-eyesc", {"opacity": 1}, t)
        self.set(f"#{p}-eyes", {"opacity": 1}, t + 0.1); self.set(f"#{p}-eyesc", {"opacity": 0}, t + 0.1)
    def mouth(self, p, which, t):
        for m in ("msmile", "mopen", "mcalm"): self.set(f"#{p}-{m}", {"opacity": 1 if m == which else 0}, t)
    def js(self, cid, dur):
        self.L.append(f'tl.set({{}}, {{}}, {dur:.3f});')  # la scène dure tout son créneau
        return ("\n".join(self.init) + "\nconst tl = gsap.timeline({ paused: true });\n" + "\n".join(self.L)
                + f'\nwindow.__timelines = window.__timelines || {{}};\nwindow.__timelines["{cid}"] = tl;')

def scene_file(cid, body, tl, css=""):
    a, b = S[cid]
    html = f"""<template>
<style>{FONTS}{BASE_CSS}{css}</style>
<div id="root" data-composition-id="{cid}" data-width="{W}" data-height="{H}">
{body}
</div>
<script>
{tl.js(cid, b - a)}
</script>
</template>
"""
    open(os.path.join(ROOT, "compositions", f"{cid}.html"), "w", encoding="utf-8").write(html)

def photo(id_, src, x, y, w, h, pos="50% 50%", rot=0, tapes=True, credit=None, extra=""):
    t = ""
    if tapes:
        t = (f'<div class="tape" style="left:{w/2-75:.0f}px;top:-20px;transform:rotate(-3deg)"></div>')
    c = f'<div class="credit" data-layout-ignore>{credit}</div>' if credit else ""
    return (f'<div id="{id_}" class="frame" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px">'
            f'<div class="ph"><img id="{id_}-img" src="{src}" alt="" style="object-position:{pos}">{c}</div>{t}{extra}</div>')

def L(cid, t):  # temps absolu -> local à la scène
    return round(t - S[cid][0], 3)

# ======================================================================
# S1 — accroche : portrait 2015 + « SES PREMIÈRES ACTIONS À 11 ANS », puis Warren à 11 ans
# ======================================================================
def s1():
    cid, tl = "s1", TL()
    a, b = S[cid]; dur = b - a
    t_kid = L(cid, C["achetait"]) - 0.14
    body = f"""
<div id="s1-l1" class="abs center" style="top:292px;font:900 44px Montserrat;letter-spacing:1px">SES PREMIÈRES ACTIONS</div>
<div id="s1-l2" class="abs center serif" style="top:344px;font-size:146px;line-height:1">À <span id="s1-hl" style="position:relative;display:inline-block;isolation:isolate">
  <span id="s1-hlbar" style="position:absolute;left:-14px;right:-14px;top:58%;height:40%;background:{YEL};z-index:-1;transform-origin:0 50%"></span>11 ANS</span></div>
{photo("s1-por", "assets/archives/wb_2015_selectusa.jpg", 170, 520, 740, 590, pos="52% 30%")}
<div id="s1-kid" class="abs" style="left:150px;top:490px;width:380px;height:627px">{kid("s1k").replace('width="400" height="660"', 'width="380" height="627"')}</div>
{photo("s1-yb", "assets/archives/wb_1947_yearbook.jpg", 600, 520, 290, 356, pos="50% 35%")}
<div id="s1-yblab" class="abs" style="left:580px;top:886px;width:330px;text-align:center;font:700 italic 32px 'Playfair Display'">Au lycée, en 1947</div>
<div id="s1-cnt" class="abs" style="left:575px;top:950px;width:340px;height:136px;background:{CREAM};border:6px solid {GREEN};text-align:center">
  <div style="font:800 28px Montserrat;color:{GREEN};margin-top:10px;letter-spacing:1px">3 ACTIONS · 1942</div>
  <div id="s1-num" style="font:900 62px Montserrat;color:{GREEN};line-height:1.2">0,00 $</div>
</div>"""
    # état initial : accroche déjà à l'écran à l'image 0
    tl.set("#s1-por", {"rotation": -2})
    tl.ft("#s1-por", {"scale": 1.06}, {"scale": 1.0}, 0, 0.5, "power2.out")
    tl.ft("#s1-por-img", {"scale": 1.0}, {"scale": 1.09}, 0, t_kid, "none")
    tl.set("#s1-hlbar", {"scaleX": 0})
    tl.to("#s1-hlbar", {"scaleX": 1}, max(0.08, L(cid, C["onze"]) - 0.05), 0.28, "power2.out")
    tl.ft("#s1-hl", {"scale": 1}, {"scale": 1.12}, L(cid, C["onze"]) - 0.02, 0.12, "power2.out")
    tl.to("#s1-hl", {"scale": 1}, L(cid, C["onze"]) + 0.1, 0.25, "power2.inOut")
    # bascule vers Warren enfant
    tl.to("#s1-por", {"x": -1150, "rotation": -16, "opacity": 0.9}, t_kid, 0.34, "power3.in")
    tl.set("#s1-kid", {"opacity": 0, "scale": 0.5, "y": 260, "transformOrigin": "50% 100%"})
    tl.to("#s1-kid", {"opacity": 1, "scale": 1, "y": 0}, t_kid + 0.12, 0.45, "back.out(1.6)")
    tl.set("#s1-yb", {"opacity": 0, "y": -80, "rotation": 14})
    tl.to("#s1-yb", {"opacity": 1, "y": 0, "rotation": 6}, t_kid + 0.36, 0.4, "power3.out")
    tl.set("#s1-yblab", {"opacity": 0})
    tl.to("#s1-yblab", {"opacity": 1}, t_kid + 0.6, 0.25)
    tl.set("#s1-cnt", {"opacity": 0, "scale": 0.7, "rotation": -3})
    tc = max(t_kid + 0.5, L(cid, C["premieres"]) - 0.1)
    tl.to("#s1-cnt", {"opacity": 1, "scale": 1}, tc, 0.3, "back.out(2)")
    tl.raw(f'(() => {{ const o = {{v: 0}}; const el = document.querySelector("#s1-num");'
           f' tl.to(o, {{v: 114.75, duration: 1.1, ease: "power2.out", onUpdate: () => {{ el.textContent = o.v.toFixed(2).replace(".", ",") + " $"; }} }}, {tc + 0.15:.3f}); }})();')
    tl.blink("s1k", t_kid + 1.3)
    sfx(cid, "papier", 0.02, -2); sfx(cid, "souffle", t_kid - 0.05, -4); sfx(cid, "pop", t_kid + 0.2, -3)
    sfx(cid, "papier", t_kid + 0.5, -6); sfx(cid, "caisse", tc + 1.1, -5)
    tl.raw(boil_tl("s1k", 0, dur))
    scene_file(cid, body, tl)

# ======================================================================
# S2 — 23 ans plus tard : carte des États-Unis à l'encre, zoom sur Omaha
# ======================================================================
def s2():
    cid, tl = "s2", TL()
    a, b = S[cid]; dur = b - a
    m = json.load(open(os.path.join(ROOT, "build", "map.json")))
    sc = 1000 / m["w"]; mx, my = 40, 490
    ox, oy = m["omaha"][0] * sc, m["omaha"][1] * sc  # dans le bloc carte
    ax, ay = mx + ox, my + oy  # position absolue d'Omaha
    body = f"""
<div id="s2-years" class="abs center" style="top:290px;font:900 116px Montserrat;letter-spacing:-2px">1942</div>
<div id="s2-plus" class="tag" style="left:0;right:0;margin:auto;width:max-content;top:420px;background:{YEL};color:{NAVY};font-size:48px">23 ANS PLUS TARD</div>
<div id="s2-map" class="abs" style="left:{mx}px;top:{my}px;width:1000px;height:{m['h']*sc:.0f}px" data-layout-allow-overflow>
 <div id="s2-cam" style="position:absolute;inset:0">
  <svg viewBox="0 0 {m['w']} {m['h']}" width="1000" height="{m['h']*sc:.0f}" overflow="visible">
   <path id="s2-nation" d="{m['nation']}" fill="#efe2c8" stroke="{NAVY}" stroke-width="2.6" stroke-linejoin="round"/>
   <path id="s2-neb" d="{m['nebraska']}" fill="{YEL}" stroke="{NAVY}" stroke-width="1.6" opacity="0"/>
   <path id="s2-inner" d="{m['inner']}" fill="none" stroke="{NAVY}" stroke-width="1" stroke-opacity=".55"/>
  </svg>
 </div>
</div>
<svg id="s2-pin" class="abs" style="left:{ax-40:.0f}px;top:{ay-100:.0f}px" width="80" height="100" viewBox="-40 -100 80 100" overflow="visible">
  <circle id="s2-ring1" cx="0" cy="0" r="18" fill="none" stroke="{RED}" stroke-width="5"/>
  <circle id="s2-ring2" cx="0" cy="0" r="18" fill="none" stroke="{RED}" stroke-width="4"/>
  <g id="s2-drop"><path d="M0 0 C-10 -24 -30 -40 -30 -62 A30 30 0 1 1 30 -62 C30 -40 10 -24 0 0 Z" fill="{RED}" stroke="{INK}" stroke-width="5"/>
  <circle cx="0" cy="-62" r="11" fill="{CREAM}" stroke="{INK}" stroke-width="4"/></g>
</svg>
<div id="s2-lab" class="tag" style="left:0;right:0;margin:auto;width:max-content;top:{ay-215:.0f}px;font-size:50px">OMAHA · NEBRASKA</div>"""
    tl.ft("#s2-years", {"opacity": 0, "y": -30}, {"opacity": 1, "y": 0}, 0, 0.25)
    tl.raw(f'(() => {{ const o = {{v: 1942}}; const el = document.querySelector("#s2-years");'
           f' tl.to(o, {{v: 1965, duration: 0.9, ease: "power2.inOut", onUpdate: () => {{ el.textContent = Math.round(o.v); }} }}, 0.08); }})();')
    tl.ft("#s2-plus", {"opacity": 0, "scale": 0.7, "rotation": -4}, {"opacity": 1, "scale": 1, "rotation": -2}, L(cid, C["tard"]) - 0.2, 0.3, "back.out(2)")
    # la carte se dessine
    tl.set("#s2-nation", {"attr": {"pathLength": 100}, "strokeDasharray": "100 100", "strokeDashoffset": 100, "fillOpacity": 0})
    tl.to("#s2-nation", {"strokeDashoffset": 0}, 0.02, 0.7, "power2.out")
    tl.to("#s2-nation", {"fillOpacity": 1}, 0.35, 0.4, "none")
    tl.ft("#s2-inner", {"opacity": 0}, {"opacity": 1}, 0.45, 0.35, "none")
    # zoom vers Omaha
    tz = max(0.75, L(cid, C["americain"]) - 0.12)
    tl.set("#s2-cam", {"transformOrigin": f"{ox:.1f}px {oy:.1f}px"})
    tl.to("#s2-cam", {"scale": 3.4}, tz, min(0.75, dur - tz - 0.25), "power2.inOut")
    tl.to("#s2-neb", {"opacity": 0.9}, tz + 0.15, 0.3, "none")
    tl.to(["#s2-years", "#s2-plus"], {"opacity": 0, "y": -40}, tz + 0.4, 0.25, "power2.in")
    # épingle + étiquette
    tp = max(tz + 0.35, L(cid, C["omaha"]) - 0.2)
    sfx(cid, "feutre", 0.05, -8); sfx(cid, "souffle", tz, -6); sfx(cid, "pop", tp + 0.28, -2)
    tl.set("#s2-drop", {"y": -140, "opacity": 0}); tl.set(["#s2-ring1", "#s2-ring2"], {"opacity": 0, "scale": 0.2, "transformOrigin": "50% 50%"})
    tl.to("#s2-drop", {"y": 0, "opacity": 1}, tp, 0.32, "bounce.out")
    tl.ft("#s2-ring1", {"opacity": 1, "scale": 0.3}, {"opacity": 0, "scale": 3.2}, tp + 0.28, 0.6, "power2.out")
    tl.ft("#s2-ring2", {"opacity": 1, "scale": 0.3}, {"opacity": 0, "scale": 3.2}, tp + 0.5, 0.6, "power2.out")
    tl.ft("#s2-lab", {"opacity": 0, "y": 30}, {"opacity": 1, "y": 0}, min(tp + 0.18, tz + 0.45), 0.28, "back.out(2)")
    scene_file(cid, body, tl)

# ======================================================================
# S3 — Berkshire Hathaway · 1965 : filature de New Bedford, tampon, flèche qui chute
# ======================================================================
def s3():
    cid, tl = "s3", TL()
    a, b = S[cid]; dur = b - a
    body = f"""
{photo("s3-mill", "assets/archives/mill_new_bedford_1912_hine.jpg", 60, 500, 960, 570, pos="50% 55%")}
<div id="s3-leg" class="abs center" style="top:1086px;font:700 italic 34px 'Playfair Display'">Filature de coton, New Bedford, 1912</div>
<div id="s3-stamp" class="abs" style="left:180px;top:312px;width:700px;height:270px;background:{CREAM};border:8px double {NAVY};text-align:center;box-shadow:0 12px 28px rgba(14,26,43,.3)">
  <div class="serif" style="font-size:92px;line-height:1;margin-top:24px;letter-spacing:1px">BERKSHIRE</div>
  <div class="serif" style="font-size:92px;line-height:1">HATHAWAY</div>
  <div style="position:absolute;right:-20px;bottom:-46px;font:900 64px Montserrat;color:{CREAM};background:{RED};padding:2px 20px;border:5px solid {INK}" id="s3-year">1965</div>
</div>
<svg id="s3-arrow" class="abs" style="left:60px;top:500px" width="960" height="570" viewBox="0 0 960 570" overflow="visible">
  <path id="s3-arrow-l" d="M60 140 C 220 110, 260 310, 420 280 S 640 430, 820 490" fill="none" stroke="{RED}" stroke-width="22" stroke-linecap="round"/>
  <path id="s3-arrow-h" d="M772 424 L 860 502 L 742 536" fill="none" stroke="{RED}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
</svg>"""
    tl.ft("#s3-mill", {"x": 1100, "rotation": 6}, {"x": 0, "rotation": -1.5}, 0, 0.36)
    tl.ft("#s3-mill-img", {"scale": 1.0}, {"scale": 1.1}, 0, dur, "none")
    tl.ft("#s3-leg", {"opacity": 0}, {"opacity": 1}, 0.3, 0.3, "none")
    tb = max(0.2, L(cid, C["berkshire"]) - 0.1)
    tl.set("#s3-stamp", {"opacity": 0, "scale": 1.7, "rotation": -4})
    tl.to("#s3-stamp", {"opacity": 1, "scale": 1}, tb, 0.16, "power4.in")
    tl.raw(f'tl.to("#s3-stamp", {{x: 9, duration: 0.033, yoyo: true, repeat: 5, ease: "none"}}, {tb + 0.16:.3f}); tl.set("#s3-stamp", {{x: 0}}, {tb + 0.37:.3f});')
    tl.set("#s3-year", {"opacity": 0, "scale": 1.8, "rotation": 8})
    tl.to("#s3-year", {"opacity": 1, "scale": 1}, tb + 0.42, 0.14, "power4.in")
    td = max(tb + 0.7, L(cid, C["difficulte"]) - 0.45)
    sfx(cid, "papier", 0.3, -4); sfx(cid, "tampon", tb + 0.14, 0); sfx(cid, "tampon", tb + 0.54, -7); sfx(cid, "feutre", td, -6)
    tl.set(["#s3-arrow-l", "#s3-arrow-h"], {"attr": {"pathLength": 100}, "strokeDasharray": "100 120", "strokeDashoffset": 110})
    tl.to("#s3-arrow-l", {"strokeDashoffset": 0}, td, 0.55, "power2.in")
    tl.to("#s3-arrow-h", {"strokeDashoffset": 0}, td + 0.5, 0.16, "power2.out")
    scene_file(cid, body, tl)

# ======================================================================
# S4 — « Il en a fait un géant… comme Coca-Cola »
# ======================================================================
ICONS = {  # icônes au trait (viewBox 100 x 100)
    "train": '<rect x="22" y="22" width="56" height="46" rx="10"/><rect x="32" y="32" width="36" height="14"/><circle cx="36" cy="58" r="4"/><circle cx="64" cy="58" r="4"/><path d="M30 68 L22 82 M70 68 L78 82"/>',
    "umbrella": '<path d="M14 52 Q50 6 86 52 Z"/><path d="M50 52 L50 80 Q50 88 42 86"/>',
    "candy": '<rect x="30" y="34" width="40" height="32" rx="6"/><path d="M30 50 L14 38 L14 62 Z M70 50 L86 38 L86 62 Z"/>',
    "house": '<path d="M18 50 L50 22 L82 50"/><rect x="28" y="48" width="44" height="34"/><rect x="44" y="62" width="12" height="20"/>',
    "school": '<path d="M10 40 L50 22 L90 40 L50 58 Z"/><path d="M26 48 L26 68 Q50 82 74 68 L74 48"/>',
    "cross": '<path d="M40 16 H60 V40 H84 V60 H60 V84 H40 V60 H16 V40 H40 Z"/>',
    "heart": '<path d="M50 84 C 18 62, 10 40, 24 26 C 36 14, 50 24, 50 34 C 50 24, 64 14, 76 26 C 90 40, 82 62, 50 84 Z"/>',
    "book": '<path d="M50 28 Q32 18 14 24 L14 78 Q32 72 50 82 Q68 72 86 78 L86 24 Q68 18 50 28 Z M50 28 L50 82"/>',
    "loupe": '<circle cx="42" cy="42" r="24"/><path d="M60 60 L84 84"/>',
    "tag": '<path d="M16 50 L44 18 L84 18 L84 58 L52 88 Z"/><circle cx="68" cy="34" r="6"/><path d="M42 50 Q50 40 58 50 Q66 60 56 66 M50 38 L50 72"/>',
    "lock": '<rect x="22" y="44" width="56" height="42" rx="6"/><path id="SHACKLE" d="M34 44 V32 Q34 14 50 14 Q66 14 66 32 V44"/><circle cx="50" cy="62" r="6"/>',
}
def icon(name, id_, size=110, color=NAVY, fill=CREAM, sw=7):
    g = ICONS[name].replace('id="SHACKLE"', f'id="{id_}-sh"')
    return (f'<svg id="{id_}" width="{size}" height="{size}" viewBox="0 0 100 100" overflow="visible">'
            f'<g fill="{fill}" stroke="{color}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round">{g}</g></svg>')

def s4():
    cid, tl = "s4", TL()
    a, b = S[cid]; dur = b - a
    tco = L(cid, C["comme"]) - 0.12
    blds = ""
    xs = [(30, 150, 170), (190, 110, 240), (310, 130, 150), (650, 120, 210), (780, 150, 260), (940, 110, 180)]
    for i, (x, w, h) in enumerate(xs):
        win = "".join(f'<rect x="{x+14+c*28}" y="{1120-h+18+r*34}" width="14" height="18" fill="{YEL}" opacity=".85"/>'
                      for r in range(int((h - 30) // 34)) for c in range(int((w - 20) // 28)))
        blds += f'<g id="s4-b{i}"><rect x="{x}" y="{1120-h}" width="{w}" height="{h}" fill="{NAVY}"/>{win}</g>'
    badges = ""
    for i, (nm, x, y) in enumerate([("train", 190, 560), ("umbrella", 880, 520), ("candy", 170, 820), ("house", 890, 790)]):
        badges += (f'<div id="s4-bd{i}" class="abs" style="left:{x-70}px;top:{y-70}px;width:140px;height:140px;border-radius:50%;'
                   f'background:{CREAM};border:6px solid {NAVY};display:flex;align-items:center;justify-content:center">{icon(nm, f"s4-ic{i}", 96)}</div>')
    body = f"""
<div id="s4-title" class="abs center serif" style="top:292px;font-size:128px;line-height:1">UN <span style="background:linear-gradient(transparent 58%, {YEL} 58%, {YEL} 92%, transparent 92%)">GÉANT</span></div>
<svg id="s4-city" class="abs" style="left:0;top:0" width="1080" height="1920" viewBox="0 0 1080 1920">
  <rect x="0" y="1120" width="1080" height="14" fill="{NAVY}"/>{blds}
</svg>
<div id="s4-char" class="abs" style="left:340px;top:460px;width:400px;height:660px">{buffett("s4c")}</div>
{badges}
<div id="s4-coke" class="abs" style="left:0;top:0;width:1080px;height:1920px">
  <div id="s4-tag" class="tag" style="left:0;right:0;margin:auto;width:max-content;top:292px;background:{RED};color:#fff;font-size:58px">COCA-COLA · 1988</div>
  {photo("s4-cans", "assets/archives/coke_cans_cc0.jpg", 130, 410, 820, 660, pos="96% 30%")}
  <div id="s4-note" class="abs center" style="top:1080px;font:700 italic 36px 'Playfair Display'">Chine, 2017</div>
</div>"""
    # le personnage grandit au-dessus de la ville
    tl.set("#s4-char", {"transformOrigin": "50% 100%", "scale": 0.5, "y": 0})
    tl.ft("#s4-char", {"opacity": 0, "y": 120}, {"opacity": 1, "y": 0}, 0, 0.3, "power3.out")
    for i in range(len(xs)):
        tl.ft(f"#s4-b{i}", {"y": 220}, {"y": 0}, 0.04 * i, 0.35, "power3.out")
    tg = max(0.4, L(cid, C["geant"]) - 0.15)
    tl.set("#s4-title", {"opacity": 0, "scale": 0.6})
    tl.to("#s4-char", {"scale": 1.1}, tg, 0.5, "back.out(1.5)")
    tl.to("#s4-title", {"opacity": 1, "scale": 1}, tg + 0.05, 0.35, "back.out(2)")
    tl.blink("s4c", tg + 0.7)
    te = max(tg + 0.5, L(cid, C["entreprises"]) - 0.35)
    sfx(cid, "pop", tg + 0.05, -4)
    for i in range(4): sfx(cid, "pop", te + 0.09 * i + 0.1, -9)
    sfx(cid, "canette", tco + 0.05, -3); sfx(cid, "papier", tco + 0.3, -6)
    for i in range(4):
        tl.ft(f"#s4-bd{i}", {"opacity": 0, "scale": 0.2}, {"opacity": 1, "scale": 1}, te + 0.09 * i, 0.3, "back.out(2.2)")
    # Coca-Cola
    tl.set("#s4-coke", {"opacity": 0})
    tl.set("#s4-coke", {"opacity": 1}, tco)
    # transition « poussée » : la photo arrive par la droite pendant que le géant sort par la gauche (pas d'image vide)
    giant = ["#s4-title", "#s4-city", "#s4-char"] + [f"#s4-bd{i}" for i in range(4)]
    tl.ft("#s4-coke", {"x": 1100}, {"x": 0}, tco, 0.34)
    tl.to(giant, {"x": -1100}, tco, 0.34)
    tl.ft("#s4-cans", {"rotation": 5}, {"rotation": 1.5}, tco, 0.34)
    tl.set("#s4-cans-img", {"transformOrigin": "88% 32%"})
    tl.ft("#s4-cans-img", {"scale": 1.0}, {"scale": 1.32}, tco + 0.2, max(0.6, dur - tco - 0.2), "power1.inOut")
    tl.ft("#s4-tag", {"opacity": 0, "scale": 1.5}, {"opacity": 1, "scale": 1}, tco + 0.05, 0.18, "power4.in")
    tl.ft("#s4-note", {"opacity": 0}, {"opacity": 1}, tco + 0.12, 0.2, "none")
    tl.set(giant, {"opacity": 0}, tco + 0.36)
    tl.raw(boil_tl("s4c", 0, tco))
    scene_file(cid, body, tl)

# ======================================================================
# S5 — la méthode : Repérer -> Acheter -> Garder, puis la frise de la patience
# ======================================================================
def s5():
    cid, tl = "s5", TL()
    a, b = S[cid]; dur = b - a
    tr, ta, tg, tp = (L(cid, C[k]) for k in ("reperer", "acheter", "garder", "pendant"))
    cards = ""
    rows = [("1", "REPÉRER", "des entreprises solides", "loupe"), ("2", "ACHETER", "à un prix intéressant", "tag"), ("3", "GARDER", "pendant des années", "lock")]
    for i, (n, word, sub, ic) in enumerate(rows):
        y = 380 + i * 190
        cards += f"""<div id="s5-c{i}" class="abs" style="left:120px;top:{y}px;width:830px;height:165px;background:#fbf8f1;border:5px solid {NAVY};box-shadow:8px 8px 0 {NAVY}">
  <div id="s5-ib{i}" class="abs" style="left:20px;top:17px;width:122px;height:122px;border-radius:50%;background:{YEL};border:5px solid {NAVY};display:flex;align-items:center;justify-content:center">{icon(ic, f"s5-ic{i}", 88, fill="#fbf8f1")}</div>
  <div class="abs" style="left:170px;top:14px;font:900 30px Montserrat;color:{GREEN};letter-spacing:2px">ÉTAPE {n}</div>
  <div class="abs serif" style="left:168px;top:46px;font-size:70px;line-height:1">{word}</div>
  <div class="abs" style="left:172px;top:118px;font:600 30px Montserrat">{sub}</div>
</div>"""
    arrows = "".join(f'<svg id="s5-ar{i}" class="abs" style="left:830px;top:{500+i*190}px" width="120" height="90" viewBox="0 0 120 90" overflow="visible">'
                     f'<path id="s5-arl{i}" d="M20 6 Q 96 10 70 78" fill="none" stroke="{RED}" stroke-width="9" stroke-linecap="round"/>'
                     f'<path id="s5-arh{i}" d="M48 64 L70 80 L84 56" fill="none" stroke="{RED}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>'
                     for i in range(2))
    yrs = [1965, 1975, 1988, 2000, 2026]
    X = lambda yr: 170 + (yr - 1965) / 61 * 730
    ticks = "".join(f'<g id="s5-y{i}"><path d="M{X(yr):.0f} 1052 V1068" stroke="{NAVY}" stroke-width="5"/>'
                    f'<text x="{X(yr):.0f}" y="1104" text-anchor="middle" font-family="Montserrat" font-weight="800" font-size="32" fill="{NAVY}">{yr}</text></g>'
                    for i, yr in enumerate(yrs))
    # courbe de la patience : deux segments de Bézier ; points pré-calculés pour la pastille (aucune mesure DOM au rendu)
    P0, C1, C2, P1, C4, P2 = (170, 1045), (330, 1040), (430, 1030), (540, 1005), (780, 950), (900, 905)
    C3 = (2 * P1[0] - C2[0], 2 * P1[1] - C2[1])
    curve = f"M{P0[0]} {P0[1]} C {C1[0]} {C1[1]}, {C2[0]} {C2[1]}, {P1[0]} {P1[1]} S {C4[0]} {C4[1]}, {P2[0]} {P2[1]}"
    def bez(p0, p1, p2, p3, u):
        return tuple((1-u)**3*p0[k] + 3*(1-u)**2*u*p1[k] + 3*(1-u)*u*u*p2[k] + u**3*p3[k] for k in (0, 1))
    pts = [bez(P0, C1, C2, P1, i / 200) for i in range(201)] + [bez(P1, C3, C4, P2, i / 200) for i in range(1, 201)]
    cum = [0.0]
    for i in range(1, len(pts)): cum.append(cum[-1] + ((pts[i][0]-pts[i-1][0])**2 + (pts[i][1]-pts[i-1][1])**2) ** 0.5)
    even, j = [], 0
    for k in range(61):
        target = cum[-1] * k / 60
        while j < len(cum) - 2 and cum[j + 1] < target: j += 1
        r = (target - cum[j]) / max(1e-9, cum[j + 1] - cum[j])
        even.append([round(pts[j][0] + (pts[j+1][0]-pts[j][0]) * r, 1), round(pts[j][1] + (pts[j+1][1]-pts[j][1]) * r, 1)])
    body = f"""
<div id="s5-title" class="abs center serif" style="top:300px;font-size:112px;line-height:1">SA MÉTHODE</div>
<div id="s5-sub" class="abs center" style="top:408px;font:700 italic 52px 'Playfair Display'">simple à expliquer</div>
<div id="s5-char" class="abs" style="left:340px;top:470px;width:400px;height:660px">{buffett("s5c", arm=True)}</div>
{cards}{arrows}
<div id="s5-frise" class="abs" style="left:0;top:0;width:1080px;height:1920px">
 <svg class="abs" style="left:0;top:0" width="1080" height="1920" viewBox="0 0 1080 1920" overflow="visible">
  <path id="s5-axis" d="M140 1060 H940" stroke="{NAVY}" stroke-width="6" stroke-linecap="round"/>{ticks}
  <path id="s5-curve" d="{curve}" fill="none" stroke="{GREEN}" stroke-width="12" stroke-linecap="round"/>
  <circle id="s5-dot" cx="{P0[0]}" cy="{P0[1]}" r="16" fill="{GREEN}" stroke="{INK}" stroke-width="5"/>
 </svg>
 <div id="s5-pat" class="abs" style="left:892px;top:806px;width:400px;height:660px">{buffett("s5p", can=True)}</div>
</div>"""
    # personnage qui explique (bouche sur les débuts de mots)
    tl.set("#s5-char", {"transformOrigin": "50% 100%"})
    tl.ft("#s5-char", {"opacity": 0, "y": 140}, {"opacity": 1, "y": 0}, 0, 0.32)
    tl.ft("#s5-title", {"opacity": 0, "scale": 0.7}, {"opacity": 1, "scale": 1}, 0.02, 0.3, "back.out(2)")
    tl.ft("#s5-sub", {"opacity": 0, "y": 20}, {"opacity": 1, "y": 0}, max(0.25, L(cid, C["simple"]) - 0.1), 0.3)
    tl.set("#s5c-hand", {"transformOrigin": "50% 100%"})
    tl.raw(f'tl.to("#s5c-hand", {{rotation: 12, duration: 0.18, yoyo: true, repeat: 3, ease: "sine.inOut"}}, 0.2);')
    for w in WORDS:
        t = w["s"] + OFF - a
        if 0 <= t < tr - 0.05:
            tl.mouth("s5c", "mopen", t); tl.mouth("s5c", "msmile", min(t + 0.13, tr - 0.05))
    tl.blink("s5c", 0.9)
    # les trois étapes
    tl.to("#s5-char", {"scale": 0.0, "opacity": 0}, tr - 0.2, 0.25, "power3.in")
    tl.to("#s5-sub", {"opacity": 0}, tr - 0.2, 0.15)
    tl.to("#s5-title", {"scale": 0.62, "y": -20}, tr - 0.2, 0.3, "power3.inOut")
    tl.set([f"#s5-arl{i}" for i in range(2)] + [f"#s5-arh{i}" for i in range(2)], {"attr": {"pathLength": 100}, "strokeDasharray": "100 120", "strokeDashoffset": 110})
    for i, t in enumerate((tr, ta, tg)):
        t0 = t - 0.18
        tl.ft(f"#s5-c{i}", {"x": 1000, "opacity": 0}, {"x": 0, "opacity": 1}, t0, 0.3)
        tl.ft(f"#s5-ib{i}", {"scale": 0.2, "rotation": -40}, {"scale": 1, "rotation": 0}, t0 + 0.12, 0.35, "back.out(2.4)")
        if i > 0:
            tl.to(f"#s5-arl{i-1}", {"strokeDashoffset": 0}, t0 - 0.12, 0.2, "power2.out")
            tl.to(f"#s5-arh{i-1}", {"strokeDashoffset": 0}, t0 + 0.06, 0.1, "none")
    tl.raw(f'tl.fromTo("#s5-ic0", {{x: -10}}, {{x: 10, duration: 0.2, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false}}, {tr + 0.15:.3f});')
    tl.set("#s5-ic2-sh", {"y": -14})
    tl.to("#s5-ic2-sh", {"y": 0}, tg + 0.25, 0.15, "power4.in")
    # frise : les années passent, la courbe monte
    tf = max(tg + 0.15, tp - 0.15); tend = dur - 0.05
    sfx(cid, "pop", 0.05, -6)
    for t in (tr, ta, tg): sfx(cid, "souffle", t - 0.18, -8); sfx(cid, "pop", t + 0.02, -8)
    sfx(cid, "tictac", tf, -6)
    tl.set("#s5-frise", {"opacity": 0})
    tl.to("#s5-frise", {"opacity": 1}, tf, 0.2, "none")
    tl.to("#s5-title", {"opacity": 0}, tf, 0.2, "none")
    tl.to([f"#s5-c{i}" for i in range(3)] + ["#s5-ar0", "#s5-ar1"], {"y": -70, "scale": 0.92}, tf, 0.35, "power3.inOut")
    tl.set("#s5-curve", {"attr": {"pathLength": 100}, "strokeDasharray": "100 120", "strokeDashoffset": 110})
    span = max(0.8, tend - tf - 0.1)
    tl.to("#s5-curve", {"strokeDashoffset": 0}, tf + 0.05, span, "power1.in")
    tl.raw(f'(() => {{ const P = {json.dumps(even)}; const d = document.querySelector("#s5-dot"); const o = {{v: 0}};'
           f' tl.to(o, {{v: 1, duration: {span:.3f}, ease: "power1.in", onUpdate: () => {{ const f = o.v * (P.length - 1);'
           f' const i = Math.min(P.length - 2, Math.floor(f)); const r = f - i;'
           f' d.setAttribute("cx", P[i][0] + (P[i + 1][0] - P[i][0]) * r); d.setAttribute("cy", P[i][1] + (P[i + 1][1] - P[i][1]) * r); }} }}, {tf + 0.05:.3f}); }})();')
    for i, yr in enumerate(yrs):
        tl.ft(f"#s5-y{i}", {"opacity": 0, "y": 16}, {"opacity": 1, "y": 0}, tf + 0.05 + span * 0.82 * ((yr - 1965) / 61) ** 1.3, 0.18, "back.out(2)")
    tl.set("#s5-pat", {"transformOrigin": "0% 0%", "scale": 0.38, "x": 0})
    tl.mouth("s5p", "mcalm", 0); tl.set("#s5p-eyes", {"opacity": 0}); tl.set("#s5p-eyesc", {"opacity": 1})
    tl.ft("#s5-pat", {"y": 60, "opacity": 0}, {"y": 0, "opacity": 1}, tf + 0.1, 0.3)
    tl.raw(boil_tl("s5c", 0, tr)); tl.raw(boil_tl("s5p", tf, dur))
    scene_file(cid, body, tl)

# ======================================================================
# S6 — archives : la patience, puis « L'ORACLE D'OMAHA »
# ======================================================================
def s6():
    cid, tl = "s6", TL()
    a, b = S[cid]; dur = b - a
    to = max(0.9, L(cid, C["oracle"]) - 0.15)
    sfx(cid, "papier", 0.05, -4); sfx(cid, "souffle", to - 0.05, -7); sfx(cid, "papier", to + 0.35, -5)
    body = f"""
{photo("s6-wh", "assets/archives/wb_2011_whitehouse.jpg", 200, 300, 680, 780, pos="20% 40%", credit="Maison-Blanche, 2011")}
<div id="s6-t1" class="abs center serif" style="top:312px;font-size:124px;line-height:1">L'ORACLE</div>
<div id="s6-t2" class="abs center serif" style="top:428px;font-size:96px;line-height:1"><span id="s6-hl" style="position:relative;display:inline-block;isolation:isolate"><span id="s6-hlbar" style="position:absolute;left:-12px;right:-12px;top:55%;height:40%;background:{YEL};z-index:-1;transform-origin:0 50%"></span>D'OMAHA</span></div>
{photo("s6-om", "assets/archives/wb_2013_omaha_first_pitch.jpg", 240, 556, 600, 570, pos="50% 28%", credit="Photo : Minda Haas Kuhlmann, CC BY 2.0")}"""
    tl.set("#s6-wh", {"rotation": 2})
    tl.ft("#s6-wh", {"opacity": 0, "scale": 1.08}, {"opacity": 1, "scale": 1}, 0, 0.3, "power2.out")
    tl.ft("#s6-wh-img", {"scale": 1.0}, {"scale": 1.08}, 0, to + 0.3, "none")
    tl.to("#s6-wh", {"opacity": 0, "y": 80}, to - 0.05, 0.25, "power3.in")
    tl.set("#s6-om", {"opacity": 0, "y": 160, "rotation": -1.5})
    tl.to("#s6-om", {"opacity": 1, "y": 0}, to + 0.05, 0.38, "power3.out")
    tl.ft("#s6-om-img", {"scale": 1.0}, {"scale": 1.07}, to, max(0.5, dur - to), "none")
    tl.ft("#s6-t1", {"opacity": 0, "y": -40, "filter": "blur(10px)"}, {"opacity": 1, "y": 0, "filter": "blur(0px)"}, to, 0.3, "power3.out")
    tl.ft("#s6-t2", {"opacity": 0, "y": -30, "filter": "blur(10px)"}, {"opacity": 1, "y": 0, "filter": "blur(0px)"}, to + 0.12, 0.3, "power3.out")
    tl.set("#s6-hlbar", {"scaleX": 0})
    tl.to("#s6-hlbar", {"scaleX": 1}, to + 0.45, 0.3, "power2.out")
    scene_file(cid, body, tl)

# ======================================================================
# S7 — « Mort à 96 ans… » : portrait 2010, puis 99 % de sa fortune aux œuvres
# ======================================================================
def s7():
    cid, tl = "s7", TL()
    a, b = S[cid]; dur = b - a
    td, to = L(cid, C["donner"]), L(cid, C["oeuvres"])
    sfx(cid, "papier", 0.2, -5); sfx(cid, "souffle", td - 0.2, -8); sfx(cid, "carillon", td + 0.1, -4)
    for i in range(4): sfx(cid, "pop", to - 0.15 + 0.1 * i, -9)
    icons = "".join(f'<div id="s7-i{i}" class="abs" style="left:{213+i*175}px;top:830px;width:130px;height:130px;border-radius:50%;background:#fbf8f1;border:6px solid {NAVY};display:flex;align-items:center;justify-content:center">{icon(nm, f"s7-ic{i}", 86)}</div>'
                    for i, nm in enumerate(["school", "cross", "heart", "book"]))
    body = f"""
<div id="s7-dates" class="abs center" style="top:290px;font:900 76px Montserrat;letter-spacing:2px">1930 – 2026</div>
{photo("s7-por", "assets/archives/wb_2010_premiere_portrait.jpg", 250, 390, 580, 690, pos="50% 22%", credit="Photo : Anthony Quintano, CC BY 4.0")}
<div id="s7-big" class="abs center" style="top:340px">
  <div style="font:800 56px Montserrat;letter-spacing:3px">PLUS DE</div>
  <div class="serif" style="font-size:270px;line-height:1.08;color:{GREEN}"><span id="s7-pct">99</span><span style="font-size:.55em;margin-left:14px">%</span></div>
  <div style="font:800 52px Montserrat;margin-top:22px">de sa fortune promise</div>
</div>
{icons}"""
    tl.set("#s7-por", {"rotation": -1.5})
    tl.ft("#s7-por", {"opacity": 0, "y": 120}, {"opacity": 1, "y": 0}, 0, 0.35)
    tl.ft("#s7-por-img", {"scale": 1.0}, {"scale": 1.07}, 0, td, "none")
    tl.ft("#s7-dates", {"opacity": 0, "y": -24}, {"opacity": 1, "y": 0}, 0.15, 0.3)
    # 99 %
    tl.to("#s7-por", {"y": 60, "scale": 0.85, "opacity": 0}, td - 0.2, 0.3, "power3.in")
    tl.to("#s7-dates", {"opacity": 0}, td - 0.2, 0.2)
    tl.set("#s7-big", {"opacity": 0, "scale": 0.8})
    tl.to("#s7-big", {"opacity": 1, "scale": 1}, td + 0.05, 0.35, "back.out(1.8)")
    tl.raw(f'(() => {{ const o = {{v: 0}}; const el = document.querySelector("#s7-pct");'
           f' tl.to(o, {{v: 99, duration: 1.3, ease: "power2.out", onUpdate: () => {{ el.textContent = Math.round(o.v); }} }}, {td + 0.05:.3f}); }})();')
    for i in range(4):
        tl.ft(f"#s7-i{i}", {"opacity": 0, "scale": 0.2, "y": 40}, {"opacity": 1, "scale": 1, "y": 0}, to - 0.25 + 0.1 * i, 0.3, "back.out(2.2)")
    scene_file(cid, body, tl)

# ======================================================================
# S8 — fin sobre : portrait noir et blanc, signature qui s'écrit, « Warren Buffett · 1930–2026 »
# ======================================================================
def s8():
    cid, tl = "s8", TL()
    a, b = S[cid]; dur = b - a
    sfx(cid, "feutre", 0.5, -12)
    sig = open(os.path.join(ROOT, "assets", "archives", "wb_signature.svg"), encoding="utf-8").read()
    sig = sig[sig.rindex("</pattern>") + 10: sig.rindex("</svg>")]
    sig = re.sub(r'<path fill="none"[^>]*/>', "", sig, flags=re.S)
    body = f"""
<div class="abs" style="inset:0;background:{NAVY}"></div>
<div id="s8-por" class="abs" style="left:290px;top:290px;width:500px;height:560px;padding:10px;background:{CREAM}">
  <div class="ph"><img id="s8-por-img" src="assets/archives/wb_2015_selectusa.jpg" alt="" style="object-position:52% 25%"></div>
</div>
<svg id="s8-sig" class="abs" style="left:260px;top:850px" width="560" height="98" viewBox="0 0 356.833 62.277"><g fill="{CREAM}">{sig}</g></svg>
<div id="s8-name" class="abs center serif" style="top:966px;font-size:92px;color:{CREAM};line-height:1">Warren Buffett</div>
<div id="s8-dates" class="abs center" style="top:1082px;font:600 50px Montserrat;color:{CREAM};letter-spacing:6px">1930 – 2026</div>
<div id="s8-cred" class="abs center" data-layout-ignore style="top:1700px;padding:0 60px;font:600 22px Montserrat;color:rgba(243,235,221,.6);line-height:1.5">
Archives : Wikimedia Commons · Photos A. Quintano (CC BY 4.0), M. Haas Kuhlmann (CC BY 2.0) · domaine public : Maison-Blanche, US International Trade Administration, Lewis Hine / Library of Congress · canettes : A. Frodesiak (CC0) · Musique : « Look Busy », Kevin MacLeod (incompetech.com), CC BY 4.0</div>"""
    tl.ft("#s8-por", {"opacity": 0, "scale": 1.04}, {"opacity": 1, "scale": 1}, 0, 0.6, "power2.out")
    tl.ft("#s8-por-img", {"scale": 1.0}, {"scale": 1.06}, 0, dur, "none")
    tl.set("#s8-sig", {"clipPath": "inset(0% 100% 0% 0%)"})
    tl.to("#s8-sig", {"clipPath": "inset(0% 0% 0% 0%)"}, 0.45, 1.1, "power1.inOut")
    tl.ft("#s8-name", {"opacity": 0, "y": 24}, {"opacity": 1, "y": 0}, 0.9, 0.5)
    tl.ft("#s8-dates", {"opacity": 0}, {"opacity": 1}, 1.2, 0.5, "none")
    tl.ft("#s8-cred", {"opacity": 0}, {"opacity": 1}, 1.4, 0.4, "none")
    scene_file(cid, body, tl)

# ======================================================================
# Sous-titres : groupes de 2 à 3 mots, mot prononcé en jaune
# ======================================================================
def captions():
    groups, cur = [], []
    for i, w in enumerate(WORDS):
        cur.append(w)
        nxt = WORDS[i + 1] if i + 1 < len(WORDS) else None
        txt = " ".join(x["w"] for x in cur)
        brk = (nxt is None or re.search(r"[.!?:»,]$", w["w"]) or (nxt["s"] - w["e"]) >= 0.15 or len(cur) >= 3
               or len(txt + " " + nxt["w"]) > 17)
        if brk: groups.append(cur); cur = []
    body, tl = [], TL()
    for g_i, g in enumerate(groups):
        s0 = g[0]["s"] + OFF - 0.04
        nx = groups[g_i + 1][0]["s"] + OFF - 0.04 if g_i + 1 < len(groups) else g[-1]["e"] + OFF + 0.35
        e0 = min(nx, g[-1]["e"] + OFF + 0.35)
        spans = "".join(f'<span id="cap{g_i}-{k}" class="cw">{w["w"]}</span> ' for k, w in enumerate(g))
        body.append(f'<div id="cap{g_i}" class="cap">{spans.strip()}</div>')
        tl.set(f"#cap{g_i}", {"opacity": 0, "visibility": "hidden"}, 0)
        tl.set(f"#cap{g_i}", {"visibility": "visible"}, s0)
        tl.ft(f"#cap{g_i}", {"opacity": 0, "scale": 0.86, "y": 14}, {"opacity": 1, "scale": 1, "y": 0}, s0, 0.09, "power2.out")
        for k, w in enumerate(g):
            tl.set(f"#cap{g_i}-{k}", {"color": YEL}, w["s"] + OFF)
            if k + 1 < len(g): tl.set(f"#cap{g_i}-{k}", {"color": "#ffffff"}, g[k + 1]["s"] + OFF)
        tl.to(f"#cap{g_i}", {"opacity": 0}, e0 - 0.08, 0.08, "power2.in")
        tl.set(f"#cap{g_i}", {"opacity": 0, "visibility": "hidden"}, e0)
    css = """
.cap{position:absolute;left:0;right:0;top:1150px;text-align:center;font:900 70px Montserrat;line-height:1.1;color:#fff;
 -webkit-text-stroke:10px #0b0f1a;paint-order:stroke fill;text-shadow:0 6px 0 #0b0f1a;letter-spacing:.5px;white-space:nowrap;}
.cw{color:#fff;}"""
    S["captions"] = (0, END)
    scene_file("captions", "\n".join(body), tl, css)
    return len(groups)

# ======================================================================
TICKER_ITEMS = ["<b>BRK.A</b> <i>▲</i>", "OMAHA · NEBRASKA", "<b>KO</b> <i>▲</i>", "1942 · 3 ACTIONS", "<b>AXP</b> <i>▲</i>",
                "1965 · BERKSHIRE HATHAWAY", "<b>AAPL</b> <i>▲</i>", "1988 · COCA-COLA", "L'ORACLE D'OMAHA", "1930 – 2026"]
TICKER = "  ·  ".join(TICKER_ITEMS * 3)
TICKER_SHIFT = 1400

def index():
    hosts = "\n".join(
        f'    <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{S[c][0]:.3f}" '
        f'data-duration="{S[c][1]-S[c][0]:.3f}" data-track-index="1" data-track-kind="graphics" data-width="{W}" data-height="{H}"></div>'
        for c in ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"])
    def dur(path):
        return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                    capture_output=True, text=True).stdout.strip())
    audio = ""
    if VOICE:
        vd = min(dur(os.path.join(ROOT, VOICE)), END - OFF)
        audio += f'\n    <audio id="voice" src="{VOICE}" data-start="{OFF:.3f}" data-duration="{vd:.3f}" data-volume="1" data-track-index="5"></audio>'
    # musique et bruitages : pistes pré-mixées par build/mix.py (la musique y est déjà baissée sous la voix)
    for k, extra in enumerate(("music", "sfx")):
        p = os.path.join(ROOT, "assets", "audio", f"{extra}.wav")
        if os.path.exists(p):
            audio += (f'\n    <audio id="{extra}" src="assets/audio/{extra}.wav" data-start="0" data-duration="{min(dur(p), END):.3f}" '
                      f'data-volume="1" data-track-index="{6 + k}"></audio>')
    html = f"""<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <script src="assets/vendor/gsap.min.js"></script>
    <style>
      @font-face {{ font-family: "Montserrat"; font-weight: 800; src: url("assets/fonts/montserrat-latin-800-normal.woff2") format("woff2"); }}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: {W}px; height: {H}px; overflow: hidden; background: {CREAM}; }}
      #paper {{ position: absolute; inset: 0; background: {CREAM} url("assets/paper.jpg") center / cover no-repeat; }}
      #ledger {{ position: absolute; inset: 0; z-index: 0;
        background: repeating-linear-gradient(to bottom, transparent 0 62px, rgba(70,110,150,.16) 62px 64px),
                    linear-gradient(to right, transparent 0 94px, rgba(215,38,61,.28) 94px 97px, transparent 97px); }}
      #ticker {{ position: absolute; left: 0; right: 0; top: 1296px; height: 56px; background: {NAVY}; overflow: hidden; }}
      #tickertxt {{ position: absolute; left: 0; top: 0; height: 56px; line-height: 56px; white-space: nowrap;
        font: 800 28px Montserrat, sans-serif; color: {CREAM}; letter-spacing: 1px; }}
      #tickertxt b {{ color: {YEL}; font-weight: 800; }}
      #tickertxt i {{ color: #7fd19b; font-style: normal; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{END:.3f}" data-width="{W}" data-height="{H}">
    <div id="paper" class="clip" data-start="0" data-duration="{END:.3f}" data-track-index="0"></div>
    <div id="ledger" class="clip" data-start="0" data-duration="{S['s8'][0]:.3f}" data-track-index="4" data-track-kind="graphics" data-layout-ignore>
      <div id="ticker"><div id="tickertxt">{TICKER}</div></div>
    </div>
{hosts}
    <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{END:.3f}" data-track-index="2" data-track-kind="captions" data-width="{W}" data-height="{H}"></div>{audio}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      const tl = gsap.timeline({{ paused: true }});
      tl.fromTo("#tickertxt", {{ x: 0 }}, {{ x: -{TICKER_SHIFT}, duration: {S['s8'][0]:.3f}, ease: "none" }}, 0);
      tl.set({{}}, {{}}, {END:.3f});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
"""
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(html)

os.makedirs(os.path.join(ROOT, "compositions"), exist_ok=True)
for f in (s1, s2, s3, s4, s5, s6, s7, s8): f()
n = captions()
index()
# traitements des photos (outil HyperFrames, pas de filtre CSS)
CLI = ["node", "/home/user/Projet-musculation-/.claude/skills/hyperframes/scripts/plugin-cli.mjs", "media-treatment", "--project", ROOT]
for file, sel, preset in [("s1", "#s1-por-img", "muted-editorial"), ("s1", "#s1-yb-img", "vintage-wash"),
                          ("s3", "#s3-mill-img", "vintage-wash"), ("s4", "#s4-cans-img", "muted-editorial"),
                          ("s6", "#s6-wh-img", "mono-fade"), ("s6", "#s6-om-img", "muted-editorial"),
                          ("s7", "#s7-por-img", "muted-editorial"), ("s8", "#s8-por-img", "mono-fade")]:
    r = subprocess.run(CLI + [f"--file=compositions/{file}.html", f"--selector={sel}", f'--grading={{"preset":"{preset}"}}', "--apply", "--json"],
                       capture_output=True, text=True)
    if '"ok": true' not in r.stdout and '"ok":true' not in r.stdout: print("traitement refusé", sel, r.stdout[:300], r.stderr[:300])
json.dump({"scenes": S, "cues": C, "end": END, "voice_offset": OFF, "sfx": sorted(SFX_EV, key=lambda e: e["t"])},
          open(os.path.join(ROOT, "build", "timing.json"), "w"), indent=1)
print(f"durée {END:.2f} s · {n} sous-titres · scènes : " + ", ".join(f"{k} {v[0]:.2f}-{v[1]:.2f}" for k, v in S.items() if k.startswith("s")))
