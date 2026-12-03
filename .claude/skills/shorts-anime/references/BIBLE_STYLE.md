# Bible de style — shorts « personnages 2D dans un monde 3D »

Mesurée image par image le 2026-12-03 sur les deux shorts de référence fournis par l'utilisateur :

| Réf | Sujet | Durée | Images |
|---|---|---|---|
| **A** | Camp de samouraïs, nuit, bombe « flying thunder » | 59,07 s | 1 772 |
| **B** | Vaisseau spatial, la chasse d'eau interdite | 61,21 s | 1 836 |

Ces vidéos servent uniquement d'étude privée. On ne les publie pas, on ne les versionne pas, on ne copie ni leurs histoires, ni leurs personnages, ni leurs plans.
Cette bible remplace les « Look targets » de `STYLE_BIBLE.md` partout où les deux se contredisent. `STYLE_BIBLE.md` (étude de 20 vidéos) reste valable pour le reste.

**Unités**
- **px** = pixels ramenés à une image de 1080×1920. Les fichiers source font 576×1024 ; toutes les valeurs ont été multipliées par 1,875.
- **i** = une image à 30 i/s.
- **%H** = pourcentage de la hauteur de l'image.

**Précision**
- Les sources sont en 576p. Une erreur de ±1 pixel source vaut ±1,9 px ici.
- Les temps des mots viennent de Whisper (±50 ms).
- La voix a été séparée de la musique et des bruitages avec un modèle MDX-Net.

**Outils et données**
- Les scripts sont dans `templates/scripts/` : `measure_refs.py` et `separate_voice.py`.
- Les chiffres bruts sont dans `references/mesures/`.

---

## 1. Format

| Mesure | A | B | Cible |
|---|---|---|---|
| Format | vertical 9:16, 30 i/s | idem | 1080×1920, 30 i/s |
| Première image | voix et sous-titre dès l'image 0 | idem | aucune intro, logo ou carton |
| Fin | 0,25 s après le dernier mot | 0,41 s | 0,2 à 0,5 s après le dernier mot, sans outro ni CTA |
| Image finale | explosion (conséquence) | le vaisseau entre les étoiles | la conséquence visuelle de la chute |

## 2. Récit et voix off

| Mesure | A | B | Cible (60 s) | Cible FR (40 s) |
|---|---|---|---|---|
| Débit | 3,62 mots/s | 3,36 mots/s | 3,4-3,6 | 3,4-3,7 mots/s → **135-145 mots** |
| Pauses > 0,25 s | 13, soit 3,9 s au total | 14, soit 4,6 s | ≤ 7 % du temps | ≤ 3 s au total |
| Pause la plus longue | 0,46 s | 0,54 s | ≤ 0,55 s | ≤ 0,5 s |
| Phrase 1 (accroche) | 15 mots | 15 mots | 12-16 mots | 10-14 mots |
| Mots par phrase (p25 / méd. / p75) | 8 / 14 / 17,5 | 5 / 11 / 13 | méd. 11-14 | méd. 10-13 |
| Pivot de contexte « You see, » | 3,9 s (7 %) | 3,9 s (6 %) | 6-7 % | « Tu vois, » vers 2,5-3 s |
| Question-mystère | 41,4 s (70 %) | 33,0 s (54 %) | 54-70 % | 22-28 s |
| Pivot d'explication « Well, » | 42,4 s (72 %) | 35,3 s (58 %) | juste après la question | « Eh bien, » juste après |

**Structure observée dans A et B :**
1. Le paradoxe affirmé comme un fait.
2. « You see, » puis le contexte en deux phrases.
3. Une montée en trois à cinq temps, avec de courtes répliques de personnages au style direct (« Get out of my tent! », « Who flushed? »).
4. La question-mystère.
5. « Well, » puis le mécanisme, avec une comparaison du quotidien (« like thread on a spool », « like a tiny rocket »).
6. La chute dans la dernière phrase. L'image finale montre la conséquence.

**La voix** : un seul narrateur masculin, ton égal, rapide, très compressé (LRA 2,0-2,4 LU).

## 3. Montage : durée des plans et transitions

Toutes les transitions ont été vérifiées à l'œil sur des bandes d'images.

| Mesure | A | B |
|---|---|---|
| Transitions | 11 (8 coupes, 2 fondus, 1 flash) | 10 (7 coupes, 1 fondu, 1 sortie par hublot, 1 raccord de forme) |
| Durée des plans (s), dans l'ordre | 0,83 · 11,60 · 3,33 · 2,33 · 1,00 · 0,53 · 12,67 · 3,13 · 3,67 · 15,17 · 3,33 · 1,47 | 1,17 · 12,80 · 12,80 · 2,13 · 11,20 · 11,93 · 3,70 · 2,17 · 1,50 · 0,73 · 1,07 |
| Médiane / moyenne | 3,2 s / 4,9 s | 2,2 s / 5,6 s |
| Première coupe | 0,83 s | 1,17 s |
| Fondu enchaîné | 5 i (543-547), 5 i (573-577) | 7 i (419-425) |
| Flash blanc final | montée en 6 i, retombée en 9 i, sur l'explosion | — |

**Grammaire du montage :**
- **Deux régimes de plans.**
  - De longs plans-séquences de 11 à 15 s, où la caméra vole d'un sujet à l'autre : suivre la bombe qui roule, monter au-dessus du camp, plonger dans un tuyau.
  - Des rafales de plans courts de 0,5 à 3,7 s, au début (accroche) et à la fin (chute). Le montage accélère toujours sur la fin : 3,7 → 2,2 → 1,5 → 0,7 → 1,1 s dans B.
- **Les transitions sont surtout des mouvements de caméra.** Elles passent dans un objet, sortent par un hublot ou se raccordent sur une forme (la buse du tuyau devient l'amas d'étoiles).
- **Les fondus de 5 à 7 i** servent aux changements de lieu (tente → porte → dehors ; mess → couchettes).
- **Un changement visuel environ toutes les 1,3 s.** Cela compte les coupes et les pics de mouvement de caméra (§ 4).

**Pour 40 s :** environ 7 transitions.
- Premier plan coupé avant 1,2 s.
- Un ou deux plans-séquences de 8 à 12 s.
- Une rafale finale de 3 ou 4 plans de 0,7 à 2 s.
- Un fondu de 5 à 7 i à chaque changement de lieu.

## 4. Caméra

Mesures sur toute l'image, bande des sous-titres exclue (58-82 %H).

| Mesure | A | B | Cible |
|---|---|---|---|
| Immobile (< 0,45 px/i) | 9,6 % | 6,3 % | ≤ 10 % |
| Dérive (0,45-3 px/i) | 25,4 % | 28,0 % | 25-30 % |
| Mouvement (≥ 3 px/i) | 63,0 % | 51,9 % | 50-65 % |
| Trop rapide pour la mesure | 2,1 % | 13,8 % | vols ou plongées (B) |
| Vitesse (p25 / méd. / p75 / p90) | 1,5 / 6,7 / 17,2 / 29,1 px/i | 1,5 / 4,5 / 11,9 / 31,4 px/i | méd. 4,5-7 |
| Mouvements par 10 s | 6,8 | 4,4 | 4-7 |
| Pic d'un mouvement (p25 / méd. / p75 / p90) | 16 / 25 / 42 / 63 px/i | 16 / 26 / 50 / 86 px/i | méd. ≈ 25 px/i |
| Forme d'un mouvement | montée 12 i, descente 11 i, total 28 i | montée 14 i, descente 14 i, total 32 i | **ease-in-out symétrique d'environ 1 s** |
| Écart entre deux pics (p25 / méd. / p75) | 0,6 / 1,2 / 1,9 s | 1,0 / 1,4 / 3,3 s | 1,2-1,4 s |
| Temps « calme » (< 3 px/i) | 30 %, plages de 11 i (médiane) à 68 i (max) | 32 %, plages de 18 i à 76 i | jamais plus de 2,5 s sans mouvement |
| Poussée avant pendant les calmes (méd. / p75) | +0,015 / +0,06 %/i | +0,05 / +0,13 %/i | +0,02 à +0,1 %/i |
| Zoom avant / arrière | 48 % / 29 % des images | 55 % / 26 % | 2× plus de zoom avant |
| Vitesse de roulis (méd. / p90) | 0,12 / 0,35 °/i | 0,17 / 0,46 °/i | — |
| Angle de roulis (méd. / p90) | 1,4° / 4,7° | 2,0° / 12° | méd. 1,5-2° |
| Images à plus de 3° / 6° | 22 % / 6 % | 40 % / 22 % | 25-40 % / 6-20 % (plus en apesanteur) |

## 5. Contours (épaisseur du trait)

Pour les visages, on mesure perpendiculairement au bord, seulement sur fond clair et pour des visages de 150 à 400 px de large. Pour les lignes fines, on utilise un « chapeau noir » morphologique : la surface de l'encre divisée par la longueur du squelette.

| Trait | A | B | Cible à 1080×1920 |
|---|---|---|---|
| Haut du visage (méd. / p25-p75) | 8,2 px / 5,4-9,1 | 5,7 px / 4,2-8,3 | **6 px**, ≈ 2,5 % de la largeur du visage |
| Côtés du visage | 5,2 px / 4,7-8,0 | 9,8 px / 8,8-10,8 | **6-9 px**, ≈ 3-3,5 % |
| Bas du visage (côté ombre) | 13,4 px / 6,0-16,7 | 15,5 px / 13,1-16,9 | **13-15 px**, ≈ 6 % |
| Lignes fines (décor 3D, membres en bâton, détails) p25 / méd. / p75 | 2,6 / 3,5 / 4,3 px | 2,6 / 3,9 / 5,0 px | **3,5-4 px** |
| Vérification à l'œil (zoom ×8) | bords latéraux de 4 à 7,5 px | idem | ok |
| Luminance des visages (méd.) | 0,97 | 0,99 | blanc quasi pur, ≥ 0,95 |

**Règle :** le trait des personnages est à épaisseur variable, environ deux fois plus épais en bas (côté ombre) qu'en haut. Le trait du décor est fin et constant, entre 3,5 et 4 px. L'encre est quasi noire.

## 6. Contraste et couleur

Sur toute l'image ; valeurs p10 / médiane / p90 par image.

| Mesure | A (nuit, terre) | B (espace, intérieur) | Cible |
|---|---|---|---|
| Luminance moyenne | 0,22 / **0,30** / 0,38 | 0,10 / **0,23** / 0,36 | nuit 0,25-0,32 |
| Écart-type de luminance (contraste RMS) | 0,11 / **0,17** / 0,22 | 0,17 / **0,23** / 0,33 | 0,17-0,23 |
| Noirs p2 | 0,085 / **0,10** / 0,12 | 0,000 / **0,005** / 0,008 | nuit terrestre : noirs relevés (≈ 0,10) ; espace : vrais noirs |
| Blancs p98 | 0,56 / **0,92** / 0,98 | 0,68 / **0,96** / 1,00 | 0,92-0,96 (visages, lune, sous-titres) |
| Écart p98 - p2 | ≈ 0,82 | ≈ 0,95 | ≥ 0,8 |
| Saturation HSV moyenne | 0,28 / **0,38** / 0,48 | 0,31 / **0,53** / 0,81 | 0,38-0,53 |
| Chroma CIELAB p90 | 19 / **28** / 48 | 14 / **26** / 47 | 26-28 |
| Colorfulness (Hasler) | 10 / **17** / 26 | 9 / **15** / 25 | 15-17 |

**Palettes dominantes (k-means, part de l'image)**
- **A :** #313649 (24 %) · #29232c (22 %) · #4d4d5e (14 %) · #63382b (13 %) · #9f5a33 (6 %) · #8a736d (6 %) · #566a8f (5 %) · #efe3d6 (3 %) · #8c9bb1 (3 %) · #d39e63 (2 %).
  - Une nuit bleu-gris, réchauffée par des feux orange et un tapis rouge brique.
- **B :** #030319 (29 %) · #1b1d2e (23 %) · #30334a (15 %) · #48516f (10 %) · #b1b3b7 (6 %) · #eaedf1 (5 %) · #858386 (5 %) · #5877ae (4 %) · #794125 (2 %) · #db953c (2 %).
  - Un bleu nuit profond et des gris métal, avec des accents orange et jaune vif (bandes de coque, combinaisons).
- **Règle commune :** une base sombre et froide (environ 75 % de l'image), un ou deux accents chauds saturés (2 à 13 %), des visages et des sous-titres blancs qui ressortent.

## 7. Sous-titres (incrustés)

| Mesure | A | B | Cible à 1080×1920 |
|---|---|---|---|
| Police | sans-serif géométrique extra-grasse, « a » à double étage, « g » à simple étage | idem | **Montserrat ExtraBold ou Black** (équivalent libre, la police exacte reste à confirmer) |
| Couleur | blanc pur #FFFFFF | idem | #FFFFFF, aucun mot en couleur |
| Contour | noir, ≈ 7 px (6,2-8,9) | idem | **contour noir de 7 px** |
| Ombre portée | dure, sans flou, décalée vers le bas (le noir dépasse de 14 px dessous contre 7,5 px dessus) et légèrement à droite | idem | **ombre noire décalée de 2 px en x et 6 px en y, sans flou** |
| Hauteur des lettres (lettres hautes, partie blanche) | 52 px (p90 62) | 52 px (p90 60) | ≈ **corps 74 px** |
| Position verticale | lettres de y = 1324 à 1376 (jambages jusqu'à 1389) | idem | **centre de la ligne à 70,3 %H** (y ≈ 1350), fixe |
| Position horizontale | centrée (x = 539) | centrée (x = 539) | centrée |
| Largeur (p10 / méd. / p90 / max) | 114 / 218 / 366 / 919 px | 122 / 201 / 404 / 553 px | ≤ 560 px, une seule ligne |
| Sous-titres par seconde | 2,84 | 2,76 | ≈ 2,8 |
| Durée d'affichage (p10 / méd. / p90) | 0,13 / 0,30 / 0,53 s | 0,10 / 0,30 / 0,57 s | méd. 0,3 s |
| Mots par sous-titre | 1 mot : 53 % · 2 : 27 % · 3 ou plus : 8 % | 54 % · 27 % · 4 % | **1 mot**, 2 si mots courts |
| Synchro (début du sous-titre - début du mot, p10 / méd. / p90) | -93 / -7 / +93 ms | -107 / -20 / +80 ms | **0 à 1 image avant le mot** |
| Présence à l'écran | 96,3 % des images | 95,6 % | en continu |
| Animation | changement sec à chaque mot, sans entrée ni sortie animée | idem | changement sec |
| Casse et ponctuation | casse de phrase, ponctuation gardée (« back. », « explode? ») | idem | idem en français : « Kilos. », « vraiment ? » |

## 8. Son

| Mesure | A | B | Cible de livraison |
|---|---|---|---|
| Loudness intégrée du mix (fichier téléchargé) | -17,4 LUFS | -20,3 LUFS | **-14 LUFS** pour les plateformes, le rapport voix/fond restant identique |
| LRA du mix | 2,4 LU | 2,0 LU | 2-3 LU |
| Voix seule | -17,5 LUFS (LRA 2,4) | -20,5 LUFS (LRA 1,9) | la voix fait le mix |
| Musique + bruitages | -33,0 LUFS | -36,5 LUFS | **15,5-16 LU sous la voix** |
| Musique sous la voix (RMS médian) | -19,0 dB | -18,6 dB | **-19 dB sous la voix** |
| Pic des bruitages par rapport à la voix (p25 / méd. / p75 / max) | -17,8 / -13,7 / -9,2 / +1,9 dB | -16,4 / -14,3 / -11,1 / -4,0 dB | **-14 dB (méd.)**, jusqu'à 0 dB pour le climax |
| Bruitages par 10 s | 6,1 | 5,6 | **≈ 6** (un toutes les 1,6-1,8 s) |
| Durée d'un bruitage (p25 / méd. / p75 / max) | 0,13 / 0,19 / 0,40 / 1,6 s | 0,14 / 0,22 / 0,64 / 2,7 s | courts de 0,2 s ; longs de 1,5 à 2,7 s pour les actions continues (chasse d'eau, jet, roulement) |
| Temps avec un bruitage | 20 % | 25 % | 20-25 % |
| Calage | sur le mot qui nomme l'action : *dives* +120 ms, *snaps* +10, *hammer* -30, *finally* -10 | *flush* +0 ms, *crackles* -70, *out* +30, *glitter* -60 | **à ±100 ms (±3 i) du mot d'action** |
| Bruitage à ±0,2 s d'une coupe | 3 coupes sur 11 | 4 sur 10 | le bruitage suit le **récit**, pas le montage |
| Musique | continue, pincés en mode « mystère comique » (notes courtes), 92 BPM | nappe + pincés, 99 BPM | 90-100 BPM, continue |
| Silences du fond ≥ 0,25 s | 0 | 0 | aucun trou ; la chute se fait par le bruitage, pas par le silence |
| Climax | explosion avec flash blanc, au niveau de la voix | — | un seul gros bruitage au niveau de la voix, à la chute |

## 9. Transposition en français pour 40 s (cible de production)

| Élément | Valeur |
|---|---|
| Voix | 135-145 mots, 3,4-3,7 mots/s, un narrateur au ton égal, démarrage à l'image 0 |
| Accroche | 10-14 mots, un paradoxe affirmé, avant 3 s |
| « Tu vois, » | vers 2,5-3 s |
| Question-mystère + « Eh bien, » | entre 22 et 28 s (55-70 %) |
| Chute | 37-40 s, dernière phrase, image de conséquence, fin 0,3 s après le dernier mot |
| Transitions | environ 7, première coupe avant 1,2 s, rafale finale de 3 ou 4 plans de 0,7 à 2 s |
| Caméra | ≈ 20 mouvements ease-in-out de 28 à 32 i (pic d'environ 25 px/i), poussée avant constante pendant les calmes, roulis médian de 1,5-2° |
| Contours | personnages 6 px en haut, 6-9 px sur les côtés, 13-15 px en bas ; décor 3,5-4 px |
| Image | luminance moyenne 0,25-0,32, p98 ≥ 0,92, saturation 0,38-0,53, base froide avec un ou deux accents chauds |
| Sous-titres | ≈ 110 sous-titres, 1 mot, Montserrat ExtraBold 74 px, blanc, contour de 7 px, ombre décalée de 2 px en x et 6 px en y, centre à y = 1350 |
| Son | ≈ 24 bruitages calés sur les mots d'action, musique à -19 dB sous la voix, bruitages à -14 dB (climax à 0 dB), livraison à -14 LUFS |
