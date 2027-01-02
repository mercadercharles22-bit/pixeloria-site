// PIXELORIA — Arena Medals and the Arena Shop.
// Medals come from Arena matches and buy supplies, profile frames, titles and hero skins. They never turn into MAGIC FIRE.
// The shop is a part of the SHOP (renderShop in index.html calls shelf()); in the Arena only the Medals are shown.
// The server holds everything (supabase/arena.sql): it opens and closes the match, pays the Medals and sells the things. What is bought from
// the SUPPLIES comes back as a roll, like a summon (takeRoll in index.html), so it arrives once. What the player wears is in the save (S.eco.wear).
// Three modes: 'server' = signed in · 'out' = on the website without a connection: no Medals · 'local' = this PC (serve.mjs), for
// trying things, kept in this browser (pixeloria.arenashop) with free test Medals. A price or a limit changed here must change in arena.sql too.
// All pictures are in look/shop-art/, drawn by tools/arena-shop-art.mjs and baked by Pixelorama.
(() => {
const D = window.ArenaDraft; if (!D?.kit) return console.warn('ARENA SHOP left out: the Arena is not loaded');
const { load, el, pic, mi, button, label, say, portrait, txt, root, IMG, ORDER, ELS } = D.kit, A = D.A, DIR = 'look/shop-art/';

/* ---------- the numbers ---------- */
const PAY = { win: 5, loss: 1, first: 10, matches: 20 }; // Medals for a win · a lost match played to the end · the first win of the day · paid matches a day (halved 2026-12-26, were 10 / 3 / 20; EASY is gone)
const ITEMS = [ // n = the short name on the card · f = the full name · p = price in Medals · lim = how many a week (frames, titles and skins are bought once)
  { id: 'speed', g: 'SUPPLIES', n: 'x2 SPEED', f: 'x2 SPEED FOR 1 HOUR', p: 100, lim: 2, d: 'Battles run twice as fast. Hours add up.' },
  { id: 'shard', g: 'SUPPLIES', n: '1 SHARD', f: '1 SHARD', p: 200, lim: 1, d: 'For ascending a hero at the shrine.' },
  { id: 'summon', g: 'SUPPLIES', n: 'SUMMON', f: '1 FREE SUMMON', p: 400, lim: 1, d: 'Normal chances. It counts for your pity.' },
  { id: 'laurel', g: 'FRAMES', kind: 'frame', n: 'LAUREL', f: 'GOLD LAUREL', p: 400, d: 'Golden leaves for those who win.' },
  { id: 'wildfire', g: 'FRAMES', kind: 'frame', n: 'WILDFIRE', f: 'WILDFIRE', p: 400, d: 'Dark iron with flames that never go out.' },
  { id: 'frost', g: 'FRAMES', kind: 'frame', n: 'FROST', f: 'DEEP FROST', p: 400, d: 'Sharp ice from the top of the mountain.' },
  { id: 'champion', g: 'TITLES', kind: 'title', n: 'CHAMPION', f: 'ARENA CHAMPION', p: 600, d: 'Everyone you meet in the Arena reads it.' },
  { id: 'dragon', g: 'TITLES', kind: 'title', n: 'DRAGON', f: 'DRAGON HEART', p: 600, d: 'For players who never step back.' },
  { id: 'night', g: 'TITLES', kind: 'title', n: 'NIGHT', f: 'NIGHT HUNTER', p: 600, d: 'For players who strike when it is quiet.' },
  { id: 'ren', g: 'HERO SKINS', kind: 'skin', n: 'RED REN', f: 'CRIMSON REN', p: 1500, d: 'A skin for REN. Looks only, same stats.' },
  { id: 'kuro', g: 'HERO SKINS', kind: 'skin', n: 'PALE KURO', f: 'PALE KURO', p: 1500, d: 'A skin for KURO. Looks only, same stats.' },
  { id: 'ryu', g: 'HERO SKINS', kind: 'skin', n: 'ABYSS RYU', f: 'ABYSS RYU', p: 1500, d: 'A skin for RYU. Looks only, same stats.' },
  { id: 'aka', g: 'WON FROM ROKAXI', kind: 'skin', raid: 1, n: 'ROKAXI AKA', f: 'ROKAXI AKA', p: 0, d: 'A skin for AKA. Looks only, same stats.' }, // not for sale: the prize for 10 wins in the World of Rokaxi (rokaxi-online/supabase/raid.sql)
];
const by = (id) => ITEMS.find((q) => q.id === id), at = (id) => ITEMS.findIndex((q) => q.id === id), FR = ['laurel', 'wildfire', 'frost'], TI = ['champion', 'dragon', 'night'], SK = ['ren', 'kuro', 'ryu', 'aka'];

/* ---------- what the player has ---------- */
const mode = () => (CLOUD.on ? 'server' : ON_SITE ? 'out' : 'local');
const KEY = 'pixeloria.arenashop', NEW = () => ({ v: 1, medals: 0, all: 0, day: '', n: 0, won: false, week: 0, got: {}, own: {}, frame: null, title: null, skin: {} });
let st = NEW(), dayEnd = 0, weekEnd = 0, known = false; // known: the server has answered
if (mode() === 'local') try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d?.v === 1) st = { ...st, ...d }; } catch (e) { console.warn('arena shop', e); }
const keep = () => {
  if (mode() === 'server') { S.eco.wear = { frame: st.frame, title: st.title, skin: st.skin }; saveGame(); }
  else if (mode() === 'local') try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}
};
// the server's answer: Medals, matches of today, what was bought. Only things the player owns can be worn
function take(a) {
  if (!a) return; const was = known && JSON.stringify(st), w = S.eco.wear || {}, own = a.own || {}, of = (id) => (own[id] ? id : null), skin = {}; for (const k of SK) if (own[k] && w.skin?.[k]) skin[k] = true;
  st = { ...NEW(), medals: a.medals, n: a.n, won: a.won, got: a.got || {}, own, frame: of(w.frame), title: of(w.title), skin };
  dayEnd = Date.now() + a.day_left * 1000; weekEnd = Date.now() + a.week_left * 1000; known = true; if (JSON.stringify(st) !== was) mend();
}
// show new numbers on whatever is open
function mend() { if (shown() && !busy) renderShop(); if (A.on && !A.M && $('arPurseT')) { if (!$('arHow')?.classList.contains('show')) D.pick(); } else plate(); }
const shown = () => $('mShop').classList.contains('show') && (shopCat === 'ARENA' || shopCat === 'ALL'), redraw = () => { if ($('mShop').classList.contains('show')) renderShop(); };
let asking = false, askedAt = 0;
async function refresh(force) { if (mode() !== 'server' || asking || (!force && Date.now() - askedAt < 5000)) return; asking = true; askedAt = Date.now(); try { take(await PXCloud.arenaState()); } catch (e) { console.warn('arena shop', e); } asking = false; askedAt = Date.now(); }
setInterval(() => { if (mode() === 'server' && !document.hidden && Date.now() - askedAt > 30000 && (!known || Date.now() > Math.min(dayEnd, weekEnd))) refresh(true); }, 3000); // once after signing in, then when a day turns
// days and weeks turn at 00:00 UTC (a week on Monday), the same for every player. A clock set back gives nothing again
const dayOf = (t) => new Date(t).toISOString().slice(0, 10), weekOf = (t) => Math.floor((t / 864e5 + 3) / 7);
function roll() { if (mode() !== 'local') return st; const t = Date.now(), d = dayOf(t), w = weekOf(t); let ch = false; if (d > st.day) { st.day = d; st.n = 0; st.won = false; ch = true; } if (w > st.week) { st.week = w; st.got = {}; ch = true; } if (ch) keep(); return st; }
const srv = () => mode() === 'server' && known, dayLeft = () => (srv() ? Math.max(0, dayEnd - Date.now()) : 864e5 - Date.now() % 864e5), weekLeft = () => (srv() ? Math.max(0, weekEnd - Date.now()) : ((weekOf(Date.now()) + 1) * 7 - 3) * 864e5 - Date.now());
const short = (ms) => { const m = Math.ceil(ms / 6e4), h = Math.floor(m / 60); return h >= 24 ? Math.floor(h / 24) + 'D ' + (h % 24) + 'H' : h ? h + 'H ' + (m % 60) + 'M' : m + 'M'; };
const num = (v) => v.toLocaleString('en-US');
const left = (q) => (q.lim ? Math.max(0, q.lim - (st.got[q.id] || 0)) : st.own[q.id] ? 0 : 1);
const worn = (q) => (q.kind === 'skin' ? !!st.skin[q.id] : !!q.kind && st[q.kind] === q.id);
// one finished match on this PC. Giving up pays nothing and costs no paid match
function pay(win, quit) { roll(); if (quit) return { sum: 0, why: 'quit' }; if (st.n >= PAY.matches) return { sum: 0, why: 'day' };
  st.n++; const base = win ? PAY.win : PAY.loss, first = win && !st.won ? PAY.first : 0; if (win) st.won = true; st.medals += base + first; st.all += base + first; keep(); return { sum: base + first, base, first }; }
// a match on the server: begin() when it starts, count() when it was played to the end. One after the other, so a quick rematch
// never closes a match that is still being counted. The server wants a match to last 8 seconds
const nap = (ms) => new Promise((r) => setTimeout(r, ms)); let line = Promise.resolve();
const inLine = (f) => { const p = line.then(f); line = p.catch(() => {}); return p; };
async function tries(f, n) { for (let i = 1; ; i++) try { return await f(); } catch (e) { if (i >= n) throw e; console.warn('arena', e); await nap(1500 * i); } }
function begin(M) { if (mode() !== 'server') return;
  M.ticket = inLine(async () => { let r = await tries(() => PXCloud.arenaStart(1), 3); if (r.no === 'heroes') { saveGame(); await cloudSettle(); r = await PXCloud.arenaStart(1); } take(r.state); return r.match ? { id: r.match, at: Date.now() } : null; }).catch((e) => (console.warn('arena', e), null)); }
function count(M, win) { return inLine(async () => { const t = await M.ticket; if (!t) return { sum: 0, why: 'net' }; await nap(Math.max(0, 9000 - (Date.now() - t.at)));
  const r = await tries(() => PXCloud.arenaFinish(t.id, win), 4); take(r.state); return r.no ? { sum: 0, why: 'net' } : r; }).catch((e) => (console.warn('arena', e), { sum: 0, why: 'net', again: true })); }

/* ---------- pictures ---------- */
const SH = { medal: [36, 46, 10], 'medal-m': [20, 24, 10], mini: [13, 13, 4], frame: [92, 104, 12], 'frame-s': [44, 44, 12], title: [120, 22, 3], 'title-l': [160, 22, 3], faces: [32, 32, 4], heads: [24, 24, 4], item: [44, 44, 13], reward: [120, 40, 1], purse: [76, 20, 1], rays: [240, 240, 4], words: [256, 44, 1] };
const PIC = {}; for (const n of [...Object.keys(SH).map((n) => 's-' + n), ...SK.map((k) => 'a-' + k)]) { const i = PIC[n] = new Image(); i.src = DIR + n + '.png'; }
// a picture from a sheet, z times its size. run = [frames, seconds]: plays that many frames from f on
// the first three goods look like the same things elsewhere in the game: x2 SPEED of the BOOSTS, the Shard, the SUMMON moon. [file, w, h, size in the shop, size in a big window]
const SAME = [['sprites/ui/b-speed.png', 32, 32, 3, 5], ['sprites/shard.png', 30, 48, 2, 3], ['sprites/ui/i-moon.png', 16, 16, 5, 9]], SAMEGLOW = ['#4cc8e8', '#a83cf0', '#d8a030'];
const art = (n, f = 0, css = '', z = 2, run = null) => { if (n === 'item' && SAME[f]) { const [u, w, h, a, b] = SAME[f], k = z > 2 ? b : a; return `<i class="pic" style="width:${44 * z}px;height:${44 * z}px;background:url(${u}) center/${w * k}px ${h * k}px no-repeat;image-rendering:pixelated;${css}"></i>`; } const [w, h, c] = SH[n], W = w * z; return `<i class="pic${run ? ' run' : ''}" style="width:${W}px;height:${h * z}px;background:url(${DIR}s-${n}.png) -${f * W}px 0/${c * W}px ${h * z}px no-repeat;${run ? `--a:-${f * W}px;--b:-${(f + run[0]) * W}px;animation:arRun ${run[1]}s steps(${run[0]}) infinite;` : ''}${css}"></i>`; };
const MI = { medal: 0, shop: 1, check: 2, worn: 3 }, sm = (n) => art('mini', MI[n], 'vertical-align:middle;margin:-8px 2px -6px');
const frameArt = (id, css) => art('frame', FR.indexOf(id) * 4, css, 2, [4, id === 'wildfire' ? .5 : 2.4]), titleArt = (id, css) => `<div class="ttl" style="${css}">${art('title', TI.indexOf(id), 'position:absolute;left:0;top:0')}<span class="ol">${by(id).f}</span></div>`;

const css = document.createElement('style');
css.textContent = `
@keyframes arRun{from{background-position-x:var(--a)}to{background-position-x:var(--b)}}
#arShop{position:absolute;inset:0;z-index:5;background:#140b2a}#arShop .mid{position:absolute;text-align:center;white-space:nowrap}
#shGrid{overflow-x:hidden}#shGrid .pic{display:inline-block;font-style:normal;image-rendering:pixelated}#shGrid .tools .btn,#shGrid #arAll{position:relative}#shGrid .pc.cARENA .art{overflow:hidden}#shGrid .pc.out .art{filter:grayscale(1) brightness(.55)}#shGrid .pc.cARENA .nm{color:#ffe08a}.shMed .pic{font-style:normal}
#shGrid .shSec{position:relative}#shGrid .shSec .tools{position:absolute;right:0;top:-4px;display:flex;gap:6px}#shGrid .shSec .tools .btn{height:32px;font-size:16px}
#ar .ttl{position:absolute;width:240px;height:44px}#ar .ttl span{position:absolute;left:52px;right:20px;top:0;line-height:38px;text-align:center;white-space:nowrap}
#arGot{position:absolute;inset:0;background:rgba(10,4,22,.82);z-index:2}#arGot .pop{animation:arPop .3s steps(5) both}@keyframes arPop{from{transform:scale(.4)}70%{transform:scale(1.12)}}
#ar .coin{position:absolute;pointer-events:none;animation:arCoin .7s steps(9) both}@keyframes arCoin{from{opacity:1}70%{opacity:1}to{opacity:0;transform:translate(var(--x),var(--y))}}`;
document.head.append(css);

/* ---------- the shop: the ARENA SHOP part of the SHOP ---------- */
let box = null, ask = null; // box: the moment after buying, over everything · ask: a dear thing needs a second tap
const front = () => A.team.find((k) => k && S.owned[k]) || S.team[0] || 'ren', me = () => S.uname || 'YOU';
const need = (q) => (q.kind === 'skin' && !S.owned[q.id] ? 'YOU NEED ' + HEROES[q.id].name : null);
const GLOW = { SUPPLIES: '#4c9cf0', FRAMES: '#e8a23c', TITLES: '#e0506a', 'HERO SKINS': '#9a5cf0', 'WON FROM ROKAXI': '#e0506a' };
const badge = () => `<span class="inset shMed">${sm('medal')}<b class="px">${mode() === 'server' && !known ? '...' : num(st.medals)}</b></span>`;
// all = the SHOP shows everything: only the chest and a way here
function shelf(g, all) {
  roll(); refresh(); const head = (t, small, tools = '') => { const h = el(`<div class="shSec ol">${t}<small>${small}</small>${tools}</div>`); g.append(h); return h; };
  const local = mode() === 'local', h = head(sm('medal') + 'ARENA SHOP', '<span>for Arena Medals</span> · <span>' + PxGoods.FEE + '</span>', all || !local || DEMO ? '' : '<span class="tools"><button class="btn ol" id="arTest">TEST +500</button><button class="btn ol" id="arReset">' + (ask === 'reset' ? 'SURE?' : 'RESET') + '</button></span>');
  if (!all && local && !DEMO) { h.querySelector('#arTest').onclick = () => { st.medals += 500; keep(); sfx('coin'); redraw(); }; h.querySelector('#arReset').onclick = () => { if (ask !== 'reset') { ask = 'reset'; return redraw(); } st = NEW(); ask = null; keep(); say('The test shop starts again. Your heroes and Shards stay'); redraw(); }; } // on this PC only, for trying things
  if (window.PxItems) g.append(PxItems.banner());
  if (all) { const b = el('<button class="btn ol" id="arAll" style="grid-column:1/-1;height:44px;background:#7d4fe6">SEE EVERYTHING IN THE ARENA SHOP</button>'); b.onclick = () => { shopCat = 'ARENA'; sfx('up'); renderShop(); $('shGrid').scrollTop = 0; }; g.append(b); return; }
  const SMALL = { SUPPLIES: 'new in ' + short(weekLeft()), FRAMES: 'round your face in the Arena', TITLES: 'under your name in the Arena', 'HERO SKINS': 'looks only, the same stats', 'WON FROM ROKAXI': 'it can not be bought' };
  ITEMS.forEach((q, i) => {
    if (q.raid && !st.own[q.id] && !(window.RokaxiWorld && RokaxiWorld.isOpen)) return; // his world is not open yet
    if (i % 3 === 0) head(q.g, SMALL[q.g]);
    const n = left(q), own = !!st.own[q.id], on = worn(q), no = need(q), out = !own && !n, win = q.raid && !own, poor = st.medals < q.p, c = el(`<div class="pc rare cARENA${on ? ' own' : ''}${out ? ' out' : ''}" data-i="${q.id}"><div class="art" style="background:radial-gradient(circle at 50% 46%,${SAMEGLOW[i] || GLOW[q.g]}66,#160c30 72%)">${art('item', i)}</div><div class="nm ol">${q.f}</div><div class="ds ol">${q.lim ? `<span style="color:${n ? '#7dff8a' : '#ff9aa8'}">${n} OF ${q.lim} LEFT</span><br>` : own ? `<span style="color:#7dff8a">${on ? 'IN USE' : 'YOURS'}</span><br>` : win ? '<span style="color:#ffd84a">NOT FOR SALE</span><br>' : ''}${q.d}</div></div>`);
    const b = (t, col, fn, dis) => { const z = el(`<button class="btn buy ol" style="${col ? 'background:' + col : ''}" data-buy="${q.id}">${t}</button>`); if (dis) z.disabled = true; z.onclick = fn; c.append(z); };
    if (busy) b('ONE MOMENT...', '', null, 1);
    else if (mode() === 'out') b(WALLET ? 'NOT CONNECTED' : 'SIGN IN FIRST', '', null, 1);
    else if (mode() === 'server' && !known) b('LOADING...', '', null, 1);
    else if (q.raid && own && no && !on) b(no, '', null, 1);
    else if (win) { const [w, all] = RokaxiWorld.progress; b(w + ' / ' + all + ' WINS', '', null, 1); if (mode() === 'local' && !ON_SITE) b('TRY IT (PREVIEW)', '#7a48d8', () => { won(q.id); sfx('star'); }); }
    else if (own) b(on ? 'TAKE IT OFF' : sm('check') + 'WEAR IT', on ? '#6a5cc8' : '', () => wear(q));
    else if (out) b('SOLD OUT', '', null, 1);
    else if (no) b(no, '', null, 1);
    else if (ask === q.id) b('TAP AGAIN TO BUY', '#e0a028', () => buy(q));
    else b(sm('medal') + num(q.p), poor ? '#5a5474' : '', () => { if (poor) { sfx('no'); return say('You need ' + num(q.p - st.medals) + ' more Medals. Win them in the Arena'); } if (q.p >= 400) { ask = q.id; sfx('tap'); redraw(); } else buy(q); });
    g.append(c);
  });
  g.append(el(`<div class="shSec ol" style="background:none;color:#b8b0dc">${sm('medal')}WIN +${PAY.win} · LOSS +${PAY.loss} · FIRST WIN +${PAY.first} · ${PAY.matches} A DAY<br>TODAY ${st.n}/${PAY.matches}</div>`));
}
const purse = (css) => `<div class="purse" style="position:absolute;width:152px;height:40px;${css}">${art('purse', 0, 'position:absolute;left:0;top:0')}${art('mini', 0, 'position:absolute;left:12px;top:7px')}<div class="at p16 ol" style="right:14px;top:10px;color:#ffd84a">${mode() === 'server' && !known ? '...' : st.medals > 99999 ? '99K+' : num(st.medals)}</div></div>`;
function wear(q) { const on = worn(q); ask = null; if (q.kind === 'skin') st.skin[q.id] = !on; else st[q.kind] = on ? null : q.id; keep(); sfx(on ? 'tap' : 'star'); redraw(); }

// a skin that was won, not bought: the server has written it down already. It is put on right away
function won(k) { const w = S.eco.wear || {}; if (mode() === 'local') { st.own[k] = 1; st.skin[k] = true; keep(); } else if (mode() === 'server') { S.eco.wear = { ...w, skin: { ...(w.skin || {}), [k]: true } }; saveGame(); refresh(true); } redraw(); }

/* ---------- buying ---------- */
let busy = false;
const NO = { 'sold out': 'Sold out for this week', yours: 'You have this already', hero: 'You need this hero first', poor: 'Not enough Medals', 'not for sale': 'This is not for sale now. Reload the page' };
// the server takes the Medals and hands out the supplies; heroes a skin needs must be in its save, so the newest save goes first
async function buyOnline(q) {
  busy = true; redraw(); let r = null, hero = null, why = '';
  try { if (!q.kind || q.kind === 'skin') { saveGame(); await cloudSettle(); } if (mode() !== 'server') throw new Error('the connection was lost'); r = await PxGoods.withFee(() => PXCloud.arenaBuy(q.id), 'game'); if (!r.ok) why = r.why || NO[r.no] || 'The server said no'; }
  catch (e) { console.warn('arena shop', e); why = '☁️ The server did not answer. If the Medals are gone, what you bought arrives with your next save'; }
  if (r?.ok && q.kind) S.eco.wear = { frame: st.frame, title: st.title, skin: { ...st.skin }, ...(q.kind === 'skin' ? { skin: { ...st.skin, [q.id]: true } } : { [q.kind]: q.id }) }; // a new look is put on right away
  if (r?.ok) { for (const p of r.pending) { const g = takeRoll(p, p === r.pending.at(-1)); if (p === r.pending.at(-1)) hero = g[0]; else if (g.length) toast('✨ From your last summon: ' + g.map((h) => HEROES[h.k].name).join(', ')); } saveGame(); cloudPush(true); }
  if (r) take(r.state); else { known = false; refresh(true); } busy = false; redraw(); if (why) return sfx('no'), say(why); if ($('mShop').classList.contains('show')) got(q, hero); else (A.on ? say : toast)(q.f + ': it is yours!');
}
function buy(q) {
  roll(); ask = null; if (busy || mode() === 'out' || left(q) < 1 || st.medals < q.p || need(q)) return sfx('no'), redraw(); if (mode() === 'server') return buyOnline(q);
  st.medals -= q.p; if (q.lim) st.got[q.id] = (st.got[q.id] || 0) + 1; else st.own[q.id] = 1; keep(); let hero = null;
  if (q.id === 'speed') { moreSpeed(1); saveGame(); }
  if (q.id === 'shard') { S.shard++; saveGame(); }
  if (q.id === 'summon') hero = takeHeroes(rollHere(1))[0];
  if (q.kind === 'skin') st.skin[q.id] = true, keep(); else if (q.kind) st[q.kind] = q.id, keep(); // a new look is put on right away
  redraw(); got(q, hero);
}
async function got(q, h) { // the moment after buying, over the shop
  await load(); if (A.on || box) return; root.innerHTML = ''; root.classList.add('show'); box = el('<div id="arShop"></div>'); root.append(box);
  const o = el('<div id="arGot"></div>'); box.append(o); sfx(h && (h.r === 'L' || h.r === 'M') ? 'sumFanfare' : 'star'); const put = (s) => { const e = el(s); o.append(e); return e; }, mid = (y, t, c, k = '') => put(`<div class="mid ol ${k}" style="left:0;width:960px;top:${y}px;color:${c}">${t}</div>`);
  put(art('rays', 0, 'position:absolute;left:240px;top:-22px', 2, [4, .6])); put(art('words', 0, 'position:absolute;left:224px;top:14px').replace('"pic"', '"pic pop"'));
  if (h) { const c = put('<canvas class="pop" width="76" height="88" style="position:absolute;left:404px;top:130px;width:152px;height:176px"></canvas>'); let t = 2.6; const beat = () => { if (!c.isConnected) return; portrait(c, h.k, t += .09, 1); setTimeout(beat, 90); }; beat(); }
  else if (q.kind === 'skin') { const c = put('<canvas class="pop" width="76" height="88" style="position:absolute;left:404px;top:130px;width:152px;height:176px"></canvas>'); let t = 1.4; const beat = () => { if (!c.isConnected) return; portrait(c, q.id, t += .09); setTimeout(beat, 90); }; beat(); }
  else if (q.kind === 'frame') { const c = put('<canvas width="76" height="88" style="position:absolute;left:404px;top:126px;width:152px;height:176px"></canvas>'); portrait(c, front(), 0); put(frameArt(q.id, 'position:absolute;left:388px;top:110px')); }
  else put(art('item', at(q.id), 'position:absolute;left:392px;top:132px', 4).replace('"pic"', '"pic pop"'));
  if (h) { mid(318, HEROES[h.k].name, RAR[h.r].c, 'p16'); mid(344, (h.r === 'L' ? 'LEGEND' : RAR[h.r].n) + ' · ' + (h.isNew ? 'NEW HERO!' : 'DUPE ' + h.dupe + '/' + h.need + ' FOR A STAR'), h.isNew ? '#ffd84a' : '#9fe7ff'); }
  else if (q.kind === 'title') put(titleArt(q.id, 'left:360px;top:322px')); else { mid(326, q.f, '#ffd84a', 'p16'); }
  mid(380, q.id === 'speed' ? 'x2 speed: ' + passLeft('speed') : q.id === 'shard' ? 'You have ' + num(S.shard) + (S.shard === 1 ? ' Shard' : ' Shards') + ' now' : h || q.id === 'summon' ? 'You find it with your heroes' : q.kind === 'skin' ? HEROES[q.id].name + ' wears it in the Arena now' : 'You wear it in the Arena now', '#d6d2e8');
  const shut = () => { box = null; root.classList.remove('show'); root.innerHTML = ''; sfx('tap'); redraw(); }; button(380, 424, 200, 56, 'OK', 'gold', shut, o).id = 'arGotOk';
}

/* ---------- in the Arena ---------- */
// on the team screen: the Medals. They are spent in the SHOP
function team(ui) { roll(); refresh(); const p = el(purse('left:574px;top:1px')); p.id = 'arPurseT'; p.onclick = () => say('Spend your Medals in the SHOP: ARENA SHOP'); ui.append(p); }
// on the VS screen: the face, name, frame and title of the player on the left and of the opponent on the right (o: what the server told, k: the first of their team)
const faceImg = (k, skin = st.skin) => (skin[k] && SK.includes(k) && PIC['s-faces'].naturalWidth ? [PIC['s-faces'], SK.indexOf(k)] : [IMG['u-faces'], ORDER.indexOf(k)]);
function vs(g, t, o, ok) { if (o) return vsFoe(g, t, o, ok); const k = front(), [i, f] = faceImg(k), y = 10; g.fillStyle = '#0e0716'; if (!st.frame) { g.fillRect(12, y + 4, 36, 36); g.fillStyle = '#79b0ff'; g.fillRect(13, y + 5, 34, 34); } g.drawImage(i, f * 32, 0, 32, 32, 14, y + 6, 32, 32);
  if (st.frame) g.drawImage(PIC['s-frame-s'], (FR.indexOf(st.frame) * 4 + Math.floor(t * 8) % 4) * 44, 0, 44, 44, 8, y, 44, 44);
  txt(me(), 58, y + (st.title ? (me().length > 10 ? 14 : 15) : 28), '#d4ecff', me().length > 10 ? 8 : 16, 'left'); if (st.title) { g.drawImage(PIC['s-title-l'], TI.indexOf(st.title) * 160, 0, 160, 22, 54, y + 21, 160, 22); txt(by(st.title).f, 140, y + 34, '#ffffff'); } return true; }
function vsFoe(g, t, o, k) { const [i, f] = faceImg(k, o.skin || {}), y = 10, X = 480 - 62, F = FR.includes(o.frame) && o.frame, Ti = TI.includes(o.title) && o.title, nm = o.name, z = nm.length > 8 ? 8 : 16; g.fillStyle = '#0e0716'; if (!F) { g.fillRect(432, y + 4, 36, 36); g.fillStyle = '#ff8a8a'; g.fillRect(433, y + 5, 34, 34); }
  g.save(); g.translate(466, y + 6); g.scale(-1, 1); g.drawImage(i, f * 32, 0, 32, 32, 0, 0, 32, 32); g.restore(); if (F) g.drawImage(PIC['s-frame-s'], (FR.indexOf(F) * 4 + Math.floor(t * 8) % 4) * 44, 0, 44, 44, 428, y, 44, 44);
  txt(nm, X + 4, y + (Ti ? (z < 16 ? 14 : 15) : z < 16 ? 25 : 28), '#ffe0d0', z, 'right'); if (Ti) { g.drawImage(PIC['s-title'], TI.indexOf(Ti) * 120, 0, 120, 22, X - 114, y + 21, 120, 22); txt(by(Ti).n, X - 54, y + 34, '#ffffff'); } return true; }
// on the result screen: what the match paid
let paidFor = null, paid = null, seat = null;
function result({ e, P, M, win, best }) {
  if (paidFor !== M) { paidFor = M; paid = null; const on = mode();
    if (M.quit) paid = { sum: 0, why: 'quit' }; else if (on === 'local') paid = pay(win, false); else if (on === 'out' || !M.ticket) paid = { sum: 0, why: 'out' }; else send(M, win); }
  seat = { e, P, M }; payPlate(win);
  plate();
  if (st.frame && !best.side) { for (const q of P.querySelectorAll(':scope>.at')) if (q.style.left === '22px') q.style.top = ({ '16px': '9px', '226px': '235px', '250px': '257px' })[q.style.top] || q.style.top; P.append(el(frameArt(st.frame, 'position:absolute;left:6px;top:26px;pointer-events:none'))); }
  return true;
}
const send = (M, win) => count(M, win).then((r) => { if (paidFor === M) paid = r; if (seat?.M === M && seat.e.isConnected) { payPlate(win); plate(); } else if (r.sum) (A.on ? say : toast)('+' + r.sum + ' Medals from your last match'); });
// the plate at the top right: what the match paid, or why it paid nothing. While the server counts, it says so
function payPlate(win) {
  const { e, M } = seat; $('arPay')?.remove(); const w = el(`<div id="arPay" class="fade" style="position:absolute;left:712px;top:3px;width:240px;height:80px">${art('reward', 0, 'position:absolute;left:0;top:0')}</div>`); e.append(w);
  w.onclick = () => { if (paid?.again) { paid = null; payPlate(win); send(M, win); } };
  if (!paid) { w.append(el(art('medal-m', 0, 'position:absolute;left:18px;top:16px;filter:grayscale(1) brightness(.6)'))); label(86, 12, 'MEDALS', '#b8b0dc', '', w); label(86, 34, 'COUNTING...', '#8f88c0', '', w); return; }
  if (paid.sum) { w.append(el(art('medal-m', 0, 'position:absolute;left:18px;top:16px', 2, [10, 1.2]))); const n = label(86, 12, '+0', '#ffd84a', 'p16', w); label(86 + 22 + String(paid.sum).length * 16, 14, 'MEDALS', '#ffd84a', '', w); label(86, 36, (win ? 'WIN +' : 'LOSS +') + paid.base, '#d6d2e8', '', w); if (paid.first) label(86, 54, 'FIRST WIN +' + paid.first, '#7dff8a', '', w); else label(86, 54, 'TODAY ' + st.n + '/' + PAY.matches, '#8f88c0', '', w);
    let v = 0; const up = () => { if (!n.isConnected) return; v = Math.min(paid.sum, v + Math.max(1, Math.round(paid.sum / 14))); n.textContent = '+' + v; if (v < paid.sum) { sfx('coin'); setTimeout(up, 45); } else if (!seat.done) { seat.done = 1; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const c = el(art('mini', 0, `left:26px;top:26px;--x:${Math.round(Math.cos(a) * 70)}px;--y:${Math.round(Math.sin(a) * 54)}px`)); c.classList.add('coin'); w.append(c); setTimeout(() => c.remove(), 750); } } }; setTimeout(up, 350); }
  else { const [a, b = ''] = { quit: ['YOU GAVE UP'], day: ['PRACTICE', 'IN ' + short(dayLeft())], out: WALLET ? ['OFFLINE'] : ['SIGN IN', 'TO GET THEM'], net: paid.again ? ['NO ANSWER', 'TAP TO RETRY'] : ['NOT COUNTED'] }[paid.why];
    w.append(el(art('medal-m', 0, 'position:absolute;left:18px;top:16px;filter:grayscale(1) brightness(.6)'))); label(86, 12, 'NO MEDALS', '#b8b0dc', '', w); label(86, 34, a, '#8f88c0', '', w); label(86, 54, b, paid.again ? '#ffd84a' : '#8f88c0', '', w); }
}
const plate = () => { if (!seat?.P.isConnected) return; seat.P.querySelector('#arPurse')?.remove(); const b = el('<div id="arPurse"></div>'); label(22, 326, sm('medal') + (srv() || mode() === 'local' ? num(st.medals) : '-'), '#ffd84a', '', b); label(22, 344, 'TODAY ' + st.n + '/' + PAY.matches, '#8f88c0', '', b); seat.P.append(b); };
// a hero the player dressed up, as a whole model and as a face.
const skin = (k) => { const i = SK.includes(k) && st.skin[k] && PIC['a-' + k]; return i && i.naturalWidth ? i : null; };
const foeSkin = (k, w) => { const i = w?.[k] && SK.includes(k) && PIC['a-' + k]; return i && i.naturalWidth ? i : null; }; // the same for an opponent
const face = (n, k, css, w) => ((w || st.skin)[k] && SK.includes(k) ? art(n, SK.indexOf(k), css) : null);
if (!ON_SITE) { const way = el(ic('<button class="btn ol" id="devShop" style="display:block;margin:6px 10px 0;height:34px;background:#7a48d8">🏪 ARENA SHOP (TEST)</button>')); way.onclick = () => { $('devP').classList.remove('show'); openShop('ARENA'); }; $('devBody').before(way); }
window.ArenaShop = { art, won, purse, badge, shelf, redraw, spend: (n) => { st.medals -= n; keep(); }, get known() { return mode() !== 'server' || known; }, begin, mode, refresh, take, open: () => openShop('ARENA'), skin, foeSkin, face, team, vs, result, pay, ITEMS, PAY, get st() { return st; } };
})();
