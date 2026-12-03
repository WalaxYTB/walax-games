// Pubs (site web seulement) — API Google « Ad Placement » pour jeux H5.
// Pour activer : dans index.html, remplace ca-pub-XXXXXXXXXXXXXXXX par ton ID AdSense (window.VALHOOK_ADS).
// Désactivé automatiquement dans la version .exe (Steam / Epic) et sur claude.ai.
import { G, emit } from './core.js';
const AD = { on: false, ready: false, rewardFn: null, todayKey: 'valhook_pubs' };
const REWARD = 20, PER_DAY = 10;
export function initAds() {
  const id = window.VALHOOK_ADS;
  const onClaude = /(^|\.)claude\.ai$|claudeusercontent|anthropic/.test(location.hostname);
  if (!id || /X{6}/.test(id) || window.VALHOOK_SERVER || onClaude || !location.protocol.startsWith('http')) return;
  const s = document.createElement('script'); s.async = true; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + id;
  s.setAttribute('data-ad-client', id); s.crossOrigin = 'anonymous';
  if (window.VALHOOK_ADS_TEST) s.setAttribute('data-adbreak-test', 'on');
  document.head.appendChild(s);
  window.adsbygoogle = window.adsbygoogle || [];
  window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
  window.adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => { AD.ready = true; emit('ads'); } });
  AD.on = true;
  initBanner(id);
}
// Petite bannière en bas de l'écran : menus, pause et fenêtres seulement (jamais par-dessus la partie)
function initBanner(id) {
  const slot = window.VALHOOK_ADS_BANNER, test = window.VALHOOK_ADS_TEST;
  if (!slot && !test) return;
  const bar = document.createElement('div'); bar.id = 'adbar';
  bar.innerHTML = `<small>Publicité</small>` + (slot
    ? `<ins class="adsbygoogle" style="display:inline-block;width:728px;height:90px" data-ad-client="${id}" data-ad-slot="${slot}"${test ? ' data-adtest="on"' : ''}></ins>`
    : `<div class="adfake">Emplacement de pub 728 × 90</div>`);
  document.body.appendChild(bar);
  if (slot) try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { }
  const fit = () => { const k = Math.min(1, (innerWidth - 20) / 728); bar.style.setProperty('--k', k); };
  fit(); addEventListener('resize', fit);
  setInterval(() => { const on = G.state === 'menu' || G.state === 'paused' || G.state === 'panel'; bar.classList.toggle('on', on); document.body.classList.toggle('hasad', on); }, 400);
}
const today = () => { try { const d = JSON.parse(localStorage.getItem(AD.todayKey) || '{}'); const k = new Date().toDateString(); return d.k === k ? d : { k, n: 0 }; } catch (e) { return { k: '', n: 0 }; } };
export const adsOn = () => AD.on;
export const rewardsLeft = () => PER_DAY - today().n;
export const REWARD_RUNES = REWARD;
const mute = on => { G.adMuted = on; emit('adPause', on); };
// Pub récompensée : le joueur choisit de la regarder pour gagner des runes
export function showRewarded(done) {
  if (!AD.on || rewardsLeft() <= 0) return done(false);
  let shown = false;
  window.adBreak({ type: 'reward', name: 'runes',
    beforeAd: () => mute(true), afterAd: () => mute(false),
    beforeReward: show => { shown = true; show(); },
    adViewed: () => { const d = today(); d.n++; try { localStorage.setItem(AD.todayKey, JSON.stringify(d)); } catch (e) { } G.profile.runes += REWARD; emit('toast', `+${REWARD} runes. Merci !`, 'rune'); emit('runesAchetees', REWARD); done(true); },
    adDismissed: () => done(false),
    adBreakDone: () => { if (!shown) { emit('toast', 'Aucune pub disponible pour le moment, réessaie plus tard', 'warn'); done(false); } } });
}
// Pub entre deux moments (retour au menu, renaissance) — Google limite lui-même la fréquence
export function showBreak(name = 'pause') { if (AD.on) window.adBreak({ type: 'next', name, beforeAd: () => mute(true), afterAd: () => mute(false) }); }
