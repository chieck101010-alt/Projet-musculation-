# Génère les bruitages ElevenLabs (le proxy injecte la clé) : python3 gen_sfx.py [id ...]
import json, sys, subprocess, os
L = json.load(open("sfx_list.json")); want = set(sys.argv[1:])
for s in L:
    out = f"sfx/{s['id']}.mp3"
    if (want and s["id"] not in want) or (not want and os.path.exists(out)): continue
    body = json.dumps({"text": s["t"], "duration_seconds": s["d"], "prompt_influence": s["p"]})
    r = subprocess.run(["curl", "-s", "-o", out, "-w", "%{http_code}", "-X", "POST", "https://api.elevenlabs.io/v1/sound-generation",
        "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json", "--data-binary", body], capture_output=True, text=True)
    print(s["id"], r.stdout, os.path.getsize(out))
