// PIXELORIA — the light show when an Arena Chest gives a LEGEND, MYTHIC or CROWN item.
// Two pixel canvases around the item: one behind it (rays, pillar, laurel / fire / wings, lightning, fireworks), one in front (what flies past, the flash).
// look/items.js decides when things happen; this file draws them. Pictures: tools/win-art.mjs, baked by Pixelorama into look/item-art/i-w*.png.
(() => {
const DIR = 'look/item-art/', SZ = { word: [256, 44], 'rays-L': [300, 300], 'rays-M': [300, 300], 'rays-C': [300, 300], burst: [200, 200], ring: [260, 260], beam: [120, 270], wreath: [220, 150], flame: [230, 190], wing: [300, 160], bolt: [90, 270], fire: [90, 90], bits: [16, 16] };
const BIT = { coin: [0, 6], star: [6, 5], ember: [11, 4], conf0: [15, 4], conf1: [19, 4], conf2: [23, 4], conf3: [27, 4], conf4: [31, 4], crown: [35, 4], gem0: [39, 4], gem1: [43, 4], gem2: [47, 4] };
const IMG = {}, RK = 'LMC', TINT = { L: '#3a2408', M: '#3a0618', C: '#1c1250' }, FLASH = { L: '#fff0b0', M: '#ffc0a0', C: '#ffffff' };
let ready = null; const load = () => (ready ||= Promise.all(Object.keys(SZ).map((n) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = DIR + 'i-w' + n + '.png'; IMG[n] = i; }))));
const calm = matchMedia('(prefers-reduced-motion: reduce)'), rnd = (a, b) => a + Math.random() * (b - a), any = (L) => L[Math.floor(Math.random() * L.length)];
const CX = 240, CHEST = 140, ITEM = 84; // in the 480x270 picture: the middle, the chest, the item

/* ---------- sounds, from the game's own two makers ---------- */
if (typeof SFX === 'object') Object.assign(SFX, {
  winL: () => { tone(98, .5, 'sine', .28, .4); noise(.35, .14, 1800); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .42, 'triangle', .1, 1, .05 + i * .075)); [1047, 1319, 1568].forEach((f) => tone(f, 1.1, 'triangle', .05, 1, .55)); for (let i = 0; i < 10; i++) tone(1760 + (i * 367) % 900, .07, 'square', .022, 1, .6 + i * .085); },
  winM: () => { noise(.9, .26, 120); tone(62, 1.1, 'sawtooth', .16, .6); [294, 370, 440, 587, 740, 880, 1175].forEach((f, i) => tone(f, .4, 'square', .045, 1, .12 + i * .08)); [587, 740, 880, 1175].forEach((f) => tone(f, 1.6, 'triangle', .055, 1, .72)); tone(147, 1.9, 'sawtooth', .06, 1, .72); },
  winC: () => { noise(.7, .2, 200); tone(55, 1.4, 'sine', .3, .5); [392, 494, 587, 784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, .5, 'triangle', .085, 1, .08 + i * .09)); [[392, 494, 587], [440, 554, 659], [494, 622, 740, 988]].forEach((H, k) => H.forEach((f) => { tone(f * 2, k === 2 ? 2.4 : .42, 'triangle', .05, 1, .9 + k * .38); tone(f, k === 2 ? 2.4 : .42, 'square', .018, 1, .9 + k * .38); })); for (let i = 0; i < 14; i++) tone(2093 + (i * 523) % 1400, .1, 'sine', .035, 1, 1.75 + i * .09); },
  winRise: () => { tone(220, .7, 'triangle', .1, 5); tone(110, .7, 'sawtooth', .04, 5); noise(.6, .05, 3000); },
  winBolt: () => { noise(.3, .16, 900); tone(70, .4, 'sawtooth', .09, .6); }, winPop: () => { noise(.25, .07, 700); tone(1400, .18, 'triangle', .03, .5); },
});
[0, 1, 2].forEach((k) => { if (typeof SFX === 'object') SFX['winKnock' + k] = () => { noise(.12, .2, 90); tone(82 + k * 16, .3, 'sine', .3, .5); [330, 415, 523].slice(0, k + 1).forEach((f) => tone(f * (1 + k * .25), .5, 'triangle', .07, 1.5, .03)); }; });

/* ---------- the stage ---------- */
function stage(o, bare) { // bare: without the laurel, the fire or the wings around the item (the Pioneer Pack brings its own)
  load(); const num = (n) => Math.max(0, Math.min(400, parseFloat(getComputedStyle(o).getPropertyValue(n)) || 0)), ex = num('--ex') + 8, ey = num('--ey') + 8, W = Math.ceil((960 + ex * 2) / 2), H = Math.ceil((540 + ey * 2) / 2), ox = Math.round(ex / 2), oy = Math.round(ey / 2);
  const mk = (z) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.style.cssText = `position:absolute;left:${-ox * 2}px;top:${-oy * 2}px;width:${W * 2}px;height:${H * 2}px;image-rendering:pixelated;pointer-events:none;z-index:${z}`; c.className = 'winC'; o.append(c); return c.getContext('2d'); };
  const B = mk(0), F = mk(5), soft = calm.matches; let t = 0, last = 0, mode = '', r = 'L', hint = null, hit = -1, beam = -1, shake = 0, flash = 0, flashC = '#fff', P = [], A = [], next = 0, gone = false; // P: what flies · A: pictures that play once
  const put = (g, n, f, x, y, a = 1, z = 1) => { const i = IMG[n], [w, h] = SZ[n]; if (a <= 0 || !i?.naturalWidth) return; g.globalAlpha = Math.min(1, a); g.drawImage(i, f * w, 0, w, h, Math.round(x - w * z / 2) + ox, Math.round(y - h * z / 2) + oy, w * z, h * z); };
  const bit = (k, x, y, vx, vy, o2 = {}) => { if (P.length < 260) P.push({ k, x, y, vx, vy, g: 0, life: 3, t: 0, sp: rnd(7, 14), f: Math.random() * 9, back: false, ...o2 }); };
  const once = (n, from, count, x, y, o2 = {}) => A.push({ n, from, count, x, y, t: -(o2.wait || 0), fps: 14, z: 1, a: 1, ...o2 });
  const gather = { L: ['star', 'coin'], M: ['ember', 'star'], C: ['gem0', 'gem1', 'gem2', 'star'] };
  const api = {
    // the light that leaks out of the chest; every knock can be one rarity better than the one before
    knock(q) { hint = q; mode = 'tease'; shake = 5; flash = .4; flashC = FLASH[q]; once('ring', RK.indexOf(q) * 7, 7, CX, CHEST, { fps: 18 }); for (let i = 0; i < 18; i++) { const a = rnd(0, 6.28), s = rnd(60, 150); bit(any(gather[q]), CX, CHEST - 10, Math.cos(a) * s, Math.sin(a) * s - 50, { g: 190, life: rnd(.6, 1.1) }); } },
    hush() { mode = 'hush'; },
    open(q) { r = q; mode = 'open'; beam = 0; shake = 6; flash = .7; flashC = FLASH[q]; },
    // the item lands in the middle of everything
    win(q) {
      r = q; const n = RK.indexOf(q); mode = 'win'; hit = 0; if (beam < 0) beam = .5; P = P.filter((p) => !p.back); shake = 7 + n * 3; flash = 1; flashC = FLASH[q]; next = 0;
      once('burst', n * 8, 8, CX, ITEM); if (n) once('burst', n * 8, 8, CX, ITEM, { z: 2, fps: 11, a: .55 }); once('ring', n * 7, 7, CX, ITEM); once('ring', n * 7, 7, CX, ITEM, { wait: .18, z: 2, fps: 12 }); if (n) once('ring', n * 7, 7, CX, ITEM, { wait: .42, z: 2 });
      const K = { L: ['coin', 'coin', 'coin', 'star'], M: ['ember', 'ember', 'star', 'gem1', 'conf1'], C: ['conf0', 'conf1', 'conf2', 'conf3', 'conf4', 'crown', 'gem0', 'gem1', 'gem2', 'star'] }[q];
      for (let i = 0; i < 70 + n * 25; i++) { const a = rnd(0, 6.28), s = rnd(70, 250); bit(any(K), CX, ITEM, Math.cos(a) * s * 1.25, Math.sin(a) * s - 70, { g: 190, life: rnd(1.1, 2.2), drag: q === 'C' ? 1.1 : .5 }); }
      if (q === 'M') [[-150, 0], [150, .16], [-95, .42], [110, .75], [-190, 1.2]].forEach(([x, w], i) => once('bolt', (i % 2) * 3, 3, CX + x, 135, { wait: w, fps: 9, snd: i ? 'winBolt' : '' }));
    },
    stop() { gone = true; },
  };
  function idle(dt) { // after the big moment it goes on quietly, so there is no rush to leave
    next -= dt; if (next > 0) return; const early = hit < 3, side = () => (Math.random() < .5 ? rnd(-ox, 120) : rnd(360, 480 + ox));
    if (r === 'L') { next = early ? .03 : .14; bit(Math.random() < .75 ? 'coin' : 'star', early ? rnd(-ox, 480 + ox) : side(), -oy - 10, rnd(-8, 8), rnd(50, 90), { g: 110, life: 4, back: true }); }
    else if (r === 'M') { next = early ? .025 : .07; bit('ember', early ? rnd(-ox, 480 + ox) : side(), 280 + oy, rnd(-14, 14), rnd(-130, -60), { g: -14, life: rnd(1.6, 3), back: true, sway: 14, sp: 1.6, f: 0, end: true }); }
    else { next = early ? .035 : .12; bit(any(['conf0', 'conf1', 'conf2', 'conf3', 'conf4', 'crown', 'star']), early ? rnd(-ox, 480 + ox) : side(), -oy - 10, rnd(-10, 10), rnd(34, 62), { g: 8, life: 8, back: true, sway: 20 }); if (Math.random() < (early ? .12 : .06)) { const q = Math.floor(rnd(0, 4)), x = Math.random() < .5 ? rnd(20, 120) : rnd(360, 460); once('fire', q * 8, 8, x, rnd(30, 120), { fps: 11, snd: early ? 'winPop' : '' }); } }
  }
  function draw(dt) {
    t += dt; B.globalAlpha = F.globalAlpha = 1; B.clearRect(0, 0, W, H); F.clearRect(0, 0, W, H); const won = mode === 'win', q = won || mode === 'open' ? r : hint, fr = Math.floor(t * 9) % 8;
    if (q) { B.globalAlpha = mode === 'hush' ? .2 : .55; B.fillStyle = TINT[q]; B.fillRect(0, 0, W, H); }
    if (mode === 'tease') { put(B, 'rays-' + q, fr, CX, CHEST, .3 + .16 * Math.sin(t * 9)); if (Math.random() < dt * 34) { const a = rnd(0, 6.28), d = rnd(110, 190); bit(any(gather[q]), CX + Math.cos(a) * d, CHEST + Math.sin(a) * d * .8, -Math.cos(a) * d / .8, -Math.sin(a) * d * .8 / .8, { life: .78, back: true }); } }
    if (mode === 'open') put(B, 'rays-' + q, fr, CX, CHEST, .9);
    if (won) { hit += dt; put(B, 'rays-' + r, fr, CX, ITEM, 1, 1); if (hit < 1.2) put(B, 'rays-' + r, (fr + 3) % 8, CX, ITEM, .5 * (1.2 - hit), 2); idle(dt); }
    if (beam >= 0) { beam += dt; const a = won ? 1 - hit / .7 : 1, w = Math.min(120, 10 + beam * 420) * Math.max(.25, Math.min(1, a + .2)); if (a > 0) { B.save(); B.beginPath(); B.rect(Math.round(CX + ox - w / 2), 0, Math.round(w), H); B.clip(); for (const y of oy > 6 ? [-135, 135] : [135]) put(B, 'beam', RK.indexOf(r) * 4 + Math.floor(t * 12) % 4, CX, y, a); B.restore(); } else beam = -1; }
    for (const a of A) { a.t += dt; if (a.t >= 0 && a.snd) { sfx(a.snd); if (a.n === 'bolt') { shake = Math.max(shake, 4); flash = Math.max(flash, .22); } a.snd = ''; } const f = Math.floor(a.t * a.fps); if (f >= a.count) a.dead = true; else if (a.t >= 0) put(B, a.n, a.from + f, a.x, a.y, a.a, a.z); } A = A.filter((a) => !a.dead);
    if (won && hit > .06 && !bare) { const k = Math.min(1, (hit - .06) / .3), [n, f, x, y] = r === 'L' ? ['wreath', Math.floor(t * 6) % 4, CX, ITEM + 3] : r === 'M' ? ['flame', Math.floor(t * 12) % 8, CX, ITEM - 23] : ['wing', Math.floor(t * 6) % 4, CX, ITEM - 4]; B.save(); B.beginPath(); const w = Math.round(SZ[n][0] * k / 2) * 2, h = Math.round(SZ[n][1] * k / 2) * 2; B.rect(Math.round(x + ox - w / 2), Math.round(y + oy - h / 2) - 2, w, h + 4); B.clip(); put(B, n, f, x, y); B.restore(); }
    for (const p of P) { p.t += dt; p.vy += p.g * dt; if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; } p.x += (p.vx + (p.sway ? Math.sin(p.t * 3 + p.f) * p.sway : 0)) * dt; p.y += p.vy * dt; if (p.t > p.life || p.y > 290 + oy || (p.g < 0 && p.y < -20 - oy)) { p.dead = true; continue; } const [a, n] = BIT[p.k], left = p.life - p.t; if (left < .35 && Math.floor(p.t * 30) % 2) continue; put(p.back ? B : F, 'bits', a + (p.end ? Math.min(n - 1, Math.floor(p.t / p.life * n)) : Math.floor(p.t * p.sp + p.f) % n), p.x, p.y); } P = P.filter((p) => !p.dead);
    if (flash > 0) { F.globalAlpha = Math.min(soft ? .25 : .92, flash); F.fillStyle = flashC; F.fillRect(0, 0, W, H); flash -= dt * (flash > .6 ? 2.6 : 1.9); }
    shake = Math.max(0, shake - dt * 14); const s = soft ? 0 : shake; o.style.transform = s > .5 ? `translate(${Math.round(rnd(-s, s) / 2) * 2}px,${Math.round(rnd(-s, s) / 2) * 2}px)` : '';
  }
  const run = (now) => { if (gone || !o.isConnected) return; const dt = (now - last) / 1000; if (dt >= .031) { last = now; draw(Math.min(.1, dt)); } requestAnimationFrame(run); }; last = performance.now(); requestAnimationFrame(run);
  return api;
}
// the big word, 3 of them in one row
const word = (q) => `<i class="pic" style="width:512px;height:88px;background:url(${DIR}i-wword.png) ${-RK.indexOf(q) * 512}px 0/1536px 88px no-repeat"></i>`;
window.ItemWin = { load, stage, word };
})();
