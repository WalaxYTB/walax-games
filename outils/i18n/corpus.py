# Walax Games — liste de tout ce qu'il faut traduire sur le site (source en français).
# python3 outils/i18n/corpus.py  →  outils/i18n/corpus.json (sections : t exact, h html, p motifs, m mots du catalogue)
import json, re, os, subprocess
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(os.path.dirname(ICI))
crawl = json.load(open('/tmp/cles.json')) if os.path.exists('/tmp/cles.json') else []
JETER = {', et toi', ', ou', '1 jeton par minute de jeu', '25 jetons par succès', 'Ton ami reçoit', 'Tu gagnes', 'de jouer à', 'et', 'Recharge tes', 'Thèmes du', 'site',
  'GAMES', 'WALAX', 'Walax Games', 'VALHOOK', 'VOXIDE', 'SIGNAL 13', 'Yeet Express', 'Le Concierge', 'iPhone', 'PC', 'FPS', 'Battle Royale', 'Top 1', 'Ratio K/D', 'walaxgames.com / voxide',
  'toi@exemple.com', 'Ex. : Cedrik_99', 'Stripe :', 'Erreur serveur (', 'webhook non configuré', 'signature expirée', 'signature invalide', 'Route inconnue', 'Action inconnue', 'Requête invalide',
  'Trop gros', 'Ce pseudo n\'est pas à toi', 'Sauvegarde trop grosse', 'Sauvegarde invalide', 'Pack inconnu', 'Clé invalide', 'Cette clé ne correspond à aucun pack de ce jeu', 'Thème', 'Après l\'achat, ouvre', 'Aperçu du thème'}
t = [c for c in crawl if c not in JETER and not c.startswith('. Certains thèmes') and not c.startswith('et un avatar exclusif')]
t += ['Vous êtes maintenant amis', 'C\'est fait', 'Profil enregistré', 'Sons activés', 'Sons coupés', 'Langue', 'Et encore', 'Va voir ton profil', 'Niveau supérieur', 'Pas encore débloqué', 'Dans ta collection.',
  'Joue et réussis des succès pour en gagner d\'autres', 'Succès à réussir', 'Crée un compte pour acheter', 'Les objets premium arrivent bientôt. Ils soutiennent le studio et restent purement cosmétiques.',
  'Tes amis de VOXIDE', 'Demandes reçues', 'Demandes envoyées', 'En attente', 'Annuler', 'Accepter', 'Refuser', 'Voir sa carrière', 'Retirer', 'Confirmer', 'Ajouter en ami', 'Accepter sa demande', 'Demande envoyée', 'Ami',
  'Derniers succès', 'Aucun succès pour l\'instant.', 'Aucun jeu pour l\'instant.', 'Tu as tout débloqué. Respect.', 'Rien ici pour l\'instant.', 'Tu as tout débloqué dans cette catégorie.', 'Bientôt', 'Chargement…',
  'Impossible de charger tes amis. Réessaie dans un instant.', 'Impossible de charger ce profil.', 'Ce joueur n\'existe pas.', 'Impossible de charger les offres. Réessaie dans un instant.', 'Paiement réussi, merci !',
  'Les achats iront sur ce compte', 'Changer de compte', 'Connecte-toi pour acheter', 'Ouverture…', 'Dans ton casier', 'Premium', 'Offert', 'Inscription avec un lien d\'invitation', 'Équipé', 'Zombies', 'Multijoueur', 'Victoires',
  'Mot de passe oublié', 'Envoyer le lien', 'Vérifie tes courriels', 'Retour à la connexion', 'Enregistrer et me connecter', 'Nouveau mot de passe', 'Confirme le mot de passe', 'Ajouter', 'Changer',
  'Trop court', 'Faible', 'Correct', 'Bon', 'Excellent', 'Choisis un nom de joueur.', 'Thèmes du site', 'Mon profil', 'Ouvrir le casier', 'jamais vu', 'à l\'instant', 'il y a longtemps']
seen = []; [seen.append(x) for x in t if x not in seen]; t = seen
h = ['Paiement sécurisé par itch.io. Nous ne voyons jamais tes informations bancaires. Les éclats n\'ont pas de valeur en argent réel et restent propres à VOXIDE. <a>Conditions</a>',
  'Pas besoin de compte pour jouer. Si tu en crées un, gratuitement, ta progression, tes cosmétiques et tes achats te suivent dans tous nos jeux. Besoin d\'aide pour bien débuter ? Lis notre <a>guide de VOXIDE</a>, ou <a>découvre qui nous sommes</a>.',
  'Recharge tes <em>éclats</em>', 'Thèmes du <em>site</em>',
  'Ton ami reçoit <b>250 jetons</b> et un avatar exclusif dès son inscription. Quand il atteint le niveau 3 (environ 1 h de jeu), vous recevez chacun <b>100 éclats VOXIDE</b>, et toi <b>300 jetons</b>.',
  'Trois façons<br>de jouer à <em>VOXIDE</em>',
  'Tu gagnes <b>1 jeton par minute de jeu</b> et <b>25 jetons par succès</b>. Certains thèmes se débloquent aussi avec ton niveau ou un succès. Le thème change les couleurs de tout le site.',
  'Tu gagnes <b>1 jeton par minute de jeu</b> et <b>25 jetons par succès</b>. Certains thèmes se débloquent aussi avec ton niveau ou un succès. Le thème change les couleurs de tout le site. <b>Connecte-toi pour acheter un thème.</b>',
  'Courriel <em>recommandé</em>']
# motifs : {a} {b}… sont remplacés (et traduits s'ils sont du texte)
p = ['Niv. {a}', 'Niveau {a}', 'Niveau {a} / {b}', '{a} / {b} XP pour le niveau {c}', 'Encore {a} XP : joue et réussis des succès.', '{a} de jeu', 'Débloqué le {a}', 'Pour l\'obtenir : {a}.', 'Pour l\'obtenir : {a}. {b}',
  'Succès : {a}', 'Prestige {a} · Niveau multijoueur {b} · {c} de jeu', 'Niveau multijoueur {a} · {b} de jeu', '{a} succès', '{a} amis', '{a} ami', 'Parraine {a} amis', 'Parraine {a} ami', '{a} jetons', '{a} jeux', '{a} gemmes Walax',
  'Acheter {a}', 'Il te manque {a} jetons', 'Il te manque {a} jetons. Tu en gagnes 1 par minute de jeu et 25 par succès.', 'Vu {a}', 'il y a {a} min', 'il y a {a} h', 'il y a {a} j', 'Membre depuis · vu {a}',
  'Niveau {a} · {b} de jeu', '{a} invité · {b} validé : {c}', '{a} invités · {b} validés : {c}', '{a} invités · {b} validé : {c}', '{a} nouveaux objets dans ton casier', '{a} nouvel objet dans ton casier', '{a} autres succès',
  'Débloqué : {a}', 'À débloquer : {a}', '{a} équipé', '{a} débloqué et équipé', 'Thème {a} débloqué et équipé', 'Aperçu du thème {a} : il disparaît quand tu quittes le casier', 'Aperçu du thème {a} (reclique pour revenir)',
  'Demande envoyée à {a}', '{a} retiré de tes amis', 'Bienvenue, {a} !', 'Content de te revoir, {a}', 'Jouer à {a}', 'Boutique — {a} | Walax Games', '{a} — Joue gratuitement en ligne | Walax Games', '{a} — Bientôt sur Walax Games',
  '{a} — Profil | Walax Games', 'Jeux {a}', '{a} — Walax Games', '{a} · Jouable', '{a} · Bientôt', 'Walax Games · {a}', 'VOXIDE · {a}', 'Après l\'achat, ouvre {a} > Boutique et connecte ton compte itch.io',
  'Lance {a} en étant connecté pour les recevoir.', 'Tes {a} sont ajoutés à ton compte. Lance {b} en étant connecté pour les recevoir.', 'Ouvre {a}', 'Va dans Boutique, puis {a}.', 'À propos de {a}', 'Lien copié',
  '<b>{a}</b> t\'invite : 250 jetons, un avatar et un cadre exclusifs t\'attendent.', 'Amis <em>{a}</em>', '{a} <small>éclats</small>', 'Jeux {a} <small>{b} jeux</small>', 'Équipé en ce moment. {a}', 'Dans ta collection. {a}']
# mots du catalogue
os.chdir(RACINE)
cat = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', '''
await import('./site/portail/catalogue.js'); const C = globalThis.WalaxCatalogue; const o = { noms: [], bases: [], mods: [] };
const add = (a, x) => { if (x && !a.includes(x)) a.push(x); };
for (const s of C.SUCCES) { add(o.noms, s.nom); add(o.noms, s.desc); }
for (const k of ['cadre', 'fond', 'titre', 'theme']) for (const it of C.LISTES[k]) { if (!it.f || it.s === 'holo' || it.s === 'vivant' || it.exclu) add(o.noms, it.nom); if (it.desc) add(o.noms, it.desc); }
for (const k in C.AV) add(o.bases, C.AV[k].nom);
for (const r of C.RAR) add(o.noms, r.nom); for (const k in C.TIER) add(o.noms, C.TIER[k][0]);
console.log(JSON.stringify(o));''']).decode())
# couleurs et styles (le dernier mot des noms composés)
mods = ['rubis', 'ambre', 'citron', 'jade', 'lagon', 'saphir', 'améthyste', 'rose bonbon', 'ombre', 'givre', 'doré', 'négatif', 'holographique',
        'lisse', 'rayé', 'damier', 'métal', 'lumineux', 'tourbillon', 'dégradé', 'halo', 'rayures', 'grille', 'étoilé']
teintes = ['Rubis', 'Corail', 'Ambre', 'Soleil', 'Citron', 'Jade', 'Menthe', 'Lagon', 'Azur', 'Saphir', 'Indigo', 'Améthyste', 'Orchidée', 'Rose', 'Argent', 'Charbon']
noms = [n for n in cat['noms'] if n not in t] ; bases = [b for b in cat['bases'] + teintes if b not in noms]
out = {'t': t + noms, 'h': h, 'p': p, 'b': bases, 'm': mods}
json.dump(out, open(os.path.join(ICI, 'corpus.json'), 'w'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in out.items()}, sum(len(x.split()) for v in out.values() for x in v), 'mots')
