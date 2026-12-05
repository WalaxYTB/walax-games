/* Walax Games — catalogue des objets de profil (avatars, cadres, bannières, titres, thèmes) et des succès.
   Chargé par le site (window.WalaxCatalogue) ET par le serveur (src/bank.js l'importe pour vérifier les prix).
   Ne rien mettre ici qui dépend du navigateur.
   Rareté : 0 Commun, 1 Peu commun, 2 Rare, 3 Épique, 4 Légendaire, 5 Mythique (premium, vrai argent).
   Source (r) : absente = offert ; {niv} ; {succes} ; {prix} en jetons ; {premium} en gemmes Walax (vrai argent). */
(function (G) {
  const RAR = [
    { nom: 'Commun', c: '#9aa3b5' }, { nom: 'Peu commun', c: '#3ee08a' }, { nom: 'Rare', c: '#3fa0ff' },
    { nom: 'Épique', c: '#b45cff' }, { nom: 'Légendaire', c: '#ffb020' }, { nom: 'Mythique', c: '#ff3d6e' },
  ];
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // ---------- succès ----------
  const TIER = { 1: ['Bronze', '#d38b4f', 100], 2: ['Argent', '#cbd5e1', 250], 3: ['Or', '#ffc83a', 500], 4: ['Épique', '#c77dff', 1000] };
  const h = n => n * 3600;
  const SUCCES = [
    { id: 'w_compte', jeu: 'walax', nom: 'Bienvenue', desc: 'Crée ton compte Walax.', t: 1, ic: 'user', v: c => c.compte ? 1 : 0, but: 1 },
    { id: 'w_look', jeu: 'walax', nom: 'Nouveau look', desc: 'Change ton avatar.', t: 1, ic: 'star', v: c => c.look ? 1 : 0, but: 1 },
    { id: 'w_1h', jeu: 'walax', nom: 'Premiers pas', desc: 'Joue 1 heure au total.', t: 1, ic: 'time', v: c => c.temps, but: h(1), duree: 1 },
    { id: 'w_5h', jeu: 'walax', nom: 'Habitué', desc: 'Joue 5 heures au total.', t: 2, ic: 'time', v: c => c.temps, but: h(5), duree: 1 },
    { id: 'w_20h', jeu: 'walax', nom: 'Accro', desc: 'Joue 20 heures au total.', t: 3, ic: 'time', v: c => c.temps, but: h(20), duree: 1 },
    { id: 'w_100h', jeu: 'walax', nom: 'Pilier de Walax', desc: 'Joue 100 heures au total.', t: 4, ic: 'time', v: c => c.temps, but: h(100), duree: 1 },
    { id: 'w_2jeux', jeu: 'walax', nom: 'Explorateur', desc: 'Joue à 2 jeux Walax différents.', t: 2, ic: 'grid', v: c => c.nbJeux, but: 2 },
    { id: 'w_achat', jeu: 'walax', nom: 'Soutien du studio', desc: 'Fais un achat dans un jeu Walax.', t: 2, ic: 'heart', v: c => c.achats ? 1 : 0, but: 1 },
    { id: 'v_k100', jeu: 'voxide', nom: 'Premier sang', desc: 'Élimine 100 zombies.', t: 1, ic: 'skull', v: c => c.vx.kills, but: 100 },
    { id: 'v_k1000', jeu: 'voxide', nom: 'Faucheur', desc: 'Élimine 1 000 zombies.', t: 2, ic: 'skull', v: c => c.vx.kills, but: 1000 },
    { id: 'v_k10000', jeu: 'voxide', nom: 'Apocalypse', desc: 'Élimine 10 000 zombies.', t: 4, ic: 'skull', v: c => c.vx.kills, but: 10000 },
    { id: 'v_r10', jeu: 'voxide', nom: 'Survivant', desc: 'Atteins la manche 10 en Zombies.', t: 1, ic: 'shield', v: c => c.vx.bestRound, but: 10 },
    { id: 'v_r30', jeu: 'voxide', nom: 'Increvable', desc: 'Atteins la manche 30 en Zombies.', t: 2, ic: 'shield', v: c => c.vx.bestRound, but: 30 },
    { id: 'v_r50', jeu: 'voxide', nom: 'Immortel', desc: 'Atteins la manche 50 en Zombies.', t: 4, ic: 'shield', v: c => c.vx.bestRound, but: 50 },
    { id: 'v_boss', jeu: 'voxide', nom: 'Tueur de géants', desc: 'Bats 25 boss en Zombies.', t: 2, ic: 'horns', v: c => c.vx.bosses, but: 25 },
    { id: 'v_h1000', jeu: 'voxide', nom: 'Œil de lynx', desc: 'Fais 1 000 tirs à la tête en Zombies.', t: 2, ic: 'target', v: c => c.vx.heads, but: 1000 },
    { id: 'v_pk100', jeu: 'voxide', nom: 'Gâchette', desc: '100 éliminations en multijoueur.', t: 1, ic: 'target', v: c => c.vx.pvpKills, but: 100 },
    { id: 'v_pk1000', jeu: 'voxide', nom: 'Machine de guerre', desc: '1 000 éliminations en multijoueur.', t: 3, ic: 'target', v: c => c.vx.pvpKills, but: 1000 },
    { id: 'v_pw10', jeu: 'voxide', nom: 'Vainqueur', desc: 'Gagne 10 parties en multijoueur.', t: 1, ic: 'trophy', v: c => c.vx.pvpWins, but: 10 },
    { id: 'v_pw50', jeu: 'voxide', nom: 'Conquérant', desc: 'Gagne 50 parties en multijoueur.', t: 3, ic: 'trophy', v: c => c.vx.pvpWins, but: 50 },
    { id: 'v_serie', jeu: 'voxide', nom: 'Inarrêtable', desc: 'Fais une série de 25 éliminations.', t: 3, ic: 'bolt', v: c => c.vx.pvpBestStreak, but: 25 },
    { id: 'v_rk', jeu: 'voxide', nom: 'Compétiteur', desc: 'Gagne 10 parties classées.', t: 2, ic: 'rank', v: c => c.vx.rankedWins, but: 10 },
    { id: 'v_br1', jeu: 'voxide', nom: 'Dernier debout', desc: 'Gagne une partie de Battle Royale.', t: 2, ic: 'crown', v: c => c.vx.brWins, but: 1 },
    { id: 'v_br10', jeu: 'voxide', nom: 'Roi de l\'île', desc: 'Gagne 10 parties de Battle Royale.', t: 4, ic: 'crown', v: c => c.vx.brWins, but: 10 },
    { id: 'v_secret', jeu: 'voxide', nom: 'Fouineur', desc: 'Trouve 5 secrets en Zombies.', t: 2, ic: 'eye', v: c => c.vx.secrets, but: 5 },
    { id: 'v_niv', jeu: 'voxide', nom: 'Vétéran de VOXIDE', desc: 'Atteins le niveau 50 en multijoueur.', t: 3, ic: 'star', v: c => c.vx.niv, but: 50 },
  ];
  const SX = Object.fromEntries(SUCCES.map(s => [s.id, s]));

  // ---------- avatars dessinés (12 × 12) ----------
  const AV = {
    recrue: { nom: 'Recrue', bg: ['#2b3a22', '#141a10'], pal: { g: '#6b8c43', G: '#465f2b', s: '#f0c19a', k: '#1d1d2b', m: '#b5654f', o: '#56703a', y: '#ffcc40' },
      px: ['............', '...gggggg...', '..ggGggggg..', '.gggggggggg.', '.GGGGGGGGGG.', '..ssssssss..', '..skksskks..', '..ssssssss..', '..sssmmsss..', '...ssssss...', '..oooooooo..', '.oooooyoooo.'] },
    robot: { nom: 'Robot', bg: ['#173247', '#0b1622'], pal: { y: '#ffb340', n: '#6c7688', M: '#c9d1dc', c: '#38e6ff', k: '#2a2f3a', N: '#4a5263' },
      px: ['.....yy.....', '.....nn.....', '..nnnnnnnn..', '.nMMMMMMMMn.', '.nMccMMccMn.', '.nMccMMccMn.', '.nMMMMMMMMn.', '.nMkkkkkkMn.', '.nMMMMMMMMn.', '..nnnnnnnn..', '...nnnnnn...', '.NNNNNNNNNN.'] },
    alien: { nom: 'Alien', bg: ['#2a1a4a', '#120a22'], pal: { a: '#8be06a', A: '#5fae48', k: '#101418', w: '#ffffff', p: '#6b4fd8' },
      px: ['............', '....aaaa....', '..aaaaaaaa..', '.aaaaaaaaaa.', '.akwkaakwka.', '.akkkaakkka.', '.aakkaakkaa.', '..aaaaaaaa..', '...aaAAaa...', '....aaaa....', '...pppppp...', '..pppppppp..'] },
    renard: { nom: 'Renard', bg: ['#4a2a12', '#1e1008'], pal: { o: '#f07a2a', p: '#7a3210', k: '#1b1b22', w: '#fff4e6' },
      px: ['.o........o.', '.oo......oo.', '.opo....opo.', '.oooooooooo.', 'oooooooooooo', 'ookkooookkoo', 'oooooooooooo', '.wwwoooowww.', '..wwwkkwww..', '...wwwwww...', '....wwww....', '............'] },
    chat: { nom: 'Chat', bg: ['#2a2f3f', '#12141c'], pal: { g: '#8a8f9e', p: '#ff8fb0', y: '#b8f05a', k: '#111111', w: '#e8e8ee' },
      px: ['.g........g.', '.gg......gg.', '.gpg....gpg.', '.gggggggggg.', 'gggggggggggg', 'ggyyggggyygg', 'ggykggggkygg', 'gggggppggggg', 'gggggggggggg', '.gggwwwwggg.', '..gggggggg..', '............'] },
    slime: { nom: 'Slime', bg: ['#123a2a', '#071a12'], pal: { s: '#45d98a', S: '#2a9c5e', k: '#0f2a1c', w: '#c8ffe0' },
      px: ['............', '............', '............', '.....ss.....', '....ssss....', '...swssss...', '..swwsssss..', '.sskksskkss.', '.sskksskkss.', '.ssssskssss.', 'ssssssssssss', '.SSSSSSSSSS.'] },
    hibou: { nom: 'Hibou', bg: ['#3a2a1a', '#18110a'], pal: { b: '#8a5a34', w: '#f3ead8', y: '#ffcf3a', k: '#111111', o: '#f39c2a', c: '#d9b48a', B: '#a87b52' },
      px: ['.b........b.', '.bb......bb.', '.bbbbbbbbbb.', 'bwwwwbbwwwwb', 'bwyywbbwyywb', 'bwykwbbwkywb', 'bbwwwoowwwbb', 'bbbbbobbbbbb', '.bbcBcBcbbb.', '.bbccccccbb.', '..bbbbbbbb..', '...oo..oo...'] },
    viking: { nom: 'Viking', bg: ['#3a2418', '#170e08'], pal: { w: '#efe4cc', h: '#8b919c', H: '#c3c9d2', s: '#f0c19a', k: '#1d1d2b', b: '#d9842c', r: '#8a3030' },
      px: ['w..........w', 'w..hhhhhh..w', 'ww.hHhhhh.ww', '.whhhhhhhhw.', '..hhhhhhhh..', '..ssssssss..', '..skksskks..', '..bssssssb..', '..bbbssbbb..', '..bbbbbbbb..', '.rrbbbbbbrr.', 'rrrrbbbbrrrr'] },
    ninja: { nom: 'Ninja', bg: ['#3a1414', '#160808'], pal: { n: '#23232f', N: '#34344a', r: '#e0413e', s: '#f0c19a', k: '#111111' },
      px: ['............', '...nnnnnn...', '..nnnnnnnn..', '.rrrrrrrrrrr', '..nnnnnnnn.r', '..ssssssss..', '..skksskks..', '..nnnnnnnn..', '..nnnnnnnn..', '...nnnnnn...', '..NNNNNNNN..', '.NNNNNNNNNN.'] },
    fantome: { nom: 'Fantôme', bg: ['#1c2350', '#0a0d22'], pal: { w: '#e6ecff', k: '#2a2f55', b: '#ff8fb0' },
      px: ['............', '....wwww....', '..wwwwwwww..', '.wwwwwwwwww.', '.wwkkwwkkww.', '.wwkkwwkkww.', '.wbwwwwwwbw.', '.wwwwkkwwww.', '.wwwwkkwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', '.w.ww..ww.w.'] },
    astronaute: { nom: 'Astronaute', bg: ['#0d1a3a', '#050a18'], pal: { w: '#e9edf2', W: '#b9c2cf', v: '#1b2a55', V: '#6fa8ff', r: '#e0413e', b: '#38a0ff' },
      px: ['...wwwwww...', '..wwwwwwww..', '.wwwwwwwwww.', '.wvvvvvvvvw.', '.wvVVvvvvvw.', '.wvVvvvvvvw.', '.wvvvvvvvvw.', '.wwwwwwwwww.', '..WwwwwwwW..', '.wwwrwwbwww.', 'wwwwwwwwwwww', 'WwwwwwwwwwwW'] },
    pirate: { nom: 'Pirate', bg: ['#16283a', '#08111a'], pal: { k: '#1b1b22', w: '#f0f0f0', s: '#e8b48a', b: '#3a2416', m: '#a0503c', r: '#c0392b' },
      px: ['............', '..kkkkkkkk..', '.kkkkwkkkkk.', 'kkkkkkkkkkkk', '..ssssssss..', '..kkksskks..', '..ssssssss..', '..bssssssb..', '..bbbmmbbb..', '...bbbbbb...', '..rrwwwwrr..', '.rrrwrrwrrr.'] },
    ours: { nom: 'Ours', bg: ['#2e1d10', '#120b05'], pal: { b: '#7a4b2a', m: '#d9a877', k: '#1b1108' },
      px: ['.bb......bb.', 'bbbb....bbbb', 'bbbbbbbbbbbb', 'bbbbbbbbbbbb', 'bbkkbbbbkkbb', 'bbbbbbbbbbbb', 'bbbmmmmmmbbb', 'bbmmmkkmmmbb', 'bbmmmmmmmmbb', '.bbmmmmmmbb.', '..bbbbbbbb..', '............'] },
    dragon: { nom: 'Dragon', bg: ['#3a0e0e', '#160404'], pal: { y: '#ffcf3a', r: '#c0392b', R: '#8e2a20', k: '#1b0b0b', w: '#ffffff', o: '#ff8a1f' },
      px: ['y..........y', 'yy........yy', '.yrrrrrrrry.', 'rrrrrrrrrrrr', 'rryyrrrryyrr', 'rrykrrrrkyrr', 'rrrrrrrrrrrr', 'rRRRRRRRRRRr', 'rRwRRRRRRwRr', '.rrrkrrkrrr.', '..rrrrrrrr..', '...o.oo.o...'] },
    couronne: { nom: 'Souverain', bg: ['#3a2a08', '#171003'], pal: { y: '#ffcf3a', Y: '#d49a20', r: '#e0413e', b: '#38a0ff', s: '#f0c19a', k: '#1d1d2b', m: '#b5654f', p: '#7a2bd9' },
      px: ['y..y.yy.y..y', 'yy.yyyyyy.yy', 'yyyyyyyyyyyy', 'yrryybbyyrry', '.YYYYYYYYYY.', '..ssssssss..', '..skksskks..', '..ssssssss..', '..ssmmmmss..', '...ssssss...', '..pppppppp..', '.pppppyppppp'] },
    zombie: { nom: 'Zombie', bg: ['#1d3a14', '#0a1806'], pal: { h: '#3a2c20', z: '#86b56b', Z: '#5d8a4a', r: '#ff4040', k: '#1b1b20', w: '#f4f1d0', t: '#4466a0', b: '#8e1f1f' },
      px: ['............', '...hhhhhh...', '..hhhhhhhh..', '..hzzhhzzh..', '..zzzzzzzz..', '..zrrzzrrz..', '..zzzzzzzz..', '..zzzZZzzz..', '..zkwkwkkz..', '...zzzzzz...', '..tttttttt..', '.ttbtttttbt.'] },
    crane: { nom: 'Crâne', bg: ['#2a0a14', '#100308'], pal: { w: '#ece8dc', W: '#bdb7a8', k: '#1b1b22', r: '#ff3b5c' },
      px: ['............', '...wwwwww...', '..wwwwwwww..', '.wwwwwwwwww.', '.wkkkwwkkkw.', '.wkrkwwkrkw.', '.wwwwkkwwww.', '..wwwwwwww..', '...wkwkwkw..', '...WwWwWwW..', '............', '............'] },
    chevalier: { nom: 'Chevalier', bg: ['#14203a', '#070b18'], pal: { r: '#e0413e', h: '#a8b0bc', H: '#e2e7ee', k: '#1b1b22', y: '#3355aa', b: '#ffcc40' },
      px: ['.....rr.....', '....rrr.....', '...hhhhhh...', '..hHhhhhhh..', '.hhhhhhhhhh.', '.hkkkkkkkkh.', '.hhhhhhhhhh.', '.hhkhkhkhhh.', '.hhhhhhhhhh.', '..hhhhhhhh..', '.yyyyyyyyyy.', 'yyybyyyybyyy'] },
    tireur: { nom: 'Tireur d\'élite', bg: ['#22301a', '#0d1408'], pal: { r: '#2d3a28', s: '#e0ae86', k: '#111111', K: '#3a3a3a', c: '#ff3b3b', m: '#a85a44', g: '#4a5a3a', G: '#33402a' },
      px: ['............', '..rrrrrrr...', '.rrrrrrrrrr.', '.rrrrrrrrrrr', '..ssssssss..', '..KKKsskks..', '..KcKsssss..', '..KKKsssss..', '..sssmmsss..', '...ssssss...', '..gggggggg..', '.gggGggGggg.'] },
    masque: { nom: 'Masque Oni', bg: ['#2a0e44', '#10051c'], pal: { w: '#f2efe6', r: '#6a2bd9', k: '#140a22', y: '#ffd84a' },
      px: ['w..........w', 'ww........ww', '.wrrrrrrrrw.', '.rrrrrrrrrr.', 'rrkkrrrrkkrr', 'rrykrrrrkyrr', 'rrrrrrrrrrrr', 'rrrkkkkkkrrr', 'rrkwkwwkwkrr', '.rrkkkkkkrr.', '..rrrrrrrr..', '............'] },
    cristal: { nom: 'Éclat', bg: ['#0a2a3a', '#041218'], pal: { c: '#7ff3ff', C: '#ffffff', d: '#1fb5d6', D: '#0f7fa0' },
      px: ['............', '...cccccc...', '..cCcccccc..', '.cCccccccdc.', 'cccccccccddc', 'dddddddddddd', '.dcccccccdD.', '..dcccccdD..', '...dcccdD...', '....dcdD....', '.....dD.....', '............'] },
    pingouin: { nom: 'Pingouin', bg: ['#0e2a44', '#06121e'], pal: { k: '#1c2230', w: '#f4f6fa', o: '#ff9a1f', b: '#2a3550' },
      px: ['............', '....kkkk....', '...kkkkkk...', '..kkkkkkkk..', '..kwwkkwwk..', '..kwbkkbwk..', '..kkkookkk..', '.kkwwoowwkk.', '.kwwwwwwwwk.', '.kwwwwwwwwk.', '..kwwwwwwk..', '...oo..oo...'] },
    lapin: { nom: 'Lapin', bg: ['#3a1a2e', '#180a14'], pal: { w: '#f5f0f4', p: '#ffb0cc', k: '#2a1a22', g: '#d8cfd6' },
      px: ['...ww..ww...', '...wp..pw...', '...wp..pw...', '...ww..ww...', '..wwwwwwww..', '.wwwwwwwwww.', '.wwkwwwwkww.', '.wppwwwwppw.', '.wwwwkkwwww.', '..wwwppwww..', '...gwwwwg...', '............'] },
    grenouille: { nom: 'Grenouille', bg: ['#123a24', '#06180e'], pal: { g: '#5fcf5a', G: '#3d9a3a', w: '#ffffff', k: '#122016', r: '#e0516a' },
      px: ['............', '..www..www..', '.wwkww.wkww.', '.wkkwwwkkww.', '.gwwwgwwwwg.', 'gggggggggggg', 'gggggggggggg', 'gkggggggggkg', 'ggkkkkkkkkgg', '.ggrrrrrrgg.', '..GGGGGGGG..', '............'] },
    panda: { nom: 'Panda', bg: ['#1e2a1a', '#0b120a'], pal: { w: '#f4f4f4', k: '#1b1b1f', g: '#cfcfd6' },
      px: ['.kk......kk.', 'kkkk....kkkk', '.kwwwwwwwwk.', 'wwwwwwwwwwww', 'wkkkwwwwkkkw', 'wkwkwwwwkwkw', 'wkkkwwwwkkkw', 'wwwwwkkwwwww', 'wwwwgkkgwwww', '.wwwwggwwww.', '..wwwwwwww..', '............'] },
    citrouille: { nom: 'Citrouille', bg: ['#2a1206', '#120702'], pal: { o: '#ff8a1f', O: '#d9661a', g: '#3d9a3a', k: '#1a0a02', y: '#ffd84a' },
      px: ['.....gg.....', '....gg......', '..oOoooOoo..', '.oOooooOooo.', 'oOooooooOooo', 'ookkooookkoo', 'ookyooooykoo', 'oOooookoOooo', 'oOkkkkkkkkoo', '.oOkykykkOo.', '..oOooooOo..', '............'] },
    champignon: { nom: 'Champignon', bg: ['#2a1414', '#120808'], pal: { r: '#e0413e', w: '#ffffff', b: '#f1dfc8', k: '#2a1a12' },
      px: ['............', '....rrrr....', '..rrwwrrrr..', '.rrwwrrrwwr.', 'rrrrrrrrwwrr', 'rwwrrrrrrrrr', 'rwwrrwwrrrrr', '.rrrrwwrrrr.', '...bbbbbb...', '...bkbbkbb..', '...bbbbbb...', '...bbbbbb...'] },
  };

  // personnages assemblés : visage + coiffe + yeux + bouche
  const PEAU = [['#f0c19a', '#d9a07a'], ['#e0ae86', '#c08a62'], ['#c68a5e', '#a56f47'], ['#8d5a3b', '#70452c'], ['#f5d6b8', '#e0b896'], ['#6b4226', '#54321c']];
  const FACE = ['............', '............', '............', '...ssssss...', '..ssssssss..', '..ssssssss..', '..ssssssss..', '..ssssssss..', '..ssssssss..', '...ssssss...', '..cccccccc..', '.cccccccccc.'];
  const YEUX = {
    normal: { 6: '..skksskks..' }, lunettes: { 6: '..kwkkkkwk..', 5: '..ssssssss..' }, colere: { 5: '..skssssks..', 6: '..skksskks..' },
    brillants: { 6: '..sggssggs..' }, visiere: { 6: '..gggggggg..', 5: '..kkkkkkkk..' }, cache: { 6: '..kkksskks..', 5: '.kkssssssss.' },
    endormi: { 6: '..sSSssSSs..' }, surpris: { 5: '..swwsswws..', 6: '..swksswks..' }, clin: { 6: '..skksSSSs..' },
  };
  const BOUCHE = {
    neutre: { 8: '..sssmmsss..' }, sourire: { 8: '..smssssms..', 9: '...smmmms...' }, barbe: { 7: '..bssssssb..', 8: '..bbbmmbbb..', 9: '...bbbbbb...' },
    moustache: { 8: '..sbbbbbbs..' }, masque: { 7: '..hhhhhhhh..', 8: '..hhhhhhhh..', 9: '...hhhhhh...' }, langue: { 8: '..ssmmmmss..', 9: '...sssrss...' },
  };
  const COIFFE = {
    casquette: { 2: '...hhhhhh...', 3: '..hhhhhhhh..', 4: '..hhhhhhhhHH' },
    bonnet: { 1: '....hhhh....', 2: '...hhhhhh...', 3: '..hhhhhhhh..', 4: '..HHHHHHHH..' },
    pompon: { 0: '.....ww.....', 1: '....hhhh....', 2: '...hHhhHh...', 3: '..hhhhhhhh..', 4: '..HHHHHHHH..' },
    cowboy: { 1: '....hhhh....', 2: '...hhhhhh...', 3: '...HHHHHH...', 4: 'hhhhhhhhhhhh' },
    sorcier: { 0: '......h.....', 1: '.....hh.....', 2: '....hhhh....', 3: '...hhyhhh...', 4: '.hhhhhhhhhh.' },
    couronne: { 1: '..y.y..y.y..', 2: '..yyyyyyyy..', 3: '..yryybyry..', 4: '..bbbbbbbb..' },
    capuche: { 1: '...hhhhhh...', 2: '..hhhhhhhh..', 3: '.hhhhhhhhhh.', 4: '.hhhhhhhhhh.', 5: '.h........h.', 6: '.h........h.', 7: '.h........h.', 8: '.h........h.', 9: '.hh......hh.' },
    cornes: { 1: '..w......w..', 2: '..ww....ww..', 3: '...bbbbbb...', 4: '..bbbbbbbb..' },
    crete: { 0: '.....hh.....', 1: '.....hh.....', 2: '....hhhh....', 3: '...shhhhs...' },
    longs: { 2: '...bbbbbb...', 3: '..bbbbbbbb..', 4: '.bbbbbbbbbb.', 5: '.b........b.', 6: '.b........b.', 7: '.b........b.', 8: '.b........b.', 9: '.bb......bb.' },
    courts: { 2: '...bbbbbb...', 3: '..bbbbbbbb..', 4: '..bbsssbbb..' },
    bandeau: { 2: '...bbbbbb...', 3: '..bbbbbbbb..', 4: '.HHHHHHHHHHH' },
    audio: { 2: '...kkkkkk...', 3: '..kbbbbbbk..', 4: '.kbbbbbbbbk.', 5: 'HH........HH', 6: 'HH........HH' },
    aureole: { 0: '...yyyyyy...', 1: '..y......y..', 2: '...bbbbbb...', 3: '..bbbbbbbb..' },
    antenne: { 0: '.....g......', 1: '.....k......', 2: '...hhhhhh...', 3: '..hhhhhhhh..' },
    bob: { 2: '...hhhhhh...', 3: '..hhhhhhhh..', 4: '.HHHHHHHHHH.' },
    hautforme: { 0: '...kkkkkk...', 1: '...kkkkkk...', 2: '...kkkkkk...', 3: '...HHHHHH...', 4: '.kkkkkkkkkk.' },
    chef: { 0: '...wwwwww...', 1: '..wwwwwwww..', 2: '..wwwwwwww..', 3: '...wwwwww...', 4: '..WWWWWWWW..' },
    casque: { 1: '...hhhhhh...', 2: '..hhHhhhhh..', 3: '.hhhhhhhhhh.', 4: '.HHHHHHHHHH.' },
    tresse: { 2: '...bbbbbb...', 3: '..bbbbbbbb..', 4: '..bbsssbbb..', 5: '..........bb', 6: '..........bb', 7: '...........b' },
    afro: { 0: '...bbbbbb...', 1: '.bbbbbbbbbb.', 2: 'bbbbbbbbbbbb', 3: 'bbbbbbbbbbbb', 4: 'bbssssssssbb', 5: 'bb........bb' },
  };
  // [id, nom, coiffe, yeux, bouche, peau, h (coiffe), H (accent), c (habits), b (cheveux), g (lueur), fond]
  const PERSOS = [
    ['rappeur', 'Rappeur', 'casquette', 'lunettes', 'sourire', 2, '#e0413e', '#a02020', '#1d1d2b', '#1b1b1f', '#38e6ff', '#3a1010'],
    ['sorcier', 'Sorcier', 'sorcier', 'brillants', 'barbe', 0, '#4a2fb8', '#ffcf3a', '#3a2a8a', '#d8d8e0', '#7ff3ff', '#1a1040'],
    ['roi', 'Roi', 'couronne', 'normal', 'moustache', 4, '#ffcf3a', '#e0413e', '#8a1a2a', '#6b3a1a', '#fff', '#3a2a08'],
    ['cowboy', 'Cowboy', 'cowboy', 'normal', 'moustache', 1, '#8a5a2a', '#3a2412', '#3a6aa0', '#5a3a1a', '#fff', '#3a2412'],
    ['hacker', 'Hacker', 'capuche', 'visiere', 'neutre', 0, '#2a2f3f', '#1a1d28', '#1a1d28', '#1b1b1f', '#3eff6a', '#06140a'],
    ['demon', 'Démon', 'cornes', 'brillants', 'sourire', 2, '#e0413e', '#a02020', '#3a0a0a', '#1b1b1f', '#ff3b3b', '#2a0606'],
    ['punk', 'Punk', 'crete', 'colere', 'langue', 4, '#ff3dce', '#a0207a', '#1d1d2b', '#1b1b1f', '#fff', '#2a0a2a'],
    ['reveur', 'Rêveur', 'pompon', 'endormi', 'neutre', 0, '#3fa0ff', '#ffffff', '#2a5a9a', '#5a3a1a', '#fff', '#0e2a44'],
    ['streamer', 'Streamer', 'audio', 'normal', 'sourire', 1, '#7c5cff', '#b45cff', '#2a1a4a', '#3a2412', '#fff', '#1a1040'],
    ['ange', 'Ange', 'aureole', 'normal', 'sourire', 4, '#ffffff', '#ffd84a', '#f0f0f8', '#ffd27a', '#fff', '#2a2a40'],
    ['martien', 'Martien', 'antenne', 'surpris', 'neutre', 0, '#3eff6a', '#2a9c5e', '#2a9c5e', '#1b1b1f', '#ff3b3b', '#0a2a14'],
    ['gentleman', 'Gentleman', 'hautforme', 'normal', 'moustache', 0, '#1b1b22', '#b0102a', '#1d1d2b', '#3a2412', '#fff', '#1a1018'],
    ['chef', 'Chef cuisinier', 'chef', 'clin', 'moustache', 1, '#ffffff', '#d8d8e0', '#f0f0f8', '#3a2412', '#fff', '#2a1a10'],
    ['pecheur', 'Pêcheur', 'bob', 'normal', 'barbe', 2, '#d9a020', '#8a6a10', '#2a5a7a', '#5a3a1a', '#fff', '#0e2a3a'],
    ['bandit', 'Bandit', 'bandeau', 'colere', 'masque', 1, '#e0413e', '#e0413e', '#1d1d2b', '#1b1b1f', '#fff', '#1a0a0a'],
    ['soldat', 'Soldat', 'casque', 'colere', 'neutre', 3, '#4a5a3a', '#33402a', '#4a5a3a', '#1b1b1f', '#fff', '#141a10'],
    ['rockeuse', 'Rockeuse', 'longs', 'lunettes', 'neutre', 0, '#1b1b1f', '#e0413e', '#1d1d2b', '#e0413e', '#fff', '#200a14'],
    ['skieur', 'Skieur', 'bonnet', 'lunettes', 'sourire', 4, '#e0413e', '#ffffff', '#3fa0ff', '#5a3a1a', '#fff', '#0e2a44'],
    ['pilote', 'Pilote', 'casque', 'visiere', 'neutre', 2, '#e0e4ec', '#e0413e', '#e0413e', '#1b1b1f', '#ffb020', '#2a1006'],
    ['samourai', 'Samouraï', 'bandeau', 'colere', 'neutre', 1, '#ffffff', '#e0413e', '#2a2f55', '#1b1b1f', '#fff', '#1a0a14'],
    ['artiste', 'Artiste', 'tresse', 'clin', 'sourire', 3, '#e0413e', '#ffcf3a', '#ffcf3a', '#3a1a0a', '#fff', '#2a1a0a'],
    ['disco', 'Disco', 'afro', 'lunettes', 'sourire', 5, '#ff3dce', '#ffcf3a', '#b45cff', '#1b1b1f', '#fff', '#2a0a2a'],
    ['detective', 'Détective', 'cowboy', 'cache', 'moustache', 0, '#5a4a3a', '#2a2018', '#5a4a3a', '#3a2412', '#fff', '#1a140e'],
    ['moine', 'Moine', 'capuche', 'endormi', 'barbe', 2, '#8a5a2a', '#5a3a1a', '#8a5a2a', '#d8d8e0', '#fff', '#2a1a0a'],
    // exclusifs du parrainage (pas de variantes)
    ['recruteur', 'Recruteur', 'casquette', 'clin', 'sourire', 1, '#ffcf3a', '#d49a10', '#2a5a9a', '#3a2412', '#fff', '#3a2a08'],
    ['ambassadeur', 'Ambassadeur', 'hautforme', 'lunettes', 'sourire', 3, '#ffcf3a', '#ff3d6e', '#7a2bd9', '#1b1b1f', '#fff', '#2a0a3a'],
    ['legende_rec', 'Légende du recrutement', 'couronne', 'brillants', 'sourire', 0, '#ffcf3a', '#38e6ff', '#ff3d6e', '#ffd27a', '#ffcf3a', '#3a0a1a'],
    ['invite', 'Invité VIP', 'bob', 'clin', 'sourire', 4, '#38e6ff', '#ffffff', '#ff3d6e', '#5a3a1a', '#fff', '#0a2a3a'],
  ];
  const EXCLUSIFS = { recruteur: [3, { parrain: 1 }], ambassadeur: [4, { parrain: 5 }], legende_rec: [5, { parrain: 25 }], invite: [2, { filleul: 1 }] };
  for (const [id, nom, co, ye, bo, pe, hh, HH, cc, bb, gg, fond] of PERSOS) {
    const rows = FACE.slice();
    const put = o => { for (const y in o) { const src = o[y]; rows[y] = rows[y].split('').map((ch, x) => src[x] === '.' ? ch : src[x]).join(''); } };
    put(YEUX[ye]); put(BOUCHE[bo]); put(COIFFE[co]);
    AV[id] = { nom, bg: [fond, '#07080d'], pal: { s: PEAU[pe][0], S: PEAU[pe][1], k: '#15151d', w: '#ffffff', m: '#a8584a', r: '#e0516a', h: hh, H: HH, c: cc, b: bb, g: gg, y: '#ffcf3a' }, px: rows };
  }

  // ---------- couleurs (variantes) ----------
  const hex2hsl = x => { const r = parseInt(x.slice(1, 3), 16) / 255, g = parseInt(x.slice(3, 5), 16) / 255, b = parseInt(x.slice(5, 7), 16) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2; let hh = 0, s = 0;
    if (M !== m) { const d = M - m; s = l > .5 ? d / (2 - M - m) : d / (M + m); hh = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; } return [hh, s, l]; };
  const hsl2hex = (hh, s, l) => { hh = ((hh % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l)); const k = n => (n + hh / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
  const peau = ([hh, s, l]) => hh >= 10 && hh <= 40 && s >= .3 && s <= .9 && l >= .45 && l <= .88;
  const VAR = [
    { id: 'rubis', nom: 'Rubis', h: 355, rar: 0 }, { id: 'ambre', nom: 'Ambre', h: 30, rar: 0 }, { id: 'citron', nom: 'Citron', h: 56, rar: 1 },
    { id: 'jade', nom: 'Jade', h: 140, rar: 0 }, { id: 'lagon', nom: 'Lagon', h: 182, rar: 1 }, { id: 'saphir', nom: 'Saphir', h: 218, rar: 0 },
    { id: 'amethyste', nom: 'Améthyste', h: 275, rar: 1 }, { id: 'rose', nom: 'Rose bonbon', h: 322, rar: 1 },
    { id: 'ombre', nom: 'Ombre', mode: 'ombre', rar: 2 }, { id: 'givre', nom: 'Givre', mode: 'givre', rar: 2 },
    { id: 'or', nom: 'Doré', mode: 'or', rar: 3 }, { id: 'negatif', nom: 'Négatif', mode: 'negatif', rar: 3 },
    { id: 'holo', nom: 'Holographique', mode: 'holo', rar: 5 },
  ];
  const cacheVar = {};
  function variante(base, v) {
    const k = base + '~' + v.id; if (cacheVar[k]) return cacheVar[k];
    const a = AV[base], cnt = {};
    for (const row of a.px) for (const ch of row) if (ch !== '.') cnt[ch] = (cnt[ch] || 0) + 1;
    const ok = c => { const x = hex2hsl(c); return x[1] >= .2 && x[2] >= .1 && x[2] <= .92 && !peau(x); };
    const dom = Object.keys(cnt).filter(ch => a.pal[ch] && ok(a.pal[ch])).sort((p, q) => cnt[q] - cnt[p])[0];
    const h0 = dom ? hex2hsl(a.pal[dom])[0] : 0;
    const map = c => { const [hh, s, l] = hex2hsl(c);
      if (v.mode === 'negatif') return peau([hh, s, l]) ? c : hsl2hex(hh + 180, s, 1 - l * .9);
      if (!ok(c)) return c;
      if (v.mode === 'ombre') return hsl2hex(hh, s * .25, l * .55);
      if (v.mode === 'givre') return hsl2hex(200 + (hh - h0) * .2, s * .45, .55 + l * .4);
      if (v.mode === 'or') return hsl2hex(44 + (hh - h0) * .12, Math.max(s, .78), Math.min(.72, Math.max(.32, l)));
      if (v.mode === 'holo') return c;
      return hsl2hex(v.h + (hh - h0), s, l); };
    const bgMap = c => { const [hh, s, l] = hex2hsl(c); if (v.mode === 'holo') return c; if (v.mode === 'ombre') return hsl2hex(hh, s * .2, l * .7); if (v.mode === 'givre') return hsl2hex(205, .35, Math.min(.3, l + .08)); if (v.mode === 'or') return hsl2hex(42, .6, l); if (v.mode === 'negatif') return hsl2hex(hh + 180, s, l); return s < .12 ? c : hsl2hex(v.h + (hh - h0), s, l); };
    const pal = {}; for (const ch in a.pal) pal[ch] = map(a.pal[ch]);
    return (cacheVar[k] = { nom: a.nom + ' ' + v.nom.toLowerCase(), bg: a.bg.map(bgMap), pal, px: a.px, holo: v.mode === 'holo' });
  }
  function sprite(id) { const [b, vv] = String(id).split('~'); if (!AV[b]) return AV.recrue; if (!vv) return AV[b]; const v = VAR.find(x => x.id === vv); return v ? variante(b, v) : AV[b]; }

  // ---------- répartition automatique des sources selon la rareté ----------
  const SUCC_RAR = r => SUCCES.filter(s => r >= 3 ? s.t >= 3 : r === 2 ? s.t === 2 : s.t <= 2);
  const PRIX = [80, 180, 400, 900, 2200];
  const BANDE = [[2, 25], [5, 45], [15, 70], [35, 90], [70, 100]];
  function source(id, rar) {
    if (rar >= 5) return { premium: [0, 0, 0, 0, 0, 150][rar] || 150 };
    const x = hash(id), m = x % 5;
    if (m <= 1) { const [a, b] = BANDE[rar]; return { niv: a + (x >>> 4) % (b - a + 1) }; }
    if (m === 2 && rar >= 1) { const L = SUCC_RAR(rar); return { succes: L[(x >>> 6) % L.length].id }; }
    return { prix: PRIX[rar] + ((x >>> 8) % 5) * Math.round(PRIX[rar] / 10) };
  }

  // ---------- AVATARS ----------
  const RAR_BASE = { pingouin: 1, lapin: 1, grenouille: 1, panda: 2, citrouille: 2, champignon: 1 };
  const REGLES = { recrue: [0], robot: [0], alien: [0], renard: [0], chat: [0], slime: [0], hibou: [1, { niv: 3 }], viking: [1, { niv: 5 }], ninja: [2, { niv: 8 }], fantome: [2, { niv: 12 }],
    astronaute: [2, { niv: 16 }], pirate: [2, { niv: 20 }], ours: [2, { niv: 25 }], dragon: [3, { niv: 35 }], couronne: [4, { niv: 50 }],
    zombie: [2, { succes: 'v_k1000' }], tireur: [2, { succes: 'v_h1000' }], crane: [4, { succes: 'v_r50' }], chevalier: [3, { succes: 'v_pw50' }], masque: [4, { succes: 'v_br10' }], cristal: [3, { succes: 'w_achat' }] };
  const avatars = [];
  for (const b of Object.keys(AV)) {
    if (EXCLUSIFS[b]) { avatars.push({ id: b, nom: AV[b].nom, rar: EXCLUSIFS[b][0], r: EXCLUSIFS[b][1], exclu: 1 }); continue; }
    const regle = REGLES[b], base = regle ? regle[0] : RAR_BASE[b] != null ? RAR_BASE[b] : (hash(b) % 3);
    avatars.push({ id: b, nom: AV[b].nom, rar: base, r: regle ? regle[1] : source(b, base) });
    for (const v of VAR) {
      const rar = v.rar >= 5 ? 5 : Math.min(4, Math.max(base, v.rar) + (v.rar >= 2 && base >= 2 ? 1 : 0)), id = b + '~' + v.id;
      avatars.push({ id, nom: AV[b].nom + ' ' + v.nom.toLowerCase(), rar, r: source(id, rar), famille: b });
    }
  }

  // ---------- CADRES ----------
  const TEINTES = [['rubis', 'Rubis', '#ff3b5c', '#8a0a24'], ['corail', 'Corail', '#ff7a5c', '#b0341a'], ['ambre', 'Ambre', '#ffb020', '#a8560a'], ['soleil', 'Soleil', '#ffe04a', '#d49a10'],
    ['citron', 'Citron', '#d4ff4a', '#6aa010'], ['jade', 'Jade', '#3ee08a', '#0e7a44'], ['menthe', 'Menthe', '#7fffd4', '#1a9a80'], ['lagon', 'Lagon', '#38e6ff', '#0a7aa0'],
    ['azur', 'Azur', '#4fa3ff', '#1a4ab0'], ['saphir', 'Saphir', '#3a5cff', '#141a8a'], ['indigo', 'Indigo', '#7c5cff', '#2e1a8a'], ['amethyste', 'Améthyste', '#b45cff', '#5a1a9a'],
    ['orchidee', 'Orchidée', '#ff5ce0', '#8a1a7a'], ['rose', 'Rose', '#ff8fc4', '#c0407a'], ['argent', 'Argent', '#eef2f8', '#7a8494'], ['charbon', 'Charbon', '#5a6070', '#14161e']];
  const STYLES_C = [['lisse', 'lisse', 0], ['raye', 'rayé', 1], ['damier', 'damier', 1], ['metal', 'métal', 2], ['lueur', 'lumineux', 3], ['tourne', 'tourbillon', 4]];
  const cadres = [
    { id: 'aucun', nom: 'Simple', rar: 0 }, { id: 'bronze', nom: 'Bronze', rar: 1, r: { niv: 5 } }, { id: 'argent', nom: 'Argent', rar: 1, r: { niv: 10 } }, { id: 'or', nom: 'Or', rar: 2, r: { niv: 20 } },
    { id: 'platine', nom: 'Platine', rar: 3, r: { niv: 30 } }, { id: 'diamant', nom: 'Diamant', rar: 3, r: { niv: 40 } }, { id: 'neon', nom: 'Néon', rar: 4, r: { niv: 50 } }, { id: 'legende', nom: 'Légende', rar: 4, r: { niv: 75 } },
    { id: 'toxique', nom: 'Toxique', rar: 3, r: { succes: 'v_r30' } }, { id: 'carnage', nom: 'Carnage', rar: 3, r: { succes: 'v_pk1000' } }, { id: 'royal', nom: 'Royal', rar: 3, r: { succes: 'v_br1' } },
  ];
  for (const [tid, tnom, c1, c2] of TEINTES) for (const [sid, snom, rar] of STYLES_C) { const id = 'g-' + tid + '-' + sid; cadres.push({ id, nom: tnom + ' ' + snom, rar, r: source(id, rar), f: [c1, c2], s: sid }); }
  for (const [id, nom, a, b] of [['prisme', 'Prisme', '#ff3d6e', '#38e6ff'], ['plasma', 'Plasma', '#b45cff', '#ff3dce'], ['solaire', 'Éruption solaire', '#ffe04a', '#ff3b1f'], ['abysse', 'Abysse', '#38e6ff', '#1a1aff'], ['nebuleuse', 'Nébuleuse', '#ff5ce0', '#5a3cff'], ['aurore', 'Aurore boréale', '#3eff9a', '#7c5cff']])
    cadres.push({ id: 'p-' + id, nom, rar: 5, r: { premium: 120 }, f: [a, b], s: 'holo' });
  cadres.push({ id: 'x-parrain', nom: 'Parrain doré', rar: 4, r: { parrain: 3 }, f: ['#ffe089', '#ff8a1f'], s: 'tourne', exclu: 1 }, { id: 'x-filleul', nom: 'Bienvenue', rar: 2, r: { filleul: 1 }, f: ['#38e6ff', '#ff3d6e'], s: 'lueur', exclu: 1 },
    { id: 'x-serie7', nom: 'Fidèle', rar: 2, r: { serie: 7 }, f: ['#3ae08c', '#38e6ff'], s: 'lueur', exclu: 1 }, { id: 'x-serie30', nom: 'Inarrêtable', rar: 4, r: { serie: 30 }, f: ['#ff8a1f', '#ff3d6e'], s: 'tourne', exclu: 1 },
    { id: 'x-serie100', nom: 'Légende du quotidien', rar: 5, r: { serie: 100 }, f: ['#ffe089', '#b44dff'], s: 'holo', exclu: 1 });

  // ---------- BANNIÈRES ----------
  const STYLES_B = [['degrade', 'dégradé', 0], ['halo', 'halo', 1], ['rayures', 'rayures', 1], ['grille', 'grille', 2], ['etoiles', 'étoilé', 3]];
  const fonds = [
    { id: 'nuit', nom: 'Nuit', rar: 0 }, { id: 'aurore', nom: 'Aurore', rar: 1, r: { niv: 3 } }, { id: 'braise', nom: 'Braise', rar: 1, r: { niv: 7 } }, { id: 'ocean', nom: 'Océan', rar: 2, r: { niv: 10 } },
    { id: 'grille', nom: 'Grille néon', rar: 2, r: { niv: 15 } }, { id: 'galaxie', nom: 'Galaxie', rar: 3, r: { niv: 25 } }, { id: 'lingot', nom: 'Lingot', rar: 4, r: { niv: 40 } },
    { id: 'voxide', nom: 'VOXIDE', rar: 2, r: { succes: 'v_k100' }, img: 'img/hero/voxide-a.jpg' }, { id: 'horde', nom: 'La horde', rar: 3, r: { succes: 'v_r30' }, img: 'img/hero/voxide-d.jpg' },
    { id: 'arene', nom: 'Arène', rar: 3, r: { succes: 'v_rk' }, img: 'img/hero/voxide-c.jpg' }, { id: 'ile', nom: 'L\'île', rar: 3, r: { succes: 'v_br1' }, img: 'img/hero/voxide-b.jpg' },
    { id: 'champ', nom: 'Champ de bataille', rar: 2, r: { prix: 450 }, img: 'img/hero/voxide-e.jpg' },
  ];
  for (const [tid, tnom, c1, c2] of TEINTES) for (const [sid, snom, rar] of STYLES_B) { const id = 'b-' + tid + '-' + sid; fonds.push({ id, nom: tnom + ' ' + snom, rar, r: source(id, rar), f: [c1, c2], s: sid }); }
  for (const [id, nom, a, b] of [['prisme', 'Prisme vivant', '#ff3d6e', '#38e6ff'], ['nebuleuse', 'Nébuleuse vivante', '#ff5ce0', '#5a3cff'], ['magma', 'Magma', '#ffb020', '#ff1f3a'], ['vortex', 'Vortex', '#38e6ff', '#7c5cff']])
    fonds.push({ id: 'p-' + id, nom, rar: 5, r: { premium: 150 }, f: [a, b], s: 'vivant' });
  fonds.push({ id: 'x-parrain', nom: 'Ambassade', rar: 4, r: { parrain: 10 }, f: ['#ffcf3a', '#ff3d6e'], s: 'vivant', exclu: 1 });

  // ---------- TITRES ----------
  const TT = [
    ['Débutant', 'Curieux', 'Touriste', 'Pacifiste', 'Campeur', 'Petit joueur', 'Fan de blocs', 'Chill', 'Promeneur', 'Rookie', 'Spectateur', 'Joueur du dimanche', 'Pas pressé', 'Gentil', 'Sympa', 'Rigolo', 'Tranquille', 'Lève-tôt', 'Couche-tard', 'Noctambule', 'Gourmand', 'Bavard', 'Timide', 'Optimiste', 'Distrait'],
    ['Tireur', 'Bagarreur', 'Stratège', 'Fonceur', 'Esquiveur', 'Tacticien', 'Planqué', 'Chasseur', 'Coureur', 'Roi du couteau', 'Fan de zombies', 'Pilleur', 'Collectionneur', 'Bricoleur', 'Marathonien', 'Pro du saut', 'Éclaireur', 'Sentinelle', 'Camper assumé', 'Grenadier', 'Chanceux', 'Clutcheur', 'Insomniaque', 'Acrobate', 'Bulldozer'],
    ['Tueur à gages', 'Chasseur de primes', 'Spectre', 'Ombre', 'Prédateur', 'Mercenaire', 'Commando', 'Vétéran du front', 'Maître du couteau', 'Œil de faucon', 'Briseur de lignes', 'Gladiateur', 'Berserker', 'Nettoyeur', 'Dernier rempart', 'Roi du headshot', 'Démineur', 'Infiltré', 'Titan', 'Machine', 'Hors norme', 'Tornade', 'Sang-froid', 'Loup solitaire', 'Fantôme du champ'],
    ['Seigneur de guerre', 'Fléau des zombies', 'Exterminateur', 'Légende urbaine', 'Cauchemar', 'Intouchable', 'Champion', 'Dragon', 'Phénix', 'Empereur des blocs', 'Héros de Walax', 'Chef de meute', 'Main de fer', 'Le Patron', 'Imbattable', 'Tempête', 'Colosse', 'Mythe vivant', 'Faiseur de rois', 'Terreur'],
    ['Dieu du FPS', 'GOAT', 'Élu', 'Roi de Walax', 'Maître du jeu', 'Apex', 'Absolu', 'Le Dernier', 'Éternel', 'Invaincu'],
    ['Fondateur', 'Mécène', 'Supporter de la première heure', 'VIP', 'Diamant', 'Étoile filante', 'Ultra', 'Prestige', 'Icône', 'Légende vivante'],
  ];
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const titres = [{ id: 'nouveau', nom: 'Nouveau joueur', rar: 0 }, { id: 'n5', nom: 'Apprenti', rar: 0, r: { niv: 5 } }, { id: 'n10', nom: 'Confirmé', rar: 1, r: { niv: 10 } }, { id: 'n20', nom: 'Vétéran', rar: 2, r: { niv: 20 } },
    { id: 'n30', nom: 'Élite', rar: 3, r: { niv: 30 } }, { id: 'n50', nom: 'Maître', rar: 4, r: { niv: 50 } }, { id: 'n75', nom: 'Légende', rar: 4, r: { niv: 75 } }]
    .concat(SUCCES.map(s => ({ id: 's:' + s.id, nom: s.nom, rar: Math.min(4, s.t), r: { succes: s.id } })));
  titres.push({ id: 'x-recruteur', nom: 'Recruteur', rar: 2, r: { parrain: 1 }, exclu: 1 }, { id: 'x-ambassadeur', nom: 'Ambassadeur', rar: 3, r: { parrain: 5 }, exclu: 1 },
    { id: 'x-legende-rec', nom: 'Légende du recrutement', rar: 5, r: { parrain: 25 }, exclu: 1 }, { id: 'x-invite', nom: 'Invité VIP', rar: 1, r: { filleul: 1 }, exclu: 1 },
    { id: 'x-assidu', nom: 'Assidu', rar: 2, r: { serie: 7 }, exclu: 1 }, { id: 'x-increvable', nom: 'Increvable', rar: 4, r: { serie: 30 }, exclu: 1 }, { id: 'x-centenaire', nom: 'Centenaire', rar: 5, r: { serie: 100 }, exclu: 1 });
  TT.forEach((L, rar) => L.forEach((nom, i) => { const id = 't:' + slug(nom); titres.push({ id, nom, rar, r: rar === 0 && i < 6 ? undefined : rar === 5 ? { premium: 80 } : source(id, rar) }); }));

  // ---------- THÈMES ----------
  const THEMES = [
    { id: 'walax', nom: 'Walax', rar: 0, c: ['#ff8a1f', '#ff3d6e', '#7c5cff', '#b44dff'], desc: 'Le thème d\'origine.' },
    { id: 'ocean', nom: 'Océan', rar: 1, c: ['#38e6ff', '#2f8bff', '#4fa3ff', '#6b5cff'], r: { niv: 3 }, desc: 'Bleu profond et cyan.' },
    { id: 'braise', nom: 'Braise', rar: 1, c: ['#ffb020', '#ff4a1f', '#ff6a3a', '#d4142a'], r: { niv: 6 }, desc: 'Orange brûlant.' },
    { id: 'minuit', nom: 'Minuit', rar: 2, c: ['#6f8bff', '#7c5cff', '#5a7cff', '#c04dff'], bg: ['#05061a', '#0b0d24', '#11142e', '#181c3a'], r: { niv: 10 }, desc: 'Nuit bleutée.' },
    { id: 'sakura', nom: 'Sakura', rar: 1, c: ['#ffb3d1', '#ff6fae', '#ff8fc4', '#c58bff'], r: { prix: 300 }, desc: 'Rose cerisier.' },
    { id: 'glace', fx: 'neige', nom: 'Glace', rar: 1, c: ['#e8fbff', '#7fe0ff', '#9fd8ff', '#5aa8ff'], bg: ['#050b12', '#0a141e', '#0f1b28', '#152433'], r: { prix: 300 }, desc: 'Froid et lumineux.' },
    { id: 'neon', nom: 'Néon', rar: 2, c: ['#00f0ff', '#ff2bd6', '#00f0ff', '#8a2bff'], bg: ['#06030f', '#0d0819', '#140c24', '#1c1230'], r: { prix: 600 }, desc: 'Cyan et magenta électriques.' },
    { id: 'vampire', nom: 'Vampire', rar: 3, c: ['#ff6a6a', '#d0102e', '#ff2a3a', '#6a0a2e'], bg: ['#0b0406', '#14080b', '#1d0d12', '#261218'], r: { prix: 800 }, desc: 'Rouge sang sur noir.' },
    { id: 'aurore', fx: 'aurore', nom: 'Aurore', rar: 3, c: ['#5ff2c2', '#2fd0ff', '#5ff2c2', '#b06bff'], bg: ['#03100f', '#071a1a', '#0c2324', '#112d2f'], r: { prix: 1000 }, desc: 'Lumières du Nord.' },
    { id: 'toxique', nom: 'Toxique', rar: 2, c: ['#d4ff4a', '#3ee08a', '#7cff6a', '#12b886'], r: { succes: 'v_r30' }, desc: 'Vert radioactif.' },
    { id: 'matrice', fx: 'matrice', nom: 'Matrice', rar: 4, c: ['#c6ff8a', '#3eff6a', '#3eff6a', '#00a63a'], bg: ['#020803', '#061208', '#0a1a0d', '#0f2412'], r: { succes: 'v_k10000' }, desc: 'Code vert sur noir.' },
    { id: 'royal', nom: 'Or royal', rar: 3, c: ['#ffe28a', '#ffc23a', '#ffd25a', '#d48a10'], bg: ['#0a0804', '#141008', '#1c170c', '#251e10'], r: { niv: 30 }, desc: 'Or massif.' },
    { id: 'legende', fx: 'prisme', nom: 'Légende', rar: 4, c: ['#ffcf3a', '#ff3d6e', '#38e6ff', '#b44dff'], r: { niv: 50 }, desc: 'Pour les plus grands.' },
    { id: 'lave', fx: 'lave', nom: 'Lave', rar: 2, c: ['#ffd84a', '#ff5a1f', '#ff8a3a', '#b0102a'], bg: ['#0c0503', '#160906', '#200d08', '#2a120b'], r: { prix: 650 }, desc: 'Coulée volcanique.' },
    { id: 'foret', nom: 'Forêt', rar: 1, c: ['#b8f05a', '#4fbf5a', '#7fd87a', '#2a8a5a'], bg: ['#040a06', '#08120b', '#0d1a10', '#122216'], r: { niv: 14 }, desc: 'Vert sous-bois.' },
    { id: 'bonbon', nom: 'Bonbon', rar: 2, c: ['#7ff3ff', '#ff6fd0', '#ffd84a', '#b45cff'], r: { prix: 500 }, desc: 'Sucré et pétillant.' },
    { id: 'acier', nom: 'Acier', rar: 1, c: ['#e8edf5', '#9aa8bf', '#c9d3e3', '#5a6a85'], bg: ['#06080c', '#0c1016', '#121820', '#19202b'], r: { niv: 18 }, desc: 'Gris métallique sobre.' },
    { id: 'cosmos', fx: 'galaxie', nom: 'Cosmos', rar: 3, c: ['#ff9af2', '#8a6aff', '#5ad0ff', '#3a3aff'], bg: ['#04030c', '#0a0818', '#110e24', '#181430'], r: { succes: 'v_br10' }, desc: 'Au-delà des étoiles.' },
    // ----- thèmes animés -----
    { id: 'blizzard', fx: 'neige', nom: 'Blizzard', rar: 3, c: ['#ffffff', '#8fd8ff', '#c9ecff', '#4f8bff'], bg: ['#050a14', '#0a1422', '#101d30', '#16273d'], r: { niv: 20 }, desc: 'Une tempête de neige sur tout le site.' },
    { id: 'volcan', fx: 'braises', nom: 'Volcan', rar: 3, c: ['#ffd84a', '#ff4a1f', '#ff8a3a', '#b0102a'], bg: ['#0d0503', '#180906', '#220d08', '#2c120b'], r: { prix: 1500 }, desc: 'Des braises qui montent sans arrêt.' },
    { id: 'hyperespace', fx: 'etoiles', nom: 'Hyperespace', rar: 4, c: ['#7fd8ff', '#3fa0ff', '#9fd0ff', '#7c5cff'], bg: ['#02030a', '#060814', '#0b0e1e', '#11152a'], r: { niv: 40 }, desc: 'Saut à la vitesse de la lumière.' },
    { id: 'synthwave', fx: 'synthwave', nom: 'Synthwave', rar: 4, c: ['#ffcf3a', '#ff2bd6', '#00f0ff', '#8a2bff'], bg: ['#07030f', '#0e0619', '#160a24', '#1e0f30'], r: { prix: 2400 }, desc: 'Soleil rétro et grille néon qui défile.' },
    { id: 'orage', fx: 'orage', nom: 'Orage', rar: 4, c: ['#e8f0ff', '#7c9cff', '#a8c0ff', '#4a5aff'], bg: ['#04050a', '#090b14', '#0f121e', '#151928'], r: { niv: 45 }, desc: 'Pluie battante et éclairs.' },
    { id: 'lucioles', fx: 'lucioles', nom: 'Lucioles', rar: 3, c: ['#e4ff7a', '#7fd85a', '#b8f05a', '#2a8a5a'], bg: ['#030805', '#071009', '#0b170e', '#101f13'], r: { prix: 1200 }, desc: 'Une nuit d\'été en forêt.' },
    { id: 'abysses', fx: 'bulles', nom: 'Abysses', rar: 4, c: ['#7ff3ff', '#1fb5d6', '#38e6ff', '#1a4ab0'], bg: ['#020a10', '#05121c', '#091a28', '#0e2334'], r: { succes: 'v_r50' }, desc: 'Des bulles qui remontent des profondeurs.' },
    { id: 'pixels', fx: 'pixels', nom: 'Pixels', rar: 3, c: ['#ff8a1f', '#ff3d6e', '#38e6ff', '#3ee08a'], r: { niv: 25 }, desc: 'Des blocs qui flottent, comme dans VOXIDE.' },
    { id: 'enfer', fx: 'braises', nom: 'Enfer', rar: 4, c: ['#ff8a6a', '#ff1f3a', '#ff3b1f', '#6a0010'], bg: ['#0c0203', '#170406', '#210709', '#2b0a0c'], r: { succes: 'v_serie' }, desc: 'Pour ceux qui ne s\'arrêtent jamais.' },
    { id: 'fete', fx: 'confettis', nom: 'Fête', rar: 3, c: ['#ffcf3a', '#ff3d6e', '#38e6ff', '#b45cff'], r: { prix: 900 }, desc: 'Des confettis partout.' },
    { id: 'code', fx: 'matrice', nom: 'Code source', rar: 3, c: ['#9fe8ff', '#38e6ff', '#7fd8ff', '#1a7aa0'], bg: ['#02070a', '#061016', '#0a1820', '#0f202a'], r: { prix: 1800 }, desc: 'Pluie de code bleue.' },
    { id: 'trounoir', fx: 'trounoir', nom: 'Trou noir', rar: 5, c: ['#ffcf3a', '#ff8a1f', '#ff3d6e', '#b45cff'], bg: ['#000000', '#060508', '#0c0a10', '#131018'], r: { premium: 300 }, desc: 'La matière aspirée en spirale.' },
    { id: 'arcenciel', fx: 'prisme', nom: 'Arc-en-ciel', rar: 5, c: ['#ffcf3a', '#ff3d6e', '#38e6ff', '#3eff9a'], r: { premium: 250 }, desc: 'Des couleurs qui changent sans fin.' },
    { id: 'ambassade', nom: 'Ambassade', rar: 4, c: ['#ffe089', '#ffb020', '#ff8a1f', '#ff3d6e'], bg: ['#0c0704', '#170e08', '#21150c', '#2b1c10'], r: { parrain: 10 }, desc: 'Réservé aux grands parrains.', exclu: 1 },
    { id: 'holo', fx: 'prisme', nom: 'Holographique', rar: 5, c: ['#7ff3ff', '#ff6fd0', '#b45cff', '#3eff9a'], bg: ['#05040c', '#0b0918', '#120f24', '#1a1530'], r: { premium: 200 }, desc: 'Reflets arc-en-ciel.' },
    { id: 'obsidienne', nom: 'Obsidienne', rar: 5, c: ['#ffffff', '#c0c8d8', '#8a94a8', '#ffcf3a'], bg: ['#000000', '#07070a', '#0e0e13', '#16161d'], r: { premium: 200 }, desc: 'Noir absolu et or.' },
  ];

  const LISTES = { avatar: avatars, cadre: cadres, fond: fonds, titre: titres, theme: THEMES };
  const INDEX = {}; for (const k in LISTES) { INDEX[k] = {}; for (const it of LISTES[k]) { it.k = k; INDEX[k][it.id] = it; } }
  const get = (k, id) => INDEX[k] && INDEX[k][id];
  // prix en jetons (null si l'objet ne s'achète pas avec des jetons)
  const prix = (k, id) => { const it = get(k, id); return it && it.r && it.r.prix || null; };

  G.WalaxCatalogue = { RAR, TIER, SUCCES, SX, AV, sprite, LISTES, get, prix, hash, SUCCES_IDS: SUCCES.map(s => s.id) };
})(typeof globalThis !== 'undefined' ? globalThis : window);
