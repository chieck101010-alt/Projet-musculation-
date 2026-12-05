# Génère la voix off avec ElevenLabs (voix et réglages ci-dessous) et écrit les temps de chaque mot pour le montage.
# Les temps viennent de l'alignement lettre par lettre renvoyé par ElevenLabs : pas besoin de Whisper.
# La clé n'est jamais écrite ici : le proxy de la session l'ajoute aux requêtes vers api.elevenlabs.io.
# usage : python3 voix_elevenlabs.py texte.txt sortie_sans_extension [--essai N] [--voix ID] [--vitesse V] [--seed N]
#   --essai N : seulement les N premières phrases ; --voix : autre voix que celle par défaut
# Abonnement Starter : les voix de la bibliothèque (françaises natives) sont utilisables.
import json, re, sys, base64, subprocess, tempfile, os

VOICE = "ecxPjiGTvAfpGEams6ec"  # Paul K — French Ad & Trailer Voice (voix pro de la bibliothèque, choisie par l'utilisateur le 4 déc. 2026)
MODEL = "eleven_v4"
SETTINGS = {"stability": 0.5, "similarity_boost": 0.75, "style": 0.0, "use_speaker_boost": True, "speed": 1.0}  # réglages de l'extrait envoyé par l'utilisateur (s50, sim75, v4)

txt_path, out = sys.argv[1], sys.argv[2]
if "--voix" in sys.argv: VOICE = sys.argv[sys.argv.index("--voix") + 1]
if "--vitesse" in sys.argv: SETTINGS["speed"] = float(sys.argv[sys.argv.index("--vitesse") + 1])  # 0,7 à 1,2
text = open(txt_path, encoding="utf-8").read().replace(" ", " ").strip()
if "--essai" in sys.argv:
    n = int(sys.argv[sys.argv.index("--essai") + 1])
    text = " ".join(re.split(r"(?<=[.!?»])\s+", text)[:n])
print(len(text), "caractères envoyés")

SEED = int(sys.argv[sys.argv.index("--seed") + 1]) if "--seed" in sys.argv else 1930
body = {"text": text, "model_id": MODEL, "language_code": "fr", "voice_settings": SETTINGS, "seed": SEED}
with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
    json.dump(body, f, ensure_ascii=False); bp = f.name
r = subprocess.run(["curl", "-sS", "-A", "ShortVideoResearch/1.0", "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json",
                    "--data-binary", "@" + bp,
                    f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128"],
                   capture_output=True, text=True)
os.unlink(bp)
try:
    d = json.loads(r.stdout)
except Exception:
    sys.exit("réponse illisible : " + r.stdout[:300] + r.stderr[:300])
if "audio_base64" not in d:
    sys.exit("refusé : " + json.dumps(d.get("detail", d), ensure_ascii=False)[:400])
open(out + ".mp3", "wb").write(base64.b64decode(d["audio_base64"]))
al = d.get("alignment") or d["normalized_alignment"]
json.dump(al, open(out + "_alignment.json", "w", encoding="utf-8"), ensure_ascii=False)

# lettres -> mots (même découpage que words_from_take.py : la ponctuation isolée rejoint le mot voisin)
chars, cs, ce = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
spoken = "".join(chars)
toks, spans, i = [], [], 0
for m in re.finditer(r"\S+", spoken):
    t, a, b = m.group(), m.start(), m.end() - 1
    if toks and (toks[-1].endswith("«") or not re.search(r"\w", t)):
        toks[-1] += " " + t; spans[-1][1] = b
    else:
        toks.append(t); spans.append([a, b])
words = []
for t, (a, b) in zip(toks, spans):
    # le début et la fin d'un mot se prennent sur ses lettres, pas sur la ponctuation qui l'entoure
    idx = [k for k in range(a, b + 1) if re.match(r"\w", chars[k])] or list(range(a, b + 1))
    words.append({"w": t, "s": round(cs[idx[0]], 3), "e": round(ce[idx[-1]], 3)})
json.dump(words, open(out + "_words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out + ".mp3"],
                     capture_output=True, text=True).stdout.strip()
print(f"ok : {out}.mp3 ({dur} s), {len(words)} mots horodatés")
