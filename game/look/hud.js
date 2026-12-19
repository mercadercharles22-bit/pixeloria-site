// PIXELORIA — the MENU at the top right: ranks, invites, how to play, Discord, X, full screen, sound, language and signing out in one panel.
// The buttons in it are in index.html and keep their ids, so the code that runs them did not change. This file opens and closes the panel.
// The rest of the battle screen: the five buttons on the left (MENU in index.html), the ARENA panel (look/arena.js, look/farm-time.js),
// the words on their corners (LOOK.tag). Looks: look/look.css. Art: look/art/h-*.png, made in Pixelorama.
(() => {
const M = $('hudM'), B = $('menuB'), shown = () => M.classList.contains('show');
const dress = () => { const k = S.team?.[0]; if (k) portrait(k, $('whoC')); walletLabel(); LOOK.snug(M.querySelectorAll('.g span')); };
function menu(on) { if (on === shown()) return; M.classList.toggle('show', on); B.classList.toggle('on', on); B.setAttribute('aria-expanded', on); if (on) { inspClose(); dress(); } else { const L = M.querySelector('.pxlL'); if (L) L.hidden = true; } }
B.onclick = () => { sfx('tap'); menu(!shown()); };
// what opens a window of its own closes the menu. SOUND, LANGUAGE and SIGN OUT (two taps) leave it open
M.addEventListener('click', (e) => { if (e.target.closest('#rankB,#inviteB,#helpB,#socD,#socX,#fullB,#devB') || (DEMO && e.target.closest('#wallet'))) menu(false); });
document.addEventListener('pointerdown', (e) => { if (shown() && !e.target.closest('#hudM,#menuB')) menu(false); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shown() && M.querySelector('.pxlL')?.hidden !== false) { menu(false); B.focus(); } }, true); // with the language list open, Escape closes only the list
const names = () => LOOK.snug($('menu').querySelectorAll('.n')); names();
window.PXLang?.onChange(() => { names(); if (shown()) dress(); });
sndLabel();
window.HudMenu = { open: () => menu(true), close: () => menu(false) };
})();
