# Outils de veille (pages publiques uniquement)

Ces outils lisent seulement des pages publiques. Ils n'utilisent ni identifiant ni API privée.

| Script | Ce qu'il fait |
|---|---|
| `yt_channel.py <handle> 15 sortie.json` | Relève une chaîne YouTube sur ses 15 derniers shorts : abonnés, date, vues exactes, moyenne, médiane, posts sur 7 j et sur 30 j. |
| `yt_search.py fr\|us week\|month "requête"` | Recherche YouTube publique, limitée aux vidéos de moins de 3 min mises en ligne cette semaine ou ce mois-ci. |
| `yt_video.py <id> ...` | Lit la date, les vues exactes et la chaîne d'un short. |
| `rank.py fichier.jsonl N` | Classe les résultats de recherche par vues affichées. |
| `tt_profile_html.py <handle> ...` | Lit la page publique d'un profil TikTok : abonnés, j'aime totaux et nombre de vidéos. |

Le HTML public de TikTok ne montre pas la liste des vidéos d'un profil. Les vues vidéo par vidéo ne sont donc pas disponibles sur TikTok par cette voie.

Chaque relevé est daté :
- les données brutes vont dans `../releves/AAAA-MM-JJ/` ;
- les lignes s'ajoutent à `../historique.csv` (vidéos) et à `../historique_tiktok_profils.csv` (profils TikTok).

Si une vidéo n'a qu'un seul relevé, on donne ses vues sans calculer de vitesse.

Comptes suivis au 2026-12-05 :
- FR, YouTube : `Ilsontv%C3%A9cu%C3%A7a`, `NotaBeneMovies`, `Ystoire_yt`, `horscartegeo`, `savaistu91`
- US, YouTube : `RicksClips3000`, `zackdfilms`, `worldcompareofficial1`, `AniMatters.official`, `FactsWithDouglas67`
- TikTok : `ilsontvecuca`, `notabenemovies`, `loftuscheek08`
