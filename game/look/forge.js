// PIXELORIA — THE FORGE: 3 items and 20,000 MAGIC FIRE make another item one level stronger, up to +15.
// The rules and the odds are in look/item-data.js (UP). Up to +5 it always works, from +6 it can fail, from +11 a failed try breaks the item,
// unless the player adds 1 Shard as PROTECTION: then it only fails. The Shard is used in every protected try.
// This file is a page of the HERO ITEMS screen (look/items.js, page 'forge') and draws itself. Pictures: tools/forge-art.mjs (Pixelorama).
// Signed in, the server rolls every try and takes the price (item_forge in supabase/forge.sql). Played on this PC or in the demo, this file rolls.
(() => {
const C = window.PxItems?.kit; if (!C) return console.warn('FORGE left out: the items are not loaded');
const { X, SF, el, at, art, icon, iconOf, sg, pic, button, plus, price, num, nm, fits, say, RK, IR, BY, STATS, SLOT, SLOTS, FG } = C, U = X.UP;
const SZ = { fire: [92, 84, 8], hammer: [104, 104, 5], slot: [48, 48, 3], crack: [44, 44, 4], word: [172, 38, 4], sign: [13, 13, 1] };
const fg = (n, f = 0, css = '', z = 2) => { const [w, h, c] = SZ[n]; return `<i class="pic" style="width:${w * z}px;height:${h * z}px;background:url(${FG}f-${n}.png) -${f * w * z}px 0/${c * w * z}px ${h * z}px no-repeat;${css}"></i>`; };
for (const n of ['bg', 'up', ...Object.keys(SZ)]) new Image().src = FG + 'f-' + n + '.png';
const sprites = new Image(); sprites.src = 'look/item-art/i-items.png?51';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), rnd = (a, b) => a + Math.random() * (b - a), any = (L) => L[Math.floor(Math.random() * L.length)];

if (typeof SFX === 'object') Object.assign(SFX, {
  fgDrop: () => { tone(420, .09, 'square', .05, .5); noise(.12, .07, 1800); },
  fgHit: () => { noise(.09, .24, 2600); tone(1870, .3, 'triangle', .07, .92); tone(2790, .16, 'square', .018, .95); tone(120, .14, 'sine', .3, .5); },
  fgHush: () => { tone(160, .8, 'sawtooth', .04, 3.4); noise(.8, .035, 3000); },
  fgUp: () => { noise(.3, .12, 1500); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .26, 'triangle', .1, 1, i * .055)); [1047, 1319, 1568].forEach((f) => tone(f, .7, 'triangle', .04, 1, .3)); },
  fgFail: () => { noise(.7, .12, 700); tone(300, .5, 'triangle', .09, .5); tone(220, .6, 'triangle', .08, .55, .14); },
  fgBreak: () => { noise(.55, .28, 1300); noise(.9, .16, 200); tone(70, .9, 'sawtooth', .14, .5); [1400, 1130, 860, 620].forEach((f, i) => tone(f, .1, 'square', .035, .6, .05 + i * .06)); },
});

const css = document.createElement('style');
css.textContent = `
#fgS{position:absolute;inset:0;background:url(${FG}f-bg.png) 0 0/960px 540px}#fgS .mid{position:absolute;text-align:center;white-space:nowrap}#fgS .wrap{white-space:normal;line-height:18px}#fgS .ub.sq>*{margin:0}
#fgM{position:absolute;left:328px;top:60px;width:352px;height:464px;overflow:hidden}#fgM .fire{animation:fgFire .72s steps(8) infinite}@keyframes fgFire{to{background-position-x:-${92 * 8 * 2}px}}
#fgG{position:absolute;left:16px;top:106px;width:288px;height:358px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;font-size:0;scrollbar-color:#6a5cff #181232}#fgG::-webkit-scrollbar{width:10px}#fgG::-webkit-scrollbar-track{background:#181232}#fgG::-webkit-scrollbar-thumb{background:#6a5cff;border:2px solid #181232}
#fgG .c{position:relative;display:inline-block;width:88px;height:112px;margin-right:4px;vertical-align:top;cursor:pointer;font-size:16px}#fgG .c:hover>.pic{filter:brightness(1.15)}#fgG .c .t{position:absolute;left:-2px;right:-2px;top:88px;line-height:20px;text-align:center;white-space:nowrap;letter-spacing:-1px}#fgG .c .gr{position:absolute;right:8px;top:4px;line-height:20px}
#fgG .in{position:absolute;inset:0 0 24px;background:rgba(150,60,10,.6);box-shadow:inset 0 0 0 4px #ffb13b;display:flex;align-items:center;justify-content:center;font:24px/24px 'Press Start 2P',monospace;color:#fff0a8}#fgG .none{position:static;transform:none;width:auto;padding-top:90px;font-size:16px;line-height:22px;text-align:center;color:#b8b0dc}
#fgI{position:absolute;left:110px;top:38px;width:132px;height:132px;cursor:pointer;transition:transform .26s steps(7)}#fgI.down{transform:translateY(76px) scale(.6667)}#fgI>div{position:absolute;inset:0}#fgI.idle>div{animation:fgBob 2.4s steps(12) infinite}@keyframes fgBob{50%{transform:translateY(-8px)}}#fgI.hot>div{filter:brightness(1.6) sepia(.7) saturate(2.6) hue-rotate(-14deg)}#fgI.white>div{filter:brightness(6) saturate(0);animation:fgShk .1s steps(2) infinite}@keyframes fgShk{0%{transform:translate(-4px,0)}50%{transform:translate(4px,0)}}
#fgI .q{display:flex;align-items:center;justify-content:center;background:#0e0716b0;box-shadow:inset 0 0 0 4px #6a5cff;color:#cfc8ff;font:48px/48px 'Press Start 2P',monospace}
#fgM .s{position:absolute;top:356px;width:96px;height:96px;cursor:pointer}#fgM .s:hover{filter:brightness(1.2)}#fgM .s>div{position:absolute;left:4px;top:4px}
#fgH{position:absolute;z-index:3;left:104px;top:-44px}#fgS.shake{animation:fgSh .1s steps(2) 2}@keyframes fgSh{0%{transform:translate(-4px,4px)}50%{transform:translate(4px,-2px)}}
#fgF{position:absolute;inset:0;width:960px;height:540px;image-rendering:pixelated;pointer-events:none;z-index:6}#fgW{position:absolute;inset:0;z-index:7;cursor:pointer}#fgW .w{position:absolute;left:332px;top:242px;width:344px;height:76px;animation:fgPlate .34s steps(8) both}@keyframes fgPlate{0%{clip-path:inset(0 50%);filter:brightness(3)}60%{clip-path:inset(0 0);filter:brightness(3)}100%{clip-path:inset(0 0);filter:none}}#fgW .mid{left:328px;width:352px;background:#0e0716d0;line-height:24px;animation:itIn .24s steps(4) .16s both}@keyframes itIn{0%{transform:translateY(14px);opacity:0}}
#fgR{position:absolute;left:0;top:0}#fgR .big{font-family:'Press Start 2P',monospace;font-size:32px;line-height:36px}#fgR .big.far{font-size:24px}#fgR .go div{line-height:22px;text-align:center}#fgR .bar{position:absolute;left:716px;top:270px;width:216px;height:16px;background:#0e0716;box-shadow:0 0 0 2px #0e0716,0 0 0 4px #6a5cff}#fgR .bar i{display:block;height:100%;background:linear-gradient(#fff8 0 4px,transparent 4px),var(--c)}#fgR .new{animation:fgNew .5s steps(4) 3}@keyframes fgNew{50%{filter:brightness(2)}}
#fgR .go.can:not(:disabled){animation:fgGo 1.2s steps(4) infinite}@keyframes fgGo{50%{filter:brightness(1.25)}}#fgR .fgRow span{position:static}#fgR .fgRow{position:absolute;left:712px;width:224px;display:flex;justify-content:space-between;line-height:20px;white-space:nowrap}`;
document.head.append(css);

/* ---------- what is on the anvil ---------- */
const F = { id: 0, mats: [], auto: false, sure: false, safe: false, slot: 'all', way: 'inv', top: 0, note: '', fresh: false };
let S0 = null, run = null, playing = false; // S0: the page while it is open · run: the picture loop · playing: a try is being shown
const items = () => PxItems.items, find = (id) => items().find((i) => i.id === id), it = () => find(F.id), usable = (i) => !i.p && !i.w, to = () => X.lvl(it()) + 1, full = (i) => X.lvl(i) >= U.max;
const cheap = (a, b) => RK.indexOf(BY[a.k].rar) - RK.indexOf(BY[b.k].rar) || X.quality(a) - X.quality(b) || a.id - b.id;
const fuels = () => (it() && !full(it()) ? items().filter((i) => i.id !== F.id && X.fuel(i, to())).sort(cheap) : []);
const strong = (a, b) => full(a) - full(b) || !!b.h - !!a.h || RK.indexOf(BY[b.k].rar) - RK.indexOf(BY[a.k].rar) || X.lvl(b) - X.lvl(a) || X.quality(b) - X.quality(a);
const plain = () => fuels().filter((i) => !X.dear(i)), dear = () => F.mats.map(find).filter((i) => i && X.dear(i)); // LEGEND or better is never put in by itself
const fill = () => { const L = plain().filter((i) => !F.mats.includes(i.id)); while (F.mats.length < U.need && L.length) F.mats.push(L.shift().id); };
function tidy() { if (!it() || !usable(it())) { F.id = 0; F.mats = []; } const ok = new Set(fuels().map((i) => i.id)); F.mats = F.mats.filter((id) => ok.has(id)); if (F.auto) fill(); }
const shielded = () => F.safe && !!it() && X.risky(to(), it()), bare = () => X.risky(to(), it()) && !F.safe; // PROTECTION is on for this try · this try can break the item
const choose = (id) => { F.id = id; F.mats = []; F.sure = F.safe = false; F.top = 0; F.fresh = false; };
const tap = (f) => () => { if (playing) return; F.sure = false; F.fresh = false; f(); sfx('tap'); draw(); };

/* ---------- the page ---------- */
function draw(box) {
  if (box && S0?.parentNode !== box) { box.innerHTML = ''; S0 = el('<div id="fgS"></div>'); box.append(S0); S0.append(el('<div id="fgT"></div>'), el('<div id="fgL"></div>'), el('<div id="fgM"></div>'), el('<div id="fgR"></div>'), el('<canvas id="fgF" width="480" height="270"></canvas>')); smithy(); loop(); }
  if (!S0?.isConnected || playing) return; tidy(); head(); left(); scene(); right();
}
const mid = (into, x, w, y, t, c = '#fff', k = '') => { const e = el(`<div class="mid ${k}" style="left:${x}px;width:${w}px;top:${y}px;color:${c}">${t}</div>`); into.append(e); return e; };
function head() {
  const T = S0.querySelector('#fgT'); T.innerHTML = ''; T.append(el(pic('head', 0, 'position:absolute;left:0;top:0').replace('"pic', '"wd pic')), el('<div class="at p16" style="left:16px;top:10px;color:#ffd84a">THE FORGE</div>'));
  if (C.mode() === 'local' && (!(typeof DEMO !== 'undefined' && DEMO) || GAME_VER === 'dev')) { const b = button(190, 0, 250, 42, 'TEST: 30 ITEMS + 5M', 'violet', () => { if (playing) return; for (let n = 0; n < 30 && C.loc.items.length < X.BAG; n++) { let i = X.open(); for (let k = 0; k < 40 && BY[i.k].rar !== (n % 2 ? 'E' : 'R'); k++) i = X.open(); C.loc.items.unshift({ id: C.loc.id++, ...i }); } S.eco.game += 5e6; sfx('coin'); C.take(); saveGame(); draw(); }, T); b.id = 'fgTest'; }
  T.append(el(`<div style="${at(714, 1)}width:176px;height:40px">${art('purse', 0, at(0, 0))}${art('sign', 5, at(10, 7))}<div class="at p16" style="right:14px;top:10px;color:#ffd84a">${price(ecoBal())}</div></div>`));
  button(900, 0, 54, 42, D_x, 'grey', () => C.close(), T).id = 'itX';
}
const D_x = C.D.kit.mi('x');
// left: which item, and then what is burned for it
function left() {
  const P = S0.querySelector('#fgL'), i = it(), g0 = P.querySelector('#fgG'), key = [F.id, F.slot].join(), top = P.__k === key && g0 ? g0.scrollTop : 0; P.__k = key; P.innerHTML = ''; const g = el('<div id="fgG"></div>');
  if (!i) {
    ['all', ...SLOT].forEach((s, n) => { const b = button(14 + n * 42, 60, 44, 38, sg(s, 'margin:-4px 0'), F.slot === s ? 'gold' : 'grey', tap(() => { F.slot = s; }), P); b.classList.add('sq'); b.title = s === 'all' ? 'EVERYTHING' : SLOTS[s]; }); P.append(g);
    const L = items().filter((q) => usable(q) && !BY[q.k].one && (F.slot === 'all' || BY[q.k].slot === F.slot)).sort(strong);
    for (const q of L) g.append(cell(q, sg(BY[q.k].stat) + plus(X.pct(q.v, q.u, BY[q.k].stat)), '', tap(() => { choose(q.id); if (F.auto) fill(); })));
    if (!L.length) g.append(el(`<div class="none">${!C.known ? 'LOADING...' : items().length ? 'NOTHING FOR THIS SLOT YET.' : 'YOUR BAG IS EMPTY.<br>ITEMS COME OUT OF<br>THE ARENA CHEST.'}</div>`)); mid(P, 12, 296, 478, 'CHOOSE AN ITEM TO UPGRADE', '#ffd84a');
  } else {
    const L = fuels(); mid(P, 12, 296, 60, full(i) ? 'NOTHING MORE TO DO' : 'CHOOSE 3 TO BURN', '#ffd84a'); mid(P, 12, 296, 80, full(i) ? 'THIS ITEM IS +' + U.max : to() >= U.epic ? '<span style="color:#d79bff">EPIC</span> OR BETTER FROM +' + U.epic + ' ON' : 'ANY ITEM THAT IS NOT WORN', '#b8b0dc'); P.append(g);
    for (const q of L) { const n = F.mats.indexOf(q.id); g.append(cell(q, sg(BY[q.k].stat) + plus(X.pct(q.v, 0, BY[q.k].stat)), n >= 0 ? `<div class="in">${n + 1}</div>` : '', () => { if (playing) return; if (n < 0 && F.mats.length >= U.need) { sfx('no'); return say('The forge takes ' + U.need + ' items. Tap one to take it out'); } tap(() => { F.auto = false; n >= 0 ? F.mats.splice(n, 1) : F.mats.push(q.id); })(); })); }
    if (!L.length && !full(i)) { const n = el(`<div class="none">NO ITEMS TO BURN.${to() >= U.epic ? '<br>FROM +' + U.epic + ' ON THEY MUST BE<br>EPIC OR BETTER.' : ''}<br>WORN AND UPGRADED ITEMS<br>ARE NEVER USED.</div>`); g.append(n); button(50, 330, 200, 50, sg('chest') + 'ARENA CHEST', 'gold', () => { if (!playing) { sfx('tap'); halt(); C.page('chest'); } }, P).id = 'fgChest'; }
    button(14, 472, 292, 50, 'CHOOSE ANOTHER ITEM', 'grey', tap(() => { choose(0); }), P).id = 'fgOther';
  }
  g.scrollTop = top;
}
const cell = (q, t, over, fn) => { const c = el(`<div class="c" title="${nm(q)}">${iconOf(q, 0, 0)}${q.h ? `<div style="${at(50, 48)}width:34px;height:36px;overflow:hidden">${pic('heads', C.D.kit.ORDER.indexOf(q.h), at(-8, -6))}</div>` : ''}${C.grade(q)}<div class="t">${t}</div>${over}</div>`); c.dataset.id = q.id; c.onclick = fn; return c; };
// the middle: the fire, the item over the anvil and the three sockets
function smithy() { S0.querySelector('#fgM').innerHTML = `<div class="fire pic" style="position:absolute;left:84px;top:58px;width:184px;height:168px;background:url(${FG}f-fire.png) 0 0/${92 * 8 * 2}px 168px no-repeat"></div><div id="fgY"></div><div id="fgI"></div><div id="fgX"></div>`; }
function scene() {
  const i = it(), I = S0.querySelector('#fgI'), Z = S0.querySelector('#fgX'); I.className = 'idle'; I.style.visibility = ''; I.innerHTML = i ? `<div>${iconOf(i, 0, 0, 3)}</div>` : '<div class="q ol">?</div>'; I.onclick = tap(() => { choose(0); }); I.title = i ? 'Choose another item' : ''; Z.innerHTML = ''; S0.querySelector('#fgY').innerHTML = '';
  for (let n = 0; n < U.need; n++) { const m = find(F.mats[n]), s = el(`<div class="s" style="left:${16 + n * 112}px">${fg('slot', m ? 2 : i && to() >= U.epic && !full(i) ? 1 : 0, at(0, 0))}${m ? `<div>${icon(m.k, 0, 0)}</div>` : ''}</div>`); s.onclick = () => { if (playing) return; if (m) return tap(() => { F.auto = false; F.mats.splice(n, 1); })(); if (!i) { sfx('no'); return say('First choose the item you want to upgrade'); } if (!fuels().length) { sfx('no'); return say('You have no item that can be burned here'); } if (!plain().some((q) => !F.mats.includes(q.id))) { sfx('no'); return say('Only LEGEND or better is left: tap one in the list if you want to burn it'); } tap(fill)(); }; Z.append(s); }
}
// right: what it does, the odds, the price
const paint = (p) => (p >= 100 ? '#3fbf5a' : p >= 80 ? '#a8d83a' : p >= 65 ? '#f2b632' : '#e8483f');
function right() {
  const P = S0.querySelector('#fgR'), i = it(); P.innerHTML = '';
  if (!i) {
    mid(P, 700, 248, 64, 'HOW IT WORKS', '#ffd84a', 'p16'); mid(P, 708, 232, 92, `BURN <b style="font-weight:normal;color:#ffb13b">3 ITEMS</b> AND PAY ${sg('token')}<b style="font-weight:normal;color:#ffd84a">${num(U.fee)}</b> TO MAKE AN ITEM STRONGER.`, '#e0d8f0', 'wrap'); mid(P, 700, 248, 158, 'EACH +1 IS +10% POWER', '#7dff8a');
    const row = (y, a, b, c) => P.append(el(`<div class="fgRow" style="top:${y}px"><span>${a}</span><span style="color:${c}">${b}</span></div>`)); let y = 192; row(y, 'UPGRADE', 'CHANCE', '#8f88c0'); y += 22; row(y, '+1 TO +5', '100%', paint(100)); for (let n = 6; n <= U.max; n++) row(y += 20, '+' + n, (X.risky(n) ? '<span style="color:#ff9aa8">CAN BREAK</span> ' : '') + X.chance(n) + '%', paint(X.chance(n)));
    mid(P, 704, 240, 446, 'FROM +11 ON A FAILED TRY BREAKS THE ITEM. ADD 1 SHARD AND IT CAN NOT BREAK!', '#ff9aa8', 'wrap'); return;
  }
  const q = BY[i.k], R = IR[q.rar], u = X.lvl(i), n = u + 1, max = full(i), p = X.chance(n), risk = X.risky(n, i), safe = risk && F.safe, dry = safe && S.shard < U.shield;
  mid(P, 700, 248, 62, q.n, R.c); mid(P, 700, 248, 82, (q.rar === 'C' ? 'RAREST' : R.n) + ' · ' + SLOTS[q.slot] + (i.h ? ' · ' + HEROES[i.h].name : ''), '#b8b0dc');
  mid(P, 700, 248, 108, max ? '+' + u : `<span style="color:#cfe4ff">+${u}</span><span style="font-size:16px;color:#8f88c0;vertical-align:8px"> ▶ </span><span style="color:#ffd84a">+${n}</span>`, '#ffd84a', 'big' + (n > 9 && !max ? ' far' : '') + (F.fresh ? ' new' : ''));
  [[q.stat, i.v], [i.t, i.tv]].forEach(([s, v], k) => { const y = 152 + k * 44, off = i.h && !fits(s, i.h); P.append(el(`<div class="fgRow" style="top:${y}px;color:${off ? '#8f88b4' : '#fff'}"><span>${sg(s)}${STATS[s].n}</span></div>`), el(`<div class="fgRow" style="top:${y + 20}px;justify-content:center;gap:8px"><span style="color:#cfe4ff">+${X.pct(v, u, s)}%</span>${max ? '' : `<span style="color:#8f88c0">▶</span><span style="color:#7dff8a">+${X.pct(v, n, s)}%</span>`}</div>`)); });
  if (max) { mid(P, 704, 240, 270, 'THE STRONGEST IT CAN BE!', '#ff9ae8'); return; }
  mid(P, 712, 224, 244, `CHANCE <span style="color:${paint(p)}">${p}%</span>`); P.append(el(`<div class="bar"><i style="width:${p}%;--c:${paint(p)}"></i></div>`));
  mid(P, 704, 240, 294, p >= 100 ? 'IT ALWAYS WORKS' : risk && !safe ? `${100 - p}% : THE ITEM BREAKS` : `${100 - p}% : FAILS, STAYS +${u}`, p >= 100 ? '#7dff8a' : risk && !safe ? '#ff7a8a' : '#ffcf8a'); mid(P, 704, 240, 314, safe ? 'IT CAN NOT BREAK' : risk ? 'GONE FOR GOOD' : p >= 100 ? '' : 'ITEMS + FEE ARE USED', safe ? '#7dff8a' : risk ? '#ff9aa8' : '#8f88c0');
  const have = ecoBal(), poor = have < U.fee; P.append(el(`<div class="fgRow" style="top:${risk ? 336 : 344}px"><span style="color:${poor ? '#ff9aa8' : '#ffd84a'}">${sg('token')}${num(U.fee)}</span><span style="color:#cfc8ff">+ 0.001 SOL</span></div>`), el(`<div class="fgRow" style="top:${risk ? 356 : 366}px"><span>ITEMS TO BURN</span><span style="color:${F.mats.length < U.need ? '#ff9aa8' : '#7dff8a'}">${F.mats.length} / ${U.need}</span></div>`));
  if (risk) { const s = button(704, 380, 240, 40, (dry ? 'NEED ' : 'PROTECT: ' + (safe ? 'ON' : 'OFF') + ' · ') + U.shield + sg('shard'), dry ? 'orange' : safe ? 'green' : 'blue', tap(() => { F.safe = !F.safe; if (F.safe && S.shard < U.shield) say('You have no Shard. Buy one from other players in the MARKET'); else say(F.safe ? '🔷 A failed try will not break the item. Each try uses ' + U.shield + ' Shard, also when it works. You have ' + num(S.shard) : 'No protection: a failed try breaks the item'); }), P); s.id = 'fgSafe'; s.title = 'With 1 Shard a failed try does not break the item'; }
  const a = button(704, risk ? 422 : 394, 240, risk ? 40 : 44, 'AUTO FILL: ' + (F.auto ? 'ON' : 'OFF'), F.auto ? 'violet' : 'blue', tap(() => { F.auto = !F.auto; if (F.auto && plain().length < U.need) say('Not enough RARE and EPIC items to burn'); }), P); a.id = 'fgAuto'; a.title = 'Puts in the weakest items first, after every try too';
  const ready = F.mats.length === U.need && !poor && !dry, go = button(704, risk ? 464 : 446, 240, risk ? 62 : 76, F.sure ? `<div><span class="p16">SURE?</span><br>${dear().length ? 'BURNS ' + (dear().length > 1 ? dear().length + ' LEGEND+' : 'YOUR ' + IR[BY[dear()[0].k].rar].n) : 'IT CAN BREAK'}</div>` : `<span class="p16">${sign()}FORGE</span>`, F.sure ? 'orange' : ready ? 'gold' : 'grey', forge, P); go.id = 'fgGo'; go.classList.add('go'); if (ready) go.classList.add('can'); if (C.mode() === 'out') { go.disabled = true; go.textContent = WALLET ? 'NOT CONNECTED' : 'SIGN IN FIRST'; }
}
const sign = () => fg('sign', 0, 'vertical-align:middle;margin:-8px 4px -6px 0;');

/* ---------- one try ---------- */
async function forge() {
  const i = it(); if (playing || !i || full(i)) return; if (F.mats.length < U.need) { sfx('no'); return say('Put in ' + (U.need - F.mats.length) + ' more ' + (U.need - F.mats.length > 1 ? 'items' : 'item') + ' to burn'); }
  if (ecoBal() < U.fee) { sfx('no'); return say('You need ' + price(U.fee - ecoBal()) + ' more ⚡ MAGIC FIRE'); }
  if (shielded() && S.shard < U.shield) { sfx('no'); return say('You need ' + U.shield + ' Shard for the protection. Buy one in the MARKET, or turn it off'); }
  if ((bare() || dear().length) && !F.sure) { F.sure = true; F.fresh = false; sfx('tap'); if (dear().length) say('This burns ' + dear().map(nm).join(' and ') + ' for good' + (bare() ? ', and the item can break too' : '')); return right(); }
  if (C.mode() === 'server') return forgeOn(i);
  const M = F.mats.map(find), was = { ...i }, safe = shielded(), res = X.forge(i, safe); if (M.some((m) => !m || !X.fuel(m, to())) || !ecoSpend(U.fee)) return draw(); if (safe) S.shard -= U.shield;
  playing = true; F.sure = false; // the result counts at once, the show comes after: closing the game changes nothing
  const gone = new Set(F.mats); if (res === 'up') i.u = X.lvl(i) + 1; else if (res === 'break') gone.add(i.id); C.loc.items = C.loc.items.filter((z) => !gone.has(z.id)); F.mats = []; C.take(); saveGame(); head();
  try { await show(was, M, res, safe); } catch (e) { console.warn('forge', e); } playing = false; S0?.querySelector('#fgW')?.remove(); F.fresh = res === 'up'; if (res === 'break') { F.id = 0; F.slot = 'all'; } draw();
}
// the same with the server. The answer already holds the new bag: closing the game during the show changes nothing
const NO = { shard: 'You need 1 Shard for the protection', fee: 'The SOL fee is missing, try again', gone: 'This item is not yours any more', waiting: 'The payment for this item is on its way', listed: 'Take it out of the market first', level: 'This item has changed: look at it again', max: 'This item can not get any stronger', burn: 'One of the 3 items can not be used any more', poor: 'Not enough ⚡ MAGIC FIRE', pending: 'One moment, try again' };
async function forgeOn(i) {
  const M = F.mats.map(find), was = { ...i }, up = X.lvl(i), ids = [...F.mats], safe = shielded(); if (C.busy || M.some((m) => !m || !X.fuel(m, up + 1))) return draw();
  playing = C.busy = true; F.sure = false; wait(); let r = null, why = '';
  try {
    r = await window.PxGoods.withFee(async () => { let a; for (let k = 0; k < 2; k++) { saveGame(); await cloudSettle(); if (C.mode() !== 'server') throw new Error('the connection was lost'); a = await PXCloud.itemForge(i.id, up, ids, safe); if (a.no !== 'pending') break; takeRolls(a.pending); } return a; }, 'game');
    if (r.ok) { for (const q of r.pending) takeRoll(q, true); saveGame(); } else why = r.why || NO[r.no] || 'The server said no';
    if (r.items) PxItems.take(r);
  } catch (e) { console.warn('forge', e); why = '☁️ The server did not answer. If the try went through, you see it here in a moment'; PxItems.refresh(true); }
  if (r?.ok && S0?.isConnected) { F.mats = []; head(); try { await show(was, M, r.res, safe); } catch (e) { console.warn('forge', e); } }
  playing = C.busy = false; S0?.querySelector('#fgW')?.remove(); F.fresh = r?.res === 'up'; if (r?.res === 'break') { F.id = 0; F.slot = 'all'; } draw(); if (why) { sfx('no'); say(why); }
  if (r?.ok) cloudSettle().catch((e) => console.warn('forge', e));
}
const wait = () => { S0.querySelectorAll('.ub').forEach((b) => (b.disabled = true)); const g = S0.querySelector('#fgGo'); if (g) g.innerHTML = '<div>ONE MOMENT...<br>LOOK AT YOUR WALLET</div>'; };
// the show: the three fly into the item, the hammer falls three times, a breath, and then it is decided
async function show(i, M, res, safe) {
  const me = S0, W = el('<div id="fgW"></div>'), I = me.querySelector('#fgI'), H = me.querySelector('#fgY'), n = X.lvl(i) + 1; me.append(W); let wake = null, hurry = false; W.onclick = () => { hurry = true; wake?.(); };
  const alive = () => me.isConnected, nap = (ms) => new Promise((r) => { if (hurry || !alive()) return r(); const id = setTimeout(r, ms); wake = () => { clearTimeout(id); r(); }; }), jolt = () => { me.classList.remove('shake'); void me.offsetWidth; if (!calm.matches) me.classList.add('shake'); };
  me.querySelectorAll('#fgR .ub,#fgL .ub').forEach((b) => (b.disabled = true)); I.className = ''; I.innerHTML = `<div>${iconOf(i, 0, 0, 3)}</div>`; await nap(80);
  const s = [...me.querySelectorAll('#fgX .s')]; for (let k = 0; k < s.length; k++) { const d = s[k].querySelector('div'), was = me.querySelector(`#fgG .c[data-id="${M[k].id}"]`); if (was) was.style.visibility = 'hidden'; s[k].querySelector('.pic').outerHTML = fg('slot', 0, at(0, 0)); if (!d) continue; if (!hurry) d.animate([{ transform: 'none' }, { transform: `translate(${(1 - k) * 60}px,-190px) scale(.9)`, offset: .55 }, { transform: `translate(${(1 - k) * 112}px,-290px) scale(.15)` }], { duration: 300, easing: 'steps(9)', fill: 'forwards' }); setTimeout(() => { d.remove(); if (alive()) { spray(252, 84, 12, IR[BY[M[k].k].rar].c); sfx('fgDrop'); } }, hurry ? 0 : 290); await nap(190); }
  await nap(230); if (!alive()) return; I.className = 'down'; await nap(300);
  H.innerHTML = `<div id="fgH">${fg('hammer', 0)}</div>`; const h = H.querySelector('.pic'), turn = (f) => { h.style.backgroundPositionX = -f * 208 + 'px'; };
  for (let k = 0; k < 3 && alive() && !hurry; k++) { turn(0); await nap(k ? 170 : 220); turn(1); await nap(40); turn(2); await nap(35); turn(3); sfx('fgHit'); jolt(); flash = .3; spray(252, 122, 26 + k * 10, '#ffd84a', 1); if (k === 1) I.classList.add('hot'); await nap(110); turn(4); await nap(60); }
  if (!alive()) return; H.innerHTML = ''; if (!hurry) { I.className = 'down white'; sfx('fgHush'); pull = true; await nap(X.chance(n) < 100 ? 720 : 380); pull = false; } if (!alive()) return;
  I.className = 'idle'; const word = (f, a, c) => { W.append(el(`<div class="w">${fg('word', f)}</div>`)); mid(W, 328, 352, 324, a, c); }, D = { ...i, u: n }; hurry = false; wake = null;
  if (res === 'up') {
    const top = n === U.max, big = top || U.glow.includes(n); H.innerHTML = art('rays', (n >= 15 ? 4 : n >= 10 ? 3 : n >= 5 ? 0 : 2) * 2, at(-24, -96)); I.innerHTML = `<div>${iconOf(D, 0, 0, 3)}</div>`; flash = 1; jolt(); sfx(big ? 'sumFanfare' : 'fgUp'); if (big) sfx('fgUp'); spray(252, 84, big ? 110 : 54, n >= 15 ? '#ff9ae8' : n >= 10 ? '#ffd84a' : '#9fe7ff', 2); word(top ? 3 : 0, nm(D) + (big && !top ? ' STARTS TO GLOW!' : ''), IR[BY[i.k].rar].c); await nap(big ? 2600 : 1150);
  } else if (res === 'fail') { flash = .25; smoke(252, 92, 26); sfx('fgFail'); if (safe) spray(252, 84, 40, '#b14cff', 2); word(1, 'IT STAYS +' + X.lvl(i) + (safe ? '. THE SHARD SAVED IT' : '. NOTHING BROKE'), safe ? '#e3a6ff' : '#cfc8ff'); await nap(1500); }
  else {
    const d = I.firstElementChild, c = el(fg('crack', 0, at(0, 0), 3)); I.className = ''; d.append(c); for (let k = 0; k < 4 && !hurry; k++) { c.style.backgroundPositionX = -k * 132 + 'px'; sfx('sumCrack'); jolt(); await nap(230); } if (!alive()) return; hurry = false; I.style.visibility = 'hidden'; flash = .8; red = 1; jolt(); sfx('fgBreak'); shatter(BY[i.k].i, 252, 84); spray(252, 84, 40, '#ff7a8a', 2); smoke(252, 96, 14); word(2, nm(i) + ' IS GONE', '#ff9aa8'); await nap(4200);
  }
}

/* ---------- sparks, smoke and pieces, on a 480x270 picture over everything ---------- */
let P = [], flash = 0, red = 0, pull = false;
const add = (o) => { if (P.length < 420) P.push({ t: 0, g: 0, ...o }); };
function spray(x, y, n, c, how = 0) { if (calm.matches) n = n >> 2; for (let i = 0; i < n; i++) { const a = how === 1 ? rnd(-3.05, -.1) : rnd(0, 6.28), s = rnd(how ? 60 : 30, how === 2 ? 210 : how ? 190 : 90); add({ k: 'spark', x, y, vx: Math.cos(a) * s * 1.2, vy: Math.sin(a) * s - (how ? 30 : 0), g: 260, life: rnd(.35, how === 2 ? 1.3 : .8), c: any(['#ffffff', c, c, how === 1 ? '#ff9a2e' : c]) }); } }
function smoke(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'smoke', x: x + rnd(-24, 24), y: y + rnd(-8, 24), vx: rnd(-12, 12), vy: rnd(-46, -16), life: rnd(.8, 1.7), r: rnd(4, 10), c: any(['#8f88b4', '#6a6290', '#4a4470']) }); }
function shatter(k, x, y) { for (let j = 0; j < 40; j += 5) for (let i = 0; i < 40; i += 5) { const u = i - 17.5, v = j - 17.5, s = rnd(3, 7); add({ k: 'bit', sx: k * 40 + i, sy: j, x: x + u * 1.5, y: y + v * 1.5, vx: u * s + rnd(-14, 14), vy: v * s - rnd(20, 90), g: 300, life: rnd(.9, 1.8), z: 1.5 }); } }
const disc = (g, x, y, r) => { r = Math.max(1, Math.round(r)); for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); } };
function loop() {
  const me = S0, g = me.querySelector('#fgF').getContext('2d'); let last = performance.now(), next = 0; P = []; flash = red = 0; pull = false; const id = (run = {});
  const step = (now) => {
    if (run !== id || !me.isConnected) return; requestAnimationFrame(step); const dt = Math.min(.05, (now - last) / 1000); last = now; g.clearRect(0, 0, 480, 270);
    if ((next -= dt) < 0) { next = .16; add({ k: 'ember', x: rnd(214, 290), y: rnd(100, 138), vx: rnd(-7, 7), vy: rnd(-34, -16), life: rnd(1, 2), c: any(['#ffd84a', '#ff9a2e', '#f0561e']) }); }
    if (pull) for (let i = 0; i < 3; i++) { const a = rnd(0, 6.28), d = rnd(50, 90); add({ k: 'ember', x: 252 + Math.cos(a) * d, y: 121 + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.4, vy: -Math.sin(a) * d * 2.4, life: .4, c: any(['#ffffff', '#ffe27a', '#9fe7ff']) }); }
    for (const p of P) {
      p.t += dt; if (p.t >= p.life) continue; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const q = p.t / p.life;
      if (p.k === 'spark') { g.fillStyle = p.c; const n = q < .6 ? 3 : 2; for (let i = 0; i < n; i++) g.fillRect(Math.round(p.x - p.vx * i * .009), Math.round(p.y - p.vy * i * .009), q < .35 ? 2 : 1, q < .35 ? 2 : 1); }
      else if (p.k === 'ember') { g.fillStyle = p.c; g.fillRect(Math.round(p.x + Math.sin(p.t * 5 + p.life * 9) * 2), Math.round(p.y), q < .5 ? 2 : 1, q < .5 ? 2 : 1); }
      else if (p.k === 'smoke') { g.globalAlpha = q < .5 ? .75 : q < .75 ? .5 : .25; g.fillStyle = p.c; disc(g, p.x, p.y, p.r * (.6 + q * .8)); g.globalAlpha = 1; }
      else if (sprites.naturalWidth && (q < .7 || Math.floor(p.t * 20) % 2)) g.drawImage(sprites, p.sx, p.sy, 5, 5, Math.round(p.x), Math.round(p.y), Math.ceil(5 * p.z), Math.ceil(5 * p.z));
    }
    P = P.filter((p) => p.t < p.life && p.y < 290); if (flash > 0) { g.globalAlpha = Math.min(.8, flash) * (calm.matches ? .3 : 1); g.fillStyle = red > 0 ? '#ff4d6d' : '#fff6d8'; g.fillRect(0, 0, 480, 270); g.globalAlpha = 1; flash -= dt * 3.2; if (flash <= 0) red = 0; }
  }; requestAnimationFrame(step);
}
const halt = () => { run = null; S0?.remove(); S0 = null; };

window.Forge = {
  draw, sign, get on() { return !!S0?.isConnected; }, get playing() { return playing; }, F,
  from(way, id) { F.way = way; choose(id || 0); F.slot = 'all'; if (F.auto) fill(); },
  // closing: back to where the player came from. Gives true when the screen itself may close
  leave() { if (playing) return false; const id = F.id; halt(); if (F.way === 'bag') { C.page('bag'); if (id) { C.pick(id); C.render(); } sfx('tap'); return false; } setTimeout(() => C.inv(id)); return true; },
};
})();
