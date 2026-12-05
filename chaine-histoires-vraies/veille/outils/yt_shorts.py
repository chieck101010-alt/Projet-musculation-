"""Lit la page /shorts d'une chaine YouTube : abonnes + liste des shorts recents (id, titre, vues affichees).
Usage : python -I yt_shorts.py <handle> <out.json>"""
import json, os, re, sys, urllib.request
HL = os.environ.get("YTHL", "fr")

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "fr-FR,fr;q=0.9" if HL == "fr" else "en-US,en;q=0.9"})
    return urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "replace")


def initial_data(html):
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html, re.S)
    if not m:
        m = re.search(r"ytInitialData\"\]\s*=\s*(\{.*?\});", html, re.S)
    return json.loads(m.group(1)) if m else None


def walk(o, key):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                yield v
            yield from walk(v, key)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v, key)


def parse_views(s):
    if not s:
        return None
    s = s.replace(",", "").replace(" ", " ").strip()
    m = re.match(r"([\d.]+)\s*([KMB]?)", s)
    if not m:
        return None
    n = float(m.group(1))
    return int(n * {"": 1, "K": 1e3, "M": 1e6, "B": 1e9}[m.group(2)])


def main(handle, out):
    path = f"channel/{handle}" if handle.startswith("UC") and len(handle) == 24 else f"@{handle}"
    html = get(f"https://www.youtube.com/{path}/shorts?hl=" + ("fr&gl=FR" if HL == "fr" else "en&gl=US"))
    d = initial_data(html)
    m = re.search(r'"accessibilityLabel":"([^"]{1,40}?(?:abonnés|subscribers))', html)
    subs = m.group(1).replace("\u2019", "'") if m else None
    shorts = []
    for r in walk(d, "shortsLockupViewModel"):
        vid = None
        for e in walk(r, "videoId"):
            vid = e
            break
        title = None
        ov = r.get("overlayMetadata", {})
        title = (ov.get("primaryText") or {}).get("content")
        views = (ov.get("secondaryText") or {}).get("content")
        shorts.append({"id": vid, "title": title, "views_txt": views, "views": parse_views(views)})
    json.dump({"handle": handle, "subs": subs, "shorts": shorts}, open(out, "w"), ensure_ascii=False, indent=1)
    print(handle, subs, len(shorts))
    for s in shorts[:30]:
        print(" ", s["id"], s["views_txt"], "|", (s["title"] or "")[:80])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
