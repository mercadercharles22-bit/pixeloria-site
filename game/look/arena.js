// PIXELORIA — Arena PRACTICE MATCH (beta). serve.mjs loads it on this PC; publish/add-look.mjs puts it on the website.
// The rules are in arena-rules.js. This file is the screens: team pick, the fight, the result. It never touches the player's save.
// SHOP() is the Arena Shop with the Medals (look/arena-shop.js). Without that file the Arena still works and pays nothing.
// FARM() is the farm time (look/farm-time.js): every match played to the end gives farming time in the stages: a win 2 hours, a loss 1 hour.
// All pictures are in look/art/, drawn by tools/arena-hero-art.mjs, arena-bg-art.mjs and arena-ui-art.mjs and baked by Pixelorama.
(() => {
const R = ArenaRules, K = Object.keys(R.HEROES), DIR = 'look/art/', SHOP = () => window.ArenaShop, FARM = () => window.FarmTime;
/* ---------- pictures ---------- */
const CW = 144, CH = 112, OX = 58, OY = 101; // one hero frame; the feet stand on (OX, OY)
const CLIP = { idle: [0, 6, 8, 1], run: [6, 6, 15, 1], windup: [12, 2, 16], strike: [14, 3, 18], recover: [17, 1, 1], cast: [18, 2, 10], hold: [20, 2, 9, 1], release: [22, 1, 1], guard: [23, 1, 1], hurt: [24, 2, 8], ko: [26, 4, 9], win: [30, 4, 6, 1] }; // first frame, how many, per second, loops
const ORDER = ['ren', 'mika', 'taro', 'kai', 'yuki', 'kuro', 'goro', 'aka', 'sora', 'rin', 'hikari', 'ryu'], ELS = ['fire', 'water', 'wind', 'light', 'dark'], RARS = ['R', 'E', 'L', 'M'];
const MINI = { hp: 0, atk: 1, spd: 2, en: 3, dice: 4, swap: 5, ai: 6, flag: 7, x: 8, clock: 9, crown: 10, lock: 11, crit: 12 }, WEAP = { sword: 0, scythe: 1, fist: 2, bow: 3, staff: 4 };
const SHEET = { skills: [32, 32, 12], acts: [32, 32, 6], faces: [32, 32, 12], heads: [24, 24, 12], elem: [13, 13, 5], mini: [13, 13, 13], status: [11, 11, 4], plate: [50, 16, 3], ring: [64, 24, 10], mark: [17, 16, 8], num: [8, 12, 72], queue: [250, 42, 1], cell: [28, 28, 2], round: [84, 33, 1], deck: [480, 60, 1], gem: [9, 11, 3],
  'card-a': [94, 44, 3], 'card-s': [160, 44, 3], 'card-g': [94, 44, 3], head: [480, 24, 1], roster: [244, 98, 1], detail: [228, 98, 1], frame: [38, 44, 6], stage: [76, 88, 5], result: [408, 186, 1], words: [256, 44, 7], cut: [480, 76, 5], vs: [300, 270, 2], hcard: [340, 200, 1], grow: [15, 15, 3], pip: [13, 13, 6], look: [15, 15, 1] };
const IMG = {}; let ready = null;
// decode() can stay silent in a window that is not being painted: a picture that has arrived counts after half a second anyway
const load = () => (ready ??= Promise.all([...K.map((k) => 'a-' + k), ...['sky', 'cloud', 'stage', 'crowd', 'banner-a', 'banner-b', 'flame', 'petal'].map((n) => 'ar-' + n), ...Object.keys(SHEET).map((n) => 'u-' + n), ...['green', 'violet', 'blue', 'orange', 'grey', 'gold'].flatMap((n) => ['u-b-' + n, 'u-b-' + n + '-dn']), 'u-ribbon'].map((n) => { const i = IMG[n] = new Image(); i.src = DIR + n + '.png'; return Promise.race([i.decode(), new Promise((r) => { i.onload = () => setTimeout(r, 500); })]).catch(() => console.warn('Arena picture missing: ' + n)); })));
// a picture from a sheet as an inline block, shown at 2x
const pic = (n, f = 0, css = '') => { const [w, h, c] = SHEET[n]; return `<i class="pic" style="width:${w * 2}px;height:${h * 2}px;background:url(${DIR}u-${n}.png) -${f * w * 2}px 0/${c * w * 2}px ${h * 2}px no-repeat;${css}"></i>`; };
const mi = (n) => pic('mini', MINI[n], 'vertical-align:middle;margin:-8px 2px -6px'), ei = (e) => pic('elem', ELS.indexOf(e), 'vertical-align:middle;margin:-8px 2px -6px');

const css = document.createElement('style');
css.textContent = `
#ar{position:absolute;inset:0;z-index:25;display:none;background:#0c0620;overflow:hidden}#ar.show{display:block}
#ar canvas.sc{position:absolute;inset:0;width:960px;height:540px}#ar .pic{display:inline-block;flex:none;font-style:normal}#ar .hud{transition:opacity .15s steps(3)}#ar .hud.hide{opacity:0;pointer-events:none}
#ar .at{position:absolute;white-space:nowrap}#ar .p8{font-family:'Press Start 2P',monospace;font-size:8px;line-height:12px}#ar .p16{font-family:'Press Start 2P',monospace;font-size:16px;line-height:20px}
#ar .ub{position:absolute;box-sizing:border-box;border:14px solid transparent;border-image:var(--u) 7 fill/14px stretch;background:none;color:#fff;font-size:16px;line-height:18px;padding:0 0 4px;white-space:nowrap;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px}
#ar .ub>*{margin-left:-6px;margin-right:-6px;pointer-events:none}#ar .ub:hover{filter:brightness(1.12)}#ar .ub:active,#ar .ub.on{border-image-source:var(--d);padding:2px 0 0}#ar .ub[disabled]{filter:grayscale(.9) brightness(.6);cursor:default}
#ar .hcard{position:absolute;width:76px;height:88px;cursor:pointer}#ar .hcard .pic{position:absolute}#ar .hcard .n{position:absolute;left:2px;right:2px;top:71px;text-align:center;line-height:14px;font-size:16px;letter-spacing:-1px}
#ar .hcard:hover{filter:brightness(1.12)}#ar .hcard.in .f{filter:brightness(.42)}#ar .hcard.no .f{filter:grayscale(1) brightness(.38)}#ar .hcard.no .n{color:#8f88b8}#ar .hcard .ok{position:absolute;left:0;right:0;top:26px;text-align:center;color:#7dff8a}
#ar .hcard.sel{z-index:1}#ar .hcard.sel .s{animation:arSel .5s steps(1) infinite}@keyframes arSel{50%{background-position:-380px 0}}
#ar .bar{position:absolute;height:10px;background:#5fe36a;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),inset 0 -2px 0 rgba(0,0,0,.25)}
#arD{position:absolute;left:50%;top:78px;transform:translateX(-50%);height:36px;box-sizing:border-box;border:0 solid transparent;border-width:0 16px;border-image:url(${DIR}u-ribbon.png) 0 8 fill/0 16px stretch;line-height:34px;padding:0 10px;white-space:nowrap;pointer-events:none;display:none}
#arBar{position:absolute;left:0;bottom:0;width:960px;height:120px;background:url(${DIR}u-deck.png) 0 0/960px 120px}#arBar.off .act{filter:brightness(.5) saturate(.7);pointer-events:none}
#arBar .act{position:absolute;top:26px;height:88px;cursor:pointer}#arBar .act:hover{filter:brightness(1.12)}#arBar .act:active{top:28px}#arBar .act.no{cursor:default}#arBar .act .ico{position:absolute;left:12px;top:12px}#arBar .act.no .ico{filter:grayscale(1) brightness(.6)}
#arBar .act b{position:absolute;left:88px;top:12px;font-weight:normal;line-height:20px;white-space:nowrap}#arBar .act span{position:absolute;left:88px;line-height:20px;white-space:nowrap}
#arT{position:absolute;left:244px;top:6px;height:4px;width:0;background:#7dff8a}
#arEnd{position:absolute;inset:0;background:rgba(10,4,22,.62);display:none}#arEnd.show{display:block}
#arCard{position:absolute;inset:0;background:rgba(10,4,22,.6);z-index:3}#arCard .more{position:absolute;left:142px;top:462px;width:676px;height:40px;box-sizing:border-box;background:#1d1440;border:2px solid #e0a83a;box-shadow:0 0 0 2px #0e0716}
#arHow{position:absolute;inset:0;background:rgba(10,4,22,.7);display:none;z-index:3}#arHow.show{display:block}
#ar .row{position:absolute;left:200px;width:600px;height:28px;line-height:28px}#ar .row span{position:absolute;white-space:nowrap}
#ar canvas,#ar .hcard{touch-action:none}#arCard .box{position:absolute;left:140px;top:50px;width:680px;height:400px;animation:arIn .2s steps(5) both}#arCard .box .lv{position:absolute;left:330px;top:60px;height:16px;background:#4fd35c;box-shadow:inset 0 4px 0 #9dff9a,inset 0 -4px 0 #1f7a4a}#ar .up{animation:arPip .3s steps(4) both}@keyframes arPip{from{opacity:0;transform:translateY(-10px)}}
#ar .fade{animation:arIn .25s steps(5) both}@keyframes arIn{from{opacity:0;transform:translateY(12px)}}`;
document.head.append(css);
const root = document.createElement('div'); root.id = 'ar'; root.className = 'ol'; $('game').append(root);
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const A = { on: false, team: [null, null, null, null], foe: [], level: 1, focus: 'ryu', pick: -1, speed: 1, auto: false, raf: 0, M: null };
try {
  const d = JSON.parse(localStorage.getItem('pixeloria.arenadraft') || '{}');
  if (d.team?.length === 4 && d.team.every((k) => !k || R.HEROES[k])) A.team = d.team;
  if (d.level === 0) A.level = 0;   // the Arena has no 2x and no AUTO any more (2026-12-20): every match plays at 1x, by hand
} catch {}
const keep = () => { S.eco.ar = A.team.every(Boolean) ? [...A.team] : S.eco.ar; try { localStorage.setItem('pixeloria.arenadraft', JSON.stringify({ team: A.team, level: A.level, speed: A.speed })); } catch {} };
const shuffle = (a) => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// a sensible order: the toughest melee heroes block, the shooters stay behind
const line = (t) => [...t].sort((x, y) => R.HEROES[x].far - R.HEROES[y].far || R.HEROES[y].hp - R.HEROES[x].hp);
// how far the player has grown a hero; a hero that is not owned yet plays at LV 1
const mine = (k) => (S.owned[k] ? { lv: S.owned[k], st: S.stars[k] || 0, asc: S.eco.asc[k] || 0 } : { lv: 1, st: 0, asc: 0 });
// only heroes the player owns may fight, and the Arena opens with 4 of them
const NEED = 4, have = () => K.filter((k) => S.owned[k]), allIn = () => A.team.every(Boolean);
const growOf = (t, w) => Object.fromEntries(t.filter(Boolean).map((k) => [k, w || mine(k)]));
// the computer's team gets the level that makes it as strong as yours
// Who stands on the other side: another player's team (A.riv), which the computer plays for them, since they need not be online.
// Their heroes fight with their own levels, stars and ascends. Is that team more than 12% stronger or weaker than yours, all four get
// the one level that makes it even (A.fm.even), so a small beta still gives fair matches. Without players (no connection) it is a TRAINING TEAM.
const rivals = { list: [], state: '', at: 0, seen: [], look: 0 }, CLOSE = .12;
const matchFoe = () => { const t = A.team.filter(Boolean), l = t.length ? t : have(); const g = growOf(l), my = R.teamMight(l, g); if (A.riv) { const w = A.riv.w, d = R.teamMight(A.foe, w) / my - 1; if (Math.abs(d) <= CLOSE) { const n = A.foe.length; return (A.fm = { g: w, lv: Math.round(A.foe.reduce((a, k) => a + w[k].lv, 0) / n), off: 0 }); } } const st = Math.round(l.reduce((a, k) => a + g[k].st, 0) / l.length); const q = R.matchTo(A.foe, my, st); return (A.fm = { g: growOf(A.foe, q.w), lv: q.w.lv, off: q.off, even: !!A.riv }); };
const usable = (r) => r && Array.isArray(r.team) && r.team.length === NEED && new Set(r.team).size === NEED && r.team.every((k) => R.HEROES[k] && r.w?.[k]);
// Everyone takes a turn (no rematch): the next player is always from the half of the list you have not fought for the longest time (never
// comes first). Giving up counts as fought. Kept on this PC, so leaving the Arena or loading the game again changes nothing. Only one player on the list: a TRAINING TEAM comes in between.
let fought = []; try { const f = JSON.parse(localStorage.getItem('pixeloria.arenafought') || '[]'); if (Array.isArray(f)) fought = f.filter((n) => typeof n === 'string').slice(-60); } catch {}
const met = () => { const n = A.riv ? A.riv.name : ''; A.done = true; fought = [...fought.filter((q) => q !== n), n].slice(-60); try { localStorage.setItem('pixeloria.arenafought', JSON.stringify(fought)); } catch {} }; // '' = a training team
const waiting = () => { const L = rivals.list, at = (q) => fought.lastIndexOf(q.name); if (L.length === 1) return at(L[0]) >= 0 && at(L[0]) === fought.length - 1 ? [] : L; return [...L].sort((a, b) => at(a) - at(b)).slice(0, Math.ceil(L.length / 2)); };
const newFoe = () => { A.done = false; const L = waiting(); if (!L.length) return training(); let r = L.filter((q) => !rivals.seen.includes(q.name)); if (!r.length) { rivals.seen = L.length > 1 && A.riv ? [A.riv.name] : []; r = L.filter((q) => !rivals.seen.includes(q.name)); }
  A.riv = r[Math.floor(Math.random() * Math.min(4, r.length))]; rivals.seen.push(A.riv.name); A.foe = A.riv.chosen ? [...A.riv.team] : line(A.riv.team); matchFoe(); };
// ask the server for players about as strong as you: when the Arena opens, and again after 5 minutes
async function findPlayers() {
  const on = SHOP()?.mode(); if (on === 'local') { if (!rivals.list.length) { rivals.list = samples(); rivals.state = 'ok'; A.riv = null; newFoe(); } return; }
  if (on !== 'server') { rivals.state = 'off'; return; } if (rivals.look || Date.now() - rivals.at < 3e5) return; rivals.look = 1; if (!rivals.list.length) rivals.state = 'look';
  try { const t = A.team.filter((k) => k && S.owned[k]), l = t.length ? t : have(), L = await Promise.race([PXCloud.arenaRivals(R.teamMight(l, growOf(l))), new Promise((_, no) => setTimeout(no, 12000, new Error('no answer')))]);
    rivals.list = (L || []).filter(usable); rivals.state = rivals.list.length ? 'ok' : 'none'; rivals.at = Date.now(); }
  catch (e) { console.warn('arena players', e); if (!rivals.list.length) rivals.state = 'off'; rivals.at = Date.now() - 27e4; /* again in 30 seconds */ }
  rivals.look = 0; if (A.on && !A.M && cv?.isConnected) { if (!A.riv && rivals.list.length) newFoe(); if (!$('arShop') && !$('arCard') && !$('arHow')?.classList.contains('show')) pick(); }
}
// on this PC there is no server: three made-up players, named TEST, to see how it looks
const samples = () => [['TEST_1', 3, { frame: 'laurel', title: 'dragon' }], ['TEST_2', 0, {}], ['TEST_3', -4, { frame: 'frost', skin: { ren: true, kuro: true, ryu: true } }]].map(([name, d, o]) => { const t = shuffle(K).slice(0, NEED), m = have(), lv = Math.round(m.reduce((a, k) => a + mine(k).lv, 0) / m.length); return { name, team: t, w: Object.fromEntries(t.map((k, i) => [k, { lv: Math.max(1, Math.min(100, lv + d + i)), st: i % 3, asc: Math.ceil(Math.max(1, lv + d + i) / 20) - 1 }])), skin: {}, ...o }; });
const training = () => { A.riv = null; let best = null; for (let i = 0; i < 24; i++) { A.foe = line(shuffle(K).slice(0, NEED)); const m = matchFoe(); if (!best || m.off < best.off - 1e-9) best = { off: m.off, foe: A.foe }; if (m.off <= .05) break; } A.foe = best.foe; matchFoe(); };
const fairFoe = () => { A.team = A.team.map((k) => (k && S.owned[k] ? k : null)); if (A.foe.length !== NEED || A.done) newFoe(); else if (matchFoe().off > .07 && allIn() && !A.riv) newFoe(); };
const foeName = () => (A.riv ? A.riv.name : 'TRAINING TEAM');
const fill = (t) => { const l = line(t); return [0, 1, 2, 3].map((i) => l[i] || null); };
const say = (s) => { $('toast').style.zIndex = 40; toast(s); };
const button = (x, y, w, h, t, col, fn, into = ui) => { const b = el(`<button class="ub ol" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;--u:url(${DIR}u-b-${col}.png);--d:url(${DIR}u-b-${col}-dn.png)">${t}</button>`); b.onclick = fn; into.append(b); return b; };
const label = (x, y, t, c = '#fff', cls = '', into = ui) => { const e = el(`<div class="at ${cls}" style="left:${x}px;top:${y}px;color:${c}">${t}</div>`); into.append(e); return e; };
// short skill texts that fit the small panels
const SAY = { ryu: 'Hits every enemy hard', kuro: 'Any one enemy. +50% if below half HP', yuki: 'Hits all and freezes your target', hikari: 'Heals your whole team by 28% HP', mika: 'Hits all and takes 1 energy from each', sora: 'Hits all and delays their next turns', rin: "Hits all. Your target can't use its skill", ren: 'Cuts the whole front row', taro: 'Front row. Your target loses a turn', kai: 'Arrows hit every enemy', goro: 'Front row. Your target goes last in line', aka: 'One enemy burns for its next 2 turns' };
const REACH = { all: 'ALL ENEMIES', front: 'FRONT ROW', one: 'ONE ENEMY', team: 'YOUR TEAM' };

/* ---------- the stage ---------- */
let cv, g, ui;
const spr = (n, f, x, y) => { const [w, h] = SHEET[n], i = IMG['u-' + n]; if (i?.naturalWidth) g.drawImage(i, f * w, 0, w, h, Math.round(x), Math.round(y), w, h); };
const TINT = { white: ['#ffffff', 1], ice: ['#8fdcff', .55], dim: ['#140a2c', .52], dark: ['#140a2c', .8] }, cache = {};
// one frame of a hero, plain or tinted
function tinted(k, f, t, i) { const id = i.src + f + t; if (cache[id]) return cache[id]; const c = document.createElement('canvas'); c.width = CW; c.height = CH; const q = c.getContext('2d'), [col, a] = TINT[t]; q.drawImage(i, f * CW, 0, CW, CH, 0, 0, CW, CH); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = a; q.fillStyle = col; q.fillRect(0, 0, CW, CH); return (cache[id] = c); }
function hero(k, f, x, y, flip, tint, z = 1, to = g, foe = flip) { const i = (foe ? SHOP()?.foeSkin(k, A.riv?.skin) : SHOP()?.skin(k)) || IMG['a-' + k]; if (!i?.naturalWidth) return; to.save(); to.translate(Math.round(x), Math.round(y)); to.scale(flip ? -z : z, z); if (tint) to.drawImage(tinted(k, f, tint, i), -OX, -OY); else to.drawImage(i, f * CW, 0, CW, CH, -OX, -OY, CW, CH); to.restore(); }
const frameOf = (a, t) => { const [s, n, fps, loop] = CLIP[a], i = Math.floor(Math.max(0, t) * fps); return s + (loop ? i % n : Math.min(n - 1, i)); };
function txt(s, x, y, col, size = 8, al = 'center') { if (typeof LOOK !== 'undefined' && LOOK.word(g, s, x, y, col, size, al)) return; g.font = size + 'px "Press Start 2P", monospace'; g.textAlign = al; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = '#0e0716'; x = Math.round(x); y = Math.round(y); g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
const petals = Array.from({ length: 16 }, (_, i) => ({ x: (i * 137) % 480, y: (i * 71) % 230, v: 9 + (i * 5) % 9, p: i }));
function stage(t, cheer = 0) {
  g.drawImage(IMG['ar-sky'], 0, 0); const cx = Math.floor(t * 4) % 480; for (const x of [-480 - cx, -cx, 480 - cx, 960 - cx]) g.drawImage(IMG['ar-cloud'], x || .01, 8);
  g.drawImage(IMG['ar-stage'], 0, 0); g.drawImage(IMG['ar-crowd'], Math.floor(t * (cheer ? 11 : 4)) % 4 * 480, 0, 480, 62, 0, 52 - (cheer && Math.floor(t * 11) % 2), 480, 62);
  const w = Math.floor(t * 7); for (const [n, x] of [['a', 108], ['b', 342]]) g.drawImage(IMG['ar-banner-' + n], (w + (n === 'b' ? 3 : 0)) % 6 * 30, 0, 30, 74, x, 46, 30, 74);
  g.globalCompositeOperation = 'lighter'; for (const x of [34, 446]) { const a = .05 + .025 * Math.sin(t * 9 + x) + .015 * Math.sin(t * 23); g.globalAlpha = Math.max(0, a); g.fillStyle = '#ff9a4a'; for (const r of [16, 27, 40]) { g.beginPath(); g.arc(x, 86, r, 0, 7); g.fill(); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const x of [34, 446]) g.drawImage(IMG['ar-flame'], (Math.floor(t * 11) + (x > 99 ? 4 : 0)) % 8 * 22, 0, 22, 34, x - 11, 63, 22, 34);
}
function drift(t) { for (const p of petals) { const x = ((p.x - t * p.v * 1.5 + Math.sin(t * 1.3 + p.p) * 9) % (500 + 2 * VIEW.E) + 500 + 2 * VIEW.E) % (500 + 2 * VIEW.E) - 10 - VIEW.E, y = (p.y + t * p.v) % 240 - 6; g.drawImage(IMG['ar-petal'], (Math.floor(t * 5) + p.p) % 4 * 6, 0, 6, 5, Math.round(x), Math.round(y), 6, 5); } }
// one picture loop for every screen
function play(drawer) { cancelAnimationFrame(A.raf); let last = performance.now(); A.view = drawer; const loop = (now) => { if (!A.on || A.view !== drawer) return; A.raf = requestAnimationFrame(loop); const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; try { drawer(dt); } catch (e) { console.error(e); } }; A.raf = requestAnimationFrame(loop); }
const face = (n, k, css, foe) => SHOP()?.face(n, k, css, foe ? A.riv?.skin || {} : null) || pic(n, ORDER.indexOf(k), css); // a face, in the skin the player's hero wears
function screen() { root.innerHTML = ''; cv = el('<canvas class="sc" width="480" height="270"></canvas>'); ui = el('<div></div>'); root.append(cv, ui); g = wide(cv.getContext('2d')); }

/* ---------- 1. team pick ---------- */
const SX = [192, 140, 88, 36], FEET = 207; // where the four stand: slot 0 is nearest the middle
let T0 = 0;
function tapHero(k) {
  A.focus = k; A.fside = 0; A.demo = T0; A.pick = -1; const i = A.team.indexOf(k);
  if (!S.owned[k]) { sfx('no'); say("You don't have " + HEROES[k].name + ' yet. Summon it to use it here'); return pick(); }
  if (i >= 0) A.team[i] = null;
  else { const s = (R.HEROES[k].far ? [2, 3, 0, 1] : [0, 1, 2, 3]).find((x) => !A.team[x]); if (s === undefined) say('Your team is full: tap one of its heroes in the list to take it out'); else { A.team[s] = k; sfx('tap'); } }
  keep(); pick();
}
function tapSlot(i) {
  const k = A.team[i];
  if (A.pick >= 0 && A.pick !== i) { [A.team[A.pick], A.team[i]] = [A.team[i], A.team[A.pick]]; A.pick = -1; sfx('tap'); }
  else if (A.pick === i) { A.team[i] = null; A.pick = -1; }
  else if (k) { A.pick = i; A.focus = k; A.fside = 0; A.demo = T0; sfx('tap'); }
  keep(); pick();
}
function setup() {
  A.M = null; A.ci = null; fairFoe(); if (!A.team.some(Boolean)) A.team = fill(S.team.filter((k) => S.owned[k])); if (!S.owned[A.focus]) { A.focus = A.team.find(Boolean) || have()[0]; A.fside = 0; } screen(); A.demo = T0;
  cv.onclick = (e) => { const [x, y] = VIEW.at(e, cv); if (y < 126 || y > 234) return; const i = SX.findIndex((s) => Math.abs(s - (x > 240 ? 480 - x : x)) < 26); if (i < 0) return; if (x < 240) tapSlot(i); else if (A.foe[i]) { A.focus = A.foe[i]; A.fside = 1; A.demo = T0; A.pick = -1; pick(); } };
  // hold a hero on the stage: its whole card
  held(cv, (e) => { const [x, y] = VIEW.at(e, cv), i = SX.findIndex((s) => Math.abs(s - (x > 240 ? 480 - x : x)) < 26), side = x > 240 ? 1 : 0, k = (side ? A.foe : A.team)[i]; if (y < 126 || y > 234 || !k) return false; info(k, side); });
  pick(); play(lineup);
}
// the panels over the picture; drawn again after every tap
// name, element, stats and skill of one hero on the detail panel D
function sheet(D, k, gw, q, top, foeSide) {
  const h = R.HEROES[k], d = HEROES[k], weak = Object.keys(R.BEATS).find((e) => R.BEATS[e] === h.elem);
  label(176, 12, d.name, RAR[d.rar].c, 'p16', D); label(176, 34, ei(h.elem) + ELEM[h.elem].n + ' · ' + (h.far ? 'RANGED' : 'MELEE'), '#d6d2e8', '', D);
  const be = label(0, 10, 'BEATS' + ei(R.BEATS[h.elem]), '#7dff8a', '', D), wk = label(0, 34, 'WEAK' + ei(weak), '#ff8a8a', '', D); for (const e of [be, wk]) { e.style.left = 'auto'; e.style.right = '12px'; }
  if (!foeSide && !S.owned[k]) label(18, 164, mi('lock') + 'LOCKED', '#ffd84a', '', D); else { label(18, 14, 'LV ' + gw.lv, foeSide ? '#ffb3b3' : '#ffd84a', '', D); D.append(el(`<div style="position:absolute;left:14px;top:134px;width:144px;height:50px;background:rgba(14,7,22,.72)"></div>`)); pips(D, gw, 21, 134, 26, 158); }
  [['hp', q.hp, top('hp'), q.hp < top('hp') * .25 && q.low ? '#ffb13b' : '#5fe36a'], ['atk', q.atk, top('atk'), '#ff9a4a']].forEach(([n, v, m, c], i) => { const y = 56 + i * 18; label(178, y + 1, mi(n) + ['HP', 'ATK'][i], '#d6d2e8', '', D).style.lineHeight = '14px'; D.append(el(`<div class="bar" style="left:254px;top:${y + 2}px;width:${Math.max(4, Math.round(v / m * 62) * 2)}px;background:${c}"></div>`)); label(388, y + 1, (v >= 1e4 ? (Math.floor(v / 100) / 10).toFixed(1) + 'K' : v.toLocaleString()), '#fff', '', D).style.lineHeight = '14px'; });
  for (const [x, n, t, c] of [[178, 'spd', 'SPD', h.spd], [312, 'crit', 'CRIT', h.crit + '%']]) label(x, 93, mi(n) + t + ' <span style="color:#fff">' + c + '</span>', '#d6d2e8', '', D).style.lineHeight = '14px';
  D.append(el(pic('skills', ORDER.indexOf(k), 'position:absolute;left:180px;top:118px'))); label(256, 114, h.sk.n, d.skill.c, '', D); const t = label(256, 133, SAY[k], '#d6d2e8', '', D); t.style.cssText += 'white-space:normal;width:190px;line-height:17px';
}
// five stars and five shards: lit for what the hero has
function pips(into, w, x, y, dx, y2, cls = '') { for (let i = 0; i < 5; i++) for (const [n, f, top] of [[w.st, 0, y], [w.asc, 3, y2]]) into.append(el(pic('pip', f + (i >= n ? 0 : n >= 5 ? 2 : 1), `position:absolute;left:${x + i * dx}px;top:${top}px;animation-delay:${i * .05}s`).replace('"pic"', `"pic ${i < n ? cls : ''}"`))); }
function pick() {
  fairFoe(); ui.innerHTML = ''; const put = (h) => { const e = el(h); ui.append(e); return e; };
  put(pic('head', 0, 'position:absolute;left:0;top:0').replace('"pic', '"wd pic')); label(20, 10, 'ARENA', '#ffd84a', 'p16'); if (rivals.state === 'look') label(118, 12, 'LOOKING FOR PLAYERS...', '#d6d2e8'); else { label(118, 12, 'VS', '#d6d2e8'); label(148, A.riv ? 10 : 12, foeName(), '#ff9aa8', A.riv && A.riv.name.length < 13 ? 'p16' : '').id = 'arFoe'; }
  button(736, 0, 158, 42, 'HOW TO PLAY', 'violet', () => $('arHow').classList.add('show')); button(900, 0, 54, 42, mi('x'), 'grey', close).id = 'arX'; SHOP()?.team(ui); FARM()?.team(ui);
  const ro = put(pic('roster', 0, 'position:absolute;left:8px;top:54px;display:block')); ro.id = 'arGrid';
  ORDER.forEach((k, i) => { const d = HEROES[k], on = A.team.includes(k), no = !S.owned[k], c = el(`<div class="hcard${on ? ' in' : ''}${no ? ' no' : ''}${A.focus === k ? ' sel' : ''}" data-k="${k}" style="left:${10 + i % 6 * 78}px;top:${8 + Math.floor(i / 6) * 91}px">${face('faces', k, 'left:6px;top:6px').replace('"pic"', '"pic f"')}${pic('frame', RARS.indexOf(d.rar), 'left:0;top:0')}${pic('elem', ELS.indexOf(d.elem), 'left:-2px;top:-2px')}<div class="n">${d.name}</div>${on ? '<div class="ok">TEAM</div>' : no ? '<div class="ok">' + mi('lock') + '</div>' : ''}${A.focus === k ? pic('frame', 4, 'left:0;top:0').replace('"pic"', '"pic s"') : ''}</div>`); c.onclick = () => tapHero(k); if (!no) { label(0, 6, mine(k).lv, '#ffd84a', '', c).style.cssText += 'left:auto;right:7px;line-height:14px'; held(c, () => info(k, 0)); } ro.append(c); });
  // the chosen hero
  const k = A.focus, h = R.HEROES[k], d = HEROES[k], D = put(pic('detail', 0, 'position:absolute;left:500px;top:54px;display:block')); D.id = 'arInfo';
  A.dm = el('<canvas width="76" height="88" style="position:absolute;left:10px;top:10px;width:152px;height:176px;cursor:pointer"></canvas>'); A.dm.onclick = () => info(k, A.fside && A.foe.includes(k)); D.append(A.dm);
  const foeSide = A.fside && A.foe.includes(k), gw = foeSide ? A.fm.g[k] : mine(k), q = R.statsOf(k, gw), top = (n) => Math.max(q[n], ...K.map((z) => R.statsOf(z, mine(z))[n]));
  sheet(D, k, gw, q, top, foeSide); D.append(el(pic('look', 0, 'position:absolute;left:128px;top:14px;pointer-events:none')));
  // the buttons
  button(8, 480, 198, 54, mi('dice') + 'RANDOM TEAM', 'blue', () => { A.team = fill(shuffle(have()).slice(0, 4)); A.focus = A.team[0]; A.fside = 0; A.demo = T0; A.pick = -1; keep(); sfx('tap'); pick(); });
  const full = allIn(), go = button(350, 474, 240, 62, !full ? 'PICK 4 HEROES' : rivals.state === 'look' ? 'ONE MOMENT...' : '<span class="p16">FIGHT!</span>', 'gold', fight); if (!full || rivals.state === 'look') go.disabled = true; go.id = 'arGo';
  button(596, 480, 174, 54, mi('swap') + (rivals.list.length ? 'NEXT PLAYER' : 'NEW TEAM'), 'orange', () => { newFoe(); findPlayers(); sfx('tap'); pick(); }); button(776, 480, 176, 54, mi('atk') + (A.level ? 'NORMAL' : 'EASY'), A.level ? 'violet' : 'green', () => { A.level = 1 - A.level; keep(); sfx('tap'); pick(); SHOP()?.level(A.level); });
  // the rules, short
  const H = put('<div id="arHow"></div>'); H.onclick = () => H.classList.remove('show'); const P = el(`<div style="position:absolute;left:236px;top:150px;width:488px;height:196px;background:url(${DIR}u-roster.png) 0 0/488px 196px"></div>`); H.append(P); label(24, 18, 'HOW TO PLAY', '#ffd84a', 'p16', P);
  [['FIGHT THE TEAMS OF REAL PLAYERS', '#ffd84a'], ['THE GAME MOVES THEIR HEROES FOR THEM', '#fff'], ['THE FRONT ROW BLOCKS MELEE ATTACKS', '#fff'], [mi('en') + 'ATTACK OR GUARD GIVES 1 ENERGY', '#9fe7ff'], [mi('en') + 'A SKILL COSTS 3 ENERGY', '#c9a6ff'], ['RIGHT ELEMENT: +30% · CRIT: +50%', '#ffb13b'], [mi('clock') + 'AFTER 15 ROUNDS, MOST HP WINS', '#7dff8a'], ['HOLD ANY HERO TO SEE EVERYTHING ABOUT IT', '#d6d2e8']].forEach(([s, c], i) => label(24, 42 + i * 18, s, c, '', P));
}
function lineup(dt) {
  T0 += dt; stage(T0); g.fillStyle = 'rgba(12,6,32,.6)'; g.fillRect(0, 0, 480, 128); g.fillStyle = 'rgba(12,6,32,.18)'; g.fillRect(0, 128, 480, 142);
  const tag = (x, w, s, c) => { g.fillStyle = c; g.globalAlpha = .5; g.fillRect(x - w, 234, w * 2, 1); g.globalAlpha = 1; };
  for (const side of [0, 1]) for (let i = 3; i >= 0; i--) { const k = (side ? A.foe : A.team)[i], x = side ? 480 - SX[i] : SX[i], sel = !side && A.pick === i, fo = k && A.focus === k; if (!k && (side || allIn()) && A.pick < 0) continue;
    if (!k && Math.floor(T0 * 2) % 2) g.globalAlpha = .55; spr('ring', sel ? 2 + Math.floor(T0 * 8) % 4 : side, x - 32, FEET - 12); g.globalAlpha = 1;
    if (!k) { txt('+', x, FEET + 4, '#9fc8ff', 16); continue; }
    hero(k, frameOf('idle', T0 + i * .37 + side * .2), x, FEET, side); if (sel) spr('mark', 4 + Math.floor(T0 * 8) % 4, x - 8, FEET - 98);
    { const w = side ? A.fm.g[k] : mine(k); txt('LV ' + w.lv, x, FEET + 11, side ? '#ffd0d0' : '#ffe9a0'); }
    txt(HEROES[k].name, x, FEET + 22, fo ? '#ffd84a' : side ? '#ffb3b3' : '#cfe6ff'); }
  for (const [x, s, c] of [[62, 'BACK ROW', '#7fb0f0'], [166, 'FRONT ROW', '#7fb0f0'], [314, 'FRONT ROW', '#f09a9a'], [418, 'BACK ROW', '#f09a9a']]) { tag(x, 48, s, c); }
  spr('words', 5, 112, 152); if (A.fm.even) txt('EVENED', 240, 204, '#b8b0dc'); drift(T0);
  // the chosen hero shows its moves
  if (A.ci) portrait(A.ci.c, A.ci.k, T0 - A.ci.t, A.ci.foe);
  if (A.dm) portrait(A.dm, A.focus, T0 - A.demo, A.fside && A.foe.includes(A.focus));
}
function portrait(c, k, t, foe) { const q = c.getContext('2d'), d = HEROES[k], sh = t % 5.2, st = IMG['u-stage']; q.imageSmoothingEnabled = false; q.drawImage(st, ELS.indexOf(d.elem) * 76, 0, 76, 88, 0, 0, 76, 88);
    const [a, b] = sh < 2 ? ['idle', sh] : sh < 2.14 ? ['windup', sh - 2] : sh < 2.5 ? ['strike', sh - 2.14] : sh < 2.65 ? ['recover', 0] : sh < 3.4 ? ['idle', sh] : sh < 3.6 ? ['cast', sh - 3.4] : sh < 4.3 ? ['hold', sh] : sh < 4.65 ? ['release', 0] : ['idle', sh]; q.save(); q.beginPath(); q.rect(2, 2, 72, 84); q.clip(); hero(k, frameOf(a, b), 34, 79, 0, null, 1, q, foe); q.restore(); }

/* ---------- 2. the fight ---------- */
const POS = [[200, 166], [160, 205], [114, 161], [66, 201]], at = (u) => { const [x, y] = POS[u.slot]; return [u.side ? 480 - x : x, y]; };
const FX = { ryu: ['fire/meteor', 'mid'], kuro: ['shadow/dark-explosion', 'each'], yuki: ['ice/ice-spikes', 'each', 30, { reach: 62, height: 46 }], hikari: ['holy/heal-aoe', 'each'], mika: ['holy/holy-pillar', 'each'], sora: ['nature/tornado', 'mid'], rin: ['shadow/shadow-tendrils', 'each'],
  ren: ['melee/sword-slash', 'each'], taro: ['impacts/ground-slam', 'mid'], kai: ['impacts/crit-hit', 'each'], goro: ['water/wave-crash', 'mid'], aka: ['fire/flame-pillar', 'each'] };
const NOTE = { stun: ['FROZEN', '#9fe7ff'], bind: ['NO SKILL', '#c77dff'], last: ['SENT BACK', '#5ab8ff'], lit: ['BURNING', '#ff7a3d'], resist: ['RESISTED', '#d6d2e8'], drain: ['-1 ENERGY', '#ff7eb6'] };
const W = { ren: 'sword', aka: 'sword', ryu: 'sword', kuro: 'scythe', taro: 'fist', goro: 'fist', kai: 'bow', rin: 'bow', mika: 'staff', hikari: 'staff', yuki: 'staff', sora: 'staff' }, HEAD = { sword: 49, scythe: 48, fist: 55, bow: 51, staff: 47 }, GAP = { sword: 46, scythe: 42, fist: 38, bow: 46, staff: 46 };
const NROW = { hit: 0, strong: 1, weak: 2, heal: 3, burn: 4, crit: 5 };
let M;
function fight() {
  fairFoe(); met(); keep(); A.auto = false; screen();
  ui.append(el(pic('round', 0, 'position:absolute;left:8px;top:4px;display:block').replace('<i ', '<i id="arR" ')), el(pic('queue', 0, 'position:absolute;left:214px;top:2px;display:block').replace('<i ', '<i id="arQ" ')), el('<div id="arD"></div>'), el('<div id="arBar" class="off"></div>'));
  const gu = button(892, 6, 60, 52, mi('flag'), 'grey', () => { if (!M || M.s.over) return; M.s.over = true; M.s.win = 1; M.quit = true; if (M.ask) M.ask(null); }); gu.dataset.b = 'quit'; gu.title = 'Give up';
  const nm = label(0, 66, 'VS ' + foeName(), '#ffb3b3'); nm.id = 'arVs'; nm.style.left = 'auto'; nm.style.right = '12px'; ui.append(el('<div id="arEnd"></div>'));
  const gw = [growOf(A.team), A.fm.g], s = R.start(A.team, A.foe, { grow: gw });
  M = A.M = { s, t: 0, c: 0, fx: [], txt: [], num: [], pt: [], arrows: [], tw: [], waits: [], shake: 0, stop: 0, slow: 0, dim: 0, dimTo: 0, cheer: 0, word: null, cut: null, vs: null, timer: 0, act: 'attack', who: null, turn: -1, ask: null, vis: s.u.map((u) => ({ x: (u.side ? 480 + 60 + VIEW.E : -60 - VIEW.E) + (u.slot - 1.5) * 10, y: at(u)[1], z: 0, kx: 0, hp: u.hp, gh: u.hp, a: 'idle', at: u.id * -.23, flash: 0, ko: 0 })) };
  M.gw = gw; SHOP()?.begin(M, A.level); cv.onclick = tapScene; holds(); const me = M; deck(null); hud();
  play((dt) => { if (A.M !== me) return; step(dt); draw(); }); run(me).catch((e) => console.error(e));
}
const under = (e, side) => { const [x, y] = VIEW.at(e, cv); let best = null, bd = 1e9; for (const u of M.s.u) { if (u.hp <= 0 || (side !== undefined && u.side !== side)) continue; const v = M.vis[u.id], dx = Math.abs(v.x - x), dy = Math.abs(v.y - 34 - y); if (dx < 30 && dy < 56 && dx * 1.8 + dy < bd) { bd = dx * 1.8 + dy; best = u; } } return best; };
// THE HERO CARD: level, stars and ascends with what each one gives, the stats, the skill. In a fight also the health, the energy and the state.
// k = hero, foe = on the other side, w = how far it has grown, u = its fighter (only in a fight)
function heroCard(k, foe, w, u, shut) {
  $('arCard')?.remove(); sfx('tap'); const o = el('<div id="arCard"><div class="box"></div></div>'), B = o.firstChild, h = R.HEROES[k], d = HEROES[k], weak = Object.keys(R.BEATS).find((e) => R.BEATS[e] === h.elem); ui.append(o);
  B.append(el(pic('hcard', 0, 'position:absolute;left:0;top:0'))); const c = el('<canvas width="76" height="88" style="position:absolute;left:18px;top:16px;width:152px;height:176px"></canvas>'); B.append(c);
  const right = (x, y, s, col, cls = '') => { const e = label(0, y, s, col, cls, B); e.style.left = 'auto'; e.style.right = x + 'px'; return e; }, plus = (v) => '+' + Math.round(v * 100) + '%';
  // who it is
  label(194, 18, d.name, RAR[d.rar].c, 'p16', B); right(18, 20, RAR[d.rar].n + ' · ' + (u ? (foe ? 'ENEMY' : 'YOUR TEAM') : foe ? 'ENEMY' : 'YOUR HERO'), foe ? '#ffb3b3' : '#d6d2e8');
  label(18, 200, ei(h.elem) + ELEM[h.elem].n + ' · ' + (h.far ? 'RANGED' : 'MELEE'), '#d6d2e8', '', B).style.letterSpacing = '-1px'; for (const [x, n, e, c] of [[14, 'BEATS', R.BEATS[h.elem], '#7dff8a'], [102, 'WEAK', weak, '#ff8a8a']]) label(x, 224, n + ei(e), c, '', B).style.letterSpacing = '-2px';
  if (u) for (let i = 0; i < R.CFG.maxEnergy; i++) B.append(el(pic('gem', i < u.en ? (u.en >= R.CFG.skillCost ? 2 : 1) : 0, `position:absolute;left:${34 + i * 25}px;top:254px`))); else label(18, 252, 'POWER x' + R.growth(w).toFixed(2), '#ffd84a', '', B);
  // how far it has grown
  const cap = Math.min(100, Math.max(20 * (w.asc + 1), w.lv)), G = R.GROW;
  [['LEVEL', '#9dff9a', G.lv * (w.lv - 1)], ['STAR', '#ffe27a', G.star * w.st], ['ASCEND', '#e0b0ff', G.asc * w.asc]].forEach(([n, col, v], i) => { const y = 50 + i * 40; B.append(el(pic('grow', i, `position:absolute;left:204px;top:${y + 3}px`))); label(242, y + 8, n, col, '', B); right(26, y + 8, v ? plus(v) + ' STATS' : 'NOT YET', v ? '#ffffff' : '#8f88b8'); });
  B.append(el(`<div class="lv" style="width:${Math.max(4, Math.round(Math.min(1, w.lv / cap) * 82) * 2)}px"></div>`)); label(330, 58, w.lv + ' / ' + cap, '#fff', '', B).style.cssText += 'width:164px;text-align:center'; pips(B, w, 334, 96, 32, 136, 'up');
  // what it can do
  const q = R.statsOf(k, w), hp = u ? Math.max(0, u.hp) : q.hp, max = u ? u.max : q.hp, atk = u ? Math.round(u.atk) : q.atk, best = (n) => Math.max(q[n], ...K.map((z) => R.statsOf(z, w)[n]));
  [['hp', 'HP', u ? hp / max : hp / best('hp'), u && hp < max * .25 ? '#ffb13b' : '#5fe36a', hp.toLocaleString()], ['atk', 'ATK', Math.min(1, atk / best('atk')), '#ff9a4a', atk.toLocaleString()]].forEach(([n, t, v, col, s], i) => { const y = 178 + i * 26; label(194, y - 1, mi(n) + t, '#d6d2e8', '', B); if (v > 0) B.append(el(`<div class="bar" style="left:282px;top:${y + 2}px;height:14px;width:${Math.max(2, Math.round(v * 122) * 2)}px;background:${col}"></div>`)); right(18, y - 1, s, '#fff').style.letterSpacing = '-1px'; });
  [[194, 'spd', 'SPD', h.spd], [330, 'crit', 'CRIT', h.crit + '%']].forEach(([x, n, t, v]) => label(x, 234, mi(n) + t + ' <span style="color:#fff">' + v + '</span>', '#d6d2e8', '', B)); label(194, 260, u ? 'MAX HP ' + max.toLocaleString() : 'AT LV 1: HP ' + R.statsOf(k).hp.toLocaleString() + ' · ATK ' + R.statsOf(k).atk.toLocaleString(), u ? '#7dff8a' : '#9a92c8', '', B);
  // its skill
  B.append(el(pic('skills', ORDER.indexOf(k), 'position:absolute;left:22px;top:308px'))); label(106, 304, h.sk.n, d.skill.c, 'p16', B); right(18, 306, 'COSTS ' + R.CFG.skillCost + mi('en') + ' · ' + REACH[h.sk.to], '#e0d0ff'); label(106, 334, SAY[k], '#ffffff', '', B).style.cssText += 'white-space:normal;width:550px;line-height:20px';
  // below the card: how it is right now, or where to make it stronger
  const st = u && [u.hp <= 0 && ['K.O.', '#ff6b6b'], u.guard && ['GUARD: HALF DAMAGE', '#9cd0ff'], u.stun && ['LOSES ITS NEXT TURN', '#9fe7ff'], u.bind && ['NO SKILL NEXT TURN', '#c77dff'], u.burn > 0 && ['BURNING ' + u.burn + (u.burn > 1 ? ' TURNS' : ' TURN'), '#ff8a4a']].filter(Boolean);
  const b = el('<div class="more"></div>'); o.append(b); label(0, 9, st?.length ? st.map(([s, col]) => `<span style="color:${col}">${s}</span>`).join(' · ') : foe && A.fm.even ? 'EVENED: THIS TEAM GOT ONE LEVEL TO MATCH YOURS' : u ? 'READY TO FIGHT' : foe ? 'THESE ARE THE REAL LEVELS OF THIS PLAYER' : 'MAKE IT STRONGER IN THE HEROES MENU', '#d6d2e8', '', b).style.cssText += 'width:672px;text-align:center';
  const end = () => { o.remove(); shut(); }; let fresh = false; o.onclick = end;
  o.addEventListener('pointerdown', () => { fresh = true; }, true); o.addEventListener('click', (e) => { if (!fresh) e.stopImmediatePropagation(); }, true); // lifting the finger that opened the card is not a tap on it
  button(826, 50, 50, 46, mi('x'), 'grey', end, o).id = 'arCardX'; return c;
}
// before a fight
function info(k, foe) { if (!foe && !S.owned[k]) return; A.ci = { c: heroCard(k, foe, foe ? A.fm.g[k] : mine(k), null, () => { A.ci = null; }), k, foe, t: T0 }; }
// in a fight: everything waits (also the turn timer) until the card closes
function card(u) { if (!u || !M || M.vs || M.quit) return; M.hold = true; M.dm = heroCard(u.k, u.side, M.gw[u.side][u.k], u, () => { M.hold = false; M.dm = null; }); M.dk = u.k; M.ds = u.side; M.dt = 0; }
// hold a finger (or the mouse) on something: fn runs once, and letting go is then not a tap. fn returns false when nothing was there
function held(n, fn) {
  let t = 0, p = null, done = false; const stop = () => { clearTimeout(t); p = null; };
  n.addEventListener('pointerdown', (e) => { done = false; if (e.button) return; clearTimeout(t); p = e; t = setTimeout(() => { if (p && n.isConnected && fn(p) !== false) done = true; }, 420); });
  n.addEventListener('pointermove', (e) => { if (p && Math.hypot(e.clientX - p.clientX, e.clientY - p.clientY) > 14) stop(); }); for (const q of ['pointerup', 'pointercancel', 'pointerleave']) n.addEventListener(q, stop);
  n.addEventListener('contextmenu', (e) => { e.preventDefault(); stop(); if (!done && !$('arCard')) fn(e); }); n.addEventListener('click', (e) => { if (done) { done = false; e.stopImmediatePropagation(); } }, true);
}
const holds = () => held(cv, (e) => { const u = M && under(e); if (!u) return false; card(u); });
function tapScene(e) {
  if (M.vs) { M.vs.t = Math.max(M.vs.t, 1.75); return; }
  if (M.s.over) return; const own = under(e, 0), best = under(e, 1);
  // your own hero: its stats. An enemy: your attack on your turn, its stats while AUTO plays
  if (own || (A.auto && best)) return card(own || best); if (!M.ask) return;
  if (!best) return; const T = R.targets(M.s, M.who, M.act);
  if (T.includes(best.id)) M.ask([M.act, best.id]); else if (!T.length && M.act === 'skill') M.ask(['skill']); else { hint('THE FRONT ROW BLOCKS: ' + HEROES[M.who.k].name + " CAN'T REACH THE BACK", '#ffb13b'); sfx('no'); }
}
// everything waits on the fight's own clock, so the speed button, slow motion and a hidden tab all work
const wait = (sec) => new Promise((ok) => M.waits.push({ t: sec, ok }));
const tween = (sec, fn) => new Promise((ok) => M.tw.push({ t: 0, T: sec, fn, ok }));
const pose = (v, a, off = 0) => { v.a = a; v.at = M.c - off; };
const out = (k) => 1 - (1 - k) ** 3, io = (k) => k * k * (3 - 2 * k);
async function run(me) {
  const s = me.s; ui.className = 'hud hide'; M.vs = { t: 0 }; sfx('boss'); while (me.vs.t < 1.9 && A.M === me) await wait(.03); if (A.M !== me) return; me.vs.out = 1;
  for (const u of s.u) { const v = M.vis[u.id], [x] = at(u), x0 = v.x; pose(v, 'run', u.id * .07); tween(.62 + u.slot * .05, (k) => { v.x = x0 + (x - x0) * out(k); if (Math.random() < .12) dust(v.x, v.y); }).then(() => pose(v, 'idle', u.id * .23)); }
  await wait(.4); ui.className = 'hud'; await wait(.1); me.vs = null; await wait(.35); word(0, .8); await wait(.85); word(1, .75); sfx('boom'); me.shake = .2; me.cheer = 1.4; await wait(.6); let rd = 1;
  while (!s.over) {
    const r = R.round(s); if (r !== rd) { rd = r; if (r === R.CFG.rounds) { word(2, 1); sfx('boss'); await wait(.9); } }
    const n = R.actor(s); me.turn = n.id; hud(); if (n.side) deck(n); const gv = M.vis[n.id], b = R.begin(s); if (gv.a === 'guard') pose(gv, 'idle'); await show(b.ev); if (s.over || A.M !== me) break; if (!b.move) continue;
    const x = b.x; me.who = x; let mv;
    if (x.side === 1) { await wait(.5); if (!s.over) mv = R.think(s, A.level); }
    else if (A.auto) { deck(x); await wait(.35); if (!s.over) mv = R.think(s, 1); }
    else { mv = await ask(x); if (!me.quit && !mv) mv = A.auto ? R.think(s, 1) : ['attack', R.targets(s, x, 'attack')[0]]; }
    if (A.M !== me || s.over) break; me.who = null; mv ??= ['guard']; await show(R.play(s, x, mv[0], mv[1]), x); await wait(.16);
  }
  if (A.M !== me) return; me.turn = -1; hint(''); $('arBar').style.display = 'none'; await wait(me.quit ? .1 : .5); me.cheer = 99; for (const u of s.u) if (u.hp > 0 && u.side === s.win) pose(M.vis[u.id], 'win', u.id * .1);
  if (A.M === me && !me.quit) { word(s.win === 0 ? 3 : 4, 1.5); sfx(s.win === 0 ? 'sumFanfare' : 'lose'); await wait(1.5); } if (A.M === me) result();
}
function ask(x) { return new Promise((ok) => { M.act = 'attack'; M.timer = 15; M.ask = (mv) => { M.ask = null; M.timer = 0; $('arBar').classList.add('off'); const t = $('arT'); if (t) t.style.width = 0; hint(''); ok(mv); }; deck(x); sfx('up'); }); }
const hint = (t, c = '#ffffff') => { const d = $('arD'); if (!d) return; d.style.display = t ? 'block' : 'none'; d.innerHTML = t; d.style.color = c; };
// the command deck: who is acting on the left, the three moves on the right
function deck(x) {
  const b = $('arBar'); if (!b) return; b.innerHTML = '<i id="arT"></i>'; const my = x && !x.side && M.ask; b.classList.toggle('off', !my); const put = (h) => b.append(el(h));
  if (x) { const d = HEROES[x.k], hp = Math.max(0, x.hp) / x.max; put(face('faces', x.k, `position:absolute;left:18px;top:36px;${x.side ? 'transform:scaleX(-1)' : ''}`, x.side)); b.lastChild.style.cursor = 'pointer'; b.lastChild.onclick = () => card(x); label(94, 26, ei(d.elem) + d.name, x.side ? '#ffb3b3' : '#ffffff', '', b); put(`<div class="bar" style="left:96px;top:52px;height:18px;width:${Math.round(hp * 59) * 2}px;background:${x.side ? '#ff5a6a' : hp < .3 ? '#ffb13b' : '#4fd35c'}"></div>`); const t = label(94, 52, Math.ceil(Math.max(0, x.hp)).toLocaleString(), '#fff', '', b); t.style.cssText += 'width:122px;text-align:center';
    for (let i = 0; i < R.CFG.maxEnergy; i++) put(pic('gem', i < x.en ? (x.en >= R.CFG.skillCost ? 2 : 1) : 0, `position:absolute;left:${96 + i * 24}px;top:80px`)); }
  const k = x && !x.side ? x.k : (M.last ?? A.team.find(Boolean)), h = R.HEROES[k], can = my && R.canSkill(M.s, x); if (x && !x.side) M.last = x.k; const need = x ? R.CFG.skillCost - x.en : 3;
  const add = (id, n, lf, icon, title, l2, c2, l3, c3, no) => { const q = el(`<div class="act${no ? ' no' : ''}" data-act="${id}" style="left:${lf}px;width:${SHEET[n][0] * 2}px;background:url(${DIR}u-${n}.png) -${(no ? 2 : my && M.act === id ? 1 : 0) * SHEET[n][0] * 2}px 0/${SHEET[n][0] * 6}px 88px">${icon}<b>${title}</b><span style="top:34px;color:${c2}">${l2}</span><span style="top:56px;color:${c3}">${l3}</span></div>`); q.onclick = () => { if (no) { sfx('no'); return; } choose(id, x); }; b.append(q); };
  const ico = (n, f) => pic(n, f).replace('"pic"', '"pic ico"');
  add('attack', 'card-a', 228, ico('acts', WEAP[W[k]]), 'ATTACK', '+1' + mi('en'), '#ffe27a', h.far ? 'ANY ROW' : 'FRONT', '#ffd0b0');
  add('skill', 'card-s', 424, ico('skills', ORDER.indexOf(k)), h.sk.n, my && x.bind ? mi('lock') + 'BOUND THIS TURN' : my && !can ? 'NEEDS ' + need + ' MORE' + mi('en') : 'COSTS 3' + mi('en'), my && !can ? '#b8b0d8' : '#ffe27a', REACH[h.sk.to], my && !can ? '#8f88b8' : '#e0d0ff', my && !can);
  add('guard', 'card-g', 752, ico('acts', 5), 'GUARD', '+1' + mi('en'), '#ffe27a', 'HALF DMG', '#cfe6ff');
  if (my) { const T = R.targets(M.s, x, M.act); hint(M.act === 'attack' ? 'TAP AN ENEMY TO ATTACK · HOLD FOR STATS' : SAY[k].toUpperCase() + (T.length ? ' · TAP A TARGET' : ' · TAP AGAIN'), M.act === 'attack' ? '#ffffff' : '#ffd84a'); }
}
function choose(id, x) {
  if (!M.ask) return; sfx('tap'); if (id === 'guard') return M.ask(['guard']);
  if (id === 'skill' && M.act === 'skill' && !R.targets(M.s, x, 'skill').length) return M.ask(['skill']); M.act = id; deck(x);
}
function hud() {
  const s = M.s, r = s.over ? M.rd || 1 : R.round(s), q = $('arR'), z = $('arQ'); M.rd = r; if (!q) return; q.innerHTML = ''; label(16, 8, 'ROUND ' + r, '#ffd84a', 'p16', q); label(16, 27, 'OF ' + R.CFG.rounds, '#b9b2e8', '', q).style.lineHeight = '14px'; q.append(el(`<div class="bar" style="left:16px;top:46px;height:8px;width:${Math.round(r / R.CFG.rounds * 68) * 2}px;background:#ffc93c"></div>`));
  z.innerHTML = ''; R.queue(s, 7).forEach((id, i) => { const u = s.u[id], fl = u.side ? 'transform:scaleX(-1);' : '', x = 98 + (i - 1) * 64; const c0 = z.childElementCount; if (!i) { z.append(el(face('faces', u.k, 'position:absolute;left:18px;top:6px;' + fl, u.side))); z.append(el(`<div style="position:absolute;left:18px;top:62px;width:64px;height:8px;background:${u.side ? '#f0505e' : '#4c8cf0'};box-shadow:inset 0 2px 0 rgba(255,255,255,.5)"></div>`)); } else { z.append(el(face('heads', u.k, `position:absolute;left:${x + 4}px;top:10px;${fl}`, u.side))); z.append(el(pic('cell', u.side, `position:absolute;left:${x}px;top:6px`))); } for (const c of [...z.children].slice(c0)) { c.style.cursor = 'pointer'; c.style.pointerEvents = 'auto'; c.onclick = () => card(u); c.title = HEROES[u.k].name + ' stats'; } });
}
const word = (f, t) => { M.word = { f, t, T: t }; };
const note = (u, s, c, dy = 0) => { const v = M.vis[u.id], low = dy > 9, n = M.txt.filter((q) => q.u === u.id && q.low === low && q.t > .15).length; M.txt.push({ u: u.id, low, x: v.x, y: v.y - (low ? 32 : 97) - n * 11, s, c, t: 1.1 }); };
const count = (u, s, row, dy = 0) => { const v = M.vis[u.id]; M.num.push({ x: v.x, y: v.y - 46 - dy, s: String(s), row: NROW[row], t: 0 }); };
/* little bits of light, dust and cloth */
const bit = (x, y, vx, vy, gr, T, c, s = 1) => M.pt.push({ x, y, vx, vy, g: gr, t: 0, T, c, s });
const rnd = (a, b) => a + Math.random() * (b - a);
const dust = (x, y) => { for (let i = 0; i < 3; i++) bit(x + rnd(-8, 4), y - rnd(0, 2), rnd(-20, 20), rnd(-16, -4), 30, rnd(.25, .5), Math.random() < .5 ? '#b8a8d0' : '#8c7cac', Math.random() < .4 ? 2 : 1); };
const sparks = (x, y, c, dir, n = 12) => { for (let i = 0; i < n; i++) { const a = rnd(-1.1, 1.1), v = rnd(60, 190); bit(x, y, Math.cos(a) * v * dir, Math.sin(a) * v - 30, 320, rnd(.2, .5), i % 3 ? c : '#ffffff', Math.random() < .35 ? 2 : 1); } };
function fx(name, x, y, flip, opt) { if (!PFX.ok || !PFX.mods[name]) return; const f = PFX.lib.createFx(PFX.mods[name], { x: Math.round(x), y: Math.round(y), seed: Math.random() * 1e6 | 0, flip: !!flip, ...opt }); f.life = 2.2; M.fx.push(f); }
function hurt(u, e, dir, col) {
  const v = M.vis[u.id], big = e.e > 1; v.flash = .1; v.hp = Math.max(0, v.hp - e.n); v.kx = dir * (e.g ? 3 : big ? 9 : 6); if (v.a !== 'guard') pose(v, 'hurt'); else fx('impacts/hit-spark', v.x - dir * 14, v.y - 10, dir < 0); v.back = M.c + .34;
  if (e.c) { v.kx *= 1.5; fx('impacts/crit-hit', v.x - dir * 8, v.y, dir < 0); } count(u, e.n, e.c ? 'crit' : big ? 'strong' : e.e < 1 ? 'weak' : 'hit'); if (e.g) note(u, 'GUARD', '#9cd0ff', 14); else if (e.c) note(u, 'CRITICAL!', '#ff7ab8', 20); else if (big) note(u, 'STRONG!', '#ffb13b', 14); else if (e.e < 1) note(u, 'WEAK', '#b8b4c8', 14); sparks(v.x - dir * 6, v.y - 34, col, dir, e.c ? 26 : big ? 18 : 11);
}
const fall = (u) => { const v = M.vis[u.id]; v.back = 0; pose(v, 'ko'); v.ko = .001; sfx('ko'); M.cheer = Math.max(M.cheer, 1.6); M.kos = (M.kos || []).concat({ x: v.x, y: v.y - 58, t: 0 }); if (M.s.over) M.slow = .8; };
// plays the events of one move (x = who moved) or of the start of a turn (no x)
async function show(ev, x) {
  const s = M.s, U = (id) => s.u[id];
  if (!x) {
    for (const e of ev) {
      if (e.t === 'burn') { const u = U(e.id), v = M.vis[e.id]; v.flash = .1; v.hp = Math.max(0, v.hp - e.n); pose(v, 'hurt'); v.back = M.c + .34; count(u, e.n, 'burn'); note(u, 'BURN', '#ff8a4a', 14); fx('fire/flame-pillar', v.x, v.y); sfx('hit'); await wait(.55); }
      if (e.t === 'skip') { note(U(e.id), 'LOST A TURN', '#9fe7ff'); await wait(.7); }
      if (e.t === 'ko') { fall(U(e.id)); await wait(.6); }
    }
    return;
  }
  const v = M.vis[x.id], dir = x.side ? -1 : 1, hits = ev.filter((e) => e.t === 'hit'), main = ev[0], w = W[x.k];
  if (main.t === 'guard') { pose(v, 'guard'); note(x, 'GUARD', '#9cd0ff'); sfx('up'); v.shield = M.c; for (let i = 0; i < 10; i++) bit(v.x + rnd(-18, 18), v.y - rnd(0, 50), 0, -rnd(20, 50), 0, .5, '#9cd0ff'); await wait(.5); return; }
  const h = R.HEROES[x.k], d = HEROES[x.k], skill = main.t === 'skill', heal = skill && h.sk.to === 'team', aim = main.to ?? hits[0]?.id, to = aim === undefined ? null : M.vis[aim], col = d.skill.c;
  if (skill) { // cut-in, then the charge
    M.cut = { x, t: 0, T: .95 }; M.dimTo = .6; sfx('skill'); await wait(.9); pose(v, 'cast'); await wait(.2); pose(v, 'hold'); for (let i = 0; i < 26; i++) bit(v.x + rnd(-24, 24), v.y - rnd(-2, 14), 0, -rnd(40, 120), 0, rnd(.3, .6), i % 3 ? col : '#ffffff', Math.random() < .3 ? 2 : 1); await wait(.34); M.cheer = 1.2;
  }
  const dash = !h.far && to && !(skill && h.sk.to === 'all'), [hx, hy] = at(x);
  if (dash) { const tx = to.x - dir * GAP[w], ty = to.y + 2, x0 = v.x, y0 = v.y, far = Math.hypot(tx - x0, ty - y0); pose(v, 'run'); dust(v.x, v.y); await tween(.14 + far / 900, (k) => { v.x = x0 + (tx - x0) * io(k); v.y = y0 + (ty - y0) * io(k); if (Math.random() < .25) dust(v.x - dir * 6, v.y); }); }
  if (!skill) { pose(v, 'windup'); await wait(.15); pose(v, 'strike'); await wait(.05); }
  if (h.far && !skill && to) { // an arrow or an orb flies over
    const bow = w === 'bow', p = { x: v.x + dir * (bow ? 34 : 44), y: v.y - (bow ? 37 : 50), c: col, dir, bow }, x0 = p.x, y0 = p.y, tx = to.x - dir * 4, ty = to.y - 34; M.arrows.push(p); sfx('tap');
    await tween(Math.abs(tx - x0) / (bow ? 900 : 560) + .04, (k) => { p.x = x0 + (tx - x0) * k; p.y = y0 + (ty - y0) * k - (bow ? Math.sin(k * 3.14) * 8 : 0); if (!bow) bit(p.x + rnd(-3, 3), p.y + rnd(-3, 3), -dir * 20, rnd(-10, 10), 0, .3, Math.random() < .5 ? col : '#ffffff', 2); else if (Math.random() < .5) bit(p.x - dir * 12, p.y, 0, 0, 0, .2, col); }); M.arrows.splice(M.arrows.indexOf(p), 1);
  }
  if (skill) {
    pose(v, 'release'); const [n, how, dx = 8, opt] = FX[x.k], L = heal ? s.u.filter((u) => u.side === x.side && u.hp > 0).map((u) => M.vis[u.id]) : hits.map((e) => M.vis[e.id]);
    if (how === 'each') L.forEach((q) => fx(n, q.x - dir * dx, q.y, dir < 0, opt)); else fx(n, L.reduce((a, q) => a + q.x, 0) / L.length, L.reduce((a, q) => a + q.y, 0) / L.length, dir < 0);
    await wait(x.k === 'ryu' ? .6 : .2); if (!heal) { M.shake = .4; M.white = .09; sfx('boom'); }
  }
  for (const e of hits) { hurt(U(e.id), e, dir, col); if (skill && hits.length > 1) await wait(.05); }
  if (hits.length) { const hot = hits.some((e) => e.c), crit = hot || hits.some((e) => e.e > 1); if (hot) { M.white = Math.max(M.white || 0, .05); M.cheer = Math.max(M.cheer, 1); } sfx(crit ? 'crit' : 'hit'); M.stop = hot ? .14 : skill ? .12 : crit ? .09 : .06; if (!skill) M.shake = Math.max(M.shake, hot ? .3 : crit ? .2 : .1); }
  if (heal) { for (const e of ev) if (e.t === 'heal') { const q = M.vis[e.id]; q.hp = U(e.id).hp; count(U(e.id), '+' + e.n, 'heal'); for (let i = 0; i < 12; i++) bit(q.x + rnd(-16, 16), q.y - rnd(0, 40), 0, -rnd(20, 60), 0, rnd(.4, .9), i % 2 ? '#8dff8a' : '#ffffff', Math.random() < .4 ? 2 : 1); } sfx('star'); }
  await wait(.3); M.dimTo = 0;
  ev.filter((e) => NOTE[e.t]).forEach((e) => note(U(e.id), ...NOTE[e.t], 4)); const dead = ev.filter((e) => e.t === 'ko'); for (const e of dead) { fall(U(e.id)); await wait(.08); }
  if (dead.length) await wait(.35); pose(v, 'recover'); await wait(.1);
  if (dash) { const x0 = v.x, y0 = v.y; pose(v, 'recover'); dust(v.x, v.y); await tween(.26, (k) => { v.x = x0 + (hx - x0) * out(k); v.y = y0 + (hy - y0) * out(k); v.z = Math.sin(k * 3.14) * 13; }); v.z = 0; dust(v.x, v.y); } // hops back
  pose(v, 'idle');
}
function step(dt) {
  if (M.hold) { M.dt += dt; if (M.dm) portrait(M.dm, M.dk, M.dt, M.ds); return; } // a stats card is open
  M.t += dt; M.shake = Math.max(0, M.shake - dt); M.cheer = Math.max(0, M.cheer - dt); M.white = Math.max(0, (M.white || 0) - dt); M.slow = Math.max(0, M.slow - dt); M.dim += (M.dimTo - M.dim) * Math.min(1, dt * 10);
  if (M.word && (M.word.t -= dt) <= 0) M.word = null; if (M.vs) M.vs.t += dt * A.speed; if (M.vs?.out) M.vs.o = (M.vs.o || 0) + dt * A.speed;
  if (M.ask && M.timer > 0) { M.timer -= dt; const i = $('arT'); if (i) { i.style.width = Math.max(0, Math.round(M.timer / 15 * 236) * 2) + 'px'; i.style.background = M.timer < 5 ? '#ff5a5a' : '#7dff8a'; } if (M.timer <= 0) M.ask(null); }
  for (const v of M.vis) v.flash = Math.max(0, v.flash - dt);
  if (M.stop > 0) { M.stop -= dt; return; } // the freeze on contact
  const sp = dt * A.speed * (M.slow ? .35 : 1); M.c += sp;
  for (const t of M.txt) { t.t -= sp; t.y -= 12 * sp; } M.txt = M.txt.filter((t) => t.t > 0); for (const n of M.num) n.t += sp; M.num = M.num.filter((n) => n.t < 1.1);
  for (const p of M.pt) { p.t += sp; p.x += p.vx * sp; p.y += p.vy * sp; p.vy += p.g * sp; } M.pt = M.pt.filter((p) => p.t < p.T); if (M.kos) { for (const q of M.kos) q.t += sp; M.kos = M.kos.filter((q) => q.t < 1); }
  if (M.cut && (M.cut.t += sp) >= M.cut.T) M.cut = null; for (const f of M.fx) { f.update(sp); f.life -= sp; if (f.life <= 0) f.stop(); } M.fx = M.fx.filter((f) => !f.done() && f.life > -2);
  M.vis.forEach((v, i) => { v.kx *= Math.max(0, 1 - sp * 9); v.gh = v.gh > v.hp ? Math.max(v.hp, v.gh - M.s.u[i].max * sp * .7) : v.hp; if (v.ko) v.ko = Math.min(1, v.ko + sp * .85); else if (v.back && M.c > v.back) { v.back = 0; if (v.a === 'hurt') pose(v, 'idle'); }
    if (M.s.u[i].burn && !v.ko && Math.random() < sp * 22) bit(v.x + rnd(-12, 12), v.y - rnd(4, 44), 0, -rnd(20, 44), 0, rnd(.3, .6), ['#ffd75e', '#ff8a36', '#ee5a2a'][Math.random() * 3 | 0], Math.random() < .5 ? 2 : 1); });
  const TW = M.tw; M.tw = []; for (const t of TW) { t.t += sp; const k = Math.min(1, t.t / t.T); t.fn(k); if (k >= 1) t.ok(); else M.tw.push(t); }
  const Q = M.waits; M.waits = []; for (const q of Q) { q.t -= sp; if (q.t <= 0) q.ok(); else M.waits.push(q); }
}
// the exact damage each choice would do, so the player can plan
function forecast() {
  const P = {}; if (!M.ask || !M.who) return P; const s = M.s, x = M.who, T = R.targets(s, x, M.act), one = M.act === 'attack' || R.HEROES[x.k].sk.to === 'one';
  if (one) for (const t of T) for (const p of R.preview(s, x, M.act, t)) P[p.id] = p.dmg; else for (const p of R.preview(s, x, M.act, T[0])) P[p.id] = p.dmg;
  return P;
}
function digits(s, x, y, row, t = 9) { const z = row === NROW.crit ? 2 : 1, w = (s.length * 7 + 1) * z, i = IMG['u-num']; x = Math.round(x - w / 2); for (let n = 0; n < s.length; n++) { const c = s[n] === '-' ? 10 : s[n] === '+' ? 11 : +s[n], q = t - n * .035, j = q < 0 ? 99 : q < .22 ? -Math.sin(q / .22 * 3.14) * 9 : 0; if (j < 99) g.drawImage(i, (row * 12 + c) * 8, 0, 8, 12, x + n * 7 * z, Math.round(y + j - (z - 1) * 8), 8 * z, 12 * z); } }
function body(u, T, P) {
  const v = M.vis[u.id], x = v.x + v.kx, y = v.y; if (v.ko >= 1) return; const turn = M.turn === u.id && !v.ko, aim = T.includes(u.id), q = v.ko ? Math.max(0, 1 - v.ko * 1.6) : 1;
  g.globalAlpha = q * .9; spr('ring', aim ? 6 + Math.floor(M.t * 8) % 4 : turn ? 2 + Math.floor(M.t * 8) % 4 : u.side, x - 32, y - 12); g.globalAlpha = q * .35; g.fillStyle = '#0e0716'; g.beginPath(); g.ellipse(Math.round(x), y, 17 - v.z * .3, 5 - v.z * .1, 0, 0, 7); g.fill();
  const f = u.stun && !v.ko && v.a === 'idle' ? 24 : frameOf(v.a, M.c - v.at); let tint = v.flash > 0 ? 'white' : u.stun && !v.ko ? 'ice' : M.ask && u.side && !P[u.id] && !aim ? 'dim' : null; if (M.cut && M.cut.x !== u) tint = 'dim';
  g.globalAlpha = v.ko > .5 ? Math.max(0, 1 - (v.ko - .5) * 2) : 1; if (v.ko > .5 && Math.random() < .5) bit(x + rnd(-14, 14), y - rnd(0, 40), 0, -rnd(20, 50), 0, .6, u.side ? '#ff9aa8' : '#9fc8ff'); hero(u.k, f, x, y - v.z, u.side, tint); g.globalAlpha = 1;
  if (u.stun && !v.ko) { g.fillStyle = '#dff6ff'; for (const [a, b, h] of [[-15, 0, 8], [-9, 2, 12], [8, 2, 10], [14, 0, 7]]) { g.fillStyle = '#8fdcff'; g.fillRect(Math.round(x + a), y + b - h, 4, h); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x + a), y + b - h, 1, h); } }
  if (v.shield !== undefined && M.c - v.shield < .4) { const k = (M.c - v.shield) / .4; g.globalAlpha = 1 - k; g.strokeStyle = '#bfe0ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(x), y - 34, 16 + k * 16, 24 + k * 18, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
}
function plate(u, T, P) {
  const v = M.vis[u.id]; if (v.ko || (M.turn >= 0 && Math.abs(v.x - at(u)[0]) > 8)) return; const x = Math.round(v.x) - 25, y = Math.round(v.y - v.z) - 92, w = (n) => Math.round(35 * Math.max(0, Math.min(u.max, n)) / u.max), dmg = P[u.id], turn = M.turn === u.id; spr('plate', turn ? 2 : u.side, x, y); spr('elem', ELS.indexOf(HEROES[u.k].elem), x, y);
  const b = (from, to, c, c2) => { if (to <= from) return; g.fillStyle = c; g.fillRect(x + 12 + from, y + 4, to - from, 3); g.fillStyle = c2; g.fillRect(x + 12 + from, y + 4, to - from, 1); }, now = Math.max(v.hp > 0 ? 1 : 0, w(v.hp)), low = v.hp / u.max < .3;
  b(now, w(v.gh), '#ffffff', '#ffffff'); b(0, now, u.side ? '#f0404e' : low ? '#f0a030' : '#4fd35c', u.side ? '#ff9a98' : low ? '#ffd88a' : '#b4ffb0'); if (dmg && Math.floor(M.t * 5) % 2) b(w(v.hp - dmg), now, '#ffe27a', '#ffffff');
  for (let i = 0; i < Math.min(5, u.en); i++) { const full = u.en >= R.CFG.skillCost; g.fillStyle = full ? '#ffc93c' : '#4c9cf0'; g.fillRect(x + 13 + i * 7, y + 10, 6, 3); g.fillStyle = full ? '#fff3b0' : '#b8e0ff'; g.fillRect(x + 13 + i * 7, y + 10, 6, 1); }
  let sx = x + 51; for (const [on, f] of [[u.burn, 0], [u.bind, 1], [u.stun, 2], [u.guard, 3]]) if (on) { spr('status', f, sx, y + 1); sx += 12; }
  if (dmg) { const e = R.mul(R.HEROES[M.who.k].elem, R.HEROES[u.k].elem); const s = '-' + dmg, ko = dmg >= u.hp, a = T.includes(u.id) ? 18 : 0, l = x + 25 - (a + (ko ? 40 : s.length * 7)) / 2; if (a) spr('mark', Math.floor(M.t * 8) % 4, l, y - 17); if (ko) txt('K.O.!', l + a + 21, y - 4, '#ff6b6b'); else digits(s, l + a + s.length * 3.5, y - 14, e > 1 ? 1 : e < 1 ? 2 : 0); }
  else if (T.includes(u.id)) spr('mark', Math.floor(M.t * 8) % 4, x + 17, y - 17); else if (turn && M.ask) spr('mark', 4 + Math.floor(M.t * 8) % 4, x + 17, y - 17);
}
function draw() {
  const cheer = M.cheer > 0; g.fillStyle = '#0c0620'; g.fillRect(0, 0, 480, 270); g.save(); if (M.shake > 0) { const k = Math.min(1, M.shake * 5) * 3; g.translate(Math.round(rnd(-k, k)), Math.round(rnd(-k, k) * .7)); }
  stage(M.t, cheer); if (M.dim > .02) { g.globalAlpha = M.dim; g.fillStyle = '#0c0424'; g.fillRect(-8, -8, 500, 290); g.globalAlpha = 1; }
  const T = M.ask ? R.targets(M.s, M.who, M.act) : [], P = forecast(), L = [...M.s.u].sort((a, b) => M.vis[a.id].y - M.vis[b.id].y); for (const u of L) body(u, T, P);
  for (const a of M.arrows) { const x = Math.round(a.x), y = Math.round(a.y), r = (dx, dy, w, h, c, al = 1) => { g.globalAlpha = al; g.fillStyle = c; g.fillRect(a.dir > 0 ? x + dx : x - dx - w, y + dy, w, h); }; if (a.bow) { r(-34, 0, 18, 1, a.c, .5); r(-18, -1, 22, 3, '#0e0716'); r(-17, 0, 18, 1, '#f4ead0'); r(1, -2, 3, 5, a.c); r(4, -1, 2, 3, '#ffffff'); r(-19, -2, 4, 1, a.c); r(-19, 2, 4, 1, a.c); } else { r(-9, -9, 18, 18, a.c, .14); r(-7, -7, 14, 14, a.c, .22); r(-5, -4, 10, 8, a.c); r(-4, -5, 8, 10, a.c); r(-3, -3, 6, 6, '#ffffff'); } g.globalAlpha = 1; }
  if (PFX.ok && M.fx.length) { PFX.lib.clearFrame(PFX.frame); for (const f of M.fx) f.draw(PFX.frame); PFX.lib.composite(PFX.frame, PFX.img.data, null); PFX.ctx.putImageData(PFX.img, 0, 0); g.drawImage(PFX.cv, -VIEW.E, -VIEW.F); }
  for (const p of M.pt) { g.globalAlpha = Math.min(1, (1 - p.t / p.T) * 2); g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } g.globalAlpha = 1; drift(M.t); if (!M.vs && !M.cut && !(M.s.over && M.turn < 0)) for (const u of L) plate(u, T, P);
  for (const n of M.num) { g.globalAlpha = Math.min(1, (1.1 - n.t) * 4); digits(n.s, n.x, n.y - 16 * out(Math.min(1, n.t * 1.6)), n.row, n.t); } for (const t of M.txt) { g.globalAlpha = Math.min(1, t.t * 4); txt(t.s, Math.max(46, Math.min(434, t.x)), t.y, t.c); } g.globalAlpha = 1;
  for (const q of M.kos || []) if (q.t < .9) spr('words', 6, Math.max(-88, Math.min(312, q.x - 128)), q.y - 22 - (q.t < .12 ? (1 - q.t / .12) * 24 : 0)); g.restore();
  if (M.cut) cutIn(M.cut); if (M.white > 0) { g.globalAlpha = .55; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 480, 270); g.globalAlpha = 1; }
  if (M.word) { const k = M.word.T - M.word.t, y = 98 + (k < .12 ? -(1 - k / .12) * 50 : 0); g.globalAlpha = Math.min(1, M.word.t * 6); g.fillStyle = 'rgba(12,4,36,.66)'; const h = Math.round(Math.min(1, k * 9) * 22); g.fillRect(0, 118 - h, 480, h * 2); g.fillStyle = '#e8b63c'; g.fillRect(0, 118 - h, 480, 1); g.fillRect(0, 117 + h, 480, 1); spr('words', M.word.f, 112, y); g.globalAlpha = 1; }
  if (M.vs) versus(M.vs);
}
// the skill's moment: a band across the screen with the hero up close
function cutIn(c) {
  const u = c.x, d = HEROES[u.k], k = c.t, s = u.side, e = ELS.indexOf(d.elem), inn = out(Math.min(1, k / .16)), gone = Math.max(0, (k - .78) / .17), h = Math.round(76 * Math.min(1, k / .1) * (1 - gone)); if (h < 4) return; const top = 112 - Math.round(h / 2), off = Math.floor(k * 900) % 480;
  g.save(); g.beginPath(); g.rect(0, top, 480, h); g.clip(); for (const x of s ? [off - 960, off - 480, off || .01, off + 480] : [-480 - off, -off || .01, 480 - off, 960 - off]) g.drawImage(IMG['u-cut'], e * 480, 0, 480, 76, x, 74, 480, 76);
  hero(u.k, frameOf('hold', k), s ? 480 + 110 - 218 * inn - k * 12 : -110 + 218 * inn + k * 12, 120 + 2 * (OY - HEAD[W[u.k]]), s, null, 2); g.restore();
  if (k > .12 && !gone) { const x = s ? 150 + (1 - inn) * -200 : 330 + (1 - inn) * 200, n = R.HEROES[u.k].sk.n.split(' '); spr('skills', ORDER.indexOf(u.k), x - 110, 96); n.forEach((t, i) => txt(t, x - 68, 110 + i * 20, i ? d.skill.c : '#ffffff', 16, 'left')); }
}
// VS: the two teams face each other before the fight
function versus(v) {
  const k = v.out ? 1 - Math.min(1, (v.o || 0) / .3) : out(Math.min(1, v.t / .35)), dx = Math.round((1 - k) * 310), V = [[190, 152], [134, 214], [84, 148], [36, 210]], names = []; g.drawImage(IMG['u-vs'], 0, 0, 300, 270, -dx, -VIEW.F, 300, 270 + 2 * VIEW.F); g.drawImage(IMG['u-vs'], 300, 0, 300, 270, 180 + dx, -VIEW.F, 300, 270 + 2 * VIEW.F);
  if (VIEW.E) for (const s of [0, 1]) { const e = VIEW.E; g.save(); g.translate(s ? 480 + dx : -dx, 0); g.scale(-1, 1); g.drawImage(IMG['u-vs'], s ? 600 - e : 0, 0, e, 270, s ? -e : 0, -VIEW.F, e, 270 + 2 * VIEW.F); g.restore(); } // the art goes on to the edge of the window
 
  for (const i of [2, 0, 3, 1]) for (const s of [0, 1]) { const q = out(Math.max(0, Math.min(1, (v.t - .2 - i * .06) / .3))) * k, t = (s ? A.foe : A.team)[i], x = V[i][0] - (1 - q) * 260; if (q <= 0 || !t) continue; const X = s ? 480 - x + (i === 1 ? -14 : i === 0 ? 14 : 0) : x - (i === 1 ? 10 : 0); spr('ring', s, X - 32, V[i][1] - 12); hero(t, frameOf('idle', v.t + i * .3), X, V[i][1], s); names.push([HEROES[t].name, X, V[i][1] + 20]); }
  for (const n of names) txt(...n, '#ffffff');
  if (k > .9) { if (!SHOP()?.vs(g, v.t)) txt('YOU', 16, 34, '#d4ecff', 16, 'left'); if (!SHOP()?.vs(g, v.t, A.riv || { name: foeName() }, A.foe[0])) txt(foeName(), 464, 34, '#ffe0d0', 8, 'right'); } const z = v.t - .55; if (z > 0 && k > .5) { if (z < .12) { g.globalAlpha = .7; g.fillStyle = '#fff'; g.fillRect(0, 0, 480, 270); g.globalAlpha = 1; } spr('words', 5, 112, 112 - (z < .1 ? (1 - z / .1) * 40 : 0)); if (!v.hit) { v.hit = 1; sfx('boom'); } }
}

/* ---------- 3. the result ---------- */
function result() {
  const s = M.s, win = s.win === 0, e = $('arEnd'), best = [...s.u].filter((u) => u.side === s.win).sort((a, b) => b.dealt + b.healed - a.dealt - a.healed)[0], top = Math.max(1, ...s.u.map((u) => u.dealt)); hint(''); M.word = null; e.innerHTML = ''; for (const n of [$('arR'), $('arQ'), $('arVs'), ...ui.querySelectorAll(':scope>.ub')]) if (n) n.style.display = 'none';
  if (M.quit) sfx('lose'); e.append(el(pic('words', win ? 3 : 4, 'position:absolute;left:224px;top:0'))); const P = el(`<div class="fade" style="position:absolute;left:72px;top:86px;width:816px;height:372px;background:url(${DIR}u-result.png) 0 0/816px 372px"></div>`); e.append(P);
  P.append(el(pic('stage', ELS.indexOf(HEROES[best.k].elem), 'position:absolute;left:22px;top:42px'))); const c = el('<canvas width="76" height="88" style="position:absolute;left:22px;top:42px;width:152px;height:176px"></canvas>'); P.append(c); const q = c.getContext('2d'); q.imageSmoothingEnabled = false;
  const me = M, beat = () => { if (A.M !== me || !c.isConnected) return; q.clearRect(0, 0, 76, 88); q.save(); q.beginPath(); q.rect(2, 2, 72, 84); q.clip(); hero(best.k, frameOf('win', M.t), 34, 79, 0, null, 1, q, best.side); q.restore(); setTimeout(beat, 90); }; beat();
  label(22, 16, mi('crown') + 'BEST HERO', '#ffd84a', '', P); label(22, 226, HEROES[best.k].name, RAR[HEROES[best.k].rar].c, 'p16', P); label(22, 250, best.side ? foeName() : 'YOUR TEAM', best.side ? '#ff9aa8' : '#9fc8ff', '', P);
  label(22, 282, M.quit ? 'YOU GAVE UP' : s.time_up ? 'TIME IS UP:<br>MOST HP WINS' : 'ROUND ' + (M.rd || 1) + '<br>' + s.turns + (s.turns === 1 ? ' TURN' : ' TURNS'), '#d6d2e8', '', P); if (!SHOP()?.result({ e, P, M, win, best }) && !FARM()) label(22, 332, 'NO REWARDS YET', '#8f88c0', '', P); FARM()?.result({ P, M });
  for (const [x, t] of [[206, 'HERO'], [332, 'DAMAGE'], [644, 'HEALED'], [736, 'HP']]) label(x, 20, t, '#8f88c0', '', P);
  const seat = [0, 0], rowY = (side, j) => 48 + (side * 4 + j) * 30 + side * 10;
  s.u.forEach((u) => { const y = rowY(u.side, seat[u.side]++), r = el(`<div class="row" style="top:${y}px"><span style="left:8px">${ei(HEROES[u.k].elem)}${HEROES[u.k].name}</span><span style="left:360px">${Math.round(u.dealt).toLocaleString()}</span><span style="left:444px;color:${u.healed ? '#8dff8a' : '#6a6398'}">${u.healed ? Math.round(u.healed).toLocaleString() : '-'}</span><span style="left:536px;color:${u.hp > 0 ? '#fff' : '#ff6b81'}">${u.hp > 0 ? Math.max(1, Math.round(u.hp / u.max * 100)) + '%' : 'K.O.'}</span></div>`); if (u === best) r.append(el(pic('mini', MINI.crown, 'position:absolute;left:106px;top:0')));
    r.append(el(`<div class="bar" style="left:134px;top:8px;height:12px;width:${Math.round(u.dealt / top * 106) * 2}px;background:${u.side ? '#f0505e' : '#4c9cf0'}"></div>`)); P.append(r); });
  const b = (x, w, t, col, id, fn) => { button(x, 468, w, 60, t, col, fn, e).dataset.a = id; }; b(72, 300, mi('swap') + (rivals.list.length ? 'NEXT PLAYER' : 'NEW TEAM'), 'green', 'new', () => { newFoe(); findPlayers(); fight(); }); b(394, 236, 'CHANGE TEAM', 'violet', 'team', setup); b(652, 236, mi('x') + 'EXIT ARENA', 'grey', 'exit', () => { sfx('tap'); close(); });
  e.classList.add('show');
}
function open() {
  if (A.on) return; const n = have().length; if (n < NEED) { sfx('no'); say('The ARENA opens with 4 heroes. You have ' + n + '/4. Summon more!'); return; }
  A.on = true; A.prev = S.paused; S.paused = true; A.tick = window.tick; window.tick = () => {}; /* the tower under the Arena is not drawn, so phones stay fast */ inspClose(); $('devP').classList.remove('show'); root.classList.add('show');
  root.innerHTML = '<div class="p16" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#ffd84a">LOADING THE ARENA...</div>'; load().then(() => { if (!A.on) return; findPlayers(); setup(); });
}
function close() { if (!A.on) return; A.on = false; A.M = null; A.view = null; cancelAnimationFrame(A.raf); root.classList.remove('show'); root.innerHTML = ''; window.tick = A.tick; S.paused = !!A.prev; }
window.ArenaDraft = { rivals, findPlayers, open, close, A, pick, setup, kit: { load, el, pic, mi, button, label, say, portrait, txt, root, IMG, ORDER, ELS } };
// the way in: a button on top of the DEV panel
const way = el(ic('<button class="btn ol" style="display:block;margin:8px 10px 0;height:34px;background:#c8562e">⚔ ARENA PRACTICE</button>')); way.onclick = open; $('devBody').before(way);
// the ARENA panel at the bottom right: shut, with a count, until the player has 4 heroes
let shut = null;
const gate = () => { const b = $('arenaB'); if (!b) return; const n = have().length, now = n < NEED, t = b.querySelector('.n'), s = n + '/4 HEROES'; if (now && t.textContent !== s) t.textContent = s; b.classList.toggle('shut', now); if (shut && !now) { sfx('star'); toast('⚔ The ARENA is open! You have 4 heroes'); } shut = now; };
$('arenaB').onclick = () => LOOK.arena(); $('arenaB').onkeydown = (e) => { if (e.key === 'Enter') LOOK.arena(); };
gate(); setInterval(gate, 1000);
})();
