// PIXELORIA — the PIONEER PACK: 5 Shards, 10 summons with a MYTHIC in them, 7 days of PREMIUM, 3 days of OFFLINE FARM and the DRAGON CROWN, for 1.5 SOL.
// Sold during the open beta, handed over by itself on launch day.
//   The player's wallet sends the SOL straight to the treasury (look/sol-pay.js). The server looks the payment up on the blockchain and only then says
//   "paid"; this file never decides that. After the launch the server puts the pack into the game like a summon (supabase/pioneer.sql, takeRolls in index.html).
// Modes are those of the Arena Shop: 'server' = signed in · 'out' = the website without a connection: nothing is sold · 'local' = this PC: a pretend wallet
// and a pretend blockchain, so everything can be seen without any SOL. All pictures: tools/pioneer-art.mjs, baked by Pixelorama into look/pack-art/.
(() => {
const D = window.ArenaDraft, SH = window.ArenaShop, PAY = window.SolPay; if (!D?.kit || !SH || !PAY || !window.ItemWin) return console.warn('PIONEER PACK left out: something it needs is not loaded');
const { el } = D.kit, DIR = 'look/pack-art/', mode = () => (BC.shop ? 'server' : DEMO ? 'out' : SH.mode()), nap = (ms) => new Promise((r) => setTimeout(r, ms));
// The treasury's address is not shown and not written here, only its fingerprint (SHA-256). The server sends the address with an order; if it does not
// fit the fingerprint, or the price is not the one on the page, the game refuses to pay
const TREASURY = 'f0ce7e6c9402614f4080afe00a989d97c0d0b8b005f2befb6d12f7692c8b3f55', MOST = 1500000000, KEY = 'pixeloria.pioneer';
const print = async (a) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(a))))].map((b) => b.toString(16).padStart(2, '0')).join('');
const cut = (a) => a.slice(0, 4) + '..' + a.slice(-4), sol = (n) => +(n / 1e9).toFixed(4) + ' SOL';
const SOL = (z = 32) => `<img src="sprites/ui/i-sol.png" alt="SOL" style="width:${z}px;height:${z}px;image-rendering:pixelated">`; // the SOL logo next to every price

/* ---------- what the server knows ---------- */
const NONE = { on: false, price: MOST, stock: 20, free: 20, launched: false, no: null, paid: false, given: false, open: false, left: 0 };
let st = { ...NONE }, known = false, asked = 0, watching = false, tries = 0, drawn = null; // drawn: what the open page says about a payment on its way
if (mode() === 'local') { st.on = true; known = true; try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {} }
const keepLocal = () => { if (mode() === 'local' && !S.noSave) try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
// a payment that was sent and not seen yet is remembered here too: { w: wallet, sig, at }
const PEND = KEY + '.sent', pending = () => { try { const p = JSON.parse(localStorage.getItem(PEND) || 'null'); return p && p.w === WALLET ? p : null; } catch { return null; } };
const remember = (sig) => { try { sig ? localStorage.setItem(PEND, JSON.stringify({ w: WALLET, sig, at: Date.now() })) : localStorage.removeItem(PEND); } catch {} };
// a payment is moving: sent less than 4 minutes ago, or the server still gives it time (left, 3 minutes). Solana forgets a payment that did not land within about
// a minute and a half, so one that is older and was never seen will not come: the player may buy again (the server looks in the wallet once more before it sells)
const moving = () => { const p = pending(); return !!(p && Date.now() - p.at < 240e3) || (st.open && st.left > 0); };
const show = () => known && mode() !== 'out' && !st.given && (st.on || st.paid), selling = () => show() && st.on && !st.paid && st.free > 0;
const sees = () => JSON.stringify([st.on, st.paid, st.given, st.open, st.launched, st.free]);
function take(s) { if (!s) return; const was = sees(); st = { ...NONE, ...s }; known = true; if (st.paid) remember(null); if (was !== sees()) { hud(); if ($('mShop').classList.contains('show')) renderShop(); } if (drawn !== null && drawn !== moving() && box.classList.contains('show') && !dlg) open(); }
// a question the server never answers must not stop the search for a payment
const soon = (p, ms = 15000) => Promise.race([p, nap(ms).then(() => { throw new Error('no answer'); })]);
async function refresh() { if (mode() !== 'server') return; asked = Date.now(); tries++; try { take(await soon(PXCloud.pioneerState())); if (!st.paid && (st.open || pending())) watch(pending()?.sig, moving() ? 60 : 1); } catch (e) { console.warn('pioneer', e?.message || e); } }
setInterval(() => { if (mode() === 'server' && !document.hidden && Date.now() - asked > (known ? (!st.paid && !watching && (st.open || pending()) ? 20e3 : 300e3) : tries < 5 ? 4e3 : 120e3)) refresh(); }, 1000);

/* ---------- pictures ---------- */
const SZ = { title: [300, 44, 8], hail: [256, 44, 1], wing: [218, 126, 6], crown: [48, 48, 12], panel: [472, 262, 1], card: [331, 118, 1], ad: [106, 34, 8], bar: [230, 14, 1], ribbon: [200, 30, 1], hoard: [217, 46, 1], heap: [140, 28, 1], tile: [114, 37, 2] };
for (const n of ['ad', 'card', 'title', 'wing', 'crown']) new Image().src = DIR + 'p-' + n + '.png';
// frame f of a sheet, z times as big. s = it plays, all frames in s seconds
const pic = (n, css = '', z = 2, s = 0, f = 0, cls = '') => { const [w, h, c] = SZ[n]; return `<i class="piI ${cls}" style="width:${w * z}px;height:${h * z}px;background-image:url(${DIR}p-${n}.png);background-size:${w * c * z}px ${h * z}px;background-position:-${f * w * z}px 0;${s ? `--b:-${w * c * z}px;animation:piRun ${s}s steps(${c}) infinite;` : ''}${css}"></i>`; };
const rays = (x, y, css = '') => `<i class="piI" style="left:${x - 300}px;top:${y - 300}px;width:600px;height:600px;background:url(look/item-art/i-wrays-L.png) 0 0/4800px 600px;--b:-4800px;animation:piRun 1s steps(8) infinite;${css}"></i>`;
const T = (x, y, t, c = '#fff', k = '', css = '') => `<div class="piT ${k}" style="left:${x}px;top:${y}px;color:${c};${css}">${t}</div>`;
const sparks = (L) => L.map(([x, y, d]) => `<img class="piS" src="sprites/ui/s-sparkle.png" style="left:${x}px;top:${y}px;animation-delay:${d}s" alt="">`).join('');
const img = (u, w, h, css) => `<i class="piI" style="width:${w}px;height:${h}px;background:url(${u}) 0 0/100% 100% no-repeat;${css}"></i>`;
const film = (u, s) => `<i class="piI" style="left:7px;top:4px;width:64px;height:64px;background:url(sprites/ui/${u}.png) 0 0/512px 64px;--b:-512px;animation:piRun ${s}s steps(8) infinite"></i>`;
// what else is in the pack: picture, three short lines
const REST = [
  [img('sprites/shard.png', 45, 72, 'left:17px;top:1px'), '5 SHARDS', 'ASCEND YOUR', 'HEROES'],
  [img('sprites/ui/i-moon.png', 64, 64, 'left:7px;top:5px'), '10 SUMMONS', '1 MYTHIC', 'GUARANTEED'],
  [film('premium-crown', .67), '7 DAYS PREMIUM', 'EVERY BOOST', 'IN ONE PASS'],
  [film('b-farm', 1), '3 DAYS OFFLINE', 'FARM WHILE', 'YOU ARE AWAY'],
];
const tile = (i, css = '', cls = '') => { const [p, a, b, c] = REST[i], hot = i === 1, q = hot ? '#ffd84a' : '#d8b8c8'; return `<div class="piTile ${cls}" style="${css}">${pic('tile', 'left:0;top:0', 2, 0, hot ? 1 : 0)}${p}${T(78, 9, a)}${T(78, 30, b, q)}${T(78, 48, c, q)}</div>`; };
// the star of the pack, in the middle of (x, y): dragon wings and the crown
const dragon = (x, y, z = 5) => pic('wing', `left:${x - 218}px;top:${y - 118}px`, 2, .9) + `<div class="piBob" style="left:${x - 24 * z}px;top:${y - 24 * z}px">${pic('crown', 'position:static', z, 1.5)}</div>`;

const css = document.createElement('style');
css.textContent = `
@keyframes piRun{from{background-position-x:0}to{background-position-x:var(--b)}}
@keyframes piBob{0%,100%{transform:translateY(0)}25%,75%{transform:translateY(-4px)}50%{transform:translateY(-8px)}}
@keyframes piTw{0%,100%{opacity:0}20%,60%{opacity:1}}
@keyframes piPop{0%{transform:scale(.3);opacity:0}70%{transform:scale(1.12);opacity:1}100%{transform:none}}
@keyframes piSlam{0%{transform:scale(2.8);opacity:0}30%{opacity:1}70%{transform:scale(.92)}100%{transform:none}}
@keyframes piBuy{50%{filter:brightness(1.22)}}
@keyframes piWing{0%{transform:scale(.1,.5);opacity:0}100%{transform:none;opacity:1}}
@keyframes piBar{from{width:0}}
.piI{position:absolute;display:block;font-style:normal;background-repeat:no-repeat;image-rendering:pixelated;pointer-events:none}
.piT{position:absolute;white-space:nowrap;line-height:18px;letter-spacing:-1px}.piT.px{font-family:'Press Start 2P',monospace;font-size:16px;line-height:20px;letter-spacing:0}.piT.c{text-align:center}.piL{position:absolute;left:18px;top:384px;width:434px;height:50px;background:rgba(20,4,14,.8)}.piK{font:16px/18px 'Press Start 2P',monospace;letter-spacing:-2px}
.piTile{position:absolute;width:228px;height:74px}
.piBob{position:absolute;animation:piBob 2.4s steps(1) infinite;filter:drop-shadow(0 0 10px #ffb04acc)}
.piS{position:absolute;width:18px;image-rendering:pixelated;pointer-events:none;animation:piTw 1.6s steps(4) infinite}
.piU{position:absolute;box-sizing:border-box;border:14px solid transparent;background:none;color:#fff;font:inherit;font-size:16px;line-height:18px;padding:0 0 4px;white-space:nowrap;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;border-image:var(--u) 7 fill/14px stretch;image-rendering:pixelated}
.piU>*{margin:0 -6px;pointer-events:none}.piU>img+span{margin-left:12px}.piU:hover{filter:brightness(1.12)}.piU:active{border-image-source:var(--d);padding:2px 0 0}.piU[disabled]{filter:grayscale(.9) brightness(.6);cursor:default}.piU.px{font-family:'Press Start 2P',monospace}.piU.buy{animation:piBuy 1.1s steps(2) infinite}
#mPio{z-index:6}.piP{position:relative;flex:none;width:944px;height:524px;text-align:left}.piP .win{position:absolute;left:18px;top:80px;width:434px;height:364px;overflow:hidden}
.piD{position:absolute;inset:0;z-index:8;background:rgba(12,2,10,.82);display:flex;align-items:center;justify-content:center}
/* the pay window, art: tools/pay-art.mjs (Pixelorama) - a 9-slice frame at 2x, the title ribbon, a row icon each */
.piD .in{position:relative;width:392px;min-height:110px;box-sizing:border-box;padding:16px 6px 2px;border:26px solid transparent;border-image:url(look/pack-art/pay-frame.png) 13 fill/26px round;image-rendering:pixelated;text-align:center;font-size:13px;line-height:16px;margin-top:20px}
.piD h3{position:relative;margin:-58px -40px 12px;height:44px;background:url(look/pack-art/pay-head.png) center/336px 44px no-repeat;font:12px/36px 'Press Start 2P',monospace;color:#fff6c8;text-shadow:2px 2px 0 #5a0e26;white-space:nowrap}
.piD p{margin:0 0 10px;letter-spacing:-1px;color:#f0dce6}
.piD .rs{background:#140410;box-shadow:inset 0 0 0 2px #0e0716,inset 0 2px 0 2px #3a1230;padding:4px 8px;margin:0 0 10px}
.piD .r{display:flex;align-items:center;gap:8px;padding:6px 0;letter-spacing:-1px;background:linear-gradient(90deg,#3e1232 50%,transparent 0) 0 100%/6px 2px repeat-x}.piD .r:last-child{background:none}
.piD .r>i{flex:none;width:24px;height:24px;background:url(look/pack-art/pay-ico.png) calc(var(--i) * -24px) 0/96px 24px;image-rendering:pixelated}.piD .r>span{flex:1;text-align:left;color:#d8bccb}
.piD .r b{color:#ffe08a;font-weight:400;display:flex;align-items:center;gap:4px}.piD .r b img{width:18px!important;height:18px!important}.piD .r .piK{font-size:12px;line-height:16px}
.piD .piU{position:relative;width:100%;height:44px;margin-top:6px;font-size:14px;border-width:12px}.piD .piU img{width:22px;height:22px;margin:0}.piD .two{display:flex;gap:8px}
.piD .load{height:20px;background:#0e0410;border:2px solid #5a2c10;margin:4px 0 12px;overflow:hidden}.piD .load i{display:block;height:100%;background:repeating-linear-gradient(115deg,#f6b93c 0 10px,#ffe27a 10px 20px)}
.piTest{position:absolute;left:24px;top:500px;background:#1f8a4a;color:#fff;padding:2px 8px;letter-spacing:-1px;z-index:9;line-height:18px}
.piLeft{left:28px;top:90px;background:#e0304a;color:#fff;padding:6px 10px 4px;box-shadow:0 0 0 2px #0e0716,0 0 0 4px #ffd84a;z-index:2}.piLeft.out{background:#4a4258}
.piC{grid-column:1/-1;position:relative;width:662px;height:236px;margin:0 0 4px;text-align:left;cursor:pointer;justify-self:center}.piC .sc{position:absolute;left:10px;top:10px;width:290px;height:216px;overflow:hidden}.piC:hover{filter:brightness(1.06)}
.shNav .btn.nPIONEER{background:#c8283a;color:#ffe9a0;animation:piBuy 1.1s steps(2) infinite}
#pioWin{position:absolute;inset:0;z-index:30;background:rgba(14,3,12,.93);box-shadow:0 0 0 1000px rgba(14,3,12,.93);cursor:pointer}
#pioWin>.piI,#pioWin>.piT,#pioWin>.piTile,#pioWin>.piU,#pioWin>.piBob{z-index:3}#pioWin .slam{animation:piSlam .36s steps(7) both}#pioWin .pop{animation:piPop .34s steps(6) both}#pioWin .wg{animation:piRun .9s steps(6) infinite,piWing .4s steps(6) both!important;z-index:2}
@media(prefers-reduced-motion:reduce){.piBob,.piU.buy,.shNav .btn.nPIONEER{animation:none}}`;
document.head.append(css);
const btn = (t, col, fn, style = '', cls = '') => { const b = el(`<button class="piU ol ${cls}" style="${style}--u:url(look/art/u-b-${col}.png);--d:url(look/art/u-b-${col}-dn.png)">${t}</button>`); b.onclick = (e) => { e.stopPropagation(); fn(b); }; return b; };
// the number of the player's own payment, to keep or to send us when something is wrong
async function receipt() { sfx('tap'); let ok = true; try { await navigator.clipboard.writeText(st.sig); } catch { const t = el('<textarea style="position:fixed;opacity:0"></textarea>'); t.value = st.sig; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } toast(ok ? 'Payment number copied: keep it as your receipt' : 'Your payment: ' + st.sig.slice(0, 8) + '..' + st.sig.slice(-8)); $('toast').style.zIndex = 40; }

const hud = () => {}; // the SHOP button shows SALE (look/packs.js)
// the offer that greets the player, once a day. 'wait' = the server was not asked yet
function promo() {
  if (mode() === 'server' ? !known && tries < 4 : mode() === 'out' && performance.now() < 12e3) return 'wait';
  const day = new Date().toDateString(); try { if (!selling() || !S.tut || S.best < 5 || localStorage.getItem(KEY + '.ad') === day) return false; localStorage.setItem(KEY + '.ad', day); } catch { return false; } return true;
}

/* ---------- the card in the SHOP ---------- */
function card(g) {
  if (!show()) return;
  const c = el(`<div class="piC ol">${pic('card', 'left:0;top:0')}<div class="sc">${rays(138, 104)}${pic('heap', 'left:0;top:160px')}${dragon(138, 104, 3)}</div>${sparks([[30, 30, 0], [250, 24, .5], [60, 170, .9], [238, 150, .3]])}${pic('title', 'left:326px;top:14px', 1, 1.6)}
    ${T(312, 62, 'DRAGON CROWN', '#ffd84a', 'px')}${T(312, 88, '5 SHARDS · 10 SUMMONS')}${T(312, 108, '1 MYTHIC GUARANTEED', '#ff9a8a')}${T(312, 128, '7 DAYS PREMIUM · 3 DAYS OFFLINE')}${T(312, 148, st.paid ? 'COMES BY ITSELF ON LAUNCH DAY' : st.free > 0 ? 'ONLY ' + st.stock + ' EXIST · ' + st.free + ' LEFT' : 'ALL ' + st.stock + ' ARE GONE', st.paid ? '#9fe0ff' : '#ffd84a')}</div>`);
  const at = 'left:312px;top:172px;width:334px;height:50px;'; c.append(st.paid ? btn('YOU ARE PIONEER #' + st.no, 'green', () => open(), at) : !(st.free > 0) && !st.open ? btn('SOLD OUT', 'grey', () => open(), at) : btn(SOL() + '<span>GET IT · ' + sol(st.price) + '</span>', 'gold', () => open(), at, 'buy'));
  c.onclick = () => { sfx('tap'); open(); }; g.append(c);
}

/* ---------- the pack page ---------- */
const box = el('<div id="mPio" class="modal"></div>'); $('mStage').after(box); box.onclick = (e) => { if (e.target === box && !dlg) close(); };
const close = () => { shut(); box.classList.remove('show'); box.replaceChildren(); drawn = null; };
function open(promo) {
  drawn = moving();
  const R = 470, p = el(`<div class="piP ol">${pic('panel', 'left:0;top:0')}<div class="win">${rays(217, 138)}${pic('hoard', 'left:0;top:272px')}${dragon(217, 138)}${sparks([[40, 40, 0], [360, 50, .5], [90, 210, .9], [330, 200, .3], [200, 14, 1.2], [20, 130, .7], [400, 130, 1.1]])}</div>
    ${pic('ribbon', 'left:35px;top:322px')}${T(35, 338, 'DRAGON CROWN', '#fff6d0', 'px c', 'width:400px')}<div class="piL"></div>${T(18, 390, 'THE RAREST KIND OF ITEM THERE IS', '#ffe27a', 'c', 'width:434px')}${T(18, 410, 'WITH THE BEST STATS IT CAN HAVE', '#fff', 'c', 'width:434px')}
    ${pic('title', 'left:172px;top:-8px', 2, 1.6)}<div class="piLeft px piT${st.free > 0 ? '' : ' out'}">${st.free > 0 ? st.free + ' OF ' + st.stock + ' LEFT' : 'SOLD OUT'}</div>
    ${tile(0, `left:${R}px;top:84px`)}${tile(1, `left:${R + 232}px;top:84px`)}${tile(2, `left:${R}px;top:162px`)}${tile(3, `left:${R + 232}px;top:162px`)}
    ${T(R, 246, 'WHERE YOUR SOL GOES', '#ffd84a')}${pic('bar', `left:${R}px;top:268px`)}${T(R + 8, 273, '80%')}${T(R + 416, 273, '20%')}
    ${T(R, 302, '80% BUYS $MAGIC FOR THE TREASURY', '#ffe27a')}${T(R, 322, '20% PAYS FOR DEVELOPMENT', '#8ad0ff')}${T(R, 342, 'THE TEAM TAKES NOTHING ELSE. EVERY TAX', '#e8ccd8')}${T(R, 360, 'GOES TO THE TREASURY TOO.', '#e8ccd8')}
    ${T(24, 458, '+3% MAGIC FIRE', '#8cf07a')}${T(24, 478, '+3% ATTACK', '#8cf07a')}${T(200, 458, 'ANY CROWN ITEM: ONLY', '#e8ccd8')}${T(200, 478, '0.3% OF ARENA CHESTS', '#e8ccd8')}
    ${T(R, 466, 'ONE PER WALLET. PAID STRAIGHT FROM YOUR', '#c8a8b8')}${T(R, 484, 'OWN WALLET TO THE TREASURY.', '#c8a8b8')}${mode() === 'local' ? '<div class="piTest">TEST ON THIS PC: NO REAL SOL</div>' : ''}</div>`);
  const x = el('<button class="btn x ol" style="left:auto;right:14px;top:14px;z-index:6">✕</button>'); x.onclick = () => { sfx('tap'); close(); }; p.append(x);
  const at = (x, w) => `left:${x}px;top:404px;width:${w}px;height:58px;`, line = (t) => p.append(el(T(R, 383, t, '#9fe0ff')));
  if (st.paid) { line(st.launched ? 'YOUR PACK IS ON ITS WAY INTO THE GAME' : 'YOUR PACK COMES BY ITSELF ON LAUNCH DAY'); p.append(btn('YOU ARE PIONEER #' + st.no, 'green', () => { close(); celebrate({ again: true }); }, at(R, st.sig ? 330 : 460))); if (st.sig) p.append(btn('RECEIPT', 'blue', receipt, at(R + 336, 124))); }
  else if (drawn || (st.open && !(st.free > 0))) { line('A PAYMENT IS ON ITS WAY'); p.append(btn('CHECK MY PAYMENT', 'blue', () => { chain(); watch(pending()?.sig); }, at(R, 460))); }
  else if (!(st.free > 0)) { line('EVERY PACK FOUND ITS PIONEER'); p.append(btn('SOLD OUT', 'grey', () => { sfx('tap'); close(); }, at(R, 460), 'px')); }
  else if (st.open || pending()) { line('YOUR LAST PAYMENT WAS NOT FOUND'); p.append(btn('CHECK', 'blue', () => { chain(); watch(pending()?.sig, 3); }, at(R, 124))); p.append(btn(SOL() + '<span>BUY · ' + sol(st.price) + '</span>', 'gold', () => no('lost'), at(R + 130, 330), 'px buy')); }
  else { line(st.launched ? 'YOU GET IT RIGHT AFTER THE PAYMENT' : 'PRE-ORDER: ARRIVES BY ITSELF ON LAUNCH DAY'); p.append(btn(SOL() + '<span>BUY · ' + sol(st.price) + '</span>', 'gold', confirm, at(R, promo ? 300 : 460), 'px buy')); if (promo) p.append(btn('MAYBE LATER', 'violet', () => { sfx('tap'); close(); }, at(R + 306, 154))); }
  box.replaceChildren(p); box.classList.add('show');
  if (mode() === 'server' && Date.now() - asked > 10e3) { const n = st.free, at = step; refresh().then(() => { if (st.free !== n && step === at && !dlg && p.isConnected) open(promo); }); }
}

/* ---------- paying ---------- */
let dlg = null, step = 0; const shut = () => { dlg?.remove(); dlg = null; step++; };
function ask(html, ...buttons) { shut(); if (!box.classList.contains('show')) open(); dlg = el(`<div class="piD ol"><div class="in">${html}</div></div>`); dlg.firstChild.append(...buttons); box.firstChild.append(dlg); return step; }
const IC = { 'YOU PAY': 0, SEND: 0, 'FROM YOUR WALLET': 1, TO: 2, 'YOU GET IT': 3 }, rs = (...r) => '<div class="rs">' + r.join('') + '</div>';
const key = (a) => `<span class="piK">${a}</span>`, row = (a, b) => `<div class="r"><i style="--i:${IC[a] ?? 0}"></i><span>${a}</span><b>${b}</b></div>`, two = (...b) => { const d = el('<div class="two"></div>'); d.append(...b); return d; }, back = (t = 'BACK', col = 'violet') => btn(t, col, () => { sfx('tap'); shut(); open(); });
const named = (n) => n.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 20), mine = () => cut(mode() === 'local' ? '7XF3demo9CQA' : WALLET);
function confirm() {
  if (!(st.free > 0)) return no('sold');
  sfx('tap'); const L = mode() === 'local' ? ['TEST WALLET'] : PAY.wallets(), last = localStorage.getItem('pixeloria.walletName') || ''; L.sort((a, b) => (b === last) - (a === last));
  const pay = L.slice(0, 3).map((n, i) => btn((PAY.icon(n) ? `<img src="${PAY.icon(n)}" alt="">` : '') + '<span>PAY WITH ' + named(n) + '</span>', i ? 'violet' : 'gold', () => go(n)));
  ask(`<h3>PIONEER PACK</h3>${rs(row('YOU PAY', SOL(24) + ' ' + sol(st.price)), row('FROM YOUR WALLET', key(mine())), row('TO', 'PIXELORIA TREASURY'), row('YOU GET IT', st.launched ? 'RIGHT AWAY' : 'ON LAUNCH DAY'))}<p style="margin-top:12px">${L.length ? 'YOUR WALLET ASKS YOU TO APPROVE IT. A PAYMENT ON SOLANA CAN NOT BE TAKEN BACK.' : 'NO WALLET FOUND HERE. OPEN THE GAME IN THE BROWSER THAT HAS YOUR WALLET, OR INSIDE YOUR WALLET APP.'}</p>`, ...pay, back());
}
const WHY = {
  sold: 'THE LAST PACK WAS JUST SOLD. NOTHING WAS PAID.', held: 'THE LAST PACKS ARE KEPT FOR PLAYERS WHO ARE PAYING RIGHT NOW. NOTHING WAS PAID, TRY AGAIN IN 3 MINUTES.', late: 'THIS PAYMENT CAME AFTER THE LAST PACK WAS SOLD. WRITE TO US ON DISCORD WITH YOUR PAYMENT NUMBER.',
  closed: 'THE PACK IS NOT ON SALE RIGHT NOW.', treasury: 'THIS WALLET IS THE TREASURY ITSELF. USE ANOTHER ONE.', wallet: 'YOUR WALLET WAS NOT FOUND. SIGN IN AGAIN AND TRY ONCE MORE.', slow: 'ONE MOMENT, THEN TRY AGAIN.',
  node: 'SOLANA DOES NOT ANSWER RIGHT NOW. NOTHING WAS PAID, TRY AGAIN IN A MINUTE.', server: 'THE SERVER DID NOT ANSWER. NOTHING WAS PAID, TRY AGAIN.', price: 'THE PRICE CHANGED. CLOSE THIS PAGE AND OPEN IT AGAIN.',
  refused: 'YOU DID NOT APPROVE IT. NOTHING WAS PAID.', unsure: 'THE WALLET DID NOT FINISH. IF YOU DO SEE A PAYMENT IN IT, DO NOT PAY AGAIN: WAIT A MINUTE AND THE PACK SHOWS UP HERE.',
  lost: 'WE DID NOT FIND YOUR PAYMENT ON SOLANA. LOOK IN YOUR WALLET FIRST: IF NO SOL LEFT IT, TRY AGAIN. IF IT DID, DO NOT PAY AGAIN AND WRITE TO US ON DISCORD.',
  failed: 'THE PAYMENT FAILED ON SOLANA. THE SOL STAYED IN YOUR WALLET. CHECK THAT YOU HAVE ENOUGH, THEN TRY AGAIN.', other: 'THIS PAYMENT DOES NOT MATCH THE PACK. WRITE TO US ON DISCORD WITH YOUR RECEIPT.',
};
const no = (why) => { sfx('no'); ask(`<h3 style="color:#ff9aa8">${why === 'lost' ? 'NOT FOUND' : 'NOT PAID'}</h3><p>${why === 'account' ? 'YOUR WALLET APP IS ON ANOTHER ACCOUNT. SWITCH TO ' + key(mine()) + ' AND TRY AGAIN.' : WHY[why] || WHY.server}</p>`, two(back('CLOSE'), btn('TRY AGAIN', 'gold', confirm))); };
async function go(name) {
  const me = ask('<h3>ONE MOMENT</h3><div class="load"><i style="width:30%"></i></div><p>GETTING THE PAYMENT READY...</p>'); let order, sig;
  if (mode() === 'local') { await nap(500); if (step === me) pretend(); return; }
  try { order = await PXCloud.pioneerOrder(); } catch (e) { console.warn('pioneer', e); if (step === me) no('server'); return; }
  if (step !== me) return; if (order.state) take(order.state); if (order.no === 'paid') { shut(); open(); return; } if (order.no === 'wait') { chain(); watch(); return; } if (!order.ok) return no(order.no);
  if (await print(order.to) !== TREASURY || order.lamports !== st.price || order.lamports > MOST) return no('price'); if (step !== me) return; if (order.from !== WALLET) return no('wallet');
  const at = ask(`<h3>LOOK AT YOUR WALLET</h3><div class="load"><i style="width:60%"></i></div><p>APPROVE <span style="color:#ffe27a">${sol(order.lamports)}</span> IN ${named(name)}. IF NOTHING OPENED, CLICK THE ICON OF YOUR WALLET.</p>`);
  try { sig = await PAY.pay(name, order); } catch (e) { console.warn('pioneer', e); const said = e?.why || (e?.code === 4001 || /reject|denied|declin|cancel/i.test(e?.message || '') ? 'refused' : 'unsure'); if (step === at) no(said); if (said === 'unsure') setTimeout(() => watch(null, 6), 8000); return; }
  remember(sig); st.open = true; hud(); chain(); watch(sig);
}
const chain = () => { if (st.paid) return; sfx('up'); ask('<h3>PAYMENT SENT!</h3><div class="load"><i style="width:100%;animation:piBar 28s linear"></i></div><p>SOLANA IS CONFIRMING IT. THIS TAKES ABOUT HALF A MINUTE.</p><p style="color:#9fe0ff">YOU CAN CLOSE THIS AND GO ON: THE PACK IS YOURS AS SOON AS IT IS CONFIRMED.</p>', btn(BC.done ? 'OK' : 'KEEP PLAYING', 'blue', () => { sfx('tap'); close(); })); dlg.dataset.k = 'chain'; };
// ask the server until it has seen the payment. It looks at the blockchain itself
async function watch(sig, most = 60) {
  if (watching || mode() === 'local') return; watching = true; let r = null;
  try { for (let i = 0; i < most && !st.paid; i++) {
    try { r = await soon(PXCloud.pioneerCheck(sig)); take(r.state); } catch (e) { r = null; console.warn('pioneer', e?.message || e); }
    if (['failed', 'other', 'late'].includes(r?.see)) { remember(null); st.open = false; hud(); if (dlg?.dataset.k === 'chain') no(r.see); return; }
    if (r?.see === 'none' && !sig && i > 1 && !st.open) break; if (most > 6 && i > 3 && r && !moving()) break; if (!st.paid && i < most - 1) await nap(i < 20 ? 3000 : 8000);
  } } finally { watching = false; }
  if (st.paid) return won();
  if (pending() && Date.now() - pending().at > 240e3 && r && r.see !== 'ok') { remember(null); hud(); } // minutes later, a payment that is not there never will be
  if (dlg?.dataset.k === 'chain' && r && !moving()) return no('lost');
  if (dlg?.dataset.k === 'chain') ask('<h3>NOT SEEN YET</h3><p>WE KEEP LOOKING. IF THE SOL LEFT YOUR WALLET, YOUR PACK IS SAFE: IT SHOWS UP HERE BY ITSELF. DO NOT PAY AGAIN.</p>', back('OK', 'blue'));
}
const calm = () => (BC.done || (!S.paused && !TV.on)) && !SUMC.on && !D.A.on && !$('itGot') && !$('pioWin') && (box.classList.contains('show') || !document.querySelector('.modal.show:not(#mClosed)'));
async function won() { remember(null); keepLocal(); hud(); while (!calm()) await nap(500); close(); celebrate(); if (st.launched && mode() === 'server') cloudPush(true); }

/* ---------- the big moment ---------- */
async function celebrate({ again = false, pack = null, got = [] } = {}) {
  $('pioWin')?.remove(); const o = el('<div id="pioWin" class="ol"></div>'); box.after(o); const add = (h) => { const e = typeof h === 'string' ? el(h) : h; o.append(e); return e; };
  await ItemWin.load(); const fx = ItemWin.stage(o, true); let skip = again; const rest = async (ms) => { for (let t = 0; t < ms && !skip; t += 40) await nap(40); }; o.onclick = () => (skip = true);
  if (!skip) { // the light gets stronger three times, then it opens
    const w = add(T(0, 420, pack ? 'YOUR PIONEER PACK IS HERE' : 'PAYMENT CONFIRMED', '#ffe27a', 'px c pop', 'width:960px')), c = add(`<div style="position:absolute;z-index:3;left:384px;top:184px;filter:brightness(0) drop-shadow(0 0 14px #ffb04a)">${pic('crown', 'position:static', 4)}</div>`);
    for (const [k, q] of [...'LMC'].entries()) { if (skip) break; await rest(380); fx.knock(q); sfx('winKnock' + k); c.style.transform = `scale(${1.06 + k * .1})`; await rest(440); }
    fx.hush(); sfx('winRise'); await rest(620); w.remove(); c.remove(); fx.open('C'); await rest(260);
  }
  if (!o.isConnected) return; fx.win('C'); sfx('winC'); if (!again) setTimeout(() => sfx('winM'), 450);
  add(pic('wing', 'left:262px;top:38px;', 2, .9, 0, 'wg')); add(`<div class="slam" style="position:absolute;z-index:3;left:360px;top:44px"><div class="piBob" style="position:relative">${pic('crown', 'position:static', 5, 1.5)}</div></div>`);
  await rest(420); add(pic('hail', 'left:224px;top:262px', 2, 0, 0, 'slam')); if (!skip) sfx('winKnock2'); await rest(420);
  add(T(0, 352, pack ? `EVERYTHING IS IN YOUR GAME NOW. THANK YOU, PIONEER #${pack.pack}!` : `YOU ARE PIONEER <span style="color:#ffe27a">#${st.no}</span> · THE DRAGON CROWN IS YOURS`, '#fff', 'c pop', 'width:960px')); await rest(300);
  for (let i = 0; i < 4; i++) { add(tile(i, `left:${18 + i * 232}px;top:382px`, 'pop')); if (!skip) sfx('winPop'); await rest(190); }
  const end = () => { sfx('tap'); fx.stop(); o.remove(); coming = false; };
  if (pack) add(got.length ? btn('SEE MY 10 SUMMONS', 'gold', () => { end(); openSummon(); $('res').innerHTML = ''; $('feat').style.display = 'none'; sumPlay(got, () => showRes(got)); }, 'left:330px;top:470px;width:300px;height:56px;', 'buy') : btn('LET\'S GO!', 'gold', end, 'left:380px;top:470px;width:200px;height:56px;', 'buy'));
  else { const n = st.sig && mode() === 'server'; add(T(0, 462, st.launched ? 'YOUR PACK DROPS INTO THE GAME IN A MOMENT' : 'YOUR PACK ARRIVES BY ITSELF ON LAUNCH DAY. NOTHING ELSE TO DO!', '#9fe0ff', 'c', 'width:960px')); if (n) add(btn('RECEIPT', 'blue', receipt, 'left:310px;top:484px;width:150px;height:50px;')); add(btn('AWESOME!', 'gold', end, `left:${n ? 470 : 380}px;top:484px;width:${n ? 180 : 200}px;height:50px;`, 'buy')); }
  o.onclick = null;
}
// launch day: the server handed the pack over and the save has it already (takeRolls in index.html)
let coming = false; // other windows let this one go first
async function arrive(pack, got) { coming = true; st.given = true; keepLocal(); hud(); if ($('mShop').classList.contains('show')) renderShop(); await nap(1200); while (!calm()) await nap(500); close(); celebrate({ pack, got }); coming = false; refresh(); }

/* ---------- this PC only: a pretend wallet, and the launch in the DEV panel ---------- */
function pretend() {
  ask(`<h3 style="color:#8cf07a">TEST WALLET</h3><p>THIS STANDS IN FOR PHANTOM. NO REAL SOL MOVES.</p>${rs(row('SEND', sol(st.price)), row('TO', 'PIXELORIA TREASURY'))}`, two(btn('REJECT', 'grey', () => no('refused')), btn('APPROVE', 'green', async () => {
    chain(); dlg.querySelector('.load i').style.animationDuration = '3.2s'; await nap(3300); Object.assign(st, { paid: true, no: 1, free: st.stock - 1 }); won(); })));
}
if (mode() === 'local') {
  const dev = el('<div style="display:flex;gap:6px;margin:6px 10px 0"></div>'), B = (t, f) => { const b = el(`<button class="btn ol" style="position:static;flex:1;height:34px;background:#c8283a">${t}</button>`); b.onclick = f; dev.append(b); };
  B('PACK RESET', () => { st = { ...NONE, on: true }; keepLocal(); localStorage.removeItem(KEY + '.ad'); hud(); toast('DEV Pioneer Pack: not bought'); });
  B('PACK LAUNCH', () => {
    if (!st.paid || st.given) return toast('Buy the Pioneer Pack first (no real SOL here)');
    const got = rollHere(10), id = (S.sid || 0) + 1; if (!got.some((g) => g.r === 'M')) got[9] = { k: Math.random() < .5 ? 'kuro' : 'ryu', r: 'M', tag: null };
    takeRolls([{ id, n: 10, cost: 0, got, pity: S.pity }, { id: id + 1, n: 0, cost: 0, got: [{ pack: st.no, s: 5, prem: 7, farm: 3 }], pity: S.pity }]); window.PxItems?.gift?.({ k: 'c-dragon', v: 6, t: 'atk', tv: 6 });
  });
  $('devBody').before(dev);
}
setInterval(hud, 1000); hud();
window.Pioneer = { selling, get coming() { return coming || !!$('pioWin'); }, show, card, open, promo, arrive, celebrate, refresh, get st() { return st; } };
})();
