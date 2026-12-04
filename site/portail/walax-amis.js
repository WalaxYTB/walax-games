/* Walax Games — amis du site → amis dans VOXIDE.
   Le portail range dans localStorage['walax-amis-vx'] les codes d'ami VOXIDE de tes amis Walax ([{code, nom}]).
   Chargé AVANT le jeu : on les ajoute à la liste d'amis de la sauvegarde, le jeu les voit tout de suite. */
(() => {
  try {
    const L = JSON.parse(localStorage.getItem('walax-amis-vx') || '[]'); if (!Array.isArray(L) || !L.length) return;
    const K = 'bastionz_save_v1', s = JSON.parse(localStorage.getItem(K) || 'null'); if (!s || typeof s !== 'object') return;
    const so = s.social = s.social || {}; so.friends = so.friends || {}; let change = false;
    for (const a of L) {
      if (!a || !/^[A-Z0-9]{4,10}$/.test(a.code || '') || a.code === so.code || so.friends[a.code]) continue;
      if (so.blocked && so.blocked[a.code]) continue;
      so.friends[a.code] = { name: String(a.nom || a.code).slice(0, 20), since: Date.now() }; change = true;
      if (so.reqOut) delete so.reqOut[a.code]; if (so.reqIn) delete so.reqIn[a.code];
    }
    if (change) localStorage.setItem(K, JSON.stringify(s));
  } catch (e) { }
})();
