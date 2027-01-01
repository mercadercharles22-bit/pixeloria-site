// PIXELORIA — the day of the big tower update: 2027-01-01 00:00 UTC, 1 day after THE EMPEROR'S TRIAL ends (asked by the owner, 2026-12-27).
//   Before it the game loads the tower of today (tower-v1.js) and BATTLE counts down on its card; from that moment on the new one.
//   A game that is open at zero reloads by itself through UPDATES in index.html: never in the middle of a climb, and the progress is saved first.
//   The server changes its rules at the same moment (supabase/tower-update.sql) and is the one that decides; the clock here follows the website's, not the PC's.
//   On this PC (GAME_VER 'dev') the BATTLE window has a TEST line that jumps between the days: event open, event ended, after the update.
(() => {
  const DEV = typeof GAME_VER !== 'undefined' && GAME_VER === 'dev', KEY = 'pixeloria.upAt', CK = 'pixeloria.clock', NAME = 'tower-update';
  const OLD = ['tower-v1.js?v=b4e24a88', 'potions.js?v=2c8049eb'], NEW = ['tower.js?v=b7d759b8', 'tower-board.js?v=963ad74a', 'potions.js?v=2c8049eb', 'tower-news.js?v=61b40f43'];
  const AT = (DEV && +sessionStorage.getItem(KEY)) || Date.UTC(2027, 0, 1);
  let off = 0; try { off = +localStorage.getItem(CK) || 0; } catch {}
  const now = () => Date.now() + off, on = () => now() >= AT, loaded = on();   // loaded: which of the two this page has
  document.write((loaded ? NEW : OLD).map((f) => '<script src="look/' + f + '"><\/script>').join(''));
  // the website's clock: a PC that is wrong by more than 5 seconds is put right
  async function sync() { try { const t = Date.parse((await fetch('version.txt?c=' + Date.now(), { method: 'HEAD', cache: 'no-store' })).headers.get('date')); if (!t) return; const d = t + 500 - Date.now(); off = Math.abs(d) > 5000 ? d : 0; localStorage.setItem(CK, off); } catch {} }
  sync(); setInterval(sync, 6e5);
  const left = () => { const s = Math.max(0, Math.ceil((AT - now()) / 1000)), p = (n) => String(n).padStart(2, '0'), d = Math.floor(s / 86400); return (d ? d + 'D ' : '') + p(Math.floor(s / 3600) % 24) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };
  // zero: the page changes by itself. Not everybody in the same second, so the server can save them all
  if (sessionStorage.getItem('pixeloria.updTo') === NAME) { if (UPD.tries < 2) sessionStorage.removeItem('pixeloria.updTo'); }
  const wait = DEV ? 0 : Math.random() * 20000; let since = 0;
  setInterval(() => { if (on() === loaded) { since = 0; return; } since = since || Date.now(); if (UPD.next || Date.now() - since < wait || sessionStorage.getItem('pixeloria.updTo') === NAME) return; UPD.next = NAME; UPD.since = Date.now(); UPD.left = 10; }, 500);
  // the countdown on the tower's card, while the window is open
  let tick = 0;
  function card(m) { clearTimeout(tick); const t = m.querySelector('.t'), c = t.querySelector('[data-cd]'), u = !loaded; t.classList.toggle('up', u); if (u && c) c.textContent = left();
    if (DEV && !m.querySelector('[data-upt]')) { const E = 'pixeloria.riceEnd', D = Date.UTC(2027, 0, 1), go = (at, end) => { sessionStorage.setItem(KEY, at); if (end) sessionStorage.setItem(E, 1); else sessionStorage.removeItem(E); saveGame(); location.reload(); }, over = !!sessionStorage.getItem(E);
      const b = document.createElement('div'); b.dataset.upt = 1; b.className = 'ol'; b.style.cssText = 'display:flex;gap:26px;justify-content:center;margin-top:8px;font-size:12px'; const T = [['TEST: EVENT OPEN', !loaded && !over, () => go(D, 0)], ['EVENT ENDED', !loaded && over, () => go(Date.now() + 864e5, 1)], ['AFTER THE UPDATE', loaded, () => go(Date.now() - 1000, 1)], ...(loaded ? [] : [['COUNTDOWN 15 SECONDS', 0, () => go(Date.now() + 15000, 1)]])];
      for (const [t, on, f] of T) { const s = document.createElement('span'); s.textContent = t; s.style.cssText = on ? 'color:#ffe08a' : 'color:#7dff8a;text-decoration:underline;cursor:pointer'; if (!on) s.onclick = f; b.append(s); } m.querySelector('.mbox').append(b); }
    if (u && m.classList.contains('show')) tick = setTimeout(() => card(m), 1000 - now() % 1000 + 5); }
  window.TowerUp = { at: AT, now, on, left, card, get loaded() { return loaded; } };
})();
