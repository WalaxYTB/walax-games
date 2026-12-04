/* Walax Games — profil joueur : avatar, cadre, bannière, titre, niveau (XP gagnée en jouant), succès par jeu.
   Données d'un profil : { cosm: {avatar, cadre, fond, titre}, mes: {jeu: secondes mesurées}, abs: {jeu: secondes lues dans la sauvegarde}, succes: {id: date} }
   - Les jeux (walax-achats.js) ajoutent leur temps de jeu dans localStorage 'walax-temps-att' : aucune requête pendant la partie.
   - Le portail envoie tout en UNE requête (/api/profil) à son ouverture, à la place de /api/moi.
   - Sans compte, le profil reste dans ce navigateur ('walax-profil') et rejoint le compte à la connexion. */
(() => {
  const KEY = 'valhook_compte', LOC = 'walax-profil', CACHE = 'walax-profil-cache', ATT = 'walax-temps-att', SATT = 'walax-succes-att';
  const API = '/api/';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const sess = () => rd(KEY, {}) || {};
  const vide = () => ({ cosm: {}, mes: {}, abs: {}, succes: {}, boutique: {} });
  const norm = d => { d = d && typeof d === 'object' ? d : {}; for (const k of ['cosm', 'mes', 'abs', 'succes', 'boutique']) if (!d[k] || typeof d[k] !== 'object') d[k] = {}; return d; };

  // ---------- avatars en pixel art (12 × 12) ----------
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
  };
  let UID = 0;
  function avatar(id, cls = '') {
    const a = AV[id] || AV.recrue, u = 'pa' + (++UID); let r = '';
    a.px.forEach((row, y) => { for (let x = 0; x < 12;) { const ch = row[x]; if (ch === '.') { x++; continue; } let w = 1; while (x + w < 12 && row[x + w] === ch) w++; r += `<rect x="${x + 2}" y="${y + 3}" width="${w}" height="1.02" fill="${a.pal[ch] || '#f0f'}"/>`; x += w; } });
    return `<svg class="pxav ${cls}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.bg[0]}"/><stop offset="1" stop-color="${a.bg[1]}"/></linearGradient></defs><rect width="16" height="16" fill="url(#${u})"/><rect y="13" width="16" height="3" fill="#000" opacity=".18"/>${r}</svg>`;
  }

  // ---------- jeux et succès ----------
  const NOMS = { walax: 'Walax Games', voxide: 'VOXIDE', valhook: 'VALHOOK', concierge: 'Le Concierge', yeet: 'Yeet Express', signal13: 'SIGNAL 13' };
  const TIER = { 1: ['Bronze', '#d38b4f', 100], 2: ['Argent', '#cbd5e1', 250], 3: ['Or', '#ffc83a', 500], 4: ['Épique', '#c77dff', 1000] };
  const h = n => n * 3600;
  // v : valeur actuelle (ctx) ; but : objectif. ic : dessin de la médaille.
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
  const IC = {
    user: '<circle cx="12" cy="9" r="3.6"/><path d="M5.5 19c1-3.6 3.5-5.2 6.5-5.2s5.5 1.6 6.5 5.2"/>',
    star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
    time: '<circle cx="12" cy="12" r="7.5"/><path d="M12 7.5V12l3 2"/>',
    grid: '<rect x="5" y="5" width="6" height="6" rx="1.2"/><rect x="13" y="5" width="6" height="6" rx="1.2"/><rect x="5" y="13" width="6" height="6" rx="1.2"/><rect x="13" y="13" width="6" height="6" rx="1.2"/>',
    heart: '<path d="M12 19s-7-4.3-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 1.8c0 4.9-7 9.2-7 9.2z"/>',
    skull: '<path d="M6 11a6 6 0 0 1 12 0v3l-1.5 1v3h-9v-3L6 14z"/><circle cx="9.5" cy="11.5" r="1.4"/><circle cx="14.5" cy="11.5" r="1.4"/><path d="M10.5 18v-2M13.5 18v-2"/>',
    shield: '<path d="M12 4l6.5 2.5v5c0 4-2.8 6.8-6.5 8.5-3.7-1.7-6.5-4.5-6.5-8.5v-5z"/><path d="M9 12l2 2 4-4"/>',
    horns: '<path d="M5 5c0 4 2 6 4 6M19 5c0 4-2 6-4 6"/><path d="M7 13a5 5 0 0 0 10 0v-1H7z"/><path d="M10 14h.01M14 14h.01"/>',
    target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>',
    trophy: '<path d="M8 4.5h8v4a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.8 3.4M16 6h2.5a2.5 2.5 0 0 1-2.8 3.4M12 12.5v3M9 19.5h6M10 15.5h4v4h-4z"/>',
    bolt: '<path d="M13 3.5L6 13h5l-1 7.5 7-9.5h-5z"/>',
    rank: '<path d="M6 19V13M12 19V8M18 19v-9"/><path d="M4 19h16"/>',
    crown: '<path d="M4.5 17.5l-1-9 5 4 3.5-6 3.5 6 5-4-1 9z"/><path d="M5 20h14"/>',
    eye: '<path d="M3 12s3.2-5.5 9-5.5 9 5.5 9 5.5-3.2 5.5-9 5.5S3 12 3 12z"/><circle cx="12" cy="12" r="2.6"/>',
    lock: '<rect x="6" y="11" width="12" height="8.5" rx="2"/><path d="M9 11V8.5a3 3 0 0 1 6 0V11"/>',
  };
  // médaille hexagonale de la couleur du rang
  function medaille(s, ok, cls = '') {
    const c = ok ? TIER[s.t][1] : '#3a3f52';
    return `<svg class="med ${ok ? 'ok' : 'off'} ${cls}" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l18 10.5v21L24 45 6 34.5v-21z" fill="${ok ? c : '#1c2030'}" opacity="${ok ? .22 : 1}"/><path d="M24 3l18 10.5v21L24 45 6 34.5v-21z" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M24 9.5l12.5 7.2v14.6L24 38.5l-12.5-7.2V16.7z" fill="${ok ? c : '#262b3d'}" opacity="${ok ? .9 : 1}"/><g transform="translate(12 12)" fill="none" stroke="${ok ? '#14151f' : '#5a6078'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[ok ? s.ic : 'lock'] || IC.star}</g></svg>`;
  }

  // ---------- cosmétiques et déblocages ----------
  // r : condition { niv: n } ou { succes: id } ; sans r = offert
  const COSM = {
    avatar: [
      ['recrue'], ['robot'], ['alien'], ['renard'], ['chat'], ['slime'],
      ['hibou', { niv: 3 }], ['viking', { niv: 5 }], ['ninja', { niv: 8 }], ['fantome', { niv: 12 }], ['astronaute', { niv: 16 }], ['pirate', { niv: 20 }], ['ours', { niv: 25 }], ['dragon', { niv: 35 }], ['couronne', { niv: 50 }],
      ['zombie', { succes: 'v_k1000' }], ['tireur', { succes: 'v_h1000' }], ['crane', { succes: 'v_r50' }], ['chevalier', { succes: 'v_pw50' }], ['masque', { succes: 'v_br10' }], ['cristal', { succes: 'w_achat' }],
    ].map(([id, r]) => ({ id, nom: AV[id].nom, r })),
    cadre: [
      { id: 'aucun', nom: 'Simple' }, { id: 'bronze', nom: 'Bronze', r: { niv: 5 } }, { id: 'argent', nom: 'Argent', r: { niv: 10 } }, { id: 'or', nom: 'Or', r: { niv: 20 } },
      { id: 'platine', nom: 'Platine', r: { niv: 30 } }, { id: 'diamant', nom: 'Diamant', r: { niv: 40 } }, { id: 'neon', nom: 'Néon', r: { niv: 50 } }, { id: 'legende', nom: 'Légende', r: { niv: 75 } },
      { id: 'toxique', nom: 'Toxique', r: { succes: 'v_r30' } }, { id: 'carnage', nom: 'Carnage', r: { succes: 'v_pk1000' } }, { id: 'royal', nom: 'Royal', r: { succes: 'v_br1' } },
    ],
    fond: [
      { id: 'nuit', nom: 'Nuit' }, { id: 'aurore', nom: 'Aurore', r: { niv: 3 } }, { id: 'braise', nom: 'Braise', r: { niv: 7 } }, { id: 'ocean', nom: 'Océan', r: { niv: 10 } },
      { id: 'grille', nom: 'Grille néon', r: { niv: 15 } }, { id: 'galaxie', nom: 'Galaxie', r: { niv: 25 } }, { id: 'lingot', nom: 'Lingot', r: { niv: 40 } },
      { id: 'voxide', nom: 'VOXIDE', r: { succes: 'v_k100' }, img: 'img/hero/voxide-a.jpg' }, { id: 'horde', nom: 'La horde', r: { succes: 'v_r30' }, img: 'img/hero/voxide-d.jpg' },
      { id: 'arene', nom: 'Arène', r: { succes: 'v_rk' }, img: 'img/hero/voxide-c.jpg' }, { id: 'ile', nom: 'L\'île', r: { succes: 'v_br1' }, img: 'img/hero/voxide-b.jpg' },
    ],
    titre: [{ id: 'nouveau', nom: 'Nouveau joueur' }, { id: 'n5', nom: 'Apprenti', r: { niv: 5 } }, { id: 'n10', nom: 'Confirmé', r: { niv: 10 } }, { id: 'n20', nom: 'Vétéran', r: { niv: 20 } },
      { id: 'n30', nom: 'Élite', r: { niv: 30 } }, { id: 'n50', nom: 'Maître', r: { niv: 50 } }, { id: 'n75', nom: 'Légende', r: { niv: 75 } }]
      .concat(SUCCES.map(s => ({ id: 's:' + s.id, nom: s.nom, r: { succes: s.id } }))),
  };
  // thèmes du site : couleurs d'accent (a1 → a2 → a4 = dégradé des boutons), a3 secondaire, bg = fond teinté (facultatif)
  const THEMES = [
    { id: 'walax', nom: 'Walax', c: ['#ff8a1f', '#ff3d6e', '#7c5cff', '#b44dff'], desc: 'Le thème d\'origine.' },
    { id: 'ocean', nom: 'Océan', c: ['#38e6ff', '#2f8bff', '#4fa3ff', '#6b5cff'], r: { niv: 3 }, desc: 'Bleu profond et cyan.' },
    { id: 'braise', nom: 'Braise', c: ['#ffb020', '#ff4a1f', '#ff6a3a', '#d4142a'], r: { niv: 6 }, desc: 'Orange brûlant.' },
    { id: 'minuit', nom: 'Minuit', c: ['#6f8bff', '#7c5cff', '#5a7cff', '#c04dff'], bg: ['#05061a', '#0b0d24', '#11142e', '#181c3a'], r: { niv: 10 }, desc: 'Nuit bleutée.' },
    { id: 'sakura', nom: 'Sakura', c: ['#ffb3d1', '#ff6fae', '#ff8fc4', '#c58bff'], r: { prix: 300 }, desc: 'Rose cerisier.' },
    { id: 'glace', nom: 'Glace', c: ['#e8fbff', '#7fe0ff', '#9fd8ff', '#5aa8ff'], bg: ['#050b12', '#0a141e', '#0f1b28', '#152433'], r: { prix: 300 }, desc: 'Froid et lumineux.' },
    { id: 'neon', nom: 'Néon', c: ['#00f0ff', '#ff2bd6', '#00f0ff', '#8a2bff'], bg: ['#06030f', '#0d0819', '#140c24', '#1c1230'], r: { prix: 600 }, desc: 'Cyan et magenta électriques.' },
    { id: 'vampire', nom: 'Vampire', c: ['#ff6a6a', '#d0102e', '#ff2a3a', '#6a0a2e'], bg: ['#0b0406', '#14080b', '#1d0d12', '#261218'], r: { prix: 800 }, desc: 'Rouge sang sur noir.' },
    { id: 'aurore', nom: 'Aurore', c: ['#5ff2c2', '#2fd0ff', '#5ff2c2', '#b06bff'], bg: ['#03100f', '#071a1a', '#0c2324', '#112d2f'], r: { prix: 1000 }, desc: 'Lumières du Nord.' },
    { id: 'toxique', nom: 'Toxique', c: ['#d4ff4a', '#3ee08a', '#7cff6a', '#12b886'], r: { succes: 'v_r30' }, desc: 'Vert radioactif.' },
    { id: 'matrice', nom: 'Matrice', c: ['#c6ff8a', '#3eff6a', '#3eff6a', '#00a63a'], bg: ['#020803', '#061208', '#0a1a0d', '#0f2412'], r: { succes: 'v_k10000' }, desc: 'Code vert sur noir.' },
    { id: 'royal', nom: 'Or royal', c: ['#ffe28a', '#ffc23a', '#ffd25a', '#d48a10'], bg: ['#0a0804', '#141008', '#1c170c', '#251e10'], r: { niv: 30 }, desc: 'Or massif.' },
    { id: 'legende', nom: 'Légende', c: ['#ffcf3a', '#ff3d6e', '#38e6ff', '#b44dff'], r: { niv: 50 }, desc: 'Pour les plus grands.' },
  ];
  COSM.theme = THEMES;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  function appliquer(id) {
    const t = THEMES.find(x => x.id === id) || THEMES[0], r = document.documentElement.style;
    const [a1, a2, a3, a4] = t.c;
    r.setProperty('--a1', a1); r.setProperty('--a2', a2); r.setProperty('--a3', a3); r.setProperty('--a4', a4);
    r.setProperty('--a1rgb', rgb(a1)); r.setProperty('--a2rgb', rgb(a2)); r.setProperty('--a4rgb', rgb(a4));
    for (const [i, k] of ['--bg', '--bg2', '--s1', '--s2'].entries()) t.bg ? r.setProperty(k, t.bg[i]) : r.removeProperty(k);
    document.documentElement.dataset.theme = t.id;
  }
  // jetons Walax : 1 par minute de jeu + 25 par succès, moins les achats (même calcul que le serveur)
  const jetons = st => Math.max(0, Math.floor(st.temps / 60) + 25 * st.nb - Object.values(st.data.boutique || {}).reduce((a, b) => a + (Number(b) || 0), 0));
  const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffc83a" stroke="#a8700f" stroke-width="1.5"/><circle cx="12" cy="12" r="7" fill="none" stroke="#fff2b8" stroke-width="1.2" opacity=".8"/><path d="M7.5 9l1.6 6 2-4.5 1.8 4.5L14.6 9" fill="none" stroke="#8a5a08" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" transform="translate(.9 0)"/></svg>';
  const DEF = { avatar: 'recrue', cadre: 'aucun', fond: 'nuit', titre: 'nouveau', theme: 'walax' };
  const item = (k, id) => COSM[k].find(x => x.id === id);
  const debloque = (it, st) => !it.r || (it.r.niv ? st.niv >= it.r.niv : it.r.prix ? !!st.data.boutique[it.id] : !!st.data.succes[it.r.succes]);
  const condTxt = it => !it.r ? 'Offert' : it.r.niv ? 'Niveau ' + it.r.niv : it.r.prix ? it.r.prix + ' jetons' : 'Succès : ' + (SX[it.r.succes] || {}).nom;
  const choix = (k, st) => { const it = item(k, st.data.cosm[k]); return it && debloque(it, st) ? it.id : DEF[k]; };

  // ---------- niveau ----------
  const XPN = L => 50 * (L - 1) * (L - 1);              // XP totale pour atteindre le niveau L
  function etat(data) {
    data = norm(data); const tj = {}; let temps = 0;
    for (const j of new Set([...Object.keys(data.mes), ...Object.keys(data.abs)])) { tj[j] = Math.max(data.mes[j] || 0, data.abs[j] || 0); temps += tj[j]; }
    let xs = 0, nb = 0; for (const id in data.succes) if (SX[id]) { xs += TIER[SX[id].t][2]; nb++; }
    const xp = Math.floor(temps / 60) + xs; let niv = Math.min(100, Math.floor(Math.sqrt(xp / 50)) + 1);
    return { data, tj, temps, xp, niv, nb, bas: XPN(niv), haut: XPN(niv + 1) };
  }

  // ---------- statistiques de VOXIDE (sauvegarde du jeu, même site) ----------
  function voxide() {
    let s = null; try { const r = localStorage.getItem('bastionz_save_v1'); s = r && JSON.parse(r); } catch (e) { }
    const st = s && s.stats || {}, pm = s && s.prog && s.prog.m || {};
    return { ok: !!s, kills: st.kills | 0, heads: st.heads | 0, bestRound: st.bestRound | 0, bosses: st.bosses | 0, secrets: st.secrets | 0, pvpKills: st.pvpKills | 0, pvpWins: st.pvpWins | 0,
      pvpBestStreak: st.pvpBestStreak | 0, rankedWins: st.rankedWins | 0, brWins: st.brWins | 0, niv: (pm.prestige | 0) > 0 || (pm.legend | 0) > 0 ? 99 : pm.level | 0,
      temps: (st.zTime | 0) + (st.pvpTime | 0) + (st.brTime | 0) };
  }
  function contexte(st, extra) {
    const vx = voxide(); return Object.assign({ vx, temps: st.temps, nbJeux: Object.values(st.tj).filter(v => v >= 300).length, compte: !!sess().jeton, look: !!st.data.cosm.avatar && st.data.cosm.avatar !== 'recrue' }, extra || {});
  }
  // succès atteints mais pas encore enregistrés
  function nouveaux(st, ctx) { return SUCCES.filter(s => !st.data.succes[s.id] && s.v(ctx) >= s.but).map(s => s.id); }

  // ---------- synchronisation (une requête à l'ouverture du portail) ----------
  const P = { st: etat(rd(CACHE, {}).data || rd(LOC, vide())), extra: {}, pret: false, ecoute: [] };
  appliquer(choix('theme', P.st));
  const notifier = () => { appliquer(choix('theme', P.st)); P.ecoute.forEach(f => { try { f(P.st); } catch (e) { } }); };
  async function api(path, body) {
    const s = sess(), hd = { 'Content-Type': 'application/json' }; if (s.jeton) hd.Authorization = 'Bearer ' + s.jeton;
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: hd, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.erreur || 'Erreur ' + r.status); e.status = r.status; throw e; } return d;
  }
  let enCours = null;
  function sync(opts = {}) { if (enCours) return enCours; enCours = faireSync(opts).finally(() => { enCours = null; }); return enCours; }
  async function faireSync(opts) {
    const s = sess(), avant = P.st, att = rd(ATT, {}), satt = rd(SATT, []), vx = voxide();
    const abs = vx.ok && vx.temps ? { voxide: vx.temps } : {};
    let data;
    if (s.jeton) {
      const loc = norm(rd(LOC, vide())), cache = rd(CACHE, {});
      const base = norm(cache.nom === s.nom ? cache.data : null);
      // le profil local (joué sans compte) rejoint le compte une seule fois
      const temps = Object.assign({}, att); for (const j in loc.mes) temps[j] = (temps[j] || 0) + loc.mes[j];
      const succesLoc = Object.keys(loc.succes).concat(satt.filter(id => SX[id]));
      const pre = etat(Object.assign({}, base, { mes: Object.assign({}, base.mes), abs: Object.assign({}, base.abs, abs) }));
      const neuf = nouveaux(pre, contexte(pre, P.extra)).concat(succesLoc);
      const cosm = Object.keys(base.cosm).length ? opts.cosm : Object.assign({}, loc.cosm, opts.cosm || {});
      let d; try { d = await api('profil', { temps, abs, succes: [...new Set(neuf)], cosm: cosm && Object.keys(cosm).length ? cosm : undefined, acheter: opts.acheter }); }
      catch (e) { if (opts.acheter && e.status !== 401) { P.pret = true; throw e; } if (e.status === 401) { try { localStorage.removeItem(KEY); } catch (_) { } window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: null })); } P.pret = true; notifier(); return P.st; }
      try { localStorage.removeItem(ATT); localStorage.removeItem(SATT); localStorage.removeItem(LOC); } catch (e) { }
      P.extra = { achats: d.achats, cree: d.cree }; data = norm(d.data);
      // un succès débloqué par cette réponse (ex. achat) : on le renvoie la prochaine fois, il s'affiche déjà
      const st2 = etat(data); for (const id of nouveaux(st2, contexte(st2, P.extra))) data.succes[id] = Date.now();
      wr(CACHE, { nom: s.nom, data, extra: P.extra });
    } else {
      data = norm(rd(LOC, vide()));
      for (const j in att) data.mes[j] = (data.mes[j] || 0) + att[j];
      for (const j in abs) data.abs[j] = Math.max(data.abs[j] || 0, abs[j]);
      for (const id of satt) if (SX[id] && !data.succes[id]) data.succes[id] = Date.now();
      if (opts.cosm) Object.assign(data.cosm, opts.cosm);
      let st = etat(data); for (const id of nouveaux(st, contexte(st))) data.succes[id] = Date.now();
      wr(LOC, data); try { localStorage.removeItem(ATT); localStorage.removeItem(SATT); } catch (e) { }
    }
    P.st = etat(data); P.pret = true;
    if (!opts.silencieux && avant.data) annoncer(avant, P.st);
    notifier(); return P.st;
  }
  // petite notification pour chaque succès et niveau gagnés depuis la dernière visite
  function annoncer(a, b) {
    const tous = Object.keys(b.data.succes).filter(id => !a.data.succes[id] && SX[id]), neufs = tous.slice(0, tous.length > 4 ? 3 : 4);
    const lots = neufs.map(id => ({ med: medaille(SX[id], true), k: 'Succès débloqué', t: SX[id].nom, x: '+' + TIER[SX[id].t][2] + ' XP' }));
    if (tous.length > neufs.length) lots.push({ med: `<span class="pfn-lv">+${tous.length - neufs.length}</span>`, k: 'Et encore', t: (tous.length - neufs.length) + ' autres succès', x: 'Va voir ton profil' });
    if (b.niv > a.niv && a.xp > 0) lots.push({ med: `<span class="pfn-lv">${b.niv}</span>`, k: 'Niveau supérieur', t: 'Niveau ' + b.niv, x: debloquesAuNiveau(a.niv, b.niv) });
    let box = document.getElementById('pf-notes'); if (!box) { box = document.createElement('div'); box.id = 'pf-notes'; document.body.appendChild(box); }
    lots.forEach((l, i) => setTimeout(() => {
      const n = document.createElement('div'); n.className = 'pfn'; n.innerHTML = `${l.med}<div><small>${esc(l.k)}</small><b>${esc(l.t)}</b>${l.x ? `<span>${esc(l.x)}</span>` : ''}</div>`;
      box.appendChild(n); requestAnimationFrame(() => n.classList.add('on')); setTimeout(() => { n.classList.remove('on'); setTimeout(() => n.remove(), 500); }, 5200);
    }, 600 + i * 900));
  }
  function debloquesAuNiveau(a, b) {
    const l = []; for (const k in COSM) for (const it of COSM[k]) if (it.r && it.r.niv > a && it.r.niv <= b) l.push(it.nom);
    return l.length ? 'Débloqué : ' + l.slice(0, 3).join(', ') : '';
  }

  // ---------- rendu ----------
  function cadre(st, cls = '', av) {
    const a = av || choix('avatar', st), c = choix('cadre', st);
    return `<span class="pfav fr-${c} ${cls}">${avatar(a)}<b class="pflvb">${st.niv}</b></span>`;
  }
  function fondStyle(id) { const it = item('fond', id) || item('fond', 'nuit'); return it.img ? `--fimg:url('/${it.img}')` : ''; }
  const duree = s => { s = Math.round(s); const hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60); return hh ? `${hh} h ${String(mm).padStart(2, '0')}` : `${mm} min`; };
  const nb = n => Number(n || 0).toLocaleString('fr-CA');
  const pct = (v, b) => Math.max(0, Math.min(100, Math.round(v / b * 100)));
  const prog = (s, ctx) => { const v = s.v(ctx) || 0; return s.duree ? `${duree(Math.min(v, s.but))} / ${duree(s.but)}` : `${nb(Math.min(v, s.but))} / ${nb(s.but)}`; };

  // mini avatar pour l'en-tête du site
  function mini(nom) {
    const st = P.st; return `${cadre(st, 'sm')}<span class="nm">${esc(nom || 'Mon profil')}</span>`;
  }

  // page de profil : soi-même (nom vide) ou un autre joueur
  async function page(view, o) {
    const moi = !o.nom || (sess().nom || '').toLowerCase() === String(o.nom).toLowerCase();
    let st, nom, cree, ctx;
    if (moi) {
      view.innerHTML = `<div class="pf pfload"><div class="pfh fd-nuit"></div></div>`;
      st = await sync(); nom = sess().nom; cree = P.extra.cree; ctx = contexte(st, P.extra);
    } else {
      view.innerHTML = `<div class="pf pfload"><div class="pfh fd-nuit"></div></div>`;
      try { const d = await api('joueur?nom=' + encodeURIComponent(o.nom)); st = etat(d.data); nom = d.nom; cree = d.cree; }
      catch (e) { view.innerHTML = `<div class="wrap page"><div class="empty">${e.status === 404 ? 'Ce joueur n\'existe pas.' : 'Impossible de charger ce profil.'}</div></div>`; return; }
    }
    document.title = (nom || 'Mon profil') + ' — Profil | Walax Games';
    const fd = choix('fond', st), titre = (item('titre', choix('titre', st)) || {}).nom, invite = moi && !sess().jeton;
    const jeux = (o.jeux || []).filter(g => g.statut !== 'bientot' || st.tj[g.id]);
    const parJeu = j => SUCCES.filter(s => s.jeu === j);
    const fait = s => !!st.data.succes[s.id];
    const suivants = [];
    for (const k of ['avatar', 'cadre', 'fond', 'titre', 'theme']) for (const it of COSM[k]) if (it.r && it.r.niv && it.r.niv > st.niv) suivants.push([k, it]);
    suivants.sort((a, b) => a[1].r.niv - b[1].r.niv);
    const apercu = (k, it) => k === 'avatar' ? `<span class="pfav sm2">${avatar(it.id)}</span>` : k === 'cadre' ? `<span class="pfav sm2 fr-${it.id}">${avatar(choix('avatar', st))}</span>` : k === 'fond' ? `<span class="fdmini fd-${it.id}" style="${fondStyle(it.id)}"></span>` : k === 'theme' ? thMini(it) : `<span class="ttmini">${esc(it.nom)}</span>`;
    const KN = { avatar: 'Avatar', cadre: 'Cadre', fond: 'Bannière', titre: 'Titre', theme: 'Thème du site' };
    const filtre = o.filtre || 'tous';
    const carte = s => { const ok = fait(s), v = ctx && !ok ? s.v(ctx) || 0 : 0; return `<div class="sc ${ok ? 'ok' : ''} t${s.t}">${medaille(s, ok)}<div class="scb"><small>${esc(NOMS[s.jeu])} · ${TIER[s.t][0]}</small><b>${esc(s.nom)}</b><p>${esc(s.desc)}</p>
      ${ok ? `<span class="scd">${I.chk} Débloqué le ${new Date(st.data.succes[s.id]).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}</span>` : ctx ? `<div class="scp"><i style="width:${pct(v, s.but)}%"></i></div><span class="scv">${prog(s, ctx)}</span>` : '<span class="scv">Pas encore débloqué</span>'}</div><em>+${TIER[s.t][2]} XP</em></div>`; };
    view.innerHTML = `<div class="pf">
      <section class="pfh fd-${fd}" style="${fondStyle(fd)}"><div class="pfhin wrap">
        ${cadre(st, 'big')}
        <div class="pfid">${titre ? `<span class="pftt">${esc(titre)}</span>` : ''}<h1>${esc(nom || 'Joueur invité')}</h1>
          <div class="pflv"><span>Niveau <b>${st.niv}</b></span><div class="xpb"><i style="width:${st.niv >= 100 ? 100 : pct(st.xp - st.bas, st.haut - st.bas)}%"></i></div><small>${st.niv >= 100 ? 'Niveau maximum' : `${nb(st.xp - st.bas)} / ${nb(st.haut - st.bas)} XP pour le niveau ${st.niv + 1}`}</small>${moi ? `<button class="pfcoin" data-pf="themes" title="Dépense tes jetons dans la boutique de thèmes">${COIN}<b>${nb(jetons(st))}</b> jetons</button>` : ''}</div></div>
        <div class="pfact">${moi ? `<button class="btn pri" data-pf="perso">${I.brush} Personnaliser</button>` : ''}${moi && sess().jeton ? `<button class="btn ghost" data-pf="partage">${I.share} Partager</button><button class="btn ghost ico" data-pf="reglages" title="Paramètres du compte" aria-label="Paramètres du compte">${I.gear}</button>` : !moi ? `<button class="btn ghost" data-pf="partage">${I.share} Partager</button>` : ''}</div>
      </div></section>
      <div class="wrap pfbody">
        ${invite ? `<div class="pfinv">${I.save}<div><b>Ta progression reste sur cet ordinateur</b><span>Crée un compte gratuit pour garder ton niveau, tes succès et ton avatar partout, et montrer ton profil à tes amis.</span></div><button class="btn pri" data-pf="compte">Créer mon compte</button></div>` : ''}
        <div class="pfstats">
          <div><span>${I.clock}</span><b>${duree(st.temps)}</b><small>Temps de jeu</small></div>
          <div><span>${I.trophy}</span><b>${st.nb} <em>/ ${SUCCES.length}</em></b><small>Succès</small></div>
          <div><span>${I.xp}</span><b>${nb(st.xp)}</b><small>XP totale</small></div>
          <div><span>${I.cal}</span><b>${cree ? new Date(cree).toLocaleDateString('fr-CA', { month: 'long', year: 'numeric' }) : moi && !sess().jeton ? 'Invité' : '—'}</b><small>Membre depuis</small></div>
        </div>
        <div class="pfcols">
          <section class="pfbox"><h2>Jeux</h2><div class="pfjeux">${jeux.map(g => { const L = parJeu(g.id), f = L.filter(fait).length; return `<a class="pfj" href="?jeu=${g.id}" data-jeu="${g.id}"><img src="${esc(g.image)}" alt=""><div><b>${esc(g.titre)}</b><small>${st.tj[g.id] ? duree(st.tj[g.id]) + ' de jeu' : g.statut === 'bientot' ? 'Bientôt' : 'Pas encore joué'}</small>${L.length ? `<div class="scp"><i style="width:${pct(f, L.length)}%"></i></div><span>${f} / ${L.length} succès</span>` : ''}</div></a>`; }).join('') || '<p class="pfvide">Aucun jeu pour l\'instant.</p>'}</div></section>
          ${moi ? `<section class="pfbox"><h2>Prochaines récompenses</h2><div class="pfnext">${suivants.slice(0, 4).map(([k, it]) => `<div>${apercu(k, it)}<div><b>${esc(it.nom)}</b><small>${KN[k]}</small></div><span class="nvp">Niv. ${it.r.niv}</span></div>`).join('') || '<p class="pfvide">Tu as tout débloqué. Respect.</p>'}</div>
            <p class="pfhow">${I.bolt} Tu gagnes 1 XP par minute de jeu, et entre 100 et 1 000 XP par succès.</p></section>` : `<section class="pfbox"><h2>Derniers succès</h2><div class="pfnext">${Object.entries(st.data.succes).filter(([id]) => SX[id]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => `<div>${medaille(SX[id], true, 'sm')}<div><b>${esc(SX[id].nom)}</b><small>${esc(NOMS[SX[id].jeu])}</small></div></div>`).join('') || '<p class="pfvide">Aucun succès pour l\'instant.</p>'}</div></section>`}
        </div>
        <section class="pfsucc"><div class="pfsh"><h2>Succès</h2><div class="pftabs">${[['tous', 'Tous'], ['walax', 'Walax Games'], ['voxide', 'VOXIDE']].map(([k, t]) => `<button data-f="${k}" class="${filtre === k ? 'on' : ''}">${t} <em>${(k === 'tous' ? SUCCES : parJeu(k)).filter(fait).length}/${(k === 'tous' ? SUCCES : parJeu(k)).length}</em></button>`).join('')}</div></div>
          <div class="scg">${SUCCES.filter(s => filtre === 'tous' || s.jeu === filtre).sort((a, b) => (fait(b) - fait(a)) || (a.t - b.t)).map(carte).join('')}</div></section>
      </div></div>`;
    view.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { o.filtre = b.dataset.f; const y = scrollY; page(view, o).then(() => scrollTo(0, y)); });
    view.querySelectorAll('[data-jeu]').forEach(a => a.onclick = e => { e.preventDefault(); o.go && o.go({ jeu: a.dataset.jeu }); });
    const act = { themes: () => o.go && o.go({ boutique: 'themes' }), perso: () => personnaliser(view, o), compte: () => o.compte && o.compte('inscription'), reglages: () => o.reglages && o.reglages(),
      partage: async () => { const u = location.origin + '/?joueur=' + encodeURIComponent(nom); try { if (navigator.share) await navigator.share({ title: nom + ' sur Walax Games', url: u }); else { await navigator.clipboard.writeText(u); o.toast && o.toast('Lien du profil copié'); } } catch (e) { } } };
    view.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => act[b.dataset.pf]());
  }

  // fenêtre « Personnaliser » : aperçu en direct, éléments verrouillés avec leur condition
  function personnaliser(view, o) {
    const st = P.st, sel = { avatar: choix('avatar', st), cadre: choix('cadre', st), fond: choix('fond', st), titre: choix('titre', st), theme: choix('theme', st) }, th0 = sel.theme;
    let onglet = 'avatar';
    const KN = { avatar: 'Avatar', cadre: 'Cadre', fond: 'Bannière', titre: 'Titre', theme: 'Thème' };
    const box = document.createElement('div'); box.className = 'pfm'; box.innerHTML = '<div class="pfmb" role="dialog" aria-label="Personnaliser mon profil"></div>'; document.body.appendChild(box);
    let garde = false; const fermer = () => { if (!garde) appliquer(th0); box.remove(); removeEventListener('keydown', kd); }; const kd = e => { if (e.key === 'Escape') fermer(); }; addEventListener('keydown', kd);
    box.addEventListener('mousedown', e => { if (e.target === box) fermer(); });
    const dessiner = () => {
      const L = COSM[onglet], dispo = L.filter(it => debloque(it, st)).length;
      const tuile = it => { const ok = debloque(it, st), on = sel[onglet] === it.id;
        const vis = onglet === 'avatar' ? `<span class="pfav md">${avatar(it.id)}</span>` : onglet === 'cadre' ? `<span class="pfav md fr-${it.id}">${avatar(sel.avatar)}</span>` : onglet === 'fond' ? `<span class="fdmini fd-${it.id}" style="${fondStyle(it.id)}"></span>` : onglet === 'theme' ? thMini(it) : `<span class="ttmini">${esc(it.nom)}</span>`;
        return `<button class="pft ${ok ? '' : 'lk'} ${on ? 'on' : ''} k-${onglet}" data-id="${esc(it.id)}" ${ok ? '' : 'aria-disabled="true"'}>${vis}${onglet !== 'titre' ? `<b>${esc(it.nom)}</b>` : ''}<small>${ok ? (on ? 'Équipé' : 'Débloqué') : `${I.lock} ${esc(condTxt(it))}`}</small></button>`; };
      const tt = (item('titre', sel.titre) || {}).nom;
      box.firstChild.innerHTML = `<button class="mx" data-x aria-label="Fermer">${I.x}</button>
        <div class="pfmp fd-${sel.fond}" style="${fondStyle(sel.fond)}">${cadre(st, 'big', sel.avatar).replace(/fr-[a-z]+/, 'fr-' + sel.cadre)}<div class="pfid">${tt ? `<span class="pftt">${esc(tt)}</span>` : ''}<h1>${esc(sess().nom || 'Joueur invité')}</h1><div class="pflv"><span>Niveau <b>${st.niv}</b></span></div></div></div>
        <div class="pfmt">${Object.keys(KN).map(k => `<button data-o="${k}" class="${onglet === k ? 'on' : ''}">${KN[k]} <em>${COSM[k].filter(it => debloque(it, st)).length}/${COSM[k].length}</em></button>`).join('')}</div>
        <div class="pfmg k-${onglet}">${L.map(tuile).join('')}</div>
        <div class="pfmf"><span>${dispo} / ${L.length} débloqués · Joue et réussis des succès pour en gagner d'autres</span><button class="btn ghost" data-x>Annuler</button><button class="btn pri" id="pf-ok">Enregistrer</button></div>`;
      box.querySelectorAll('[data-x]').forEach(b => b.onclick = fermer);
      box.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { onglet = b.dataset.o; dessiner(); });
      box.querySelectorAll('.pft').forEach(b => b.onclick = () => { if (b.classList.contains('lk')) { const it = item(onglet, b.dataset.id); if (it.r && it.r.prix) { fermer(); o.go && o.go({ boutique: 'themes' }); return; } o.toast && o.toast('À débloquer : ' + condTxt(it)); return; } sel[onglet] = b.dataset.id; if (onglet === 'theme') appliquer(sel.theme); dessiner(); });
      box.querySelector('#pf-ok').onclick = async e => { e.target.disabled = true; garde = true; await sync({ cosm: Object.assign({}, sel) }); fermer(); o.toast && o.toast('Profil enregistré'); page(view, o); };
    };
    dessiner();
  }

  const thMini = (t, cls = '') => `<span class="thmini ${cls}" style="--t1:${t.c[0]};--t2:${t.c[1]};--t4:${t.c[3]};--tb:${t.bg ? t.bg[1] : '#0d0f17'}"><i></i><i></i><i></i></span>`;
  // page « Thèmes du site » de la boutique : gagnés (niveau, succès) ou achetés avec les jetons gagnés en jouant
  function boutiqueThemes(el, o) {
    const st = P.st, actuel = choix('theme', st), solde = jetons(st), connecte = !!sess().jeton;
    let essai = null;
    const carte = t => { const ok = debloque(t, st), on = actuel === t.id, prix = t.r && t.r.prix, peut = prix && !ok && solde >= prix;
      return `<div class="thc ${on ? 'on' : ''} ${ok ? 'ok' : ''}" data-th="${t.id}" style="--t1:${t.c[0]};--t2:${t.c[1]};--t4:${t.c[3]};--tb:${t.bg ? t.bg[0] : '#07080d'};--ts:${t.bg ? t.bg[2] : '#12141f'}">
        <div class="thp"><div class="thbar"><i></i><i></i><i></i></div><div class="thbody"><b></b><span></span><span class="s"></span><em>Jouer</em></div><div class="thside"><i></i><i></i></div></div>
        <div class="thb"><div><b>${esc(t.nom)}</b><small>${esc(t.desc || '')}</small></div>
        ${on ? `<span class="thst">${I.chk} Équipé</span>` : ok ? `<button class="btn pri sm" data-eq="${t.id}">Équiper</button>` : prix ? `<button class="btn ${peut ? 'pri' : 'ghost'} sm" data-buy="${t.id}" ${peut || !connecte ? '' : 'disabled'}>${COIN} ${nb(prix)}</button>` : `<span class="thst lk">${I.lock} ${esc(condTxt(t))}</span>`}</div>
        <button class="thtry" data-try="${t.id}">${I.eye} Essayer</button></div>`; };
    el.innerHTML = `<div class="thhead"><div class="thsolde">${COIN}<div><small>Tes jetons</small><b>${nb(solde)}</b></div></div>
      <p>Tu gagnes <b>1 jeton par minute de jeu</b> et <b>25 jetons par succès</b>. Certains thèmes se débloquent aussi avec ton niveau ou un succès. Le thème change les couleurs de tout le site.${connecte ? '' : ' <b>Connecte-toi pour acheter un thème.</b>'}</p></div>
      <div class="thg">${THEMES.map(carte).join('')}</div>`;
    const remettre = () => { if (essai) { appliquer(actuel); essai = null; el.querySelectorAll('.thc.try').forEach(c => c.classList.remove('try')); } };
    el.querySelectorAll('[data-try]').forEach(b => b.onclick = () => { const id = b.dataset.try; if (essai === id) return remettre(); remettre(); essai = id; appliquer(id); b.closest('.thc').classList.add('try'); o.toast && o.toast('Aperçu du thème ' + (THEMES.find(t => t.id === id) || {}).nom + ' (reclique pour revenir)'); });
    const fini = () => boutiqueThemes(el, o);
    el.querySelectorAll('[data-eq]').forEach(b => b.onclick = async () => { b.disabled = true; essai = null; await sync({ cosm: { theme: b.dataset.eq }, silencieux: true }); o.toast && o.toast('Thème équipé'); fini(); });
    el.querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => {
      if (!sess().jeton) { o.compte && o.compte('connexion'); return; }
      const t = THEMES.find(x => x.id === b.dataset.buy); b.disabled = true;
      try { await sync({ acheter: t.id, cosm: { theme: t.id }, silencieux: true }); essai = null; o.toast && o.toast('Thème ' + t.nom + ' débloqué et équipé'); }
      catch (e) { o.toast && o.toast(e.message); b.disabled = false; return; }
      fini();
    });
    // quitter la page annule l'aperçu
    const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); if (essai) appliquer(choix('theme', P.st)); } }); obs.observe(document.body, { childList: true, subtree: true });
  }

  const I = {
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    chk: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></svg>',
    brush: '<svg viewBox="0 0 24 24"><path d="M14.5 4.5l5 5-8 8-5-5z"/><path d="M6.5 12.5c-2 0-3 1.5-3 3.5 0 1.5-.5 2.5-1.5 3 3 1 7 .5 7-3"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    trophy: '<svg viewBox="0 0 24 24">' + IC.trophy + '</svg>',
    xp: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/></svg>',
  };

  window.WalaxProfil = { sync, page, mini, boutiqueThemes, jetons: () => jetons(P.st), COIN, appliquer, avatar, medaille, etat: () => P.st, pret: () => P.pret, ecouter: f => P.ecoute.push(f), AV, SUCCES, COSM };
})();
