/* THE GATE OF PIXELORIA: a new player deposits $MAGIC once before the game starts (supabase/entry-gate.sql decides who, and how much).
   cloudSync() in index.html calls Entry.pass() for a wallet without a save. It ends at once for everybody who may play; for a new player it shows the gate:
   1 BUY $MAGIC (pump.fun, a new tab) · 2 DEPOSIT (the same order, transfer and check as the WALLET window) · 3 the doors open and the free RARE hero is there.
   The deposit itself comes into the game with the first save, like every deposit. Nothing is saved while the gate is shut.
   Art: tools/entry-art.mjs. On localhost ?entrytest=1 shows it with a pretended server and wallet (=poor: too little $MAGIC, =slow, =no: the wallet says no) */
(() => {
const EA = 'look/entry-art/', TA = 'look/tower-art/', AA = 'look/art/', css = document.createElement('style');
css.textContent = `
#mEntry{z-index:60;background:#0b0620 url(${TA}u-wall.png) 50% 50%/80px 80px;image-rendering:pixelated}#mEntry::before{content:'';position:absolute;inset:0;background:radial-gradient(circle at 34% 50%,#4a2a9a66,#06030fd0 70%)}
#mEntry .mbox{display:flex;gap:14px;box-sizing:border-box;width:924px;height:504px;min-height:0;padding:8px 12px;border:28px solid transparent;border-image:url(${TA}u-panel.png) 14/28px round;background:linear-gradient(#0000 40%,#06030f99),#160e2c url(${TA}u-wall.png) 0 0/80px 80px border-box;text-align:left}
.enG{position:relative;flex:none;width:352px;height:416px;margin:8px 6px;background:url(${EA}e-gate.png) 0 0/352px 416px;box-shadow:0 0 0 2px #160b1c,0 0 0 4px #e09a26,0 0 0 6px #160b1c;overflow:hidden}
.enG i{position:absolute;display:block}.enD{position:absolute;left:92px;top:120px;width:168px;height:200px;overflow:hidden;background:url(${EA}e-light.png) 0 0/168px 200px}
.enD i{top:0;width:84px;height:200px;background:url(${EA}e-door.png) 0 0/84px 200px;transition:transform 1.3s steps(26)}.enD .l{left:0}.enD .r{left:84px;transform:scaleX(-1)}
.enG .seal{left:124px;top:168px;width:104px;height:104px;background:url(${EA}e-seal.png) 0 0/1248px 104px;animation:enS 1.2s steps(12) infinite;filter:drop-shadow(0 0 8px #6fa8ff)}@keyframes enS{to{background-position-x:-1248px}}
.enG .fi{top:260px;width:56px;height:80px;background:url(${EA}e-fire.png) 0 0/672px 80px;animation:enF 1s steps(12) infinite}.enG .fi.a{left:-2px}.enG .fi.b{left:296px;animation-delay:-.4s}@keyframes enF{to{background-position-x:-672px}}
#mEntry.busy .seal{animation-duration:.6s;filter:drop-shadow(0 0 18px #8fe4ff)}
.enG canvas{position:absolute;left:32px;top:122px;width:288px;height:224px;opacity:0;image-rendering:pixelated}
.enG .sh{left:108px;top:314px;width:136px;height:16px;background:#0b062080;border-radius:50%;opacity:0}
.enG .fl{inset:0;background:#e2f9ff;opacity:0;pointer-events:none}
#mEntry.open .enD .l{transform:translateX(-100%)}#mEntry.open .enD .r{transform:translateX(100%) scaleX(-1)}#mEntry.open .seal{animation:enS 1.2s steps(12) infinite,enX .5s steps(8) forwards}@keyframes enX{40%{transform:scale(1.25);opacity:1}to{transform:scale(1.9);opacity:0}}
#mEntry.open .fl{animation:enL 1.7s .5s steps(24)}@keyframes enL{35%{opacity:.95}55%{opacity:.95}to{opacity:0}}#mEntry.open canvas,#mEntry.open .sh{opacity:1;transition:opacity .1s 1.35s}
.enR{flex:1;min-width:0;display:flex;flex-direction:column}#mEntry .mt{margin:0 auto 4px;flex:none}.enT{text-align:center;color:#cfc8ff;line-height:20px;margin-bottom:6px}.enT b,.enB b{color:#ffd84a;font-weight:normal}
.enC{position:relative;box-sizing:border-box;display:flex;align-items:center;gap:10px;flex:none;height:85px;margin-bottom:5px;border:16px solid transparent;border-image:url(${TA}u-tab.png) 8 fill/16px round;padding:0;color:#cfc8ff}.enC>*{margin-top:-10px;margin-bottom:-10px}
.enC.on{border-image-source:url(${TA}u-sloton.png);color:#fff}.enC.on::after{content:'';position:absolute;inset:-14px;box-shadow:0 0 16px #ffd84a;animation:enP 1s ease-in-out infinite alternate;pointer-events:none}@keyframes enP{from{opacity:.25}to{opacity:.9}}
.enP{flex:none;width:72px;height:72px;margin-left:-10px;background:url(${EA}e-steps.png) 0 0/216px 72px}.enC.b2 .enP{background-position-x:-72px}.enC.ok .enP{background-position-x:-144px}.enC.b3 .enP{background:none}
.enC.b3 .enP canvas{display:block;width:72px;height:72px}.enC.b3 .enP{position:relative}.enC.b3 .enP::after{content:'?';position:absolute;inset:0;font-size:36px;line-height:76px;text-align:center;color:#ffd84a;text-shadow:2px 2px #0e0716,-2px 2px #0e0716,2px -2px #0e0716,-2px -2px #0e0716}
.enB{flex:1;min-width:0;font-size:14px;line-height:17px}.enB h4{margin:0 0 1px;font:inherit;font-size:18px;line-height:22px;color:#fff;white-space:nowrap}.enC.on h4{color:#ffe08a}
.enBar{position:relative;height:10px;margin-top:4px;border:2px solid #160b1c;background:#0d0919}.enBar i{display:block;height:100%;width:0;background:linear-gradient(#8fe4ff 50%,#2f9cff 50%)}.enC.ok .enBar i{background:linear-gradient(#b6f59a 50%,#3fbf5a 50%)}
.enC .btn{position:relative;flex:none;display:flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;width:168px;height:56px;margin-right:-10px;font-size:18px;text-decoration:none}
.enC .btn.enBuy{padding:0 0 4px;color:#fff;clip-path:none;border:16px solid transparent;border-image:url(${AA}g-btnbuy.png) 8 fill/16px;background:none;box-shadow:none}.enBuy i{flex:none;width:28px;height:28px;margin:-6px 0 -6px -10px;background:url(sprites/token/magicfire-token-64.png) 0 0/28px 28px}.enBuy span{flex:1;min-width:0;margin-right:-10px;white-space:nowrap;font-size:15px;line-height:17px;text-align:left}.enBuy small{display:block;font-size:12px;line-height:14px;color:#ffe9a0}
.enC .btn.enDep{background-color:#3fbf5a}.enC .btn[disabled]{cursor:default}
.enW{display:block;margin:1px 0 0;white-space:nowrap;padding:0;border:0;background:none;font:inherit;color:#8fe4ff;cursor:pointer;text-decoration:underline;text-align:left}
.enM{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;min-height:32px;font-size:15px;line-height:18px;color:#cfc8ff;padding:0 4px}.enM.bad{color:#ff8a9a}.enM.go{color:#ffd84a}
.enM.go::before{content:'';flex:none;width:20px;height:20px;margin-right:10px;background:url(sprites/token/magicfire-token-64.png) 0 0/20px 20px;animation:enR .9s steps(8) infinite}@keyframes enR{to{transform:rotateY(360deg)}}
.enF{flex:none;text-align:center;font-size:12px;line-height:15px;color:#9d95c8}.enF button{padding:0 4px;border:0;background:none;font:inherit;color:#cfc8ff;cursor:pointer;text-decoration:underline}
.enV{display:none;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center}#mEntry.won .enR>*:not(.enV){display:none}#mEntry.won .enV{display:flex}
.enV .hn{font-size:44px;line-height:50px;color:#ffd84a}.enV .ht{color:#cfc8ff;font-size:18px}.enV .pz{display:flex;align-items:center;gap:10px;box-sizing:border-box;height:56px;border:16px solid transparent;border-image:url(${TA}u-sloton.png) 8 fill/16px;padding:0 6px;font-size:20px;color:#fff;white-space:nowrap}.enV .pz img{width:36px;height:36px;margin:-8px 0}
.enV .btn{position:relative;width:260px;height:60px;font-size:24px;background-color:#3fbf5a;margin-top:6px}.enV .rr{padding:2px 14px 4px;background:#2f6fe0;color:#fff;box-shadow:0 0 0 2px #0e0716,0 0 0 4px #8fc0ff}
@media (prefers-reduced-motion:reduce){#mEntry .seal,#mEntry .fi,.enC.on::after,.enM.go::before{animation:none}}`;
document.head.append(css);

const nap = (ms) => new Promise((f) => setTimeout(f, ms)), N = (n) => Math.floor(n).toLocaleString('en-US');
const GOT = 'pixeloria.entrySent'; // { id, sig }: a transfer that left the wallet, in case the page closes before the server heard of it
// everything the gate asks from outside, in one place: the tests and ?entrytest put their own here
const SRV = {
  state: async () => { try { return await PXCloud.entryState(); } catch (e) { if (e?.code === 'PGRST202') return { in: true }; throw e; } }, // a server without entry-gate.sql lets everybody in
  have: (st) => SolPay.tokenHave(PXCloud.solNode, st.wallet, st.mint), wallets: (st) => SolPay.tokenWallets(st.cluster), order: (n) => PXCloud.depositOrder(n),
  pay: (name, o) => SolPay.payToken(name, { ...o, rpc: PXCloud.solNode }), check: (id, sig) => PXCloud.depositCheck(id, sig), out: () => PXCloud.signOut(), every: 4000 };
const SEE = { failed: 'That transfer failed on the chain: nothing was taken', other: 'That transfer is not this deposit', gone: 'That transfer never reached the chain: try again', used: 'That transfer was counted already', none: 'No such deposit' };
const NO = { off: 'Deposits are off right now. Please come back later', treasury: 'This wallet can not play', closed: 'The game is closed right now' };
const WHY = { wallet: 'That wallet is not in this browser', account: 'Switch your wallet to the account you signed in with', treasury: 'Deposits are off right now. Please come back later', token: 'This kind of token is not supported', sol: 'Your wallet needs a little SOL for the network fee', node: 'Solana did not answer. Try again in a moment' };

const Entry = window.Entry = { srv: SRV, on: false, busy: false, pass, open };
// resolves when this player may play
async function pass() { const st = await Entry.srv.state(); if (st.in) return false; await open(st); return true; }

function open(st) { return new Promise((finish) => {
  const srv = Entry.srv, was = S.paused, film = TV.on, held = S.noSave, m = document.createElement('div'); Entry.on = true; S.paused = true; S.noSave = true; if (film) TV.play = false;
  const first = !BOOT_SAVE, hero = S.first && S.owned[S.first] ? S.first : S.team[0], d = HEROES[hero];
  m.className = 'modal show'; m.id = 'mEntry'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="mbox"><div class="enG" aria-hidden="true"><div class="enD"><i class="l"></i><i class="r"></i></div><i class="seal"></i><i class="sh"></i><canvas width="144" height="112" id="enH"></canvas><i class="fi a"></i><i class="fi b"></i><i class="fl"></i></div>
   <div class="enR"><div class="mt ol">ENTER PIXELORIA</div><div class="enT ol">New players open the gate with a deposit</div>
    <div class="enC b1" id="en1"><i class="enP"></i><div class="enB ol"><h4>1. BUY $MAGIC</h4><div id="enHv"></div><div class="enBar"><i id="enBr"></i></div></div><a class="btn ol enBuy" id="enBuy" href="${BUY_URL}" target="_blank" rel="noopener" title="BUY $MAGIC on pump.fun"><i></i><span>BUY $MAGIC<small>on pump.fun</small></span></a></div>
    <div class="enC b2" id="en2"><i class="enP"></i><div class="enB ol"><h4 id="enDt"></h4><div id="enDs"></div><button class="enW ol" id="enW" hidden></button></div><button class="btn ol enDep" id="enGo">DEPOSIT</button></div>
    <div class="enC b3" id="en3"><i class="enP"><canvas width="72" height="72" id="enQ"></canvas></i><div class="enB ol"><h4>3. MEET YOUR HERO</h4><div>One random RARE hero joins your team</div></div></div>
    <div class="enM ol" id="enM" role="status"></div>
    <div class="enF">The price can fall: buy only what you can lose.<br><button id="enO">Wrong wallet? Sign out</button></div>
    <div class="enV"><div class="mt ol">THE GATE IS OPEN</div><div class="rr ol">${first ? RAR[d.rar].n + ' HERO' : 'YOUR HERO'}</div><div class="hn ol">${d.name}</div><div class="ht ol">${d.title}</div><div class="pz ol"><img src="sprites/token/magicfire-token-64.png" alt=""><span id="enPz"></span></div><button class="btn ol" id="enS">START</button></div></div></div>`;
  game.appendChild(m);
  const q = (id) => m.querySelector('#' + id); let have = null, names = [], name = '', over = false, asked = 0, sent = null, tt = 0;
  const say = (s, cls) => { q('enM').textContent = s; q('enM').className = 'enM ol' + (cls ? ' ' + cls : ''); };
  // a longer language: smaller letters until the line fits (look/lang.js writes the translation a moment later)
  const tight = () => { for (const e of m.querySelectorAll('.enB h4,.enBuy span,.enDep')) { e.style.fontSize = ''; let z = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > e.clientWidth + 1 && z > 10) e.style.fontSize = --z + 'px'; } };
  const hint = () => say(!st.on ? NO.off : !names.length ? 'No Solana wallet found in this browser. Open pixeloria.xyz inside your wallet app' : have != null && have < st.need ? 'Buy $MAGIC first, then come back here' : 'Keep a little SOL in your wallet for the network fee', st.on && names.length ? '' : 'bad');
  function draw() { const full = have != null && have >= st.need, b = Entry.busy; m.classList.toggle('busy', b);
    q('en1').classList.toggle('ok', full); q('en1').classList.toggle('on', !full && !b && !sent); q('en2').classList.toggle('on', full || b || !!sent);
    q('enHv').textContent = have == null ? 'You need ' + N(st.need) : N(have) + ' of ' + N(st.need); q('enBr').style.width = Math.min(100, (have || 0) / st.need * 100) + '%';
    q('enDt').textContent = '2. DEPOSIT ' + N(st.need); q('enDs').textContent = st.sum > 0 ? N(st.sum) + ' of ' + N(st.min) + ' are in already' :'+' + N(st.need) + ' MAGIC FIRE';
    const w = q('enW'); w.hidden = names.length < 2 || b; w.textContent = 'with ' + name; w.title = 'Change the wallet'; const g = q('enGo'); g.disabled = b || !st.on || (!names.length && !sent); g.textContent = b ? 'WAIT...' : sent ? 'CHECK' : 'DEPOSIT'; q('enO').disabled = b; clearTimeout(tt); tt = setTimeout(tight, 60); }
  const look = () => { const last = (() => { try { return localStorage.getItem('pixeloria.walletName') || ''; } catch (e) { return ''; } })(); names = srv.wallets(st).sort((a, b) => (b === last) - (a === last)); if (!names.includes(name)) name = names[0] || ''; };
  // what is in the wallet, and whether the deposit came in some other way (another tab): when the player comes back to this page
  async function fresh(force) { if (over || Entry.busy || (!force && Date.now() - asked < 4000)) return; asked = Date.now(); look(); draw();
    try { if (!force) { const s = await srv.state(); if (over || Entry.busy) return; if (s.in) return won(); st = s; } const h = await srv.have(st); if (over) return; const before = have; have = h; if (!Entry.busy) { if (before !== h) hint(); draw(); if (h >= st.need && before != null && before < st.need) sfx('coin'); } }
    catch (e) { console.warn('entry', e); } }
  const keep = (v) => { sent = v; try { if (v) localStorage.setItem(GOT, JSON.stringify(v)); else localStorage.removeItem(GOT); } catch (e) {} };
  // the server reads the transfer on the chain until it is final
  async function watch(id, sig) { keep({ id, sig }); say('Sent. Solana makes it final in about 30 seconds', 'go'); draw();
    for (let i = 0; i < 45; i++) { let r; try { r = await srv.check(id, sig); } catch (e) { console.warn('deposit check', e); r = { see: 'wait' }; }
      if (r.see === 'ok' || r.see === 'used') { const s = await srv.state().catch(() => null); if (s?.in) { keep(null); return won(); } if (s) { st = s; keep(null); say(r.see === 'ok' ? 'That deposit is in. A little more is needed' : SEE.used, r.see === 'ok' ? '' : 'bad'); return; } }
      else if (r.see !== 'wait') { keep(null); say(SEE[r.see] || 'Deposit refused: ' + r.see, 'bad'); sfx('no'); return; }
      await nap(srv.every); }
    say('Not final yet. Tap CHECK in a minute: your deposit is safe'); }
  const work = async (fn) => { if (Entry.busy || over) return; Entry.busy = true; draw(); try { await fn(); }
    catch (e) { console.warn('entry deposit', e); say(e?.why === 'poor' ? 'Your wallet has only ' + N(e.have) + ' $MAGIC' : WHY[e?.why] || (/reject|denied|declin|cancel|closed/i.test(e?.message || '') ? 'You closed the wallet window. Nothing was sent' : 'That did not work. Nothing was sent: try again'), 'bad'); sfx('no'); }
    finally { Entry.busy = false; if (!over) draw(); } };
  const go = () => work(async () => {
    if (sent) return watch(sent.id, sent.sig);
    if (have != null && have < st.need) { await fresh2(); if (have < st.need) { say('You need ' + N(st.need - have) + ' more $MAGIC', 'bad'); sfx('no'); return; } }
    say('Asking the server...', 'go'); const o = await srv.order(st.need);
    if (o.no) { if (o.no === 'little') st = await srv.state(); if (st.in) return won(); say(o.no === 'little' ? 'The deposit is now ' + N(o.min) + ' $MAGIC. Try again' : NO[o.no] || 'Deposit refused: ' + o.no, 'bad'); sfx('no'); return; }
    if (o.sent) return watch(o.id, o.sent); // never a second transfer while the first may still count
    say('Confirm the transfer in ' + name, 'go'); try { localStorage.setItem('pixeloria.walletName', name); } catch (e) {}
    const sig = await srv.pay(name, o); sfx('coin'); await watch(o.id, sig); });
  const fresh2 = async () => { try { have = await srv.have(st); } catch (e) { have = null; } draw(); };
  // the doors open: the hero stands in the light
  function won() { if (over) return; over = true; Entry.busy = false; clearInterval(qt); m.classList.remove('busy'); q('enPz').textContent = '+' + N(st.min) + ' MAGIC FIRE'; for (const i of ['en1', 'en2', 'en3']) q(i).className += ' ok'; say(''); m.classList.add('open'); sfx('star');
    const im = new Image(), g = q('enH').getContext('2d'); im.src = AA + 'a-' + hero + '.png'; const t0 = performance.now();
    const step = () => { if (!m.isConnected) return; const t = (performance.now() - t0) / 1000, f = t < 2.1 ? 0 : t < 3.4 ? 30 + Math.floor((t - 2.1) * 6) % 4 : Math.floor(t * 8) % 6; if (im.naturalWidth) { g.clearRect(0, 0, 144, 112); g.drawImage(im, f * 144, 0, 144, 112, 14, 0, 144, 112); } setTimeout(step, 60); }; step();
    setTimeout(() => { m.classList.add('won'); sfx('star'); q('enS').focus({ preventScroll: true }); }, 1500); }
  const keys = (e) => { if (!m.isConnected) return; if (!m.contains(e.target)) e.preventDefault(); if (!document.getElementById('mName')) e.stopImmediatePropagation(); }; // the story film behind listens for keys too
  const back = () => { if (!document.hidden) fresh(); };
  let qi = 0; const HS = Object.keys(HEROES).filter((k) => HEROES[k].rar === 'R'), PIC = HS.map((k) => { const i = new Image(); i.src = AA + 'a-' + k + '.png'; return i; });
  // who it may be: the RARE heroes one after the other, as shadows
  const spin = () => { const i = PIC[qi++ % PIC.length], g = q('enQ').getContext('2d'); if (!i.naturalWidth) return; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 72, 72); const put = (x, y) => g.drawImage(i, 22, 31, 72, 72, x, y, 72, 72), dye = (c) => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = c; g.fillRect(0, 0, 72, 72); g.globalCompositeOperation = 'source-over'; };
    for (const [x, y] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) put(x, y); dye('#8fc0ff'); const line = document.createElement('canvas'); line.width = line.height = 72; line.getContext('2d').drawImage(q('enQ'), 0, 0); g.clearRect(0, 0, 72, 72); put(0, 0); dye('#24386f'); g.globalCompositeOperation = 'destination-over'; g.drawImage(line, 0, 0); g.globalCompositeOperation = 'source-over'; }, qt = setInterval(spin, 900); PIC[0].onload = spin;
  addEventListener('keydown', keys, true); document.addEventListener('visibilitychange', back); addEventListener('focus', back); addEventListener('solpay', late);
  function late() { if (over || Entry.busy) return; look(); hint(); draw(); } // a wallet that shows up late
  q('enBuy').onclick = () => sfx('tap'); q('enGo').onclick = go; q('enW').onclick = () => { name = names[(names.indexOf(name) + 1) % names.length]; sfx('tap'); draw(); };
  q('enO').onclick = async () => { if (Entry.busy || over) return; say('Signing out...'); try { await srv.out(); } catch (e) { console.warn('sign out', e); } try { localStorage.removeItem('pixeloria.wallet'); } catch (e) {} location.href = ON_SITE ? '../' : location.pathname; };
  q('enS').onclick = () => { removeEventListener('keydown', keys, true); document.removeEventListener('visibilitychange', back); removeEventListener('focus', back); removeEventListener('solpay', late); m.remove(); Entry.on = false; S.noSave = held; sfx('up');
    if (film && TV.on) { tvGoTo(0); TV.play = true; } else S.paused = was; finish(); };
  look(); hint(); draw(); fresh(true);
  // a transfer from before: sent, but the page closed while Solana was at work
  if (!st.dep) try { const v = JSON.parse(localStorage.getItem(GOT) || 'null'); if (v?.id && v.sig) sent = v; } catch (e) {} else sent = { id: st.dep.id, sig: st.dep.sent };
  if (sent) go();
}); }

const T = !ON_SITE && new URLSearchParams(location.search).get('entrytest');
if (T) { let paid = false, have = T === 'poor' ? 37000 : 250000; const st = () => paid ? { in: true } : { in: false, min: 100000, sum: 0, need: 100000, on: true, cluster: 'mainnet', mint: 'x', wallet: 'x', dep: null };
  Entry.srv = { state: async () => st(), have: async () => { await nap(400); return have; }, wallets: () => ['Phantom', 'Solflare'], order: async () => ({ ok: true, id: 1 }), out: async () => {}, every: 700,
    pay: async () => { await nap(1500); if (T === 'no') throw new Error('User rejected the request.'); return 'x'; }, check: (() => { let n = 0; return async () => ++n < (T === 'slow' ? 99 : 4) ? { see: 'wait' } : (paid = true, { see: 'ok' }); })() };
  addEventListener('load', () => { try { localStorage.removeItem(GOT); } catch (e) {} setTimeout(() => open(st()), 600); }); }
})();
