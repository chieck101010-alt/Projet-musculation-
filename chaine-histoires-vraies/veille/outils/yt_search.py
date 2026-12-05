"""Recherche YouTube publique (page de resultats) : videos de moins de 3 min mises en ligne cette semaine / ce mois-ci.
Sort les shorts (id, titre, vues affichees). La date exacte et la chaine se lisent ensuite avec yt_video.py.
Usage : python -I yt_search.py <fr|us> <week|month> "<requete>" [max]"""
import json, re, sys, urllib.parse, urllib.request

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
SP = {"week": "EgQIAxgE", "month": "EgQIBBgE"}  # periode + moins de 3 min


def walk(o, key):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                yield v
            yield from walk(v, key)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v, key)


def txt(o):
    if not o:
        return None
    if "simpleText" in o:
        return o["simpleText"]
    return "".join(r.get("text", "") for r in o.get("runs", []))


reg, per, q = sys.argv[1], sys.argv[2], sys.argv[3]
mx = int(sys.argv[4]) if len(sys.argv) > 4 else 30
hl, gl = ("fr", "FR") if reg == "fr" else ("en", "US")
url = f"https://www.youtube.com/results?search_query={urllib.parse.quote(q)}&sp={SP[per]}&hl={hl}&gl={gl}"
h = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": f"{hl}-{gl}"}), timeout=40).read().decode("utf-8", "replace")
d = json.loads(re.search(r"var ytInitialData = (\{.*?\});</script>", h, re.S).group(1))
seen, n = set(), 0
for v in walk(d, "videoRenderer"):
    vid = v.get("videoId")
    if vid in seen:
        continue
    seen.add(vid)
    print(json.dumps({"id": vid, "title": txt(v.get("title")), "channel": txt(v.get("ownerText")),
                      "views_txt": txt(v.get("viewCountText")), "age": txt(v.get("publishedTimeText")),
                      "len": txt(v.get("lengthText"))}, ensure_ascii=False))
    n += 1
for r in walk(d, "shortsLockupViewModel"):
    vid = next(walk(r, "videoId"), None)
    if vid in seen or vid is None:
        continue
    seen.add(vid)
    ov = r.get("overlayMetadata", {})
    print(json.dumps({"id": vid, "title": (ov.get("primaryText") or {}).get("content"),
                      "views_txt": (ov.get("secondaryText") or {}).get("content"), "len": "short"}, ensure_ascii=False))
    n += 1
    if n >= mx:
        break
