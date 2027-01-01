// PIXELORIA — items: the Arena Chest, what the heroes wear, and the item market.
// What the items are is in look/item-data.js. The server holds every real item (supabase/items.sql): it opens the chest, remembers who wears
// what and moves items between players. This file shows them and tells the battle what the worn ones add (PxItems.of and PxItems.team).
// Modes are those of the Arena Shop: 'server' = signed in · 'out' = the website without a connection: what was worn last still counts, nothing
// can change · 'local' = this PC, for trying things, kept in this browser (pixeloria.items) with made-up sellers.
// Items count in the stages. In the Arena both teams fight without them, so matches stay fair.
// All pictures are in look/item-art/, drawn by tools/item-art.mjs and baked by Pixelorama.
(() => {
const D = window.ArenaDraft, SH = window.ArenaShop, X = window.ItemData; if (!D?.kit || !SH || !X) return console.warn('ITEMS left out: the Arena or its shop is not loaded');
const { load, el, pic, mi, button, label, say, root } = D.kit, A = D.A, DIR = 'look/item-art/', { BY, LIST, STATS, RAR: IR, SLOTS } = X;
const mode = SH.mode, SLOT = Object.keys(SLOTS), RK = Object.keys(IR), num = (v) => Math.round(v).toLocaleString('en-US');

/* ---------- what the player has ---------- */
const KEY = 'pixeloria.items';
let items = [], hist = [], shop = [], known = false, knownShop = false, packLv = null, busy = false, askedAt = 0, shopAt = 0;
let box = null, page = 'bag', pick = null, hk = null, slot = 'all', rar = 'all', sort = 'new', mine = false, selling = 0, ask = false, solo = false, put = null, seen = null, bin = null, pays = 'token'; // bin: the items marked for throwing away · pays: how chests were paid last
let loc = { v: 1, id: 1, items: [], hist: [], shop: [] };
if (mode() === 'local') { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d?.v === 1) loc = { ...loc, ...d }; } catch (e) { console.warn('items', e); } loc.items = loc.items.filter((i) => BY[i.k]); if (GAME_VER === 'dev' && !loc.items.some((i) => i.k === 'c-beanie')) loc.items.unshift({ id: loc.id++, k: 'c-beanie', v: 11, t: 'atk', tv: 5 }); /* a NEON BEANIE to try, only while the game is not released */ for (const i of [...loc.items, ...loc.shop]) { const q = BY[i.k], fit = (v, [a, b]) => Math.max(a, Math.min(b, v)); if (!q || q.one) continue; i.v = fit(i.v, X.mainRange(q)); i.tv = fit(i.tv, X.traitRange(q.rar, i.t)); } /* made before the numbers changed */ items = loc.items; hist = loc.hist; shop = loc.shop; known = knownShop = true; packLv = loc.bag | 0; }
// how many items fit: 300, and 50 more for every upgrade of the BACKPACK. packLv null = not known, or a server without backpacks
const cap = () => X.BAG + X.BAG_UP.step * (packLv || 0), fullTxt = () => 'Your bag is full (' + cap() + '). ' + (packLv !== null && packLv < X.BAG_UP.cost.length ? 'Make your BACKPACK bigger in the INVENTORY, or sell some items or throw some away' : 'Sell some items or throw some away first');
const keepLocal = () => { if (mode() === 'local' && !S.noSave) try { localStorage.setItem(KEY, JSON.stringify(loc)); } catch {} };
// what the battle adds up: the worn ones, also kept in the save so they count from the first second
const worn = () => (known ? items.filter((i) => i.h && !i.w && !i.p) : Array.isArray(S.eco.it) ? S.eco.it : []).filter((i) => BY[i?.k] && i.h);
let sums = {}, sumKey = '';
function sum() { const L = worn(), key = L.map((i) => [i.k, i.v, i.t, i.tv, i.h, i.u].join()).join('|'); if (key === sumKey) return false; sumKey = key; sums = {}; for (const k of new Set(L.map((i) => i.h))) if (HEROES[k]) sums[k] = X.bonuses(L.filter((i) => i.h === k), HEROES[k].elem); return true; }
const of = (k, s) => (sums[k]?.[s] || 0) / 100, team = (s) => Math.min(X.capOf(s), (S.team || []).reduce((a, k) => a + (sums[k]?.[s] || 0), 0)) / 100;
function changed() {
  if (known) { const w = worn().map(({ k, v, t, tv, h, u }) => ({ k, v, t, tv, h, u })); if (JSON.stringify(w) !== JSON.stringify(S.eco.it || [])) S.eco.it = w; }
  if (!sum()) return; if (S.heroes?.length) { refreshStats(); buildCards(); } if (mode() !== 'out') saveGame();
}
function take(r) { if (!r?.items) return; items = r.items.filter((i) => BY[i.k]); hist = (r.hist || []).filter((h) => BY[h.k]); known = true; if (r === loc) packLv = loc.bag | 0; else if (typeof r.bag === 'number') packLv = r.bag; keepLocal(); changed(); if (pick && page !== 'chest' && !items.some((i) => i.id === pick)) pick = null; hud(); if (!busy) drawInv(); }
const idle = () => box && !busy && !$('itGot');
async function refresh(force) { if (mode() !== 'server' || (!force && Date.now() - askedAt < 5000)) return; askedAt = Date.now(); try { take(await PXCloud.itemsState()); if (idle()) render(); if (!busy && shopOn()) drawShop(true); } catch (e) { console.warn('items', e); } }
async function market(force) { G.refresh(force); if (mode() !== 'server' || (!force && Date.now() - shopAt < 5000)) return; shopAt = Date.now(); try { shop = (await PXCloud.itemMarket()).filter((i) => BY[i.k]); knownShop = true; if (!busy && shopOn()) drawShop(true); } catch (e) { console.warn('item market', e); } }
// the server hands over what a roll paid for once a save shows it: ask again after that save
async function soon() { if (mode() !== 'server') return; for (let k = 0; k < 3; k++) { await new Promise((r) => setTimeout(r, 300 + k * 4000)); try { saveGame(); await cloudSettle(); } catch { continue; } if (mode() === 'server') { const n = items.length; await refresh(true); if (items.length !== n && !items.some((i) => i.w)) return; } } }
setInterval(() => { if (mode() === 'server' && !known && !document.hidden && Date.now() - askedAt > 10000) refresh(true); }, 3000);

/* ---------- pictures ---------- */
const SZ = { items: [40, 40, LIST.length], rice: [40, 40, 1], tile: [44, 44, 7], ghost: [40, 40, 6], sign: [13, 13, 21], chest: [112, 100, 10], rays: [200, 200, 10], stage: [54, 134, 1], purse: [88, 20, 1], aura: [44, 44, 48], spark: [44, 44, 48], glint: [40, 40, 16], edge: [44, 44, 16], inv: [76, 70, 1], pack: [64, 64, 6] };
const PIC = (n) => DIR + 'i-' + n + '.png' + (n === 'items' ? '?51' : ''); // the sheet of the items grew: a browser must not keep the old one
for (const n of [...Object.keys(SZ), 'bg', 'card']) { const i = new Image(); i.src = PIC(n); }
const art = (n, f = 0, css = '', z = 2) => { const [w, h, c] = SZ[n]; return `<i class="pic" style="width:${w * z}px;height:${h * z}px;background:url(${PIC(n)}) -${f * w * z}px 0/${c * w * z}px ${h * z}px no-repeat;${css}"></i>`; };
const SIGN = ['atk', 'hp', 'speed', 'mana', 'heal', 'token', 'shard', 'skill', 'weapon', 'armor', 'boots', 'ring', 'wing', 'crown', 'chest', 'bag', 'sale', 'on', 'all', 'trash', 'auto'], ELE = ['fire', 'water', 'wind', 'light', 'dark'], INL = 'vertical-align:middle;margin:-8px 2px -6px;';
const sg = (n, css = '') => (ELE.includes(n) ? pic('elem', D.kit.ELS.indexOf(n), INL + css) : art('sign', SIGN.indexOf(n), INL + css)), medal = () => SH.art('mini', 0, INL);
const at = (x, y) => `position:absolute;left:${x}px;top:${y}px;`;
// LEGEND, MYTHIC and CROWN items shine: a light behind them, a streak across their shape, sparkles on top. All in 16 steps, never two in the same step
const SHINE = { L: 0, M: 1, C: 2 }, SF = 16;
const loop = (n, f, x, y, z, d, css = '') => { const w = SZ[n][0] * z; return art(n, f, at(x, y) + `--a:${-f * w}px;--b:${-(f + SF) * w}px;animation:itShine 1.92s steps(${SF}) ${d}s infinite;` + css, z); };
function item(k, x, y, z = 2) {
  const q = BY[k], s = SHINE[q.rar], pos = at(x + 2 * z, y + 2 * z), one = q.one ? art('rice', 0, pos, z) : art('items', q.i, pos, z); if (s === undefined) return one;
  const d = -(q.i * 7 % SF) * .12, m = q.one ? `url(${DIR}i-rice.png) 0 0/${40 * z}px ${40 * z}px no-repeat` : `url(${PIC('items')}) ${-q.i * 40 * z}px 0/${LIST.length * 40 * z}px ${40 * z}px no-repeat`;
  return loop('aura', s * SF, x, y, z, d) + one + loop('glint', 0, x + 2 * z, y + 2 * z, z, d, `-webkit-mask:${m};mask:${m};`) + loop('spark', s * SF, x, y, z, d);
}
// an item on its tile; z 2 = 88 px, z 4 = 176 px
const icon = (k, x, y, z = 2) => art('tile', RK.indexOf(BY[k].rar), at(x, y), z) + item(k, x, y, z) + (BY[k].rar in SHINE ? loop('edge', 0, x, y, z, -(BY[k].i * 7 % SF) * .12) : '');
const FG = 'look/forge-art/', lit = (i) => X.UP.glow.filter((n) => X.lvl(i) >= n).length - 1, nm = (i) => BY[i.k].n + (i.u ? ' +' + i.u : ''), tag = (i, css = '') => (i.u ? `<b class="upN up${lit(i) + 1}" style="${css}">+${i.u}</b>` : '');
const glow = (i, x, y, z = 2) => { const n = lit(i); return n < 0 ? '' : `<i class="pic" style="${at(x, y)}width:${44 * z}px;height:${44 * z}px;background:url(${FG}f-up.png) 0 0/${44 * 24 * z}px ${44 * z}px no-repeat;--a:${-n * 8 * 44 * z}px;--b:${-(n + 1) * 8 * 44 * z}px;animation:itShine .96s steps(8) infinite"></i>`; };
const iconOf = (i, x, y, z = 2) => icon(i.k, x, y, z) + glow(i, x, y, z) + (z > 1 ? tag(i, at(x + 4 * z, y + 44 * z - 22)) : '');
const grade = (i) => { const g = X.grade(i); return `<b class="gr gr${g}">${g}</b>`; };

const css = document.createElement('style');
css.textContent = `
#itS{position:absolute;inset:0;z-index:6;background:url(${DIR}i-bg.png) 0 0/960px 540px}#itS .mid{position:absolute;text-align:center;white-space:nowrap}#itS .wrap{white-space:normal;line-height:18px}
#itG{position:absolute;left:328px;top:102px;width:352px;height:420px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;touch-action:pan-y;font-size:0}#itG::-webkit-scrollbar{display:none}
#itS .c{position:relative;display:inline-block;width:88px;height:112px;vertical-align:top;cursor:pointer;font-size:16px}#itS .c:hover>.pic{filter:brightness(1.12)}#itS .c .t{position:absolute;left:-2px;right:-2px;top:88px;line-height:20px;text-align:center;white-space:nowrap;letter-spacing:-1px}
#itG.low{height:372px}#itS .c .bye{position:absolute;inset:0 0 24px;background:rgba(120,10,34,.62);box-shadow:inset 0 0 0 4px #ff5a6a;display:flex;align-items:center;justify-content:center}#itS .c.no{opacity:.4}#itS .two{letter-spacing:-1px}#itS .two>*{margin:0 -10px;line-height:18px;text-align:center}
#itS .slot{position:absolute;width:88px;height:88px;cursor:pointer}#itS .slot:hover .pic{filter:brightness(1.15)}
#itS .none{position:absolute;left:328px;top:200px;width:352px;text-align:center;line-height:22px;color:#b8b0dc}
#itS .ub.sq>*{margin:0}#itS .ub.tab.on{filter:none}
#itS .c.sp{height:110px;margin:0 0 8px;background:#1b1238;box-shadow:inset 0 0 0 2px var(--rc)}#itS .c.sp.on{background:#3a2470;box-shadow:inset 0 0 0 4px #ffd84a}#itS .c.sp .tm{position:absolute;left:2px;top:2px;background:#b8700e;color:#fff;font-size:12px;line-height:14px;padding:0 3px;font-weight:normal}
#itS .ln{position:absolute;height:20px;line-height:20px;white-space:nowrap}
#itGot{position:absolute;inset:0;background:rgba(10,4,22,.9);z-index:2;box-shadow:0 0 0 1000px rgba(10,4,22,.9);cursor:pointer}#itGot .pop{animation:arPop .35s steps(6) both}#itGot .shake{animation:itSh .12s steps(2) infinite}@keyframes itSh{0%{transform:translate(-4px,0)}50%{transform:translate(4px,-2px)}}
#itGot .mid{left:0;width:960px;z-index:3}#itGot .ub{z-index:6}#itGot .rise{z-index:2;width:176px;height:176px;filter:brightness(0) drop-shadow(4px 0 0 var(--rc)) drop-shadow(-4px 0 0 var(--rc)) drop-shadow(0 4px 0 var(--rc)) drop-shadow(0 -4px 0 var(--rc));animation:itRise .7s steps(14) both}@keyframes itRise{0%{transform:translateY(120px) scale(.12)}70%{transform:translateY(-14px) scale(.8)}100%{transform:translateY(0) scale(.94)}}#itGot .slam{z-index:2;animation:itSlam .32s steps(7) both}#itGot .slam.word{z-index:3;animation-delay:.12s;animation-duration:.36s}@keyframes itSlam{0%{transform:scale(2.6);opacity:0}30%{opacity:1}70%{transform:scale(.92)}100%{transform:scale(1)}}#itGot .in{animation:itIn .24s steps(4) both}@keyframes itIn{0%{transform:translateY(14px);opacity:0}}#itGot .blink{animation:itBl 1s steps(2) infinite}@keyframes itBl{50%{opacity:.45}}#itGot .knock{animation:itKn .18s steps(4)}@keyframes itKn{0%{transform:scale(1)}40%{transform:translateY(-16px) scale(1.14)}100%{transform:scale(1)}}#itGot .one{position:absolute;width:140px;height:136px;animation:arPop .3s steps(5) both}#itGot .one .t{position:absolute;left:-6px;right:-6px;top:90px;text-align:center;white-space:nowrap;line-height:20px;letter-spacing:-1px}
#mInv .mbox{width:924px;height:524px;box-sizing:border-box;padding:4px 8px;text-align:left}#mInv .top{display:flex;align-items:center;gap:8px;height:44px;padding-right:44px}#mInv .mt{margin:0 auto 0 -2px}#mInv .pic{display:inline-block;font-style:normal;image-rendering:pixelated}
#mInv .chip{box-sizing:border-box;height:38px;line-height:28px;padding:0 10px;white-space:nowrap;color:#cfc8ff}#mInv .chip b{font-weight:400;color:#fff}#mInv .btn:not(.x){position:relative;box-sizing:border-box;margin:0}#mInv #ivUp{width:40px;height:40px;padding:0 0 4px;margin-left:-4px;background:#2f9a5a;font-size:20px}#ivD .pk{position:relative;flex:none;width:128px;height:128px;margin:2px 0 4px}#ivD .pips{display:flex;gap:4px;margin:2px 0 8px}#ivD .pips i{width:26px;height:10px;background:#181232;box-shadow:0 0 0 2px #0e0716}#ivD .pips i.on{background:#ffd84a}#mInv #ivSort{height:40px;background:#3c3288;padding:0 8px 4px}
#mInv .bd{display:grid;grid-template-columns:164px 484px 228px;gap:6px;height:402px;margin-top:6px}#mInv .nv{display:flex;flex-direction:column;gap:6px}#mInv .nv .btn{height:52px;display:flex;align-items:center;gap:8px;text-align:left;padding:0 8px 4px;background:#3c3288}#mInv .nv .btn.on{background:#7d4fe6;color:#ffe9a0}#mInv .nv em{margin-left:auto;font-style:normal;color:#ffd84a}
#ivG{box-sizing:border-box;height:402px;overflow-y:auto;overflow-x:hidden;padding:4px;display:grid;grid-template-columns:repeat(5,88px);gap:4px;align-content:start;touch-action:pan-y;scrollbar-color:#6a5cff #181232}#ivG::-webkit-scrollbar{width:10px}#ivG::-webkit-scrollbar-track{background:#181232}#ivG::-webkit-scrollbar-thumb{background:#6a5cff;border:2px solid #181232}
#ivG .c{position:relative;width:88px;height:88px;cursor:pointer}#ivG .c:hover{filter:brightness(1.15)}#ivG .c.no{opacity:.4}#ivG .gr{position:absolute;right:8px;top:4px;line-height:20px}#ivG .who{position:absolute;right:2px;bottom:2px;width:32px;height:32px;box-shadow:0 0 0 2px #0e0716}#ivG .bye{position:absolute;inset:0;background:rgba(120,10,34,.62);box-shadow:inset 0 0 0 4px #ff5a6a;display:flex;align-items:center;justify-content:center}
#ivG .none{grid-column:1/-1;padding-top:96px;text-align:center;line-height:24px;color:#b8b0dc}#ivG .none .btn{width:220px;height:54px;margin-top:20px;background:#c8862a}
#ivD{box-sizing:border-box;height:402px;padding:4px;display:flex;flex-direction:column;align-items:center;text-align:center;line-height:20px}#ivD .big{position:relative;flex:none;width:132px;height:132px;margin:2px 0 6px}#ivD .l{width:100%;white-space:nowrap;letter-spacing:-1px}#ivD .w{line-height:19px;color:#cfc8ff;margin-bottom:8px}#ivD .h16{font-family:'Press Start 2P',monospace;font-size:16px;color:#ffd84a;margin:8px 0}
#ivD .ac{width:100%;margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:4px}#ivD .ac .btn{height:44px;min-width:0;padding:0 2px 4px;grid-column:1/-1;white-space:nowrap}#ivD .ac .btn.half{grid-column:auto;letter-spacing:-1px}#ivD .ac .btn .pic{margin-left:-4px!important}
#ivD .hs{width:100%;display:grid;grid-template-columns:repeat(3,64px);justify-content:space-between;gap:6px 0;padding:2px;box-sizing:border-box}#ivD .hs>div{position:relative;width:64px;height:64px;box-shadow:0 0 0 2px var(--rc);cursor:pointer}#ivD .hs>div:hover{filter:brightness(1.2)}#ivD .hs canvas{width:64px;height:64px}#ivD .hs .off canvas{filter:grayscale(.8) brightness(.55)}#ivD .hs .has{position:absolute;right:-2px;bottom:-2px;width:44px;height:44px;transform:scale(.75);transform-origin:100% 100%}#ivD .hs .me{box-shadow:0 0 0 2px #7dff8a,0 0 0 4px #0e0716}
#mInv .ft{display:flex;gap:8px;margin-top:6px}#mInv .ft .act{flex:1;min-width:0;overflow:hidden;text-align:right}#mInv .ft .act b{color:#8cf07a;margin-left:2px}
#game:has(#mMkB.show) #toast{z-index:40}
.chB{grid-column:1/-1;position:relative;height:240px;box-sizing:border-box;text-align:left}.chB>.in{position:absolute;inset:0;overflow:hidden;background:radial-gradient(circle at 17% 52%,#e0912c99 0,#8a2c3c88 20%,transparent 42%),linear-gradient(#3a1430,#1b0d2c)}.chB .pic{display:inline-block;font-style:normal;image-rendering:pixelated}.chB .ch{position:absolute;left:4px;top:6px;width:224px;height:200px;cursor:pointer}.chB .ch:hover{filter:brightness(1.1)}.chB .ti{position:absolute;left:238px;top:8px;color:#ffd84a;font-family:'Press Start 2P',monospace;font-size:16px;line-height:20px}.chB .tx{position:absolute;left:238px;top:32px;right:4px;line-height:19px;color:#e0d8f0;white-space:nowrap;letter-spacing:-1px}.chB .od{position:absolute;left:238px;right:14px;top:76px;line-height:18px;display:flex;justify-content:space-between;text-align:center}.chB .ro{position:absolute;left:238px;right:8px;display:flex;gap:6px}.chB .ro .btn{position:relative;flex:1 1 0;min-width:0;padding:0 0 4px;height:50px;line-height:18px;white-space:nowrap}.chB .ro .btn.dim{background:#5a5474!important}
@keyframes itShine{from{background-position-x:var(--a)}to{background-position-x:var(--b)}}
.gr{font-weight:normal}.upN{font-weight:normal;font-size:16px;line-height:18px;padding:0 3px;letter-spacing:0;background:#0e0716e0;color:#cfe4ff;z-index:1}.up1{color:#7fe0ff}.up2{color:#ffd84a}.up3{color:#ff9ae8}.grS{color:#ff86f0}.grA{color:#ffd84a}.grB{color:#7dff8a}.grC{color:#7cc0ff}#itS .c .gr{position:absolute;right:8px;top:4px;line-height:20px}
#mMkt.its{z-index:26}#mMkB.its{z-index:27}body.itMk #toast{z-index:40}
.its .mc.r-C,.its .mkPrev.r-C{border-image-source:url(${DIR}i-card.png)}.its .mc.r-C{animation:itC 1.6s steps(2) infinite}@keyframes itC{50%{filter:drop-shadow(0 0 8px #d8b0ff)}}
.its .r-C .mcArt{background:radial-gradient(circle at 50% 60%,#8a6ae0aa,#1a1040 74%)}.its .mcArt::before,.its .mcArt::after{display:none!important}
.its .mcArt .pic,.its .mkBar .pic,.its .mcSt .pic,.its .mkRow .pic{display:inline-block;font-style:normal;image-rendering:pixelated}.its .mcSt b{padding:0 6px 0 2px;white-space:nowrap}.its .mcSt .pic{zoom:1}
.its .mcSl{letter-spacing:-1px}.its .mkBar .btn.ic1{width:44px;padding:0}.its .mkBar .btn.ic1 .pic{margin:-6px 0!important}
.its .mcArt{height:124px}.its .itA{position:absolute;left:50%;top:26px;width:88px;height:88px;margin-left:-44px}.its .mc.r-L,.its .mc.r-M{animation:itL 1.6s steps(2) infinite}@keyframes itL{50%{filter:drop-shadow(0 0 6px #ffb84a)}}.its .mc.r-M{animation-name:itM}@keyframes itM{50%{filter:drop-shadow(0 0 7px #ff4864)}}
.its .mkSec{align-items:center;gap:4px}.its .mkSec .ii{width:24px;height:24px;margin:0}.its .mkSec small{margin-left:6px}.its .mkGo{background-color:#3fbf5a}.its .mkGo.dim{background-color:#5a5870}.its .mcBuy.can.deal{animation:itB .8s steps(2) infinite}@keyframes itB{50%{background-color:#62e07c}}
.its .mkPrev{overflow:hidden}.its .mkStep .btn{min-width:44px}.its .mkNote{line-height:16px}`;
document.head.append(css);

/* ---------- the screen ---------- */
const heroes = () => [...new Set([...S.team, ...Object.keys(HEROES)])].filter((k) => S.owned[k]);
function open(p = 'bag', k, id) {
  if (p === 'market') return openShop(k);
  shutInv(); if (box || !heroes().length || (p === 'forge' && !window.Forge)) return; if (!root.classList.contains('show')) { solo = true; root.innerHTML = ''; root.classList.add('show'); inspClose(); $('devP').classList.remove('show'); }
  hk = S.owned[k] ? k : heroes().includes(hk) ? hk : heroes()[0]; page = p; clean(); if (id && items.some((i) => i.id === id)) { pick = id; const h = items.find((i) => i.id === id).h; if (h && S.owned[h]) hk = h; } if (p === 'bag') viewed(); if (p === 'forge') Forge.from('inv', id); sfx('tap');
  box = el('<div id="itS" class="ol"></div>'); root.append(box); label(400, 260, 'LOADING...', '#ffd84a', 'p16', box); window.ItemWin?.load(); refresh(true); SH.refresh(); load().then(() => box && !$('itGot') && render());
}
function close() {
  if (!box || busy || (page === 'forge' && !Forge.leave())) return; box.remove(); box = null; sfx('tap'); if (page === 'spy') { spy = null; page = 'bag'; root.style.zIndex = ''; }
  if (solo) { solo = false; root.classList.remove('show'); root.innerHTML = ''; if ($('mHero').classList.contains('show')) renderHeroes(); SH.redraw(); } else if (A.on && !A.M) D.pick();
}
/* ---------- another player: their heroes and what they wear. Opened from a leaderboard (supabase/beta.sql player_profile). Look only ---------- */
let spy = null; // { d: the profile, k: the hero shown, it: the item tapped, err }
async function openSpy(kind, pos, line) {
  if (box || !window.PXCloud) return; solo = true; root.innerHTML = ''; root.classList.add('show'); root.style.zIndex = 80; inspClose(); $('devP').classList.remove('show');
  spy = { d: null, k: null, it: null, err: '', line }; page = 'spy'; clean(); sfx('tap'); box = el('<div id="itS" class="ol"></div>'); root.append(box); render();
  const me = spy; try { const d = await PXCloud.playerProfile(kind, pos); if (me !== spy) return; if (!d) me.err = 'THIS PLACE CHANGED. OPEN THE LEADERBOARD AGAIN';
    else { d.heroes = d.heroes.filter((h) => HEROES[h.k]); d.items = d.items.filter((i) => BY[i.k] && HEROES[i.h]); d.team = d.team.filter((k) => d.heroes.some((h) => h.k === k)); me.d = d; me.k = spyHeroes()[0]?.k || null;
      me.sums = {}; for (const k of new Set(d.items.map((i) => i.h))) me.sums[k] = X.bonuses(d.items.filter((i) => i.h === k), HEROES[k].elem); } }
  catch (e) { console.warn('player profile', e); if (me === spy) me.err = 'NOT REACHABLE RIGHT NOW. TRY AGAIN'; }
  await load(); window.ItemWin?.load(); if (me === spy && box) render();
}
const HR = { M: 0, L: 1, E: 2, R: 3 };
const spyHeroes = () => { const P = spy.d, t = (k) => { const i = P.team.indexOf(k); return i < 0 ? 9 : i; }; return [...P.heroes].sort((a, b) => t(a.k) - t(b.k) || HR[HEROES[a.k].rar] - HR[HEROES[b.k].rar] || b.lv - a.lv || (a.k < b.k ? -1 : 1)); };
function spyPage() {
  const P = spy?.d; put(pic('head', 0, 'position:absolute;left:0;top:0').replace('"pic', '"wd pic')); label(16, 10, 'PLAYER', '#ffd84a', 'p16', box); button(900, 0, 54, 42, mi('x'), 'grey', close, box).id = 'itX';
  if (!P) return void mid(0, 960, 250, spy?.err || 'LOADING...', spy?.err ? '#ff9aa8' : '#ffd84a', 'p16');
  mid(150, 600, 10, P.w + (P.me ? ' (YOU)' : ''), P.me ? '#7dff8a' : '#fff', 'p16'); 
  const H = spyHeroes(); if (!H.length) return void mid(0, 960, 250, 'NO HEROES YET', '#b8b0dc', 'p16');
  const n = H.findIndex((h) => h.k === spy.k), h = H[n], d = HEROES[h.k], wears2 = (s) => P.items.find((i) => i.h === h.k && BY[i.k].slot === s), step = (v) => tap(() => { spy.k = H[(n + v + H.length) % H.length].k; spy.it = null; });
  if (H.length > 1) { button(16, 60, 46, 38, '&lt;', 'grey', step(-1), box).id = 'spPrev'; button(258, 60, 46, 38, '&gt;', 'grey', step(1), box).id = 'spNext'; }
  mid(60, 200, 62, d.name, RAR[d.rar].c, 'p16'); mid(60, 200, 80, 'LV ' + h.lv + (h.st ? ' · ' + '★'.repeat(h.st) : '') + (h.a ? ' · ASC ' + h.a : '') + (P.team.includes(h.k) ? ' · TEAM' : ''), '#b8b0dc');
  put(art('stage', 0, at(106, 104))); put(LOOK.live(h.k, 54, 120, 25, 117, at(106, 112) + 'background:none;box-shadow:none'));
  ['weapon', 'armor', 'boots', 'crown', 'ring', 'wing'].forEach((s, i) => { const w = wears2(s), e = put(`<div class="slot" data-s="${s}" title="${SLOTS[s]}" style="left:${i < 3 ? 16 : 216}px;top:${104 + i % 3 * 90}px">${w ? iconOf(w, 0, 0) : art('tile', 5, at(0, 0)) + art('ghost', SLOT.indexOf(s), at(4, 4))}${w && spy.it === w ? art('tile', 6, at(0, 0)) : ''}</div>`); e.onclick = tap(() => { spy.it = w || null; }); });
  const b = spy.sums[h.k] || {}; [['atk', 'ATK'], ['hp', 'HP'], ['speed', 'SPEED'], ['mana', 'MANA'], ['heal', 'HEAL'], ['skill', 'SKILL']].forEach(([s, t], i) => ln(18 + i % 2 * 136, 378 + Math.floor(i / 2) * 21, sg(s) + t + ' ' + plus(b[s] >= 10 ? Math.round(b[s]) : b[s] || 0, !!b[s]), b[s] ? '#fff' : '#8f88b4'));
  { const v = ['token', 'shard'].map((s) => Math.round(Math.min(X.capOf(s), P.team.reduce((a, k) => a + (spy.sums[k]?.[s] || 0), 0)) * 10) / 10); mid(12, 296, 444, 'TEAM ' + ['token', 'shard'].map((s, i) => sg(s) + (v[i] >= X.capOf(s) ? '<span style="color:#ffd84a">MAX ' + X.capOf(s) + '%</span>' : plus(v[i], v[i]))).join(' &nbsp;'), '#b8b0dc'); }
  mid(328, 352, 62, spy.line || '', '#ffd84a'); mid(328, 352, 494, 'HEROES ' + H.length + ' · ITEMS WORN ' + P.items.length, '#b8b0dc'); const g = put('<div id="itG"></div>');
  for (const q of H) { const e = HEROES[q.k], c = el(`<div class="c sp${q.k === h.k ? ' on' : ''}" style="--rc:${RAR[e.rar].c}">${pic('faces', D.kit.ORDER.indexOf(q.k), at(12, 4))}${P.team.includes(q.k) ? '<b class="tm">TEAM</b>' : ''}<div class="t" style="top:88px">LV ${q.lv}${q.st ? ' <span style="color:#ffd84a">' + q.st + '★</span>' : ''}</div><div class="t" style="top:68px;font-size:14px;color:${RAR[e.rar].c}">${e.name}</div></div>`); c.onclick = tap(() => { spy.k = q.k; spy.it = null; }); g.append(c); }
  if (spy.it) detail(spy.it); else mid(700, 248, 248, P.items.some((i) => i.h === h.k) ? 'TAP AN ITEM' : 'NOTHING WORN', '#8f88c0');
}
const clean = () => { pick = null; bin = null; ask = false; selling = 0; mine = false; slot = rar = 'all'; };
const go = (p) => { page = p; clean(); if (p === 'bag') viewed(); sfx('tap'); refresh(); render(); };
const mid = (x, w, y, t, c = '#fff', k = '') => put(`<div class="mid ${k}" style="left:${x}px;width:${w}px;top:${y}px;color:${c}">${t}</div>`);
const ln = (x, y, t, c = '#fff', css = '') => put(`<div class="ln" style="left:${x}px;top:${y}px;color:${c};${css}">${t}</div>`);
const plus = (v, on = true) => `<span style="color:${on ? '#7dff8a' : '#8f88b4'}">+${v}%</span>`;
const fits = (s, k) => !STATS[s].el || HEROES[k]?.elem === s;
const price = (v) => (v >= 1e6 ? +(v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? +(v / 1e3).toFixed(1) + 'K' : num(v));
const tap = (f) => () => { f(); ask = false; selling = 0; sfx('tap'); render(); };

function render() {
  if (box && page === 'forge') return Forge.draw(box);
  if (!box) return; const key = [page, slot, rar, sort, mine].join(), top = seen === key ? $('itG')?.scrollTop || 0 : 0; seen = key; box.innerHTML = ''; put = (h) => { const e = el(h); box.append(e); return e; };
  if (page === 'spy') return spyPage();
  put(pic('head', 0, 'position:absolute;left:0;top:0').replace('"pic', '"wd pic')); label(16, 10, page === 'chest' ? 'ARENA CHEST' : 'HERO ITEMS', '#ffd84a', 'p16', box); if (mode() === 'local') label(214, 12, DEMO ? 'DEMO' : 'TEST', '#ff9a3d', '', box);
  put(`<div style="${at(556, 1)}width:176px;height:40px">${art('purse', 0, at(0, 0))}${art('sign', 5, at(10, 7))}<div class="at p16" style="right:14px;top:10px;color:#ffd84a">${price(ecoBal())}</div></div>`); put(SH.purse('left:738px;top:1px'));
  button(900, 0, 54, 42, mi('x'), 'grey', close, box).id = 'itX';
  ['all', ...SLOT].forEach((s, i) => { const b = button(328 + i * 50, 60, 52, 38, sg(s, 'margin:-4px 0'), slot === s ? 'gold' : 'grey', tap(() => { slot = s; pick = null; }), box); b.classList.add('sq'); b.title = s === 'all' ? 'EVERYTHING' : SLOTS[s]; b.dataset.s = s; }); // filters by slot, over the grid
  (page === 'chest' ? chest : bag)();
  if (top && $('itG')) $('itG').scrollTop = top;
}
// the grid in the middle: L = what to show, f = the line under an item
function grid(L, f, none) {
  if (!L.length) { put(`<div class="none">${none}</div>`); return; } const g = put('<div id="itG"></div>');
  for (const i of L) { const no = bin && !canBin(i), c = el(`<div class="c${no ? ' no' : ''}">${iconOf(i, 0, 0)}${pick === i.id ? art('tile', 6, at(0, 0)) : ''}${i.h ? `<div style="${at(50, 48)}width:34px;height:36px;overflow:hidden">${pic('heads', D.kit.ORDER.indexOf(i.h), at(-8, -6))}</div>` : ''}${i.p ? art('sign', 16, at(8, 6)) : ''}${i.t ? grade(i) : ''}<div class="t">${f(i)}</div>${bin?.has(i.id) ? '<div class="bye">' + art('sign', SIGN.indexOf('trash'), '', 3) + '</div>' : ''}</div>`); c.dataset.id = i.id; c.onclick = bin ? () => { if (no) { sfx('no'); return say(BY[i.k].one ? NO.one : i.h ? HEROES[i.h].name + ' wears this one' : 'Take it out of the market first'); } bin.has(i.id) ? bin.delete(i.id) : bin.add(i.id); ask = false; sfx('tap'); render(); } : tap(() => { pick = i.id; }); g.append(c); }
}
const climbs = (q) => sg('on') + q.one.climbs + ' FREE CLIMBS A DAY'; // the RICE CROWN
// the panel on the right. i = a real item, or { k } for one from the list of all items
function detail(i) {
  if (!i) { if (page === 'bag' && window.Forge) button(724, 290, 200, 54, Forge.sign() + 'THE FORGE', 'orange', () => { page = 'forge'; Forge.from('bag'); sfx('tap'); render(); }, box).id = 'itForge'; return void mid(700, 248, 248, items.length || page !== 'bag' ? 'TAP AN ITEM' : 'NO ITEMS YET', '#8f88c0'); }
  const q = BY[i.k], R = IR[q.rar], real = !!i.t, k = page === 'bag' ? hk : page === 'spy' ? spy.k : null, ok = (s) => !k || fits(s, k), [a, b] = X.mainRange(q).map((v) => X.pct(v, 0, q.stat)); put(`<div>${iconOf(i, 736, 62, 4)}</div>`);
  mid(700, 248, 246, nm(i), R.c); mid(700, 248, 266, (q.one ? 'THE ONLY ONE' : q.rar === 'C' ? 'RAREST' : R.n) + ' · ' + SLOTS[q.slot], '#b8b0dc');
  const line = (y, s, v) => ln(710, y, sg(s) + STATS[s].n + ' ' + plus(v, ok(s)), ok(s) ? '#fff' : '#8f88b4');
  if (real) { line(292, q.stat, X.pct(i.v, i.u, BY[i.k].stat)); if (q.one) ln(710, 316, climbs(q), '#ffd84a'); else line(316, i.t, X.pct(i.tv, i.u, i.t)); const odd = q.one ? 0 : [q.stat, i.t].find((s) => !ok(s)); mid(700, 248, 340, q.one ? 'THE CHAMPION\'S PRIZE' : odd ? 'NEEDS A ' + STATS[odd].n.split(' ')[0] + ' HERO' : 'GRADE ' + grade(i) + ' · ' + X.quality(i) + '%', odd ? '#ff9a7a' : '#8f88c0'); }
  else { line(292, q.stat, a === b ? a : a + '-' + b); ln(710, 316, sg('skill') + 'AND A RANDOM TRAIT', '#d6d2e8'); mid(700, 248, 340, 'YOU HAVE ' + items.filter((z) => z.k === i.k).length, '#8f88c0'); }
  if (!selling) put(`<div class="mid wrap" style="left:712px;width:224px;top:360px;color:#cfc8ff">${real ? q.d : STATS[q.stat].d + '.'}</div>`); if (!real) put(`<div class="mid wrap" style="left:712px;width:224px;top:432px;color:#b8b0dc">${q.d}</div>`); return q;
}
const act = (y, t, col, fn, dis, id, h = 50) => { const b = button(704, y, 240, h, t, col, fn, box); if (dis || busy) b.disabled = true; if (id) b.id = id; return b; };
const offline = () => { if (mode() !== 'out' && known) return false; act(468, mode() !== 'out' ? 'LOADING...' : WALLET ? 'NOT CONNECTED' : 'SIGN IN FIRST', 'grey', null, 1); return true; };

/* ---------- MY ITEMS: one hero, six slots, the bag ---------- */
const wears = (k, s) => items.find((i) => i.h === k && BY[i.k].slot === s && !i.p && !i.w);
function bag() {
  const H = heroes(), n = H.indexOf(hk), d = HEROES[hk], step = (v) => tap(() => { hk = H[(n + v + H.length) % H.length]; });
  if (H.length > 1) { button(16, 60, 46, 38, '&lt;', 'grey', step(-1), box).id = 'itPrev'; button(258, 60, 46, 38, '&gt;', 'grey', step(1), box).id = 'itNext'; }
  mid(60, 200, 62, d.name, RAR[d.rar].c, 'p16'); mid(60, 200, 80, 'LV ' + S.owned[hk] + (S.team.includes(hk) ? ' · IN TEAM' : ''), '#b8b0dc');
  put(art('stage', 0, at(106, 104))); put(LOOK.live(hk, 54, 120, 25, 117, at(106, 112) + 'background:none;box-shadow:none')); // the hero between the slots
  ['weapon', 'armor', 'boots', 'crown', 'ring', 'wing'].forEach((s, i) => { const w = wears(hk, s), e = put(`<div class="slot" data-s="${s}" title="${SLOTS[s]}" style="left:${i < 3 ? 16 : 216}px;top:${104 + i % 3 * 90}px">${w ? iconOf(w, 0, 0) : art('tile', 5, at(0, 0)) + art('ghost', SLOT.indexOf(s), at(4, 4))}${w && pick === w.id ? art('tile', 6, at(0, 0)) : ''}</div>`); e.onclick = tap(() => { slot = s; pick = w ? w.id : null; }); });
  const b = sums[hk] || {}; [['atk', 'ATK'], ['hp', 'HP'], ['speed', 'SPEED'], ['mana', 'MANA'], ['heal', 'HEAL'], ['skill', 'SKILL']].forEach(([s, t], i) => ln(18 + i % 2 * 136, 378 + Math.floor(i / 2) * 21, sg(s) + t + ' ' + plus(b[s] >= 10 ? Math.round(b[s]) : b[s] || 0, !!b[s]), b[s] ? '#fff' : '#8f88b4')); // what it all adds up to
  { const v = ['token', 'shard'].map((s) => Math.round(team(s) * 1000) / 10), e = mid(12, 296, 444, 'TEAM ' + ['token', 'shard'].map((s, i) => sg(s) + (v[i] >= X.capOf(s) ? '<span style="color:#ffd84a">MAX ' + X.capOf(s) + '%</span>' : plus(v[i], v[i]))).join(' &nbsp;'), '#b8b0dc'); e.title = 'MAGIC FIRE and Shard luck count for the whole team: ' + X.CAP + '% and ' + X.capOf('shard') + '% at most'; }
  if (items.length) [[d.name, () => [hk]], ['WHOLE TEAM', () => S.team.filter((k) => S.owned[k])]].forEach(([t, who], i) => { const b = button(14 + i * 148, 468, 144, 56, '<span class="two"><span style="display:block;color:#fff">' + sg('auto') + 'AUTO EQUIP</span><span style="display:block;color:#eaffd8">' + t + '</span></span>', i ? 'blue' : 'green', () => auto(who()), box); b.id = i ? 'itAutoT' : 'itAuto'; b.title = i ? 'Share out the best items among the heroes in your team' : 'The best free items for ' + d.name + '. Items on other heroes stay there'; if (busy || !known || mode() === 'out') b.disabled = true; });
  const L = items.filter((i) => slot === 'all' || BY[i.k].slot === slot).sort((p, q) => RK.indexOf(BY[q.k].rar) - RK.indexOf(BY[p.k].rar) || BY[p.k].i - BY[q.k].i || q.v - p.v);
  grid(L, (i) => (i.w ? '<span style="color:#ffd84a">ON ITS WAY</span>' : sg(BY[i.k].stat) + plus(X.pct(i.v, i.u, BY[i.k].stat))), !known ? 'LOADING...' : (items.length ? 'NOTHING FOR THIS SLOT YET.' : 'YOUR BAG IS EMPTY.') + '<br><br>ITEMS COME OUT OF THE<br>ARENA CHEST. YOU PAY WITH<br>MAGIC FIRE OR ARENA MEDALS.');
  if (!L.length && known) button(404, 360, 200, 54, sg('chest') + 'TO THE CHEST', 'gold', () => go('chest'), box).id = 'itGo';
  if (items.length) { $('itG')?.classList.add('low'); ln(332, 490, sg('bag') + (canPack() ? '' : 'BAG ') + `<span style="color:${items.length >= cap() ? '#ff9aa8' : '#ffd84a'}">${items.length}</span>/${cap()}`, '#b8b0dc'); if (canPack()) { const u = button(456, 480, 40, 40, '+', 'green', () => { close(); openInv(); if (V) { V.how = 'pack'; drawInv(); } }, box); u.id = 'itPack'; u.title = 'A bigger BACKPACK'; if (busy) u.disabled = true; } const b = button(500, 478, 180, 44, bin ? mi('x') + 'STOP' : sg('trash') + 'THROW AWAY', bin ? 'violet' : 'grey', tap(() => { bin = bin ? null : new Set(); pick = null; }), box); b.id = 'itBin'; if (busy || !known || mode() === 'out') b.disabled = true; }
  if (bin) return binPanel(L);
  const i = items.find((q) => q.id === pick), q = detail(i); if (!i || offline()) return;
  if (i.w) return void mid(700, 248, 440, 'THE PAYMENT IS ON ITS WAY', '#ffd84a');
  if (i.p) { mid(700, 248, 436, 'FOR SALE: ' + sg('token') + price(i.p), '#ffd84a'); act(468, mi('x') + 'TAKE IT BACK', 'violet', () => offer(i, null), 0, 'itBack'); return; }
  if (selling) return sell(i, q);
  const F3 = !!window.Forge && !q.one; if (F3) act(444, Forge.sign() + 'FORGE', 'orange', () => { page = 'forge'; Forge.from('bag', i.id); sfx('tap'); render(); }, 0, 'itForge', 40);
  act(F3 ? 402 : 416, i.h === hk ? mi('x') + 'TAKE IT OFF' : sg('on') + (i.h ? 'MOVE TO ' : 'WEAR ON ') + d.name, i.h === hk ? 'violet' : 'green', () => wear(i, i.h === hk ? null : hk), 0, 'itWear', F3 ? 40 : 50);
  if (q.one) return void mid(700, 248, 486, 'YOURS FOR GOOD', '#ffd84a');
  { const b = button(704, F3 ? 486 : 468, 118, F3 ? 38 : 50, sg('sale') + 'SELL', F3 ? 'blue' : 'orange', () => { selling = usual(i); ask = false; sfx('tap'); render(); }, box), t = button(826, F3 ? 486 : 468, 118, F3 ? 38 : 50, ask === 'one' ? 'SURE?' : sg('trash') + 'TRASH', ask === 'one' ? 'orange' : 'grey', () => { if (!canBin(i)) { sfx('no'); return say(noBin(i)); } if (ask !== 'one') { ask = 'one'; sfx('tap'); render(); say(q.n + ' will be gone for good'); return; } trash([i]); }, box); b.id = 'itSell'; t.id = 'itTrash'; if (busy) b.disabled = t.disabled = true; }
}
// throwing away: mark what should go, two taps, and with luck a Shard is left
const canBin = (i) => !BY[i.k].one && !i.h && !i.p && !i.w && !X.only(i), noBin = (i) => (X.only(i) ? 'The ' + BY[i.k].n + ' can not be thrown away' : 'Take it off first'), lucky = '1 OR 2 ' + sg('shard') + 'SHARDS';
function binPanel(L) {
  for (const id of bin) if (!items.some((i) => i.id === id && canBin(i))) bin.delete(id);
  const marked = items.filter((i) => bin.has(i.id)), n = marked.length, top = marked.filter((i) => BY[i.k].rar in SHINE).length;
  mid(700, 248, 64, 'THROW AWAY', '#ffd84a', 'p16'); put(`<div style="${at(798, 92)}">${art('sign', SIGN.indexOf('trash'), '', 4)}</div>`);
  put(`<div class="mid wrap" style="left:708px;width:232px;top:156px;color:#cfc8ff">TAP THE ITEMS YOU DO NOT NEED. THEY ARE GONE FOR GOOD.</div>`);
  put(`<div class="mid wrap" style="left:708px;width:232px;top:226px;color:#9fe7ff">EACH ONE HAS A ${X.TRASH * 100}% CHANCE TO LEAVE <span style="white-space:nowrap">${lucky}</span></div>`);
  const all = (r, x) => { const K = L.filter((i) => BY[i.k].rar === r && canBin(i) && !i.u).slice(0, X.BAG), on = K.length && K.every((i) => bin.has(i.id)), b = button(x, 296, 118, 44, on ? 'NO ' + IR[r].n : 'ALL ' + IR[r].n, on ? 'gold' : 'grey', () => { K.forEach((i) => (on ? bin.delete(i.id) : bin.add(i.id))); ask = false; sfx('tap'); render(); }, box); b.id = 'itAll' + r; if (!K.length || busy) b.disabled = true; }; all('R', 704); all('E', 826);
  mid(700, 248, 362, n ? n + (n > 1 ? ' ITEMS MARKED' : ' ITEM MARKED') : 'NOTHING MARKED YET', n ? '#fff' : '#8f88c0'); if (top) mid(700, 248, 386, top + ' OF THEM LEGEND OR BETTER!', '#ff9aa8');
  act(416, busy ? G.note || 'ONE MOMENT...' : !n ? 'THROW AWAY' : ask === 'bin' ? 'SURE? TAP AGAIN' : 'THROW AWAY ' + n, n ? 'orange' : 'grey', () => { if (ask !== 'bin') { ask = 'bin'; sfx('tap'); return render(); } trash(marked); }, !n, 'itBinGo');
  act(468, 'KEEP THEM', 'violet', tap(() => { bin = null; }), 0, 'itBinNo');
}
async function trash(L) {
  L = L.filter(canBin).slice(0, X.BAG); if (busy || !L.length || mode() === 'out') return sfx('no'); let n = L.length, sh = 0, r = null; const gone = new Set(L.map((i) => i.id));
  if (mode() === 'local') { for (const i of L) if (Math.random() < X.TRASH) sh += 1 + Math.floor(Math.random() * 2); loc.items = loc.items.filter((i) => !gone.has(i.id)); S.shard += sh; ask = false; bin = null; take(loc); saveGame(); paint(); }
  else { if (!(await tell(async () => (r = await PXCloud.itemTrash([...gone]))))) return; n = r.n; sh = r.s; bin = null; for (const p of r.pending || []) takeRoll(p, true); if (sh) { saveGame(); cloudPush(true); } paint(); }
  if (!sh) { sfx('boom'); return tellU(n > 1 ? n + ' items are gone. No Shard this time' : 'Gone. No Shard this time'); }
  sfx('sumFanfare'); if (!box) return toast('🔷 +' + sh + (sh > 1 ? ' Shards' : ' Shard') + ' in the trash!'); // the lucky moment
  const o = el('<div id="itGot"></div>'); box.append(o); const add = (h) => o.append(el(h)), txt = (y, t, c, k = '') => add(`<div class="mid ${k}" style="top:${y}px;color:${c}">${t}</div>`);
  add(art('rays', 0, at(280, -34))); add(`<div class="pop" style="${at(392, 78)}width:176px;height:176px">${SH.art('item', 1, '', 4)}</div>`); txt(20, 'LUCKY FIND!', '#9fe7ff', 'p16'); txt(290, '+' + sh + (sh > 1 ? ' SHARDS' : ' SHARD'), '#ffd84a', 'p16'); txt(326, 'SOMETHING WAS LEFT IN THE TRASH OF ' + n + (n > 1 ? ' ITEMS' : ' ITEM'), '#d6d2e8'); txt(350, 'YOU HAVE ' + num(S.shard) + ' NOW', '#b8b0dc');
  button(380, 420, 200, 56, 'OK', 'gold', () => { o.remove(); sfx('tap'); render(); }, o).id = 'itGotOk';
}
// asking a price: steps through round numbers
const STEPS = []; for (let e = 1e3; e < 1e9; e *= 10) for (const m of [1, 1.5, 2, 3, 4, 5, 7]) STEPS.push(e * m);
function sell(i, q) {
  const R = IR[q.rar], L = STEPS.filter((v) => v >= R.lo && v <= X.most(i)), n = L.indexOf(selling), mv = (d) => () => { selling = L[Math.max(0, Math.min(L.length - 1, n + d))]; sfx('tap'); render(); };
  button(704, 402, 50, 42, '-', 'grey', mv(-1), box).id = 'itLess'; button(894, 402, 50, 42, '+', 'grey', mv(1), box).id = 'itMore'; mid(754, 140, 404, sg('token') + price(selling), '#ffd84a'); mid(754, 140, 424, 'YOU GET ' + price(selling * (1 - X.FEE)), '#b8b0dc');
  act(446, 'PUT IT UP FOR SALE', 'green', () => offer(i, selling), 0, 'itOffer', 42); act(486, 'BACK', 'grey', () => { selling = 0; sfx('tap'); render(); }, 0, 'itNo', 38);
}

/* ---------- CHEST ---------- */
// 1, 5 or 10 at once, for MAGIC FIRE or for Medals
const CH = X.CHEST, medals = () => SH.st.medals, MANY = [1, 5, 10], cost = (n, p) => n * (p === 'token' ? X.CHEST_T : CH), has = (p) => (p === 'token' ? ecoBal() : medals()), coin = (p) => (p === 'token' ? sg('token') : medal());
const shut2 = () => (mode() === 'out' ? (WALLET ? 'NOT CONNECTED' : 'SIGN IN FIRST') : busy ? G.note || 'ONE MOMENT...' : !known || !SH.known ? 'LOADING...' : '');
// the closed chest, with a light that runs over it now and then
function alive(c) { let f = 0; const beat = () => { if (!c.isConnected) return; f++; const n = f % 26; c.firstElementChild.style.backgroundPositionX = -224 * (n < 23 ? 0 : n - 22) + 'px'; setTimeout(beat, 110); }; setTimeout(beat, 110); return c; }
function chest() {
  const c = alive(put(`<div id="itCh" style="${at(48, 80)}width:224px;height:200px;cursor:pointer">${art('chest')}</div>`)); c.onclick = () => buy(1);
  RK.forEach((r, i) => { mid(13 + i * 59, 59, 288, `<span style="letter-spacing:-2px">${IR[r].n}</span>`, IR[r].c); mid(13 + i * 59, 59, 306, IR[r].chance / 10 + '%', '#fff'); });
  const no = shut2(); ['token', 'medal'].forEach((p, j) => MANY.forEach((n, i) => { const b = button(14 + i * 98, 334 + j * 64, 96, 62, `<span>OPEN ${n}x<br>${coin(p)}${price(cost(n, p))}</span>`, has(p) < cost(n, p) || no ? 'grey' : j ? 'violet' : 'gold', () => buy(n, p), box); b.classList.add('two'); b.id = 'itOpen-' + p + '-' + n; b.disabled = !!no; }));
  mid(12, 296, 470, no || 'YOU HAVE ' + medal() + num(medals()) + ' MEDALS', no ? '#ffd84a' : '#d6d2e8'); mid(12, 296, 496, no ? '' : 'BAG ' + items.length + '/' + cap() + ' · ' + G.FEE, '#8f88c0');
  const have = new Set(items.map((i) => i.k)), L = LIST.filter((q) => !q.only && (slot === 'all' || q.slot === slot)).map((q) => ({ k: q.k, id: q.k }));
  grid(L, (i) => { const q = BY[i.k], [a, z] = X.mainRange(q).map((v) => X.pct(v, 0, q.stat)); return sg(q.stat) + `<span style="color:${have.has(i.k) ? '#7dff8a' : '#b8b0dc'}">${a === z ? a : a + '-' + z}%</span>`; }, ''); detail(L.find((i) => i.id === pick));
}
// the chest in the SHOP (ArenaShop.shelf): the same six buttons
function banner() {
  const e = el(`<div class="chB rare" style="--c:#e8a23c"><div class="in"><div class="ch">${art('chest')}</div><div class="ti ol">ARENA CHEST</div><div class="tx ol">A random weapon, armor, boots, ring,<br>wings or crown. 50 items to collect!<br><span style="color:#a99fd6">${G.FEE}</span></div><div class="od ol">${RK.map((r) => `<span><span style="color:${IR[r].c}">${IR[r].n}</span><br>${IR[r].chance / 10}%</span>`).join('')}</div></div></div>`), box2 = e.firstElementChild, no = shut2();
  alive(e.querySelector('.ch')).onclick = () => open('chest');
  ['token', 'medal'].forEach((p, j) => { const r = el(`<div class="ro" style="top:${116 + j * 52}px"></div>`); box2.append(r); for (const n of MANY) { const poor = has(p) < cost(n, p), b = el(`<button class="btn ol${poor ? ' dim' : ''}" style="background:${j ? '#6a4cd8' : '#c8862a'}" data-open="${p}-${n}">${no ? no.replace(' ', '<br>') : 'OPEN ' + n + 'x<br>' + coin(p) + price(cost(n, p))}</button>`); if (no) b.disabled = true; b.onclick = () => { if (poor) return buy(n, p); open('chest'); buy(n, p); }; r.append(b); } }); return e;
}
async function buy(n = 1, p = pays) {
  if (busy) return; pays = p; const c = cost(n, p), stop = (t) => { sfx('no'); (box ? say : toast)(t); };
  if (!known || mode() === 'out' || !SH.known) return sfx('no'); if (has(p) < c) return stop(p === 'token' ? 'You need ' + price(c - ecoBal()) + ' more ⚡ MAGIC FIRE' : 'You need ' + num(c - medals()) + ' more Medals. Win them in the Arena');
  if (items.length + n > cap()) return stop(items.length >= cap() ? fullTxt() : 'Only ' + (cap() - items.length) + ' more items fit in your bag'); let L = null, why = '';
  if (mode() === 'local') { if (p === 'token') { if (!ecoSpend(c)) return; saveGame(); } else SH.spend(c); L = Array.from({ length: n }, () => ({ id: loc.id++, ...X.open() })); loc.items.unshift(...L); take(loc); }
  else {
    busy = true; if (box) render(); let r = null;
    try {
      if (p === 'medal') { r = await G.withFee(() => PXCloud.itemChest(n, p), 'game'); if (r.state) SH.take(r.state); if (r.ok) { L = r.items; items = [...L.slice().reverse(), ...items]; changed(); hud(); } }
      else { // paid like an item in the market: the server counts on the newest save, and hands the items over when a save shows the price as paid
        r = await G.withFee(async () => { let a; for (let k = 0; k < 2; k++) { saveGame(); await cloudSettle(); if (mode() !== 'server') throw new Error('the connection was lost'); a = await PXCloud.itemChest(n, p); if (a.no !== 'pending') break; takeRolls(a.pending); } return a; }, 'game');
        if (r.ok) { for (const q of r.pending) takeRoll(q, true); L = r.pending.at(-1).got[0].box; saveGame(); await cloudSettle(); take(await PXCloud.itemsState()); const N = items.slice(0, n).reverse(); if (N.length === n && N.every((i, x) => i.k === L[x].k && i.v === L[x].v && i.t === L[x].t)) L = N; }
      }
      if (!r.ok) why = r.why || { poor: p === 'token' ? 'Not enough ⚡ MAGIC FIRE' : 'Not enough Medals', bag: fullTxt(), pending: NO.pending }[r.no] || 'The server said no';
    } catch (e) { console.warn('chest', e); if (!L) why = '☁️ The server did not answer. If the chest was paid, its items are in your bag soon'; SH.refresh(true); refresh(true); }
    busy = false;
  }
  if (!box) { SH.redraw(); if (L) toast(L.length > 1 ? L.length + ' NEW ITEMS in your bag' : 'NEW ITEM: ' + BY[L[0].k].n); else toast(why); return; } render(); if (!L) sfx('no'), say(why); else show(L);
}
// the chest shakes, opens, and the items jump out of the light
function show(L) {
  const one = L.length === 1, i = L.reduce((a, b) => (RK.indexOf(BY[b.k].rar) > RK.indexOf(BY[a.k].rar) ? b : a)), q = BY[i.k], R = IR[q.rar], n = RK.indexOf(q.rar), o = el('<div id="itGot"></div>'); box.append(o); const add = (h) => { const e = el(h); o.append(e); return e; }, txt = (y, t, c, k = '') => add(`<div class="mid ${k}" style="top:${y}px;color:${c}">${t}</div>`); // i = the best one
  const c = add(`<div class="shake" style="${at(368, 170)}">${art('chest')}</div>`); let t = 0, done = false, st = null; sfx('up'); if (!one) txt(130, L.length + ' CHESTS', '#ffd84a', 'p16'); txt(430, 'TAP TO SKIP', '#8f88c0');
  const end = () => {
    if (done) return; done = true; st?.stop(); o.onclick = null; o.style.transform = ''; o.style.cursor = 'default'; o.innerHTML = ''; sfx(st ? 'up' : n >= 2 ? 'sumFanfare' : 'star');
    const ray = add(art('rays', n * 2, at(280, -34) + (one ? '' : 'opacity:.55;'))); let f = 0; const spin = () => { if (!ray.isConnected) return; f ^= 1; ray.style.backgroundPositionX = -(n * 2 + f) * 400 + 'px'; setTimeout(spin, 160); }; spin();
    if (one) {
      add(`<div class="pop" style="${at(392, 78)}width:176px;height:176px">${icon(i.k, 0, 0, 4)}</div>`); txt(20, q.rar === 'C' ? 'A CROWN!' : R.n + '!', R.c, 'p16'); txt(284, q.n, R.c, 'p16'); txt(312, SLOTS[q.slot], '#b8b0dc');
      txt(340, sg(q.stat) + STATS[q.stat].n + ' ' + plus(X.pct(i.v, i.u, BY[i.k].stat)), '#fff'); txt(364, sg(i.t) + STATS[i.t].n + ' ' + plus(X.pct(i.tv, i.u, i.t)), '#fff'); txt(394, q.d, '#cfc8ff');
    } else {
      txt(20, n >= 2 ? (q.rar === 'C' ? 'A CROWN!' : 'A ' + R.n + '!') : L.length + ' NEW ITEMS', n >= 2 ? R.c : '#ffd84a', 'p16'); const row = L.length > 5;
      L.forEach((z, x) => { const Z = BY[z.k], e = add(`<div class="one" style="left:${85 + (x % 5) * 162}px;top:${row ? 66 + Math.floor(x / 5) * 176 : 144}px;animation-delay:${x * .07}s">${icon(z.k, 26, 0)}<div class="t" style="color:${IR[Z.rar].c}">${Z.n}</div><div class="t" style="top:110px">${sg(Z.stat)}${plus(X.pct(z.v, z.u, BY[z.k].stat))} ${sg(z.t)}${plus(X.pct(z.tv, z.u, z.t))}</div><div class="t" style="top:130px">${grade(z)}</div></div>`); if (z.id) { e.style.cursor = 'pointer'; e.onclick = () => bagWith(z); } });
    }
    tail();
  };
  const bagWith = (z) => { o.remove(); page = 'bag'; clean(); viewed(); const w = BY[z.k]; hk = heroes().find((k) => S.team.includes(k) && fits(w.stat, k) && !wears(k, w.slot)) || heroes().find((k) => fits(w.stat, k)) || hk; pick = z.id || null; sfx('tap'); render(); };
  const tail = () => {
    const N = L.length, more = has(pays) >= cost(N, pays) && items.length + N <= cap(), y = one ? 436 : 450;
    button(146, y, 216, 56, sg('bag') + 'TO MY ITEMS', 'violet', () => bagWith(i), o).id = 'itToBag';
    const m = button(372, y, 216, 56, 'OPEN ' + N + 'x ' + coin(pays) + price(cost(N, pays)), more ? 'gold' : 'grey', () => { o.remove(); render(); buy(N); }, o); m.id = 'itMoreB'; if (!more) m.disabled = true;
    button(598, y, 216, 56, 'OK', 'grey', () => { o.remove(); sfx('tap'); render(); }, o).id = 'itDone';
  };
  if (n >= 2 && window.ItemWin) { st = ItemWin.stage(o); return winShow(L, o, c, st, txt, add, one ? tail : end); }
  o.onclick = end; const beat = () => { if (done || !c.isConnected) return; t++; if (t === 7 || t === 9) c.firstElementChild.style.backgroundPositionX = -224 * (t === 7 ? 4 : 5) + 'px'; if (t === 11) { c.classList.remove('shake'); sfx('boom'); } if (t > 10) c.firstElementChild.style.backgroundPositionX = -224 * Math.min(9, 6 + Math.floor((t - 11) / 2)) + 'px'; if (t > 19) return end(); setTimeout(beat, 90); }; beat();
}

// LEGEND, MYTHIC and CROWN: the chest knocks and its light climbs from rarity to rarity, then every such item gets its own moment, the rarest last. A tap goes one step on
async function winShow(L, o, c, st, txt, add, after) {
  let wake = null, hurry = false; const nap = (ms) => new Promise((r) => { if (hurry) return r(); const id = setTimeout(r, ms); wake = () => { clearTimeout(id); r(); }; }), alive = () => o.isConnected, chest = c.firstElementChild, frame = (f) => { chest.style.backgroundPositionX = -224 * f + 'px'; };
  const wins = L.filter((z) => BY[z.k].rar in SHINE).sort((a, b) => RK.indexOf(BY[a.k].rar) - RK.indexOf(BY[b.k].rar) || X.quality(a) - X.quality(b)), top = BY[wins.at(-1).k].rar, step = [...'LMC'].slice(0, SHINE[top] + 1), wipe = () => [...o.children].forEach((e) => e.classList.contains('winC') || e.remove());
  o.onclick = () => { hurry = true; wake?.(); }; c.style.zIndex = 1;
  await ItemWin.load(); await nap(700);
  for (const [i, q] of step.entries()) { if (!alive()) return; if (hurry) break; st.knock(q); sfx('winKnock' + i); frame(4 + i % 2); c.className = 'knock'; await nap(180); c.className = 'shake'; await nap(780); }
  if (!alive()) return; if (!hurry) { c.className = ''; st.hush(); await nap(420); }
  if (!alive()) return; if (!hurry) { const r0 = BY[wins[0].k].rar; st.open(wins.length > 1 ? r0 : top); sfx('boom'); for (const f of [6, 7, 8, 9]) { frame(f); await nap(80); } }
  for (const [x, z] of wins.entries()) {
    if (!alive()) return; const q = BY[z.k], R = IR[q.rar], last = x === wins.length - 1, lone = L.length === 1, cut = hurry; hurry = false; wake = null;
    if (x || cut) wipe(); if (x && !cut) { st.open(q.rar); await nap(120); }
    if (!cut) { sfx('winRise'); add(`<div class="rise" style="${at(392, 80)}--rc:${R.c}">${art('items', q.i, at(8, 8), 4)}</div>`); await nap(q.rar === 'C' ? 1000 : 760); }
    if (!alive()) return; wipe(); hurry = false; st.win(q.rar); sfx('win' + q.rar);
    const e = add(`<div class="slam" style="${at(392, 80)}width:176px;height:176px">${icon(z.k, 0, 0, 4)}</div>`); add(`<div class="slam word" style="${at(224, -6)}">${ItemWin.word(q.rar)}</div>`);
    const line = (n, y, t, col, k) => { const w = txt(y, t, col, k); w.classList.add('in'); w.style.animationDelay = cut ? '0s' : .45 + n * .16 + 's'; };
    line(0, 302, q.n + ' ' + grade(z), R.c, 'p16'); line(1, 324, SLOTS[q.slot] + ' · ONLY 1 IN ' + Math.round(1000 / R.chance) + ' CHESTS HAS A ' + R.n, '#b8b0dc'); line(2, 348, sg(q.stat) + STATS[q.stat].n + ' ' + plus(X.pct(z.v, z.u, BY[z.k].stat)), '#fff'); line(3, 372, sg(z.t) + STATS[z.t].n + ' ' + plus(X.pct(z.tv, z.u, z.t)), '#fff'); line(4, 400, q.d, '#cfc8ff');
    if (lone) { o.onclick = null; o.style.cursor = 'default'; await nap(cut ? 0 : 1250); if (alive()) after(); return; }
    await nap(700); if (!alive()) return; hurry = false; const go = txt(452, last ? 'TAP TO SEE ALL ' + L.length : 'TAP FOR THE NEXT ONE · ' + (x + 1) + ' OF ' + wins.length, '#ffe08a'); go.classList.add('blink'); await new Promise((r) => { const id = setTimeout(r, 9000); wake = () => { clearTimeout(id); r(); }; }); hurry = false;
  }
  if (alive()) after();
}

/* ---------- INVENTORY: everything in the bag in one window, behind the ITEMS button of the battle ----------
   One tap shows an item, EQUIP asks which hero, SELL opens the market's own price window, THROW AWAY marks one or many.
   The six slots of one hero are in HEROES, under ITEMS (the screen above). */
const SEEN = 'pixeloria.itemsSeen'; let seenId = 0; try { seenId = +localStorage.getItem(SEEN) || 0; } catch {}
const newest = () => items.reduce((a, i) => Math.max(a, i.id), 0);
function viewed() { const n = newest(); if (n !== seenId) { seenId = n; try { localStorage.setItem(SEEN, n); } catch {} } hud(); }
const hud = () => LOOK.tag('itemB', known && newest() > seenId ? 'NEW' : ''); // NEW on the ITEMS button until the bag was looked at
let V = null; // the open window. how: '' = one item, 'wear' = which hero, 'bin' = throwing away (bin = the marked ones, sure = the first of two taps)
const rare = (i) => RK.indexOf(BY[i.k].rar), ORDER = { best: ['BEST FIRST', (a, b) => rare(b) - rare(a) || X.lvl(b) - X.lvl(a) || X.quality(b) - X.quality(a) || b.id - a.id], new: ['NEWEST FIRST', (a, b) => b.id - a.id], worn: ['WORN FIRST', (a, b) => !!b.h - !!a.h || rare(b) - rare(a) || b.id - a.id] };
const mInv = el(`<div id="mInv" class="modal"><div class="mbox pnl ol"><button class="btn x ol">✕</button><div class="top"><div class="mt ol">INVENTORY</div><div class="chip inset" id="ivN"></div><button class="btn ol" id="ivUp" title="A bigger BACKPACK">+</button><button class="btn ol" id="ivSort"></button></div><div class="bd"><div class="nv" id="ivF"></div><div class="inset" id="ivG"></div><div class="inset" id="ivD"></div></div><div class="ft"><div class="chip inset" id="ivS"></div><div class="chip inset" id="ivM"></div><div class="chip inset act" id="ivA"></div></div></div></div>`);
$('mStage').after(mInv); mInv.innerHTML = ic(mInv.innerHTML); mInv.querySelector('.x').onclick = () => { if (busy) return; sfx('tap'); shutInv(); };
function openInv() { if (V || box) return; V = { slot: 'all', sort: 'best', pick: 0, how: '', bin: new Set(), sure: false, top: 0 }; inspClose(); sfx('tap'); mInv.classList.add('show'); drawInv(); viewed(); refresh(true); SH.refresh(); if (!heads) load().then(() => { heads = true; drawInv(); }); }
let heads = false;
function shutInv() { if (!V) return; V = null; mInv.classList.remove('show'); $('ivG').innerHTML = $('ivD').innerHTML = ''; }
const doInv = (f) => () => { if (busy || !V) return; V.sure = false; f(); sfx('tap'); drawInv(); };
function drawInv() {
  if (!V) return; const at0 = [V.slot, V.sort].join(), g = $('ivG'), top = V.key === at0 ? g.scrollTop : 0; V.key = at0;
  for (const id of V.bin) if (!items.some((i) => i.id === id && canBin(i))) V.bin.delete(id);
  $('ivN').innerHTML = sg('bag') + `BAG <b style="color:${items.length >= cap() ? '#ff9aa8' : '#ffd84a'}">${known ? items.length : '...'}</b>/${cap()}`; { const u = $('ivUp'); u.style.display = canPack() ? '' : 'none'; u.onclick = doInv(() => { V.how = V.how === 'pack' ? '' : 'pack'; V.bin.clear(); }); }
  $('ivSort').textContent = 'SORT: ' + ORDER[V.sort][0] + ' ▼'; $('ivSort').onclick = doInv(() => { const k = Object.keys(ORDER); V.sort = k[(k.indexOf(V.sort) + 1) % k.length]; });
  const nv = $('ivF'); nv.innerHTML = ''; for (const s of ['all', ...SLOT]) { const b = el(`<button class="btn ol${V.slot === s ? ' on' : ''}" data-s="${s}">${sg(s, 'margin:0')}<span>${s === 'all' ? 'ALL' : SLOTS[s]}</span><em>${s === 'all' ? items.length : items.filter((i) => BY[i.k].slot === s).length}</em></button>`); b.onclick = doInv(() => { V.slot = s; }); nv.append(b); }
  const L = items.filter((i) => V.slot === 'all' || BY[i.k].slot === V.slot).sort(ORDER[V.sort][1]); if (V.how !== 'bin' && V.how !== 'pack' && !L.some((i) => i.id === V.pick)) { V.pick = L[0]?.id || 0; V.how = ''; }
  g.innerHTML = ''; if (!L.length) { const none = mode() === 'out' && !known ? (WALLET ? 'NOT CONNECTED.' : 'SIGN IN TO SEE YOUR ITEMS.') : !known ? 'LOADING...' : items.length ? 'NOTHING OF THIS KIND YET.' : ''; g.append(el(`<div class="none">${none || 'YOUR BAG IS EMPTY.<br>ITEMS COME OUT OF THE ARENA CHEST.'}</div>`)); if (!none) { const b = el(`<button class="btn ol">${sg('chest')}TO THE CHEST</button>`); b.onclick = () => open('chest'); g.firstChild.append(el('<br>'), b); } }
  for (const i of L) { const bins = V.how === 'bin', no = bins && !canBin(i), c = el(`<div class="c${no ? ' no' : ''}" title="${nm(i)}">${iconOf(i, 0, 0)}${!bins && V.how !== 'pack' && V.pick === i.id ? art('tile', 6, at(0, 0)) : ''}${i.p ? art('sign', 16, at(8, 6)) : ''}${i.t ? grade(i) : ''}${V.bin.has(i.id) ? '<div class="bye">' + art('sign', SIGN.indexOf('trash'), '', 3) + '</div>' : ''}</div>`); c.dataset.id = i.id;
    if (i.h) { const f = document.createElement('canvas'); f.className = 'who'; portrait(i.h, f); c.append(f); }
    c.onclick = () => { if (busy) return; if (no) { sfx('no'); return toast(BY[i.k].one ? NO.one : i.h ? HEROES[i.h].name + ' wears this one' : 'Take it out of the market first'); } doInv(() => { if (bins) V.bin.has(i.id) ? V.bin.delete(i.id) : V.bin.add(i.id); else { V.pick = i.id; V.how = ''; } })(); }; g.append(c); }
  g.scrollTop = top; side(L); foot();
}
// the BACKPACK: paid once with MAGIC FIRE, it stays bigger for good. Signed in, the server takes the price (bag_upgrade in supabase/backpack.sql) and the size counts once a save has paid it
const canPack = () => packLv !== null && known && mode() !== 'out' && packLv < X.BAG_UP.cost.length;
function packSide(add, b, ac, d) {
  const lv = packLv || 0, U = X.BAG_UP, c = U.cost[lv], end = c === undefined; add('<div class="h16">BACKPACK</div>'); add(`<div class="pk">${art('pack', lv, at(0, 0))}</div>`);
  add('<div class="pips">' + U.cost.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('') + '</div>');
  if (end) { add('<div class="l" style="color:#ffd84a">THE BIGGEST THERE IS</div>'); add(`<div class="l">ROOM FOR <b style="font-weight:400;color:#7dff8a">${cap()}</b> ITEMS</div>`); }
  else { add(`<div class="l">ROOM FOR ${cap()} ITEMS</div>`); add(`<div class="l" style="color:#7dff8a">NEXT: ${cap() + U.step} ITEMS</div>`); add('<div class="w" style="margin-top:6px">PAID ONCE. IT STAYS BIGGER FOR GOOD.</div>'); add(`<div class="w">${G.FEE}</div>`); add(`<div class="l">${sg('token')}<span style="color:${ecoBal() < c ? '#ff9aa8' : '#ffd84a'}">${num(c)}</span></div>`);
    b(busy ? 'ONE MOMENT...' : V.sure ? 'SURE? TAP AGAIN' : 'MAKE IT BIGGER', V.sure ? '#c8862a' : '#2f9a5a', () => { if (ecoBal() < c) { sfx('no'); return toast('Not enough ⚡ MAGIC FIRE (' + num(c) + ')'); } if (!V.sure) { V.sure = true; sfx('tap'); return drawInv(); } V.sure = false; packUp(lv + 1, c); }, 'ivPackGo'); }
  b(end ? 'OK' : 'BACK', '#565070', doInv(() => { V.how = ''; }), 'ivPackNo'); d.append(ac);
}
async function packUp(lv, c) {
  if (busy || !canPack() || lv !== packLv + 1) return; let why = '';
  if (mode() === 'local') { if (!ecoSpend(c)) return; loc.bag = lv; take(loc); saveGame(); }
  else {
    busy = true; drawInv(); let r = null;
    try { // paid like a chest: the server counts on the newest save, and the size counts when a save shows the price as paid
      r = await G.withFee(async () => { let a; for (let k = 0; k < 2; k++) { saveGame(); await cloudSettle(); if (mode() !== 'server') throw new Error('the connection was lost'); a = await PXCloud.bagUpgrade(lv); if (a.no !== 'pending') break; takeRolls(a.pending); } return a; }, 'game');
      if (r.ok) { for (const q of r.pending) takeRoll(q, true); saveGame(); await cloudSettle(); } else if (r.no !== 'have') why = r.why || { poor: 'Not enough ⚡ MAGIC FIRE', pending: NO.pending }[r.no] || 'The server said no';
      if (!why) { take(await PXCloud.itemsState()); if (packLv < lv) why = 'One moment, the payment is on its way'; }
    } catch (e) { console.warn('backpack', e); why = '☁️ The server did not answer. If the backpack was paid, it is bigger soon'; refresh(true); }
    busy = false;
  }
  drawInv(); if (why) { sfx('no'); return toast(why); } sfx('star'); toast('🎒 Your BACKPACK holds ' + cap() + ' items now');
}
// the right side: the item, the heroes to choose from, or the marked ones
function side(L) {
  const d = $('ivD'), i = items.find((q) => q.id === V.pick); d.innerHTML = ''; const add = (h) => { const e = el(h); d.append(e); return e; }, ac = el('<div class="ac"></div>');
  const b = (t, col, fn, id, half) => { const e = el(`<button class="btn ol${half ? ' half' : ''}" id="${id}" style="background:${col}">${t}</button>`); e.onclick = fn; if (busy) e.disabled = true; ac.append(e); return e; };
  if (V.how === 'pack') return packSide(add, b, ac, d);
  if (V.how === 'bin') {
    const M = items.filter((q) => V.bin.has(q.id)), n = M.length, good = M.filter((q) => BY[q.k].rar in SHINE).length;
    add('<div class="h16">THROW AWAY</div>'); add('<div class="w">TAP THE ITEMS YOU DO NOT NEED. THEY ARE GONE FOR GOOD.</div>'); add(`<div class="w" style="color:#9fe7ff">EACH ONE HAS A ${X.TRASH * 100}% CHANCE TO LEAVE ${lucky}</div>`);
    add(`<div class="l" style="margin-top:6px;color:${n ? '#fff' : '#8f88c0'}">${n ? n + (n > 1 ? ' ITEMS MARKED' : ' ITEM MARKED') : 'NOTHING MARKED YET'}</div>`); if (good) add(`<div class="l" style="color:#ff9aa8">${good} OF THEM LEGEND OR BETTER!</div>`);
    for (const r of ['R', 'E']) { const K = L.filter((q) => BY[q.k].rar === r && canBin(q) && !q.u).slice(0, X.BAG), on = K.length && K.every((q) => V.bin.has(q.id)), e = b((on ? 'NO ' : 'ALL ') + IR[r].n, on ? '#c8862a' : '#565070', doInv(() => K.forEach((q) => (on ? V.bin.delete(q.id) : V.bin.add(q.id)))), 'ivAll' + r, 1); if (!K.length) e.disabled = true; } LOOK.snug(ac.children);
    const go = b(busy ? G.note || 'ONE MOMENT...' : V.sure ? 'SURE? TAP AGAIN' : 'THROW AWAY' + (n ? ' ' + n : ''), n ? '#c8324e' : '#565070', async () => { if (!V.sure) { V.sure = true; sfx('tap'); return drawInv(); } V.sure = false; await trash(M); if (V && !M.some((q) => items.includes(q))) { V.how = ''; drawInv(); } }, 'ivBinGo'); if (!n) go.disabled = true;
    b('KEEP THEM', '#4a3fa6', doInv(() => { V.how = ''; V.bin.clear(); }), 'ivBinNo'); d.append(ac); return;
  }
  if (!i) { add(`<div class="w" style="margin-top:160px;color:#8f88c0">${known ? 'NO ITEM CHOSEN' : ''}</div>`); if (window.Forge && known) { const c = el(`<button class="btn ol" id="ivForge" style="width:100%;height:48px;margin-top:16px;background:#b8461e">${Forge.sign()}THE FORGE</button>`); c.onclick = () => open('forge'); d.append(c); } return; }
  const q = BY[i.k], R = IR[q.rar];
  if (V.how === 'wear') {
    add('<div class="h16">WHO WEARS IT?</div>'); add(`<div class="l" style="color:${R.c};margin-bottom:6px">${q.n}</div>`); const hs = add('<div class="hs"></div>');
    for (const k of heroes()) { const w = wears(k, q.slot), bad = [q.stat, i.t].find((s) => !fits(s, k)), e = el(`<div class="${i.h === k ? 'me' : bad ? 'off' : ''}" data-h="${k}" style="--rc:${RAR[HEROES[k].rar].c}" title="${HEROES[k].name}${bad ? ': no ' + bad + ' hero, part of it does nothing' : ''}"><canvas></canvas>${w && w !== i ? `<div class="has">${icon(w.k, 0, 0, 1)}</div>` : ''}</div>`); portrait(k, e.querySelector('canvas')); e.onclick = () => { if (busy) return; V.how = ''; if (i.h === k) { sfx('tap'); return drawInv(); } wear(i, k); }; hs.append(e); }
    b('BACK', '#565070', doInv(() => { V.how = ''; }), 'ivBack'); d.append(ac); return;
  }
  add(`<div class="big">${iconOf(i, 0, 0, 3)}</div>`); add(`<div class="l" style="color:${R.c}">${nm(i)}</div>`); add(`<div class="l" style="color:#b8b0dc">${q.one ? 'THE ONLY ONE' : R.n === SLOTS[q.slot] ? 'RAREST' : R.n} · ${SLOTS[q.slot]}</div>`);
  add(`<div class="l">${sg(q.stat) + STATS[q.stat].n} ${plus(X.pct(i.v, i.u, BY[i.k].stat))}</div>`); add(q.one ? `<div class="l" style="color:#ffd84a;letter-spacing:-1px">${climbs(q)}</div>` : `<div class="l">${sg(i.t) + STATS[i.t].n} ${plus(X.pct(i.tv, i.u, i.t))}</div>`); add(q.one ? '<div class="w" style="color:#cfc8ff">' + q.d + '</div>' : `<div class="l" style="color:#b8b0dc">GRADE ${grade(i)} · ${X.quality(i)}%</div>`);
  if (mode() === 'out' || !known) { b(WALLET ? 'NOT CONNECTED' : 'SIGN IN FIRST', '#565070', null, 'ivOff').disabled = true; d.append(ac); return; }
  if (i.w) { b('ON ITS WAY', '#565070', null, 'ivOff').disabled = true; d.append(ac); return; } // paid, and waiting for the next save
  if (i.p) { add(`<div class="l" style="margin-top:8px;color:#ffd84a">FOR SALE: ${sg('token') + price(i.p)}</div>`); b('TAKE IT BACK', '#7d4fe6', () => offer(i, null), 'ivTake'); d.append(ac); return; }
  if (i.h) { b('TAKE OFF', '#7d4fe6', () => wear(i, null), 'ivOffB', 1); b('MOVE', '#2f9a5a', doInv(() => { V.how = 'wear'; }), 'ivWear', 1); LOOK.snug(ac.children); } else b('EQUIP', '#2f9a5a', doInv(() => { V.how = 'wear'; }), 'ivWear');
  if (q.one) { add('<div class="w" style="margin-top:6px;color:#ffd84a">IT STAYS WITH YOU FOR GOOD</div>'); d.append(ac); return; }
  if (window.Forge) b(Forge.sign() + 'FORGE', '#b8461e', () => { const id = i.id; open('forge', i.h, id); }, 'ivForge');
  b('SELL', '#1f9e8a', () => { $('mMkB').classList.add('its'); sheet(i, 'sell'); }, 'ivSell', !!window.Forge);
  b(window.Forge ? 'TRASH' : 'THROW AWAY', '#565070', () => { if (!canBin(i)) { sfx('no'); return toast(noBin(i)); } doInv(() => { V.how = 'bin'; V.bin = new Set([i.id]); })(); }, 'ivBin', !!window.Forge); d.append(ac);
}
// the line at the bottom: Shards, Medals, and the boosts that run now
function foot() {
  if (!V) return; $('ivS').innerHTML = sg('shard') + `SHARDS <b>${num(S.shard)}</b>`; $('ivM').innerHTML = medal() + `MEDALS <b>${SH.known ? num(SH.st.medals) : '...'}</b>`;
  const T = (ms) => leftStr(ms).replace(/^(\d+[dh]).*/, '$1').toUpperCase(), run = (premOn() ? [['PREMIUM', S.eco.premUntil]] : [['x2 SPEED', untilOf('speed')], ['AUTO', untilOf('auto')], ['BLESSING', untilOf('bless')]]).concat([['OFFLINE FARM', S.eco.farmUntil || 0]]).filter((q) => q[1] > Date.now());
  const h = run.length ? run.map(([n, u]) => `${n} <b>${T(u - Date.now())}</b>`).join(' &nbsp;') : 'NO BOOSTS ON', a = $('ivA'); if (a.__h === h && a.innerHTML) return; a.__h = h; a.innerHTML = h; a.style.letterSpacing = ''; for (let n = 1; n < 4 && a.scrollWidth > a.clientWidth; n++) a.style.letterSpacing = -n + 'px';
}
setInterval(foot, 1000);

/* ---------- wearing and offering ---------- */
const paint = () => { if (box && !$('itGot')) render(); if (shopOn()) drawShop(true); drawInv(); }, tellU = (s) => (box && !shopOn() ? say : toast)(s);
const NO = { one: 'There is only one RICE CROWN: it can not be sold, upgraded or thrown away', fee: 'The SOL fee is missing, try again', gone: 'This item is not yours any more', waiting: 'The payment for this item is on its way', listed: 'Take it out of the market first', hero: 'You need this hero first', price: 'This price is not allowed', name: 'Pick a username first', full: '20 items for sale is the most', sold: 'Too late: somebody was faster', own: 'This is your own item', changed: 'The price has changed', poor: 'Not enough withdrawable ⚡ MAGIC FIRE: the market takes only what you earned by playing, deposited or got from sales', new: 'Trading opens after 1 hour of play', closed: 'The market is closed for this account', pending: 'One moment, try again' };
async function tell(f) {
  busy = true; ask = false; selling = 0; paint(); let r = null, why = '';
  try { if (mode() !== 'server') throw new Error('the connection was lost'); r = await f(); take(r); if (!r.ok) why = r.why || NO[r.no] || 'The server said no'; } catch (e) { console.warn('items', e); why = '☁️ The server did not answer, try again'; refresh(true); }
  busy = false; paint(); if (why) sfx('no'), tellU(why); return !!r?.ok;
}
async function wear(i, k) {
  if (busy) return; if (mode() === 'local') { if (k) { const w = wears(k, BY[i.k].slot); if (w) delete w.h; i.h = k; } else delete i.h; take(loc); render(); }
  else if (!(await tell(async () => { let r = await PXCloud.itemWear(i.id, k); if (r.no === 'hero') { saveGame(); await cloudSettle(); r = await PXCloud.itemWear(i.id, k); } return r; }))) return; // a hero just summoned is not in the server's save yet
  sfx(k ? 'star' : 'tap');
}
// AUTO EQUIP. How much an item is worth to a hero: its bonuses measured against the best there are, so a rarer item nearly always wins.
// A skill bonus of another element is worth nothing, healing counts half for a hero who does not heal
const TOP = (s) => STATS[s].v.C[1], USE = { hp: .9, mana: .9, shard: .8 };
const worth = (i, k) => [[BY[i.k].stat, i.v], [i.t, i.tv]].reduce((a, [s, v]) => a + (fits(s, k) ? v / TOP(s) * (s === 'heal' ? (HEROES[k].heal ? 1 : .5) : USE[s] || 1) : 0), 0) * X.boost(i.u);
// the best way to share out the items of every slot among these heroes: [item, hero], only what has to change.
// Items for sale or on their way are left alone, and so is what heroes outside the list wear
function best(H) {
  const out = []; for (const s of SLOT) {
    let T = new Map([[0, [0, []]]]); // which heroes have one already -> the best total so far
    for (const i of items) { if (BY[i.k].slot !== s || i.p || i.w || (i.h && !H.includes(i.h))) continue; const N = new Map(T);
      for (const [m, [v, L]] of T) H.forEach((k, n) => { const w = worth(i, k); if (m >> n & 1 || w <= 0) return; const t = v + w + (i.h === k ? .001 : 0), q = m | 1 << n; if (!(N.get(q)?.[0] >= t)) N.set(q, [t, [...L, [i, k]]]); }); T = N; }
    out.push(...[...T.values()].reduce((a, b) => (b[0] > a[0] ? b : a))[1].filter(([i, k]) => i.h !== k));
  } return out;
}
async function auto(H) {
  if (busy || !H.length) return; const L = best(H); pick = null; bin = null; ask = false; selling = 0;
  if (!L.length) { sfx('tap'); render(); return say(H.length > 1 ? 'Your team already wears the best you have' : HEROES[H[0]].name + ' already wears the best free items'); }
  if (mode() === 'local') { for (const [i, k] of L) { const w = wears(k, BY[i.k].slot); if (w) delete w.h; i.h = k; } take(loc); render(); }
  else if (!(await tell(async () => { let r = null; for (const [i, k] of L) { r = await PXCloud.itemWear(i.id, k); if (r.no === 'hero') { saveGame(); await cloudSettle(); r = await PXCloud.itemWear(i.id, k); } if (!r.ok) break; } return r; }))) return;
  sfx('star'); say('AUTO EQUIP: ' + L.length + (L.length > 1 ? ' items' : ' item') + ' put on');
}
async function offer(i, p) {
  if (busy) return; if (mode() === 'local') { if (p) { i.p = p; i.at = Date.now(); delete i.h; } else { delete i.p; delete i.at; } selling = 0; take(loc); paint(); } else if (!(await tell(() => G.withFee(() => PXCloud.itemSell(i.id, p))))) return false;
  sfx(p ? 'coin' : 'tap'); tellU(p ? '🏪 FOR SALE: ' + BY[i.k].n + ' for ⚡' + price(p) : BY[i.k].n + ' is back in your bag'); market(true); return true;
}

/* ---------- MARKET: the stalls of the MARKETPLACE (#mMkt, #mMkB in index.html), full of items ---------- */
const G = window.PxGoods, Q = { tab: 'HOT', sell: 'HEROES', list: [], shown: 0, mode: 'buy', grid: null, el: null, sel: null, smode: '', price: 0 }, shopOn = () => $('mMkt').classList.contains('show') && $('mMkt').classList.contains('its');
const usual = (i) => (i.u ? STEPS.find((v) => v >= X.fair(i)) || STEPS.at(-1) : IR[BY[i.k].rar].fair), off = (i) => Math.round((1 - i.p / usual(i)) * 100), forSale = () => shop.filter((i) => !i.me), mineFor = () => items.filter((i) => i.p), free = () => items.filter((i) => !i.p && !i.w && !BY[i.k].one);
const SORT = { new: ['NEWEST', () => 0], low: ['CHEAPEST', (a, b) => a.p - b.p], deal: ['BEST DEAL', (a, b) => a.p / usual(a) - b.p / usual(b)], best: ['RAREST', (a, b) => RK.indexOf(BY[b.k].rar) - RK.indexOf(BY[a.k].rar) || a.p - b.p] };
function openShop(tab) {
  shutInv(); if (tab) Q.tab = tab; const m = $('mMkt'); m.classList.add('its'); $('mMkB').classList.add('its');
  inspClose(); m.classList.add('show'); sfx('coin'); if (mode() === 'local') stock(), G.stock(); drawShop(); mkAnim(); refresh(); market(true);
}
new MutationObserver(() => { const on = shopOn(); if (document.body.classList.contains('itMk') === on) return; document.body.classList.toggle('itMk', on); if (!on) { shut(); if (box) render(); } }).observe($('mMkt'), { attributes: true, attributeFilter: ['class'] });
setInterval(() => { if (shopOn() && !document.hidden && !busy) market(Date.now() - shopAt > 20000); }, 4000);
// one thing on a stall. how: buy · sell (yours, in the bag) · mine (yours, on sale)
function stall(i, how) {
  if (i.g) return G.card(i, how); // a hero or Shards (goods.js)
  const q = BY[i.k], R = IR[q.rar], c = el(`<div class="mc r-${q.rar}"></div>`), o = off(i), n = how === 'buy' ? items.filter((z) => z.k === i.k).length : 0, poor = how === 'buy' && mkFree() < i.p; c.dataset.id = i.id;
  const tagS = how === 'buy' ? (o >= 10 ? `<div class="mcTag deal ol">-${o}%</div>` : '') + (n ? `<div class="mcOwn ol">HAVE ${n}</div>` : '') : how === 'mine' ? '<div class="mcTag mine ol">ON SALE</div>' : i.h ? `<div class="mcOwn up ol">${HEROES[i.h].name}</div>` : '';
  const chip = (s, v) => `<b>${sg(s)}+${v}%</b>`;
  c.innerHTML = `<div class="mcArt"><div class="itA">${item(i.k, 0, 0)}${tag(i, at(-20, 42))}</div>${tagS}<div class="mcTime ol">${grade(i)} ${X.quality(i)}%</div><div class="mcNft">${sg(q.slot, 'margin:0')}</div></div><div class="mcNm ol" style="color:${R.c}">${nm(i)}</div><div class="mcSt ol">${chip(q.stat, X.pct(i.v, i.u, BY[i.k].stat))}${chip(i.t, X.pct(i.tv, i.u, i.t))}</div>`
    + `<div class="mcSl ol">${how === 'buy' ? 'BY ' + i.who : how === 'sell' ? 'SUGGESTED PRICE' : 'YOU GET ' + price(i.p * (1 - X.FEE))}</div><div class="mcPr ol">${how === 'buy' && o >= 10 ? '<s>' + mkK(usual(i)) + '</s>' : ''}<b>${ic('⚡')}${mkK(how === 'sell' ? usual(i) : i.p)}</b></div>`
    + (how === 'buy' ? (poor ? `<button class="btn ol mcBuy dim">NEED ${ic('⚡')}${mkK(i.p - mkFree())}</button>` : `<button class="btn ol mcBuy can${o >= 10 ? ' deal' : ''}">${ic('🛒')} BUY</button>`) : how === 'sell' ? `<button class="btn ol mcBuy sl">${ic('🪙')} SELL</button>` : '<button class="btn ol mcBuy cx">TAKE BACK</button>');
  c.onclick = () => { if (!busy) sheet(i, how); }; return c;
}
const pop = (c, n) => { c.classList.add('pop'); c.style.animationDelay = n * .045 + 's'; c.addEventListener('animationend', (e) => { if (e.target !== c) return; c.classList.remove('pop'); c.style.animationDelay = ''; }); return c; };
const sec = (a, b = '') => Q.el.insertAdjacentHTML('beforeend', `<div class="mkSec ol">${ic(a)} <small>${b}</small></div>`);
const mix = (a, b) => { const o = []; for (let n = 0; n < Math.max(a.length, b.length); n++) { if (a[n]) o.push(a[n]); if (b[n]) o.push(b[n]); } return o; }; // one of these, one of those
function strip(L) { const s = el('<div class="mkHot"></div>'); L.forEach((i, n) => s.append(Q.quiet ? stall(i, 'buy') : pop(stall(i, 'buy'), n))); Q.el.append(s);
  s.onwheel = (e) => { const max = s.scrollWidth - s.clientWidth; if (max <= 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY) || (e.deltaY < 0 && s.scrollLeft <= 0) || (e.deltaY > 0 && s.scrollLeft >= max - 1)) return; s.scrollLeft += e.deltaY; e.preventDefault(); }; } // the wheel scrolls the row sideways
// nine at a time, more as you scroll down
function grid2(L, how, none) { const g = el('<div class="mkGrid"></div>'); Q.el.append(g); Object.assign(Q, { list: L, mode: how, shown: 0, grid: g, none }); more(); }
function more() {
  const g = Q.grid; if (!g) return; g.querySelectorAll('.mkMore,.mkEmpty').forEach((x) => x.remove()); Q.list.slice(Q.shown, Q.shown + 9).forEach((i, n) => g.append(Q.quiet ? stall(i, Q.mode) : pop(stall(i, Q.mode), n))); Q.shown = Math.min(Q.list.length, Q.shown + 9);
  g.insertAdjacentHTML('beforeend', !Q.list.length ? `<div class="mkEmpty ol">${Q.none}</div>` : Q.mode !== 'buy' ? '' : `<div class="mkMore ol">${Q.shown < Q.list.length ? '<i></i> FINDING MORE STALLS...' : ic("✦ THAT'S EVERY ITEM FOR NOW ✦")}</div>`);
}
function drawShop(quiet) {
  if (!shopOn()) return; const old = quiet && Q.drawn === Q.tab ? $('mkScroll')?.scrollTop || 0 : 0, rows = quiet ? [...document.querySelectorAll('#mkScroll .mkHot')].map((s) => s.scrollLeft) : [], want = quiet ? Q.shown : 0, all = forSale(), deals = all.filter((i) => off(i) >= 10).sort(SORT.deal[1]); Q.drawn = Q.tab; Q.quiet = quiet; Q.grid = null;
  putBal($('mkBal'), true); shopNav($('mkNav'), 'MARKET', () => !busy); const fee = document.querySelector('#mMkt .mkFee'); if (fee && !fee.textContent) fee.textContent = 'BUY ' + G.SOLFEE.buy + ' SOL · SELL ' + G.SOLFEE.sell + ' SOL + 10%'; // the MARKET has its own button now, no shop menu beside it
  const tabs = $('mkTabs'); tabs.innerHTML = ''; for (const [k, n] of [['HOT', 'DEALS'], ['HEROES', 'HEROES'], ['SHARDS', 'SHARDS'], ['ALL', 'ITEMS'], ['SELL', 'SELL'], ['MINE', 'MY SALES'], ['STATS', 'STATS']]) { const b = el(`<button class="btn ol${k === 'SELL' ? ' sell' : ''}${Q.tab === k ? ' on' : ''}" data-n="${k}">${n}</button>`); b.onclick = () => { if (busy) return; Q.tab = k; sfx('tap'); drawShop(); }; tabs.append(b); } LOOK.snug(tabs.children);
  const btn = (a, v, on, h, css = '') => `<button class="btn ol${on ? ' on' : ''}${a === 'sl' ? ' ic1' : ''}" data-${a}="${v}" style="${css}">${h}</button>`, body = $('mkBody');
  body.innerHTML = (Q.tab === 'HOT' ? `<div class="mkBar"><span class="ol">${ic('🔥')} THE BEST PRICES ON THE BOARD RIGHT NOW</span></div>` : Q.tab === 'ALL' ? '<div class="mkBar">' + btn('rr', 'all', rar === 'all', 'ALL') + RK.map((r) => btn('rr', r, rar === r, IR[r].n, 'color:' + IR[r].c)).join('') + '</div><div class="mkBar">' + ['all', ...SLOT].map((s) => btn('sl', s, slot === s, sg(s))).join('') + '<span class="gap"></span>' + btn('so', 1, 0, 'SORT: ' + SORT[sort][0] + ' ▼', 'background:#3a3480') + '</div>'
    : Q.tab === 'HEROES' || Q.tab === 'SHARDS' ? `<div class="mkBar">${G.bar(Q.tab)}</div>`
    : Q.tab === 'SELL' ? '<div class="mkBar"><span class="ol">WHAT DO YOU SELL?</span>' + [['HEROES', ic('⚔') + ' HEROES'], ['SHARDS', ic('🔷') + ' SHARDS'], ['ITEMS', sg('bag') + 'ITEMS']].map(([k, n]) => btn('se', k, Q.sell === k, n)).join('') + '</div>'
    : Q.tab === 'STATS' ? `<div class="mkBar"><span class="ol">${ic('📊')} EVERY SALE IN THE MARKET, FOR EVERYONE TO SEE</span></div>`
    : '<div class="mkBar"><span class="ol">TAKE THEM BACK ANY TIME, NO FEE</span></div>') + '<div class="mkScroll" id="mkScroll"></div>';
  body.querySelectorAll('[data-rr]').forEach((b) => (b.onclick = () => { rar = b.dataset.rr; sfx('tap'); drawShop(); })); body.querySelectorAll('[data-sl]').forEach((b) => (b.onclick = () => { slot = b.dataset.sl; sfx('tap'); drawShop(); })); body.querySelectorAll('[data-so]').forEach((b) => (b.onclick = () => { const k = Object.keys(SORT); sort = k[(k.indexOf(sort) + 1) % k.length]; sfx('tap'); drawShop(); }));
  G.wire(body); body.querySelectorAll('[data-se]').forEach((b) => (b.onclick = () => { Q.sell = b.dataset.se; sfx('tap'); drawShop(); }));
  const e = (Q.el = $('mkScroll')); e.onscroll = () => { if (Q.grid && Q.shown < Q.list.length && !Q.wait && e.scrollTop + e.clientHeight > e.scrollHeight - 180) { Q.wait = 1; setTimeout(() => { Q.wait = 0; if (Q.el === e) { Q.quiet = false; more(); } }, 260); } };
  const none = mode() === 'out' ? (WALLET ? 'NOT CONNECTED.' : 'SIGN IN TO SEE THE MARKET.') : !knownShop ? 'LOADING...' : all.length ? 'NOTHING LIKE THIS FOR SALE NOW.' : 'THE STALLS ARE EMPTY RIGHT NOW.<br>BE THE FIRST: OPEN SELL!';
  const bare = mode() === 'out' ? none : !G.known ? 'LOADING...' : 'NONE FOR SALE RIGHT NOW.<br>BE THE FIRST: OPEN SELL!';
  if (Q.tab === 'HOT') { const top = all.filter((i) => BY[i.k].rar in SHINE).sort(SORT.best[1]).slice(0, 10); const gd = G.deals().slice(0, 10), gt = G.heroes().filter((L) => 'LM'.includes(HEROES[L.k].rar)).sort((a, b) => b.avg - a.avg).slice(0, 10);
    if (gd.length) { sec('🔥 HEROES & SHARDS', 'BELOW THE SUGGESTED PRICE · SCROLL SIDEWAYS ▶'); strip(gd); } if (deals.length) { sec('🔥 ITEMS', 'BELOW THE SUGGESTED PRICE · SCROLL SIDEWAYS ▶'); strip(deals.slice(0, 10)); } if (gt.length) { sec('💎 LEGENDARY & MYTHIC HEROES', ''); strip(gt); } if (top.length) { sec('💎 CROWNS, MYTHIC & LEGEND', 'THE RAREST ITEMS'); strip(top); } sec('✨ JUST LISTED'); grid2(mix([...G.heroes(), ...G.shards()].sort((a, b) => b.at - a.at), all), 'buy', none); }
  else if (Q.tab === 'ALL') grid2(all.filter((i) => (slot === 'all' || BY[i.k].slot === slot) && (rar === 'all' || BY[i.k].rar === rar)).sort(SORT[sort][1]), 'buy', none);
  else if (Q.tab === 'HEROES' || Q.tab === 'SHARDS') grid2(G.list(Q.tab), 'buy', bare);
  else if (Q.tab === 'SELL' && Q.sell !== 'ITEMS') { sec(Q.sell === 'HEROES' ? '⚔ SELL A HERO' : '🔷 SELL SHARDS', Q.sell === 'HEROES' ? 'THE HERO OR A DUPLICATE' : ''); grid2(G.toSell(Q.sell), 'sell', none); }
  else if (Q.tab === 'STATS') { if (window.MkStats) MkStats.draw(e); else e.innerHTML = '<div class="ssEmpty ol">LOADING...</div>'; }
  else if (Q.tab === 'SELL') grid2(free().sort((a, b) => !!a.h - !!b.h || RK.indexOf(BY[b.k].rar) - RK.indexOf(BY[a.k].rar) || X.quality(b) - X.quality(a)), 'sell', !known ? none : 'YOU HAVE NO ITEMS TO SELL.<br>THEY COME OUT OF THE ARENA CHEST.');
  else { sec('📊 ON SALE', G.mine.length + mineFor().length || ''); grid2([...G.mine, ...mineFor()], 'mine', 'NOTHING ON SALE YET.<br>GO TO SELL!'); sec('📅 HISTORY'); e.insertAdjacentHTML('beforeend', G.hist.length + hist.length ? G.history() + hist.map((h) => `<div class="mkHist ol"><span>${h.sold ? '<span class="g">SOLD</span>' : 'BOUGHT'} <span style="color:${IR[BY[h.k].rar].c}">${BY[h.k].n}</span> ${h.sold ? 'to' : 'from'} ${h.who}</span><span class="${h.sold ? 'g' : 'r'}">${!h.paid ? 'ON ITS WAY' : (h.sold ? '+' : '-') + ic('⚡') + fmtT(h.p)}</span></div>`).join('') : '<div class="mkEmpty ol">No trades yet.</div>'); }
  while (Q.grid && Q.shown < Math.min(want, Q.list.length)) more(); if (old) e.scrollTop = old; rows.forEach((x, n) => { const s = e.querySelectorAll('.mkHot')[n]; if (s) s.scrollLeft = x; }); Q.quiet = false;
}
// the window to buy, sell or take back one thing
const shut = () => { Q.sel = null; G.shut(); if ($('mMkB').classList.contains('its')) $('mMkB').classList.remove('show'); };
function sheet(i, how) { G.shut(); Q.sel = i; Q.smode = how; Q.price = usual(i); sfx('tap'); MK.sel = null; drawSheet(); $('mMkB').classList.add('show'); }
function drawSheet() {
  const i = Q.sel, how = Q.smode; if (!i) return; const q = BY[i.k], R = IR[q.rar], row = (a, b, c = '') => `<div class="mkRow ol"><span>${a}</span><b class="${c}">${b}</b></div>`, use = (s) => (STATS[s].el && !S.team.some((k) => fits(s, k)) ? ' <span class="r">· NO ' + s.toUpperCase() + ' HERO</span>' : '');
  let h = `<div class="mt" style="text-align:left;margin-bottom:8px">${how === 'buy' ? ic('🛒') + ' BUY' : how === 'sell' ? ic('🪙') + ' SELL' : 'YOUR ITEM ON SALE'}</div><div class="mkSheet"><div class="mkPrev r-${q.rar}"${q.rar === 'C' ? '' : ` style="border-image-source:url(sprites/ui/f-mcard-${q.rar}.png)"`}><div class="mcArt" style="position:absolute;inset:-8px;margin:0;height:auto;box-shadow:none">${item(i.k, 14, 4, 4)}${tag(i, at(16, 160))}</div></div><div class="mkInfo"><h3 class="ol" style="color:${R.c}">${nm(i)}</h3><div class="sub" style="margin:0 0 6px">${q.d}</div>`
    + row(STATS[q.stat].n, `<span class="g">+${X.pct(i.v, i.u, BY[i.k].stat)}%</span>` + use(q.stat)) + row(STATS[i.t].n, `<span class="g">+${X.pct(i.tv, i.u, i.t)}%</span>` + use(i.t)) + row('RARITY', `<span style="color:${R.c}">${R.n}</span>${R.n === SLOTS[q.slot] ? '' : ' · ' + SLOTS[q.slot]}`) + row('GRADE', grade(i) + ' · ' + X.quality(i) + '%') + (how === 'buy' ? row('SELLER', i.who) : i.h ? row('WORN BY', HEROES[i.h].name, 'r') : '') + '</div></div>';
  let goB = ''; const off2 = mode() === 'out' || !known;
  if (how === 'buy') { const can = mkFree() >= i.p, o = off(i); h += `<div class="mkPrice ol"><span>${o >= 1 ? `<span style="color:#7dff8a">${o}% UNDER</span><br>` : o <= -1 ? `<span style="color:#ff9a8a">${-o}% OVER</span><br>` : ''}<span style="color:#8a84b0">SUGGESTED ${ic('⚡')}${fmtT(usual(i))}</span></span><b>${ic('⚡')}${fmtT(i.p)}</b></div>` + row('WITHDRAWABLE AFTER', ic('⚡') + (can ? fmtT(mkFree() - i.p) : 'NEED ' + fmtT(i.p - mkFree()) + ' MORE'), can ? '' : 'r') + row('MARKET FEE, FROM YOUR WALLET', G.SOLFEE.buy + ' SOL'); goB = `<button class="btn ol mkGo${can && !off2 ? '' : ' dim'}" id="itPay" data-it="buy">${busy ? G.note || 'ONE MOMENT...' : off2 ? 'NOT CONNECTED' : ic('🛒') + ' BUY NOW'}</button>`; }
  else if (how === 'sell') { const got = Math.floor(Q.price * (1 - X.FEE)); h += `<div class="mkPrice ol"><span>YOUR PRICE</span><b>${ic('⚡')}${fmtT(Q.price)}</b></div><div class="mkStep ol">PRICE <button class="btn ol" data-it="less">-</button><button class="btn ol" data-it="more">+</button><button class="btn ol q" data-it="usual">SUGGESTED</button> <span style="color:#9a92c8">UP TO ${mkK(X.most(i))}</span></div>` + row('10% FEE TO THE REWARD POOL', '-' + ic('⚡') + fmtT(Q.price - got), 'r') + row('YOU GET', ic('⚡') + fmtT(got), 'g') + row('MARKET FEE, FROM YOUR WALLET', G.SOLFEE.sell + ' SOL'); goB = `<button class="btn ol mkGo${off2 ? ' dim' : ''}" id="itList" data-it="list">${busy ? G.note || 'ONE MOMENT...' : off2 ? 'NOT CONNECTED' : 'PUT IT UP FOR SALE'}</button>`; }
  else { h += `<div class="mkPrice ol"><span>YOUR PRICE</span><b>${ic('⚡')}${fmtT(i.p)}</b></div>` + row('YOU GET WHEN IT SELLS', ic('⚡') + fmtT(i.p * (1 - X.FEE)), 'g'); goB = `<button class="btn ol mkGo" style="background:#c2304e" data-it="cancel">${busy ? G.note || 'ONE MOMENT...' : 'TAKE IT BACK'}</button>`; }
  const b = $('mkSheet'); b.innerHTML = h + `<div class="mkBtns">${goB}<button class="btn ol mkNo" data-it="no">BACK</button></div>`;
  b.querySelectorAll('[data-it]').forEach((x) => (x.onclick = async () => { const a = x.dataset.it, L = STEPS.filter((v) => v >= R.lo && v <= X.most(i)), n = L.indexOf(Q.price); if (busy) return; if (a === 'no') { sfx('tap'); return shut(); }
    if (a === 'less' || a === 'more' || a === 'usual') { Q.price = a === 'usual' ? usual(i) : L[Math.max(0, Math.min(L.length - 1, n + (a === 'more' ? 1 : -1)))]; sfx('tap'); return drawSheet(); } if (off2) return sfx('no');
    if (a === 'buy') { if (mkFree() < i.p) { toast('Not enough withdrawable ⚡ MAGIC FIRE: the market takes only what you earned by playing, deposited or got from sales'); return sfx('no'); } const p = pay(i); drawSheet(); if (await p) shut(); else drawSheet(); return; } const w = offer(i, a === 'list' ? Q.price : null); if (busy) drawSheet(); if (await w) shut(); else drawSheet(); }));
}
async function pay(i) {
  if (busy) return; ask = false; const q = BY[i.k];
  if (mode() === 'local') { ecoTake(i.p); loc.shop = shop = shop.filter((z) => z !== i); loc.items.unshift({ id: loc.id++, k: i.k, v: i.v, t: i.t, tv: i.tv, u: i.u }); loc.hist.unshift({ sold: false, k: i.k, p: i.p, paid: true, who: i.who }); take(loc); saveGame(); sold(i); sfx('cash'); sfx('star'); tellU(q.n + ' is yours!'); return true; }
  busy = true; let r = null, why = '';
  try { // the server pays with what its save of this player holds, so the newest save goes first. Something older that waits is taken before it
    r = await G.withFee(async () => { let a; for (let n = 0; n < 2; n++) { saveGame(); await cloudSettle(); if (mode() !== 'server') throw new Error('the connection was lost'); a = await PXCloud.itemBuy(i.id, i.p); if (a.no !== 'pending') break; takeRolls(a.pending); } return a; }, 'buy');
    if (r.ok) { for (const p of r.pending) takeRoll(p, true); saveGame(); await cloudSettle(); } else why = r.why || NO[r.no] || 'The server said no';
  } catch (e) { console.warn('item market', e); why = '☁️ The server did not answer. If the item was bought, it arrives with your next save'; }
  try { take(await PXCloud.itemsState()); } catch {} busy = false; if (r?.ok) { shop = shop.filter((z) => z.id !== i.id); sold(i); sfx('cash'); sfx('star'); } else { sfx('no'); market(true); } tellU(why || q.n + ' is yours!'); return !!r?.ok;
}
// SOLD on its card, and a moment later the stall is gone
function sold(i) { document.querySelectorAll('#mMkt .mc').forEach((c) => { if (c.dataset.id === String(i.id)) { c.insertAdjacentHTML('beforeend', '<div class="mcStamp"></div>'); c.classList.add('gone'); } }); setTimeout(() => { if (!busy && shopOn()) drawShop(true); if (mode() === 'server') market(true); }, 1100); }
// this PC only: made-up sellers, and somebody who buys what is offered after a minute
function stock() { const N = ['MIKAN', 'BLUEFOX', 'KENJI', 'LUNA', 'TORA', 'PIP']; while (loc.shop.length < 24) { const i = X.open(); if (Math.random() < .35) { const z = LIST.filter((q) => q.rar in SHINE && !q.only), q = z[Math.floor(Math.random() * z.length)], any = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1)); Object.assign(i, { k: q.k, v: any(X.mainRange(q)), tv: any(X.traitRange(q.rar, i.t)) }); } if (Math.random() < .25) i.u = 1 + Math.floor(Math.random() * 12); /* a test market shows everything */ const f = X.fair(i) * (.4 + Math.random()); loc.shop.unshift({ id: 'x' + loc.id++, ...i, p: STEPS.find((v) => v >= f), who: N[Math.floor(Math.random() * N.length)], me: false }); } shop = loc.shop; keepLocal(); }
setInterval(() => { if (mode() !== 'local') return; const i = loc.items.find((q) => q.p && Date.now() - q.at > 60e3); if (!i) return; loc.items = loc.items.filter((q) => q !== i); const v = i.p * (1 - X.FEE); S.eco.game += v; loc.hist.unshift({ sold: true, k: i.k, p: v, paid: true, who: 'TORA' }); take(loc); saveGame(); sfx('cash'); if (!shopOn()) toast('🏪 SOLD (' + (DEMO ? 'DEMO' : 'TEST') + '): ' + BY[i.k].n + ' · +' + price(v) + ' ⚡'); paint(); }, 5000);

/* ---------- ways in ---------- */
const count = (k) => worn().filter((i) => i.h === k).length;
document.addEventListener('click', (e) => { const b = e.target.closest?.('.gearB'); if (b) open('bag', b.dataset.k); }); // on the hero page (LOOK.sheet)
G.join({ mode, get busy() { return busy; }, set busy(v) { busy = v; }, draw: () => { if (shopOn() && !busy) drawShop(true); }, redraw: () => drawShop(), sheet: () => { if (Q.sel) drawSheet(); }, shut, sold, unwear: (k) => { for (const i of loc.items) if (i.h === k) delete i.h; take(loc); } });
window.PxItems = { kit: { D, X, SH, SF, el, at, art, icon, iconOf, item, sg, pic, button, label, grade, plus, price, num, nm, heroes, fits, mode, say, RK, IR, BY, STATS, SLOT, SLOTS, SIGN, FG, take: () => take(loc), get loc() { return loc; }, get known() { return known; }, get busy() { return busy; }, set busy(v) { busy = v; }, close, render, page: (p) => { page = p; clean(); box.innerHTML = ''; render(); }, pick: (id) => { pick = id; }, inv: (id) => { openInv(); if (V) { V.pick = id; drawInv(); } } }, bag: openInv, spy: openSpy, gift: (i) => { if (mode() === 'local') { loc.items.unshift({ id: loc.id++, ...i }); take(loc); } }, openShop, banner, chest: buy, trash, item, of, team, open, close, refresh, soon, take, count, sign: sg, medal, get box() { return box; }, get items() { return items; }, get hist() { return hist; }, get shop() { return shop; }, get known() { return known; } };
sum(); if (known) changed(); if (S.heroes?.length) { refreshStats(); buildCards(); } mkBadge(); hud(); refresh(true);
})();
