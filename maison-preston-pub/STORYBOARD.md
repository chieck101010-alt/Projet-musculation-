# Maison Preston — « Le temps a du caractère. »

Studio Loftus-cheek · Pub 15 s · 9:16 · 1080×1920 · 25 i/s
Fichier final : `renders/Maison_Preston_ClaudeCode_FINAL.mp4`
Statut : **validé et produit** — vidéo livrée dans `renders/` (timings finaux ci-dessous, section 4)

---

## 1. Ressources disponibles (vérifiées)

| Fichier | Contenu | Technique |
|---|---|---|
| `assets/Maison_Preston_FINAL_HYBRID_reference.mp4` | Version de référence (Codex + Higgsfield) | 15,0 s · 1080×1920 · 25 i/s · son −13,9 LUFS |
| `assets/Maison_Preston_Assembly.mp4` | Montre éclatée qui se réassemble (vue 3/4) | 5,2 s · mouvement de 0 à 3,9 s, puis image figée |
| `assets/Maison_Preston_Macro1.mp4` | Macro du mouvement (rouages or, rubis, vis bleuies) | 5,2 s · travelling continu, 5 dernières images figées |
| `assets/Maison_Preston_Hero_4.mp4` | Rotation 3/4 → face + avancée caméra | 5,2 s · rotation de 0 à 4,5 s · pas de son |
| `assets/logo_couronne_or_rose.webp` | Couronne fleur de lys or rose (logo officiel) | 1254×1254 · **fond brun à détourer** |

Ce que fait la référence, seconde par seconde :

| Temps | Contenu |
|---|---|
| 0,0–2,4 | Montre assemblée, image figée agrandie + reflet ajouté |
| 2,4–4,7 | Désassemblage (Assembly à l'envers) |
| 4,8–7,7 | Macro (coupe sèche) |
| 7,8–9,7 | Retour sur la vue éclatée (même plan répété) |
| 9,8–10,1 | **Noir** |
| 10,2–15,0 | Rotation finale (Hero_4 réduit à ~84 %) + logo dès 12,4 s |

## 2. Défauts mesurés dans la référence (et correction prévue)

| Défaut | Mesure | Correction |
|---|---|---|
| Montre **étirée en largeur** à l'ouverture | +7 % largeur/hauteur à 0,4 s (comparaison géométrique OpenCV avec la source) | Agrandissements toujours uniformes, contrôlés par la même mesure avant livraison |
| Montre **étirée** pendant la rotation finale | +3 à +4 % entre 11,2 et 12,0 s | Hero_4 utilisé sans déformation |
| **Saccades** (images figées) | 5,52 · 7,52 · 10,76 · 12,76 s, dues à une conversion 24→25 i/s dans les plans sources | Images dupliquées remplacées par des images interpolées |
| Trou noir avant la rotation | 9,8–10,1 s | Raccord invisible : la fin du réassemblage = 1re image de Hero_4 (vérifié, superposition quasi parfaite) |
| Vue éclatée répétée sans récit | 7,8–9,7 s | Remplacée par le **réassemblage**, qui mène naturellement à la rotation |
| Coupes sèches vers et depuis la macro | 4,8 s | Plongée « zoom à travers » dans le mouvement, puis remontée symétrique |
| Son plat | LRA 2,6 LU, niveau constant | Vraie progression : intro feutrée → montée → pic au logo ; −14 LUFS, crête ≤ −1 dBTP |
| Slogan en zone masquée | slogan vers 1 780 px (sous l'interface TikTok/Reels) | Bloc logo entre 968 et 1 218 px, texte large de 480 px maximum (zones sûres TikTok, Reels, Shorts vérifiées par `hyperframes check`) |

## 3. Direction artistique

- **Palette** : noir profond (fond CGI conservé) · argent naturel de la CGI (aucune recoloration) · or rose relevé sur le logo : reflet `#F8CFB0`, médium `#C08967`, ombre `#7C5643` · texte ivoire `#F3ECE4`.
- **Typographie** : *Cormorant Garamond* (dans la lignée de la référence) — « MAISON PRESTON » en SemiBold, interlettrage large ; slogan en *Italic*. Alternative possible : *Bodoni Moda* (didone, plus « haute couture »).
- **Mouvement** : uniquement des mouvements de caméra doux (poussées, recul final), rampes de vitesse sur l'assemblage, aucune déformation.
- **Finition** : grain très léger, vignettage discret, reflets lumineux ponctuels. Pas de flare chargé, pas de glitch.

## 4. Storyboard seconde par seconde (15,00 s = 375 images)

| # | Temps | Image (source) | Mouvement / effet | Texte | Son |
|---|---|---|---|---|---|
| 1 | 0,00–1,20 | **Accroche** — montre assemblée 3/4 (Assembly, fin figée) | Poussée lente 100→104 %. Un reflet diagonal traverse la lunette (0,15–0,95 s). Image 0 déjà éclairée (= miniature) | — | 0,00 « tic » net + nappe grave qui s'ouvre · 0,55 « ting » cristallin calé sur le reflet |
| 2 | 1,20–4,00 | **Désassemblage** — Assembly à l'envers (3,9→0 s) | Rampe : lent au décollage du verre (tension), plus rapide au milieu, ralenti sur la vue éclatée. Poussée continue 104→108 % | — | 1,25 déclic de déverrouillage · 1,6 glissement du verre · 2,2 lunette · 2,8 cadran · 3,3 micro-cliquetis de vis · souffle montant |
| 3 | 4,00–4,40 | **Plongée** — vue éclatée → macro | Zoom à travers le mouvement (108→170 %, léger flou de zoom) + fondu 0,2 s | — | Souffle d'air feutré qui « aspire » vers le mécanisme |
| 4 | 4,40–7,60 | **Le cœur** — Macro1 (0,4→3,6 s, vitesse réelle) | Travelling d'origine + mise au point qui se fait (flou → net en 0,4 s) + poussée 100→104 % | — | Tic-tac du balancier calé sur le tempo · rouages · cliquets d'échappement en très gros plan · 2e couche musicale |
| 5 | 7,60–8,00 | **Remontée** — macro → vue éclatée | Dézoom symétrique au plan 3 | — | Souffle inversé |
| 6 | 8,00–10,00 | **Réassemblage** — Assembly à l'endroit (0→3,9 s) | Rampe ~1,9× puis freinage ; le verre se pose pile à 9,84 s ; léger flou de mouvement | — | Cascade de cliquetis · « clac » de verrouillage à 9,84 s · 0,15 s de respiration |
| 7 | 10,00–15,00 | **Rotation finale** — Hero_4 (0→5,0 s), vitesse d'origine, **préservée** | Raccord invisible à 10,00. 11,30–12,50 : recul doux à 55 % (échelle uniforme), boîtier centré en haut ; 12,50–15,00 : léger recul continu (55→49 %) qui compense l'avancée du plan source. Bords du plan et bas du bracelet fondus au noir (terminé à 12,20) | — | Frottement métallique discret, musique au sommet vers 11,5 s |
| 7a | 12,20 | Couronne or rose (logo officiel détouré Adobe) | Fondu + montée 18 px + halo doux ; reflet qui traverse la couronne 12,50–13,25 | — | **Signature sonore** : impact feutré + carillon métallique (12,20) · ting du reflet (12,70) |
| 7b | 12,30–13,20 | Nom | Interlettrage qui se resserre (0,28 → 0,18 em) | MAISON PRESTON | — |
| 7c | 12,50–12,90 | Filet or rose | Trait qui se dessine depuis le centre | — | — |
| 7d | 12,50–15,00 | Slogan | Flou → net mot à mot ; lisible 2,2 s et plus | Le temps a du caractère. | Résolution musicale, fin douce à 15,00 s (pas de coupure sèche) |

Zones sûres 9:16 : montre entre 170 et 920 px, bloc logo entre 968 et 1 218 px, centré, texte limité à 480 px de large (rien sous la barre d'actions à droite).

## 5. Son (ElevenLabs)

Pas de voix (brief : aucun dialogue, aucun chant).

- **Musique** (ElevenLabs Music) : piano grave + cordes feutrées + pulsation discrète. Intro retenue → montée pendant la macro → pic au logo → résolution. 2 à 3 propositions de 20 s.
- **Bruitages** (ElevenLabs Sound Effects), ~10 sons, 2 à 3 variantes chacun : tic d'ouverture, ting de reflet, déverrouillage + glissement du verre, séparation des pièces, souffle de plongée, tic-tac de balancier, rouages, cascade de réassemblage + clac, impact grave, signature du logo.
- **Mixage et mastering** (FFmpeg) : bruitages calés à l'image près, musique baissée sous les impacts, égalisation, compression douce, réverbération commune, −14 LUFS, crête ≤ −1 dBTP.

## 6. Coût estimé (rien n'a été lancé)

| Poste | Outil | Estimation |
|---|---|---|
| Plans CGI | Higgsfield | **0** — aucun plan régénéré |
| Bruitages (~26 s × 3 variantes) | ElevenLabs (abonnement Starter) | ~900 à ~3 100 crédits (11 crédits/s selon la doc API, 40/s dans l'application) |
| Musique (3 × 20 s) | ElevenLabs Music | ~900 crédits |
| **Total ElevenLabs** |  | **~1 800 à 4 000 crédits sur 18 373 restants** (inclus dans l'abonnement, recharge le 04/01/2027) |
| Détourage du logo | Adobe (compte connecté) | Fonction standard d'Adobe Express — gratuite à ma connaissance ; je confirme avant l'appel |
| Montage, rendu, mixage | HyperFrames 0.10.29 + FFmpeg | Gratuit (local) |

Si la musique ElevenLabs n'est pas accessible par l'API avec l'abonnement Starter : solution de secours ElevenLabs Music v2.5 via FLORA, ~0,19 $ par génération (accord préalable).

## 7. Points à trancher

1. **Texte du cadran généré par IA** : on lit « WATER RESISTAL / DAYSTETR / HEBITAGE » en gros plan final. Ce n'est pas corrigeable sans régénérer le plan ; le recul final à ~72 % le rend nettement moins lisible.
2. **Typographie** : Cormorant Garamond (continuité) ou Bodoni Moda (plus couture).

---

## 8. Version 2 (retouches, sans régénération ni crédit)

Demande : ouverture plus dynamique, macro plus courte, reflet du boîtier atténué, cadrage final de la référence hybride, montre et bloc logo agrandis, noirs rééquilibrés, rotation préservée, synchro des bruitages vérifiée. Outils : HyperFrames (montage) et FFmpeg (lecture, écriture, mixage). Les plates sont recalculées par le même script local qu'en v1 (`scripts/plates.py`, interpolation OpenCV, sans IA). La v1 est archivée dans `renders/archives/`.

| # | Temps v2 | Plan | Changement par rapport à la v1 |
|---|---|---|---|
| 1-2 | 0,00–3,60 | Accroche + désassemblage (Assembly à l'envers) | Plus d'image figée : le verre décolle à 0,28 s, mouvement maximal vers 0,8–1,0 s, puis ralenti sur la vue éclatée. Poussée caméra 100→106 % en 0,7 s. Reflet de la lunette raccourci (0,04–0,64 s) et adouci |
| 3 | 3,60–4,00 | Plongée | Zoom à travers 110→175 % avec flou de zoom |
| 4 | 3,76–6,84 | Macro (Macro1) | **3,08 s au lieu de 3,6 s** ; mise au point flou → net en 0,6 s |
| 5 | 6,60–7,00 | Remontée | Dézoom symétrique |
| 6 | 7,00–10,00 | Réassemblage | Courbe revue : mouvement soutenu jusqu'à 9,48 s, arrêt net du verre à 9,84 s (le « clac » tombe dessus) |
| 7 | 10,00–15,00 | Rotation finale (Hero_4, vitesse d'origine **préservée**) | Reflet en étoile de la source (images 4 à 19) atténué de 80 %. Recadrage façon référence : montre à **85 % puis 76 %** de l'écran (v1 : 55→49 %), boîtier en haut, bracelet fondu au noir vers 1 280 px |
| 7a | 12,30 | Couronne or rose | **246 px de large** (v1 : 150) entre 1 342 et 1 583 px, halo élargi |
| 7b | 12,45 | MAISON PRESTON | **72 px**, 745 px de large, à 1 624–1 672 px |
| 7c | 12,60 | Filet | 120 px à 1 711 px |
| 7d | 12,55–15,00 | Le temps a du caractère. | **68 px italique**, 585 px de large, à 1 749–1 817 px |

Mesures prises sur la référence hybride : couronne 1 343–1 583 px (244 px de large), nom 742 px, filet 119 px, slogan 1 749–1 818 px (589 px). Le dernier plan de la référence n'est pas Hero_4 (montre plus éloignée, bracelet plus long) : sa mise en page est reproduite avec Hero_4.

### Synchronisation mesurée (tolérance −45 / +125 ms, ITU-R BT.1359)

| Événement image | Son | Écart |
|---|---|---|
| Verre qui décolle (0,36 s) | déclic | +35 ms |
| Séparation des pièces (0,80 s) | pièces | −15 ms |
| Pic de la plongée (3,88 s) | souffle | −25 ms |
| Pic de la remontée (6,84 s) | souffle inversé | +10 ms |
| Verre posé (9,84 s) | « clac » | +25 ms |
| Raccord (10,00 s) | impact grave | −25 ms |
| Apparition de la couronne (12,34 s) | signature | −10 ms |

Son final : −14,3 LUFS, crête −1,9 dBTP, LRA 7,2 LU. Proportions de la montre conservées (rapport largeur/hauteur 0,999 à 1,000). Aucune image figée sur 375.
