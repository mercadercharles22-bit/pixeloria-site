// PIXELORIA — ENDLESS TOWER potions: SMALL, MEDIUM and FULL. Bought in the SHOP (POTIONS) with MAGIC FIRE, drunk in a climb with the keys 1, 2, 3
// or a tap on the potion board (look/tower.js draws the board and heals the hero).
// The server holds them (supabase/potions.sql): a purchase is a roll that costs the price (takeRoll in index.html: 'potion'), and the potions
// count once a save has paid it. Three modes, like the Arena Shop: 'server' = signed in · 'out' = on the website without a connection: none ·
// 'local' = this PC (serve.mjs) or the demo, kept in this browser (pixeloria.potions). A price or a heal changed here must change in potions.sql too.
// Pictures: look/tower-art/p-*.png, drawn by tools/potion-art.mjs and baked by Pixelorama.
(() => {
const TA = 'look/tower-art/';
const LIST = [ // k = the server's name · key = the key in the tower · p = price in MAGIC FIRE · heal = part of the hero's HP
  { k: 'small', key: 1, n: 'SMALL POTION', p: 10000, heal: .3, d: 'Heals 30% of your hero\'s HP in the Endless Tower.' },
  { k: 'medium', key: 2, n: 'MEDIUM POTION', p: 15000, heal: .6, d: 'Heals 60% of your hero\'s HP in the Endless Tower.' },
  { k: 'full', key: 3, n: 'FULL POTION', p: 20000, heal: 1, d: 'Heals ALL of your hero\'s HP in the Endless Tower.' },
];
const by = (k) => LIST.find((q) => q.k === k);
const mode = () => (CLOUD.on ? 'server' : ON_SITE ? 'out' : 'local');
const KEY = 'pixeloria.potions', zero = () => ({ small: 0, medium: 0, full: 0 });
let have = zero(), known = false, busy = false, ask = null, loc = null;
const MANY = 5, want = { small: 1, medium: 1, full: 1 }; // how many one purchase buys: 1 to 5 (the server allows 10). One SOL fee for all of them
const HOLD = 99, most = (k) => Math.max(1, Math.min(MANY, HOLD - count(k))), amount = (k) => Math.min(want[k], most(k));
const local = () => { if (!loc) { try { loc = { ...zero(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { loc = zero(); } } return loc; };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(loc)); } catch {} };
const count = (k) => Math.max(0, Math.floor((mode() === 'server' ? have : mode() === 'local' ? local() : zero())[k] || 0));
const subs = new Set(), changed = () => { for (const f of subs) try { f(); } catch (e) { console.warn('potions', e); } };
async function call(fn, args) { const sb = await PXCloud.ready(); const { data, error } = await sb.rpc(fn, args || {}); if (error) throw error; return data; }
function set(p) { if (!p) return; have = { ...zero(), ...p }; known = true; changed(); }
async function refresh() { if (mode() !== 'server') return; try { const r = await call('potion_state'); set(r.potions); } catch (e) { console.warn('potions', e); } }

/* ---------- buying ---------- */
const NO = { poor: 'Not enough ⚡ MAGIC FIRE', full: 'You can hold 99 of each potion', pending: 'Wait a moment and try again' };
async function buy(q) {
  ask = null; if (count(q.k) >= HOLD) return redraw(); const m = amount(q.k), cost = q.p * m;
  if (mode() === 'local') { if (!ecoSpend(cost)) return redraw(); local()[q.k] += m; want[q.k] = 1; keep(); saveGame(); sfx('coin'); toast('❤ +' + m + ' ' + q.n + ' for the Endless Tower'); changed(); return redraw(); }
  if (mode() !== 'server' || busy) return;
  if (ecoBal() < cost) { sfx('no'); toast(NO.poor); return; }
  busy = true; redraw(); let r = null, why = '';
  try { // paid like an Arena Chest: the server counts on the newest save, and the potions count once a save shows the price as paid
    r = await PxGoods.withFee(async () => { let a; for (let n = 0; n < 2; n++) { saveGame(); await cloudSettle(); if (!CLOUD.on) throw new Error('the connection was lost'); a = await call('potion_buy', { p_k: q.k, p_n: m }); if (a.no !== 'pending') break; takeRolls(a.pending); } return a; }, 'game');
    if (r.ok) { for (const x of r.pending) takeRoll(x, true); saveGame(); await cloudSettle(); await refresh(); want[q.k] = 1; sfx('coin'); toast('❤ +' + m + ' ' + q.n + ' · you have ' + count(q.k)); }
    else why = r.why || NO[r.no] || 'The server said no';
  } catch (e) { console.warn('potions', e); why = '☁️ The server did not answer. If it was paid, it is yours in a moment'; setTimeout(refresh, 4000); }
  busy = false; if (why) { sfx('no'); toast(why); } redraw();
}
const redraw = () => { if (typeof shopCat !== 'undefined' && shopCat === 'POTIONS' && $('mShop').classList.contains('show')) renderShop(); };

/* ---------- drinking (the tower asks) ---------- */
// takes one potion: { ok } at once for the local game; signed in, the server takes it and answers { ok, top } or { no } (then the count comes back)
async function use(k, run) {
  if (count(k) < 1) return { no: 'none' };
  if (mode() === 'local') { local()[k]--; keep(); changed(); return { ok: true }; }
  if (mode() !== 'server' || !run) return { no: 'run' };
  have[k]--; changed();
  try { const r = await call('tower_potion', { p_run: run, p_k: k }); if (r.potions) set(r.potions); return r; }
  catch (e) { console.warn('potions', e); refresh(); return { err: true }; }
}

/* ---------- the SHOP shelf (renderShop in index.html) ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.potArt{width:96px;height:96px;background:0 0/384px 96px no-repeat;image-rendering:pixelated;animation:potF .8s steps(4) infinite}
@keyframes potF{to{background-position:-384px 0}}
.potKey{position:absolute;left:8px;top:8px;width:26px;height:26px;line-height:26px;text-align:center;background:#f2c450;color:#0e0716;box-shadow:0 0 0 2px #0e0716,inset 2px 2px 0 #fff0a8,inset -2px -2px 0 #c98a28;font-size:15px}
.potN{display:flex;align-items:center;gap:6px;margin:6px 0 2px}.potN .btn{position:relative;flex:none;box-sizing:border-box;width:36px;height:34px;padding:0 0 4px;margin:0;font-size:18px;line-height:28px;background:#4a3fa6}.potN .btn.mx{width:50px;font-size:14px}.potN .btn:disabled{opacity:.4}.potN b{flex:1;text-align:center;font-weight:normal;font-size:18px;line-height:30px;color:#fff;background:#0d0919;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 2px #3a2c68}
.potHave{position:absolute;right:8px;bottom:6px;color:#fff;font-size:14px}
</style>`);
function shelf(g) {
  if (mode() === 'server' && !known) refresh().then(redraw);
  const h = document.createElement('div'); h.className = 'shSec ol'; h.innerHTML = ic('❤') + 'TOWER POTIONS<small>for the Endless Tower · drink them with the keys 1, 2, 3 · ' + PxGoods.FEE + '</small>'; g.append(h);
  for (const q of LIST) {
    const c = document.createElement('div'), n = count(q.k), m = amount(q.k), cost = q.p * m; c.className = 'pc rare'; c.dataset.potion = q.k;
    c.innerHTML = `<div class="art" style="background:radial-gradient(circle at 50% 46%,${q.k === 'full' ? '#ff7a5a' : q.k === 'medium' ? '#ff4fa8' : '#ff5a70'}55,transparent 70%)"><div class="potArt" style="background-image:url(${TA}p-${q.k}.png)"></div><span class="potKey px">${q.key}</span>${mode() === 'out' ? '' : `<span class="potHave ol">YOU HAVE ${mode() === 'server' && !known ? '...' : n}</span>`}</div>
      <div class="nm ol">${q.n}</div><div class="ds ol">${q.d}<br><span style="color:#ffe08a">Key ${q.key} or a tap in the tower</span></div>`;
    const b = document.createElement('button'); b.className = 'btn buy ol';
    if (busy) { b.textContent = 'ONE MOMENT...'; b.disabled = true; }
    else if (mode() === 'out') { b.textContent = 'SIGN IN FIRST'; b.disabled = true; }
    else if (n >= HOLD) { b.textContent = 'YOU HAVE 99'; b.disabled = true; }
    else if (ask === q.k) { b.textContent = 'TAP AGAIN TO BUY'; b.style.background = '#e0a028'; b.onclick = () => buy(q); }
    else { b.innerHTML = ic('⚡' + fmtT(cost)); if (ecoBal() < cost) b.classList.add('dim');
      b.onclick = () => { if (ecoBal() < cost) { sfx('no'); return toast('You need ' + fmtT(cost - ecoBal()) + ' more ⚡ MAGIC FIRE'); } if (cost >= 50000) { ask = q.k; sfx('tap'); return redraw(); } buy(q); }; }
    if (!busy && mode() !== 'out' && n < HOLD) { // how many: - and +, or MAX at once
      const w = document.createElement('div'), top = most(q.k); w.className = 'potN ol'; w.innerHTML = `<button class="btn ol" title="One less"${m <= 1 ? ' disabled' : ''}>-</button><b translate="no">${m}</b><button class="btn ol" title="One more"${m >= top ? ' disabled' : ''}>+</button><button class="btn ol mx"${m >= top ? ' disabled' : ''}>MAX</button>`;
      [m - 1, m + 1, top].forEach((v, i) => { w.querySelectorAll('button')[i].onclick = () => { want[q.k] = Math.max(1, Math.min(top, v)); ask = null; sfx('tap'); redraw(); }; }); c.append(w); }
    c.append(b); g.append(c);
  }
  const f = document.createElement('div'); f.className = 'shSec ol'; f.style.cssText = 'background:none;color:#b8b0dc';
  f.textContent = 'POTIONS STAY UNTIL YOU DRINK THEM · ONE EVERY SECOND · NOT WHEN YOUR HP IS FULL'; g.append(f);
}

window.Potions = { LIST, by, count, use, set, refresh, shelf, on: (f) => subs.add(f), get known() { return known; } };
if (mode() === 'server') setTimeout(refresh, 3000);
})();
