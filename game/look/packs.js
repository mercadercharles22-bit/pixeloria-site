// PIXELORIA — the HERO PACKS: BUDGET PACK (0.25 SOL: 4 summons, 1 day of SHRINE BLESSING, 1 day of AUTO SKILL), STARTER PACK (0.5 SOL: 10 summons, 2 Shards, 3 days of OFFLINE FARM) and WARRIOR PACK (1 SOL: 10 summons with a LEGENDARY
// in them, 3 Shards, 3 days of OFFLINE FARM, 7 days of PREMIUM). Sold during the beta, handed over by themselves on launch day. A wallet may buy each as often
// as it likes, until they are gone (supabase/packs.sql). The PREMIUM PASS (0.25 SOL, 7 days, with 7 days of OFFLINE FARM) is bought the same way, from its own card (premCard in index.html):
// it has no card here and no stock to speak of. The MERCHANT PASS is not sold any more: the MARKETPLACE is open to all, with a SOL fee (look/goods.js). It worked like this (look/items.js asked
// Packs.merchant, the server asks private.is_merchant); it counts as soon as it is paid, also before the launch. Works like the Pioneer Pack (pioneer.js), whose look and payment it shares:
//   the player's wallet sends the SOL straight to the treasury (look/sol-pay.js); the server finds the payment on the blockchain and only then says "paid".
// Where players see it: a little ad on the battle screen, a big ad once a day, the HERO PACKS shelf in the SHOP. Modes are the Arena Shop's
// ('server' signed in · 'out' the website without a connection: nothing is sold · 'local' this PC: a pretend wallet, no SOL).
// All pictures: tools/packs-art.mjs, baked by Pixelorama into look/packs-art/.
(() => {
const D = window.ArenaDraft, SH = window.ArenaShop, PAY = window.SolPay, PIO = window.Pioneer;
if (!D?.kit || !SH || !PAY || !PIO) return console.warn('HERO PACKS left out: something they need is not loaded');
const { el } = D.kit, DIR = 'look/packs-art/', mode = () => (BC.shop ? 'server' : DEMO ? 'out' : SH.mode()), nap = (ms) => new Promise((r) => setTimeout(r, ms));
// the treasury is the Pioneer Pack's: only its fingerprint is here. MOST: the highest price the game agrees to pay for each
const TREASURY = 'f0ce7e6c9402614f4080afe00a989d97c0d0b8b005f2befb6d12f7692c8b3f55', KEY = 'pixeloria.packs';
const KINDS = ['budget', 'starter', 'warrior'], MOST = { budget: 250000000, starter: 500000000, warrior: 1000000000 }, NAME = { budget: 'BUDGET PACK', starter: 'STARTER PACK', warrior: 'WARRIOR PACK' };
const ALL = [...KINDS, 'premium', 'merchant']; MOST.premium = 250000000; NAME.premium = 'PREMIUM PASS'; MOST.merchant = 100000000; NAME.merchant = 'MERCHANT PASS';
const STOCK = { budget: 100, starter: 50, warrior: 30, premium: 1000000, merchant: 1000000 }, KEPT = { budget: 23, starter: 2, warrior: 1, premium: 0, merchant: 0 },   // KEPT: set aside for content creators, the server's pack_cfg.kept
      MINTS = { budget: 4, starter: 10, warrior: 10, premium: 0, merchant: 0 };
// what a pack holds when it arrives (the server sends the same: pack_deliver in supabase/packs.sql)
const KIT = { budget: { s: 0, farm: 0, prem: 0, bless: 1, auto: 1 }, starter: { s: 2, farm: 3, prem: 0 }, warrior: { s: 3, farm: 3, prem: 7 }, premium: { s: 0, farm: 7, prem: 7 }, merchant: { s: 0, farm: 0, prem: 0 } };
const print = async (a) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(a))))].map((b) => b.toString(16).padStart(2, '0')).join('');
const cut = (a) => a.slice(0, 4) + '..' + a.slice(-4), sol = (n) => +(n / 1e9).toFixed(4) + ' SOL';
const SOL = (z = 32) => `<img src="sprites/ui/i-sol.png" alt="SOL" style="width:${z}px;height:${z}px;image-rendering:pixelated">`;

/* ---------- what the server knows, per pack ---------- */
const NONE = (k) => ({ on: false, price: MOST[k], stock: STOCK[k], free: STOCK[k] - KEPT[k], launched: false, mine: 0, given: 0, open: false, left: 0, no: null, sig: null });
let st = Object.fromEntries(ALL.map((k) => [k, NONE(k)])), known = false, asked = 0, tries = 0, isM = false; const watching = {};   // isM: the server says this player may sell
if (mode() === 'local') { known = true; for (const k of ALL) st[k].on = true; try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k of ALL) Object.assign(st[k], s[k] || {}); } catch {} }
const keepLocal = () => { if (mode() === 'local' && !S.noSave) try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
// a payment that was sent and not seen yet: { w: wallet, sig, at }
const PEND = (k) => KEY + '.' + k + '.sent', pending = (k) => { try { const p = JSON.parse(localStorage.getItem(PEND(k)) || 'null'); return p && p.w === WALLET ? p : null; } catch { return null; } };
const remember = (k, sig) => { try { sig ? localStorage.setItem(PEND(k), JSON.stringify({ w: WALLET, sig, at: Date.now() })) : localStorage.removeItem(PEND(k)); } catch {} };
// a payment is moving: sent less than 4 minutes ago, or the server still gives it time (left, 3 minutes). Solana forgets a payment that did not land within about
// a minute and a half, so one that is older and was never seen will not come: the player may buy again (the server looks in the wallet once more before it sells)
const moving = (k) => { const p = pending(k); return !!(p && Date.now() - p.at < 240e3) || (st[k].open && st[k].left > 0); };
const selling = (k) => known && mode() !== 'out' && st[k].on && st[k].free > 0;
const show = () => known && mode() !== 'out' && KINDS.some((k) => st[k].on || st[k].mine > st[k].given);
let drawn = '';
const sees = () => JSON.stringify(KINDS.map((k) => [moving(k), st[k].on, st[k].mine, st[k].given, st[k].open, st[k].launched, st[k].free, st[k].price]));
function take(s) {
  if (!s || typeof s !== 'object') return; for (const k of ALL) if (s[k]) { st[k] = { ...NONE(k), ...s[k] }; if (st[k].mine && !st[k].open) remember(k, null); } const first = !known; known = true;
  if (typeof s.is_merchant === 'boolean' && (first || s.is_merchant !== isM)) { isM = s.is_merchant; merchantNow(); }
  const now = sees(); if (drawn !== now) { drawn = now; hud(); if ($('mShop').classList.contains('show')) renderShop(); if (box.classList.contains('show') && !dlg) open(); }
}
const soon = (p, ms = 15000) => Promise.race([p, nap(ms).then(() => { throw new Error('no answer'); })]);
async function refresh() {
  if (mode() !== 'server' || !PXCloud.packState) return; asked = Date.now(); tries++;
  try { take(await soon(PXCloud.packState())); for (const k of ALL) if (st[k].open || pending(k)) watch(k, pending(k)?.sig, moving(k) ? 60 : 1); } catch (e) { console.warn('packs', e?.message || e); }
}
setInterval(() => { if (mode() === 'server' && !document.hidden && Date.now() - asked > (known ? (ALL.some((k) => !watching[k] && (st[k].open || pending(k))) ? 20e3 : 300e3) : tries < 5 ? 5e3 : 120e3)) refresh(); }, 1000);

/* ---------- pictures ---------- */
const SZ = { card: [150, 216, 1], open: [200, 180, 30], ad: [106, 34, 8], title: [300, 44, 8] }, FILE = { card: (k) => 'k-' + k, open: (k) => 'o-' + k, ad: () => 'h-ad', title: () => 'h-title' };
for (const n of ['h-ad', 'h-title', 'k-budget', 'k-starter', 'k-warrior', 'k-pioneer']) new Image().src = DIR + n + '.png';
// one sheet, z times as big; s = it plays all its frames in s seconds; f = the frame shown
const pic = (n, k, css = '', z = 2, s = 0, f = 0, cls = '') => { const [w, h, c] = SZ[n]; return `<i class="piI ${cls}" style="width:${w * z}px;height:${h * z}px;background-image:url(${DIR}${FILE[n](k)}.png);background-size:${w * c * z}px ${h * z}px;background-position:-${f * w * z}px 0;${s ? `--b:-${w * c * z}px;animation:piRun ${s}s steps(${c}) infinite;` : ''}${css}"></i>`; };
const T = (x, y, t, c = '#fff', k = '', css = '') => `<div class="piT ${k}" style="left:${x}px;top:${y}px;color:${c};${css}">${t}</div>`;
const rays = (x, y, css = '') => `<i class="piI" style="left:${x - 300}px;top:${y - 300}px;width:600px;height:600px;background:url(look/item-art/i-wrays-L.png) 0 0/4800px 600px;--b:-4800px;animation:piRun 1.4s steps(8) infinite;${css}"></i>`;
const sparks = (L) => L.map(([x, y, d]) => `<img class="piS" src="sprites/ui/s-sparkle.png" style="left:${x}px;top:${y}px;animation-delay:${d}s" alt="">`).join('');
const btn = (t, col, fn, style = '', cls = '') => { const b = el(`<button class="piU ol ${cls}" style="${style}--u:url(look/art/u-b-${col}.png);--d:url(look/art/u-b-${col}-dn.png)">${t}</button>`); b.onclick = (e) => { e.stopPropagation(); fn(b); }; return b; };

const css = document.createElement('style');
css.textContent = `
@keyframes pkGlow{0%,100%{filter:drop-shadow(0 0 6px #ff8a3a99)}50%{filter:drop-shadow(0 0 16px #ffb04aee)}}
@keyframes pkLift{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes pkIn{0%{transform:translateY(40px) scale(.9);opacity:0}100%{transform:none;opacity:1}}
.pkP{position:relative;flex:none;width:720px;height:412px;text-align:left;background:#160a1c;box-shadow:0 0 0 4px #0e0716,0 0 0 8px #f6b93c,0 0 0 12px #0e0716,inset 0 0 0 4px #3a1a30}
.pkP .bg{position:absolute;inset:4px;overflow:hidden;background:repeating-linear-gradient(135deg,#1c0c22 0 12px,#190a1f 12px 24px)}
.pkC{position:absolute;width:300px;height:432px;cursor:pointer;animation:pkIn .4s steps(6) both}.pkC:hover{filter:brightness(1.08)}
.pkC.hot{animation:pkIn .4s steps(6) both,pkGlow 1.6s steps(4) infinite .4s}.pkC.hot .lift{animation:pkLift 2.4s steps(6) infinite}
.pkC .lift{position:absolute;inset:0}
.pkZ{position:absolute;width:300px;height:432px}.pkZ>.pkC{left:0;top:0}
@keyframes pkSweep{0%,45%{background-position:160% 0}100%{background-position:-60% 0}}
@keyframes pkGold{0%,100%{filter:drop-shadow(0 0 8px #ffc04acc) brightness(1)}50%{filter:drop-shadow(0 0 22px #ffe27a) brightness(1.12)}}
.pkZ.shine>.pkC{animation:pkIn .4s steps(6) both,pkGold 1.4s steps(5) infinite .4s}.pkZ.shine .lift{animation:pkLift 2.4s steps(6) infinite}
.pkZ.shine .lift::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(110deg,#fff0 42%,#fff7 48%,#fffd 50%,#fff7 52%,#fff0 58%) 160% 0/300% 100% no-repeat;mix-blend-mode:overlay;animation:pkSweep 2.6s linear infinite}
.pkZ.shine .pkLeft,.pkZ.shine .pkMine,.pkZ.shine .piU{z-index:2}
.pkLeft{position:absolute;right:-10px;top:-12px;z-index:2;background:#e0304a;color:#fff;padding:5px 8px 3px;box-shadow:0 0 0 2px #0e0716,0 0 0 4px #ffd84a;line-height:16px;font:12px/16px 'Press Start 2P',monospace}
.pkLeft.out{background:#4a4258}.pkMine{position:absolute;left:10px;top:-12px;z-index:2;background:#1f8a4a;color:#fff;padding:5px 8px 3px;box-shadow:0 0 0 2px #0e0716,0 0 0 4px #9fe0ff;font:12px/16px 'Press Start 2P',monospace}
.pkC .piU{left:14px;top:380px;width:272px;height:44px}.pkP>.btn.x{right:-14px!important;top:-18px!important;z-index:9}.pkP>.piTest{top:auto;bottom:-34px}
.pkShelf{grid-column:1/-1;position:relative;height:452px;margin:6px 0 4px}
#mPk .pkP.solo{width:460px;background:none;border:0;box-shadow:none}#mPk .pkP.solo .piD{background:none}#mPk{z-index:6}#mPk.over{z-index:28}#pkWin{position:absolute;inset:0;z-index:30;background:rgba(14,3,12,.93);box-shadow:0 0 0 1000px rgba(14,3,12,.93);cursor:pointer}
#pkWin>*{z-index:3}#pkWin .pop{animation:piPop .34s steps(6) both}
.shNav .btn.nPACKS{background:#1f7a6a;color:#ffe9a0;animation:piBuy 1.1s steps(2) infinite}
@media(prefers-reduced-motion:reduce){.pkC.hot,.pkC.hot .lift,.shNav .btn.nPACKS{animation:none}}`;
document.head.append(css);

/* ---------- a card: the picture, how many are left, the BUY button with the server's price ---------- */
function card(k, x, y, onBuy) {
  const s = st[k], hot = false, c = el(`<div class="pkC ol${hot ? ' hot' : ''}" style="left:${x}px;top:${y}px"><div class="lift">${pic('card', k, 'left:0;top:0')}</div></div>`), lift = c.firstChild;
  if (k === 'pioneer') {
    const p = PIO.st, n = p.free > 0; lift.append(el(`<div class="pkLeft${n ? '' : ' out'}">${n ? p.free + (p.paid ? '' : ' OF ' + p.stock) + ' LEFT' : 'SOLD OUT'}</div>`));
    lift.append(btn(p.paid ? 'YOU OWN IT' : SOL() + '<span>' + (n ? sol(p.price) : 'SOLD OUT') + '</span>', p.paid ? 'green' : n ? 'gold' : 'grey', () => { sfx('tap'); close(); PIO.open(); }, '', 'px' + (n && !p.paid ? ' buy' : '')));
    c.onclick = () => { sfx('tap'); close(); PIO.open(); }; return c;
  }
  const n = s.free > 0; lift.append(el(`<div class="pkLeft${n ? '' : ' out'}">${n ? s.free + (s.mine ? '' : ' OF ' + s.stock) + ' LEFT' : 'SOLD OUT'}</div>`));
  if (s.mine) lift.append(el(`<div class="pkMine">YOU HAVE ${s.mine}</div>`));
  const busy = moving(k);
  lift.append(btn(busy ? 'CHECKING...' : n ? SOL() + '<span>' + sol(s.price) + '</span>' : 'SOLD OUT', busy ? 'blue' : n ? 'gold' : 'grey', () => (busy ? (chain(k), watch(k, pending(k)?.sig)) : n ? onBuy(k) : sfx('no')), '', 'px' + (n && !busy ? ' buy' : '')));
  c.onclick = () => (n && !busy ? onBuy(k) : null); return c;
}

/* ---------- the battle screen: SALE on the SHOP button while a pack is for sale ---------- */
const hud = () => LOOK.tag('shopB', !!S.tut && (KINDS.some(selling) || PIO.selling()) ? 'SALE' : '');
// the pre-sale ad, the first time the game opens on a day (premPromo in index.html). 'wait' = the server was not asked yet
function promo() {
  if (mode() === 'server' ? !known && tries < 4 : mode() === 'out' && performance.now() < 12e3) return 'wait';
  return !!S.tut && (KINDS.some(selling) || (PIO.show() && !PIO.st.paid && PIO.st.free > 0));
}

/* ---------- the HERO PACKS shelf in the SHOP ---------- */
function shelf(g) {
  if (!show()) return; const list = KINDS.filter((k) => st[k].on || st[k].mine > st[k].given), full = list.length * 314 - 14;
  const w = g.clientWidth || 690, z = Math.min(1, (w - 8) / full), d = el(`<div class="pkShelf" style="height:${Math.ceil(452 * z)}px"></div>`), in_ = el(`<div style="position:relative;height:452px;zoom:${z}"></div>`); g.append(d); d.append(in_);
  const x0 = Math.max(0, Math.round((w / z - full) / 2));
  list.forEach((k, i) => in_.append(card(k, x0 + i * 314, 12, (q) => { sfx('tap'); open(); confirm(q); })));
}

/* ---------- the big ad: every pack side by side ---------- */
const box = el('<div id="mPk" class="modal"></div>'); $('mStage').after(box); box.onclick = (e) => { if (e.target === box && !dlg) close(); };
const alone = (k) => { if (box.classList.contains('show') || (k !== 'merchant' && k !== 'premium')) return; solo = true; box.classList.toggle('over', k === 'merchant'); };
let solo = false; // a pass is being bought: only its payment shows, not the window of the Hero Packs
const close = () => { shut(); solo = false; box.classList.remove('show', 'over'); box.replaceChildren(); };
function open() {
  const pio = PIO.show() && !PIO.st.given, list = ['budget', 'starter', ...(pio ? ['pioneer'] : []), 'warrior'].filter((k) => k === 'pioneer' || st[k].on || st[k].mine > st[k].given);
  const gap = 12, W0 = list.reduce((a, k) => a + 300 * (k === 'pioneer' ? 0.76 : 0.68), 0) + gap * (list.length - 1), PW = Math.min(916, Math.max(720, Math.ceil(W0) + 36)), fit = Math.min(1, (PW - 20) / W0); // four packs: a wider window, so the cards stay big
  const Z = (k) => (k === 'pioneer' ? 0.76 : 0.68) * fit, W = list.reduce((a, k) => a + 300 * Z(k), 0) + gap * (list.length - 1); let x = Math.round((PW - W) / 2);
  const p = el(`<div class="pkP ol" style="width:${PW}px"><div class="bg">${rays(PW / 2, 230, 'opacity:.6')}${sparks([[30, 90, 0], [PW - 40, 110, .5], [40, 330, .9], [PW - 48, 320, .3], [250, 60, 1.2], [PW - 258, 70, .7]])}</div>
    ${pic('title', '', `left:${(PW - 450) / 2}px;top:-30px`, 1.5, 1.6)}${T(0, 386, 'PAID STRAIGHT FROM YOUR WALLET · EVERYTHING ARRIVES ON LAUNCH DAY', '#c8a8b8', 'c', `width:${PW}px`)}
    ${mode() === 'local' ? '<div class="piTest">TEST ON THIS PC: NO REAL SOL</div>' : ''}</div>`);
  for (const k of list) { const z = Z(k), w = el(`<div class="pkZ${k === 'pioneer' ? ' shine' : ''}" style="left:${Math.round(x / z)}px;top:${Math.round((44 + (0.76 - z) * 432) / z)}px;zoom:${z}"></div>`); w.append(card(k, 0, 0, confirm)); p.append(w); x += 300 * z + gap; }
  const X = el('<button class="btn x ol" style="left:auto">✕</button>'); X.onclick = () => { sfx('tap'); close(); }; p.append(X);
  box.replaceChildren(p); box.classList.add('show');
  if (mode() === 'server' && Date.now() - asked > 10e3) refresh();
}

/* ---------- paying (the same steps as the Pioneer Pack) ---------- */
let dlg = null, step = 0; const shut = () => { dlg?.remove(); dlg = null; step++; };
function ask(html, ...buttons) { shut(); if (!box.classList.contains('show')) { if (solo) { box.replaceChildren(el(`<div class="pkP solo ol">${mode() === 'local' ? '<div class="piTest">TEST ON THIS PC: NO REAL SOL</div>' : ''}</div>`)); box.classList.add('show'); } else open(); } dlg = el(`<div class="piD ol"><div class="in">${html}</div></div>`); dlg.firstChild.append(...buttons); box.firstChild.append(dlg); return step; }
const IC = { 'YOU PAY': 0, SEND: 0, 'FROM YOUR WALLET': 1, TO: 2, 'YOU GET IT': 3 }, rs = (...r) => '<div class="rs">' + r.join('') + '</div>';
const key = (a) => `<span class="piK">${a}</span>`, row = (a, b) => `<div class="r"><i style="--i:${IC[a] ?? 0}"></i><span>${a}</span><b>${b}</b></div>`, two = (...b) => { const d = el('<div class="two"></div>'); d.append(...b); return d; };
const back = (t = 'BACK', col = 'violet') => btn(t, col, () => { sfx('tap'); if (solo) close(); else shut(); });
const named = (n) => n.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 20), mine = () => cut(mode() === 'local' ? '7XF3demo9CQA' : WALLET);
const GET = { merchant: 'OPENS THE MARKET: BUY AND SELL HEROES, SHARDS AND ITEMS. ONE TIME, YOURS FOR GOOD', premium: '7 DAYS OF x2 SPEED · AUTO SKILL · SHRINE BLESSING · +10% MAGIC FIRE · 7 DAYS OFFLINE FARM', budget: '4 MINTS · 1 DAY SHARD BOOST · 1 DAY AUTO SKILL', starter: '10 MINTS · 2 SHARDS · 3 DAYS OFFLINE FARM', warrior: '10 MINTS WITH A LEGENDARY · 3 SHARDS · 3 DAYS OFFLINE FARM · 7 DAYS PREMIUM' };
function confirm(k, sure) {
  if (!(st[k].free > 0)) return no(k, 'sold'); if (!sure && (st[k].open || pending(k)) && !moving(k)) return no(k, 'lost'); // look in the wallet before paying a second time
  sfx('tap'); const L = mode() === 'local' ? ['TEST WALLET'] : PAY.wallets(), last = localStorage.getItem('pixeloria.walletName') || ''; L.sort((a, b) => (b === last) - (a === last));
  const pay = L.slice(0, 3).map((n, i) => btn((PAY.icon(n) ? `<img src="${PAY.icon(n)}" alt="">` : '') + '<span>PAY WITH ' + named(n) + '</span>', i ? 'violet' : 'gold', () => go(k, n)));
  ask(`<h3>${NAME[k]}</h3><p style="color:#ffe27a">${GET[k]}</p>${rs(row('YOU PAY', SOL(24) + ' ' + sol(st[k].price)), row('FROM YOUR WALLET', key(mine())), row('TO', 'PIXELORIA TREASURY'), row('YOU GET IT', k === 'merchant' || st[k].launched ? 'RIGHT AWAY' : 'ON LAUNCH DAY'))}<p style="margin-top:12px">${L.length ? 'YOUR WALLET ASKS YOU TO APPROVE IT. A PAYMENT ON SOLANA CAN NOT BE TAKEN BACK.' : 'NO WALLET FOUND HERE. OPEN THE GAME IN THE BROWSER THAT HAS YOUR WALLET, OR INSIDE YOUR WALLET APP.'}</p>`, ...pay, back());
}
const WHY = {
  sold: 'THE LAST PACK WAS JUST SOLD. NOTHING WAS PAID.', held: 'THE LAST PACKS ARE KEPT FOR PLAYERS WHO ARE PAYING RIGHT NOW. NOTHING WAS PAID, TRY AGAIN IN 3 MINUTES.', late: 'THIS PAYMENT CAME AFTER THE LAST PACK WAS SOLD. WRITE TO US ON DISCORD WITH YOUR PAYMENT NUMBER.',
  closed: 'THIS PACK IS NOT ON SALE RIGHT NOW.', has: 'YOU ARE A MERCHANT ALREADY. NOTHING WAS PAID.', treasury: 'THIS WALLET IS THE TREASURY ITSELF. USE ANOTHER ONE.', wallet: 'YOUR WALLET WAS NOT FOUND. SIGN IN AGAIN AND TRY ONCE MORE.', slow: 'ONE MOMENT, THEN TRY AGAIN.',
  node: 'SOLANA DOES NOT ANSWER RIGHT NOW. NOTHING WAS PAID, TRY AGAIN IN A MINUTE.', server: 'THE SERVER DID NOT ANSWER. NOTHING WAS PAID, TRY AGAIN.', price: 'THE PRICE CHANGED. CLOSE THIS PAGE AND OPEN IT AGAIN.',
  refused: 'YOU DID NOT APPROVE IT. NOTHING WAS PAID.', unsure: 'THE WALLET DID NOT FINISH. IF YOU DO SEE A PAYMENT IN IT, DO NOT PAY AGAIN: WAIT A MINUTE AND THE PACK SHOWS UP HERE.',
  lost: 'WE DID NOT FIND YOUR PAYMENT ON SOLANA. LOOK IN YOUR WALLET FIRST: IF NO SOL LEFT IT, TRY AGAIN. IF IT DID, DO NOT PAY AGAIN AND WRITE TO US ON DISCORD.',
  failed: 'THE PAYMENT FAILED ON SOLANA. THE SOL STAYED IN YOUR WALLET. CHECK THAT YOU HAVE ENOUGH, THEN TRY AGAIN.', other: 'THIS PAYMENT DOES NOT MATCH THE PACK. WRITE TO US ON DISCORD WITH YOUR RECEIPT.',
};
const no = (k, why) => { alone(k); sfx('no'); ask(`<h3 style="color:#ff9aa8">${why === 'lost' ? 'NOT FOUND' : 'NOT PAID'}</h3><p>${why === 'account' ? 'YOUR WALLET APP IS ON ANOTHER ACCOUNT. SWITCH TO ' + key(mine()) + ' AND TRY AGAIN.' : WHY[why] || WHY.server}</p>`, two(back('CLOSE'), btn('TRY AGAIN', 'gold', () => confirm(k, true)))); };
async function go(k, name) {
  const me = ask('<h3>ONE MOMENT</h3><div class="load"><i style="width:30%"></i></div><p>GETTING THE PAYMENT READY...</p>'); let order, sig;
  if (mode() === 'local') { await nap(500); if (step === me) pretend(k); return; }
  try { order = await PXCloud.packOrder(k); } catch (e) { console.warn('packs', e); if (step === me) no(k, 'server'); return; }
  if (step !== me) return; if (order.state) take(order.state); if (order.no === 'wait') { chain(k); watch(k); return; } if (!order.ok) return no(k, order.no);
  if (await print(order.to) !== TREASURY || order.lamports !== st[k].price || order.lamports > MOST[k]) return no(k, 'price'); if (step !== me) return; if (order.from !== WALLET) return no(k, 'wallet');
  const at = ask(`<h3>LOOK AT YOUR WALLET</h3><div class="load"><i style="width:60%"></i></div><p>APPROVE <span style="color:#ffe27a">${sol(order.lamports)}</span> IN ${named(name)}. IF NOTHING OPENED, CLICK THE ICON OF YOUR WALLET.</p>`);
  try { sig = await PAY.pay(name, order); } catch (e) { console.warn('packs', e); const said = e?.why || (e?.code === 4001 || /reject|denied|declin|cancel/i.test(e?.message || '') ? 'refused' : 'unsure'); if (step === at) no(k, said); if (said === 'unsure') setTimeout(() => watch(k, null, 6), 8000); return; }
  remember(k, sig); st[k].open = true; hud(); chain(k); watch(k, sig);
}
const chain = (k) => { alone(k); sfx('up'); ask('<h3>PAYMENT SENT!</h3><div class="load"><i style="width:100%;animation:piBar 28s linear"></i></div><p>SOLANA IS CONFIRMING IT. THIS TAKES ABOUT HALF A MINUTE.</p><p style="color:#9fe0ff">YOU CAN CLOSE THIS AND GO ON: THE ' + (solo ? 'PASS' : 'PACK') + ' IS YOURS AS SOON AS IT IS CONFIRMED.</p>', btn(BC.done ? 'OK' : 'KEEP PLAYING', 'blue', () => { sfx('tap'); close(); })); dlg.dataset.k = 'chain'; };
// ask the server until it has seen the payment; it looks at the blockchain itself
async function watch(k, sig, most = 60) {
  if (watching[k] || mode() === 'local') return; watching[k] = true; let r = null; const had = st[k].mine;
  try { for (let i = 0; i < most && st[k].mine <= had; i++) {
    try { r = await soon(PXCloud.packCheck(k, sig)); take(r.state); } catch (e) { r = null; console.warn('packs', e?.message || e); }
    if (r?.see === 'ok') break;
    if (['failed', 'other', 'late'].includes(r?.see)) { remember(k, null); st[k].open = false; hud(); if (dlg?.dataset.k === 'chain') no(k, r.see); return; }
    if (r?.see === 'none' && !sig && i > 1 && !st[k].open) break; if (most > 6 && i > 3 && r && !moving(k)) break; if (i < most - 1) await nap(i < 20 ? 3000 : 8000);
  } } finally { watching[k] = false; }
  if (st[k].mine > had || r?.see === 'ok') { remember(k, null); return won(k); }
  if (pending(k) && Date.now() - pending(k).at > 240e3 && r && r.see !== 'ok') { remember(k, null); hud(); }
  if (dlg?.dataset.k === 'chain' && r && !moving(k)) return no(k, 'lost');
  if (dlg?.dataset.k === 'chain') ask('<h3>NOT SEEN YET</h3><p>WE KEEP LOOKING. IF THE SOL LEFT YOUR WALLET, YOUR ' + (solo ? 'PASS' : 'PACK') + ' IS SAFE: IT SHOWS UP BY ITSELF. DO NOT PAY AGAIN.</p>', back('OK', 'blue'));
}
const calm = () => (BC.done || (!S.paused && !TV.on)) && !SUMC.on && !D.A.on && !$('itGot') && !$('pioWin') && !$('pkWin') && !PIO.coming && (box.classList.contains('show') || !document.querySelector('.modal.show:not(#mClosed)'));
// may this player use the MARKETPLACE? null = not known yet. The demo sells pretend things; this PC needs the pretend Merchant Pass
const merchant = () => (mode() === 'out' ? !!(typeof DEMO !== 'undefined' && DEMO) : mode() === 'local' ? st.merchant.mine > 0 : known ? isM || st.merchant.mine > 0 : null);
function merchantNow() { if (mode() === 'server') S.eco.merchant = !!merchant(); window.dispatchEvent(new Event('px-merchant')); }   // the market draws itself again
async function won(k) {
  if (k === 'merchant') { keepLocal(); close(); isM = true; sfx('star'); sfx('cash'); showBanner('MERCHANT UNLOCKED!', '#7dff8a'); toast('🏪 You are a MERCHANT! The MARKET is open: buy and sell heroes, 🔷 Shards and items'); merchantNow(); return; }
  if (k === 'premium') { // no pack to burst open: the pass is paid, and comes on launch day (or with the next save)
    keepLocal(); close(); const s = st[k];
    if (mode() === 'local') return takeRolls([{ id: (S.sid || 0) + 1, n: 0, cost: 0, got: [{ kit: 'premium', no: s.no || s.mine, ...KIT.premium }], pity: S.pity }]);
    sfx('up'); showBanner('PREMIUM PAID!', '#ffd84a'); toast(s.launched ? '👑 PREMIUM PASS paid: it starts in a moment' : '👑 PREMIUM PASS paid: your 7 days start on launch day'); if (s.launched && mode() === 'server') cloudPush(true); return;
  }
  keepLocal(); hud(); while (!calm()) await nap(500); close(); celebrate(k); if (st[k].launched && mode() === 'server') cloudPush(true); }

/* ---------- the big moment: the pack charges up, bursts open and shows what was inside ---------- */
let coming = false;
async function celebrate(k, { kit = null, got = [] } = {}) {
  $('pkWin')?.remove(); const o = el('<div id="pkWin" class="ol"></div>'); box.after(o); const add = (h) => { const e = typeof h === 'string' ? el(h) : h; o.append(e); return e; };
  let skip = false; o.onclick = () => (skip = true);
  add(rays(480, 190, 'opacity:.35'));
  const film = add(`<div style="position:absolute;left:280px;top:6px">${pic('open', k, 'position:static', 2)}</div>`).firstChild;
  const SOUND = { 3: 'winKnock0', 6: 'winKnock1', 9: 'winKnock2', 10: 'winC', 14: 'winPop', 16: 'winPop', 18: 'winPop', 20: 'winPop' };
  for (let f = 0; f < 30; f++) { film.style.backgroundPosition = `-${f * 400}px 0`; if (!skip && SOUND[f] && (k === 'warrior' || f !== 20)) sfx(SOUND[f]); if (f === 10) { S.flash = .5; S.shake = .3; } if (!skip) await nap(f < 10 ? 90 : 70); }
  let loop = 22; const spin = setInterval(() => { film.style.backgroundPosition = `-${loop * 400}px 0`; loop = loop >= 29 ? 22 : loop + 1; }, 90);
  if (!o.isConnected) return clearInterval(spin);
  const s = st[k];
  add(T(0, 380, kit ? `YOUR ${NAME[k]} IS HERE!` : `PAYMENT CONFIRMED · ${NAME[k]} <span style="color:#ffe27a">#${s.no || s.mine}</span>`, '#fff', 'px c pop', 'width:960px'));
  add(T(0, 410, kit ? 'EVERYTHING IS IN YOUR GAME NOW. THANK YOU!' : s.launched ? 'YOUR PACK DROPS INTO THE GAME IN A MOMENT' : 'YOUR PACK ARRIVES BY ITSELF ON LAUNCH DAY. NOTHING ELSE TO DO!', '#9fe0ff', 'c pop', 'width:960px'));
  const end = () => { sfx('tap'); clearInterval(spin); o.remove(); coming = false; };
  if (kit && got.length) add(btn(`SEE MY ${got.length} SUMMONS`, 'gold', () => { end(); openSummon(); $('res').innerHTML = ''; $('feat').style.display = 'none'; sumPlay(got, () => showRes(got)); }, 'left:330px;top:450px;width:300px;height:56px;', 'buy'));
  else add(btn(kit ? "LET'S GO!" : 'AWESOME!', 'gold', end, 'left:380px;top:450px;width:200px;height:56px;', 'buy'));
  o.onclick = null;
}
// launch day: the server handed a pack over and the save has it already (takeRolls in index.html). got: the 10 summons, when they came with it
async function arrive(kits, got = []) {
  for (const kit of kits.filter((q) => q.kit === 'premium')) { st.premium.given++; keepLocal(); window.premFx?.(kit.prem, kit.farm); } kits = kits.filter((q) => q.kit !== 'premium'); if (!kits.length) return refresh();
  coming = true; for (const kit of kits) { const k = kit.kit; if (st[k]) st[k].given++; } keepLocal(); hud(); if ($('mShop').classList.contains('show')) renderShop();
  await nap(1200); for (const [i, kit] of kits.entries()) { while (!calm()) await nap(500); close(); await celebrate(kit.kit, { kit, got: i ? [] : got }); while ($('pkWin')) await nap(300); }
  coming = false; refresh();
}

/* ---------- this PC only: a pretend wallet ---------- */
function pretend(k) {
  ask(`<h3 style="color:#8cf07a">TEST WALLET</h3><p>THIS STANDS IN FOR PHANTOM. NO REAL SOL MOVES.</p>${rs(row('SEND', sol(st[k].price)), row('TO', 'PIXELORIA TREASURY'))}`, two(btn('REJECT', 'grey', () => no(k, 'refused')), btn('APPROVE', 'green', async () => {
    chain(k); dlg.querySelector('.load i').style.animationDuration = '3.2s'; await nap(3300); const s = st[k]; s.mine++; s.free--; s.no = s.stock - s.free; won(k); })));
}
if (mode() === 'local') {
  const dev = el('<div style="display:flex;gap:6px;margin:6px 10px 0"></div>'), B = (t, f) => { const b = el(`<button class="btn ol" style="position:static;flex:1;height:34px;background:#1f7a6a">${t}</button>`); b.onclick = f; dev.append(b); };
  B('PACKS RESET', () => { st = Object.fromEntries(ALL.map((k) => [k, { ...NONE(k), on: true }])); keepLocal(); localStorage.removeItem(KEY + '.ad'); hud(); toast('DEV Hero Packs: none bought'); });
  B('PACKS AD', () => { $('devP').classList.remove('show'); open(); });
  B('PACKS LAUNCH', () => {
    const k = KINDS.find((q) => st[q].mine > st[q].given); if (!k) return toast('Buy a Hero Pack first (no real SOL here)');
    const got = rollHere(MINTS[k]), id = (S.sid || 0) + 1; if (k === 'warrior' && !got.some((g) => g.r === 'L' || g.r === 'M')) got[9] = { k: Math.random() < .5 ? 'yuki' : 'hikari', r: 'L', tag: null };
    takeRolls([{ id, n: MINTS[k], cost: 0, got, pity: S.pity }, { id: id + 1, n: 0, cost: 0, got: [{ kit: k, no: st[k].no, ...KIT[k] }], pity: S.pity }]);
  });
  $('devBody').before(dev);
}
setInterval(hud, 1000); hud();
// the PREMIUM PASS card's BUY button
function buy(k) {
  if (mode() === 'out') { sfx('no'); return toast(typeof DEMO !== 'undefined' && DEMO ? 'Nothing can be bought in the demo' : 'Sign in with your wallet to buy it'); }
  if (!known) { refresh(); return toast('One moment, then try again'); }
  if (!st[k].on) { sfx('no'); return toast(NAME[k] + ' is not on sale right now'); }
  close(); alone(k);   // the MERCHANT PASS is bought from the market or the bag: above them
  if (moving(k)) { chain(k); return watch(k, pending(k)?.sig); }
  confirm(k);
}
window.Packs = { buy, get merchant() { return merchant(); }, get coming() { return coming || !!$('pkWin'); }, show, shelf, open, promo, arrive, celebrate, refresh, get st() { return st; } };
})();
