# Essais de musique ElevenLabs Music (music_v1, instrumental) : python3 gen_music.py
# La clé n'est jamais écrite ici : le proxy de la session l'ajoute aux requêtes vers api.elevenlabs.io.
import json, subprocess, sys
ESSAIS = {
 "musique_A_chiptune_funk": "Instrumental comedic mystery music for a funny true story about a 2010 computer geek who pays for two pizzas with bitcoin: playful 8-bit chiptune lead melody, funky slap bass, pizzicato strings, light snappy drums, sneaky and mischievous, 95 BPM, steady groove with no breaks or silences, the energy lifts a notch around 40 seconds, no vocals.",
 "musique_B_geek_caper": "Instrumental cartoon caper music with a late-night nerdy vibe: retro video-game synth arpeggios, plucked pizzicato strings, groovy funk bass guitar, muted brass stabs, tight light drums, mysterious but funny, 95 BPM, constant groove with no breaks or silences, a bigger triumphant lift around 40 seconds, no vocals.",
}
want = set(sys.argv[1:])
for name, prompt in ESSAIS.items():
    if want and name not in want: continue
    body = json.dumps({"prompt": prompt, "music_length_ms": 60000, "model_id": "music_v1", "force_instrumental": True})
    r = subprocess.run(["curl", "-sS", "-o", name + ".mp3", "-w", "%{http_code}", "-X", "POST",
                        "https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128",
                        "-A", "ShortVideoResearch/1.0", "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json",
                        "--data-binary", body], capture_output=True, text=True)
    print(name, r.stdout, r.stderr[:200])
