// PIXELORIA — the NEW LOOK: the Arena's hero models in the whole game, and the pieces the new interface needs.
// look.mjs lists the lines it changes in index.html. serve.mjs loads it on this PC; publish/add-look.mjs puts it on the website.
// Looks only: no stats, prices, drops or rules are touched here.
// Art: look/art/a-<hero>.png (tools/arena-hero-art.mjs), u-*.png (tools/arena-ui-art.mjs), g-*.png (tools/look-ui-art.mjs), all baked by Pixelorama.
const LOOK = (() => {
const DIR = 'look/art/', W = 144, H = 112, OX = 58, OY = 101; // one frame of a hero sheet; the feet stand on (OX, OY)
const ORDER = ['ren', 'mika', 'taro', 'kai', 'yuki', 'kuro', 'goro', 'aka', 'sora', 'rin', 'hikari', 'ryu'], ELS = ['fire', 'water', 'wind', 'light', 'dark'], RARS = ['R', 'E', 'L', 'M'];
const HEADX = { taro: 61, goro: 61 }, TOP = { ren: 23, aka: 20, ryu: 24, kuro: 26, taro: 37, goro: 28, kai: 32, rin: 33, mika: 33, hikari: 14, yuki: 27, sora: 28 }; // centre of the head (y 48 on every model) and the highest pixel, in frame 0
const IM = {}, im = (n) => { if (IM[n]) return IM[n]; const i = new Image(); i.src = DIR + n + '.png'; return (IM[n] = i); }, ok = (i) => i.complete && i.naturalWidth > 0;
for (const k of ORDER) im('a-' + k); for (const n of ['u-faces', 'u-ring', 'g-boss', 'g-band', 'u-level', 'u-level-f']) im(n);
const on = (k) => !!IM['a-' + k] && ok(IM['a-' + k]);
const tall = (k) => (on(k) ? OY - TOP[k] : 54); // how high the hero reaches above its feet
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- frames ---------- */
const FR = {};
function fr(k, i) { const key = k + i; if (FR[key]) return FR[key]; const c = cv(W, H); c.getContext('2d').drawImage(IM['a-' + k], i * W, 0, W, H, 0, 0, W, H); return (FR[key] = c); }
function flat(c, col) { const key = '__f' + col; if (c[key]) return c[key]; const o = cv(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height); return (c[key] = o); }
const idle = (t) => Math.floor(t * 6) % 6;
// the frame a hero shows now, from what the battle says about it. The clock is the battle's own, so x2 speed and pause follow
const SWING = [[13, .03], [14, .05], [15, .06], [16, .1], [17, .12]], CAST = [[18, .05], [19, .07], [20, .09], [21, .09], [22, .24]];
function frame(h) {
  const t = S.t, v = h.__v || (h.__v = { an: 0, at: -9, seq: SWING, hurt: -9, ko: -1 });
  if (h.ko) { if (v.ko < 0 || v.ko > t) v.ko = t; return Math.min(29, 26 + Math.floor((t - v.ko) * 9)); } v.ko = -1;
  if (h.animT > v.an + .001) { v.at = t; v.seq = h.casting > 0 ? CAST : SWING; } v.an = h.animT;
  let e = t - v.at; if (e >= 0) for (const [f, d] of v.seq) { if (e < d) return f; e -= d; }
  if (h.moving) return 6 + Math.floor(h.walk * 13) % 6;
  if (h.flash > 0 && t - v.hurt > 1) v.hurt = t; if (t - v.hurt >= 0 && t - v.hurt < .18) return t - v.hurt < .09 ? 24 : 25;
  if (S.phase === 'clear' && S.timer < 1.5) return 30 + Math.floor(t * 7 + h.hx * .1) % 4;
  return idle(t + h.hx * .061);
}
const put = (g, c, x, y, s = 1, flip) => { if (flip) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(c, -OX * s, Math.round(y - OY * s), W * s, H * s); g.restore(); } else g.drawImage(c, Math.round(x - OX * s), Math.round(y - OY * s), W * s, H * s); };
const shadow = (g, x, y, r) => { g.fillStyle = 'rgba(14,5,18,.42)'; x = Math.round(x); y = Math.round(y); g.fillRect(x - r + 3, y - 2, r * 2 - 6, 1); g.fillRect(x - r + 1, y - 1, r * 2 - 2, 1); g.fillRect(x - r, y, r * 2, 2); g.fillRect(x - r + 1, y + 2, r * 2 - 2, 1); g.fillRect(x - r + 3, y + 3, r * 2 - 6, 1); };

/* ---------- on the battlefield ---------- */
const WAS = { 218: 218, 176: 196, 134: 160, 90: 132 }, back = (h) => (WAS[h.hx] ?? h.hx) - h.hx; // how much further back than in the old line-up this hero stands
function hero(h) {
  const k = h.k; if (!on(k)) return false;
  const x = h.x, y = h.y, f = frame(h), c = fr(k, f), col = h.d.skill.c; shadow(ctx, x, y, h.ko ? 24 : 16);
  if (h.ko) { put(ctx, tintOf(c, 'ko2'), x, y); return true; }
  if (h.casting > 0) { // a ring at the feet and light rising in the skill's colour
    const a = Math.min(1, h.casting * 5), r = IM['u-ring']; if (ok(r)) { ctx.globalAlpha = a; ctx.drawImage(r, (2 + Math.floor(S.t * 12) % 4) * 64, 0, 64, 24, Math.round(x - 32), Math.round(y - 11), 64, 24); }
    ctx.fillStyle = col; for (let i = 0; i < 9; i++) { const q = (S.t * 2.4 + i * .37) % 1, w = i % 3 ? 1 : 2; ctx.globalAlpha = a * (1 - q) * .8; ctx.fillRect(Math.round(x - 24 + i * 6), Math.round(y - 8 - q * 58), w, Math.round(16 - q * 8)); } ctx.globalAlpha = 1; }
  if (h.d.rar !== 'R') put(ctx, rarOutline(c, RAR[h.d.rar].c), x, y);
  put(ctx, h.flash > 0 ? flat(c, '#ffffff') : c, x, y); drawAura(h, 'f');
  return true;
}
// a small health and energy bar over a fighter: rounded ink frame, lit filling, the last hits in a pale tone
const LAG = new WeakMap();
function barAt(x, y, w, hp, en, pal, who) { x = Math.round(x - w / 2); y = Math.round(y); const g = ctx, hgt = en == null ? 6 : 10, R = (c, a, b, d, e) => { g.fillStyle = c; g.fillRect(a, b, d, e); };
  R('#0e0716', x - 1, y, w + 2, hgt); R('#0e0716', x - 2, y + 1, w + 4, hgt - 2); R('#2c1024', x, y + 1, w, 4); R('#16060f', x, y + 1, w, 1); R('#401a34', x - 1, y + 2, 1, 2); R('#401a34', x + w, y + 2, 1, 2);
  let l = who ? LAG.get(who) ?? hp : hp; l = l > hp ? Math.max(hp, l - .012) : hp; if (who) LAG.set(who, l); const n = hp <= 0 ? 0 : Math.max(1, Math.round(w * hp)), m = Math.round(w * l);
  if (m > n) R('#ffe9d0', x + n, y + 1, m - n, 4);
  if (n) { R(pal[0], x, y + 1, n, 1); R(pal[1], x, y + 2, n, 2); R(pal[2], x, y + 4, n, 1); R(pal[1], x - 1, y + 2, 1, 2); if (n >= w) R(pal[1], x + w, y + 2, 1, 2); }
  if (en != null) { const q = Math.round(w * Math.min(1, en)), full = en >= 1, F = full && Math.floor(S.t * 6) % 2; R('#101a44', x, y + 6, w, 3); if (q) { R(full ? (F ? '#ffffff' : '#fff0a8') : '#a8e0ff', x, y + 6, q, 1); R(full ? (F ? '#fff0a8' : '#ffc23c') : '#4a96f4', x, y + 7, q, 1); R(full ? '#e08a2a' : '#2a5cc8', x, y + 8, q, 1); } } }
const GREEN = ['#c4ffb0', '#58d860', '#248a44'], AMBER = ['#fff0a0', '#f6b83c', '#a8641c'], RED = ['#ffb0a8', '#f04a5c', '#9c1c40'], TEAL = ['#e0fbff', '#7fd8f4', '#2f86b0'];
function bars() { for (const h of S.heroes) if (!h.ko && on(h.k)) { const f = h.hp / h.maxhp; barAt(h.x, h.y - Math.min(tall(h.k), 80) - 13, 28, f, h.energy / 100, f > .5 ? GREEN : f > .25 ? AMBER : RED, h); } }
function foeBar(e, w, y) { barAt(e.x, y - 2, w, e.hp / e.max, null, RED, e); if (e.maxShield > 0 && e.shield > 0) { const x = Math.round(e.x - w / 2); ctx.fillStyle = '#0e0716'; ctx.fillRect(x - 1, Math.round(y) - 5, w + 2, 4); ctx.fillStyle = TEAL[1]; ctx.fillRect(x, Math.round(y) - 4, Math.round(w * e.shield / e.maxShield), 2); } }
// the boss: one long bar under the stage plate, with its name; the pale part shows the last hits
let bossHp = 1, bossE = null;
function boss() { const e = S.enemies.find((q) => q.d.boss && (q.hp > 0 || q.dying)); if (!e) { bossE = null; return; } const i = IM['g-boss'], k = Math.max(0, e.hp / e.max); if (!ok(i)) return;
  if (bossE !== e) { bossE = e; bossHp = k; } bossHp = Math.max(k, bossHp - .006); const x = 155, y = 48, in0 = Math.min(1, Math.max(0, (500 - e.x) / 24 + .4)); if (in0 <= 0) return; ctx.globalAlpha = in0;
  ctx.drawImage(i, e.enraged ? 170 : 0, 0, 170, 30, x, y, 170, 30); const bx = x + 27, by = y + 15, w = 136, n = Math.round(w * k), m = Math.round(w * bossHp);
  ctx.fillStyle = '#ffe0c8'; ctx.fillRect(bx, by, m, 6); ['#ffd4cc', '#ff7c80', '#f04c62', '#e03a54', '#b82448', '#84163c'].forEach((q, j) => { ctx.fillStyle = q; ctx.fillRect(bx, by + j, n, 1); });
  ctx.fillStyle = 'rgba(14,7,22,.55)'; for (let q = 1; q < 10; q++) ctx.fillRect(bx + Math.round(w * q / 10), by, 1, 6);
  if (e.maxShield > 0 && e.shield > 0) { ctx.fillStyle = TEAL[1]; ctx.fillRect(bx, by - 2, Math.round(w * e.shield / e.maxShield), 2); }
  outlineText(e.d.name, bx + 1, y + 12, e.enraged ? '#ffb04a' : '#ffd8dc', 8, 'left'); outlineText(Math.ceil(k * 100) + '%', bx + w, y + 12, '#ffffff', 8, 'right'); ctx.globalAlpha = 1; }
// big words over the fight sit on a dark band with gold edges
function band(y, k) { const i = IM['g-band']; if (!ok(i)) return; const h = Math.max(2, Math.round(40 * k)); ctx.drawImage(i, 0, 0, 480, 40, 0, Math.round(y - h / 2), 480, h); }

/* ---------- pictures for the menus ---------- */
// a face in a 32x32 canvas (cards, rosters, results), or the whole hero, feet near the bottom, in a canvas as big as it needs
function portrait(k, c, full) { if (!on(k) || !ok(IM['u-faces'])) return false;
  if (full) { c.width = 84; c.height = 94; c.classList.add('lkFull'); stand(c.getContext('2d'), k, 40, 91, 0); }
  else { c.width = c.height = 32; c.classList.add('lkFace'); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(IM['u-faces'], ORDER.indexOf(k) * 32, 0, 32, 32, 0, 0, 32, 32); }
  return true; }
function stand(g, k, x, y, f, s = 1) { if (!on(k)) return false; g.imageSmoothingEnabled = false; put(g, fr(k, f), x, y, s); return true; }
// head and shoulders, cut to a box: the middle of the head sits at (cx, cy) of it
function bust(g, k, x, y, w, h, cx = w / 2, cy = h / 2, f = 0, s = 1) { if (!on(k)) return false; const hx = HEADX[k] || 60; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(fr(k, f), Math.round(x + cx - hx * s), Math.round(y + cy - 48 * s), W * s, H * s); g.restore(); return true; }
// canvases that keep breathing while they are on screen: <canvas class="lkLive" data-k="ryu" data-o="phase">
function alive() { const t = performance.now() / 1000; for (const c of document.querySelectorAll('canvas.lkLive')) { const k = c.dataset.k; if (!on(k) || !c.offsetParent || c.__own) continue; const win = +c.dataset.w || 0, f = win && t * 1000 < win ? 30 + Math.floor(t * 7) % 4 : idle(t + (+c.dataset.o || 0)); if (c.__f === f) continue; c.__f = f; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); stand(g, k, +c.dataset.x || 40, +c.dataset.y || c.height - 3, f); } }
setInterval(alive, 70);
const live = (k, w, h, x, y, css = '') => `<canvas class="lkLive" width="${w}" height="${h}" data-k="${k}" data-x="${x}" data-y="${y}" data-o="${(ORDER.indexOf(k) * .37).toFixed(2)}" style="width:${w * 2}px;height:${h * 2}px;${css}"></canvas>`;
// the info card's moving portrait
function inspect(g, u) { const k = u.k; if (!on(k)) return false; const f = frame(u), c = fr(k, f), x = 30, y = 52 + 24; if (u.d.rar !== 'R' && !u.ko) put(g, rarOutline(c, RAR[u.d.rar].c), x, y); put(g, u.ko ? tintOf(c, 'ko2') : u.flash > 0 ? flat(c, '#ffffff') : c, x, u.ko ? 54 : y); return true; }
// the summon film: the hero lands, breathes, then cheers
const film = (k, t) => fr(k, t < 1 ? idle(t) : 30 + Math.floor((t - 1) * 6) % 4);
// the tutorial's actors
function actor(g, a, j) { if (!on(a.k)) return false; let f; if (a.atk > 0) { const q = 1 - a.atk / a.atkD; f = q < .2 ? 13 : q < .4 ? 14 : q < .6 ? 15 : q < .85 ? 16 : 17; } else if (a.tx != null && Math.abs(a.tx - a.x) > 1) f = 6 + Math.floor(a.walk * 12) % 6; else if (a.jump > 0) f = 31; else f = idle(TV.t + a.hx);
  const s = a.sc / 2, c = fr(a.k, f), r = a.d.rar; if (a.aura && r && r !== 'R') put(g, rarOutline(c, RAR[r].c), a.x, a.y - j, s, a.flip); put(g, a.flash > 0 ? flat(c, '#ffffff') : c, a.x, a.y - j, s, a.flip); return true; }


/* ---------- even pixels ----------
   When the window is not a whole multiple of the art, plain scaling draws some pixels 2 dots wide and others 3: lines skip and letters break.
   So the page is laid out at the next whole size (zoom), the browser paints that, and the finished picture is scaled down smoothly: every pixel ends up the same size.
   A canvas is scaled by itself, so each full-screen canvas gets a twin at the whole size (the real one stays on top, unseen, for the taps). */
const EVEN = { n: 0, twins: new Map() };
function fit(k, d, turn, x, y) { const g = $('game'), art = k * d * 2, whole = Math.abs(art - Math.round(art)) < .004, soft = !whole && art < (PHONE.matches ? 4 : 6); // dots per art pixel
  const n = soft ? Math.ceil(art * 1.2) : 0, R = soft ? n / (2 * d) : 1; EVEN.n = n;
  g.style.zoom = soft ? R : ''; g.style.willChange = soft ? 'transform' : ''; g.style.transform = (turn ? 'rotate(90deg) ' : '') + 'scale(' + k / R + ')'; g.style.left = x / R + 'px'; g.style.top = y / R + 'px'; twins(); }
const BIG = '#c,#sumC,#tvC,canvas.sc';
function twins() { const n = EVEN.n, all = n ? [...document.querySelectorAll(BIG)] : []; for (const [c, t] of EVEN.twins) if (!all.includes(c)) { t.remove(); c.style.opacity = ''; EVEN.twins.delete(c); }
  for (const c of all) { let t = EVEN.twins.get(c); if (!t) { t = document.createElement('canvas'); t.className = 'lkTwin'; c.before(t); EVEN.twins.set(c, t); t.style.zIndex = getComputedStyle(c).zIndex; c.style.opacity = 0; } if (t.width !== c.width * n || t.height !== c.height * n) { t.width = c.width * n; t.height = c.height * n; } } }
(function copy() { requestAnimationFrame(copy); if (!EVEN.n) return; if ([...EVEN.twins].some(([c, t]) => t.width !== c.width * EVEN.n || t.height !== c.height * EVEN.n) || document.querySelectorAll(BIG).length !== EVEN.twins.size || [...EVEN.twins.keys()].some((c) => !c.isConnected)) twins();
  const top = [...EVEN.twins].filter(([c]) => c.offsetParent !== null || c.getClientRects().length); for (const [c, t] of EVEN.twins) { const see = top.some((q) => q[0] === c); t.style.display = see ? '' : 'none'; if (!see) continue; const g = t.getContext('2d'); g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'copy'; g.drawImage(c, 0, 0, t.width, t.height); } })();

// battle words in hard pixels: the browser draws small letters with soft edges, so each word is drawn once at 4 times its size, read at the middle of every pixel, inked, and kept
const WORDS = new Map();
function word(g, s, x, y, col, size, align = 'center') { s = String(s); if (!s) return true; const key = s + '|' + col + '|' + size; let c = WORDS.get(key);
  if (!c) { if (!/^#[0-9a-f]{3,6}$/i.test(col) || !document.fonts.check('8px "Press Start 2P"')) return false; const o = size >= 14 ? 2 : 1, p = o + 1, t = cv(8, 8), m = t.getContext('2d'), font = size + 'px "Press Start 2P", monospace'; m.font = font; const w = Math.ceil(m.measureText(s).width) + p * 2, h = Math.ceil(size * 1.25) + p * 2; t.width = w; t.height = h;
    const B4 = cv(w * 4, h * 4), b = B4.getContext('2d', { willReadFrequently: true }); b.font = size * 4 + 'px "Press Start 2P", monospace'; b.fillStyle = '#fff'; b.fillText(s, p * 4, (p + size) * 4); const big = b.getImageData(0, 0, w * 4, h * 4).data, on = new Uint8Array(w * h); for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { let z = 0; for (const j of [1, 2]) for (const k of [1, 2]) z += big[((Y * 4 + j) * w * 4 + X * 4 + k) * 4 + 3]; on[Y * w + X] = z > 510 ? 1 : 0; }
    const q = t.getContext('2d'), a = q.createImageData(w, h), d = a.data;
    const full = col.length === 4 ? '#' + [...col.slice(1)].map((z) => z + z).join('') : col, C = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16)); let top = h, bot = 0; for (let i = 0; i < w * h; i++) if (on[i]) { const r = i / w | 0; top = Math.min(top, r); bot = Math.max(bot, r); }
    for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { const i = Y * w + X; let v = null; if (on[i]) { const u = (Y - top) / Math.max(1, bot - top), f = u > .62 ? .8 : 1; v = C.map((z) => z * f); } else { ink: for (let j = -o; j <= o; j++) for (let k = -o; k <= o; k++) { const A = X + k, B = Y + j; if (A >= 0 && B >= 0 && A < w && B < h && on[B * w + A]) { v = [14, 7, 22]; break ink; } } } d[i * 4 + 3] = v ? 255 : 0; if (v) { d[i * 4] = v[0]; d[i * 4 + 1] = v[1]; d[i * 4 + 2] = v[2]; } }
    q.putImageData(a, 0, 0); c = { t, p, w: w - p * 2, size }; if (WORDS.size > 400) WORDS.delete(WORDS.keys().next().value); WORDS.set(key, c); }
  g.drawImage(c.t, Math.round(align === 'left' ? x : align === 'right' ? x - c.w : x - c.w / 2) - c.p, Math.round(y) - c.p - size); return true; }

/* ---------- pieces of the menus ---------- */
const MENU_N = ['PREMIUM', 'STAGE', 'HEROES', 'SHOP', 'MARKET', 'ARENA', 'ITEMS', 'GAMES']; // the tiles of h-menu.png
const arena = () => { if (window.ArenaDraft) { sfx('up'); ArenaDraft.open(); } else { toast('⚔ The ARENA opens soon'); sfx('no'); } };
// the bars of a battle card, in whole art pixels: 47 wide (30 on the narrow cards), the first ones under the heart
function cardHp(c, h) { const W = game.classList.contains("narrow") ? 30 : 47, f = Math.max(0, h.hp / h.maxhp), n = f > 0 ? Math.max(5, Math.round(W * f)) : 0, m = Math.round(W * Math.min(100, h.energy) / 100), key = W + "|" + n + "|" + m; if (c.__k === key) return; c.__k = key;
  for (const q of ['.hp i', '.hp u']) c.querySelector(q).style.width = n * 2 + 'px'; c.querySelector('.en i').style.width = (m < 2 ? 0 : m * 2) + 'px'; c.classList.toggle('mid', f <= .5 && f > .25); c.classList.toggle('low', f <= .25 && f > 0); }
const menu = (n) => '<i class="lkM" style="background-position-x:' + -56 * MENU_N.indexOf(n) + 'px"></i><span class="n">' + n + '</span>';
// a word that does not fit its button (another language, a long name) gets closer, then smaller letters. It waits a moment, so the translation is in
const snug = (L) => requestAnimationFrame(() => { for (const e of L) { e.style.letterSpacing = e.style.fontSize = ''; const out = () => e.scrollWidth > e.clientWidth; for (let i = 0; i > -3 && out(); i--) e.style.letterSpacing = i + 'px'; for (let f = 15; f > 9 && out(); f--) e.style.fontSize = f + 'px'; } });
// a word on the corner of a button on the left: NEW, SALE, SOON. Without a word it goes away
function tag(id, t, c = '') { const b = document.getElementById(id); if (!b) return; let s = b.querySelector('.mkBdg'); if (!t) return void s?.remove(); if (!s) { s = document.createElement('span'); b.append(s); } if (s.dataset.t === t) return; s.dataset.t = t; s.className = 'mkBdg ol ' + c; s.textContent = t; }
const el = (e) => '<i class="lkE ' + e + '"></i>';
// the hero page: the hero on its element's stage, what it is, its skill
function sheet(k, { own, st, d, E, B }) { const P = own && window.PxItems, sk = d.skill.m * (1 + gearOf(k, 'skill')), r = RAR[d.rar], row = (i, h, c = '') => '<div class="r" style="top:' + (P ? 4 + Math.round(i * 20) : 6 + i * 22) + 'px;' + c + '">' + h + '</div>', weak = Object.keys(BEATS).find((e) => BEATS[e] === d.elem);
  return ic('<div class="hdA inset ol' + (P ? ' gear' : '') + '"><div class="st" style="background-position-x:' + -152 * ELS.indexOf(d.elem) + 'px"><canvas class="lkLv" width="76" height="88"></canvas>' + live(k, 76, 98, 38, 88) + '<canvas class="lkLv f" width="76" height="88"></canvas><span class="lvT ol"></span></div><div class="tmw"></div>' +
    row(0, d.name, "font-family:'Press Start 2P',monospace;color:" + r.c) + row(1, d.title, 'color:#cfc8ff') + row(2, r.n, 'color:' + r.c) + row(3, el(d.elem) + E.n, 'color:' + E.c) + row(4, (d.melee ? 'MELEE' : 'RANGED') + (d.heal ? ' · HEALER' : '')) +
    row(5.2, '❤<span class="sv hp" style="color:#7dff8a">' + fmtT(st.hp) + '</span>') + row(6.2, '⚔<span class="sv atk" style="color:#ffc46a">' + fmtT(Math.round(st.atk)) + '</span>') + row(7.4, 'BEATS ' + el(BEATS[d.elem]), 'color:#8fe0a0') + row(8.6, 'WEAK TO ' + el(weak), 'color:#ff9aa4') + (P ? '<button class="btn ol gearB" data-k="' + k + '">' + P.sign('bag') + 'ITEMS ' + P.count(k) + '/6</button>' : '') + '</div>' +
    '<div class="hdS inset ol"><i class="k" style="background-position-x:' + -64 * ORDER.indexOf(k) + 'px"></i><div class="a">SKILL DAMAGE</div><div class="b" style="color:#ffe08a">x' + d.skill.m + ' ATK</div><div class="c">' + fmtT(Math.round(st.atk * sk)) + '</div><div class="n" style="color:' + d.skill.c + '">' + d.skill.n + '</div><div class="d">' + (SK_INFO[d.skill.fx] || '') + '</div><div class="w">+30% VS ' + el(BEATS[d.elem]) + '<span style="color:' + B.c + '">' + B.n + '</span></div></div>' +
    (own ? '<div class="trks"></div>' : '<div class="lkNo inset ol">You do not have ' + d.name + ' yet.<br>Summon to find this hero.<br><button class="btn ol">SUMMON</button></div>')); }
// a page that was built aside goes into the one on screen: only what differs is touched, so pictures, buttons and moves that stay the same go on
function morph(a, b) { const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => { const o = A[i]; if (!o) return void a.append(n);
    if (o.nodeName !== n.nodeName || (n.nodeName === 'CANVAS' && o.outerHTML !== n.outerHTML)) return void o.replaceWith(n); // a canvas for another hero starts empty
    if (n.nodeName === 'CANVAS' && !/lkL/.test(n.className)) { const g = o.getContext('2d'); g.clearRect(0, 0, o.width, o.height); g.drawImage(n, 0, 0); } // a portrait is drawn once, the live hero and the light draw themselves
    if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name); for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    if (o.onclick !== n.onclick) o.onclick = n.onclick; morph(o, n); });
  for (const o of A.slice(B.length)) o.remove(); if (a.id && a.contains(document.activeElement)) document.activeElement.blur(); } // the pressed button keeps no focus, as before: Space or Enter must not spend again

/* ---------- LEVEL UP on the hero page ----------
   The hero flashes, hops and cheers in a column of light; the new numbers jump and say how much came on top. The light is drawn in tools/level-art.mjs: u-level.png behind
   the hero, u-level-f.png in front, 16 frames at 20 a second. Every press lights its own, and the ones before it play to their end: quick presses add up instead of cutting each other off. */
const LV = { n: 16, ms: 50, hop: [2, 4, 4, 3, 1], runs: [], k: '', was: null, from: 0, key: '', raf: 0, say: false }, CALM = matchMedia('(prefers-reduced-motion: reduce)');
function levelUp(k, was) { if (LV.k !== k || !LV.runs.length) Object.assign(LV, { k, was, runs: [], from: performance.now() });
  LV.runs.push({ at: 0, soft: LV.runs.length > 0 }); LV.runs = LV.runs.slice(-4); LV.say = true; LV.raf ||= requestAnimationFrame(lvDraw); return true; } // the page is filled first: the light starts in the same picture as the new numbers
function lvDraw(t) { LV.raf = 0; const st = document.querySelector('#hd .st'), c = st?.querySelector('.lkLive'); if (!c) return void (LV.runs = []);
  const G = [...st.querySelectorAll('.lkLv')].map((q) => q.getContext('2d')), k = LV.k; for (const r of LV.runs) r.at ||= t; LV.runs = LV.runs.filter((r) => t - r.at < LV.n * LV.ms);
  if (!LV.runs.length || c.dataset.k !== k || !c.offsetParent) { LV.runs = []; LV.key = ''; for (const g of G) g.clearRect(0, 0, 76, 88); c.__own = false; c.__f = -1; return alive(); }
  if (LV.say) { LV.say = false; lvSay(st); } LV.raf = requestAnimationFrame(lvDraw); if (CALM.matches) return;
  const F = LV.runs.map((r) => Math.floor((t - r.at) / LV.ms)), pose = 30 + Math.floor((t - LV.from) / 110) % 4, key = F + '|' + pose + LV.runs.at(-1).at; if (key === LV.key) return; LV.key = key; c.__own = true;
  G.forEach((g, n) => { const i = IM[n ? 'u-level-f' : 'u-level']; g.clearRect(0, 0, 76, 88); if (ok(i)) for (const f of F) g.drawImage(i, f * 76, 0, 76, 88, 0, 0, 76, 88); });
  const f = F.at(-1), soft = LV.runs.at(-1).soft, g = c.getContext('2d'), h = fr(k, pose), y = 88 - Math.min(LV.hop[f] || 0, 88 - tall(k)); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; // a tall crown must not leave the canvas
  if (!f && !soft) return put(g, flat(h, '#ffffff'), 38, y); // white for one frame, but only on the first of many presses
  if (f < 7) put(g, rarOutline(h, f < 4 ? '#fff4bc' : '#ffd84a'), 38, y); put(g, h, 38, y); if (f < 2) { g.globalAlpha = .4; put(g, flat(h, '#fff4bc'), 38, y); g.globalAlpha = 1; } }
const STEP = (L, ms) => [L.map(([offset, y, more]) => ({ offset, transform: y ? 'translateY(' + y + 'px)' : 'none', easing: 'step-end', ...more })), ms]; // moves in whole art pixels, like the art
const lvNum = (n) => '+' + (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.floor(n / 1e3) + 'K' : n.toLocaleString());
function lvSay(st) { const A = st.parentNode, T = document.querySelector('#hd .trk'), now = heroStats(LV.k), lv = S.owned[LV.k], again = LV.runs.length > 1, W1 = { color: '#ffffff' }, ON = { opacity: 1 };
  const jump = (e) => e?.animate(...STEP([[0, -4, W1], [.2, -6, W1], [.45, -2, W1], [.65, 0, W1], [1, 0, W1]], 260));
  const tag = st.querySelector('.lvT'); tag.textContent = 'LV ' + lv; tag.animate(...STEP([[0, again ? -2 : 6, ON], [.06, -4, ON], [.14, -2, ON], [.2, 0, ON], [.9, 0, { opacity: .5 }], [1, 0, { opacity: 0 }]], 900));
  for (const [s, a, b] of [['hp', LV.was.hp, now.hp], ['atk', Math.round(LV.was.atk), Math.round(now.atk)]]) { const e = A.querySelector('.sv.' + s); jump(e); if (b <= a) continue; // how much since the first of these presses
    const p = document.createElement('span'); p.className = 'lvP ol'; p.textContent = lvNum(b - a); e.parentNode.append(p); p.animate(...STEP([[0, again ? -2 : 4, ON], [.06, again ? -4 : 0, ON], [.12, -2, ON], [.2, 0, ON], [.9, 0, { opacity: .5 }], [1, 0, { opacity: 0 }]], 900)).onfinish = () => p.remove(); }
  jump(document.querySelector('#hl .sel .l')); jump(T?.querySelector('.tv')); const i = T?.querySelector('.tb i'), cap = maxLv(LV.k); i?.animate([{ width: (lv - 1) / cap * 100 + '%', filter: 'brightness(1.9)' }, { width: lv / cap * 100 + '%', filter: 'brightness(1.9)' }], { duration: 220, easing: 'steps(4)' }); }

// one world on the stage map
const CROP = [-250, -220, -230, -236, -196];
function world(W, wi) { const n = S.team.length, need = WORLD_NEED[wi];
  return ic('<div class="bgi" style="background-image:url(sprites/bg-' + (wi + 1) + '.png);background-position:-40px ' + CROP[wi] + 'px"></div><div class="shade"></div>' + (ENEMY[W.boss].look.big ? (wi < topWorld() ? '<canvas class="boss b1" width="120" height="112"></canvas>' : '<canvas class="boss bb" width="92" height="58"></canvas>') : '<canvas class="boss" width="60" height="48"></canvas>') + '' +
    '<div class="wn ol">WORLD ' + (wi + 1) + ' · ' + W.n + '</div><div class="wi ol">SHARD LUCK <span style="color:#e3a6ff">🔷' + (W.fee ? '' : shardPct(wi * 50 + 5) + ' - ') + shardPct(wi * 50 + 50) + '</span>' + (W.pay ? ' · <span>SHARDS</span> <span style="color:#e3a6ff">+' + Math.round(W.pay * 100) + '%</span>' : '') + (W.pay && wi < topWorld() ? ' · <span>EARNINGS</span> <span style="color:#ffd84a">+' + Math.round(W.pay * 100) + '%</span>' : '') + (wi && !(W.pay && n >= need) ? ' · <span style="color:' + (n < need ? '#ff9a3d' : '#7dff8a') + '">NEEDS ' + need + ' HEROES (' + Math.min(n, need) + '/' + need + ')</span>' : '') + '</div>' +
    '<div class="bn ol"><small>BOSS</small>' + ENEMY[W.boss].name + '</div><div class="stg"></div><div class="fr"></div>'); }
function bossPic(c, k) { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const o = ENEMY[k].look;
  if (o.big) { const s = SP[o.id + '|idle0']; if (!s) { setTimeout(() => c.isConnected && bossPic(c, k), 200); return; } const t = c.height > 60; g.drawImage(s, (t ? 58 : 40) - s.ax, (t ? 110 : 3 + ENEMY[k].h - o.big.cut) - s.ay); return; } // a bigger sheet (loadBig): head and shoulders on a closed world, all of it on an open one
  g.drawImage(SP[o.id + '|idle0'] || sprite(o, '0-idle'), 0, 0); }
// the summon banner's three heroes, on their daises
const moon = () => live('hikari', 84, 100, 40, 97, 'left:104px;top:-8px') + live('kuro', 84, 100, 40, 97, 'left:392px;top:-8px') + live('ryu', 84, 100, 40, 97, 'left:248px;top:-2px');
// shop pictures: one hero, or three shoulder to shoulder
function bustCv(k, i, n) { const c = cv(n > 1 ? 46 : 70, 62); bust(c.getContext('2d'), k, 0, 0, c.width, 62, n > 1 ? 23 : 34, 30); c.style.cssText = 'width:' + c.width * 2 + 'px;height:124px;align-self:flex-end;' + (n > 1 ? 'margin:0 -8px;z-index:' + (i === 1 ? 1 : 0) : ''); return c; }

// once the sheets are here, whatever was drawn with the old art is drawn again
Promise.all(Object.values(IM).map((i) => i.decode().catch(() => {}))).then(() => { TINT.ko2 = 'grayscale(.75) brightness(.6)'; if (typeof buildCards === 'function' && S.heroes) buildCards(); });
return { on, tall, back, hero, bars, foeBar, boss, band, portrait, stand, bust, live, alive, morph, levelUp, inspect, film, actor, menu, tag, snug, arena, cardHp, word, fit, EVEN, el, sheet, world, bossPic, moon, bustCv, fr, W, H, OX, OY, DIR, ORDER, ELS, RARS, barAt };
})();
