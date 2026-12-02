# SPEC — Avisual, pub explicative 28 s (9:16)

GOAL:    le gérant d'un commerce de quartier comprend qu'Avisual publie seul les réponses aux bons avis
         pendant qu'il travaille, et que les avis de 1 à 3 étoiles attendent toujours son accord (SMS).
OUTPUT:  HyperFrames 0.10.10, 1080 x 1920, 30 i/s, MP4 H.264 + AAC, voix off intégrée.
TIME:    28 s x 30 = 840 images. Pas de musique (brief : voix + ambiance bistrot + bruitages).
         La voix est l'horloge : chaque élément arrive sur le mot qui le dit.

LAYOUT:   zones sûres TikTok + Reels : texte entre y 270 et 1248 ; x 120–960 au-dessus de 840, x 120–780 en dessous.
          Cartes 840 px (x 120–960), sous-titres centrés de 470 px max, à y 1164.
LOOK (repris du site avisual.fr, mesuré dans son code) :
  sol       blanc #ffffff ; aplat bleu clair = dégradé vertical #e8f0fe -> #f6f9ff, rayon 56 px,
            9 cercles concentriques 1,5 px noir à 6 % (décor du site), rien d'autre.
  encre     #18181b (titres), #3f3f46 (réponse), #71717a (secondaire), #5f6368 / #4d5156 (gris Google).
  statuts   vert #15803d sur #f0fdf4 « Publiée sur Google » (icône check, trait 3) ;
            ambre #b45309 sur #fffbeb « En attente de votre accord » (icône cloche).
  police    Geist (fichier officiel du site). Titres 600, interlettrage -0,025 em, interligne 1,02.
            Accroche 84 px, signature 76 px, sous-titres 42 px 600, cartes : nom 36 px, avis 40 px,
            réponse 34 px, statut 36 px 600 (≥ 28 px partout).
  cartes    blanc, rayon 44 px, liseré 1,5 px noir 6 %, ombre 0 2 4 rgba(64,44,20,.06) +
            0 40 88 -40 rgba(64,44,20,.28) ; panneau réponse #f8f7f4 rayon 30 px ; avatar 88 px.
            Relief : perspective 1800 px, inclinaison 4 à 7°, calques séparés (avis z0, réponse z+28,
            statut z+56) qui se décalent pendant les mouvements de caméra.
  photos    photos officielles du site agrandies x4 (Real-ESRGAN), dans un panneau rayon 56 px.
OBJECTS:  carte d'avis Google (copie conforme du composant du site : avatar à initiale, « Avis de G Google »,
          nom du commerce, « 5/5 · à l'instant »), panneau « Réponse du propriétaire » + icône Avisual,
          3 points « Avisual écrit », curseur de saisie 2 px, pastille de statut, SMS d'Avisual
          (copie du site : icône, « SMS d'Avisual · maintenant », brouillon, boutons Publier / Je réponds moi-même),
          logo noir (symbole + « Avisual » en Geist 600), bouton noir arrondi « avisual.fr ».
MOTION:   arrivée expo.out 0,6–0,8 s ; caméra power2.inOut 1,2–3 s ; sortie power3.in 0,3–0,4 s ;
          ouverture du panneau réponse 0,35 s ease (.22,1,.36,1) comme le site ; points : rebond 0,6 s décalés 120 ms ;
          saisie 30 caractères/s ; vibration : 4 secousses ±7 px en 0,32 s ; titres : mot par mot flou 6 px -> 0 en 0,13 s,
          0,067 s d'écart ; raccords de la fin : fouetté horizontal 0,25 s avec flou 18 px.
SHOTS:
  1  0,0–4,0   bistrot : le gérant sert un client (photo metier-restaurant), poussée lente 1,00 -> 1,06.
               Accroche déjà à l'écran à l'image 0 : « En plein service, qui répond à vos avis ? ».
               0,9 s pastille « Nouvel avis Google » qui vibre (bzz) ; 1,5 s la carte 5 étoiles glisse
               du bas au premier plan (z) et se pose. Son : salle de bistrot discrète.
  2  4,0–12,0  l'accroche sort ; la carte monte au centre. 4,1 « Le magret était parfait ! » ;
               4,9 le panneau réponse s'ouvre, « Avisual écrit » (1,0 s) ; 5,9 la réponse se tape
               (« Merci Julie, ravis que le magret vous ait plu. À très bientôt au Petit Zinc. »),
               « Julie » et « magret » soulignés ; 8,7 « ✓ Publiée sur Google » (pop) sur « fiche Google ».
               9,6–12 la caméra recule : le gérant continue son service sous la carte publiée.
  3  12,0–22,0 la carte 2 étoiles d'Inès chasse la première (fouetté). « On a attendu trop longtemps. »
               13,0 le panneau s'ouvre, « Avisual écrit » ; 14,0 statut « En attente de votre accord » (ambre).
               14,6 le SMS d'Avisual descend (photo : le gérant à sa caisse) : « Inès a laissé 2 étoiles.
               Un brouillon est prêt. » + brouillon + boutons. 17,0 étiquette sur les étoiles
               « De 1 à 3 étoiles : rien ne part sans vous. » ; le statut reste affiché jusqu'à 22,0.
  4  22,0–28,0 raccords rapides bistrot -> boulangerie -> salon de coiffure (0,7 s chacun) ;
               24,3 inondation bleu clair ; logo noir ; « Vos avis Google. Vos réponses. Votre ton. » ;
               25,0 « avisual.fr » (bouton noir) tenu jusqu'à 28,0 (3 s).
SOUND:    voix off FR : Gemini 3.8 Flash TTS via Scenario, voix « Sulafat » (femme, chaleureuse), une prise
          découpée en 4 phrases ; ambiance bistrot (ElevenLabs SFX v3 via Scenario) à -26 LUFS sous la voix ;
          vibration (ElevenLabs), frappe, pop des statuts, notification SMS, fouettés (Pixabay). Pas de musique (brief).
          Mix -14 LUFS, crête ≤ -1 dBTP.
BANNED:   fond noir ou bleu nuit, néon, halo, particules, dégradés violets, cartes en verre,
          logo dans un coin, trois cartes en rangée, texte qui bouge pendant qu'on le lit,
          titres qui dérivent après s'être posés, tout centré qui apparaît en fondu en même temps,
          bouton « Valider » ou parcours de validation inventé, avis ou chiffres inventés hors site.
QA:       0,0 (accroche lisible, image d'ouverture) ; 2,4 (carte posée sur le bistrot) ; 7,5 (saisie) ;
          9,2 (Publiée sur Google lisible) ; 15,5 (SMS + statut ambre) ; 19,0 (règle 1–3 étoiles) ;
          22,7 / 23,4 / 24,0 (les 3 commerces) ; 27,0 (logo + avisual.fr) ; zones : texte entre 168 et 1330 px.
