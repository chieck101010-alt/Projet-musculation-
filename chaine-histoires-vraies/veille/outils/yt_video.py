"""Lit la page d'un short YouTube : date de publication + vues exactes + chaine.
Usage : python -I yt_video.py <id> [<id> ...]  -> JSON lines"""
import json, re, sys, urllib.request
from datetime import datetime

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-US,en;q=0.9"})
    return urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "replace")


for vid in sys.argv[1:]:
    rec = {"id": vid, "url": f"https://www.youtube.com/shorts/{vid}"}
    try:
        h = get(rec["url"])
        m = re.search(r'"videoDescriptionHeaderRenderer":\{(.{0,3000}?)"factoid"', h, re.S)
        blk = m.group(1) if m else ""
        ch = re.search(r'"channel":\{"simpleText":"((?:[^"\\]|\\.)*)"', blk)
        v = re.search(r'"views":\{"simpleText":"([\d,]+) views?"', blk)
        p = re.search(r'"publishDate":\{"simpleText":"([^"]+)"', blk)
        t = re.search(r'"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"', blk)
        rec["channel"] = json.loads('"' + ch.group(1) + '"') if ch else None
        rec["views"] = int(v.group(1).replace(",", "")) if v else None
        if p:
            try:
                rec["date"] = datetime.strptime(p.group(1), "%b %d, %Y").strftime("%Y-%m-%d")
            except ValueError:
                rec["date"] = p.group(1)
        else:
            rec["date"] = None
        rec["title"] = json.loads('"' + t.group(1) + '"') if t else None
        hd = re.search(r'"canonicalBaseUrl":"/@([^"/]+)"', h)
        rec["handle"] = hd.group(1) if hd else None
    except Exception as e:
        rec["error"] = str(e)[:120]
    print(json.dumps(rec, ensure_ascii=False), flush=True)
