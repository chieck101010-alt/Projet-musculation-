# Les frères McDonald — script (compte « Personnalités »)

Cartoon 3D vertical 1080×1920, 30 i/s, 55 s. Voix : **Paul K — French Ad & Trailer Voice** (ElevenLabs,
voix choisie par l'utilisateur, stabilité 0,5, similarité 0,75, modèle v4). Sous-titres mot à mot.

## Faits (vérifiés le 4 décembre 2026)

| Fait utilisé dans la vidéo | Source |
|---|---|
| 1948, San Bernardino (Californie) : les frères lancent le « Speedee Service System », cuisine organisée comme une chaîne de montage, hamburger à 15 cents | [McDonald's – Our history](https://corporate.mcdonalds.com/corpmcd/our-company/who-we-are/our-history.html), [History.com](https://www.history.com/articles/how-mcdonalds-became-fast-food-giant), [PBS SoCal](https://pbssocal.org/food-living/the-real-mcdonalds-the-san-bernardino-origins-of-a-fast-food-empire) |
| Richard « Dick » et Maurice « Mac » McDonald | [Wikipedia – Richard and Maurice McDonald](https://en.wikipedia.com/wiki/Dick_McDonald) |
| 1954 : Ray Kroc, 52 ans, vendeur des mélangeurs Multimixer ; le restaurant en utilisait huit ; il devient leur agent de franchise | [Britannica – Ray Kroc](https://www.Britannica.com/money/Ray-Kroc), [Bloomberg](https://www.bloomberg.com/news/articles/2004-07-04/ray-kroc-the-creator-of-mcworld) |
| 1961 : Kroc rachète tout pour 2,7 millions de dollars, calculés pour qu'il reste 1 million à chaque frère après impôts | [Wikipedia – Richard and Maurice McDonald](https://www.wikipedia.com/wiki/Dick_McDonald), [History.com](https://www.history.com/articles/how-mcdonalds-became-fast-food-giant) |
| Le nom partait avec la vente : leur restaurant d'origine doit être rebaptisé « The Big M » | [History.com](https://www.history.com/articles/how-mcdonalds-became-fast-food-giant), [Money](https://money.com/the-founder-mcdonalds-movie-accuracy/?amp=true) |
| Kroc ouvre un McDonald's tout près ; le Big M finit par fermer (environ six ans plus tard) | [Wikipedia – Ray Kroc](https://en.wikipedia.org/wiki/Ray_Kroc), [Wikipedia – Dick McDonald](https://www.wikiwand.com/en/articles/Dick_McDonald) |
| 45 356 restaurants McDonald's dans le monde fin 2025 | [McDonald's, rapport annuel 10-K 2025](https://www.sec.gov/Archives/edgar/data/63908/000006390826000035/mcd-20251231.htm), [Restaurants by market 2025](https://corporate.mcdonalds.com/content/dam/sites/corp/nfl/pdf/Restaurants%20by%20Market%202025.pdf) |

**Supposition voulue par l'utilisateur (pas un fait sourcé)** : « Oui, comme le Big M de chez nous ! Et le nom vient
sûrement de là. » La chaîne française Big M (burgers halal, créée en 2019 à Bondy par Mehdi Bella et Yaniss Ourabia)
n'a jamais expliqué son nom ; aucune source ne le relie au Big M des frères McDonald
([Franchise Magazine](https://www.franchise-magazine.com/news-franchise/reseau-restauration-rapide-big-m-burger-octobre-2024),
[AC Franchise](https://ac-franchise.com/article/focus-sur-big-m-la-franchise-de-fast-food-halal)). L'utilisateur a choisi
cette formulation en connaissance de cause (4 décembre 2026).

Écartés parce que contestés ou non vérifiés : la promesse de 0,5 % des ventes « sur une poignée de main » (seulement
selon la famille), la phrase de Kroc « je les ai mis en faillite », le plan de cuisine dessiné à la craie sur un court
de tennis (vu dans le film *The Founder*, introuvable dans les sources).

## Voix

Prise complète Paul K (`voice/paulk/`), phrase « Kroc devient leur agent… » régénérée seule (graine 7) car « Il devient »
sortait « Ils deviennent » ; montage `voice/assembler.py`, puis `voice/resserrer.py --duree_cible 55`.

## Texte de la voix off (162 mots, 55 s après resserrage des pauses)

> Tu savais, toi, que les frères McDonald ont perdu le droit d'utiliser leur propre nom ?
> Tu vois, en 1948, en Californie, Dick et Mac McDonald réinventent le restaurant : une cuisine qui tourne comme une
> usine, et le hamburger à quinze centimes.
> En 1954, Ray Kroc, vendeur de machines à milkshake, débarque : ils en font tourner huit !
> Kroc devient leur agent et ouvre des McDonald's partout.
> En 1961, il rachète tout. Les frères : « Un million chacun, plus les impôts. »
> Mais pourquoi ils perdent leur nom ? Eh bien, le nom faisait partie de la vente.
> C'est comme vendre ton pseudo : tu n'as plus le droit de l'utiliser.
> Leur restaurant d'origine doit s'appeler… « The Big M ».
> Oui, comme le Big M de chez nous ! Et le nom vient sûrement de là.
> Bref, Kroc ouvre un McDonald's à deux pas, et le Big M finit par fermer.
> Aujourd'hui, leur nom brille sur plus de 45 000 restaurants… sauf sur le leur.
> Et toi, tu aurais signé ?

Structure (bible § 2) : accroche-paradoxe → « Tu vois, » + contexte → montée (usine, Kroc, franchises, rachat) →
question-mystère + « Eh bien, » + comparaison du quotidien (le pseudo) → chute (« sauf sur le leur ») → question
pour les commentaires. Tampon « VÉRIFIÉ » à la fin, comme toute la série.
