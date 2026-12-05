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
2. Si le jeu était « bientot », passer `statut` à `jouable` dans `site/jeux.json`, ajouter `site/img/<id>.jpg`, et ENLEVER ses deux lignes de `run_worker_first` dans `wrangler.toml` (un jeu jouable doit être servi sans passer par le Worker : 0 requête comptée sur le forfait gratuit).
3. Commit + push sur `main` : Cloudflare redéploie tout seul en 1 à 2 minutes.

## Ajouter un nouveau jeu
Créer `site/jeux/<nouvel-id>/`, ajouter une entrée dans `site/jeux.json` et une couverture dans `site/img/`.

## Compte unique
Le portail et les jeux partagent la session dans `localStorage['valhook_compte']` ({nom, jeton}) et appellent `/api/` (connexion, inscription, moi, reclamer, sauvegarde, acheter). Un jeu peut lire cette clé pour savoir qui est connecté.

## Achats en vrai argent (Stripe) dans un jeu
Tout passe par le même compte Stripe et le même serveur ; rien à configurer dans Stripe.
1. Dans `src/bank.js`, ajouter le jeu dans `JEUX` : `<id>: { monnaie: 'gemmes', packs: { p1: { runes: 500, bonus: 0, cents: 499, nom: '...' }, ... } }` (`runes` = quantité de la monnaie du jeu, prix en cents CAD).
2. Dans le `index.html` du jeu, juste avant `</body>` :
   ```html
   <script src="../../portail/walax-achats.js"></script>
   <script>WalaxAchats.init({ jeu: '<id>', crediter: n => { /* ajoute n à la monnaie premium du jeu et sauvegarde */ } });</script>
   ```
   `crediter` peut retourner `'recharger'` si le jeu ne peut pas modifier sa monnaie en direct (on modifie alors le localStorage puis la page se recharge).
   Un bouton « Acheter des … » apparaît en bas à gauche quand la souris n'est pas capturée ; `WalaxAchats.ouvrir()` ouvre la boutique depuis un bouton du jeu.
3. Commit + push. Exemples : `site/jeux/yeet/index.html`, `site/jeux/concierge/index.html`. VALHOOK a sa propre boutique (`js/account.js`).

## Règles de design
Jamais d'emoji dans les interfaces : icônes dessinées (SVG) et rendu professionnel.

## Monnaie infinie : retirée pour de bon
L'option test de monnaie infinie a été retirée de tous les jeux (VALHOOK, VOXIDE, SIGNAL 13, Yeet Express). Ne jamais la remettre : aucun bouton ou réglage « monnaie infinie », « illimitée » ou « mode test » dans les paramètres ni dans la boutique.
Avant de publier une mise à jour d'un jeu, faire un `git pull` et partir de la version actuelle du dépôt, pour ne pas écraser ce retrait ni les achats Stripe déjà intégrés (le script `walax-achats.js` juste avant `</body>`).

## Forfait gratuit Cloudflare (100 000 requêtes Worker par jour)
Les fichiers des jeux sont gratuits et illimités ; seules comptent les routes `/api/*` et les pages listées dans `run_worker_first`. Ne pas ajouter d'appels réguliers au serveur (minuteries, vérification à chaque focus) : `walax-achats.js` ne vérifie les achats qu'au lancement du jeu et au retour d'un paiement, et garde les offres en cache 30 minutes.

## Accueil 3D
`site/portail/scene3d.js` (module, Three.js copié dans `site/portail/vendor/`) dessine, en fond plein écran de l'accueil, le titre du jeu en blocs 3D (assemblage, survol, explosion au clic) au-dessus d'un terrain de blocs ; la caméra suit le défilement. Il se coupe tout seul si le navigateur n'utilise pas la carte graphique, se met en pause hors de l'écran, et baisse sa résolution si l'ordi rame. Ne pas ajouter d'effet `backdrop-filter` (flou transparent) : ça figeait Chrome sur certaines cartes NVIDIA.

## Achats via itch.io (TEMPORAIRE, en attendant que Stripe soit vérifié)
`site/portail/walax-achats.js` a `const ITCH = true;` : pas de bouton Stripe, la page Boutique du site renvoie vers les packs itch.io (walax.itch.io/voxide-pochette, etc.), et VOXIDE ouvre sa boutique itch.io sur le site.
Cette condition (`!window.WalaxAchats.itch`) est maintenant dans le code source de VOXIDE (bastion/src/main.js), donc chaque nouvelle version la garde. Pour publier VOXIDE sur le site, utiliser `/home/claude/deploy_site.py` : il garde `walax-amis.js` avant le script du jeu et le bloc `walax-achats.js` avant `</body>`, et refuse de continuer s'il en manque un.
Quand Stripe est en mode réel : remettre `ITCH = false` (le reste revient tout seul comme avant).
Téléchargement PC de VOXIDE : champ `telecharger` dans `site/jeux.json` (https://walax.itch.io/voxide).

## Profil joueur (niveau, avatar, succès)
`site/portail/profil.js` : avatars en pixel art (12 × 12), cadres, bannières, titres, liste des succès (`SUCCES`, par jeu) et page `?profil` / `?joueur=<nom>` (profil public).
- XP = 1 par minute de jeu + 100 à 1 000 par succès ; niveau = floor(sqrt(XP / 50)) + 1. Les cosmétiques se débloquent par niveau ou par succès (`COSM`).
- Temps de jeu : `walax-achats.js` compte les secondes jouées (onglet visible, joueur actif) dans `localStorage['walax-temps-att']`, sans requête. Le portail envoie tout en UNE requête `/api/profil` à son ouverture (à la place de `/api/moi`).
- Succès de VOXIDE lus dans sa sauvegarde (`bastionz_save_v1`, stats). Un jeu peut aussi débloquer un succès du site : `WalaxAchats.succes('<id>')` (l'id doit exister dans `SUCCES`).
- Pour un nouveau jeu : ajouter ses succès dans `SUCCES` (jeu: '<id>') et, si voulu, des avatars débloqués par ces succès.
- CATALOGUE : `site/portail/catalogue.js` (chargé par le site ET importé par `src/bank.js`) contient tous les objets (≈ 1 100 : avatars + variantes de couleur, cadres, bannières, titres, thèmes), leur rareté (0 Commun → 5 Mythique) et leur source : niveau, succès, prix en jetons, ou premium (vrai argent, « bientôt »). Les prix ne sont définis QUE là : le serveur les relit.
- Page Casier (`?casier`, onglet « Casier » du menu) : possédés d'abord puis à débloquer, filtres par rareté, recherche, aperçu sur la carte du joueur. Achats en jetons : `/api/profil` avec `acheter: '<type>:<id>'`.
- Thèmes du site : changent les variables CSS `--a1 --a2 --a3 --a4` (+ `--a1rgb --a2rgb --a4rgb`, fond facultatif). Dans portail.css, utiliser ces variables, jamais les couleurs d'accent en dur. Jetons : 1 par minute de jeu + 25 par succès, moins les achats.

## Amis, parrainage, carrière (relié aux jeux)
- Page `?amis` (menu « Amis », pastille = demandes reçues) : ajout par nom, demandes, suggestions « Tes amis de VOXIDE », lien d'invitation `?parrain=<nom>`. Tables `amis`, `codes_vx`, `parrainages` (src/bank.js).
- XP partout : le serveur lit la sauvegarde VOXIDE envoyée au compte (`sauvegardes_jeu`, envoyée par le jeu depuis le site, itch.io, .exe…) pour le temps de jeu, les succès et la carrière affichée sur le profil.
- Amis du site → amis dans VOXIDE : le portail range les codes d'ami VOXIDE des amis dans `localStorage['walax-amis-vx']` et `site/portail/walax-amis.js`, chargé dans le `<head>` de VOXIDE AVANT le script du jeu, les ajoute à la sauvegarde. À garder si VOXIDE est remplacé.
- Parrainage (`PARR` dans bank.js) : filleul +250 jetons et objets « filleul » ; quand le filleul atteint le niveau 3, +150 jetons pour lui et +300 jetons au parrain. JAMAIS d'éclats gratuits (règle de Cédrik : les éclats restent payants), ni ici ni dans les futures récompenses (quotidien, défis, classements). Paliers 1/3/5/10/25 = objets `r: { parrain: n }` du catalogue. Max 3 parrainages par connexion internet et par jour.
- Thèmes animés : `site/portail/effets.js` (`WalaxFx.set(fx, couleurs)`) dessine un fond animé derrière tout le site (canvas 2D, 30 i/s max, pause onglet caché/partie, coupé si « moins d'animations » ou si le joueur désactive « Effets animés » dans Casier > Thèmes). Un thème animé a `fx: '<effet>'` dans le catalogue (neige, braises, etoiles, matrice, synthwave, orage, lucioles, bulles, pixels, confettis, galaxie, trounoir, aurore, prisme, lave).
- Sons du site : `site/portail/sons.js` (`WalaxSfx.play(nom)`), sons synthétisés en Web Audio (aucun fichier) : clic, survol des cartes, onglet, jouer, blocs qui cassent (titre 3D), pop (équiper), verrou, achat, succès, niveau. Volume bas, bouton haut-parleur dans l'en-tête (`localStorage['walax-son']`).

## Traductions (14 langues)
`site/portail/i18n.js` détecte la langue (`?lang=`, puis `localStorage['walax-lang']`, puis la langue du navigateur ; anglais par défaut) et traduit le portail en direct (textes, placeholders, titres). Sélecteur globe dans l'en-tête. Langues : fr en es pt de it nl pl ru tr ar ja ko zh (arabe en droite à gauche). Les noms de joueurs (`translate="no"`) et les pages statiques (guides, à propos) restent tels quels.
Pour ajouter un texte : le mettre en français dans le code, relancer `python3 outils/i18n/corpus.py`, ajouter sa traduction dans chaque `outils/i18n/<lang>.json` (`rechunk.py <lang> "<index>=texte"`), vérifier avec `verif.py <lang>`, puis `python3 outils/i18n/construire.py` (écrit `site/portail/i18n/<lang>.js`). Un texte sans traduction reste simplement en français.

## Pub en fin de partie (Google H5 Games Ads)
`walax-achats.js` : `WalaxAchats.finPartie({pause, reprise})`, appelé par un jeu quand une partie se termine, montre une pub plein écran Google (`adBreak`, type `next`), au plus une toutes les 3 min et jamais dans les 2 premières minutes, puis la carte « Joue sans pub : version PC sur itch.io » (liens dans `SANS_PUB`). Jamais de pub pendant le jeu lui-même (règle Google).
`PUBS_JEU = false` tant que Google n'a pas accepté le site dans le programme H5 Games Ads (sur demande, après l'approbation AdSense du site). Test : ajouter `?pubtest` à l'adresse (pubs factices de Google).

## Codes cadeaux
`CADEAUX` dans `src/bank.js` : empreinte SHA-256 du code (majuscules, sans tirets) → `{ jeu, n, max }`. Le code lui-même n'est JAMAIS dans le dépôt. Le joueur ouvre `walaxgames.com/?cadeau=CODE` (connexion demandée si besoin) ; la monnaie va dans `soldes` et arrive au prochain lancement du jeu sur le site. Un compte ne peut utiliser un code qu'une fois, `max` comptes au total.

## Programme créateurs
`src/bank.js` : `CREA` (part 5 % de ce que Walax reçoit VRAIMENT : prix itch.io moins `itchPart` 10 %, ou Stripe moins ses frais ; lien joueur-créateur valable 30 jours ; minimum 1 000 abonnés ; +100 jetons au joueur la 1re fois), `ADMINS` (compte `Walax`). Tables `createurs`, `liens_createur`, `ventes_createur`. Routes `createurs`, `createur/postuler`, `createur/soutenir`, `admin/createurs`, `admin/createur` (accepter, refuser, payer).
Page `?createurs` (lien en bas de page) : soutenir un code, liste des créateurs, candidature, tableau de bord du créateur. Lien à partager : `?createur=CODE`. Page `?admin` : candidatures, montants à payer, « Marquer payé ». Cédrik paie lui-même les créateurs (PayPal, Interac…).
Attribution : `venteCreateur()` est appelée au webhook Stripe et dans `itch/reclamer`. Pour itch.io, le serveur doit connaître le compte Walax : `walax-achats.js` ajoute la connexion Walax aux requêtes `/api/itch/reclamer` faites par un jeu sur walaxgames.com (sur itch.io / .exe : le serveur retrouve le compte Walax grâce à la table `itch_comptes`, remplie dès que le joueur a récupéré un achat une fois sur le site ; sinon il faut que VOXIDE envoie la connexion Walax).
Fichier : `site/portail/createurs.js` (`WalaxCrea.page`, `WalaxCrea.admin`). Textes pas encore traduits (restent en français).

## Récompenses, défis, classements
- `src/bank.js` : `recompenses()` (appelée dans la route `profil`) gère la récompense du jour (`QUOT`, série dans `d.quot`, réclamée avec `quotidien: 1`) et 3 défis par semaine (`DEFIS`, `defisDe(semaine)`, progression = stat VOXIDE de la sauvegarde en ligne − stat au début de la semaine, dans `d.defis`). Gains cumulés dans `d.recomp = {j, xp}` (ajoutés aux jetons et à l'XP, côté serveur ET dans profil.js). Jour/semaine à l'heure du Québec (UTC-5). Jamais d'éclats.
- Objets de série : catalogue `r: { serie: n }` (cadres x-serie7/30/100, titres x-assidu/increvable/centenaire), débloqués par `d.quot.max`.
- Classements : table `scores` (round, kills, pvpw, rank, brw, xp) mise à jour par `majScores()` à chaque profil / sauvegarde VOXIDE ; route publique `classement?k=…&amis=1` (top 100, cache 60 s). Page `?classements`.
- Front : `site/portail/recompenses.js` (`WalaxRecomp` : bouton cadeau dans l'en-tête, fenêtre ouverte toute seule une fois par jour, page classements). Pastille admin (candidatures créateurs) = bouton bouclier dans l'en-tête pour le compte Walax.
- Téléphone : barre d'onglets en bas (`renderMbar`), recherche repliée en icône. En-tête ordi : recherche repliée en icône pour que le menu tienne.
- Traductions des textes ajoutés après le corpus : `outils/i18n/supp_fr.json` + `supp_tr1.json` / `supp_tr2.json` (mêmes listes, même ordre) ; `construire.py` les fusionne (motifs les plus longs d'abord).
- SEO : `setMeta()` met aussi à jour l'adresse canonique de chaque page ; `hreflang` des 14 langues dans index.html ; sitemap.xml à jour.
