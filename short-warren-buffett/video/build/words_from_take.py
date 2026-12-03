# Associe chaque mot du texte de la voix off (orthographe exacte, pour les sous-titres) à ses temps dans une prise
# (mots horodatés par Whisper). Les mots non reconnus sont interpolés ; avec --estimate, la fin du texte absente
# de la prise est estimée (débit de la prise, pauses selon la ponctuation).
# usage : python3 words_from_take.py texte.txt prise_words.json sortie.json [--estimate]
import json, re, sys, difflib
txt, take, out = sys.argv[1:4]
raw = open(txt, encoding="utf-8").read().replace("\u00a0", " ").split()
toks = []  # la ponctuation isolée (« : », « » ») rejoint le mot voisin ; « d'« » se colle au mot suivant
for t in raw:
    if toks and toks[-1].endswith("«"): toks[-1] += " " + t
    elif toks and not re.search(r"\w", t): toks[-1] += " " + t
    else: toks.append(t)
W = json.load(open(take, encoding="utf-8"))
num = {"11": "onze", "23": "vingttrois", "96": "quatrevingtseize"}
def norm(w):
    w = w.lower().replace("’", "'").replace("œ", "oe")
    w = re.sub(r"^[dl]'", "", w)
    w = re.sub(r"[^a-z0-9àâäéèêëîïôöùûüç]", "", w)
    return num.get(w, w)
a, b = [norm(t) for t in toks], [norm(w["w"]) for w in W]
sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
m = {}
for blk in sm.get_matching_blocks():
    for k in range(blk.size): m[blk.a + k] = blk.b + k
# mots proches mais pas identiques (« Omaha » / « Oma ») : appariés s'ils sont entre deux mots appariés
for i in range(len(a)):
    if i in m: continue
    p = max([k for k in m if k < i], default=None); n = min([k for k in m if k > i], default=None)
    if p is not None and n is not None and m[n] - m[p] == n - p and n - p >= 2:
        m[i] = m[p] + (i - p)
words = [{"w": t, "s": W[m[i]]["s"], "e": W[m[i]]["e"]} if i in m else {"w": t, "s": None, "e": None} for i, t in enumerate(toks)]
last = max(m) if m else -1
if "--estimate" in sys.argv:
    seen = [W[m[i]] for i in m]
    rate = sum(x["e"] - x["s"] for x in seen) / max(1, sum(len(norm(toks[i])) for i in m))  # s par lettre
    t = words[last]["e"]
    for i in range(last + 1, len(words)):
        p = words[i - 1]["w"]
        t += 0.42 if re.search(r"[.!?»]$", p) else 0.2 if re.search(r"[,:]$", p) else 0.02
        d = min(0.62, max(0.12, rate * len(norm(words[i]["w"])) * 1.05))
        words[i]["s"], words[i]["e"] = round(t, 3), round(t + d, 3); t += d
for i, w in enumerate(words):  # interpolation des trous restants
    if w["s"] is None:
        p = words[i - 1]; n = next(x for x in words[i + 1:] if x["s"] is not None)
        w["s"] = p["e"]; w["e"] = max(w["s"] + 0.08, n["s"] - 0.01)
json.dump(words, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"{len(m)}/{len(toks)} mots appariés, fin {words[-1]['e']:.2f} s")
