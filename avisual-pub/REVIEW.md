# REVIEW — Avisual, pub explicative 28 s (9:16)

Livrable : `renders/avisual-pub-28s-9x16.mp4` — 1080 × 1920, 30 i/s, H.264 + AAC 48 kHz, 28,0 s, voix off intégrée.

## Choix créatifs

- Référence : le site avisual.fr filmé en entier (l'enregistrement du client n'est jamais arrivé dans la session ; le lien ChatGPT est bloqué). La carte d'avis, l'animation (avis → « Avisual écrit » → saisie → statut), le SMS d'Avisual, les couleurs et la police Geist sont repris du code du site.
- Cartes reconstruites en calques séparés (avis / réponse / statut) avec relief 3D léger (perspective 1800 px, calques à 6 / 14 / 28 / 52 px de profondeur).
- Le brouillon de l'avis 2 étoiles « s'envole » de la carte vers le SMS : on comprend qu'il n'est pas publié. Le parcours réel de validation n'étant montré qu'en partie sur le site, la carte reste sur « En attente de votre accord » (pas de clic sur « Publier » inventé).
- Règle affichée avec le texte du site : « De 1 à 3 étoiles, rien ne part sans vous. »
- Mise en page recalée sur les zones sûres TikTok + Instagram Reels (cartes de 840 px, sous-titres centrés de 470 px max).
- Pas de musique (brief : voix + ambiance bistrot discrète + bruitages).

## Mesuré

- `hyperframes check` (TikTok et Reels) : OK, 0 erreur.
- Son du fichier final : -15,2 LUFS intégré, crête -1,4 dBFS, aucune saturation. Mesuré, pas écouté.
- 12 images extraites du MP4 final comparées aux captures : conformes.
- Voix transcrite (Whisper) : texte conforme au script ; le nom « Avisual » est transcrit « Avis Euro » → prononciation à vérifier à l'oreille.

## Avertissements gardés volontairement

- `outside_safe_zone` à 1,5 s : la carte est en train de glisser depuis le bas (posée à 2,4 s, dans la zone sûre).
- `content_overlap` à 12,2 s et 14,9 s : pendant les transitions (fouetté des cartes, brouillon qui rejoint le SMS).
- `container_overflow` : photos de décor et cercles du fond, volontairement plus grands que leur cadre.

## Points faibles / avec plus de temps

- 14,4–14,9 s : le SMS apparaît pendant que la carte descend ; la transition est courte mais un peu chargée.
- Le gérant est une photo (mouvement de caméra seulement) : un plan vidéo IA (image → vidéo) le ferait vraiment bouger (≈ 0,5 à 1,3 $ par plan via FLORA, solde insuffisant).
- Photos du site en basse définition (≈ 400 px) agrandies x4 par IA : nettes, un peu lissées de près.
- Voix : Gemini 3.8 Flash TTS (Scenario, formule gratuite). Droits d'usage commercial de la formule gratuite Scenario non vérifiés ; prononciation d'« Avisual » à confirmer.
