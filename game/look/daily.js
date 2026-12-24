// PIXELORIA — DAILY: 4 missions a day and the login streak, paid in Arena Medals (2026-12-22).
//   The login reward opens only when all missions of the day are taken (the Arena one only counts with 4 heroes).
//   The server (supabase/daily.sql) picks the missions, keeps the streak and pays: never MAGIC FIRE, never $MAGIC.
//   This file counts what only the game sees, in the save (S.eco.day): bosses, monsters, level ups, seconds in the stages.
//   Arena matches, wins and summons the server counts itself. Without a server (this PC) everything is kept here, for testing.
// Missions, amounts and prices must match supabase/daily.sql. Pictures: tools/daily-art.mjs (Pixelorama), look/daily-art/.
(() => {
const DIR = 'look/daily-art/', PAY = { mission: 10, bonus: 20, login: [10, 15, 20, 25, 30, 40, 60] };
const NEED = { arena: 3, win: 1, summon: 1, boss: 5, kill: 200, lvl: 3, play: 1800 };
const ICON = ['daily', 'arena', 'win', 'summon', 'boss', 'kill', 'lvl', 'play', 'bonus', 'flame'];
const SAY = { arena: 'FIGHT 3 ARENA MATCHES', win: 'WIN AN ARENA MATCH', summon: 'SUMMON A HERO', boss: 'DEFEAT 5 BOSSES', kill: 'DEFEAT 200 MONSTERS', lvl: 'LEVEL UP HEROES 3 TIMES', play: 'PLAY 30 MINUTES IN THE STAGES' };
const mode = () => (CLOUD.on ? 'server' : ON_SITE ? 'out' : 'local');
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const today = () => new Date().toISOString().slice(0, 10);   // days turn at 00:00 UTC, as on the server
const num = (v) => v.toLocaleString('en-US');
const medal = (css = '') => (window.ArenaShop ? ArenaShop.art('mini', 0, 'vertical-align:middle;margin:-8px 0 -6px 2px;' + css) : '🏅');
const pic = (n, f, w, h, css = '') => `<i class="dyI" style="width:${w * 2}px;height:${h * 2}px;background-image:url(${DIR}d-${n}.png);background-size:auto ${h * 2}px;background-position:-${f * w * 2}px 0;${css}"></i>`;
const icon = (k, css) => pic('icon', ICON.indexOf(k), 28, 26, css);

/* ---------- what the game counts: S.eco.day ---------- */
const C = () => { const E = S.eco, d = today(); if (!E.day || E.day.d !== d) E.day = { d, boss: 0, kill: 0, lvl: 0, play: 0, sum: 0 }; return E.day; };
const killEnemy0 = killEnemy;
window.killEnemy = (e) => { const r = killEnemy0(e); if (r !== false && !window.ArenaDraft?.A?.on) { const c = C(); c.kill++; if (e?.d?.boss) c.boss++; } return r; };
const levelUp0 = levelUp;
window.levelUp = (k) => { const r = levelUp0(k); if (r) { C().lvl++; saveGame(); } return r; };
const takeHeroes0 = takeHeroes;
window.takeHeroes = (list) => { C().sum += list.length; return takeHeroes0(list); };   // this PC only: the server counts its own summons
// seconds in the stages: while the game is in front, fighting, not in the Arena and not resting at the camp
let tick = Date.now();
setInterval(() => { const t = Date.now(), d = Math.min(5, (t - tick) / 1000); tick = t; if (document.hidden || S.paused || TV.on || window.ArenaDraft?.A?.on || S.phase === 'rest') return; C().play += d; }, 1000);

/* ---------- the state: from the server, or kept on this PC ---------- */
let st = null, busy = false, askedAt = 0, dayEnd = 0;
const LKEY = 'pixeloria.daily';
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (d) => { const o = (L) => [...L].sort((a, b) => hash(d + a) - hash(d + b)); return [o(['arena', 'win'])[0], ...o(['summon', 'boss', 'kill', 'lvl', 'play']).slice(0, 3)]; };
function localState() {
  let L = { day: null, streak: 0, best: 0, mday: null, done: [] }; try { L = { ...L, ...JSON.parse(localStorage.getItem(LKEY) || '{}') }; } catch {}
  const d = today(), y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); if (L.mday !== d) { L.mday = d; L.done = []; }
  const a = window.ArenaShop?.st || {}, c = C(), have = { arena: a.n || 0, win: a.won ? 1 : 0, summon: c.sum, boss: c.boss, kill: c.kill, lvl: c.lvl, play: Math.floor(c.play) };
  const run = L.day === d || L.day === y ? L.streak : 0, few = Object.keys(S.owned).length < 4;
  const left = pick(d).filter((k) => !L.done.includes(k) && !(few && (k === 'arena' || k === 'win'))).length;
  return { L, st: { left, missions: pick(d).map((k) => ({ k, need: NEED[k], have: Math.min(NEED[k], have[k]), paid: L.done.includes(k) })), bonus: L.done.includes('bonus'), streak: run, best: L.best, taken: L.day === d, slot: L.day === d ? (run - 1) % 7 : run % 7, pay: PAY, medals: a.medals || 0, day_left: Math.ceil((864e5 - Date.now() % 864e5) / 1000) } };
}
function localClaim(w) {
  const { L, st: s } = localState(), d = today(); let pay = 0;
  if (w === 'login') { if (s.taken) return { no: 'taken' }; if (s.left > 0) return { no: 'missions' }; L.streak = s.streak + 1; L.day = d; L.best = Math.max(L.best, L.streak); pay = PAY.login[(L.streak - 1) % 7]; }
  else if (w === 'bonus') { if (s.bonus) return { no: 'taken' }; if (s.missions.some((m) => !m.paid)) return { no: 'not yet' }; pay = PAY.bonus; L.done.push('bonus'); }
  else { const m = s.missions.find((q) => q.k === w); if (!m) return { no: 'no mission' }; if (m.paid) return { no: 'taken' }; if (m.have < m.need) return { no: 'not yet' }; pay = PAY.mission; L.done.push(w); }
  localStorage.setItem(LKEY, JSON.stringify(L)); window.ArenaShop?.spend(-pay); return { ok: true, sum: pay, state: localState().st };
}
function take(s) { if (!s) return; st = s; dayEnd = Date.now() + s.day_left * 1000; draw(); }
async function refresh(force) {
  if (mode() === 'local') return take(localState().st);
  if (mode() !== 'server' || busy || (!force && Date.now() - askedAt < 20000)) return; askedAt = Date.now();
  try { take(await PXCloud.dailyState()); } catch (e) { console.warn('daily', e); }
}
// the server reads bosses and monsters from the newest save, so it goes first; an old answer is fixed by the next look
setInterval(() => { if (document.hidden) return; if (mode() === 'local') { if (!st || shown() || Date.now() - askedAt > 5000) { askedAt = Date.now(); take(localState().st); } return; }
  if (mode() === 'server' && (!st || Date.now() > dayEnd || Date.now() - askedAt > (shown() ? 30000 : 300000))) refresh(true); }, 2000);

/* ---------- the button beside the WALLET, and its "!" ---------- */
const css = document.createElement('style');
css.textContent = `
.dyI{display:inline-block;background-repeat:no-repeat;image-rendering:pixelated;vertical-align:middle;flex:none}
#dailyB{left:auto;right:10px;top:106px;margin-left:var(--ex);margin-top:calc(-1*var(--ey));margin-right:calc(-1*var(--ex))}
#dailyB .mkBdg{right:auto;left:-10px}
#dailyB>.lkM{background:url(${DIR}d-icon.png) 0 0/560px 52px}
#mDaily .mbox{width:900px;height:510px;padding:6px 12px 10px;display:block}
#mDaily .mt{margin:-2px auto 6px}
.dyCols{display:flex;gap:12px;height:440px}
.dyPane{position:relative;box-sizing:border-box;border:16px solid transparent;border-image:url(${DIR}d-row-0.png) 8 fill/16px;image-rendering:pixelated;padding:0}
.dyL{width:316px;text-align:center}.dyR{flex:1;display:flex;flex-direction:column;gap:6px;border:0;border-image:none}
.dyH{color:#ffd84a;font-size:16px;line-height:22px;letter-spacing:-.5px;white-space:nowrap}.dyS{color:#b8b0dc;line-height:18px;white-space:nowrap}
.dyDays{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 8px;margin:10px 0 8px}
.dyDay{position:relative;width:60px;height:76px}.dyDay .dyI{position:absolute;left:0;top:0}
.dyDay b{position:absolute;left:0;right:0;top:4px;text-align:center;color:#e8e2ff;font-size:12px;line-height:16px}.dyDay u{position:absolute;left:0;right:0;bottom:4px;text-align:center;text-decoration:none;color:#fff;line-height:16px}
.dyDay.on{animation:dyGlow 1s steps(2) infinite}@keyframes dyGlow{50%{filter:brightness(1.25)}}
.dyDay.off b,.dyDay.off u{color:#8a84b0}
.dyRow{position:relative;box-sizing:border-box;height:74px;display:flex;align-items:center;gap:10px;padding:0 6px 0 2px;border:16px solid transparent;border-image:url(${DIR}d-row-0.png) 8 fill/16px;image-rendering:pixelated}
.dyRow.ready{border-image-source:url(${DIR}d-row-1.png)}.dyRow.paid{border-image-source:url(${DIR}d-row-2.png)}
#mDaily .pic{display:inline-block;image-rendering:pixelated}
.dyRow .t{flex:1;min-width:0;text-align:left}.dyRow .t .dyH{font-size:14px;overflow:hidden;text-overflow:ellipsis}
.dyBar{position:relative;height:20px;margin:4px 70px 0 0;border:8px solid transparent;border-image:url(${DIR}d-bar-0.png) 4 fill/8px;box-sizing:border-box;image-rendering:pixelated}
.dyBar i{position:absolute;left:-4px;top:-4px;height:12px;display:block;background:url(${DIR}d-bar-1.png) 0 0/24px 12px repeat-x;image-rendering:pixelated}.dyBar i.full{background-image:url(${DIR}d-bar-2.png)}
.dyBar span{position:absolute;left:calc(100% + 12px);top:-8px;color:#fff;line-height:18px;white-space:nowrap}
.dyPay{width:76px;text-align:center;color:#ffe08a;white-space:nowrap}
.dyRow .btn,.dyL .btn{position:static;height:44px;min-width:104px;padding:0 10px}
.dyRow .btn.dim,.dyL .btn.dim{filter:saturate(.3) brightness(.75);cursor:default}
.dyNote{color:#8a84b0;text-align:center;line-height:18px;margin-top:2px}`;
document.head.append(css);
const btn = el('<button id="dailyB" class="btn mb ol" title="DAILY: missions and the login streak"><i class="lkM" style="background-position-x:0"></i><span class="n">DAILY</span></button>');
$('walB').after(btn);
const box = el('<div id="mDaily" class="modal"><div class="mbox pnl"><button class="btn x ol">✕</button><div class="mt ol">DAILY</div><div class="dyCols" id="dyBody"></div></div></div>');
$('mStage').after(box);
const shown = () => box.classList.contains('show');
const shut = () => { box.classList.remove('show'); sfx('tap'); };
box.querySelector('.x').onclick = shut; box.onclick = (e) => { if (e.target === box) shut(); };
btn.onclick = () => { sfx('tap'); box.classList.add('show'); draw(); refresh(true); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shown()) shut(); });

// something to take: the login reward, a mission done, or all four
const ready = () => !!st && ((!st.taken && !st.left) || st.missions.some((m) => !m.paid && m.have >= m.need) || (!st.bonus && st.missions.every((m) => m.paid)));
let tagged = null;
function badge() { const r = mode() !== 'out' && ready(); if (r === tagged) return; tagged = r; LOOK.tag('dailyB', r ? '!' : ''); }

/* ---------- the window ---------- */
const left = () => { const ms = Math.max(0, dayEnd - Date.now()), m = Math.ceil(ms / 6e4), h = Math.floor(m / 60); return h ? h + 'H ' + (m % 60) + 'M' : m + 'M'; };
const GO = {
  arena: () => { shut(); window.ArenaDraft ? ArenaDraft.open() : toast('⚔ The ARENA opens soon'); }, win: () => GO.arena(),
  summon: () => { shut(); openShop('SUMMON'); }, lvl: () => { shut(); openHeroes(); },
  boss: () => { shut(); toast('⚔ Keep fighting in the stages: a boss comes every 5 waves'); }, kill: () => { shut(); toast('⚔ Every monster in the stages counts'); }, play: () => { shut(); toast('⏳ The minutes count while you fight in the stages'); },
};
function draw() {
  badge(); if (!shown()) return; const body = $('dyBody'), s = st, out = mode() === 'out';
  if (!s) { body.innerHTML = '<div class="dyS" style="margin:180px auto">LOADING...</div>'; return; }
  const B = (t, c, on, f, w = '') => { const b = el(`<button class="btn ol${on ? '' : ' dim'}" style="background:${c};${w}">${t}</button>`); b.onclick = () => (on ? f() : sfx('no')); return b; };
  // left: the seven days
  const L = el('<div class="dyPane dyL"></div>'), run = s.streak, slot = s.slot;
  L.innerHTML = `<div style="margin-top:4px">${icon('flame', 'margin:-6px 4px -4px 0')}<span class="dyH ol">LOGIN STREAK</span></div><div class="dyS ol" style="color:${run ? '#fff' : ''}">${run ? run + (run > 1 ? ' DAYS IN A ROW' : ' DAY IN A ROW') : 'COME BACK EVERY DAY'}</div>${s.best > 1 ? '<div class="dyNote ol" style="margin:0">BEST ' + s.best + '</div>' : ''}`;
  const D = el('<div class="dyDays"></div>');
  for (let i = 0; i < 7; i++) { const got = i < slot || (i === slot && s.taken), now = i === slot && !s.taken, f = (got ? 2 : now ? 1 : 0) + (i === 6 ? 3 : 0);
    D.append(el(`<div class="dyDay ol${now ? ' on' : got ? '' : ' off'}">${pic('day', f, 30, 38)}<b>DAY ${i + 1}</b><u>+${s.pay.login[i]}</u></div>`)); }
  L.append(D);
  const ask = out ? B('CONNECT A WALLET', '#4a3fa6', false, () => {}, 'width:260px') : s.taken ? B('COME BACK TOMORROW', '#4a3fa6', false, () => {}, 'width:260px') : s.left > 0 ? B(s.left > 1 ? s.left + ' MISSIONS FIRST' : '1 MISSION FIRST', '#4a3fa6', false, () => {}, 'width:260px') : B('TAKE +' + s.pay.login[slot] + medal(), '#2f9a5a', !busy, () => claim('login'), 'width:260px');
  const w = el('<div style="margin-top:4px"></div>'); w.append(ask); L.append(w);
  L.append(el(`<div class="dyNote ol" style="margin-top:8px">${s.taken ? 'TOMORROW: +' + s.pay.login[(slot + 1) % 7] + ' MEDALS' : s.left > 0 ? 'TAKE ALL MISSIONS OF TODAY TO OPEN IT' : 'MISS A DAY AND IT STARTS AT DAY 1'}<br>MEDALS BUY THINGS IN THE ARENA SHOP</div>`));
  // right: the missions of today
  const R = el('<div class="dyR"></div>');
  R.append(el(`<div style="display:flex;justify-content:space-between;align-items:center;height:22px;padding:0 4px"><span class="dyH ol">TODAY'S MISSIONS</span><span class="dyS ol">NEW IN ${left()}</span></div>`));
  const row = (k, have, need, paid, w, go, label, done) => {
    const ok = have >= need, r = el(`<div class="dyRow ol${paid ? ' paid' : ok ? ' ready' : ''}" data-k="${k}"></div>`), k1 = Math.min(1, have / need);
    r.innerHTML = `${icon(k)}<div class="t"><div class="dyH ol">${label}</div><div class="dyBar">${k1 > 0 ? `<i class="${k1 >= 1 ? 'full' : ''}" style="width:calc((100% + 8px) * ${k1.toFixed(3)})"></i>` : ''}<span class="ol">${done}</span></div></div><div class="dyPay ol">+${w}${medal()}</div>`;
    r.append(paid ? el(`<div style="width:104px;text-align:center">${pic('check', 0, 14, 12, 'transform:scale(1.4)')}</div>`) : ok && !out ? B('TAKE', '#c98a28', !busy, () => claim(k)) : k === 'bonus' ? B('TAKE', '#c98a28', false, go) : B('GO', '#4a3fa6', true, go));
    return r;
  };
  for (const m of s.missions) R.append(row(m.k, m.have, m.need, m.paid, s.pay.mission, GO[m.k], SAY[m.k], m.k === 'play' ? Math.floor(m.have / 60) + '/' + m.need / 60 + ' MIN' : num(m.have) + '/' + num(m.need)));
  const n = s.missions.filter((m) => m.paid).length;
  R.append(row('bonus', n, 4, s.bonus, s.pay.bonus, () => sfx('no'), 'ALL 4 MISSIONS TAKEN', n + '/4'));
  if (out) R.append(el('<div class="dyNote ol">CONNECT A WALLET TO TAKE YOUR MEDALS. WHAT YOU DO NOW STILL COUNTS TODAY</div>'));
  body.replaceChildren(L, R);
}
/* ---------- taking a reward ---------- */
const NO = { taken: 'You took this already', missions: 'Take all missions of today first', 'not yet': 'Not done yet', 'no mission': 'That is not a mission of today' };
async function claim(w) {
  if (busy) return; busy = true; draw(); let r = null, why = '';
  try {
    if (mode() === 'local') r = localClaim(w);
    else if (mode() === 'server') { if (w !== 'login') { saveGame(); await cloudSettle(); } r = await PXCloud.dailyClaim(w); }
    else why = 'Connect a wallet first';
    if (r && !r.ok) why = NO[r.no] || 'The server said no';
  } catch (e) { console.warn('daily', e); why = '☁️ The server did not answer. Try again in a moment'; }
  busy = false; if (r?.state) take(r.state); else draw();
  if (why) { sfx('no'); return toast(why); }
  sfx('coin'); setTimeout(() => sfx('star'), 160); toast('+' + r.sum + ' ARENA MEDALS'); if (mode() === 'server') window.ArenaShop?.refresh(true); else window.ArenaShop?.redraw();
}

/* ---------- testing, in the DEV panel ---------- */
if ($('devBody')) { const dev = el('<div style="display:flex;gap:6px;margin:6px 10px 0"></div>'); for (const [t, f] of [['DAILY: ALL DONE', () => { const c = C(); Object.assign(c, { boss: 5, kill: 200, lvl: 3, play: 1800, sum: 1 }); saveGame(); }], ['DAILY: NEW DAY', () => { localStorage.removeItem(LKEY); S.eco.day = null; }]]) { const b = el(`<button class="btn ol" style="position:static;flex:1;height:34px;background:#2f9a5a">${t}</button>`); b.onclick = () => { f(); refresh(true); toast(t); }; dev.append(b); } $('devBody').before(dev); }

window.Daily = { open: () => btn.onclick(), refresh, get st() { return st; }, C, NEED, PAY };
refresh(true);
})();
