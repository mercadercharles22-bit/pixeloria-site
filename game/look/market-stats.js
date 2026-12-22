// PIXELORIA — the SALES board of the market: every sale, for every player to see (asked by the owner, 2026-12-22).
//   The STATS tab of the MARKET (look/items.js) calls MkStats.draw(the scroll box). The numbers come from public.market_stats()
//   (supabase/market-stats.sql): sales, MAGIC FIRE traded, the 10% fee to the Reward Pool, buyers and sellers, for today, 7 days and
//   all time; the last 7 days; what sold for the most; the biggest and the newest sales. Usernames only, never wallets.
//   Pictures: tools/stats-art.mjs (Pixelorama), look/stats-art/. The plates are the DAILY window's (look/daily-art/d-row-*).
(() => {
  const DIR = 'look/stats-art/', PL = 'look/daily-art/', ICONS = ['sales', 'vol', 'fee', 'people', 'top', 'recent', 'big'], DAY = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  let data = null, at = 0, wait = null, span = 'today', box = null, err = '';
  const $ = (id) => document.getElementById(id), K = (n) => (typeof mkK === 'function' ? mkK(n) : Math.round(n).toLocaleString()), T = (n) => (typeof fmtT === 'function' ? fmtT(n) : Math.round(n).toLocaleString());
  const ago = (s) => (s < 60 ? 'NOW' : s < 3600 ? Math.floor(s / 60) + 'M AGO' : s < 86400 ? Math.floor(s / 3600) + 'H AGO' : Math.floor(s / 86400) + 'D AGO');
  const H = () => (typeof HEROES !== 'undefined' ? HEROES : {}), HR = () => (typeof RAR !== 'undefined' ? RAR : {});
  const coin = () => (typeof ic === 'function' ? ic('⚡') : '⚡');
  const icon = (n, z = 1) => `<i class="ssI" style="width:${28 * z}px;height:${26 * z}px;background:url(${DIR}s-icon.png) ${-ICONS.indexOf(n) * 28 * z}px 0/${ICONS.length * 28 * z}px ${26 * z}px"></i>`;

  document.head.insertAdjacentHTML('beforeend', `<style>
.ss{display:flex;flex-direction:column;gap:8px;padding:2px}
.ssI{display:inline-block;flex:none;image-rendering:pixelated}
.ssSpan{display:flex;gap:6px;align-items:center}.ssSpan .btn{position:static;min-width:96px;margin:0}.ssSpan .btn.on{background:#3fbf5a}.ssSpan small{margin-left:auto;color:#9a92c8}
.ssPl{position:relative;box-sizing:border-box;border:16px solid transparent;border-image:url(${PL}d-row-0.png) 8 fill/16px;image-rendering:pixelated}
.ssTiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.ssT{display:flex;align-items:center;gap:8px;height:78px;padding:0 2px}.ssT b{display:block;font-size:22px;line-height:24px;color:#ffd84a}.ssT span{display:block;color:#9a92c8;font-size:13px;line-height:15px}
.ssMid{display:grid;grid-template-columns:1.25fr 1fr;gap:8px}
.ssH{display:flex;align-items:center;gap:6px;color:#ffd84a;margin:-4px 0 6px}.ssH small{color:#9a92c8;margin-left:auto;font-size:13px}
.ssChart{position:relative;display:flex;align-items:flex-end;gap:10px;height:150px;padding:6px 10px 0;border:6px solid transparent;border-image:url(${DIR}s-floor.png) 3/6px;background:#140e2e;background-clip:padding-box;image-rendering:pixelated}
.ssC{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;cursor:default}
.ssC .v{color:#fff;font-size:12px;line-height:14px;margin-bottom:10px;white-space:nowrap}.ssC .v:empty{display:none}
.ssC .bar{width:24px;background:url(${DIR}s-col-0.png) 0 0/24px 12px repeat-y;image-rendering:pixelated;position:relative;min-height:0}
.ssC .bar:before{content:'';position:absolute;left:0;top:-8px;width:24px;height:8px;background:url(${DIR}s-cap-0.png) 0 0/24px 8px;image-rendering:pixelated}
.ssC .bar.z:before{display:none}
.ssC.now .bar{background-image:url(${DIR}s-col-1.png)}.ssC.now .bar:before{background-image:url(${DIR}s-cap-1.png)}
.ssC:hover .bar{filter:brightness(1.25)}.ssC .d{color:#9a92c8;font-size:12px;line-height:20px}.ssC.now .d{color:#9ae8ff}
.ssTop{display:flex;flex-direction:column;gap:4px}
.ssR{display:flex;align-items:center;gap:8px;height:30px;padding:0 6px;background:#0d0919cc;box-shadow:0 0 0 2px #0e0716}
.ssR .th{position:relative;width:40px;height:30px;flex:none;overflow:hidden;display:flex;align-items:center;justify-content:center}
.ssR .th canvas{width:40px;height:32px;image-rendering:pixelated}.ssR .th .shd{width:20px;height:20px;position:static;margin:0 -6px}
.ssR .th .itS{position:absolute;left:0;top:-5px;width:40px;height:40px}
.ssR .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ssR .nm small{color:#9a92c8;font-size:13px}
.ssR .tr{width:90px;height:8px;background:#140e2e;box-shadow:0 0 0 2px #0e0716;flex:none}.ssR .tr i{display:block;height:100%;background:#f2c450;box-shadow:inset 0 2px #ffe27a,inset 0 -2px #c98a28}
.ssR .pr{width:84px;text-align:right;color:#ffd84a;white-space:nowrap}.ssR .ag{width:74px;text-align:right;color:#9a92c8;font-size:13px;white-space:nowrap}
.ssEmpty{color:#9a92c8;text-align:center;padding:14px 0}
.ssNote{color:#6a628f;text-align:center;font-size:13px}
</style>`);

  async function refresh(force) {
    if (wait || (!force && Date.now() - at < 30000)) return wait;
    if (!(window.CLOUD && CLOUD.on) || !window.PXCloud?.marketStats) { if (!data) { err = 'out'; paint(); } return; }
    wait = (async () => { try { data = await PXCloud.marketStats(); at = Date.now(); err = ''; } catch (e) { console.warn('market stats', e); err = 'net'; } wait = null; if (box && box.isConnected) paint(); })();
    return wait;
  }

  // a little picture of what was sold: a hero, Shards or an item
  function thumb(x) {
    const d = document.createElement('div'); d.className = 'th';
    if (x.t === 'hero' && typeof mkHeroCv === 'function' && H()[x.k]) d.appendChild(mkHeroCv(x.k));
    else if (x.t === 'shard' && typeof mkShardArt === 'function') mkShardArt(d, Math.min(3, x.n || 1));
    else if (x.t === 'item' && window.PxItems?.item && window.ItemData?.BY[x.k]) d.innerHTML = `<div class="itS">${PxItems.item(x.k, 0, 0, 1)}</div>`;
    return d.outerHTML;
  }
  function name(x, full) {
    if (x.t === 'shard') return `<span style="color:#e3a6ff">${x.n} SHARD${x.n > 1 ? 'S' : ''}</span>`;
    if (x.t === 'hero') { const h = H()[x.k]; return h ? `<span style="color:${(HR()[h.rar] || {}).c || '#fff'}">${h.name}</span>${full ? ' LV ' + x.lv + (x.st ? ' ★' + x.st : '') : ''}` : 'A HERO'; }
    const q = window.ItemData?.BY[x.k], r = q && ItemData.RAR[q.rar]; return q ? `<span style="color:${r ? r.c : '#fff'}">${q.n}</span>` : 'AN ITEM';
  }
  const row = (x, right) => `<div class="ssR">${thumb(x)}<div class="nm">${name(x, true)} <small>${x.seller} → ${x.buyer}</small></div><div class="pr">${coin()}${K(x.p)}</div>${right}</div>`;

  function paint() {
    if (!box || !box.isConnected) return;
    if (err === 'out') { box.innerHTML = '<div class="ssEmpty ol">CONNECT A WALLET TO SEE THE SALES.</div>'; return; }
    if (!data) { box.innerHTML = `<div class="ssEmpty ol">${err ? 'THE SERVER DID NOT ANSWER. TRY AGAIN SOON.' : 'LOADING...'}</div>`; return; }
    const s = data[span] || {}, days = data.days || [], hi = Math.max(1, ...days.map((d) => d.vol)), topHi = Math.max(1, ...(data.top || []).map((t) => t.vol));
    const tile = (ic, v, l) => `<div class="ssPl ssT">${icon(ic)}<div><b class="ol">${v}</b><span class="ol">${l}</span></div></div>`;
    const spanB = (k, n) => `<button class="btn ol${span === k ? ' on' : ''}" data-ss="${k}">${n}</button>`;
    const col = (d, i) => { const h = Math.round((d.vol / hi) * 104), now = i === days.length - 1, dt = new Date(d.d + 'T00:00:00Z');
      return `<div class="ssC${now ? ' now' : ''}" title="${dt.toISOString().slice(5, 10)} · ${d.n} sale${d.n === 1 ? '' : 's'} · ${T(d.vol)} MAGIC FIRE"><div class="v ol">${d.vol ? K(d.vol) : ''}</div><div class="bar${h ? '' : ' z'}" style="height:${h}px"></div><div class="d ol">${now ? 'TODAY' : DAY[dt.getUTCDay()]}</div></div>`; };
    const top = (data.top || []).map((t) => `<div class="ssR">${thumb(t)}<div class="nm">${name(t)}${t.t === 'shard' ? '' : t.n > 1 ? ' <small>×' + t.n + '</small>' : ''}</div><div class="tr"><i style="width:${Math.max(4, Math.round((t.vol / topHi) * 100))}%"></i></div><div class="pr">${coin()}${K(t.vol)}</div></div>`).join('');
    box.innerHTML = `<div class="ss">
      <div class="ssSpan">${spanB('today', 'TODAY')}${spanB('week', '7 DAYS')}${spanB('all', 'ALL TIME')}<small class="ol">UTC DAYS · UPDATES EVERY 30 SECONDS</small></div>
      <div class="ssTiles">${tile('sales', T(s.n || 0), 'SALES')}${tile('vol', K(s.vol || 0), 'MAGIC FIRE TRADED')}${tile('fee', K(s.fee || 0), '10% TO THE REWARD POOL')}${tile('people', (s.sellers || 0) + ' / ' + (s.buyers || 0), 'SELLERS / BUYERS')}</div>
      <div class="ssMid"><div class="ssPl"><div class="ssH ol">${icon('vol')} THE LAST 7 DAYS <small>MAGIC FIRE TRADED</small></div><div class="ssChart">${days.map(col).join('')}</div></div>
        <div class="ssPl"><div class="ssH ol">${icon('top')} SOLD THE MOST <small>7 DAYS</small></div><div class="ssTop">${top || '<div class="ssEmpty ol">NO SALES YET.</div>'}</div></div></div>
      <div class="ssPl"><div class="ssH ol">${icon('big')} THE BIGGEST SALES <small>7 DAYS</small></div><div class="ssTop">${(data.big || []).map((x, i) => row(x, `<div class="ag ol">#${i + 1}</div>`)).join('') || '<div class="ssEmpty ol">NO SALES YET.</div>'}</div></div>
      <div class="ssPl"><div class="ssH ol">${icon('recent')} THE NEWEST SALES</div><div class="ssTop">${(data.recent || []).map((x) => row(x, `<div class="ag ol">${ago(x.ago + (Date.now() - at) / 1000)}</div>`)).join('') || '<div class="ssEmpty ol">NO SALES YET. BE THE FIRST: OPEN SELL!</div>'}</div></div>
      <div class="ssNote ol">EVERY SALE OF HEROES, SHARDS AND ITEMS BETWEEN PLAYERS. ONLY USERNAMES ARE SHOWN.</div></div>`;
    box.querySelectorAll('[data-ss]').forEach((b) => (b.onclick = () => { span = b.dataset.ss; window.sfx?.('tap'); paint(); }));
  }

  // draw the board into the market's scroll box; it stays fresh while it is open
  function draw(el) { box = el; paint(); refresh(); }
  setInterval(() => { if (box && box.isConnected && box.offsetParent && !document.hidden) refresh(); }, 5000);
  window.MkStats = { draw, refresh, paint, get data() { return data; }, set data(v) { data = v; at = Date.now(); err = ''; paint(); } };
})();
