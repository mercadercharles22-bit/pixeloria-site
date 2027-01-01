// PIXELORIA — the ENDLESS TOWER leaderboard (asked by the owner, 2026-12-27). Original design.
//   The top 3 stand on the roof of the tower. Each of them wins a NEON BEANIE, a CROWN item. Only three of it exist; the banner on the right shows it.
//   Places 4 to 10 get 3 shards each (SH). Highest floor first; on the same floor the faster climb is ahead. A tap on a row does nothing yet.
//   The server counts it (supabase/tower-rank.sql, tower_ranking): 7 days from 2027-01-01 00:00 UTC, then it gives the prizes by itself and this shows the final ranking.
//   Whoever won gets a window once, on the first quiet moment. Without a wallet on this PC (GAME_VER 'dev') the board shows EXAMPLE players; ?prize=1 to 10 shows the window.
//   On the right the banner of the prize, and under it place 4 and lower.
//   Art: tools/tower-board-art.mjs and tools/neon-beanie-show-art.mjs (Pixelorama) -> look/tower-art/l-*.png.
(() => {
  const TA = 'look/tower-art/', $ = (i) => document.getElementById(i), mmss = (t) => t >= 1e5 ? '-' : Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  // the steps of l-stage.png, in the picture's own pixels: the middle and the top of each
  const STEP = [[107, 116], [39, 127], [175, 135]], END = 6 * 864e5 + 23 * 36e5, LAST = 10, SH = 3;
  // example data, in the shape the server will send: name, hero, floor, seconds of the climb, me
  const EX = [[31, 1294], [29, 1187], [29, 1246], [27, 1102], [26, 1015], [26, 1090], [25, 968], [24, 951], [23, 874], [22, 902], [21, 846], [20, 791], [19, 760], [17, 702, 1], [17, 745], [16, 688], [15, 610], [14, 598], [12, 503], [11, 467]];
  const HERO = ['ryu', 'yuki', 'kuro', 'hikari', 'goro', 'rin', 'aka', 'sora', 'taro', 'mika', 'kai', 'ren'];
  const example = () => ({ ex: 1, left: END, players: 128, rows: EX.map(([f, t, me], i) => ({ n: me ? 'YOU' : 'Example_' + (i + 1), h: HERO[i % HERO.length], f, t, me: !!me, pos: i + 1 })) });
  const css = `
#twLb .mbox{width:924px;height:532px;min-height:0;padding:4px 16px 10px;border-image:url(${TA}u-panel.png) 14/28px round;background:linear-gradient(#0000 50%,#06030f99),#160e2c url(${TA}u-wall.png) 0 0/80px 80px border-box;image-rendering:pixelated}
#twLb .mt{height:60px;line-height:36px;padding:14px 10px 0;border-width:0 76px;border-image:url(${TA}u-title.png) 0 38 fill/0 76px round;margin:-2px auto 6px;width:fit-content}
.tbM{display:flex;gap:12px;text-align:left}.tbS{position:relative;flex:none;width:428px;height:424px;background:url(${TA}l-stage.png) 0 0/800% 100%;animation:tbB 1s steps(8) infinite;box-shadow:0 0 0 2px #0e0716,0 0 0 4px #c98a28,0 0 0 6px #0e0716}
@keyframes tbB{to{background-position-x:114.2857%}}
.tbS canvas{position:absolute;image-rendering:pixelated;pointer-events:none}.tbS canvas.f{transform:scaleX(-1)}
.tbUp{position:absolute;width:144px;height:144px;animation:tbU 2.4s steps(6) infinite alternate}
@keyframes tbU{from{transform:translateY(3px)}to{transform:translateY(-3px)}}
.tbN{position:absolute;width:118px;text-align:center;white-space:nowrap;line-height:20px;font-size:14px;color:#fff}.tbN span{display:inline-block}.tbN b{display:block;font-weight:normal;font-size:16px;color:#ffe08a}.tbN i{display:block;font-style:normal;font-size:12px;line-height:16px;color:#bfb6ee}.tbN.me span{color:#7dff8a}
.tbRu{position:absolute;left:0;right:0;bottom:0;height:32px;line-height:32px;text-align:center;font-size:12px;color:#ffe9b0;white-space:nowrap}
.tbTag{position:absolute;left:8px;top:8px;padding:1px 8px;background:#0e0716d0;color:#ffd84a;font-size:12px;line-height:18px}
.tbNo{position:absolute;left:20px;right:20px;top:190px;text-align:center;font-size:16px;line-height:24px;color:#ffe08a}
.tbR{flex:1;min-width:0;display:flex;flex-direction:column;height:424px}
.tbC{position:relative;flex:none;width:424px;height:96px;margin:2px auto 10px;background:url(${TA}l-bar.png) 0 0/1600% 100%;image-rendering:pixelated;animation:tbG 1.9s steps(16) infinite}@keyframes tbG{to{background-position-x:106.6667%}}
.tbC:before{content:'';position:absolute;inset:0;box-shadow:-6px 0 24px 3px #3df2ffcc,6px 0 24px 3px #ff4faecc,0 0 8px #ffd95a;animation:tbO 1.9s steps(8) infinite alternate;pointer-events:none}@keyframes tbO{from{opacity:.5}to{opacity:1}}
.tbC .tbUp{left:12px;top:-8px;width:120px;height:108px}.tbCap{width:120px;height:108px;background:url(${TA}l-barcap.png) 0 0/1600% 100%;image-rendering:pixelated;animation:tbG 1.9s steps(16) infinite}
.tbC p{position:absolute;left:140px;top:13px;margin:0;line-height:21px;font-size:12px;color:#fff;white-space:nowrap}.tbC b{display:block;font-weight:normal;font-size:20px;line-height:29px;color:#ffe27a;animation:tbY 1.9s steps(6) infinite alternate}.tbC em{font-style:normal;color:#7dff8a}@keyframes tbY{from{color:#ffd24a}to{color:#fffbe0}}
.tbW .tbG{display:flex;align-items:center;justify-content:flex-end;gap:4px;color:#8ae6ff}.tbG img{height:24px;image-rendering:pixelated}
.tbH,.tbW{display:grid;grid-template-columns:28px 32px 1fr 48px 56px 58px;align-items:center;gap:0 6px}.tbH{height:20px;padding:0 22px 0 8px;font-size:12px;color:#9a92c8}.tbH span:nth-child(1){grid-column:1/4}.tbH span:nth-child(n+2),.tbW b,.tbW em{text-align:right}
.tbL{flex:1;min-height:0;overflow-y:auto;background:#0e0a20;box-shadow:0 0 0 2px #0e0716,0 0 0 4px #3a2c68;margin:4px 4px 10px;scrollbar-width:thin;scrollbar-color:#5a4a96 #160e30}
.tbW{height:36px;padding:0 8px 0 4px;font-size:14px;color:#fff}.tbW:nth-child(odd){background:#1a1238}.tbW i{font-style:normal;color:#9a92c8;text-align:center}.tbW canvas{width:32px;height:32px;image-rendering:pixelated}.tbW span{overflow:hidden;white-space:nowrap}.tbW b{font-weight:normal;color:#ffe08a;white-space:nowrap}.tbW em{font-style:normal;color:#bfb6ee}
.tbW.me{background:#2f5a3a}.tbW.me span,.tbMe b{color:#7dff8a}.tbW.on{background:#ffffff10}.tbW.no{height:32px}.tbW.no span:nth-child(3),.tbW.no b,.tbW.no em{color:#9a92c8}
.tbMe{display:flex;align-items:center;gap:10px;height:56px;box-sizing:border-box;border:8px solid transparent;border-image:url(${TA}u-tab.png) 8/16px;background:linear-gradient(#231948,#1a1136) border-box;font-size:12px;line-height:18px;color:#c8c0f0;white-space:nowrap}.tbMe b{display:block;font-weight:normal;font-size:16px;line-height:20px}.tbMe p{margin:0;flex:1;min-width:0}
.tbMe .btn{position:relative;flex:none;width:132px;height:44px;background:#3fbf5a}
#twRk{width:auto;padding:0 18px 0 12px;white-space:nowrap}#twRk i{display:inline-block;width:40px;height:40px;margin:-6px 6px -6px 0;vertical-align:middle;background:url(${TA}l-cup.png) 0 0/40px 40px;image-rendering:pixelated}
#twWon .mbox{width:560px;min-height:0;padding:4px 16px 16px;border-image:url(${TA}u-panel.png) 14/28px round;background:linear-gradient(#0000 50%,#06030f99),#160e2c url(${TA}u-wall.png) 0 0/80px 80px border-box;image-rendering:pixelated;text-align:center}
#twWon .mt{height:60px;line-height:36px;padding:14px 10px 0;border-width:0 76px;border-image:url(${TA}u-title.png) 0 38 fill/0 76px round;margin:-2px auto 8px;width:fit-content}
.twWp{position:relative;height:190px;display:flex;align-items:center;justify-content:center;gap:14px}.twWp:before{content:'';position:absolute;left:50%;top:50%;width:10px;height:10px;box-shadow:0 0 70px 60px #ff4fae80,0 0 120px 90px #3df2ff60;animation:tbO 1.9s steps(8) infinite alternate}.twWp.s:before{box-shadow:0 0 70px 60px #3d86e880}
.twWp .tbCap{position:relative;transform:scale(1.5)}.twWp img{position:relative;height:72px;image-rendering:pixelated;animation:tbU 1.2s steps(6) infinite alternate}.twWp img:nth-child(2){animation-delay:-.6s}
#twWon h3{margin:0;font-weight:normal;font-size:24px;line-height:34px;color:#ffe27a}#twWon p{margin:4px 0 12px;font-size:14px;line-height:22px;color:#e4defa}#twWon p em{font-style:normal;color:#7dff8a}#twWon .btn{position:relative;width:auto;padding:0 26px;background:#3fbf5a}
@media (prefers-reduced-motion:reduce){.twWp:before,.twWp img,.tbS,.tbUp,.tbC,.tbC:before,.tbC b,.tbCap{animation:none}}
`;
  const ends = (ms) => { const h = Math.floor(ms / 36e5); return h > 23 ? Math.floor(h / 24) + 'D ' + h % 24 + 'H' : h + 'H ' + Math.floor(ms / 6e4) % 60 + 'M'; };
  function build() { if ($('twLb')) return; document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>'); $('tw').insertAdjacentHTML('beforeend', '<div class="modal" id="twLb"><div class="mbox pnl"></div></div>'); }
  const srv = () => typeof CLOUD !== 'undefined' && CLOUD.on && !S.noSave && !!window.PXCloud, DEV = typeof GAME_VER !== 'undefined' && GAME_VER === 'dev';
  async function call(fn) { const sb = await PXCloud.ready(), { data, error } = await sb.rpc(fn); if (error) throw error; return data; }
  // from the server's answer to what the window shows. The times are the server's
  const read = (d) => ({ left: Math.max(0, d.closes - d.now) * 1000, soon: d.now < d.opens, over: d.now >= d.closes, given: d.given, players: d.players, rows: d.rows, me: d.me, prize: d.prize });
  let turn = 0, had = null;
  async function open() {
    const my = ++turn, up = () => my === turn && $('twLb').classList.contains('show'); if (!srv()) return draw(DEV ? example() : { rows: [], players: 0, no: 'CONNECT YOUR WALLET TO SEE THE RANKING' });
    draw(had || { rows: [], players: 0, no: 'ASKING THE SERVER...', wait: 1 });   // the last list at once, the new one when it comes
    try { had = read(await call('tower_ranking')); if (up()) draw(had); } catch (e) { console.warn('tower ranking', e); if (up() && !had) draw({ rows: [], players: 0, no: 'THE SERVER DID NOT ANSWER. TRY AGAIN IN A MOMENT' }); }
  }
  // the line about me: my place and what it wins
  const mine = (d, me) => { const w = (p) => p < 4 ? 'A NEON BEANIE' : SH + ' SHARDS', at = (n) => d.rows[n - 1]?.f;
    if (d.no) return `<b>${d.wait ? 'ONE MOMENT' : 'NO RANKING'}</b>${d.no}`;
    if (!me) return d.over ? '<b>NOT RANKED</b>THE RANKING HAS ENDED' : '<b>NOT RANKED YET</b>CLEAR A FLOOR TO GET ON THE LIST';
    const T = `<b>#${me.pos} OF ${d.players} · FLOOR ${me.f}</b>`;
    if (d.over) return T + (me.pos > LAST ? 'THANK YOU FOR CLIMBING' : d.given ? 'YOU WON ' + w(me.pos) : 'THE PRIZES COME IN A MOMENT');
    return T + (me.pos < 4 ? 'HOLD IT TO WIN A NEON BEANIE' : me.pos <= LAST ? `WINS ${SH} SHARDS · TOP 3: FLOOR ${at(3)}` : `TOP ${LAST} FROM FLOOR ${at(LAST)}: ${SH} SHARDS`); };
  function draw(data) {
    build(); const M = $('twLb'), B = M.querySelector('.mbox'), top = data.rows.slice(0, 3), rest = data.rows.slice(3), me = data.me || data.rows.find((r) => r.me);
    // a hero stands with its feet at (40, 96) of a 84 x 100 canvas, shown twice as big; the third one looks the other way
    const man = ([x, y], r, i) => { const s = Tower.kit.live(r.h, 84, 100, 40, 96, i === 2 ? 'f' : '', Date.now() + 864e5); return s.replace('style="', `style="left:${(x - (i === 2 ? 44 : 40)) * 2}px;top:${(y - 95) * 2}px;`); };
    const tag = ([x, y], r) => `<div class="tbN ol${r.me ? ' me' : ''}" style="left:${x * 2 - 59}px;top:${y * 2 + 45}px"><span translate="no"></span><b>FLOOR ${r.f}</b><i>${mmss(r.t)}</i></div>`;
    B.innerHTML = `<button class="btn x ol" data-x>✕</button><div class="mt ol">TOWER LEADERBOARD</div><div class="tbM">
      <div class="tbS">${top.map((r, i) => man(STEP[i], r, i)).join('')}${top.map((r, i) => tag(STEP[i], r)).join('')}${data.ex ? '<div class="tbTag ol">EXAMPLE PLAYERS</div>' : ''}${top.length ? '' : `<div class="tbNo ol">${data.no || (data.over ? 'NOBODY CLIMBED' : 'NOBODY YET. BE THE FIRST!')}</div>`}<div class="tbRu ol">HIGHEST FLOOR WINS · SAME FLOOR: FASTER TIME</div></div>
      <div class="tbR"><div class="tbC ol"><div class="tbUp"><div class="tbCap"></div></div><p><b>${data.over ? 'THE NEON BEANIE' : 'WIN THE NEON BEANIE'}</b>ONLY 3 EXIST. NEVER IN CHESTS.<br><em>CROWN · MANA +5% TO +6%</em></p></div>
        <div class="tbH ol"><span>${data.no ? '' : data.over ? 'FINAL RANKING' : data.soon ? 'STARTS JAN 1' : 'ENDS IN ' + ends(data.left)}</span><span>PRIZE</span><span>FLOOR</span><span>TIME</span></div><div class="tbL ol"></div>
        <div class="tbMe ol"><p>${mine(data, me)}</p><button class="btn ol" data-go>▶ CLIMB</button></div></div></div>`;
    B.querySelectorAll('.tbN span').forEach((s, i) => { s.textContent = top[i].n; });
    const L = B.querySelector('.tbL'); for (const r of rest) { const d = document.createElement('div'), c = document.createElement('canvas'); c.width = c.height = 32; if (typeof LOOK !== 'undefined') LOOK.portrait(r.h, c); d.className = 'tbW' + (r.me ? ' me' : ''); d.innerHTML = `<i>${r.pos}</i><span translate="no"></span><span class="tbG">${r.pos <= LAST ? `<img src="sprites/shard.png" alt="SHARDS">x${SH}` : ''}</span><b>${+r.f}</b><em>${mmss(r.t)}</em>`; const s = d.querySelector('span'); s.textContent = r.n; d.insertBefore(c, s); L.append(d); }
    // the places nobody has yet, each with its prize: an empty list looked broken
    if (top.length && !data.over) for (let p = Math.max(4, data.rows.length + 1); p <= LAST; p++) L.insertAdjacentHTML('beforeend', `<div class="tbW no"><i>${p}</i><span></span><span>OPEN SPOT</span><span class="tbG"><img src="sprites/shard.png" alt="SHARDS">x${SH}</span><b>-</b><em>-</em></div>`);
    const shut = () => { M.classList.remove('show'); sfx('tap'); }; B.querySelector('[data-x]').onclick = shut; B.querySelector('[data-go]').onclick = shut;   // the window behind it is the one to climb from
    M.classList.add('show'); B.querySelectorAll('.tbN span').forEach((s) => { for (let k = 1; k < 5 && s.offsetWidth > 102; k++) s.style.letterSpacing = -k + 'px'; }); if (typeof LOOK !== 'undefined') LOOK.alive();
  }
  // the prize, told once: { place, item, shards, f }
  function won(p, done) {
    build(); let m = $('twWon'); if (!m) { $('mSum').insertAdjacentHTML('beforebegin', '<div class="modal" id="twWon"><div class="mbox pnl"></div></div>'); m = $('twWon'); }
    m.firstElementChild.innerHTML = `<div class="mt ol">TOWER LEADERBOARD</div><div class="twWp${p.item ? '' : ' s'}">${p.item ? '<div class="tbCap"></div>' : '<img src="sprites/shard.png" alt="">'.repeat(p.shards)}</div>
      <h3 class="ol">${p.item ? 'THE NEON BEANIE IS YOURS' : 'YOU WON ' + p.shards + ' SHARDS'}</h3><p class="ol">YOU FINISHED #${p.place} IN THE ENDLESS TOWER · FLOOR ${p.f}${p.item ? '<br>ONLY 3 EXIST. NEVER IN CHESTS.<br><em>WEAR IT, UPGRADE IT OR SELL IT</em>' : ''}</p><button class="btn sbtn ol" data-ok>THANK YOU</button>`;
    m.querySelector('[data-ok]').onclick = () => { m.classList.remove('show'); sfx('tap'); done && done(); }; m.classList.add('show'); sfx(p.item ? 'sumMythic' : 'sumFanfare');
  }
  // after the end: asks until the prizes are given, then once more tells who won. A quiet moment only
  const SEEN = 'pixeloria.tower.season1', calm = () => !Tower.on && !SUMC.on && !document.hidden && !document.querySelector('.modal.show') && !document.getElementById('ar')?.offsetParent, END_AT = Date.UTC(2027, 0, 8), clock = () => window.TowerUp ? TowerUp.now() : Date.now();
  let next = 0, asking = false;
  setInterval(async () => {
    if (asking || !srv() || clock() < END_AT || clock() > END_AT + 30 * 864e5 || Date.now() < next || !calm()) return; const who = typeof WALLET === 'undefined' ? '' : String(WALLET); if (localStorage.getItem(SEEN) === who) return;
    asking = true; next = Date.now() + 60000 + Math.random() * 60000;
    try { const d = read(await call('tower_ranking')), p = d.prize; if (d.given) { if (!p || p.seen) localStorage.setItem(SEEN, who); else if (calm()) { window.PxItems?.refresh(true); won(p, () => { localStorage.setItem(SEEN, who); call('tower_prize_seen').catch((e) => console.warn('tower ranking', e)); if (p.shards) cloudPush(true); }); } else next = 0; } } catch (e) { console.warn('tower ranking', e); }
    asking = false;
  }, 3000);
  const show = DEV && +new URLSearchParams(location.search).get('prize'); if (show) addEventListener('load', () => setTimeout(() => won({ place: show, item: show < 4, shards: show < 4 ? 0 : SH, f: 27 }), 2500));
  window.TowerBoard = { open, won, build, BTN: '<button class="btn sbtn ol" id="twRk" style="background:#6a4ad0"><i></i>RANKING</button>' };
})();
