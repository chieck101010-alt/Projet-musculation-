---
name: shorts-anime
description: Make a 35-70 s vertical cartoon story short (default 40 s, French voice-over, burned-in one-word captions) in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, 3D world with thin black ink lines, gliding ease-in-out cameras, narrator, SFX on action words, continuous cartoon score), rendered with three.js inside Remotion, with every look/edit/sound number taken from references/BIBLE_STYLE.md (measured frame by frame on the user's two reference shorts, samurai bomb + space toilet). Use when the user asks for a « short animé », « short d'histoire vraie », « dans le style des shorts samouraïs / vaisseau spatial », « personnages cartoon dans un monde 3D », a history/science fact short with cartoon characters in 3D, another video "like the bridge video", or to measure new reference shorts for this style.
---

# Cartoon 3D story short (three.js + Remotion)

> Installed in this repo as `shorts-anime` from github.com/mromidev/claude-animated-shorts (MIT).
> The reference frames and contact sheets (`references/frames/`, `references/sheets/`, ~18 MB of a third-party channel's frames) are intentionally NOT copied here; clone the source repo locally if a look-match pass needs them, and never commit them.
> The repo's CLAUDE.md wins over the rules below (French, subtitles, voice via FLORA/ElevenLabs, price before any paid generation, storyboard validation first).

Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound: `~/bridge-short/`.
- Style research: `references/`.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

**Référence de style prioritaire : `references/BIBLE_STYLE.md`.** Elle a été mesurée image par image le 2026-12-03 sur les deux shorts de référence de l'utilisateur. Chaque chiffre de montage, caméra, contour, contraste, sous-titre et son vient de là. `STYLE_BIBLE.md` et `reports/` restent valables là où la bible ne dit rien.

Règles de cet utilisateur (le CLAUDE.md du dépôt passe avant tout) :
- **Avant de produire.**
  - Faire l'inventaire des outils et des skills (CLAUDE.md § 2 bis).
  - Présenter le concept, le script, le storyboard et les choix artistiques.
  - Ne produire **qu'après validation**.
  - Annoncer le prix avant toute génération payante : voix ElevenLabs, images ou vidéos IA.
- **Voix off en français** par défaut, sauf demande contraire.
  - Un seul narrateur au ton égal, qui démarre à l'image 0.
  - Débit de 3,4 à 3,7 mots/s, soit 135-145 mots pour 40 s.
  - Voix naturelle : ElevenLabs (connecté via `api.elevenlabs.io`) ou FLORA. Jamais de voix robotique sans l'avoir proposé d'abord.
- **Durée** : 40 s par défaut (35-45 s), ou 55-70 s si le brief le demande.
- **Sous-titres incrustés obligatoires**, selon la bible § 7 :
  - 1 mot à la fois (2 si les mots sont courts), environ 2,8 sous-titres par seconde ;
  - Montserrat ExtraBold, corps 74 px, blanc, contour noir de 7 px, ombre dure décalée de 2 px en x et 6 px en y ;
  - centrés, centre à y = 1350 sur 1920 ;
  - changement sec, 0 à 1 image avant le mot.
  - Cette règle remplace l'ancienne règle « no captions ».
- **Les blagues sont des faits réels sourcés.** Les sources vont en tête de `SCRIPT.md`.
- **Mix (bible § 8)** :
  - musique continue à -19 dB sous la voix ;
  - bruitages à -14 dB sous la voix en médiane, climax à 0 dB ;
  - environ 6 bruitages par 10 s, calés à ±100 ms du mot d'action ;
  - livraison à -14 LUFS intégré, LRA 2-3 LU.
- **Export** : 1080x1920, 30 i/s, H.264. Le 2K (1440x2560, `--scale 1.3333`) est en option.
- **Contrôle qualité** : mesurer notre rendu avec `measure_refs.py` et comparer aux cibles de la bible (§ « Mesurer »). Un vérificateur Opus en option pour le look.
- **Enregistrer après chaque étape** : commit et push sur la branche de la session.
- « Just do it » une fois le script et le storyboard validés. Seules les actions payantes demandent encore un accord.

## Pipeline
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script.** En français pour 40 s : 135-145 mots. Version longue : 3,4-3,6 mots/s sur 55-70 s.
   - **Formule mesurée sur les références (bible § 2) :**
     1. Accroche-paradoxe de 10-14 mots, avant 3 s.
     2. « Tu vois, » puis le contexte (vers 2,5-3 s).
     3. Une montée en 3 à 5 temps, avec de courtes répliques au style direct.
     4. La question-mystère, puis « Eh bien, » et le mécanisme avec une comparaison du quotidien. Entre 55 et 70 % de la durée.
     5. La chute dans la dernière phrase. L'image finale montre la conséquence.
   - Phrases de 10 à 13 mots en médiane.
   - Ancienne formule du pont, toujours utilisable :
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
3. **Voice.** Record or generate `voice.wav`, then make its word timings `words.json` (any speech-to-text with word times).
   - Put them in the project folder, e.g. `<projet>/voice/`.
   - Pour des temps par mot gratuits : `faster-whisper` en local, modèle `small` (`language="fr"`, `word_timestamps=True`). Passer l'audio en tableau numpy, car `av` peut planter.
   - Hand-fix the word timings. Everything is timed to words.json: shots, captions and SFX.
4. **Shot plan** in `story.ts`: copy `templates/bridge/` (the final bridge source, same as `src/videos/bridge/` of your Remotion project) to `src/videos/<name>/`, register a new composition next to `BridgeShort` in `src/Root.tsx`, and rename it.
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
   - **Montage (bible § 3)** pour 40 s : environ 7 transitions, première coupe avant 1,2 s.
     - Un ou deux plans-séquences de 8 à 12 s, où la caméra vole d'un sujet à l'autre, passe dans un objet ou sort par un hublot.
     - Une rafale finale de 3 ou 4 plans de 0,7 à 2 s.
     - Un fondu de 5 à 7 i aux changements de lieu, un flash blanc (6 i de montée, 9 i de descente) sur le climax.
     - Un changement visuel (coupe ou pic de caméra) environ toutes les 1,3 s.
   - **Caméra (bible § 4)** :
     - mouvements ease-in-out symétriques de 28 à 32 i, avec un pic médian d'environ 25 px/i à 1080 (p90 60-85) ;
     - 4 à 7 mouvements par 10 s, et jamais plus de 2,5 s sous 3 px/i ;
     - poussée avant de +0,02 à +0,1 %/i pendant les calmes, deux fois plus de zooms avant que de zooms arrière ;
     - roulis médian de 1,5-2°, 25-40 % des images au-delà de 3°.
4b. **Sous-titres** (bible § 7).
   - Ajouter un calque Remotion au-dessus du rendu three.js, piloté par `words.json`.
   - Un mot par sous-titre (ou deux mots courts), affiché du début du mot (moins une image) jusqu'au mot suivant.
   - Mise en forme :
     - Montserrat ExtraBold, 74 px à 1080 de large, `#FFFFFF` ;
     - `-webkit-text-stroke` 7 px noir, ou plutôt 8 `text-shadow` pour un contour propre ;
     - ombre dure `2px 6px 0 #000` ;
     - centré, ligne centrée à y = 1350, largeur maximale 560 px.
   - Garder la ponctuation et la casse de phrase. Aucune animation d'entrée.
   - Tous les px se mettent à l'échelle `height / 1920`.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters.**
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library.
   - `cast.ts`: camera-facing billboards, crowds, effect cards, blinks, walk cycles. All billboards go on the `NOINK` layer.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`~/bridge-short/audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py).
   - Event table → synthesized SFX plus an original score ducked under the voice.
   - **Chiffres de la bible (§ 8).**
     - Environ 6 bruitages par 10 s, calés sur le **mot d'action** à ±100 ms, et pas sur les coupes.
     - Courts (0,2 s) en majorité ; longs (1,5-2,7 s) pour les actions continues.
     - Présents 20-25 % du temps. Pic médian à -14 dB sous la voix, un seul climax à 0 dB.
     - Musique continue de 90 à 100 BPM (pincés en mode « mystère comique »), à -19 dB sous la voix, sans aucun silence ≥ 0,25 s.
     - Mix final à -14 LUFS, LRA 2-3 LU.
   - Préférer de vrais bruitages (ElevenLabs Sound Effects ou FLORA) à la synthèse quand la qualité compte. Annoncer le prix avant.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
9. **Look checks.** Run `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`.
   - Set `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
10. **Final render.**
    - `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333`
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets.
    - Fix anything it finds, then run a deep Opus audit.
11. **Deliver.** SendUserFile the final mp4, update memory, write notes.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
Start every new short from `templates/bridge/` (copy to `src/videos/<name>/`): the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Cibles mesurées sur les 2 références de l'utilisateur (bible du 2026-12-03 ; elles priment sur la section suivante)
- **Contours.**
  - Personnages : trait variable, environ 6 px en haut, 6-9 px sur les côtés, 13-15 px en bas (côté ombre), soit environ 2,5 / 3-3,5 / 6 % de la largeur du visage.
  - Décor 3D, membres en bâton et petits détails : 3,5-4 px.
  - Visages blancs à une luminance ≥ 0,95 (0,97-0,99 mesuré, plus clair que l'ancien 0,93).
- **Contraste.**
  - Nuit terrestre : luminance moyenne d'environ 0,30, écart-type 0,17, noirs relevés (p2 ≈ 0,10, bleu-gris), blancs p98 ≈ 0,92.
  - Espace : luminance moyenne d'environ 0,23, écart-type 0,23, vrais noirs (p2 ≈ 0,005), p98 ≈ 0,96.
  - Saturation HSV 0,38-0,53, chroma p90 26-28.
  - Base froide sur environ 75 % de l'image, avec un ou deux accents chauds saturés (feu, orange, jaune).
- **Caméra et montage** : voir le pipeline, étape 4. Plans médians de 2,2-3,2 s, mais des plans-séquences de 11-15 s ; pic de mouvement d'environ 25 px/i à 1080, en ease-in-out de 28 à 32 i.
- **Sous-titres et son** : étapes 4b (sous-titres) et 8 (son), et bible § 7-8.

## Mesurer de nouvelles références (ou notre propre rendu, pour le contrôle qualité)
1. Copier les vidéos dans le scratchpad, **jamais dans le dépôt**.
2. Lancer `python -I templates/scripts/measure_refs.py ref.mp4 meas/`. Il écrit un JSON par image avec :
   - les coupes (mad, hcorr) ;
   - la caméra (tx, ty, zoom, rot, vitesse en px/i à 1080) ;
   - le roulis ;
   - l'étalonnage (luminance, p2-p98, saturation, chroma) ;
   - les sous-titres (boîte, hauteur des lettres) ;
   - les contours des visages (toutes les 5 images) et les lignes fines (toutes les 10 images).
3. **Vérifier chaque transition à l'œil.** Faire des bandes de 7 à 12 vignettes autour des pics de `mad`. Les écrans qui changent, les étincelles et les éclats lumineux dans les tuyaux donnent de faux positifs.
4. Séparer le son : `ffmpeg -ar 44100 -ac 2`, puis `python -I templates/scripts/separate_voice.py Kim_Vocal_2.onnx in.wav out 7680`.
   - Le modèle se télécharge depuis huggingface.co/ModernMube/HTDemucs_onnx. dl.fbaipublicfiles.com et download.pytorch.org sont bloqués ici, mais onnxruntime suffit.
   - Ensuite : LUFS avec `ffmpeg ebur128` sur le mix, la voix et le fond. Bruitages : bouffées de bruit au-dessus de 4 kHz, à +12 dB sur le fond. Calage : distance au mot Whisper le plus proche.
5. Reporter les chiffres dans `references/BIBLE_STYLE.md` et les données brutes dans `references/mesures/`.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into `the temp folder\remotion-webpack-bundle-*` and never deletes it. 60+ GB filled the system drive during the bridge passes and a render died with ENOSPC. Always render with `export TEMP='<big drive>/remotion-tmp' TMP='<big drive>/remotion-tmp'` (bridge-stills.mjs sets it itself) and ask the user before deleting old bundle folders in the shared the temp folder (auto mode blocks the sweep). <big drive>/remotion-tmp fills too (~500 folders / 110 GB after the 4 bridge rounds): when a project is finished and nothing is rendering, delete its `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- In JS strings write `"<big drive>/remotion-tmp"`, never `"<big drive>\remotion-tmp"` (`\r` becomes a carriage return).
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
