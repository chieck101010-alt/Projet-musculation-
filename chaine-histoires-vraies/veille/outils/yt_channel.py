"""Releve d'une chaine YouTube : abonnes + ses N derniers shorts (date, vues exactes) + moyenne/mediane recentes.
Usage : python -I yt_channel.py <handle|UCid> <N> <out.json>"""
import json, re, statistics, subprocess, sys, os
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
handle, N, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
tmp = out + ".list.json"
subprocess.run([sys.executable, "-I", f"{HERE}/yt_shorts.py", handle, tmp], check=True, capture_output=True)
lst = json.load(open(tmp))
html_subs = lst.get("subs")
ids = [s["id"] for s in lst["shorts"][:N]]
res = subprocess.run([sys.executable, "-I", f"{HERE}/yt_video.py", *ids], check=True, capture_output=True, text=True)
vids = [json.loads(l) for l in res.stdout.splitlines() if l.strip()]
titles = {s["id"]: s["title"] for s in lst["shorts"]}
for v in vids:
    v["title"] = titles.get(v["id"]) or v.get("title")
views = [v["views"] for v in vids if v.get("views")]
today = date.today()
def age(v):
    try:
        return (today - date.fromisoformat(v["date"])).days
    except Exception:
        return None
rec = {"handle": handle, "url": f"https://www.youtube.com/@{handle}" if not handle.startswith("UC") else f"https://www.youtube.com/channel/{handle}",
       "subs": html_subs, "releve": today.isoformat(), "n": len(vids),
       "posts_7j": sum(1 for v in vids if age(v) is not None and age(v) <= 7),
       "posts_30j": sum(1 for v in vids if age(v) is not None and age(v) <= 30),
       "moyenne": int(statistics.mean(views)) if views else None,
       "mediane": int(statistics.median(views)) if views else None,
       "videos": vids}
json.dump(rec, open(out, "w"), ensure_ascii=False, indent=1)
print(f"{handle} | abonnés {html_subs} | {len(vids)} shorts relevés | 7 j: {rec['posts_7j']} | 30 j: {rec['posts_30j']} | moyenne {rec['moyenne']:,} | médiane {rec['mediane']:,}" if views else f"{handle} : pas de donnees")
for v in sorted(vids, key=lambda v: -(v.get("views") or 0))[:4]:
    if v.get("views"):
        print(f"   {v['date']} | {v['views']:,} | x{v['views']/rec['mediane']:.1f} médiane | {v['url']} | {(v['title'] or '')[:70]}")
