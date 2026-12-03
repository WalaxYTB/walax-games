# Walax Games — instructions pour Claude

Site de jeux de Cédrik (style Kizi). Un Worker Cloudflare (nom « valhook ») sert le site et gère les comptes.

## Structure
- `site/index.html`, `site/portail/` : le portail (accueil, page de jeu, compte). Réglages pub dans `site/portail/config.js`.
- `site/jeux.json` : la liste des jeux affichés (titre, accroche, description, image, catégories, couleur, statut `jouable` ou `bientot`).
- `site/jeux/<id>/` : chaque jeu, avec son `index.html`. Les chemins dans un jeu doivent être RELATIFS (pas de `/assets/...`).
- `site/img/<id>.jpg` : image de couverture 1280 × 720.
- `src/worker.js` (relais multijoueur + routes `/api/*`), `src/bank.js` (comptes, achats Stripe, sauvegarde du profil).
- Les clés Stripe sont des secrets Cloudflare (`STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET`) : ne jamais les mettre dans le dépôt.

## Mettre à jour un jeu
1. Remplacer le contenu de `site/jeux/<id>/` par la nouvelle version du jeu (dossier complet, `index.html` à la racine).
2. Si le jeu était « bientot », passer `statut` à `jouable` dans `site/jeux.json` et ajouter `site/img/<id>.jpg`.
3. Commit + push sur `main` : Cloudflare redéploie tout seul en 1 à 2 minutes.

## Ajouter un nouveau jeu
Créer `site/jeux/<nouvel-id>/`, ajouter une entrée dans `site/jeux.json` et une couverture dans `site/img/`.

## Compte unique
Le portail et les jeux partagent la session dans `localStorage['valhook_compte']` ({nom, jeton}) et appellent `/api/` (connexion, inscription, moi, reclamer, sauvegarde, acheter). Un jeu peut lire cette clé pour savoir qui est connecté.

## Règles de design
Jamais d'emoji dans les interfaces : icônes dessinées (SVG) et rendu professionnel.
