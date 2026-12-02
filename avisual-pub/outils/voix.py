"""Voix off Avisual : génère une prise ElevenLabs (avec horodatage), la découpe en 4 phrases,
les place sur le film et écrit les sous-titres mot à mot.

Usage : python3 outils/voix.py <voice_id> [--reuse]
  --reuse : ne régénère pas, réutilise assets/audio/voix/prise.mp3 + prise.align.json
Sorties : assets/audio/voix/phrase-1..4.wav, outils/voix-placement.json, outils/sous-titres.json
"""
import json, subprocess, sys, base64, urllib.request, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "audio" / "voix"
OUT.mkdir(parents=True, exist_ok=True)

PHRASES = [
    "En plein service, qui répond à vos avis Google ?",
    "Avisual répond aux avis positifs avec votre ton, directement sur votre fiche Google.",
    "Un client est déçu ? Vous recevez une proposition par SMS et vous gardez le dernier mot.",
    "Avisual, pour les commerces de quartier.",
]
# début de chaque phrase dans le film (s)
PLACE = [0.35, 4.55, 12.35, 22.35]
# groupes de sous-titres (2 à 4 mots) par phrase ; la phrase 1 est déjà l'accroche à l'écran
GROUPES = [
    None,
    [["Avisual", "répond"], ["aux", "avis", "positifs"], ["avec", "votre", "ton,"], ["directement", "sur"], ["votre", "fiche", "Google."]],
    [["Un", "client", "est", "déçu ?"], ["Vous", "recevez"], ["une", "proposition"], ["par", "SMS"], ["et", "vous", "gardez"], ["le", "dernier", "mot."]],
    [["Avisual,"], ["pour", "les", "commerces"], ["de", "quartier."]],
]
TEXT = " ".join(PHRASES)


def generate(voice):
    body = {"text": TEXT, "model_id": "eleven_multilingual_v2", "language_code": "fr",
            "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True, "speed": 1.03}}
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(), headers={"xi-api-key": "dummy", "Content-Type": "application/json"})
    d = json.load(urllib.request.urlopen(req, timeout=180))
    (OUT / "prise.mp3").write_bytes(base64.b64decode(d["audio_base64"]))
    (OUT / "prise.align.json").write_text(json.dumps(d["alignment"], ensure_ascii=False))


def words(al):
    """mots (séparés par des espaces) avec leur début/fin dans la prise"""
    ch, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    out, cur = [], None
    for c, s, e in zip(ch, st, en):
        if c.isspace():
            if cur: out.append(cur); cur = None
            continue
        if cur is None: cur = {"text": "", "start": s, "end": e}
        cur["text"] += c; cur["end"] = e
    if cur: out.append(cur)
    return out


def main():
    voice = sys.argv[1]
    if "--reuse" not in sys.argv:
        generate(voice)
    al = json.loads((OUT / "prise.align.json").read_text())
    ws = words(al)
    # « déçu ? » : le point d'interrogation est un mot à part dans l'alignement -> on le recolle
    merged = []
    for w in ws:
        if w["text"] in ("?", "!", ":", ";") and merged:
            merged[-1]["text"] += " " + w["text"]; merged[-1]["end"] = w["end"]
        else:
            merged.append(w)
    ws = merged
    counts = [len(p.replace(" ?", "").replace(" !", "").split()) for p in PHRASES]
    idx, placement, caps = 0, [], []
    for n, (count, at) in enumerate(zip(counts, PLACE), 1):
        seg = ws[idx: idx + count]; idx += count
        a = max(0.0, seg[0]["start"] - 0.06); b = seg[-1]["end"] + 0.12
        f = OUT / f"phrase-{n}.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(OUT / "prise.mp3"), "-ss", f"{a:.3f}", "-to", f"{b:.3f}",
                        "-af", "afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse", "-ar", "48000", "-ac", "2", str(f)], check=True)
        offset = at - a
        placement.append({"id": f"voix-{n}", "src": f"assets/audio/voix/phrase-{n}.wav", "start": round(at, 3), "duration": round(b - a, 3),
                          "words": [{"text": w["text"], "start": round(w["start"] + offset, 3), "end": round(w["end"] + offset, 3)} for w in seg]})
        if GROUPES[n - 1]:
            k = 0
            for g in GROUPES[n - 1]:
                gw = seg[k: k + len(g)]; k += len(g)
                caps.append({"text": " ".join(g).replace(" ?", " ?"), "start": round(gw[0]["start"] + offset - 0.05, 3), "end": round(gw[-1]["end"] + offset + 0.12, 3)})
    # un groupe ne déborde jamais sur le suivant
    for i in range(len(caps) - 1):
        caps[i]["end"] = min(caps[i]["end"], caps[i + 1]["start"])
    (ROOT / "outils" / "voix-placement.json").write_text(json.dumps(placement, ensure_ascii=False, indent=1))
    (ROOT / "outils" / "sous-titres.json").write_text(json.dumps(caps, ensure_ascii=False, indent=1))
    for p in placement:
        print(p["id"], p["start"], "->", round(p["start"] + p["duration"], 2), " ".join(f'{w["text"]}@{w["start"]}' for w in p["words"]))


if __name__ == "__main__":
    main()
