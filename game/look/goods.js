// PIXELORIA — heroes and Shards in the MARKETPLACE. Loaded before items.js, which owns the market window and calls join() here.
// The offers live on the server (supabase/goods.sql). The cards, the buy and sell window and their art come from the first market in index.html
// (mkValue, mkHeroCv, mkShardArt, mkPow, the .mc styles). On this PC without a wallet the other sellers are made up.
(() => {
'use strict';
const KEY = 'pixeloria.goods', FEE = .1, DAY = 864e5, ok = (h) => h && (h.t === 'shard' ? h.n > 0 : HEROES[h.k]);
let X = null, shop = [], mine = [], hist = [], locks = { heroes: {}, n: 0, until: 0 }, known = false, askedAt = 0, rar = 'ALL', sort = 'DEAL', ssort = 'CHEAP', sel = null, how = '', pf = 1, q = 1;
let loc = { v: 1, id: 1, shop: [], mine: [], hist: [], locks: [] };
// a hero costs p, Shards cost p each. g marks it for items.js; price and avg are for all of it, at and until in this PC's time
const thing = (h) => (h.t === 'shard' ? { t: 'shard', n: h.n } : { t: 'hero', k: h.k, lv: h.lv, st: h.st, asc: h.asc, ...(h.dupe ? { dupe: true } : {}) });
const full = (h) => ({ ...h, g: 1, id: 'g' + h.id, no: h.id, price: h.p * (h.t === 'shard' ? h.n : 1), avg: mkValue(h), at: Date.now() - (h.ago || 0) * 1000 });
const hero = (h) => h.t === 'hero', off = (L) => Math.round((1 - L.price / L.avg) * 100), rarOf = (L) => (hero(L) ? HEROES[L.k].rar : 'S'), coin = '<i class="coinA"></i>';
const nameOf = (h) => (hero(h) ? `<span style="color:${RAR[HEROES[h.k].rar].c}">${HEROES[h.k].name}</span> LV ${h.lv}${h.st ? ' ★' + h.st : ''}` : `<span style="color:#e3a6ff">${h.n} SHARD${h.n > 1 ? 'S' : ''}</span>`);
const locked = (k) => Math.max(0, (locks.heroes[k] || 0) - Date.now()), lockN = () => (locks.until > Date.now() ? locks.n : 0), canShards = () => Math.max(0, S.shard - lockN()), open = () => shop.filter((L) => !L.me);
const NO = { fee: 'The SOL fee is missing, try again', pending: 'One moment, try again', gone: 'You do not have this any more', last: "You can't sell your last hero", first: "Your first hero stays with you: it can't be sold", changed: 'This has changed, look at it again', locked: 'What you bought can be sold again after 24 hours', price: 'This price is not allowed', name: 'Pick a username first',
  new: 'Trading opens after 1 hour of play', full: '20 heroes and Shard offers at once is the most', sold: 'Too late: somebody was faster', own: 'This is your own offer', poor: 'Not enough withdrawable ⚡ MAGIC FIRE: the market takes only what you earned by playing, deposited or got from sales', closed: 'The market is closed for this account' };

/* ---------- what the server or this PC knows ---------- */
function takeState(r) {
  if (!r?.mine) return; mine = r.mine.filter(ok).map(full); hist = r.hist.filter(ok); known = true; const now = Date.now(), h = {};
  for (const k in r.locks.heroes) h[k] = now + r.locks.heroes[k] * 1000; locks = { heroes: h, n: r.locks.n, until: now + r.locks.left * 1000 };
}
function local() {
  const now = Date.now(); loc.locks = loc.locks.filter((l) => l.until > now); const h = {}; for (const l of loc.locks) if (l.k) h[l.k] = l.until; const s = loc.locks.filter((l) => !l.k);
  locks = { heroes: h, n: s.reduce((a, l) => a + l.n, 0), until: s.length ? Math.min(...s.map((l) => l.until)) : 0 }; shop = loc.shop.map(full); mine = loc.mine.map(full); hist = loc.hist; known = true; if (!S.noSave) try { localStorage.setItem(KEY, JSON.stringify(loc)); } catch {}
}
async function refresh(force) {
  const m = X.mode(); if (m !== 'server' || (!force && Date.now() - askedAt < 15000)) return; askedAt = Date.now();
  try { const [a, b] = await Promise.all([PXCloud.goodsMarket(), PXCloud.goodsState()]); if (X.busy) return; shop = a.filter(ok).map(full); takeState(b); X.draw(); } catch (e) { console.warn('hero market', e); }
}
// the SOL fee of every sale put up and every purchase (market-fee.sql), from the player's own wallet. The server asks for it last, when all the
// rest is fine. A fee that was paid but not used stays with the player for the next time, so a closed page or a lost race costs nothing
// Since 2026-12-26 buying costs half of what selling costs (supabase/sol-fees.sql has the same numbers)
// 'game' = everything else that is bought: summons, chests, Arena Shop, potions, tower climbs, paid event tries, SHOP boosts, backpack, worlds
const SOLFEE = { buy: .0015, sell: .003, game: .001 }, FEE_TO = 'A7hzpVp4MVhG2a5ghRRCiKmJLJex5d8hw5eBZDMrhAYf', FKEYS = { sell: 'pixeloria.marketfee', buy: 'pixeloria.marketfee.buy', game: 'pixeloria.marketfee.game' }, KEPT = { buy: 'the next time you buy in the market', sell: 'the next time you sell', game: 'your next purchase' }, nap = (ms) => new Promise((r) => setTimeout(r, ms));
document.head.insertAdjacentHTML('beforeend', '<style>body.solFee #toast{z-index:60}.mkPick{display:flex;gap:8px;margin:6px 0}.mkPick .btn{position:relative;flex:1;min-width:0;height:auto;padding:5px 6px;opacity:.6;line-height:1.35}.mkPick .btn.on{opacity:1;background:#2f8f4a;box-shadow:0 0 0 2px #ffd84a}.mkPick .btn.dim{opacity:.4}.mkPick small{display:block;font-size:.72em;color:#d8d2ff}</style>');
let note = ''; const tellFee = (short, long) => { note = short; if (long) toast(long); if (sel) draw(); X.sheet?.(); };
const FNO = { closed: 'The market is closed right now', wallet: 'Sign in with your wallet first', node: 'Solana does not answer right now: nothing was paid, try again', failed: 'The SOL fee failed on Solana: check that you have enough SOL, then try again', other: 'That payment is not the SOL fee of the market', gone: 'The SOL fee never reached Solana: try again' };
async function payFee(kind) { // '' = paid, or why not
  const FKEY = FKEYS[kind];
  for (let turn = 0; turn < 2; turn++) {
    const f = await PXCloud.marketFee(kind); if (f.no) return FNO[f.no] || 'The server said no'; if (f.free || f.paid) return '';
    let sig = f.sent; if (!sig) try { const m = JSON.parse(localStorage.getItem(FKEY) || 'null'); if (m?.id === f.id) sig = m.sig; } catch {}
    const old = !!sig;
    if (!old) {
      if (f.to !== FEE_TO || f.from !== WALLET || f.lamports > Math.round(SOLFEE[kind] * 1e9)) return 'The fee has changed: refresh the page and try again';
      const L = window.SolPay ? SolPay.wallets() : [], last = (() => { try { return localStorage.getItem('pixeloria.walletName') || ''; } catch { return ''; } })(), name = L.includes(last) ? last : L[0];
      if (!name) return 'No Solana wallet found here: open the game in the browser of your wallet';
      tellFee('LOOK AT YOUR WALLET', '🪙 Confirm the ' + f.lamports / 1e9 + ' SOL fee in ' + name);
      try { sig = await SolPay.pay(name, f); } catch (e) { console.warn('market fee', e); return e?.why === 'account' ? 'Switch your wallet to the account you signed in with' : e?.code === 4001 || /reject|denied|declin|cancel/i.test(e?.message || '') ? 'You did not approve the fee: nothing was paid' : 'The wallet did not finish: check its history before you pay again'; }
      try { localStorage.setItem(FKEY, JSON.stringify({ id: f.id, sig })); } catch {}
    }
    tellFee('CONFIRMING THE FEE...', '⏳ Solana is confirming the fee, about 20 seconds');
    let r = null; for (let i = 0; i < 45; i++) { try { r = await PXCloud.marketFeeCheck(f.id, sig); } catch (e) { r = null; console.warn('market fee', e); } if (r && !r.wait) break; await nap(i < 10 ? 2500 : 4000); }
    if (r?.paid || (r?.no && r.no !== 'other')) try { localStorage.removeItem(FKEY); } catch {}
    if (r?.paid) return ''; if (!r?.no) return 'The fee is not final yet: try again in a minute, it is not paid twice';
    if (old && r.no === 'other') try { localStorage.removeItem(FKEY); } catch {}
    if (!(old && (r.no === 'gone' || r.no === 'other'))) return FNO[r.no] || FNO.other; // an older payment that never arrived: pay now
  }
  return FNO.gone;
}
// step() asks the server; when only the fee is missing it is paid, then step() asks again
async function withFee(step, kind = 'sell') {
  try { let r = await step(); if (r?.no !== 'fee') return r; document.body.classList.add('solFee'); const why = await payFee(kind); if (why) return { ...r, why }; tellFee('ONE MOMENT...'); r = await step(); return r?.ok || r?.roll || r?.no === 'fee' || r?.no === 'pay' ? r : { ...r, why: (NO[r?.no] || 'The server said no') + '. Your SOL fee is kept for ' + KEPT[kind] }; }
  finally { note = ''; setTimeout(() => { if (!note) document.body.classList.remove('solFee'); }, 4000); }
}
// a purchase the game itself does (SHOP boosts): '' = the fee is paid and used, buy now · or why not. can() is asked again right before the fee is used
async function gameFee(what, can) {
  try { const r = await withFee(async () => (can() ? await PXCloud.gameFeeUse(what) : { no: 'not now' }), 'game'); return r.ok ? '' : r.no === 'over' ? 'Boosts now come with the PREMIUM PASS' : r.why || 'This can not be bought right now'; }
  catch (e) { console.warn('fee', e); return '☁️ The server did not answer: try again in a moment'; }
}
// one step with the server: it writes down a roll, the game does it, and the next save shows it
async function deal(f, kind) {
  X.busy = true; let r = null, why = '';
  try {
    r = await withFee(async () => { let a; for (let n = 0; n < 2; n++) { saveGame(); await cloudSettle(); if (X.mode() !== 'server') throw new Error('the connection was lost'); a = await f(); if (a.no !== 'pending') break; takeRolls(a.pending); } return a; }, kind);
    if (r.ok) { for (const p of r.pending) takeRoll(p, true); saveGame(); await cloudSettle(); } else why = r.why || NO[r.no] || 'The server said no';
  } catch (e) { console.warn('hero market', e); why = '☁️ The server did not answer. If it went through, the rest comes with your next save'; }
  X.busy = false; await refresh(true); window.PxItems?.refresh(true); if (why) { sfx('no'); toast(why); } return !!r?.ok;
}
async function sell(h, p) {
  if (hero(h) && !h.dupe && h.k === S.first) { toast(NO.first); sfx('no'); return false; } // the free hero of a new game is never sold
  if (X.mode() === 'local') { if (hero(h) && !h.dupe && Object.keys(S.owned).length < 2) { toast(NO.last); sfx('no'); return false; } mkTake(h); if (hero(h) && !h.dupe) X.unwear(h.k); const { dupe, ...it } = h; loc.mine.unshift({ ...it, id: loc.id++, p, born: Date.now() }); local(); saveGame(); }
  else if (!(await deal(() => PXCloud.goodsSell(h, p)))) return false;
  sfx('coin'); toast('🏪 FOR SALE: ' + mkName(h) + ' for ⚡' + fmtT(p * (hero(h) ? 1 : h.n))); return true;
}
async function back(L) {
  if (X.mode() === 'local') { loc.mine = loc.mine.filter((z) => z.id !== L.no); give(thing(L)); local(); saveGame(); } else if (!(await deal(() => PXCloud.goodsBack(L.no)))) return false;
  sfx('tap'); toast('✔ ' + mkName(L) + ' is back with you'); return true;
}
const give = (h) => { if (h.t === 'shard') S.shard += h.n; else mkGive(h); };
async function buy(L, n) {
  const h = { ...thing(L), ...(hero(L) ? {} : { n }) }, cost = L.p * (hero(L) ? 1 : n), had = hero(L) && S.owned[L.k];
  if (mkFree() < cost) { sfx('no'); toast(NO.poor); return false; }
  if (X.mode() === 'local') { mkSpend(cost); give(h); const z = loc.shop.find((o) => o.id === L.no); if (!hero(L) && z.n > n) z.n -= n; else loc.shop = loc.shop.filter((o) => o !== z); loc.locks.push({ k: h.k, n, until: Date.now() + DAY }); loc.hist.unshift({ ...h, sold: false, paid: true, p: cost, who: L.who }); local(); saveGame(); }
  else if (!(await deal(() => PXCloud.goodsBuy(L.no, L.p, hero(L) ? 1 : n), 'buy'))) return false;
  sfx('cash'); sfx('star'); toast(!hero(L) ? '🔷 +' + n + ' SHARD' + (n > 1 ? 'S' : '') : had ? '★ ' + HEROES[L.k].name + ' upgraded · +1 duplicate' : '✨ NEW HERO: ' + HEROES[L.k].name + '! Add them to your team in HEROES'); return true;
}

/* ---------- a card on a stall. w: buy · sell · mine ---------- */
function card(L, w) {
  const H = hero(L), d = H && HEROES[L.k], r = rarOf(L), c = document.createElement('div'), o = off(L), need = H ? L.price : L.p, can = mkFree() >= need; c.className = 'mc r-' + r; if (L.id) c.dataset.id = L.id;
  const a = document.createElement('div'); a.className = 'mcArt'; if (H) a.appendChild(mkHeroCv(L.k)); else mkShardArt(a, Math.max(1, L.n)); c.appendChild(a);
  let tag = '', time = '', sub = '', price = '', b = '';
  if (w === 'buy') {
    tag = o >= 10 ? `<div class="mcTag deal ol">-${o}%</div>` : Date.now() - L.at < 36e5 ? '<div class="mcTag new ol">NEW</div>' : '';
    if (H) { const m = mkMine(L.k); tag += !m ? '<div class="mcOwn new ol">NEW HERO</div>' : L.lv > m.lv || L.st > m.st || L.asc > m.asc ? '<div class="mcOwn up ol">▲ UPGRADE</div>' : '<div class="mcOwn ol">+1 DUPE</div>'; }
    sub = 'BY ' + L.who; price = (o >= 10 && H ? `<s>${mkK(L.avg)}</s>` : '') + `<b>${coin}${mkK(need)}</b>` + (H ? '' : '<span class="each">EACH</span>');
    b = can ? `<button class="btn ol mcBuy can${o >= 10 ? ' deal' : ''}">🛒 BUY</button>` : `<button class="btn ol mcBuy dim">NEED ⚡${mkK(need - mkFree())}</button>`;
  } else if (w === 'sell') {
    const t = H && locked(L.k), nd = H ? S.dupes[L.k] || 0 : 0, last = H && !nd && Object.keys(S.owned).length < 2, first = H && !nd && L.k === S.first; if (nd) time = `<div class="mcTime ol">+${nd} DUPE${nd > 1 ? 'S' : ''}</div>`; if (H && S.team.includes(L.k)) tag = '<div class="mcTag mine ol">IN TEAM</div>'; if (t) time = `<div class="mcTime ol">🔒${mkLeft(t)}</div>`;
    sub = H ? 'SUGGESTED PRICE' : lockN() ? lockN() + ' LOCKED · ' + mkLeft(locks.until - Date.now()) : 'SUGGESTED, EACH'; price = `<b>${coin}${mkK(H ? L.avg : MKT.shard)}</b>`;
    b = last || first || t || (!H && L.n < 1) ? `<button class="btn ol mcBuy dim">${last ? 'LAST HERO' : first ? 'FIRST HERO' : t ? 'TRADE LOCKED' : 'NO SHARDS'}</button>` : '<button class="btn ol mcBuy sl">🪙 SELL</button>';
  } else { tag = `<div class="mcTag mine ol">${L.w ? 'ON ITS WAY' : 'ON SALE'}</div>`; sub = 'YOU GET ' + mkK(L.price * (1 - FEE)); price = `<b>${coin}${mkK(L.price)}</b>`; b = L.w ? '<button class="btn ol mcBuy dim">ONE MOMENT</button>' : '<button class="btn ol mcBuy cx">TAKE BACK</button>'; }
  a.insertAdjacentHTML('beforeend', ic(tag + time + (H ? `<div class="mcNft ol">${ELEM[d.elem].i}</div>` : '')));
  c.insertAdjacentHTML('beforeend', ic(`<div class="mcNm ol">${H ? `<span style="color:${RAR[r].c}">${d.name}</span> <small style="color:#9a92c8">${r === 'L' ? 'LEGEND' : RAR[r].n}</small>` : '<span style="color:#e3a6ff">🔷 SHARDS</span>'}</div><div class="mcSt ol">`
    + (H ? `<b class="lv">LV ${L.lv}</b>${L.st ? `<b class="st">★${L.st}</b>` : ''}${L.asc ? `<b class="as">ASC ${L.asc}</b>` : ''}` : `<b class="as">x${L.n}</b><b>FOR ASCEND</b>`) + `</div><div class="mcSl ol">${sub}</div><div class="mcPr ol">${price}</div>${b}`));
  c.onclick = () => { if (X.busy) return; if (w !== 'buy' && c.querySelector('.mcBuy.dim')) { sfx('no'); return; } sheet(L, w); }; return c;
}

/* ---------- the window to buy, sell or take back ---------- */
const noMain = (k) => (k === S.first ? 'FIRST HERO' : Object.keys(S.owned).length < 2 ? 'LAST HERO' : ''), asDupe = (k) => { const h = { t: 'hero', k, lv: 1, st: 0, asc: 0, dupe: true }; return { ...h, g: 1, avg: mkValue(h), price: 0 }; }, asMain = (k) => { const h = mkMine(k); return { ...h, g: 1, avg: mkValue(h), price: 0 }; };
function sheet(L, w) { X.shut(); if (w === 'sell' && hero(L) && noMain(L.k) && S.dupes[L.k]) L = asDupe(L.k); sel = L; how = w; pf = 1; q = hero(L) ? 1 : w === 'buy' ? Math.max(1, Math.min(L.n, Math.floor(mkFree() / L.p))) : w === 'sell' ? Math.min(5, canShards()) : L.n; sfx('tap'); draw(); $('mMkB').classList.add('show'); mkAnim(); }
const shut = () => { sel = null; };
function draw() {
  const L = sel, w = how; if (!L) return; const H = hero(L), d = H && HEROES[L.k], r = rarOf(L), row = (a, b, c = '') => `<div class="mkRow ol"><span>${a}</span><b class="${c}">${b}</b></div>`, out = X.mode() === 'out' || !known, wait = X.busy ? note || 'ONE MOMENT...' : out ? 'NOT CONNECTED' : '', n = H ? 1 : q;
  let rows = '', low = '', go = ''; if (H) { const m = mkMul(L); rows = (w === 'sell' && S.dupes[L.k] ? '' : row('LEVEL', `LV ${L.lv} / ${Math.min(100, 20 * (1 + L.asc))}`) + row('STARS', L.st ? '★'.repeat(L.st) : '-') + row('ASCEND', L.asc + ' / 5')) + row('POWER', '⚔ ' + fmtT(d.atk * m) + ' · ❤ ' + fmtT(d.hp * m)); }
  const each = H ? mkNice(L.avg * pf) : mkNice(MKT.shard * pf), steps = (max) => `<div class="mkStep ol">HOW MANY <button class="btn ol" data-q="-10">-10</button><button class="btn ol" data-q="-1">-1</button><button class="btn ol q">${n}</button><button class="btn ol" data-q="1">+1</button><button class="btn ol" data-q="10">+10</button><button class="btn ol" data-q="max">ALL ${max}</button></div>`;
  if (w === 'buy') {
    const m = H && mkMine(L.k), cost = L.p * n, can = mkFree() >= cost, o = off(L); rows += row('SELLER', L.who);
    rows += H ? (m ? row('YOU HAVE', `LV ${m.lv}${L.lv > m.lv ? '→' + L.lv : ''}${L.st > m.st ? ` ★${m.st}→${L.st}` : ''}${L.asc > m.asc ? ` ASC ${m.asc}→${L.asc}` : ''} +1 DUPE`, 'g') : row('YOU HAVE IT?', 'NO · A NEW HERO!', 'g')) : row('ON THE STALL', L.n) + row('PRICE EACH', '⚡' + fmtT(L.p)) + row('CHEAPEST NOW', lowest());
    low = (H ? '' : steps(L.n)) + `<div class="mkPrice ol"><span>${o >= 1 ? `<span style="color:#7dff8a">${o}% UNDER</span><br>` : o <= -1 ? `<span style="color:#ff9a8a">${-o}% OVER</span><br>` : ''}<span style="color:#8a84b0">SUGGESTED ⚡${fmtT(H ? L.avg : MKT.shard * n)}</span></span><b>${coin}${fmtT(cost)}</b></div>` + row('WITHDRAWABLE AFTER', '⚡' + (can ? fmtT(mkFree() - cost) : 'NEED ' + fmtT(cost - mkFree()) + ' MORE'), can ? '' : 'r') + row('MARKET FEE, FROM YOUR WALLET', SOLFEE.buy + ' SOL') + '<div class="mkSpeed ol" style="color:#9a92c8">🔒 YOU CAN SELL IT AGAIN AFTER 24 HOURS</div>';
    go = `<button class="btn ol mkGo${can && !wait ? '' : ' dim'}" data-g="buy">${wait || '🛒 BUY NOW'}</button>`;
  } else if (w === 'sell') {
    const p = each * n, got = p - Math.ceil(p * FEE);
    if (H && L.dupe) rows += row('YOU KEEP', `LV ${S.owned[L.k]} ${HEROES[L.k].name}` + (S.dupes[L.k] > 1 ? ` +${S.dupes[L.k] - 1} DUPE${S.dupes[L.k] > 2 ? 'S' : ''}` : ''), 'g');
    else if (H) { if (S.team.includes(L.k)) { const left = S.team.length - 1, need = WORLD_NEED[worldOf(S.wave) - 1] || 1; rows += row('IN YOUR TEAM', left < need ? 'WORLD ' + worldOf(S.wave) + ' NEEDS ' + need + ' HEROES' : left + ' STAY', 'r'); } if (S.dupes[L.k]) rows += row('YOU KEEP', `LV 1 ${HEROES[L.k].name}` + (S.dupes[L.k] > 1 ? ` +${S.dupes[L.k] - 1} DUPE${S.dupes[L.k] > 2 ? 'S' : ''}` : ''), 'g'); }
    else rows = row('YOU HAVE', S.shard + (lockN() ? ' · ' + lockN() + ' LOCKED' : '')) + row('PRICE EACH', '⚡' + fmtT(each)) + row('CHEAPEST NOW', lowest());
    const pick = H && S.dupes[L.k] ? `<div class="mkPick ol"><button class="btn ol${L.dupe ? '' : ' on'}${noMain(L.k) ? ' dim' : ''}" data-w="main">HERO LV ${S.owned[L.k]}${S.stars[L.k] ? ' ★' + S.stars[L.k] : ''}<small>${noMain(L.k) ? noMain(L.k) + ': STAYS' : S.eco.asc[L.k] ? 'ASCEND ' + S.eco.asc[L.k] + ' / 5' : 'WITH ITS LEVEL'}</small></button><button class="btn ol${L.dupe ? ' on' : ''}" data-w="dupe">1 DUPLICATE<small>LV 1 · OF ${S.dupes[L.k]}</small></button></div>` : '';
    rows = pick + rows; low = (H ? '' : steps(canShards())) + `<div class="mkStep ol">PRICE <button class="btn ol" data-p="-.1">-10%</button><button class="btn ol" data-p="-.01">-1%</button><button class="btn ol q" data-p="0">SUGGESTED</button><button class="btn ol" data-p=".01">+1%</button><button class="btn ol" data-p=".1">+10%</button> <span style="color:#cfc8ff">${Math.round(pf * 100)}%</span></div><div class="mkPrice ol"><span>YOUR PRICE</span><b>${coin}${fmtT(p)}</b></div>` + row('10% FEE TO THE REWARD POOL', '-⚡' + fmtT(p - got), 'r') + row('YOU GET', '⚡' + fmtT(got), 'g') + row('MARKET FEE, FROM YOUR WALLET', SOLFEE.sell + ' SOL');
    go = `<button class="btn ol mkGo${wait ? ' dim' : ''}" data-g="sell">${wait || 'PUT IT UP FOR SALE'}</button>`;
  } else { low = `<div class="mkPrice ol"><span>YOUR PRICE</span><b>${coin}${fmtT(L.price)}</b></div>` + row('YOU GET WHEN IT SELLS', '⚡' + fmtT(L.price * (1 - FEE)), 'g'); go = `<button class="btn ol mkGo" style="background:#c2304e" data-g="back">${wait || 'TAKE IT BACK'}</button>`; }
  const b = $('mkSheet'), frame = r === 'S' ? 'E' : r;
  b.innerHTML = ic(`<div class="mt" style="text-align:left;margin-bottom:8px">${w === 'buy' ? '🛒 BUY' : w === 'sell' ? '🪙 SELL' : 'YOUR OFFER'}</div><div class="mkSheet"><div class="mkPrev r-${r}" style="border-image-source:url(sprites/ui/f-mcard-${frame}.png)"><div class="mcArt" style="position:absolute;inset:-8px;margin:0;height:auto;box-shadow:none"></div></div><div class="mkInfo"><h3 class="ol" style="color:${H ? RAR[r].c : '#e3a6ff'}">${H ? ELEM[d.elem].i + ' ' + d.name : '🔷 ' + n + ' SHARD' + (n > 1 ? 'S' : '')}</h3><div class="sub" style="margin:0 0 6px">${H ? d.title + ' · ' + RAR[r].n : 'Used to ASCEND heroes'}</div>${rows}</div></div>${low}<div class="mkBtns">${go}<button class="btn ol mkNo" data-g="no">BACK</button></div>`);
  const a = b.querySelector('.mkPrev .mcArt'); if (H) a.appendChild(mkHeroCv(L.k)); else mkShardArt(a, n); a.querySelectorAll('canvas').forEach((c) => { c.style.width = '180px'; c.style.height = '144px'; }); a.querySelectorAll('.shd').forEach((i) => { i.style.width = '60px'; i.style.height = '96px'; });
  b.querySelectorAll('[data-q]').forEach((x) => (x.onclick = () => { if (X.busy) return; const max = w === 'buy' ? L.n : canShards(); q = x.dataset.q === 'max' ? max : Math.max(1, Math.min(max, q + +x.dataset.q)); sfx('tap'); draw(); }));
  b.querySelectorAll('[data-p]').forEach((x) => (x.onclick = () => { if (X.busy) return; pf = +x.dataset.p ? Math.max(.3, Math.min(3, Math.round((pf + +x.dataset.p) * 100) / 100)) : 1; sfx('tap'); draw(); }));
  b.querySelectorAll('[data-w]').forEach((x) => (x.onclick = () => { if (X.busy || x.classList.contains('on')) return; if (x.classList.contains('dim')) { sfx('no'); return toast(L.k === S.first ? NO.first : NO.last); } sel = x.dataset.w === 'dupe' ? asDupe(L.k) : asMain(L.k); pf = 1; sfx('tap'); draw(); }));
  b.querySelectorAll('[data-g]').forEach((x) => (x.onclick = async () => {
    const act = x.dataset.g; if (X.busy) return; if (act === 'no') { sfx('tap'); return close(); } if (out || (act === 'buy' && mkFree() < L.p * n)) return sfx('no');
    const p = act === 'buy' ? buy(L, n) : act === 'sell' ? sell(H ? thing(L) : { t: 'shard', n }, each) : back(L); if (X.busy) draw(); const good = await p;
    if (sel === L) { if (!good) return draw(); close(); } if (good && act === 'buy' && (H || n >= L.n)) X.sold(L); else X.draw(); }));
}
const close = () => { shut(); $('mMkB').classList.remove('show'); };

/* ---------- the pages, drawn inside the market of items.js ---------- */
const HS = { DEAL: ['BEST DEAL', (a, b) => a.price / a.avg - b.price / b.avg], CHEAP: ['CHEAPEST', (a, b) => a.price - b.price], NEW: ['NEWEST', (a, b) => b.at - a.at], POWER: ['POWER', (a, b) => mkPow(b) - mkPow(a)] }, SS = { CHEAP: ['CHEAPEST', (a, b) => a.p - b.p], BULK: ['MOST', (a, b) => b.n - a.n || a.p - b.p], NEW: ['NEWEST', (a, b) => b.at - a.at] };
const heroes = () => open().filter(hero), shards = () => open().filter((L) => !hero(L));
// the lowest price of one Shard on the stalls of the others
const lowest = () => { const p = shards().filter((L) => !L.me).map((L) => L.p); return p.length ? '⚡' + fmtT(Math.min(...p)) : 'NONE FOR SALE'; };
function bar(tab) {
  const b = (k, v, on, t, css = '') => `<button class="btn ol${on ? ' on' : ''}" data-${k}="${v}" style="${css}">${t}</button>`;
  return tab === 'HEROES' ? b('gr', 'ALL', rar === 'ALL', 'ALL') + ['R', 'E', 'L', 'M'].map((r) => b('gr', r, rar === r, r === 'L' ? 'LEGEND' : RAR[r].n, 'color:' + RAR[r].c)).join('') + '<span class="gap"></span>' + b('gs', 1, 0, 'SORT: ' + HS[sort][0] + ' ▼', 'background:#3a3480')
    : '<span class="ol">THE PLAYERS SET THE PRICE</span>' + '<span class="gap"></span>' + Object.keys(SS).map((k) => b('gq', k, ssort === k, SS[k][0])).join('');
}
function wire(el) { const go = (s, f) => el.querySelectorAll(s).forEach((b) => (b.onclick = () => { f(b.dataset); sfx('tap'); X.redraw(); })); go('[data-gr]', (d) => (rar = d.gr)); go('[data-gs]', () => { const k = Object.keys(HS); sort = k[(k.indexOf(sort) + 1) % k.length]; }); go('[data-gq]', (d) => (ssort = d.gq)); }
const list = (tab) => (tab === 'HEROES' ? heroes().filter((L) => rar === 'ALL' || rarOf(L) === rar).sort(HS[sort][1]) : shards().sort(SS[ssort][1]));
const toSell = (what) => (what === 'SHARDS' ? [{ g: 1, t: 'shard', n: canShards(), avg: MKT.shard, price: 0 }] : Object.keys(S.owned).map(asMain).sort((a, b) => b.avg - a.avg));
const history = () => hist.map((h) => ic(`<div class="mkHist ol"><span>${h.sold ? '<span class="g">SOLD</span>' : 'BOUGHT'} ${nameOf(h)} ${h.sold ? 'to' : 'from'} ${h.who}</span><span class="${h.sold ? 'g' : 'r'}">${!h.paid ? 'ON ITS WAY' : (h.sold ? '+' : '-') + '⚡' + fmtT(h.p)}</span></div>`)).join('');
const ticks = () => open().slice(0, 10).map((L) => `<b>${L.who}</b> sells <em>${mkName(L)}</em> for ⚡${mkK(L.price)}`);

// this PC only: made-up sellers, and somebody who buys what is offered after a minute
function stock() {
  const N = ['MIKAN', 'BLUEFOX', 'KENJI', 'LUNA', 'TORA', 'PIP'], any = (a) => a[Math.floor(Math.random() * a.length)], ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  while (loc.shop.length < 18) {
    let h; if (Math.random() < .3) h = { t: 'shard', n: ri(1, 12) }; else { const asc = any([0, 0, 0, 1, 1, 2]); h = { t: 'hero', k: any(Object.keys(HEROES)), lv: ri(1 + asc * 18, 20 + asc * 20), st: any([0, 0, 0, 1, 1, 2, 3]), asc }; }
    loc.shop.unshift({ ...h, id: loc.id++, p: mkNice((h.t === 'shard' ? MKT.shard : mkValue(h)) * (.7 + Math.random() * .6)), who: any(N), me: false });
  } local();
}
setInterval(() => {
  if (!X || X.mode() !== 'local') return; const i = loc.mine.find((z) => Date.now() - z.born > 60e3); if (!i) return; loc.mine = loc.mine.filter((z) => z !== i); const all = i.p * (i.t === 'shard' ? i.n : 1), v = all - Math.ceil(all * FEE);
  S.eco.game += v; loc.hist.unshift({ ...thing(i), sold: true, paid: true, p: v, who: 'TORA' }); local(); saveGame(); sfx('cash'); toast('🏪 SOLD (' + (DEMO ? 'DEMO' : 'TEST') + '): ' + mkName(i) + ' · +' + fmtT(v) + ' ⚡'); if (sel?.no === i.id && how === 'mine') close(); X.draw();
}, 5000);

window.PxGoods = {
  join(x) { X = x; if (X.mode() !== 'local') return; try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d?.v === 1) loc = { ...loc, ...d }; } catch {} for (const k of ['shop', 'mine', 'hist']) loc[k] = loc[k].filter(ok); local(); },
  card, shut, refresh: (f) => { if (X) return refresh(f); }, stock, bar, wire, list, toSell, history, ticks, heroes, shards, deals: () => open().filter((L) => off(L) >= 10).sort(HS.DEAL[1]),
  withFee, gameFee, SOLFEE, FEE: 'FEE ' + SOLFEE.game + ' SOL', get note() { return note; }, get mine() { return mine; }, get known() { return known; }, get hist() { return hist; },
};
})();
