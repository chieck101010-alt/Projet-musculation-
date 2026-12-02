# REVIEW — Avisual, pub explicative 28 s (9:16)

## V2 (livrée) — `renders/avisual-pub-v2-28s-9x16.mp4`

1080 × 1920, 30 i/s, H.264 + AAC 48 kHz, 28,0 s, voix off intégrée. La V1 reste dans `renders/avisual-pub-28s-9x16.mp4`.

### Déroulé

| Temps | À l'écran | Voix off |
|---|---|---|
| 0,0–2,9 | Accroche « En plein service, qui répond à vos avis ? » dès l'image 0 ; pastille « Nouvel avis » qui vibre (0,3 s) ; la carte 5 étoiles arrive à 0,6 s avec « Le magret était parfait ! » lisible dès 1,0 s | « En plein service, qui répond à vos avis Google ? » |
| 2,9–6,5 | La carte monte ; « Avisual écrit » 0,5 s ; réponse tapée en 1,4 s (« Julie » et « magret » surlignés) | « Avisual répond aux avis positifs avec votre ton, » |
| 6,55–9,3 | « ✓ Publiée sur Google » (40 px) tenu 2,75 s | « directement sur votre fiche Google. » |
| 9,3–11,6 | Titre plein écran « Un client est déçu ? », puis la carte 2 étoiles « On a attendu trop longtemps. » | « Un client est déçu ? » |
| 11,6–16,6 | Le brouillon part dans le SMS d'Avisual agrandi ; la carte passe « En attente de votre accord » ; les boutons « Publier » puis « Je réponds moi-même » s'allument (cadre jaune), les deux restent visibles ~2,7 s | « Vous recevez une proposition par SMS, » |
| 16,9–21,0 | Message principal « ★★★ Avis de 1 à 3 étoiles • Vous validez la réponse », carte en attente dessous | « et vous gardez le dernier mot. » |
| 21,0–23,0 | Terrasse de bistrot → boulangerie → salon de coiffure | « Avisual, pour les commerces de quartier. » |
| 23,1–28,0 | Logo, « Vos avis Google. Vos réponses. Votre ton. », bouton « Voir comment ça marche → », **avisual.fr** souligné (visible de 24,1 à 28 s) | — |

### Sans le son

Chaque étape a son texte à l'écran : accroche, carte d'avis, statut « Publiée sur Google », titre « Un client est déçu ? », SMS + deux boutons, statut « En attente de votre accord », message « Avis de 1 à 3 étoiles • Vous validez la réponse », appel à l'action et adresse. Les sous-titres reprennent la voix (sauf quand le même texte est déjà en grand à l'écran).

### Mesuré

- `hyperframes check` (TikTok et Reels) : OK, 0 erreur.
- Son du fichier final : -15,2 LUFS, crête -1,3 dBFS, aucun silence total. Mesuré, pas écouté.
- 12 images du MP4 final + planche à la largeur d'un téléphone (360 px) regardées.

### Choix et limites

- **Voix** : aucune nouvelle génération (pas d'accord sur la dépense) : la prise Gemini « Sulafat » de la V1 a été redécoupée en 7 phrases courtes posées sur les actions. Elle ne dit donc pas mot pour mot « Voir comment ça marche » ni « de 1 à 3 étoiles » : ces messages sont portés par l'écran. Une voix réécrite pour la V2 coûterait 6 crédits Scenario.
- **Musique** : aucune (pas de source gratuite ; ElevenLabs Music via Scenario = 30 crédits). L'ambiance de bistrot reste basse sous la voix.
- La carte « En attente » réduite (×0,72) a ses textes secondaires (« Avis de Google ») sous 28 px : elle sert de rappel, l'information principale est dans le SMS et le grand message.
- Avertissements gardés : `line_unread` sur le statut au moment du fouetté (il a été lisible 2,75 s avant) et sur le brouillon du SMS (le brouillon complet n'a pas besoin d'être lu, les boutons oui) ; `content_overlap` pendant les transitions.
- Prononciation d'« Avisual » à vérifier à l'oreille (la transcription entend « Avis Euro »).
- Droits commerciaux de la formule gratuite Scenario non vérifiés.

## V1 — `renders/avisual-pub-28s-9x16.mp4`

Montage d'après le premier brief (bistrot 0–4 s, réponse 4–12 s, SMS 12–22 s, signature 22–28 s), mêmes sources.
