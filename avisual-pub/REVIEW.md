# REVIEW — Avisual, pub explicative 28 s (9:16)

## V2 (livrée) — `renders/avisual-pub-v2-28s-9x16.mp4`

1080 × 1920, 30 i/s, H.264 + AAC 48 kHz, 28,0 s, voix off intégrée. La V1 reste dans `renders/avisual-pub-28s-9x16.mp4`.

**Voix (mise à jour)** : la voix Gemini jugée trop robotique est remplacée par **Seed TTS 3.0 (Scenario), voix française native « Nicolas »**, consigne « chaleureux, naturel et souriant » (2 crédits). Nouveau texte en phrases courtes, découpé en 11 morceaux calés sur les actions : « En plein service… qui répond à vos avis ? » / « Avisual répond pour vous, avec votre ton. » / « Et c'est publié sur Google. » / « Un client est déçu ? » / « Avisual prépare une réponse, » / « et vous l'envoie par SMS. » / « Vous la publiez… ou vous répondez vous-même. » / « De une à trois étoiles, c'est toujours vous qui validez. » / « Bistrots, boulangeries, coiffeurs… » / « Avisual. » / « Voyez comment ça marche, sur avisual point F R. » La transcription automatique reconnaît bien « Avisual » et « avisual.fr ». La voix de femme (« Ségolène ») a été refusée par le contrôle de la session : non générée.

**Voix finale : Nolan (ElevenLabs)** : voix « Nolan - Dynamic advertising » choisie par le client après un casting de 8 voix (`assets/audio/voix/casting-elevenlabs/`). Texte complet généré avec ElevenLabs v4 et les réglages de l'extrait choisi (stabilité 0,5, similarité 0,75), formule Starter (licence commerciale), 384 caractères. Découpée en 10 phrases aux pauses, calées sur les actions grâce au minutage ElevenLabs ; « Publier » s'allume sur « Vous la publiez » (15,25 s), « Je réponds moi-même » sur « ou vous répondez » (16,45 s), message principal à 17,6 s. Musique et ambiance inchangées. Mix -15,0 LUFS, crête -1,5 dBFS, aucun silence ; la transcription de la bande-son finale retrouve le texte mot pour mot, « Avisual » et « avisual.fr » compris.

**Voix dynamique + musique (version précédente)** : voix Seed TTS « Nicolas » regénérée avec la consigne « énergique, enjoué, rythmé, ton pub dynamique » et un débit ×1,1 (21,8 s de voix au lieu de 24,6 s ; 2 crédits). Musique ElevenLabs Music v2.5 via Scenario (pop acoustique 118 BPM, sans paroles ; ~28 crédits), une mesure répétée (12,2–14,3 s) pour que sa conclusion tombe sur la fin de la voix (~26,5 s) ; volume 0,2 : la musique seule est ~10 dB sous les passages parlés (≈ -27 dB contre ≈ -17 dB). Ambiance bistrot abaissée (0,5) et arrêtée à 21 s, bruits de frappe atténués. Mix final -15,0 LUFS, crête -2,1 dBFS, aucun silence total ; la voix est retranscrite mot pour mot sous la musique.

**Rythme et lisibilité (dernière passe)** : coup de zoom (×1,04) sur « Publiée sur Google » à 6,6 s ; coup de zoom (×1,035) sur le SMS quand « Publier » s'allume (15,3 s) ; sous-titres passés de 40 à 46 px ; appel à l'action « Voir comment ça marche » à 23,7 s et avisual.fr à 23,9 s (4,1 s jusqu'à la fin), la flèche avance une fois à 25,6 s. Son final : -14,9 LUFS, crête -2,5 dBFS.

### Déroulé

| Temps | À l'écran | Voix off |
|---|---|---|
| 0,0–2,9 | Accroche « En plein service, qui répond à vos avis ? » dès l'image 0 ; pastille « Nouvel avis » qui vibre (0,3 s) ; la carte 5 étoiles arrive à 0,6 s avec « Le magret était parfait ! » lisible dès 1,0 s | « En plein service… qui répond à vos avis ? » |
| 2,9–6,5 | La carte monte ; « Avisual écrit » 0,5 s ; réponse tapée en 1,4 s (« Julie » et « magret » surlignés) | « Avisual répond pour vous, avec votre ton. » |
| 6,55–9,3 | « ✓ Publiée sur Google » (40 px) tenu 2,75 s | « Et c'est publié sur Google. » |
| 9,3–11,6 | Titre plein écran « Un client est déçu ? », puis la carte 2 étoiles « On a attendu trop longtemps. » | « Un client est déçu ? » |
| 11,6–16,6 | Le brouillon part dans le SMS d'Avisual agrandi ; la carte passe « En attente de votre accord » ; les boutons « Publier » puis « Je réponds moi-même » s'allument (cadre jaune), les deux restent visibles ~2,7 s | « Avisual prépare une réponse, et vous l'envoie par SMS. Vous la publiez… ou vous répondez vous-même. » |
| 16,9–21,0 | Message principal « ★★★ Avis de 1 à 3 étoiles • Vous validez la réponse », carte en attente dessous | « De une à trois étoiles, c'est toujours vous qui validez. » |
| 21,0–23,0 | Terrasse de bistrot → boulangerie → salon de coiffure | « Bistrots, boulangeries, coiffeurs… » |
| 23,1–28,0 | Logo, « Vos avis Google. Vos réponses. Votre ton. », bouton « Voir comment ça marche → », **avisual.fr** souligné (visible de 24,1 à 28 s) | « Avisual. Voyez comment ça marche, sur avisual point F R. » |

### Sans le son

Chaque étape a son texte à l'écran : accroche, carte d'avis, statut « Publiée sur Google », titre « Un client est déçu ? », SMS + deux boutons, statut « En attente de votre accord », message « Avis de 1 à 3 étoiles • Vous validez la réponse », appel à l'action et adresse. Les sous-titres reprennent la voix (sauf quand le même texte est déjà en grand à l'écran).

### Mesuré

- `hyperframes check` (TikTok et Reels) : OK, 0 erreur.
- Son du fichier final : -14,9 LUFS, crête -2,5 dBFS. Mesuré, pas écouté.
- 12 images du MP4 final + planche à la largeur d'un téléphone (360 px) regardées.

### Choix et limites

- **Voix** : voir la mise à jour en tête (Seed TTS « Nicolas »).
- **Musique** : ElevenLabs Music v2.5 (Scenario), basse sous la voix (voir en tête).
- La carte « En attente » réduite (×0,72) a ses textes secondaires (« Avis de Google ») sous 28 px : elle sert de rappel, l'information principale est dans le SMS et le grand message.
- Avertissements gardés : `line_unread` sur le statut au moment du fouetté (il a été lisible 2,75 s avant) et sur le brouillon du SMS (le brouillon complet n'a pas besoin d'être lu, les boutons oui) ; `content_overlap` pendant les transitions.
- Prononciation d'« Avisual » : la transcription de la nouvelle voix reconnaît « Avisual » (à confirmer à l'oreille).
- Droits commerciaux de la formule gratuite Scenario non vérifiés.

## V1 — `renders/avisual-pub-28s-9x16.mp4`

Montage d'après le premier brief (bistrot 0–4 s, réponse 4–12 s, SMS 12–22 s, signature 22–28 s), mêmes sources.
