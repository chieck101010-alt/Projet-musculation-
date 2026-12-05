"""Lit la page publique d'un profil TikTok (HTML seul) : abonnes, j'aime, nombre de videos.
Ne lit pas la liste des videos (pas disponible dans le HTML public).
Usage : python -I tt_profile_html.py <handle> [<handle> ...] -> JSON lines"""
import json, re, sys, time, urllib.request

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
for h in sys.argv[1:]:
    rec = {"handle": h, "url": f"https://www.tiktok.com/@{h}"}
    try:
        req = urllib.request.Request(rec["url"], headers={"User-Agent": UA, "Accept-Language": "fr-FR,fr;q=0.9"})
        html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
        m = re.search(r'<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)</script>', html, re.S)
        ud = json.loads(m.group(1))["__DEFAULT_SCOPE__"].get("webapp.user-detail", {})
        ui = ud.get("userInfo")
        if not ui:
            rec["status"] = ud.get("statusCode", "introuvable")
        else:
            st = ui.get("statsV2") or ui.get("stats")
            rec.update({"nom": ui["user"].get("nickname"), "bio": (ui["user"].get("signature") or "")[:120],
                        "abonnes": int(st.get("followerCount", 0)), "jaime": int(st.get("heartCount", st.get("heart", 0))),
                        "videos": int(st.get("videoCount", 0))})
            if rec["videos"]:
                rec["jaime_par_video"] = rec["jaime"] // rec["videos"]
    except Exception as e:
        rec["erreur"] = str(e)[:100]
    print(json.dumps(rec, ensure_ascii=False), flush=True)
    time.sleep(1.5)
