// PIXELORIA — FARM TIME: the stages use up time, the Arena gives it back.
//   The tank holds 24 hours. One hour of fighting in the stages uses one hour (x2 speed does not use it faster). Every Arena match
//   played to the end adds time: a win 2 hours, a loss 1 hour, never above 24. With nothing left the team finishes the wave and rests at the camp.
//   Since 2026-12-21 it also runs while the game is closed or the device sleeps, down to 0, with or without OFFLINE FARM. That time EARNS only with
//   OFFLINE FARM, which pays for all of its own days, also after the tank is empty. It stands still in the Arena and in the tutorial.
//   It starts when the player owns the 4 heroes the Arena asks for: before that nobody could earn time back.
// An account the developers gave farm time without a limit (S.eco.ftfree, index.html takeRoll) always has a full tank.
// The time is kept in the save (S.eco.ftime, milliseconds). Pictures: tools/farm-time-art.mjs (Pixelorama). Arena hooks: FARM() in look/arena.js.
(() => {
const H = 3600e3, MAX = 24 * H, MATCH = 4 * H, WIN = 2 * H, LOSS = 1 * H, NEED = 4, DIR = 'look/farm-art/', BACK = 15, E = () => S.eco;
const on = () => Object.keys(S.owned).length >= NEED; // the clock runs
const free = () => E().ftfree === true;
const left = () => { if (free()) return MAX; const v = E().ftime; return Number.isFinite(v) ? Math.max(0, Math.min(MAX, v)) : MAX; };
const out = () => on() && left() <= 0, resting = () => S.phase === 'rest';
const set = (v) => { E().ftime = Math.round(Math.max(0, Math.min(MAX, v))); };

/* ---------- the clock ---------- */
// awayCheck runs on every step of the game, drawn or in the background, right before ranAt (when the game last ran) moves on
const away0 = awayCheck;
window.awayCheck = () => { const d = Date.now() - ranAt; if (d >= 60e3) { const n = gone(d); away0(); note(n); return; } if (d > 0) step(d); away0(); }; // a longer gap: the device slept
function step(d) {
  if (resting()) { const go = !out(); S.heroes.forEach((h, i) => { h.hx = HOME[i][0] - (go ? 0 : BACK); }); if (go) { S.timer = 0; hud(); } return; } // time is back: the next step of the fight sends the wave in
  if (!on() || free() || S.paused) return;
  if (!Number.isFinite(E().ftime)) { set(MAX); fresh = true; }
  const a = left(); if (a <= 0) return; set(a - d);
  if (left() <= 0) { saveGame(); hud(); sfx('no'); tell('⏳ FARM TIME ends after this wave'); }
  else if (a > H && left() <= H) tell('⏳ 1 hour of FARM TIME left');
}
// time that passed without the game: it leaves the tank too. Gives back how much (nothing is saved here: ranAt has to move on first)
function gone(d) { if (!on() || free() || !(d > 0)) return 0; const a = left(); set(a - d); return a - left(); }
// ...and it is told in the report that greets the player
function note(ms) { const at = $('idleT').querySelector('.frows'); if (ms < 6e4 || !at || !$('mIdle').classList.contains('show')) return; at.append(el('<div class="fr"><span>FARM TIME</span><b class="r">-' + say(ms) + '</b></div>'), el('<div class="fr"><span>FARM TIME LEFT</span><b class="' + (left() > 0 ? 'g' : 'r') + '">' + (left() > 0 ? say(left()) : 'EMPTY') + '</b></div>')); }
const tell = (s) => { toast(s); const t = $('toast'); clearTimeout(t._t); t._t = setTimeout(() => (t.style.opacity = 0), 4500); }; // long enough to read
// no time, no new wave: the team goes to the camp instead
const spawn0 = spawnWave;
window.spawnWave = () => { if (out()) camp(); else spawn0(); };
function camp() { const w = worldOf(S.wave) - 1; if (w !== S.world) setWorld(w); S.enemies.forEach(dropFx); S.enemies = []; S.projs = []; S.heroes.forEach((h) => { h.ko = false; h.hp = h.maxhp; }); S.phase = 'rest'; S.timer = 1e9; hud(); }
// an Arena match played to the end. Gives back how much was added
function earn(win) { const a = left(); set(a + (win ? WIN : LOSS)); saveGame(); hud(); return left() - a; }

/* ---------- pictures ---------- */
const SH = { glass: [44, 56, 28], mini: [15, 17, 5], 'bar-s': [41, 4, 3], tag: [66, 22, 1], slot: [23, 14, 6], board: [236, 116, 2], strip: [302, 30, 1], badge: [30, 13, 2], camp: [60, 56, 6] }, PIC = {};
for (const n in SH) (PIC[n] = new Image()).src = DIR + 'f-' + n + '.png';
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
// frame f of a sheet at 2x. run = [frames, seconds] plays from f on, w = show only the first w pixels (game pixels)
const pic = (n, f = 0, css = '', run = null, w = SH[n][0], cls = '') => { const [W, h, c] = SH[n]; return `<i class="fmI ${run ? 'run ' : ''}${cls}" style="width:${w * 2}px;height:${h * 2}px;background-image:url(${DIR}f-${n}.png);background-size:${W * c * 2}px ${h * 2}px;background-position:-${f * W * 2}px 0;${run ? `--a:-${f * W * 2}px;--b:-${(f + run[0]) * W * 2}px;animation:fmRun ${run[1]}s steps(${run[0]}) infinite;` : ''}${css}"></i>`; };
const two = (n) => String(n).padStart(2, '0');
const say = (ms) => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? h + 'H ' + two(m) + 'M' : two(m) + 'M ' + two(s % 60) + 'S'; };
const lv = (ms) => Math.ceil(ms / MATCH - 1e-6), tone = (ms) => (ms > MATCH ? 0 : ms > H ? 1 : 2), full = (ms, w, gap) => { const q = ms / MATCH, n = Math.min(6, Math.floor(q)); return n * (w + gap) + Math.ceil((q - n) * w - 1e-6); };
// the six parts of 4 hours. from: what there was before, so the new ones shine
const parts = (ms, x, y, from = ms) => Array.from({ length: 6 }, (_, i) => { const k = Math.max(0, Math.min(1, ms / MATCH - i)), was = from / MATCH - i, at = `left:${x + i * 50}px;top:${y}px;`; return pic('slot', 0, at) + (k > 0 ? pic('slot', 1, at, null, Math.ceil(k * 23)) + (was < k && k === 1 ? pic('slot', 2, at, [4, .5]) : '') : ''); }).join('');
const glass = (ms, css) => pic('glass', lv(ms) * 4, css, ms > 0 ? [4, .5] : null);

const css = document.createElement('style');
css.textContent = `
@keyframes fmRun{from{background-position-x:var(--a)}to{background-position-x:var(--b)}}
.fmI{position:absolute;display:block;background-repeat:no-repeat;image-rendering:pixelated;pointer-events:none}
.fmT{position:absolute;white-space:nowrap;line-height:18px}.fmT.px{font-size:16px;line-height:20px}
#farmB{position:absolute;left:8px;right:8px;top:102px;height:30px;cursor:pointer;letter-spacing:-1px}#farmB:hover{filter:brightness(1.25)}#farmB.low .fmT.t{animation:fmLow 1s steps(1) infinite}@keyframes fmLow{50%{opacity:.35}}
#farmB .sg{position:absolute;top:20px;width:20px;height:6px;background:#2c2358}#farmB .sg i{display:block;height:6px;background:linear-gradient(var(--a) 50%,var(--b) 50%)}
.fmB{position:relative;width:472px;height:232px;text-align:left;background:url(${DIR}f-board.png) 0 0/944px 232px;image-rendering:pixelated}.fmB.red{background-position-x:-472px}
.fmB .btn{position:absolute;top:174px;height:46px}.fmB .x{left:auto;right:8px;top:8px;height:36px}
#farmS{position:absolute;left:478px;top:146px;display:none}#farmS.show{display:block;animation:lkUp .2s steps(5)}
#arenaB>.fmI{left:-8px;top:-12px;z-index:2}`;
document.head.append(css);

/* ---------- the HUD: the floor of the ARENA panel, the camp sign, the tag on the ARENA ---------- */
const btn = el('<div id="farmB" class="ol" title="FARM TIME"></div>'), sign = el('<div id="farmS"></div>'), box = el('<div id="mFarm" class="modal"></div>');
$('arenaB').append(btn); $('menu').before(sign); $('mStage').after(box); btn.onclick = (e) => { e.stopPropagation(); sfx('tap'); info(); };
let drawn = '', fresh = false;
function hud() {
  const ms = left(), run = on(), key = [say(ms), run, resting(), S.paused, box.classList.contains('show')].join();
  if (key === drawn) return; drawn = key; const t = run ? tone(ms) : 0;
  btn.className = 'ol' + (run && t === 2 && ms > 0 ? ' low' : '');
  btn.innerHTML = `<div class="fmT" style="left:4px;top:0;color:#cfc8ff">FARM</div><div class="fmT t" style="right:4px;top:0;color:${['#ffffff', '#ffd84a', '#ff9aa8'][t]}">${ms > 0 ? say(ms) : 'EMPTY'}</div>` + Array.from({ length: 6 }, (_, i) => `<div class="sg" style="left:${3 + i * 22}px"><i style="width:${2 * Math.ceil(Math.max(0, Math.min(1, ms / MATCH - i)) * 10)}px;--a:${['#8cf07a', '#ffe27a', '#ff9aa8'][t]};--b:${['#3fae4e', '#d8921e', '#d8324e'][t]}"></i></div>`).join(''); // six parts of 4 hours: one Arena match fills one
  const a = $('arenaB'); a?.querySelector(':scope>.fmI')?.remove(); if (a && run && ms <= MATCH) a.append(el(pic('badge', 0, '', [2, .8])));
  const show = resting(); if (show && !sign.classList.contains('show')) board(sign, true); sign.classList.toggle('show', show);
  if (box.classList.contains('show')) board(box);
}
// the board: the sign at the camp, or the window behind the plate
function board(at, rest) {
  const ms = left(), run = on(), b = el(`<div class="fmB ol${out() ? ' red' : ''}"></div>`), T = (x, y, t, c = '#fff', k = '') => `<div class="fmT ${k}" style="left:${x}px;top:${y}px;color:${c}">${t}</div>`;
  b.innerHTML = glass(ms, 'left:30px;top:38px') + T(144, 22, out() ? 'OUT OF FARM TIME' : 'FARM TIME', out() ? '#ff9aa8' : '#ffd84a', 'px') + T(144, 62, out() ? 'YOUR TEAM RESTS AT THE CAMP' : run ? '<b style="color:#fff">' + say(ms) + '</b> OF 24 HOURS LEFT' : 'STARTS WITH 4 HEROES (' + Object.keys(S.owned).length + '/4)', '#cfc8ff') + parts(ms, 144, 88) +
    T(144, 124, 'ARENA WIN <span style="color:#8cf07a">+2 HOURS</span> · LOSS <span style="color:#8cf07a">+1</span>') + T(144, 144, out() ? 'WIN OR LOSE, IT COUNTS' : run ? 'WIN OR LOSE. 24 IS THE MOST' : 'UNTIL THEN, FARM FREELY', '#b8b0dc');
  const B = (t, x, w, c, f) => { const q = el(ic(`<button class="btn ol" style="left:${x}px;width:${w}px;background:${c}">${t}</button>`)); q.onclick = f; b.append(q); return q; }, shut = () => { box.classList.remove('show'); hud(); };
  if (run) B('⚔ GO TO THE ARENA', 18, rest ? 436 : 300, '#c8562e', () => { shut(); $('mStage').classList.remove('show'); ArenaDraft.open(); }).dataset.a = 'arena'; else B('SUMMON HEROES', 18, 300, '#7d4fe6', () => { shut(); openShop('SUMMON'); });
  if (!rest) B('OK', 326, 128, '#4a3fa6', () => { sfx('tap'); shut(); }).dataset.a = 'ok';
  at.replaceChildren(b);
}
const info = () => { box.classList.add('show'); board(box); hud(); };
box.onclick = (e) => { if (e.target === box) { box.classList.remove('show'); hud(); } };
// the first time the clock runs, the rule is shown once: after the fight, never over another window
const calm = () => !window.Pioneer?.coming && !window.Packs?.coming && !S.paused && S.tut && !TV.on && !SUMC.on && !ArenaDraft.A.on && !document.querySelector('.modal.show') && $('toast').style.opacity !== '1';
setInterval(() => { hud(); if (fresh && calm()) { fresh = false; info(); sfx('star'); } }, 250);

// the camp fire stands in the middle of the team
const render0 = render;
window.render = () => { render0(); const i = PIC.camp; if (resting() && i.naturalWidth) ctx.drawImage(i, Math.floor(performance.now() / 110) % 6 * 60, 0, 60, 56, 103 - BACK, 164, 60, 56); };

/* ---------- in the Arena ---------- */
// on the team screen, beside FIGHT!
function team(ui) { const ms = left(); ui.append(el(`<div class="ol" id="arFarm" style="position:absolute;left:212px;top:484px;width:132px;height:44px">${pic('tag', 0, 'left:0;top:0')}${pic('mini', ms > 0 ? 0 : 4, 'left:6px;top:5px')}<div class="fmT" style="left:40px;top:5px;color:#8cf07a">+4 HRS</div>${pic('bar-s', tone(ms), 'left:40px;top:26px', null, full(ms, 6, 1))}</div>`)); }
// on the result screen: the hours this match gave
function result({ P, M }) {
  if (!M.farm) { const was = left(); M.farm = { was, win: M.s.win === 0, got: M.quit || !on() ? 0 : earn(M.s.win === 0) }; }
  const { was, got, win } = M.farm, w = el(`<div id="arHours" class="ol" style="position:absolute;left:200px;top:302px;width:604px;height:60px"></div>`); P.append(w);
  const draw = (ms, end) => { const t = M.quit ? ['NO HOURS', 'YOU GAVE UP'] : got >= 6e4 ? [got >= (win ? WIN : LOSS) - 1000 ? (win ? '+2 HOURS' : '+1 HOUR') : '+' + say(got), end && ms >= MAX ? 'FULL TANK' : 'FARM TIME'] : ['FULL TANK', '24 HOURS'];
    w.innerHTML = pic('strip', 0, 'left:0;top:0') + pic('mini', ms > 0 ? 0 : 4, 'left:10px;top:13px', [4, .5]) + `<div class="fmT${t[0].length < 9 ? ' px' : ''}" style="left:56px;top:11px;color:${M.quit ? '#ff9aa8' : '#8cf07a'}">${t[0]}</div><div class="fmT" style="left:56px;top:34px;color:#b8b0dc">${t[1]}</div>` + parts(ms, 198, 16, end ? was : ms) + `<div class="fmT" style="right:14px;top:21px;color:#fff">${say(ms)}</div>`; };
  let k = 0; const go = () => { if (!w.isConnected) return; k = Math.min(1, k + .06); draw(was + got * k, k === 1); if (k < 1) { if (k * 16 % 3 < 1) sfx('coin'); setTimeout(go, 50); } else if (got) sfx('star'); }; draw(was); if (got) setTimeout(go, 700); else draw(was, true);
}

/* ---------- testing, in the DEV panel ---------- */
const dev = el('<div style="display:flex;gap:6px;margin:6px 10px 0"></div>'); for (const [t, v] of [['FARM FULL', MAX], ['1 MINUTE', 60e3], ['EMPTY', 0]]) { const b = el(`<button class="btn ol" style="position:static;flex:1;height:34px;background:#2f9a5a">${t}</button>`); b.onclick = () => { if (!on()) return toast('FARM TIME starts with 4 heroes: use UNLOCK ALL first'); set(v); saveGame(); hud(); toast('DEV farm time: ' + say(left())); }; dev.append(b); }
$('devBody').before(dev);

window.FarmTime = { left, set, on, out, earn, team, result, info, hud, MAX, MATCH, WIN, LOSS };
// the time since the last visit (lastAt: when this save last ran). A save from before this rule starts now: the time before it is not taken
const since = E().foff && lastAt ? gone(Date.now() - lastAt) : 0; E().foff = 1;
if (since) addEventListener('DOMContentLoaded', () => note(since)); // after the report itself (idleRewards in index.html)
if (out()) camp(); // the game was opened with no time left
hud();
})();
