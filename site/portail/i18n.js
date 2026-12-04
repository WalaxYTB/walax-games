/* Walax Games — traduction du site.
   Le site est écrit en français ; pour une autre langue, ce script charge portail/i18n/<langue>.js (dictionnaire)
   et traduit tout ce qui s'affiche (textes, placeholders, titres), même les pages créées après coup.
   Langue : ?lang=xx, sinon le choix gardé (localStorage 'walax-lang'), sinon la langue de l'ordi, sinon l'anglais.
   Dictionnaire : WalaxI18n.charger({ t: {fr: trad}, h: {html fr: html trad}, p: [[motif fr avec {a}, trad avec {a}]], m: {mot: trad}, ordre: 'ab' | 'ba' }) */
(() => {
  const LANGS = { fr: 'Français', en: 'English', es: 'Español', pt: 'Português', de: 'Deutsch', it: 'Italiano', nl: 'Nederlands', pl: 'Polski', ru: 'Русский', tr: 'Türkçe', ar: 'العربية', ja: '日本語', ko: '한국어', zh: '中文' };
  const LOC = { fr: 'fr-CA', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', it: 'it-IT', nl: 'nl-NL', pl: 'pl-PL', ru: 'ru-RU', tr: 'tr-TR', ar: 'ar', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN' };
  let lang = 'fr';
  try {
    const q = new URLSearchParams(location.search).get('lang'); if (q && LANGS[q]) { lang = q; localStorage.setItem('walax-lang', q); }
    else { const g = localStorage.getItem('walax-lang'); if (g && LANGS[g]) lang = g; else { lang = 'en'; for (const l of navigator.languages || [navigator.language || 'en']) { const c = String(l).slice(0, 2).toLowerCase(); if (LANGS[c]) { lang = c; break; } } } }
  } catch (e) { }
  const D = { t: new Map(), h: new Map(), p: [], m: new Map(), ordre: 'ab' }, cache = new Map();
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const esc = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  function charger(d) {
    for (const k in d.t || {}) D.t.set(norm(k), d.t[k]);
    for (const k in d.h || {}) D.h.set(norm(k), d.h[k]);
    for (const k in d.m || {}) D.m.set(k, d.m[k]);
    for (const [k, v] of d.p || []) { const noms = []; const re = new RegExp('^' + esc(norm(k)).replace(/\\?\{(\w+)\\?\}/g, (_, n) => { noms.push(n); return '(.+?)'; }) + '$'); D.p.push([re, noms, v]); }
    if (d.ordre) D.ordre = d.ordre; cache.clear();
  }
  // nom composé du catalogue : « Démon saphir », « Corail lisse » (le dernier ou les deux derniers mots sont un modificateur)
  function compose(s) {
    const w = s.split(' ');
    for (const n of [2, 1]) { if (w.length <= n) continue; const mod = w.slice(-n).join(' '), base = w.slice(0, -n).join(' ');
      if (D.m.has(mod)) { const b = D.t.get(base) || D.m.get(base) || compose(base) || base; return D.ordre === 'ba' ? D.m.get(mod) + ' ' + b : b + ' ' + D.m.get(mod); } }
    return null;
  }
  function t(s) {
    if (lang === 'fr' || s == null) return s; const k = norm(String(s)); if (!k) return s;
    if (cache.has(k)) return cache.get(k);
    let r = D.t.get(k);
    if (r == null) for (const [re, noms, v] of D.p) { const m = k.match(re); if (m) { r = v.replace(/\{(\w+)\}/g, (_, n) => { const i = noms.indexOf(n); return i < 0 ? '' : t(m[i + 1]); }); break; } }
    if (r == null) r = compose(k);
    if (r == null) r = k === s ? s : null;
    cache.set(k, r == null ? s : r); return r == null ? s : r;
  }
  // ---------- traduction du DOM ----------
  const SAUTE = 'SCRIPT,STYLE,TEXTAREA,CODE,INPUT,SELECT,svg,SVG';
  const INLINE = /^(B|STRONG|EM|I|A|KBD|BR|SPAN|U|SMALL)$/;
  function htmlKey(el) { return norm(el.innerHTML.replace(/<!--.*?-->/g, '').replace(/ (class|style|href|data-[\w-]+|target|rel)="[^"]*"/g, '')); }
  function traduireEl(el) {
    if (el.closest && el.closest('[translate="no"]')) return;
    // phrase avec des mots en gras : traduite d'un bloc (la clé garde les balises)
    if (D.h.size && el.children.length && el.children.length < 8 && [...el.children].every(c => INLINE.test(c.tagName) && !c.children.length)) {
      const k = htmlKey(el); let v = D.h.get(k);
      if (v == null) for (const [re, noms, vv] of D.p) { if (!vv.includes('<')) continue; const m = k.match(re); if (m) { v = vv.replace(/\{(\w+)\}/g, (_, n) => { const i = noms.indexOf(n); return i < 0 ? '' : m[i + 1]; }); break; } }
      if (v != null) { el.innerHTML = v; el.dataset.tr = 1; return; }
    }
    for (const a of ['placeholder', 'title', 'aria-label']) { const v = el.getAttribute && el.getAttribute(a); if (v) { const r = t(v); if (r !== v) el.setAttribute(a, r); } }
  }
  function traduire(root) {
    if (lang === 'fr' || !root) return;
    if (root.nodeType === 3) { const p = root.parentElement; if (p && !p.closest(SAUTE) && !p.closest('[translate="no"]')) { const v = root.nodeValue, r = t(v); if (r !== v && norm(r) !== norm(v)) root.nodeValue = garde(v, r); } return; }
    if (root.nodeType !== 1 || root.closest(SAUTE)) return;
    const els = [root, ...root.querySelectorAll('*')];
    for (const el of els) if (!el.closest('SCRIPT,STYLE,svg,SVG,CODE')) traduireEl(el);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const L = []; let n; while ((n = w.nextNode())) L.push(n);
    for (const x of L) { const p = x.parentElement; if (!p || p.closest(SAUTE) || p.closest('[translate="no"]')) continue; const v = x.nodeValue; if (!/[A-Za-zÀ-ÿ]/.test(v)) continue; const r = t(v); if (r !== v && norm(r) !== norm(v)) x.nodeValue = garde(v, r); }
  }
  const garde = (v, r) => v.match(/^\s*/)[0] + norm(r) + v.match(/\s*$/)[0];   // garde les espaces autour
  let obs = null, enCours = false;
  function demarrer() {
    if (lang === 'fr') return;
    document.documentElement.lang = lang; if (lang === 'ar') document.documentElement.dir = 'rtl';
    traduire(document.body); document.title = t(document.title);
    obs = new MutationObserver(ms => { if (enCours) return; enCours = true; try { for (const m of ms) { if (m.type === 'characterData') traduire(m.target); else m.addedNodes.forEach(traduire); } obs.takeRecords(); } finally { enCours = false; } });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    const ti = document.querySelector('title'); if (ti) new MutationObserver(() => { const r = t(document.title); if (r !== document.title) document.title = r; }).observe(ti, { childList: true });
  }
  window.WalaxI18n = { lang, loc: LOC[lang], langues: LANGS, t, charger, traduire, demarrer,
    choisir(l) { try { localStorage.setItem('walax-lang', l); } catch (e) { } const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else setTimeout(demarrer, 0);
  // dictionnaire de la langue, chargé tout de suite (avant le portail)
  if (lang !== 'fr') { const base = (document.currentScript && document.currentScript.src || '').replace(/i18n\.js(\?.*)?$/, ''); document.write(`<script src="${base}i18n/${lang}.js"><\/script>`); }
})();
