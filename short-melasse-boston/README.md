# « The Molasses Wave » : YouTube Short animé de 60 s

Short vertical 9:16 (1080×1920, 30 i/s, 60,0 s) dans le style « personnages 2D dans un monde 3D encré »
(skill `shorts-anime`, l'équivalent installé de la méthode `ricksclips-short-style` du guide).
Sujet : la vague de mélasse de Boston, 15 janvier 1919. Faits et sources dans `SCRIPT.md`.

## Livrables

| Fichier | Contenu |
|---|---|
| `renders/molasses_wave_short_1080x1920.mp4` | La vidéo finale : voix, musique, bruitages, sous-titres |
| `personnage/expressions_6_transparent.png` | Planche des 6 expressions (joyeux, nerveux, choqué, crie, confus, neutre), fond transparent |
| `personnage/parties_decoupees_transparent.png` | Le personnage découpé : tête, corps, bras, jambes, fond transparent |
| `personnage/poses_marionnette.png` | Les poses de la marionnette articulée utilisées dans le film |
| `SCRIPT.md`, `STORYBOARD.md` | 5 sujets, faits vérifiés, script de 240 mots, découpage en 17 plans |
| `audio/mix.wav` | Mixage final (−14,5 LUFS, −1 dBTP) |

## Comment c'est fabriqué

| Étape | Outil |
|---|---|
| Script, vérification des faits | Recherche web, sources citées dans `SCRIPT.md` |
| Voix off | ElevenLabs (voix « Liam », anglais américain, Multilingual v2), timing de chaque mot (`voice/words.json`) |
| Personnage | Dessiné par le code (Canvas2D, méthode de la skill) : marionnette découpée en tête, corps, bras, jambes, articulée aux épaules, coudes et hanches, avec 6 expressions |
| Décor 3D | three.js dans Remotion : textures peintes par le code (pavés, briques, tuiles, quai), cuve à rivets, métro aérien, caserne, thermomètre, cuisine, tribunal, tonneaux et caisses générés par programmation, fond peint (ciel + port) en 3 versions |
| Lumière | Midi d'hiver → bleu profond progressif sur « You see, » → été doré pour la fin |
| Musique | Pizzicato original synthétisé note par note (moteur audio de la skill) |
| Bruitages | ElevenLabs Sound Effects (21 sons) |
| Montage, sous-titres, rendu | Remotion (sous-titres mot à mot, police Inter Black) + ffmpeg |

## Contrôle qualité (vidéo finale)

| Point vérifié | Résultat |
|---|---|
| Format | H.264 1080×1920, 30 i/s, 1800 images, 60,000 s ; audio AAC 48 kHz stéréo 320 kb/s |
| Volume | −14,5 LUFS intégré, crête −1,0 dBFS (norme YouTube, TikTok, Instagram) |
| Synchro son | Décalage de 0 ms entre la piste du MP4 et le mixage d'origine |
| Sous-titres | 240 mots sur 240, identiques à la voix, calés sur le timing de chaque mot |
| Raccords entre les 3 morceaux de rendu | Continus à 20 s et 40 s, aucun saut |
| Images figées | Aucune |
| Images noires | 0,1 s vers 36,7 s : c'est voulu, la vague recouvre la caméra avant la cuisine |

## Re-rendre

```bash
cd remotion && npm install
node scripts/render.mjs MolassesShort out/final_0.mp4 0-599 1 1
node scripts/render.mjs MolassesShort out/final_1.mp4 600-1199 1 1
node scripts/render.mjs MolassesShort out/final_2.mp4 1200-1799 1 1
bash scripts/assemble.sh
```

## Limites connues

- **Sans Higgsfield**, à la demande : le personnage est dessiné par le code et la voix est une voix ElevenLabs, pas ta voix clonée.
- **Licence** : la voix et les bruitages viennent de l'offre ElevenLabs **gratuite**, qui n'autorise pas l'usage commercial. Pour monétiser la vidéo, passe sur l'offre Starter et régénère la voix et les bruitages pendant l'abonnement.
- **Rendu sans carte graphique** : la 3D est calculée à environ 600×1060 puis agrandie en 1080×1920 ; les sous-titres sont, eux, à pleine résolution. Le flou de profondeur et le halo lumineux de la skill ont été retirés, car ils étaient trop coûteux et incompatibles avec ce mode de rendu.
- **Musique synthétisée** (ton choix, gratuit) plutôt que générée par IA.
