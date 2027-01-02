// PIXELORIA — WORLD CHAT: one room for every player with a username (2026-12-22).
//   The CHAT tile under DAILY opens a window over the game; the fight keeps going behind it.
//   The server (supabase/chat.sql) keeps the messages for 7 days and checks every one: no links, no wallet addresses
//   (scams), rude words masked, 3 seconds between messages. Players only ever see usernames, never wallets.
//   Developers see HIDE and MUTE on every message. Without a server (this PC) the room is pretend and stays in this tab.
// Pictures: tools/chat-art.mjs (Pixelorama), look/chat-art/.
(() => {
const DIR = 'look/chat-art/', MAX = 120, SEEN = 'pixeloria.chatSeen';
const mode = () => (CLOUD.on ? 'server' : ON_SITE ? 'out' : 'local');
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = (t) => { const s = Math.max(0, (Date.now() - Date.parse(t)) / 1000); return s < 45 ? 'NOW' : s < 3600 ? Math.round(s / 60) + 'M' : s < 86400 ? Math.round(s / 3600) + 'H' : Math.round(s / 86400) + 'D'; };
const ORDER = typeof LOOK !== 'undefined' ? LOOK.ORDER : [];

const css = document.createElement('style');
css.textContent = `
#chatB{left:auto;right:10px;top:184px;margin-left:var(--ex);margin-top:calc(-1*var(--ey));margin-right:calc(-1*var(--ex))}
#chatB .mkBdg{right:auto;left:-10px}
#chatB>.lkM{background:url(${DIR}c-icon.png) 0 0/112px 52px}#chatB.new>.lkM{background-position-x:-56px;animation:cwBob .9s steps(2) infinite}
@keyframes cwBob{50%{transform:translateY(-2px)}}
#chatW{position:absolute;left:104px;top:58px;width:404px;height:466px;box-sizing:border-box;z-index:4;display:none;flex-direction:column;
  border:14px solid transparent;border-image:url(${DIR}c-frame.png) 16 fill/32px/0 repeat;image-rendering:pixelated;padding:22px 6px 6px;color:#fff}
#chatW.show{display:flex;animation:cwIn .16s steps(3)}
@keyframes cwIn{from{transform:translateX(-24px);opacity:0}}
#chatW .cwRib{position:absolute;left:50%;top:-30px;transform:translateX(-50%);height:48px;min-width:196px;box-sizing:border-box;padding:0 44px;
  border-width:0 44px;border-style:solid;border-color:transparent;border-image:url(${DIR}c-ribbon.png) 0 22 fill/0 44px/0 stretch;
  line-height:40px;text-align:center;font-size:18px;white-space:nowrap;letter-spacing:1px}
#chatW .cwRib b{display:inline-block;width:8px;height:8px;margin:0 8px 2px 0;background:#5cff7a;box-shadow:0 0 0 2px #0e0716;animation:cwLive 1.2s steps(2) infinite}
@keyframes cwLive{50%{background:#2c9c4a}}
#chatW .cwX{position:absolute;right:-6px;top:-8px;width:34px;height:34px;padding:0;z-index:2}
#chatW .cwList{flex:1;overflow-y:auto;overflow-x:hidden;padding:4px 6px 4px 2px;scrollbar-width:thin;scrollbar-color:#f2c450 #140e30;overscroll-behavior:contain}
#chatW .cwList::-webkit-scrollbar{width:8px}#chatW .cwList::-webkit-scrollbar-thumb{background:#f2c450;border:2px solid #140e30}#chatW .cwList::-webkit-scrollbar-track{background:#140e30}
.cwNote{border:14px solid transparent;border-image:url(${DIR}c-bub-note.png) 7 fill/14px/0 repeat;padding:0 2px;margin:0 0 10px;color:#c8ffe4;font-size:13px;line-height:16px;text-align:center}
.cwNote b{color:#fff}
.cwDay{text-align:center;color:#8a84b0;font-size:12px;margin:6px 0 8px}
.cwM{display:flex;gap:6px;align-items:flex-start;margin-top:8px;position:relative}.cwM.cont{margin-top:2px}
.cwM.mine{flex-direction:row-reverse}
.cwF{flex:none;width:36px;height:36px;background:url(${DIR}c-ring-other.png) 0 0/36px 36px;image-rendering:pixelated;position:relative}
.cwF i{position:absolute;left:2px;top:2px;width:32px;height:32px;background:url(look/art/u-faces.png) 0 0/auto 32px no-repeat;image-rendering:pixelated}
.cwF i.none{background:none}.cwF i.none::after{content:'?';position:absolute;inset:0;text-align:center;line-height:32px;color:#8a7ee0;font-size:18px}
.mine .cwF{background-image:url(${DIR}c-ring-mine.png)}.dev .cwF{background-image:url(${DIR}c-ring-dev.png)}
.cwM.cont .cwF{visibility:hidden;height:0}
.cwB{max-width:286px;min-width:0}
.cwH{display:flex;gap:6px;align-items:baseline;font-size:13px;line-height:16px;margin:0 2px 1px;white-space:nowrap}
.mine .cwH{flex-direction:row-reverse}
.cwH b{font-weight:normal;color:#d8d0ff;overflow:hidden;text-overflow:ellipsis}.mine .cwH b{color:#ffe08a}.dev .cwH b{color:#ff9aa8}
.cwH em{font-style:normal;font-size:11px;line-height:13px;padding:0 4px;background:#e0425a;color:#fff;box-shadow:0 0 0 2px #0e0716}
.cwH time{color:#7c76a8;font-size:11px}
.cwH .cwMod{display:none;gap:4px}.cwM:hover .cwMod,.cwM.sel .cwMod{display:flex}
.cwMod button{height:18px;min-width:0;padding:0 5px;font-size:11px;line-height:16px;position:static}
.cwP{border:12px solid transparent;border-image:url(${DIR}c-bub-other.png) 7 fill/12px/0 repeat;padding:0 2px;margin:0;font-size:15px;line-height:18px;
  word-break:break-word;overflow-wrap:anywhere;white-space:pre-wrap;user-select:text;-webkit-user-select:text}
.mine .cwP{border-image-source:url(${DIR}c-bub-mine.png)}.dev .cwP{border-image-source:url(${DIR}c-bub-dev.png)}
.cwM.fresh .cwP{animation:cwPop .2s steps(3)}@keyframes cwPop{from{transform:scale(.8)}}
.cwMore{position:absolute;left:50%;bottom:66px;transform:translateX(-50%);height:26px;padding:0 10px;font-size:13px;display:none;z-index:1}
.cwMore.show{display:block}
.cwEmpty{color:#8a84b0;text-align:center;margin-top:60px;line-height:22px}
.cwErr{min-height:16px;font-size:13px;line-height:16px;color:#ff8a9c;text-align:center;margin:4px 0 0}.cwErr.ok{color:#8cf07a}
.cwBar{display:flex;gap:6px;align-items:center;margin-top:2px;min-width:0;overflow:hidden;padding:0 2px 2px}
.cwIn{flex:1 1 0;min-width:0;height:48px;box-sizing:border-box;border:14px solid transparent;border-image:url(${DIR}c-input.png) 7 fill/14px/0 repeat;display:flex;align-items:center;gap:4px;padding:0}
.cwIn.on{border-image-source:url(${DIR}c-input-on.png)}
.cwIn input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:inherit;font-size:15px;line-height:18px;padding:0;caret-color:#ffd04a}
.cwIn input::placeholder{color:#6a62a0}
.cwIn span{font-size:11px;color:#6a62a0}.cwIn span.hi{color:#ffb04a}
.cwSend{flex:none;width:72px;height:48px;min-width:0;margin:0;padding:0;border:0;box-shadow:none;background:url(${DIR}c-send.png) 0 0/216px 48px;image-rendering:pixelated;cursor:pointer;position:relative;color:#fff;font-size:15px}
.cwSend:active{background-position-x:-72px}.cwSend.wait{background-position-x:-144px;cursor:default}
.cwSend span{position:absolute;right:6px;top:4px;font-size:12px}
.cwLock{flex:1;text-align:center;color:#c8c0f0;line-height:20px;padding:8px 0}
.cwLock button{position:static;height:34px;margin-top:6px;padding:0 14px}`;
document.head.append(css);

const btn = el('<button id="chatB" class="btn mb ol" title="CHAT: talk with every player"><i class="lkM"></i><span class="n">CHAT</span></button>');
($('dailyB') || $('walB')).after(btn);
const W = el(`<div id="chatW" class="ol" translate="no">
  <div class="cwRib"><b></b>WORLD CHAT</div><button class="btn x ol cwX" aria-label="Close">✕</button>
  <div class="cwList" id="cwList"></div>
  <button class="btn ol cwMore" id="cwMore">NEW MESSAGES ▼</button>
  <div class="cwErr" id="cwErr"></div>
  <div class="cwBar" id="cwBar"></div>
</div>`);
$('game').appendChild(W);
const L = $('cwList'), BAR = $('cwBar'), ERR = $('cwErr'), MORE = $('cwMore');
const NOTE = '<div class="cwNote"><b>BE KIND.</b> Links and wallet addresses can\'t be sent.<br>The team will <b>never</b> ask for your seed phrase or send you a link to "claim".</div>';

// what the window knows: messages by id, oldest first
const C = { msgs: [], last: 0, me: null, live: true, open: false, busy: false, wait: 0, tm: 0, peekTm: 0, err: 0, sel: 0 };
const shown = () => W.classList.contains('show');
const seen = () => +(localStorage.getItem(SEEN) || 0), markSeen = (id) => { if (id > seen()) try { localStorage.setItem(SEEN, String(id)); } catch (e) {} };
function badge(n) { btn.classList.toggle('new', !!n); LOOK.tag('chatB', n ? (n > 9 ? '9+' : String(n)) : ''); }

/* ---------- pretend room on this PC: a few lines, and what you send stays in this tab ---------- */
const LOCAL = { n: 0, msgs: [] };
function localSeed() { if (LOCAL.n) return; const t = Date.now(), m = (name, hero, body, s, dev) => LOCAL.msgs.push({ id: ++LOCAL.n, name, hero, dev: !!dev, body, at: new Date(t - s * 1000).toISOString(), mine: false });
  m('PIXELORIA', 'sora', 'Welcome to the WORLD CHAT! Say hi and find friends to climb the Endless Tower with.', 3600, 1);
  m('Kenshin', 'ryu', 'anyone got past floor 30 in the tower?', 900); m('mika_fan', 'mika', 'floor 34 with MIKA, the FULL potion saved me', 840);
  m('Kenshin', 'ryu', 'nice! gonna buy some potions then', 800); m('Luna99', 'yuki', 'GG everyone', 120); }
const BAD = (t) => /(https?:|www\.|discord\.gg|t\.me\/|\b[a-z0-9-]{2,}\s*(\.|dot)\s*(com|net|org|xyz|io|gg|me|app|link|ly|ru|cc|co|site|online|fun|top|ph|info|biz|live|pro|vip|club|shop|store|finance|exchange)\b)/i.test(t) ? 'link'
  : (t.match(/[1-9A-HJ-NP-Za-km-z]{30,}/g) || []).some((w) => /\d/.test(w) && /[A-Z]/.test(w) && /[a-z]/.test(w)) || /0x[0-9a-f]{20,}/i.test(t) ? 'wallet' : null;
const local = {
  list: (after) => { localSeed(); return { live: true, me: { name: S.uname || 'YOU', dev: false, muted: null, gap: 3 }, msgs: LOCAL.msgs.filter((m) => m.id > after), gone: [] }; },
  send: (t) => { localSeed(); const mine = LOCAL.msgs.filter((m) => m.mine), last = mine[mine.length - 1];
    if (last && Date.now() - Date.parse(last.at) < 3000) return { no: 'slow', wait: Math.ceil((3000 - (Date.now() - Date.parse(last.at))) / 1000) };
    if (last && last.body.toLowerCase() === t.toLowerCase() && Date.now() - Date.parse(last.at) < 60000) return { no: 'same' };
    const b = BAD(t); if (b) return { no: b };
    const m = { id: ++LOCAL.n, name: S.uname || 'YOU', hero: S.team?.[0] || null, dev: false, body: t, at: new Date().toISOString(), mine: true }; LOCAL.msgs.push(m); return { ok: true, msg: m }; },
};

/* ---------- drawing ---------- */
function face(k) { const i = ORDER.indexOf(k); return i < 0 ? '<i class="none"></i>' : `<i style="background-position:${-i * 32}px 0"></i>`; }
function row(m, prev) {
  const cont = prev && prev.name === m.name && !prev.dev === !m.dev && Date.parse(m.at) - Date.parse(prev.at) < 180000;
  const mod = C.me?.dev && !m.mine ? `<span class="cwMod"><button class="btn ol" data-hide="${m.id}">HIDE</button><button class="btn ol" data-mute="${m.id}">MUTE 24H</button></span>` : '';
  return `<div class="cwM${m.mine ? ' mine' : ''}${m.dev ? ' dev' : ''}${cont ? ' cont' : ''}" data-id="${m.id}"><div class="cwF">${face(m.hero)}</div><div class="cwB">`
    + (cont ? '' : `<div class="cwH"><b>${esc(m.name)}</b>${window.RiceTrial?.badge(m.b) || ''}${window.RokaxiWorld?.badge(m.rk || (m.mine && RokaxiWorld.beaten)) || ''}${m.dev ? '<em>DEV</em>' : ''}<time data-at="${esc(m.at)}">${ago(m.at)}</time>${mod}</div>`)
    + `<p class="cwP">${esc(m.body)}</p></div></div>`;
}
const nearEnd = () => L.scrollHeight - L.scrollTop - L.clientHeight < 60;
function draw(fresh = []) {
  const end = nearEnd() || !L.children.length;
  if (mode() === 'out') { L.innerHTML = NOTE + '<div class="cwEmpty">Connect your wallet to read and write in the chat.</div>'; return; }
  if (!C.msgs.length) { L.innerHTML = NOTE + `<div class="cwEmpty">${C.loaded ? 'No messages yet.<br>Be the first to say hi!' : 'Loading the chat...'}</div>`; return; }
  L.innerHTML = NOTE + '<div class="cwDay">' + (mode() === 'local' ? 'PRETEND ROOM · THE DEMO HAS NO REAL CHAT' : 'LAST 7 DAYS') + '</div>' + C.msgs.map((m, i) => row(m, C.msgs[i - 1])).join('');
  for (const id of fresh) L.querySelector(`.cwM[data-id="${id}"]`)?.classList.add('fresh');
  if (end) { L.scrollTop = L.scrollHeight; MORE.classList.remove('show'); } else if (fresh.length) MORE.classList.add('show');
}
function bar() {
  const m = mode(), me = C.me;
  if (m === 'out') { BAR.innerHTML = '<div class="cwLock">Your wallet is not connected.</div>'; return; }
  if (me && !me.name) { BAR.innerHTML = '<div class="cwLock">Pick a username to chat.</div>'; return; }
  if (me?.muted && Date.parse(me.muted) > Date.now()) { BAR.innerHTML = `<div class="cwLock">You are muted until ${new Date(me.muted).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.</div>`; return; }
  if (!C.live && !me?.dev) { BAR.innerHTML = '<div class="cwLock">The chat is closed for now.</div>'; return; }
  if (BAR.querySelector('input')) return;
  BAR.innerHTML = `<label class="cwIn"><input id="cwText" maxlength="${MAX}" autocomplete="off" spellcheck="false" placeholder="Say hi to everyone..." enterkeyhint="send"><span id="cwN">0/${MAX}</span></label><button class="cwSend ol" id="cwSend" aria-label="Send"></button>`;
  const I = $('cwText'), N = $('cwN'), box = BAR.querySelector('.cwIn');
  I.addEventListener('focus', () => box.classList.add('on')); I.addEventListener('blur', () => box.classList.remove('on'));
  I.addEventListener('input', () => { N.textContent = I.value.length + '/' + MAX; N.classList.toggle('hi', I.value.length > MAX - 20); });
  // typing never moves the hero or presses the game's keys
  for (const ev of ['keydown', 'keyup', 'keypress']) I.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') { e.preventDefault(); send(); } if (ev === 'keydown' && e.key === 'Escape') shut(); });
  $('cwSend').onclick = send;
}
function say(t, ok) { ERR.textContent = t || ''; ERR.classList.toggle('ok', !!ok); clearTimeout(C.err); if (t) C.err = setTimeout(() => (ERR.textContent = ''), 4000); }
function waitBtn() { const b = $('cwSend'); if (!b) return; const left = Math.ceil((C.wait - Date.now()) / 1000); b.classList.toggle('wait', left > 0); b.innerHTML = left > 0 ? `<span>${left}</span>` : ''; if (left > 0) setTimeout(waitBtn, 250); }

/* ---------- talking to the server ---------- */
function take(r, first) {
  if (!r) return;
  C.live = r.live !== false; C.me = r.me || C.me;
  const have = new Set(C.msgs.map((m) => m.id)), add = (r.msgs || []).filter((m) => !have.has(m.id)), gone = new Set(r.gone || []);
  const before = C.msgs.length;
  C.msgs = C.msgs.concat(add).filter((m) => !gone.has(m.id)).slice(-120);
  if (C.msgs.length) C.last = Math.max(C.last, C.msgs[C.msgs.length - 1].id);
  const changed = add.length || C.msgs.length !== before + add.length || first;
  C.loaded = true;
  if (changed) draw(first ? [] : add.map((m) => m.id));
  if (add.some((m) => !m.mine) && !first) sfx('tap');
  markSeen(C.last); bar();
}
async function pull(first) {
  if (C.busy || !shown()) return; C.busy = true;
  try { if (mode() === 'server') take(await PXCloud.chatList(first ? 0 : C.last), first); else if (mode() === 'local') take(local.list(first ? 0 : C.last), first); else { draw(); bar(); } }
  catch (e) { console.warn('chat', e); if (first) { L.innerHTML = NOTE + '<div class="cwEmpty">The chat could not load. Trying again...</div>'; } }
  C.busy = false;
}
const NO = { off: 'The chat is closed for now', name: 'Pick a username first', empty: '', long: MAX + ' letters at most', same: 'You just said that',
  link: 'Links can\'t be sent in the chat', wallet: 'Wallet addresses can\'t be sent in the chat' };
async function send() {
  const I = $('cwText'); if (!I) return; const t = I.value.replace(/\s+/g, ' ').trim();
  if (!t) return I.focus(); if (Date.now() < C.wait) return say('Wait ' + Math.ceil((C.wait - Date.now()) / 1000) + ' s');
  if (C.sending) return; C.sending = true; const gap = (C.me?.gap || 3) * 1000;
  try {
    const r = mode() === 'server' ? await PXCloud.chatSend(t) : local.send(t);
    if (r?.ok) { I.value = ''; I.dispatchEvent(new Event('input')); say(''); C.wait = Date.now() + gap; waitBtn(); sfx('coin'); take({ live: C.live, me: C.me, msgs: [r.msg] }); L.scrollTop = L.scrollHeight; MORE.classList.remove('show'); }
    else if (r?.no === 'slow') { C.wait = Date.now() + (r.wait || 3) * 1000; waitBtn(); say('Slow down: wait ' + (r.wait || 3) + ' s'); }
    else if (r?.no === 'muted') { C.me = { ...C.me, muted: r.until }; bar(); }
    else if (r?.no) { say(NO[r.no] ?? 'Not sent'); if (r.no === 'link' || r.no === 'wallet') sfx('err'); }
  } catch (e) { console.warn('chat send', e); say('Not sent: check your connection'); }
  C.sending = false; I.focus();
}
// developers: HIDE takes a message away for everyone, MUTE 24H silences its sender and hides their last hour
L.addEventListener('click', async (e) => {
  const h = e.target.closest('[data-hide]'), m = e.target.closest('[data-mute]');
  if (!h && !m) { const r = e.target.closest('.cwM'); if (r && C.me?.dev) { L.querySelectorAll('.cwM.sel').forEach((x) => x !== r && x.classList.remove('sel')); r.classList.toggle('sel'); } return; }
  const id = +(h || m).dataset[h ? 'hide' : 'mute'], msg = C.msgs.find((x) => x.id === id); if (!msg || mode() !== 'server') return;
  if (m && !confirm('Mute ' + msg.name + ' for 24 hours? Their messages of the last hour are hidden too.')) return;
  try { const r = h ? await PXCloud.chatHide(id) : await PXCloud.chatMute(id, 24, 'chat'); if (r?.ok) { C.msgs = C.msgs.filter((x) => (h ? x.id !== id : !(x.name === msg.name && Date.now() - Date.parse(x.at) < 3600e3))); draw(); say(h ? 'Message hidden' : msg.name + ' is muted for 24 hours', 1); } }
  catch (err) { say('Could not do that: ' + (err.message || err)); }
});
MORE.onclick = () => { L.scrollTop = L.scrollHeight; MORE.classList.remove('show'); };
L.addEventListener('scroll', () => { if (nearEnd()) MORE.classList.remove('show'); });

/* ---------- open, shut, and the dot while it is shut ---------- */
function open() { W.classList.add('show'); sfx('tap'); badge(0); draw(); bar(); pull(true); clearInterval(C.tm);
  C.tm = setInterval(() => { if (!document.hidden) pull(false); L.querySelectorAll('time[data-at]').forEach((t) => (t.textContent = ago(t.dataset.at))); }, 3500);
  setTimeout(() => { if (!matchMedia('(pointer:coarse)').matches) $('cwText')?.focus(); }, 60); }
function shut() { W.classList.remove('show'); clearInterval(C.tm); sfx('tap'); $('cwText')?.blur(); }
btn.onclick = () => (shown() ? shut() : open());
W.querySelector('.cwX').onclick = shut;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shown()) shut(); });
// while shut: every 30 seconds, how many new messages since the last one you saw
async function peek() { if (shown() || document.hidden || mode() !== 'server') return;
  try { const top = await PXCloud.chatPeek(), s = seen(); if (!s) { markSeen(top); return; } if (top > s) { const n = top - s; badge(n); } } catch (e) {} }
C.peekTm = setInterval(peek, 30000); setTimeout(peek, 8000);

window.Chat = { open, shut, C };
})();
