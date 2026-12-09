"""Maison Preston — génération des bruitages ElevenLabs (Sound Effects v2).

Chaque son est généré en 2 variantes ; on choisit ensuite la meilleure à l'écoute
des mesures (attaque, crête, durée). Les fichiers existants ne sont pas régénérés.
Usage : python3 scripts/sons_elevenlabs.py [nom ...]
"""
import json
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "audio" / "sfx"
OUT.mkdir(parents=True, exist_ok=True)
API = "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192"

SONS = {
    "tick_open": (1.5, "A single crisp mechanical luxury watch tick, close microphone, extremely detailed metallic transient, dry, silent background"),
    "glint": (2.0, "Delicate crystalline shimmer, a soft glassy sparkle swell like light gliding across polished steel and sapphire crystal, airy and elegant, no music"),
    "unlock": (2.0, "Precise metallic click of a luxury watch case unlocking, followed by the smooth slide of a sapphire crystal glass lifting off, close-mic foley, clean"),
    "parts": (3.0, "Luxury watch parts separating in slow motion: soft metallic clinks, tiny screws releasing, delicate precise mechanical clicks, refined close-mic foley"),
    "whoosh_in": (1.5, "Soft deep cinematic air whoosh pulling inward, smooth and velvety, subtle low tail, elegant"),
    "balance": (4.0, "Macro close-up of a mechanical watch movement ticking: balance wheel and escapement, fast detailed metallic tick-tock, very intimate, dry"),
    "gears": (4.0, "Tiny precision gears turning and meshing, soft mechanical whirring and fine ratcheting, watchmaker macro foley, subtle and clean"),
    "whoosh_out": (1.5, "Short soft rising air swell whoosh, smooth, cinematic, ending cleanly"),
    "reassembly": (2.5, "Rapid cascade of precise metallic clicks as luxury watch components snap back together one after another, refined close-mic foley"),
    "lock": (1.0, "One solid deep metallic clack of a luxury watch case closing shut, crisp, satisfying, short, close-mic"),
    "impact": (3.0, "Deep soft cinematic low boom impact with a long elegant tail, warm sub bass, clean, no distortion"),
    "logo": (3.5, "Luxurious sonic logo: a soft felt impact followed by a delicate metallic chime shimmer with a long reverb tail, premium brand signature, elegant"),
    "rotation": (3.0, "Very subtle smooth metallic sliding hum, slow rotation of polished steel, airy and quiet"),
}
VARIANTES = 2


def generer(nom, duree, texte, idx):
    dest = OUT / f"{nom}_{idx}.mp3"
    if dest.exists() and dest.stat().st_size > 1000:
        return dest, False
    body = json.dumps({"text": texte, "duration_seconds": duree, "prompt_influence": 0.6,
                       "model_id": "eleven_text_to_sound_v2"}).encode()
    req = urllib.request.Request(API, data=body, method="POST",
                                 headers={"Content-Type": "application/json", "xi-api-key": "proxy"})
    with urllib.request.urlopen(req, timeout=120) as r:
        dest.write_bytes(r.read())
    return dest, True


def credits():
    with urllib.request.urlopen("https://api.elevenlabs.io/v1/user/subscription", timeout=30) as r:
        return json.load(r)["character_count"]


if __name__ == "__main__":
    noms = sys.argv[1:] or list(SONS)
    avant = credits()
    for nom in noms:
        duree, texte = SONS[nom]
        for i in range(1, VARIANTES + 1):
            dest, neuf = generer(nom, duree, texte, i)
            dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(dest)],
                                 capture_output=True, text=True).stdout.strip()
            print(f"{'nouveau' if neuf else 'existant'} {dest.name} {dur}s", flush=True)
    print(f"crédits consommés pendant ce lancement : {credits() - avant} (compteur {credits()})")
