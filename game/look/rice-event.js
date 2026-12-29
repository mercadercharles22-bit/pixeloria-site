(() => {
  const T = window.Tower && Tower.kit; if (!T || window.RiceTrial) return;
  const EA = 'look/event-art/', TA = 'look/tower-art/', { VW, VH, RW, GY, IMG, ok, fx, num, puff, sparks, move, mob, word, nword, shadow, flat, hurtHero, modal } = T;
  const $ = (id) => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), toward = (v, w, d) => (v < w ? Math.min(w, v + d) : Math.max(w, v - d));
  const run = () => Tower.run, mmss = (s) => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0');
  let had = false; const art = () => { if (had) return; had = true; for (const n of ['e-emperor', 'e-emperor-rage', 'e-guard', 'e-archer', 'e-fall', 'e-mark', 'e-shot', 'e-dome', 'e-badges', 'c-stage', 'c-rays', 'c-crown', 'c-star', 'c-card', 'p-chest', 'p-rays', 'p-words']) T.img(n, EA); IMG['c-small'] = Object.assign(new Image(), { src: 'look/event-art/crown-sheet.png' });
    for (const [n, f] of [['t-bg-rice', 'e-hall'], ['t-tile-rice', 'e-tile']]) IMG[n] = Object.assign(new Image(), { src: EA + f + '.png' }); };
  const PALACE = { k: '-rice', n: 'THE PALACE OF RICE', torch: null };
  const RULE = { free: 3, cost: 10000, crown: { climbs: 5, atk: 3 }, medals: { guard: 1000, rest: 400 }, same: { hp: 40000, atk: 2500 }, hp: 750000, turns: [.6, .42, .25] };

  let SV = null; const HOME = ['localhost', '127.0.0.1'].includes(location.hostname);
  const mode = () => ((CLOUD.on || SV) && !S.noSave && !DEMO ? 'server' : HOME && (!DEMO || GAME_VER === 'dev') ? 'local' : 'out');
  let svAt = 0, svBusy = false, busy = false;
  async function call(fn, args) { const sb = await PXCloud.ready(); const { data, error } = await sb.rpc(fn, args || {}); if (error) throw error; return data; }
  const take = (s) => { if (s) { SV = s; svAt = Date.now(); } };
  const clock = () => SV.now + (Date.now() - svAt) / 1000;
  const when = () => { const m = mode(); return m === 'local' ? (window.TowerUp?.loaded || sessionStorage.getItem('pixeloria.riceEnd') ? 'over' : 'open') : m === 'out' || !SV || !SV.show ? '' : clock() < SV.opens ? 'soon' : clock() < SV.closes ? 'open' : 'over'; };
  const dev = () => mode() === 'server' && !!SV && SV.dev;
  async function load() { if (mode() !== 'server' || svBusy) return; svBusy = true; try { take(await call('rice_state')); } catch (e) { console.warn('event', e); } svBusy = false; fresh(); }
  const span = (s) => { s = Math.max(0, Math.ceil(s)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); const z = (n) => String(n).padStart(2, '0'); return d ? d + 'D ' + h + 'H' : h ? h + 'H ' + z(m) + 'M ' + z(s % 60) + 'S' : m ? m + 'M ' + z(s % 60) + 'S' : s % 60 + 'S'; };
  const left = () => (SV ? span((when() === 'soon' ? SV.opens : SV.closes) - clock()) : ''), TIMER = () => `<span data-rct translate="no">${left()}</span>`;
  const KEY = 'pixeloria.rice.preview', today = () => Math.floor(Date.now() / 864e5);
  const read = () => { let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; } return s && s.v === 1 ? s : { v: 1, tries: [] }; };
  let ST = read(); const save = () => localStorage.setItem(KEY, JSON.stringify(ST));
  const freeLeft = () => mode() === 'server' ? (SV ? SV.free : 0) : Math.max(0, RULE.free - ST.tries.filter((r) => r.d === today() && !r.paid).length);
  const order = (a, b) => (b.win - a.win) || (a.win ? a.t - b.t : b.hurt - a.hurt), bestTry = () => ST.tries.filter((r) => r.win || r.hurt > 0).sort(order)[0] || null;
  const LENT = 60, lend = (k, fn) => { const had = S.owned[k]; if (!had) S.owned[k] = LENT; try { return fn(); } finally { if (!had) delete S.owned[k]; } };
  const CUT = {}, cut = (n, i, w, h) => { const key = n + i; if (CUT[key]) return CUT[key]; if (!ok(IMG[n])) return null; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(IMG[n], i * w, 0, w, h, 0, 0, w, h); return (CUT[key] = c); };
  const putAt = (c, x, y, ox, oy, face, a = 1) => { const g = T.g; g.save(); g.globalAlpha = a; g.translate(Math.round(x), Math.round(y)); if (face < 0) g.scale(-1, 1); g.drawImage(c, -ox, -oy); g.restore(); };
  const F = { idle: [0, 6], walk: [6, 6], wind: [12, 2], hit: [14, 2], rec: [16, 1], rain: [17, 4], call: [21, 4], aim: [25, 1], dash: [26, 3], hurt: [29, 2], dizzy: [31, 2], laugh: [33, 4], ko: [37, 4] };
  const loopF = (k, t, fps) => F[k][0] + Math.floor(t * fps) % F[k][1], emp = (i, rage) => cut(rage ? 'e-emperor-rage' : 'e-emperor', i, 208, 160);
  const KF = { idle0: 0, idle1: 1, idle2: 2, idle3: 3, walk0: 4, walk1: 5, walk2: 6, walk3: 7, wind: 8, strike: 9, recover: 10, hurt: 11 };
  const HURT = { smash: [.3, .34, .8], wave: [.16, .18, .4], lance: [.28, .32, .72], grain: [.18, .2, .45], touch: [0, 0, .2], spear: .15, arrow: .13 };
  const PACE = { spd: [62, 74, 104], cd: [1.15, .95, .6], wind: [.62, .52, .42], rec: [.55, .45, .32], aim: [.65, .55, .42], run: [370, 400, 460], daze: [1.5, 1.4, 1.1], fall: [1, .95, .8] };
  const say = (e, t, col) => { const c = run().cam, w = t.length * 8 + 8; num(t, clamp(e.x, c + w, c + VW - w), e.y - 118, col, 2); };
  function emperor() {
    const e = mob('shogun', RW - 170, GY, 'boss', 1);
    return Object.assign(e, { k: 'emperor', d: { name: 'RICE EMPEROR', spd: 60, scale: 1 }, own: EMP, hp: RULE.hp, max: RULE.hp, atk: 0, sc: 1.6, w: 40, h: 92, ph: 1, a: null, wait: 1.2, last: '', rage: false, dome: 0, waves: 0 });
  }
  const EMP = {
    hurt(e, dmg) { const R = run(); if (e.gone || R.ev.hold > 0) return 0;
      if (e.dome > 0 || (e.a && e.a.k === 'turn')) { if (!(e.said > R.t)) { e.said = R.t + .7; sfx('no'); } sparks(e.x + Math.sign(R.hero.x - e.x) * 44, R.hero.y - 36, '#ffe58a', 5); return 0; }
      return dmg; },
    act(e, k, o) { e.a = { k, t: 0, ...o }; e.vx = 0; e.last = k; },
    end(e, more = 0) { e.a = null; e.wait = PACE.cd[e.ph - 1] * rnd(.8, 1.15) + more; },
    rain(e, kind) { const R = run(), h = R.hero, n = e.ph, L = R.ev.falls, T0 = PACE.fall[n - 1], add = (x, wait) => L.push({ x: clamp(x, 20, RW - 20), wait, t: 0, T: T0, f: (Math.random() * 4) | 0 });
      if (kind === 'sweep') { const d = Math.random() < .5 ? 1 : -1, gap = 2 + (Math.random() * 11 | 0); for (let i = 0; i < 16; i++) if (Math.abs(i - gap) > .5) add(d > 0 ? 34 + i * 49 : RW - 34 - i * 49, i * .11); }
      else if (kind === 'chase') for (let i = 0; i < 5 + n; i++) L.push({ x: 0, aim: 1, wait: i * .34, t: 0, T: T0 * .85, f: i % 4 });
      else { add(h.x + h.vx * T0 * .5, 0); for (let i = 0, k = 0; i < 7 + n * 2 && k < 80; k++) { const x = rnd(30, RW - 30); if (L.some((q) => Math.abs(q.x - x) < 42)) continue; add(x, rnd(.05, .8)); i++; } } },
    call(e) { const R = run(), G = e.waves++, list = G ? [['guard', e.x - 90], ['guard', e.x + 90], ['guard', clamp(R.hero.x + (R.hero.x > RW / 2 ? -220 : 220), 40, RW - 40)], ['archer', 40], ['archer', RW - 40]] : [['guard', e.x - 84], ['guard', e.x + 84], ['archer', R.hero.x > RW / 2 ? 40 : RW - 40]];
      for (const [k, x] of list) { const m = soldier(k, clamp(x, 30, RW - 30)); R.mobs.push(m); fx('spawn/poof', m.x, GY, { life: 1 }); } },
    step(e, dt) {
      const R = run(), h = R.hero, ev = R.ev, dx = h.x - e.x, P = e.ph - 1; e.at = (e.at || 0) + dt;
      if (ev.hold > 0) { e.vx = 0; return; }
      if (h.dead) { e.vx = 0; if (!e.a || e.a.k !== 'laugh') EMP.act(e, 'laugh'); e.a.t += dt; move(e, dt); return; }
      const next = e.ph === 1 ? 0 : e.ph === 2 && e.waves < 2 ? 1 : e.ph === 2 ? 2 : -1, lim = next >= 0 ? RULE.turns[next] * e.max : 0;
      if (next >= 0 && e.hp <= lim && !(e.a && e.a.k === 'turn')) { e.hp = Math.max(e.hp, Math.floor(lim)); EMP.act(e, 'turn', { to: next }); ev.falls.length = 0; R.nums.length = 0; R.waves.length = 0; R.shake = .4; sfx('boss'); }
      if (e.dome > 0) { const foes = R.mobs.filter((m) => m.soldier && m.hp > 0).length; e.dome += dt; e.drip = (e.drip ?? 1.6) - dt; if (e.drip <= 0) { e.drip = 2.3; EMP.rain(e, 'chase'); ev.falls.splice(-2, 2); }
        if (!foes && e.dome > .5) { e.dome = 0; R.shake = .35; R.flash = .1; sfx('crit'); for (let i = 0; i < 26; i++) { const a = rnd(-Math.PI, 0); R.parts.push({ x: e.x + Math.cos(a) * 60, y: GY + Math.sin(a) * 112, vx: Math.cos(a) * rnd(30, 150), vy: Math.sin(a) * rnd(20, 90), life: rnd(.4, .9), max: .9, col: i % 3 ? '#ffd24a' : '#fff6cc', sz: 2, g: 320 }); } EMP.act(e, 'dizzy', { T: 2.4 }); } }
      if (e.ph === 3) { if (Math.random() < dt * 26) R.parts.push({ x: e.x + rnd(-34, 34), y: e.y - rnd(0, 70), vx: rnd(-10, 10), vy: -rnd(30, 80), life: rnd(.4, .8), max: .8, col: Math.random() < .5 ? '#ff7a2a' : '#ffc93a', sz: Math.random() < .4 ? 2 : 1, g: -60 }); e.drip -= dt; if (e.drip <= 0 && e.a?.k !== 'turn') { e.drip = 1.25; ev.falls.push({ x: 0, aim: 1, wait: 0, t: 0, T: .85, f: 1 }); } }
      const a = e.a;
      if (!a) {
        e.face = Math.sign(dx) || e.face; e.wait -= dt; const far = Math.abs(dx), guard = e.dome > 0; e.vx = !guard && far > 76 ? e.face * PACE.spd[P] : !guard && far < 32 && (e.x < 90 || e.x > RW - 90) ? Math.sign(RW / 2 - e.x) * PACE.spd[P] : 0;
        if (e.wait <= 0 && !guard) { const o = far < 130 ? [['smash', 62], ['rain', 22], ['charge', 16]] : [['charge', 42], ['rain', 40], ['near', 18]]; let r = Math.random() * 100, k = 'smash'; for (const [n, w] of o) { if ((r -= w) <= 0) { k = n; break; } } if (k === 'rain' && e.last === 'rain') k = far < 130 ? 'smash' : 'charge';
          if (k === 'near') e.wait = .45; else if (k === 'smash') EMP.act(e, 'smash', { W: PACE.wind[P], n: 0 }); else if (k === 'charge') { EMP.act(e, 'charge', { W: PACE.aim[P] }); fx('ui/exclamation', e.x, e.y - 112, { life: 1 }); } else EMP.act(e, 'rain', { p: ['far', 'sweep', 'chase'][e.ph === 1 ? (Math.random() * 2 | 0) : (Math.random() * 3 | 0)] }); }
        if (!guard && far < 20 && h.y > e.y - 76) { if (HURT.touch[P]) hurtHero(h.max * HURT.touch[P], e.x); else if (h.ground && !(h.dashT > 0)) h.x = clamp(h.x + (dx < 0 ? -1 : 1) * 130 * dt, 14, RW - 14); }
      } else { a.t += dt; const t = a.t;
        if (a.k === 'smash') {
          if (t < a.W * .6) e.face = Math.sign(dx) || e.face;
          if (t >= a.W && !a.done) { a.done = 1; const tip = e.x + e.face * 92; R.shake = Math.max(R.shake, .35); R.stop = .05; fx('impacts/ground-slam', tip, GY, { life: 1.2 }); puff(tip, GY, 9, 1.4); sfx('boom');
            const rel = dx * e.face; if (rel > -12 && rel < 124 && h.y > GY - 66) hurtHero(h.max * HURT.smash[P], e.x); R.waves.push({ x: tip, dir: e.face, life: 2.2, dmg: h.max * HURT.wave[P] }); if (e.ph === 3) R.waves.push({ x: tip, dir: -e.face, life: 2.2, dmg: h.max * HURT.wave[P] }); }
          if (t >= a.W + PACE.rec[P]) { if (e.ph > 1 && a.n < (e.ph === 3 ? 2 : 1) && Math.random() < .55 && Math.abs(dx) < 170) { e.face = Math.sign(dx) || e.face; EMP.act(e, 'smash', { W: PACE.wind[P] * .7, n: a.n + 1 }); } else EMP.end(e); }
        } else if (a.k === 'rain') { if (t > .5 && !a.done) { a.done = 1; EMP.rain(e, a.p); sfx('skill'); } if (t > 1.15) EMP.end(e, -.2); }
        else if (a.k === 'charge') {
          if (t < a.W) { if (t < a.W * .75) e.face = Math.sign(dx) || e.face; e.vx = 0; } else { if (!a.go) { a.go = 1; sfx('boss'); } e.vx = e.face * PACE.run[P]; if (Math.floor(t * 30) % 2) puff(e.x - e.face * 24, GY, 1, .9, -e.face);
            const rel = dx * e.face; if (!(h.dashT > 0) && ((rel > 0 && rel < 94 && h.y > GY - 46) || (rel > -8 && rel < 22 && h.y > GY - 68))) hurtHero(h.max * HURT.lance[P], e.x - e.face * 30);
            if ((e.face < 0 && e.x <= 40) || (e.face > 0 && e.x >= RW - 40)) { R.shake = .45; R.stop = .06; sfx('boom'); puff(e.x + e.face * 26, GY - 30, 8, 1.2, -e.face); say(e, 'DIZZY!', '#ffd84a'); EMP.act(e, 'dizzy', { T: PACE.daze[P] }); } else if (t > 3.2) EMP.end(e); }
        } else if (a.k === 'dizzy') { if (t > a.T) EMP.end(e, -.3); }
        else if (a.k === 'turn') { const len = a.to === 2 ? 1.7 : 1.3; if (t > .45 && !a.done) { a.done = 1; R.flash = .12; R.shake = .5; sfx('energy'); if (a.to === 2) { e.ph = 3; e.rage = true; e.drip = 2.4; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; R.parts.push({ x: e.x, y: e.y - 40, vx: Math.cos(a) * rnd(90, 230), vy: Math.sin(a) * rnd(60, 170), life: rnd(.4, .9), max: .9, col: ['#ff7a2a', '#ffc93a', '#e0354f'][i % 3], sz: i % 2 ? 2 : 3, g: -40 }); } puff(e.x, GY, 14, 2); } else { e.ph = 2; e.dome = .01; e.drip = 1.8; EMP.call(e); } T.hudFloor(); } if (t > len) EMP.end(e, -.4); }
      }
      move(e, dt); e.x = clamp(e.x, 34, RW - 34);
    },
    frame(e) { const a = e.a, R = run(); if (e.gone) return F.ko[0] + (e.gone < .3 ? 0 : e.gone < .7 ? 1 : e.gone < 1.3 ? 2 : 3); if (!a) return R.ev.hold > 0 ? (R.ev.hold > 1 ? loopF('laugh', e.at || R.t, 8) : loopF('idle', R.t, 6)) : Math.abs(e.vx) > 6 ? loopF('walk', R.t, e.ph === 3 ? 11 : 8) : loopF('idle', R.t, 6);
      const t = a.t; if (a.k === 'smash') return t < a.W * .4 ? F.wind[0] : t < a.W ? F.wind[0] + 1 : t < a.W + .1 ? F.hit[0] : t < a.W + .2 ? F.hit[0] + 1 : F.rec[0];
      if (a.k === 'rain') return t < .38 ? F.rain[0] : t < .52 ? F.rain[0] + 1 : F.rain[0] + 2 + Math.floor(t * 8) % 2; if (a.k === 'charge') return t < a.W ? F.aim[0] : loopF('dash', t, 13);
      if (a.k === 'dizzy') return loopF('dizzy', t, 5); if (a.k === 'laugh') return loopF('laugh', t, 8); if (a.k === 'turn') return t < .3 ? F.hurt[0] + (t > .16 ? 1 : 0) : t < .45 ? F.call[0] : F.call[0] + 1 + Math.floor(t * 9) % 3; return 0; },
    draw(e) {
      const R = run(), g = T.g, x = Math.round(e.x - R.cam), y = Math.round(e.y), c = emp(EMP.frame(e), e.rage); if (!c) return; const out = e.gone ? clamp((e.dead - 0) / .5, 0, 1) : 1;
      shadow(e.x - R.cam, GY, e.gone > .7 ? 40 : 30, 1);
      putAt(c, x, y, 88, 144, e.face, out); if (e.flash > 0 && !e.gone) putAt(flat(c, '#ffffff'), x, y, 88, 144, e.face, .34);
      if (e.a && e.a.k === 'charge' && e.a.t < e.a.W && Math.floor(e.a.t * 14) % 2) putAt(flat(c, '#ffd84a'), x, y, 88, 144, e.face, .4);
      if (e.a && e.a.k === 'dizzy' && !e.gone) for (let i = 0; i < 3; i++) { const a = R.t * 6 + i * 2.1, sx = Math.round(x + Math.cos(a) * 24), sy = Math.round(y - 104 + Math.sin(a) * 7); g.fillStyle = Math.sin(a) > 0 ? '#ffd84a' : '#b88a2a'; g.fillRect(sx - 1, sy, 3, 1); g.fillRect(sx, sy - 1, 1, 3); }
      if (e.dome > 0) { const d = cut('e-dome', Math.floor(R.t * 7) % 4, 136, 128); if (d) { const k = Math.min(1, e.dome * 5); g.save(); g.globalAlpha = k; g.drawImage(d, x - 68, y - 126); g.restore(); } }
    },
  };
  const LINE = { guard: { name: 'ONIGIRI GUARD', kind: 'melee', hp: .036, w: 40, h: 46, spd: 46 }, archer: { name: 'RICE ARCHER', kind: 'shot', hp: .022, w: 26, h: 48, spd: 34 } };
  const arrow = (s, x, y) => { const c = cut('e-shot', 0, 20, 9); if (c) putAt(c, x, y, 10, 4, Math.sign(s.vx)); };
  function soldier(k, x) { const L = LINE[k], e = mob('ninja', x, GY, L.kind, 1), hp = RULE.hp * L.hp; return Object.assign(e, { k, soldier: 1, d: { name: L.name, spd: L.spd, scale: 1, shot: arrow }, own: MEN, hp, max: hp, atk: run().hero.max * (k === 'guard' ? HURT.spear : HURT.arrow / .9), sc: 1, w: L.w, h: L.h, cd: rnd(.6, 1.2) }); }
  const MEN = { draw(e) {
    const R = run(), dead = e.dead !== undefined, st = dead || e.stun > .1 ? 'hurt' : e.st === 'wind' ? 'wind' : e.st === 'strike' ? 'strike' : e.st === 'rec' ? 'recover' : Math.abs(e.vx) > 6 && e.ground ? 'walk' + Math.floor(e.t * 9) % 4 : 'idle' + Math.floor(e.t * 5) % 4;
    let c = cut('e-' + e.k, KF[st], 100, 64); if (!c) return; const x = Math.round(e.x - R.cam), y = Math.round(e.y); shadow(e.x - R.cam, GY, 15, clamp(1 - (GY - e.y) / 120, .3, 1));
    if (dead ? e.dead > .45 : e.flash > 0) c = flat(c, '#ffffff'); putAt(c, x, y, 38, 56, e.face, dead ? clamp(e.dead / .4, 0, 1) : 1);
    if (!dead) { T.bar(e.x - R.cam, e.y - e.h - 10, 26, e.hp / e.max, e); if (e.st === 'wind') word('!', x, y - e.h - 14, '#ffd84a', 8); } } };
  function fight(hero, paid = 0, id = 0) {
    art();
    const rec = { d: today(), h: hero, win: 0, t: 0, hurt: 0, ...(paid ? { paid: 1 } : {}) }, was = mine(); let kept = 0; if (!id) { ST.tries.push(rec); save(); }
    const keep = () => { const e = ev.boss; rec.t = +ev.time.toFixed(1); rec.hurt = +(100 * (1 - Math.max(0, e.hp) / e.max)).toFixed(1); if (!id) save(); };
    const said = () => ({ p_try: id, p_time: rec.t, p_hurt: Math.min(100, rec.hurt) });
    const ev = { kind: 'trial', id, best: !was ? '-' : was.win ? mmss(was.t) : was.hurt + '%', same: RULE.same, dry: true, hold: 2.6, time: 0, at: 0, falls: [], title: ['THE RICE EMPEROR', 'BEAT HIM AS FAST AS YOU CAN', '#ffe08a'], koText: 'THE EMPEROR STILL STANDS',
      room() { const R = run(); R.plats = []; R.torches = []; R.traps = []; R.hall = PALACE; ev.boss = R.boss = emperor(); R.mobs.push(R.boss); R.bossHp = 1; R.banner = 2.4; sfx('boss'); T.hudFloor(); },
      plate(p) { p.querySelector('.t').textContent = "EMPEROR'S TRIAL"; p.querySelector('.w').textContent = 'BEAT HIM FAST'; p.querySelector('.p').innerHTML = '<i></i><i class="pip boss cur"></i><i></i>'; },
      step(dt) {
        const R = run(), h = R.hero, e = ev.boss; if (e.gone) { e.gone += dt; T.keys.left = T.keys.right = false; h.vx = 0; R.clearT = R.clearT ? Math.min(R.clearT, 1.5) : .3; ev.falls.length = 0; return; }
        if (ev.hold > 0) { ev.hold -= dt; h.inv = Math.max(h.inv, .1); ev.at = performance.now(); return; }
        if (!R.over) { const now = performance.now(); ev.time += (now - ev.at) / 1000; ev.at = now; if (ev.time - kept > (id && kept ? 8 : 1)) { kept = ev.time; keep(); if (id) call('rice_beat', said()).catch((x) => console.warn('event', x)); } }
        for (const f of ev.falls) { if (f.wait > 0) { f.wait -= dt; continue; } if (f.aim && !f.t) f.x = clamp(h.x + h.vx * f.T * .35, 20, RW - 20); f.t += dt; const y = -24 + (GY + 14) * Math.pow(Math.min(1, f.t / f.T), 1.7); f.y = y;
          const near = Math.abs(h.x - f.x); if (near < 14 && y > h.y - h.hh && y < h.y + 4) { hurtHero(h.max * HURT.grain[e.ph - 1], f.x); f.t = f.T; }
          if (f.t >= f.T) { f.gone = 1; R.shake = Math.max(R.shake, .08); puff(f.x, GY, 5, 1); for (let i = 0; i < 7; i++) R.parts.push({ x: f.x + rnd(-6, 6), y: GY - 4, vx: rnd(-90, 90), vy: -rnd(60, 170), life: rnd(.3, .55), max: .55, col: i % 3 ? '#fffdf4' : '#e9dcc6', sz: 2, g: 520 }); if (near < 20 && h.y > GY - 26) hurtHero(h.max * HURT.grain[e.ph - 1], f.x); if (Math.abs(f.x - h.x) < 260) sfx('tap'); } }
        ev.falls = ev.falls.filter((f) => !f.gone); },
      under(cam) { for (const f of ev.falls) { if (f.wait > 0 || !f.t) continue; const c = cut('e-mark', Math.min(3, Math.floor(f.t / f.T * 4)), 48, 12); if (c) T.g.drawImage(c, Math.round(f.x - cam) - 24, GY - 6); } },
      above(cam) { for (const f of ev.falls) { if (f.wait > 0 || !f.t) continue; const c = cut('e-fall', (f.f + Math.floor(f.t * 14)) % 4, 16, 24); if (c) T.g.drawImage(c, Math.round(f.x - cam) - 8, Math.round(f.y) - 14); } },
      hud() { const R = run(), g = T.g; plaque(368, 43, 106); word('TIME', 374, 60, '#e8b8d8', 8, 'left'); nword(mmss(ev.time), 469, 60, '#ffffff', 8, 'right'); },
      down(e) { if (e !== ev.boss) return; const R = run(); T.FX.live.pop(); R.nums.length = 0; R.combo = 0; fx('impacts/ground-slam', e.x, GY, { life: 1.2 }); e.gone = .01; e.dead = 99; e.a = null; e.vx = 0; R.over = true; R.endT = 4; R.slow = 1; R.banner = 3; ev.title = ['THE EMPEROR FALLS!', 'YOUR TIME: ' + mmss(ev.time), '#7dff8a']; for (const m of R.mobs) if (m.soldier && m.hp > 0) { m.hp = 0; m.dead = .55; } R.shots.length = 0; R.waves.length = 0; done(true); },
      ko() { done(false); },
      end(B) { trialEnd(B, ev); } };
    const done = (win) => { if (ev.res) return; keep(); ev.won = win; rec.win = win ? 1 : 0; ev.res = rec; if (id) tell(win); else save(); };
    async function tell(win) { ev.wait = true; let r = null;
      for (let i = 0; i < 5 && !r; i++) { try { r = await call('rice_end', { ...said(), p_win: !!win }); } catch (x) { console.warn('event', x); await new Promise((f) => setTimeout(f, [300, 800, 1500, 3000, 5000][i])); } }
      ev.wait = false; if (r) take(r.state); if (r && r.ok) { Object.assign(rec, { win: r.win ? 1 : 0, t: r.t, hurt: r.p }); ev.odd = r.odd; ev.top = r.best; } else ev.lost = true;
      if (ev.box && ev.box.isConnected && ev.box.querySelector('.rcBig') && Tower.on) modal((B) => trialEnd(B, ev)); }
    lend(hero, () => { T.hudCard(hero); T.start(hero, null, ev); }); const lv = document.querySelector('#twCard .lv'); if (lv) lv.textContent = 'TRIAL';
    const R0 = run(); if (id) { const w = setInterval(() => { if (ev.res) return clearInterval(w); if (run() !== R0) { clearInterval(w); done(false); } }, 500); }
  }
  const plaque = (x, y, w) => { const g = T.g, r = (c, a, b, d, e) => { g.fillStyle = c; g.fillRect(a, b, d, e); }; r('#0e0716', x - 1, y - 1, w + 2, 27); r('#4e4190', x, y, w, 25); r('#1d1542', x + 1, y + 1, w - 2, 23); };
  document.head.insertAdjacentHTML('beforeend', `<style>
#twM .mbox:has(.rcWin){zoom:1;width:924px;max-width:none;box-sizing:border-box;padding:0 18px 14px}#twM .rcWin .mt{width:fit-content;margin:-10px auto 4px;font-size:16px;height:44px;line-height:28px;padding:9px 8px 0}
.rcWin{font-size:12px;line-height:16px;color:#c8c0f0}.rcWin b{font-weight:normal;color:#ffe08a}
.rcMain{display:flex;gap:10px;align-items:stretch}.rcL{flex:none;width:304px;display:flex;flex-direction:column;gap:8px}.rcR{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.rcTop{position:relative;line-height:0}.rcTag{position:absolute;left:8px;bottom:8px;padding:0 6px;background:#e0354f;color:#fff;box-shadow:0 0 0 2px #0e0716;font-size:10px;line-height:16px}
.rcScene{display:block;image-rendering:pixelated;box-shadow:inset 0 0 0 2px #0e0716;outline:2px solid #c98a28}.rcL .rcScene{width:300px;height:224px;margin:2px}.rcWide .rcTag{left:18px}.rcWide .rcScene{width:828px;height:224px;margin:2px auto}
.rcPz{flex:1;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:left;background:#1d1542;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 2px #c98a28;padding:2px 10px;margin:0 2px}.rcPz:hover{filter:brightness(1.15)}
.rcCr{flex:none;display:block;width:60px;height:60px;background:url(look/event-art/crown.png) 0 0/100% 100%;image-rendering:pixelated}.rcPz b{display:block;font-size:14px;line-height:20px}.rcPz .rcMini{flex:none;width:96px;height:96px;margin:-18px -7px -18px -14px;image-rendering:pixelated}.rcPz{gap:4px;background:linear-gradient(90deg,#6a3a10,#1d1542 62%)}
.rcH{display:flex;align-items:baseline;gap:10px;padding:0 4px;text-align:left}.rcH b{font-size:16px;line-height:22px}.rcH em{margin-left:auto;font-style:normal;color:#ffb04a;font-size:12px}
.rcLb{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(10,1fr);grid-auto-flow:column;gap:2px 8px}
.rcNone{grid-column:1/3;grid-row:1/11;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#1a123c;color:#c8c0f0}.rcNone b{font-size:18px;line-height:30px}
#arenaB>.mkBdg{position:absolute;right:-8px;top:-14px;z-index:3;height:24px;line-height:22px;padding:0 6px;background:#e0354f;color:#fff;font-size:14px;box-shadow:0 0 0 2px #0e0716;animation:none}
.rcRow{display:flex;align-items:center;gap:6px;height:20px;padding:0 8px 0 4px;background:#1a123c;text-align:left;min-width:0}.rcRow:nth-child(even){background:#211849}
.rcRow i{flex:none;width:30px;height:20px;display:flex;align-items:center;justify-content:center;font-style:normal;color:#9a92c8;font-size:12px}.rcRow canvas{flex:none;width:22px;height:22px;image-rendering:pixelated}
.rcRow span{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#e8e2ff;font-size:13px}.rcRow b{color:#fff;font-size:13px}.rcRow b.hp{color:#ffb04a}
.rcRow.r1{background:#7a4a10;box-shadow:inset 0 0 0 2px #ffd24a}.rcRow.r1 span,.rcRow.r1 b{color:#fff3b0}.rcRow.r2,.rcRow.r3{background:#4a1c34;box-shadow:inset 0 0 0 1px #c9566a}.rcRow.me{background:#1d5a3a;box-shadow:inset 0 0 0 2px #7dff8a}.rcRow.me span,.rcRow.me b{color:#d8ffe0}
.rcRow i s{display:block;width:20px;height:20px;background:url(${EA}e-badges.png) 0 0/40px 20px}.rcRow .cw s{width:24px;height:24px;background:url(look/event-art/crown.png) 0 0/24px 24px}
.rcMe{display:flex;justify-content:space-between;gap:8px;padding:6px 10px;background:#1d1542;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 2px #4e4190}.rcMe p{margin:0;text-align:center;white-space:nowrap}.rcMe b{display:block;font-size:15px;line-height:20px}
.rcHs{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;margin:8px 0 4px}.rcHs .twH{height:64px;min-width:0;font-size:12px;line-height:14px}.rcHs .twH canvas{width:40px;height:40px;margin:-5px auto 0}
.rcBt{display:flex;gap:10px;justify-content:center;align-items:center}.rcBt .btn{margin:0;white-space:nowrap;padding-top:7px;padding-bottom:9px;min-height:0;height:auto;line-height:22px}.rcBt .go{min-width:300px;font-size:16px}.rcBt .go img{width:20px;height:20px;vertical-align:-4px;image-rendering:pixelated}.rcBt .btn[disabled]{filter:grayscale(.8) brightness(.7);cursor:default}
.rcNo{margin:5px 0 0;white-space:nowrap;text-align:center}.rcNo u{color:#ff8a9a;cursor:pointer;margin-left:10px}
.rcPr{display:flex;gap:12px;align-items:center;margin:0 0 6px}.rcPr>div{flex:1;border:8px solid transparent;border-image:url(${TA}u-tab.png) 8 fill/16px;padding:6px 8px 10px;text-align:center;font-size:13px;line-height:20px}.rcPr .big{flex:none;position:relative;width:376px;height:360px;box-sizing:border-box;border:0;padding:0;border-radius:10px;box-shadow:0 0 22px #ffb02a90}.rcPr .big canvas{position:absolute;left:0;top:0;width:376px;height:360px;image-rendering:pixelated}.rcPr .tx{position:absolute;left:12px;right:12px;top:264px}.rcPr .big b{font:18px/24px 'Press Start 2P',monospace;color:#ffe08a}.rcPr .big em{color:#ffb8c8;font-size:12px;line-height:15px}.rcPr .big p{margin:2px 0 0;font-size:14px;line-height:17px}
.rcPr .b1,.rcPr .b2{display:block;width:120px;height:120px;margin:14px auto;background:url(${EA}e-badges.png) 0 0/240px 120px;image-rendering:pixelated}.rcPr .b2{background-position:-120px 0}
.rcPr b{display:block;font-size:16px;line-height:26px}.rcPr em{display:block;font-style:normal;color:#e8b8d8;font-size:14px;line-height:22px}.rcPr p{margin:4px 0;color:#7dff8a;font-size:15px;line-height:24px}
.rcBig{font-size:28px;line-height:44px;margin:8px 0 2px;text-align:center}.rcLn{font-size:14px;line-height:22px;text-align:center}
#twC.rc3 .mbox{width:950px}#twC.rc3 .twCh{align-items:center;gap:10px}#twC.rc3 .twCh>.a,#twC.rc3 .twCh>.t{box-sizing:border-box;height:232px;margin-top:6px}
.twCh>.r{flex:0 0 360px;height:356px;margin:-26px -10px 12px;padding:0;border:0;border-image:none;box-sizing:border-box;position:relative;transition:none}
.twCh>.r::before{content:'';position:absolute;left:26px;right:26px;top:50px;bottom:6px;box-shadow:0 0 34px 10px #ffb42e,0 0 90px 26px #e2402acc;animation:rcLit 1s ease-in-out infinite alternate;pointer-events:none}
.twCh>.r i{position:absolute;left:0;top:0;width:360px;height:356px;margin:0;background:url(${EA}c-card.png) 0 0/8640px 356px;animation:rcCard 2s steps(24) infinite}
.twCh>.r p{position:absolute;left:32px;right:32px;top:252px;height:90px;margin:0;display:flex;flex-direction:column;justify-content:center}
.twCh .r b{font-size:20px;line-height:26px;color:#ffe9a0;white-space:nowrap}.twCh .r small{color:#ffd9c0;font-size:12px;line-height:17px}.twCh .r em{margin:0;font-size:10px;line-height:14px;color:#ff9a9a}
@keyframes rcCard{to{background-position:-8640px 0}}@keyframes rcLit{from{opacity:.45}to{opacity:1}}
.twCh>.r.rcO i{background:url(${EA}c-over.png) 0 0/360px 356px;animation:none}.twCh>.r.rcO::before{animation:none;opacity:.35;box-shadow:0 0 26px 6px #6a5a8a}.twCh .r.rcO b{color:#e8dff5}.twCh .r.rcO small{color:#bdb2d2}
.rcWi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 2px 6px}.rcWi div{display:flex;align-items:center;gap:8px;height:60px;padding:0 10px;background:#4a1c34;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 2px #c9566a;text-align:left;min-width:0}.rcWi div:first-child{background:#7a4a10;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 2px #ffd24a,0 0 14px 2px #ffb42e80}.rcWi canvas{flex:none;width:44px;height:44px;image-rendering:pixelated}.rcWi p{margin:0;min-width:0;flex:1}.rcWi small{display:block;color:#ffd84a;font-size:11px;line-height:15px}.rcWi b{display:block;color:#fff;font-size:14px;line-height:19px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.rcWi em{font-style:normal;font-size:15px;color:#ffe9a0}
@media (prefers-reduced-motion:reduce){.twCh>.r i,.twCh>.r::before{animation:none}}
</style>`);
  const TAG = () => (mode() === 'local' ? '<div class="rcTag ol">PREVIEW ON THIS PC</div>' : dev() ? '<div class="rcTag ol">DEVELOPER · NOT RANKED</div>' : ''), SCENE = (w, h) => `<div class="rcTop">${TAG()}<canvas class="rcScene" width="${w}" height="${h}"></canvas></div>`, title = (t) => `<div class="mt ol">${t}</div>`, FIRE = '<img src="sprites/token/magicfire-icon.png" alt="MAGIC FIRE">';
  let sceneId = 0; const scene = (c, mode = 'idle', rage = false) => { const g = c.getContext('2d'), me = ++sceneId, t0 = performance.now(); g.imageSmoothingEnabled = false;
    const paint = (now) => { if (me !== sceneId || !c.isConnected || !$('twM').classList.contains('show')) return; const t = (now - t0) / 1000, w = c.width, H = c.height, fy = H - 10; if (ok(IMG['t-bg-rice'])) g.drawImage(IMG['t-bg-rice'], w > 300 ? 83 : 225, GY - fy, w, H, 0, 0, w, H); if (ok(IMG['t-tile-rice'])) for (let x = 0; x < w; x += 16) g.drawImage(IMG['t-tile-rice'], 0, 0, 16, 16, x, fy, 16, 16);
      const put = (i, x, ox, oy, f = 1) => { if (!i) return; g.save(); g.translate(x, fy); if (f < 0) g.scale(-1, 1); g.drawImage(i, -ox, -oy); g.restore(); }, men = 11, sh = (x, r) => { g.fillStyle = 'rgba(14,5,18,.45)'; g.fillRect(x - r, fy - 1, r * 2, 2); };
      if (mode === 'ko') for (const [k, x, f] of [['guard', w * .3, 1], ['guard', w * .8, -1], ['archer', w * .17, 1], ['archer', w * .91, -1]]) { sh(x, 14); put(cut('e-' + k, men, 100, 64), x, 38, 56, f); }
      const i = mode === 'ko' ? F.ko[0] + 3 : mode === 'laugh' ? loopF('laugh', t, 8) : t % 6 > 4.4 ? loopF('laugh', t, 8) : loopF('idle', t, 6); sh(w / 2, 30); put(emp(i, rage), w / 2, 88, 144); requestAnimationFrame(paint); };
    requestAnimationFrame(paint); };
  const alive = (c, f) => { const g = c.getContext('2d'), t0 = performance.now(); g.imageSmoothingEnabled = false; const go = (now) => { if (!c.isConnected || !c.closest('.modal')?.classList.contains('show')) return; g.clearRect(0, 0, c.width, c.height); f(g, (now - t0) / 1000); requestAnimationFrame(go); }; requestAnimationFrame(go); };
  const twinkle = (spots, gap) => { const L = []; let next = .3; return (g, t, ox, oy) => { if (t > next) { next = t + gap * rnd(.6, 1.4); L.push([spots[Math.random() * spots.length | 0], t]); if (L.length > 8) L.shift(); } if (ok(IMG['c-star'])) for (const [[x, y], b] of L) { const k = Math.floor((t - b) / .07); if (k < 7) g.drawImage(IMG['c-star'], k * 17, 0, 17, 17, x + ox - 8, y + oy - 8, 17, 17); } }; };
  const SHINE = 2.8;
  function treasure(c) { const tw = twinkle([[14, 58], [28, 60], [66, 60], [81, 58], [48, 60], [6, 22], [91, 22], [31, 14], [66, 14], [42, 10], [45, 30], [22, 50], [74, 50], [10, 76], [86, 76], [52, 4]], .2), dust = Array.from({ length: 26 }, () => ({ x: rnd(26, 162), s: rnd(7, 18), p: Math.random(), w: rnd(0, 6), z: Math.random() < .3 ? 2 : 1 }));
    alive(c, (g, t) => { if (!ok(IMG['c-stage']) || !ok(IMG['c-crown'])) return; g.drawImage(IMG['c-stage'], 0, 0, 188, 180, 0, 0, 188, 180); if (ok(IMG['c-rays'])) g.drawImage(IMG['c-rays'], Math.floor(t * 9) % 12 * 188, 0, 188, 180, 0, 0, 188, 180); g.drawImage(IMG['c-stage'], 188, 0, 188, 180, 0, 0, 188, 180);
      const y = Math.round(9 + Math.sin(t * 1.7) * 2.4), k = Math.floor((t % SHINE) / .055) + 1, sw = 34 - (11 - y); g.fillStyle = 'rgba(16,10,50,.5)'; g.fillRect(94 - sw, 96, sw * 2, 2); g.fillRect(94 - sw + 6, 98, sw * 2 - 12, 1);
      g.drawImage(IMG['c-crown'], (k < 16 ? k : 0) * 96, 0, 96, 88, 46, y, 96, 88); tw(g, t, 46, y);
      for (const d of dust) { const u = (t * d.s / 110 + d.p) % 1, Y = Math.round(118 - u * 104), a = Math.sin(u * Math.PI) * (.55 + .45 * Math.sin(t * 5 + d.w)); g.globalAlpha = Math.max(0, a); g.fillStyle = d.z > 1 ? '#fff3b0' : '#ffd24a'; g.fillRect(Math.round(d.x + Math.sin(t * .9 + d.w) * 4), Y, d.z, d.z); } g.globalAlpha = 1;
      const per = 2 * (182 + 174), at = (s) => { s = (s + per) % per; return s < 182 ? [3 + s, 2] : s < 356 ? [185, 3 + s - 182] : s < 538 ? [185 - (s - 356), 177] : [2, 177 - (s - 538)]; }; for (const o of [0, per / 2]) for (let i = 0; i < 26; i++) { const p = at(t * 120 + o - i); g.globalAlpha = 1 - i / 26; g.fillStyle = '#ffffff'; g.fillRect(p[0], p[1], 1, 1); } g.globalAlpha = 1; }); }
  function mini(c) { const tw = twinkle([[8, 27], [14, 28], [27, 28], [33, 27], [17, 8], [3, 12], [36, 12], [20, 30]], .5); alive(c, (g, t) => { const i = IMG['c-small']; if (!ok(i)) return; const k = Math.floor((t % SHINE) / .06), y = Math.round(4 + Math.sin(t * 1.7) * 1.2); g.drawImage(i, (k < 13 ? k + 2 : 0) * 40, 0, 40, 40, 4, y, 40, 40); tw(g, t, 4, y); }); }
  const EXAMPLE = [[1, 98.4], [1, 104.9], [1, 109.2], [1, 116.7], [1, 121.3], [1, 128.8], [1, 134.1], [1, 143.6], [1, 151.9], [1, 167.5], [0, 94], [0, 88.6], [0, 81.2], [0, 76.9], [0, 70.3], [0, 63.8], [0, 57.1], [0, 49.4], [0, 40.2], [0, 33.7], [0, 21.5], [0, 12.3]].map(([win, v], i) => ({ name: 'Example_' + (i + 1), h: Object.keys(HEROES)[(i * 5 + 1) % Object.keys(HEROES).length], win, t: win ? v : 60 + i, hurt: win ? 100 : v }));
  const ranking = () => { const b = bestTry(); return (b ? [...EXAMPLE, { ...b, name: S.uname || 'YOU', me: 1 }] : EXAMPLE.slice()).sort(order); }, score = (r) => (r.win ? mmss(r.t) : '-' + r.hurt + '% HP'), myRank = () => ranking().findIndex((r) => r.me) + 1;
  const mine = () => { if (mode() !== 'server') { const b = bestTry(); return b && { ...b, rank: myRank() }; } const m = SV && SV.me; return m ? { win: m.w, t: m.t, hurt: m.p, h: m.h, rank: m.rank || 0 } : null; };
  const list = () => (mode() === 'server' ? (SV ? SV.top : []).map((r) => ({ name: r.n, h: r.h, win: r.w, t: r.t, hurt: r.p, me: r.me })) : ranking().slice(0, 20));
  const face = (k) => { const c = document.createElement('canvas'); c.width = c.height = 32; if (typeof LOOK !== 'undefined') LOOK.portrait(k, c); return c; };
  function board(box) { const all = list(); if (!all.length) { box.innerHTML = `<div class="rcNone"><b>${when() === 'soon' ? 'THE GATES ARE STILL CLOSED' : 'NO TIMES YET'}</b>${when() === 'soon' ? 'THE FIRST FIGHTS START IN ' + TIMER() : when() === 'over' ? 'NOBODY FACED HIM' : 'BE THE FIRST TO FACE HIM'}</div>`; return; }
    all.forEach((r, i) => { const d = document.createElement('div'), n = i + 1; d.className = 'rcRow' + (n < 4 ? ' r' + n : '') + (r.me ? ' me' : ''); d.innerHTML = `<i class="${n === 1 ? 'cw' : n < 4 ? 'ic' : ''}">${n < 4 ? '<s></s>' : n}</i><span translate="no"></span><b class="${r.win ? '' : 'hp'}">${score(r)}</b>`; d.querySelector('span').textContent = r.name; d.insertBefore(face(r.h), d.querySelector('span')); box.append(d); }); }

  let pick = null;
  function lobby(B) {
    const bt = mine(), n = freeLeft(), w = when(), d = dev(), wait = mode() === 'server' && !SV, held = !wait && SV && SV.paid && mode() === 'server', shut = !d && (w === 'soon' || (w === 'over' && !held) || !w), fin = w === 'over' && shut, win = fin && list()[0], rich = ecoBal() >= RULE.cost;
    const own = Object.keys(HEROES).sort((a, b) => !!S.owned[b] - !!S.owned[a]); if (!pick) pick = own[0];
    const say = busy ? 'WAIT A MOMENT' : wait ? 'LOADING' : shut ? (w === 'soon' ? 'OPENS IN ' + TIMER() : 'THE EVENT IS OVER') : '▶ FACE HIM · ' + (n || d ? 'FREE' : held ? 'PAID' : fmtT(RULE.cost) + ' ' + FIRE), off = busy || wait || shut || !(n || d || held || rich);
    const rule = `${RULE.free} free tries a day, then ${fmtT(RULE.cost)} MAGIC FIRE and ${PxGoods.SOLFEE.game} SOL each.`, note = d ? 'Developer test: free, and never in the ranking.' : w === 'over' ? 'The event has ended. Thank you for playing!' : w === 'soon' || n ? rule : held ? 'Your paid try is waiting.' : rich ? 'No free tries left today. New ones at 00:00 UTC. ' + PxGoods.FEE + '.' : `You need ${fmtT(RULE.cost)} MAGIC FIRE. New free tries at 00:00 UTC.`;
    B.innerHTML = `<div class="rcWin ol${fin ? ' fin' : ''}">${title("THE RICE EMPEROR'S TRIAL")}<div class="rcMain"><div class="rcL">${SCENE(150, 112)}<div class="rcPz" id="rcPz"><canvas class="rcMini" width="48" height="48"></canvas><div>${win && win.win ? '<b>THE CHAMPION</b><span id="rcCh" translate="no"></span><br>WINS THE RICE CROWN' : `<b>${fin ? 'THE RICE CROWN' : 'WIN THE RICE CROWN'}</b>${RULE.crown.climbs} FREE TOWER CLIMBS A DAY<br>ATTACK +${RULE.crown.atk}%`}</div></div></div>
        <div class="rcR"><div class="rcH"><b>${fin ? 'FINAL RANKING' : 'LEADERBOARD'}</b><span>${fin ? 'THE EVENT HAS ENDED' : 'THE FASTEST TIME WINS'}</span><em>${mode() === 'local' ? 'EXAMPLE PLAYERS' : w === 'open' ? 'ENDS IN ' + TIMER() : ''}</em></div><div class="rcLb"></div>
          <div class="rcMe"><p>MY RANK<b>${bt && bt.rank ? bt.rank : '-'}</b></p><p>MY BEST<b>${bt ? score(bt) : 'NOT YET'}</b></p>${fin ? '' : `<p>FREE TRIES TODAY<b>${n} OF ${RULE.free}</b></p><p>MY MAGIC FIRE<b>${fmtT(ecoBal())}</b></p>`}</div></div></div>
      <div class="rcHs"${fin ? ' hidden style="display:none"' : ''}></div><div class="rcBt"><button class="btn sbtn ol go" id="rcGo" style="background:#3fbf5a${fin ? ';display:none' : ''}"${off ? ' disabled' : ''}>${say}</button><button class="btn sbtn ol" id="rcPb" style="background:#4a3fa6">PRIZES</button><button class="btn sbtn ol" id="rcOut" style="background:#c2304e">LEAVE</button></div>
      <div class="rcNo"><span>${note}</span> ${fin ? '' : '<span>All heroes are equally strong here.</span>'}${mode() === 'local' && ST.tries.length ? '<u id="rcNew">RESET (PREVIEW)</u>' : ''}</div></div>`;
    board(B.querySelector('.rcLb')); if ($('rcCh')) $('rcCh').textContent = win.name; if (fin) { const W = document.createElement('div'); W.className = 'rcWi'; list().slice(0, 3).forEach((r, i) => { const d = document.createElement('div'); d.innerHTML = '<p><small>' + ['CHAMPION', '2ND PLACE', '3RD PLACE'][i] + '</small><b translate="no"></b></p><em>' + score(r) + '</em>'; d.querySelector('b').textContent = r.name; d.prepend(face(r.h)); W.append(d); }); if (W.children.length) B.querySelector('.rcHs').before(W); } const hs = B.querySelector('.rcHs');
    for (const k of own) { const d = HEROES[k], b = document.createElement('div'); b.className = 'twH ol' + (k === pick ? ' on' : ''); b.style.setProperty('--rc', RAR[d.rar].c); b.append(face(k)); b.insertAdjacentHTML('beforeend', d.name); b.onclick = () => { pick = k; sfx('tap'); lend(k, () => T.hudCard(k)); hs.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); b.classList.add('on'); }; hs.append(b); }
    $('rcGo').onclick = () => enter(pick); $('rcPb').onclick = $('rcPz').onclick = () => { if (busy) return; sfx('tap'); modal(prizes); }; $('rcOut').onclick = () => { if (!busy) Tower.close(); }; if ($('rcNew')) $('rcNew').onclick = () => { ST.tries = []; save(); sfx('tap'); modal(lobby); };
    scene(B.querySelector('.rcScene')); mini(B.querySelector('.rcMini'));
  }
  function enter(k) { if (!k || busy) return; if (mode() === 'server') return enterSrv(k); if (mode() !== 'local') return; if (freeLeft()) { sfx('up'); return fight(k); } if (!ecoSpend(RULE.cost)) return; saveGame(); sfx('up'); fight(k, 1); }
  const NO = { soon: 'The event is not open yet', closed: 'The event is over', poor: 'Not enough ⚡ MAGIC FIRE', pending: 'Wait a moment and try again', hero: 'Pick another hero' };
  async function enterSrv(k) {
    busy = true; sfx('tap'); modal(lobby); let r = null, why = '';
    try {
      for (let i = 0; i < 4; i++) {
        if (i || !(freeLeft() || dev())) { saveGame(); await cloudSettle(); if (!CLOUD.on) throw new Error('the connection was lost'); }
        r = await PxGoods.withFee(() => call('rice_start', { p_hero: k }), 'game'); if (r.no !== 'pay' && r.no !== 'pending') break;
        for (const q of r.pending) takeRoll(q, !!(q.got && q.got[0] && q.got[0].rice));
      }
      take(r.state); if (!r.ok) why = r.why || NO[r.no] || 'The server said no';
    } catch (e) { console.warn('event', e); why = '☁️ The server did not answer. A try you paid for is not lost'; setTimeout(load, 3000); }
    busy = false; if (why) { sfx('no'); toast(why); if (Tower.on && !run()) modal(lobby); return; }
    if (!Tower.on) Tower.open(lobby); modal(null); sfx('up'); fight(k, 0, r.try);
  }
  function prizes(B) {
    B.innerHTML = `<div class="rcWin ol">${title('PRIZES')}<div class="rcPr"><div><i class="b1"></i><b>EMPEROR'S GUARD</b><em>TOP 2 AND 3</em>A badge by your name<p>${RULE.medals.guard} MEDALS</p></div><div class="big"><canvas width="188" height="180"></canvas><div class="tx"><b>THE RICE CROWN</b><em>ONLY FOR THE CHAMPION</em><p>${RULE.crown.climbs} FREE TOWER CLIMBS EVERY DAY<br>ATTACK +${RULE.crown.atk}%</p></div></div><div><i class="b2"></i><b>CHALLENGER</b><em>TOP 4 TO 20</em>A badge by your name<p>${RULE.medals.rest} MEDALS</p></div></div>
      <div class="rcBt" style="margin:12px 0 6px"><button class="btn sbtn ol" id="rcBack" style="background:#3fbf5a">BACK</button>${mode() === 'local' ? [1, 3, 8].map((n) => `<button class="btn sbtn ol" data-try="${n}" style="background:#4a3fa6">PREVIEW #${n}</button>`).join('') : ''}</div></div>`;
    B.querySelectorAll('[data-try]').forEach((b) => { b.onclick = () => { sfx('tap'); tryPrize(+b.dataset.try); }; });
    $('rcBack').onclick = () => { sfx('tap'); modal(lobby); }; treasure(B.querySelector('.big canvas'));
  }
  function trialEnd(B, ev) { const r = ev.res, bt = mine(), srv = !!ev.id, top = srv ? ev.top : bt && ST.tries.includes(r) && bestTry() === r, n = freeLeft(), d = dev(), held = srv && SV && SV.paid, shut = srv && !d && when() !== 'open' && !held; ev.box = B;
    const line = ev.wait ? 'THE SERVER IS CHECKING YOUR RESULT' : ev.lost ? 'THE SERVER DID NOT ANSWER. YOUR LAST SAVED RESULT COUNTS' : ev.odd ? 'THIS WIN COULD NOT BE CONFIRMED, SO IT IS NOT IN THE RANKING' : bt ? `<span>${top || d ? 'THIS IS YOUR BEST TRY' : 'YOUR BEST: ' + score(bt)}</span>` + (bt.rank ? ` · <span>RANK ${bt.rank}</span>` : '') : '';
    B.innerHTML = `<div class="rcWin ol">${title(ev.won ? 'THE EMPEROR HAS FALLEN' : 'THE EMPEROR STILL STANDS')}<div class="rcWide">${SCENE(414, 112)}</div><div class="rcBig" style="color:${ev.won ? '#7dff8a' : '#ffb0b8'}">${ev.won ? 'TIME ' + mmss(r.t) : 'YOU TOOK ' + r.hurt + '% OF HIS HP'}</div>
      <div class="rcLn">${HEROES[r.h].name} · <span>${ev.won ? 'HE LEFT HIS CROWN ON THE FLOOR' : 'YOU LASTED ' + mmss(r.t)}</span></div><div class="rcLn" style="color:${top ? '#7dff8a' : '#c8c0f0'}">${line}</div>
      <div class="rcBt" style="margin:12px 0 6px"><button class="btn sbtn ol go" id="rcGo" style="background:#3fbf5a"${!ev.wait && !shut && (n || d || held || ecoBal() >= RULE.cost) ? '' : ' disabled'}>${ev.wait ? 'WAIT A MOMENT' : shut ? 'THE EVENT IS OVER' : d ? '↻ TRY AGAIN · FREE' : n ? '↻ TRY AGAIN · FREE (' + n + ' LEFT)' : held ? '↻ TRY AGAIN · PAID' : '↻ TRY AGAIN · ' + fmtT(RULE.cost) + ' ' + FIRE}</button><button class="btn sbtn ol" id="rcBack" style="background:#4a3fa6">LEADERBOARD</button><button class="btn sbtn ol" id="rcOut" style="background:#c2304e">LEAVE</button></div></div>`;
    const back = () => { Tower.close(); Tower.open(lobby); };
    $('rcGo').onclick = () => { if (srv) { back(); return enter(r.h); } modal(null); enter(r.h); }; $('rcBack').onclick = () => { sfx('tap'); back(); if (srv) load(); }; $('rcOut').onclick = Tower.close; scene(B.querySelector('.rcScene'), ev.won ? 'ko' : 'laugh', !ev.won && ev.boss.rage); }
  document.head.insertAdjacentHTML('beforeend', `<style>
.rcBdg{display:inline-block;flex:none;width:20px;height:20px;margin:-6px 1px;vertical-align:middle;image-rendering:pixelated;background:url(${EA}e-badges.png) 0 0/40px 20px}.rcBdg.b1{background:url(look/event-art/crown.png) 0 0/20px 20px}.rcBdg.b3{background-position:-20px 0}
#rcWon{z-index:95;background:#0b0616;cursor:pointer;overflow:visible}#rcWon::before{content:'';position:absolute;inset:-300px -600px;background:#0b0616;z-index:-1}
#rcWon .st{position:absolute;left:50%;top:50%;width:960px;height:540px;margin:-270px 0 0 -480px}#rcWon canvas{position:absolute;left:0;top:0;width:960px;height:540px;image-rendering:pixelated;-webkit-mask-image:linear-gradient(90deg,#0000,#000 90px,#000 870px,#0000);mask-image:linear-gradient(90deg,#0000,#000 90px,#000 870px,#0000)}
#rcWon .tp{position:absolute;left:0;right:0;top:484px;text-align:center;color:#ffe08a;font-size:24px;line-height:32px;opacity:0}#rcWon .tp.on{animation:rcTap .9s steps(2,jump-none) infinite}
#rcWon .in{position:absolute;left:0;right:0;top:330px;bottom:0;padding-top:20px;background:linear-gradient(#0b061600,#0b0616d0 50px);text-align:center;opacity:0;visibility:hidden;translate:0 18px;transition:opacity .35s,translate .35s,visibility .35s}#rcWon .in.on{opacity:1;visibility:visible;translate:0 0}
#rcWon .n{font:18px/28px 'Press Start 2P',monospace;color:#ffe08a}#rcWon .g{color:#7dff8a;font-size:18px;line-height:26px}#rcWon .g b{font:22px/34px 'Press Start 2P',monospace;color:#ffe08a}#rcWon .g u{display:inline-block;text-decoration:none;zoom:1.5;margin-right:4px}#rcWon .g u i{display:inline-block;image-rendering:pixelated}#rcWon .s{color:#d8d0ff;font-size:14px;line-height:20px;margin:4px 0 10px}
@keyframes rcTap{from{opacity:1}to{opacity:.25}}
</style>`);
  const TITLE = { 1: 'RICE CHAMPION', 2: "EMPEROR'S GUARD", 3: 'CHALLENGER' }, badgeOf = (place) => (place === 1 ? 1 : place <= 3 ? 2 : 3);
  const badge = (n) => (TITLE[n] ? `<i class="rcBdg b${n}" title="${TITLE[n]}"></i>` : '');
  const BURST = 1.15, LAND = .42, PRIZE = [240, 112];
  function won(p, done = () => {}, wait = 0) {
    art(); const n = badgeOf(p.place), need = ['p-chest', 'p-rays', 'p-words', n === 1 ? 'c-crown' : 'e-badges'];
    if (!need.every((k) => ok(IMG[k])) && wait < 30) return void setTimeout(() => won(p, done, wait + 1), 300);
    let m = $('rcWon'); if (!m) { $('mSum').insertAdjacentHTML('beforebegin', '<div class="modal" id="rcWon"></div>'); m = $('rcWon'); }
    const fmtN = (v) => Math.round(v).toLocaleString('en-US');
    m.innerHTML = `<div class="st"><canvas width="480" height="270"></canvas><div class="tp ol">TAP TO OPEN</div><div class="in">
      ${n === 1 ? `<div class="n">THE RICE CROWN IS YOURS</div><div class="g ol">${RULE.crown.climbs} FREE TOWER CLIMBS EVERY DAY · ATTACK +${RULE.crown.atk}%</div>` : `<div class="g ol"><u>${window.PxItems?.medal?.() || ''}</u><b data-md>0</b> <b>MEDALS</b></div>`}
      <div class="s ol">YOU FINISHED #${p.place} IN THE RICE EMPEROR'S TRIAL.<br>${n === 1 ? 'There is only one crown in the whole game. It shows by your name.' : 'Your new badge shows by your name in the chat and on the leaderboards.'}</div>
      <div class="rcBt"><button class="btn sbtn ol go" data-ok style="background:#3fbf5a">${n === 1 ? 'SEE MY CROWN' : 'THANK YOU'}</button></div></div></div>`;
    const c = m.querySelector('canvas'), tp = m.querySelector('.tp'), inn = m.querySelector('.in'), md = m.querySelector('[data-md]');
    let T0 = 0, at = null, shake = 0, last = 0, closed = false; const once = {}, first = (k) => !once[k] && (once[k] = true), bits = [];
    const add = (N, f) => { for (let i = 0; i < N; i++) bits.push(f(i)); }, GOLDS = ['#fffbe0', '#ffdf6a', '#f2b632', '#ffffff'], PARTY = n === 1 ? ['#ffdf6a', '#ff6a6a', '#fff3dc', '#7fd8ff', '#ffffff'] : n === 2 ? ['#ffdf6a', '#ff6a6a', '#ffffff'] : ['#b9d4ff', '#ffdf6a', '#ffffff'];
    const tap = () => { if (closed) return; if (at === null) { if (T0 < LAND + .25) return; at = T0; tp.classList.remove('on'); sfx('tap'); sfx('sumGather'); } else if (T0 - at < BURST - .1) at = T0 - BURST + .05; };
    m.onclick = tap;
    const key = (e) => { if (!m.classList.contains('show')) return removeEventListener('keydown', key, true); if (!['Enter', ' ', 'Escape'].includes(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (inn.classList.contains('on')) m.querySelector('[data-ok]').click(); else tap(); };
    addEventListener('keydown', key, true);
    m.querySelector('[data-ok]').onclick = (e) => { e.stopPropagation(); if (closed) return; closed = true; m.classList.remove('show'); removeEventListener('keydown', key, true); sfx('tap'); done(); if (n === 1 && window.PxItems) { if (Tower.on) Tower.close(); const i = PxItems.items.find((q) => q.k === 'c-rice'); if (i) PxItems.kit.inv(i.id); else PxItems.bag(); } };
    const tw = twinkle([[14, 58], [28, 60], [66, 60], [81, 58], [48, 60], [6, 22], [91, 22], [31, 14], [66, 14], [42, 10], [45, 30], [22, 50], [74, 50], [10, 76], [86, 76], [52, 4]], .16), clamp = (v) => Math.max(0, Math.min(1, v)), back = (u) => 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2);
    const word = (g, i, y, z) => { if (!ok(IMG['p-words'])) return; const w = Math.round(400 * z), h = Math.round(44 * z); g.drawImage(IMG['p-words'], 0, i * 44, 400, 44, Math.round(240 - w / 2), Math.round(y - h / 2), w, h); };
    m.classList.add('show');
    alive(c, (g, t) => {
      const dt = Math.min(.05, t - last); last = t; T0 = t; const o = at === null ? -1 : t - at, u = o - BURST, X = 176, FLOOR = 94;
      g.fillStyle = '#0b0616'; g.fillRect(0, 0, 480, 270);
      g.save(); if (shake > .2) { g.translate(Math.round(rnd(-shake, shake)), Math.round(rnd(-shake, shake))); shake *= Math.pow(.004, dt); }
      const pan = Math.round(190 * Math.pow(clamp((u - .3) / .75), 2) * (3 - 2 * clamp((u - .3) / .75)));
      if (ok(IMG['t-bg-rice'])) { g.globalAlpha = .34 * (1 - clamp((u - .2) / .8) * .75); g.drawImage(IMG['t-bg-rice'], 0, pan >> 2); g.globalAlpha = 1; }
      if (u > 0 && ok(IMG['p-rays'])) { const z = Math.min(1, .25 + u * 2.2), s = Math.round(270 * z), cy = Math.round(150 + (PRIZE[1] - 150) * clamp(u / .55)); g.globalAlpha = Math.min(1, u * 5); g.drawImage(IMG['p-rays'], Math.floor(t * 11) % 8 * 270, 0, 270, 270, 240 - (s >> 1), cy - (s >> 1), s, s); g.globalAlpha = 1; }
      let y = t < LAND ? -120 + (FLOOR + 120) * Math.pow(t / LAND, 2) : FLOOR - (t < LAND + .24 ? Math.sin((t - LAND) / .24 * Math.PI) * 7 : 0), x = X, f = 0; const hop = at === null && t > 1 ? (t % 1.7) : 9;
      if (t >= LAND && first('land')) { shake = 5; sfx('boom'); add(26, (i) => ({ x: 240 + rnd(-52, 52), y: FLOOR + 108, vx: (i % 2 ? 1 : -1) * rnd(20, 90), vy: rnd(-46, -8), g: 60, l: rnd(.35, .75), a: 0, c: ['#8a6a7a', '#6a4c62', '#b99a9a'][i % 3], z: i % 3 + 1 })); }
      if (t > LAND + .3 && at === null && first('ask')) { tp.classList.add('on'); sfx('up'); }
      if (hop < .42) { x += Math.round(Math.sin(hop * 45) * 2); y -= Math.abs(Math.sin(hop / .42 * Math.PI)) * 5; f = hop > .1 && hop < .32 ? 1 : 0; }
      if (o >= 0 && u < 0) { const k = o / BURST; x += Math.round(rnd(-1, 1) * (1 + k * 4)); y += Math.round(rnd(-1, 1) * k * 2); f = Math.sin(o * o * 38) > -.2 ? 1 : 0; if (Math.random() < .9) { const A = rnd(0, 6.283), D = rnd(90, 150); bits.push({ to: 1, x: 240 + Math.cos(A) * D, y: 150 + Math.sin(A) * D * .7, l: .45, a: 0, c: GOLDS[bits.length % 4], z: 1 + (bits.length % 2) }); } }
      if (u >= 0) f = u < .06 ? 2 : u < .12 ? 3 : u < .28 ? 4 : 5;
      if (f === 1 && !(u >= 0)) { g.globalAlpha = .35 + (o > 0 ? o * .3 : 0); g.fillStyle = '#ffe89a'; for (const [w, h] of [[118, 3], [150, 1]]) g.fillRect(240 - (w >> 1) + x - X, Math.round(y) + 59 - (h >> 1), w, h); g.globalAlpha = 1; }
      const cy = Math.round(y) + pan;
      if (cy < 280) { g.fillStyle = 'rgba(0,0,0,.45)'; const sw = Math.round(54 * clamp(1 - (FLOOR - y) / 260)); g.fillRect(240 - sw, FLOOR + 107 + pan, sw * 2, 3); g.fillRect(240 - sw + 8, FLOOR + 110 + pan, sw * 2 - 16, 1); if (ok(IMG['p-chest'])) g.drawImage(IMG['p-chest'], f * 128, 0, 128, 112, Math.round(x), cy, 128, 112); }
      if (u >= 0 && first('burst')) { shake = 9; sfx('sumBurst'); sfx('sumCrack');
        add(130, (i) => { const A = -Math.PI / 2 + rnd(-1.15, 1.15), V = rnd(90, 330); return { x: 240 + rnd(-30, 30), y: 150, vx: Math.cos(A) * V, vy: Math.sin(A) * V, g: 260, l: rnd(1, 2.3), a: 0, c: PARTY[i % PARTY.length], z: 1 + i % 3, rice: i % 3 === 0, w: rnd(0, 6) }; }); }
      if (u >= 0 && u < .5) { const q = 1 - u / .5; g.fillStyle = '#fff6c0'; for (const [w, a] of [[92, .3], [60, .4], [30, .7]]) { g.globalAlpha = a * q; g.fillRect(240 - (w >> 1), 0, w, 150 + pan); } g.globalAlpha = 1; }
      if (u > .05) { const q = clamp((u - .05) / .6), z = .3 + .7 * Math.min(1, q * 1.5), py = Math.round(148 + (PRIZE[1] - 148) * back(q) + (q >= 1 ? Math.sin(t * 1.8) * 2.4 : 0));
        if (n === 1) { const w = Math.round(96 * z), h = Math.round(88 * z), k = Math.floor((t % SHINE) / .055) + 1; if (ok(IMG['c-crown'])) g.drawImage(IMG['c-crown'], (k < 16 ? k : 0) * 96, 0, 96, 88, 240 - (w >> 1), py - (h >> 1), w, h); if (q >= 1) tw(g, t, 192, py - 44); }
        else { const w = Math.round(80 * z); if (ok(IMG['e-badges'])) g.drawImage(IMG['e-badges'], (n - 2) * 40, 0, 40, 40, 240 - (w >> 1), py - (w >> 1), w, w); if (q >= 1) tw(g, t, 192, py - 40); } }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.a += dt; if (b.a > b.l) { bits.splice(i, 1); continue; }
        if (b.to) { const q = b.a / b.l, e = q * q; g.fillStyle = b.c; g.fillRect(Math.round(b.x + (240 - b.x) * e), Math.round(b.y + (150 - b.y) * e), b.z, b.z); continue; }
        b.vy += b.g * dt; b.vx *= 1 - dt * .9; if (b.max) b.vy = Math.min(b.vy, b.max); b.x += b.vx * dt; b.y += b.vy * dt; if (b.l - b.a < .25 && Math.floor(b.a * 30) % 2) continue; g.fillStyle = b.c;
        if (b.rice) { const s = Math.floor(b.a * 8 + b.w) % 4, d = [[1, 4], [3, 2], [4, 1], [2, 3]][s]; g.fillStyle = '#fff3dc'; g.fillRect(Math.round(b.x), Math.round(b.y), d[0], d[1]); } else g.fillRect(Math.round(b.x), Math.round(b.y), b.z, Math.max(1, Math.round(b.z * Math.abs(Math.cos(b.a * 9 + (b.w || 0)))))); }
      if (u > .8 && Math.random() < dt * (n === 1 ? 26 : 13)) bits.push({ x: rnd(20, 460), y: -4, vx: rnd(-8, 8), vy: rnd(26, 60), g: 24, max: 74, l: 6, a: 0, c: PARTY[Math.random() * PARTY.length | 0], z: 1 + (Math.random() * 3 | 0), rice: Math.random() < .5, w: rnd(0, 6) });
      if (at === null && t > LAND + .12) word(g, 0, 50, 1 + 1.4 * Math.pow(1 - clamp((t - LAND - .12) / .16), 2));
      if (u > .62) { const q = clamp((u - .62) / .15); word(g, n, 30, 1 + 1.8 * (1 - q)); if (q >= 1 && first('word')) { shake = 4; sfx(n === 1 ? 'sumMythic' : 'sumFanfare'); add(34, (i) => { const A = i / 34 * 6.283; return { x: 240 + Math.cos(A) * 90, y: 30 + Math.sin(A) * 12, vx: Math.cos(A) * 130, vy: Math.sin(A) * 60, g: 30, l: rnd(.3, .6), a: 0, c: GOLDS[i % 4], z: 1 + i % 2 }; }); } }
      if (u > 1.05 && first('tell')) inn.classList.add('on');
      if (md && u > 1.15) { const q = clamp((u - 1.15) / .9), v = fmtN(p.medals * (1 - Math.pow(1 - q, 2))); if (md.textContent !== v) { md.textContent = v; if (q < 1) sfx('coin'); else sfx('cash'); } }
      g.restore();
      if (u >= 0 && u < .45) { g.globalAlpha = Math.pow(1 - u / .45, 1.6); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 480, 270); g.globalAlpha = 1; } });
  }
  function tryPrize(place) { if (place === 1 && window.PxItems && !PxItems.items.some((q) => q.k === 'c-rice')) PxItems.gift({ k: 'c-rice', v: RULE.crown.atk * 2, t: 'atk', tv: 0 }); won({ place, medals: place === 1 ? 0 : place <= 3 ? RULE.medals.guard : RULE.medals.rest }); }
  let told = false; const calm = () => !Tower.on && !SUMC.on && !document.querySelector('.modal.show') && !document.getElementById('ar')?.offsetParent;
  setInterval(() => {
    const p = mode() === 'server' && SV && SV.prize; if (!p || p.seen || told || document.hidden || !calm()) return; told = true;
    window.PxItems?.refresh(true); window.ArenaShop?.refresh?.(true);
    won(p, () => { p.seen = true; call('rice_prize_seen').catch((e) => console.warn('event', e)); });
  }, 2000);
  const open = () => { art(); ST = read(); Tower.open(lobby); if (Date.now() - svAt > 15000) load(); };
  const inLobby = () => Tower.on && !run() && $('twM').classList.contains('show') && !!document.querySelector('#twM .rcLb');
  const CARD = { soon: () => 'WIN THE RICE CROWN<br>OPENS IN ' + TIMER(), open: () => 'WIN THE RICE CROWN<br>' + (mode() === 'local' ? '7 DAYS ONLY' : 'ENDS IN ' + TIMER()), over: () => 'SEE THE FINAL RANKING<br>AND THE WINNERS' };
  const card = () => { const m = $('twC'), row = m && m.querySelector('.twCh'); if (!row) return; const w = when(); let c = row.querySelector('.r,.rcE'); m.classList.toggle('rc3', !!w); const big = !!window.TowerUp?.loaded, end = big && w === 'over'; if (big) m.classList.toggle('twF', !w || end);   // after the tower's big update the middle is the tower's, once this event is over
    if (!w) { c?.remove(); return; }
    if (!c) { row.querySelector('.t').insertAdjacentHTML('beforebegin', '<div class="r ol"><i></i><p></p></div>'); c = row.querySelector('.r'); c.onclick = () => { m.classList.remove('show'); sfx('tap'); open(); }; }
    const k = w + dev() + mode() + end; if (c.dataset.k === k) return; c.dataset.k = k; c.classList.toggle('r', !end); c.classList.toggle('rcE', end); c.classList.toggle('rcO', !end && w === 'over'); c.querySelector('p').innerHTML = end ? "<b>THE EMPEROR'S TRIAL</b><small>SEE THE LEADERBOARD</small>" : `<b>THE EMPEROR'S TRIAL</b><small>${CARD[w]()}</small>` + (dev() && w === 'soon' ? '<em style="display:block">DEVELOPERS CAN TEST IT NOW</em>' : ''); };
  function fresh() { card(); if (inLobby() && !busy) modal(lobby); }
  addEventListener('click', () => setTimeout(() => { card(); if ($('twC')?.classList.contains('show') && Date.now() - svAt > 60000) load(); }), true);
  let was = null, ask = 0, askP = 0; setInterval(() => {
    if (mode() === 'server' && !SV && Date.now() > ask) { ask = Date.now() + 60000; load(); }
    const w = when(); if (w) art(); if (w === 'over' && was === 'open') askP = Date.now() + rnd(1000, 40000);
    if (w === 'over' && SV && !SV.prize && SV.me && SV.me.rank <= 40 && clock() < SV.closes + 3600 && Date.now() > askP) { askP = Date.now() + rnd(60000, 100000); load(); }
    if (w !== was) { if (was === 'soon' && w === 'open') { toast("👑 THE EMPEROR'S TRIAL IS OPEN! Tap BATTLE"); sfx('star'); setTimeout(load, rnd(1000, 20000)); } was = w; fresh(); }
    if (typeof LOOK !== 'undefined') LOOK.tag('arenaB', w === 'open' ? 'EVENT' : w === 'soon' ? 'SOON' : '');
    for (const e of document.querySelectorAll('[data-rct]')) e.textContent = left(); }, 1000);
  function ad(next = () => {}, n = 0) {
    if (mode() === 'server' && !SV && n < 12) { if (!n) load(); return setTimeout(() => ad(next, n + 1), 500); }
    if (when() !== 'open') return next(); if (n && (document.querySelector('.modal.show') || SUMC.on || Tower.on)) return n < 300 ? setTimeout(() => ad(next, n + 1), 1000) : 0;
    art(); if (!['c-card', 'c-stage', 'c-rays', 'c-crown'].every((k) => ok(IMG[k])) && n < 40) return setTimeout(() => ad(next, n + 1), 400);
    let m = $('rcAd'); if (!m) { document.head.insertAdjacentHTML('beforeend', `<style>
#rcAd .mbox{width:790px;min-height:0;zoom:.9;padding:4px 18px 14px;border-image:url(${TA}u-panel.png) 14/28px round;background:linear-gradient(#0000 50%,#06030f99),#160e2c url(${TA}u-wall.png) 0 0/80px 80px border-box;image-rendering:pixelated}
#rcAd .mt{height:60px;line-height:36px;padding:14px 10px 0;border-width:0 76px;border-image:url(${TA}u-title.png) 0 38 fill/0 76px round;margin:-2px auto 0;width:fit-content}
#rcAd .live{position:absolute;z-index:2;left:20px;top:84px;padding:2px 8px;background:#e0354f;color:#fff;box-shadow:0 0 0 2px #0e0716;font-size:16px;line-height:22px;animation:ppb .6s steps(2) infinite;rotate:-8deg}
#rcAd .rcPr{justify-content:center;align-items:flex-end;gap:30px;margin:0 0 8px}#rcAd .rcPr .big{zoom:.8667;width:369px;height:360px;margin-right:23px}#rcAd .rcPr .big canvas{width:369px}#rcAd .rcPr>.c{flex:none;position:relative;width:360px;height:356px;padding:0;border:0;border-image:none;cursor:pointer}
#rcAd .c::before{content:'';position:absolute;left:26px;right:26px;top:50px;bottom:6px;box-shadow:0 0 30px 8px #ffb42e;animation:rcLit 1s ease-in-out infinite alternate}
#rcAd .c i{position:absolute;left:0;top:0;width:360px;height:356px;background:url(${EA}c-card.png) 0 0/8640px 356px;animation:rcCard 2s steps(24) infinite}
#rcAd .c p{position:absolute;left:24px;right:24px;top:252px;height:90px;margin:0;display:flex;flex-direction:column;justify-content:center;color:#ffd9c0;font-size:15px;line-height:20px}#rcAd .c p b{font-weight:normal;font-size:20px;line-height:28px;color:#ffe9a0;white-space:nowrap}
#rcAd .ln{margin:0 0 10px;font-size:13px;line-height:18px;text-align:center;color:#c8c0f0}#rcAd .ln b{display:block;font-weight:normal;color:#7dff8a;font-size:15px;line-height:20px}
#rcAd .rcBt .go{min-width:300px;font-size:18px}@media (prefers-reduced-motion:reduce){#rcAd .c i,#rcAd .c::before,#rcAd .live{animation:none}}
</style>`); $('mSum').insertAdjacentHTML('beforebegin', '<div class="modal" id="rcAd"><div class="mbox pnl"></div></div>'); m = $('rcAd'); }
    const B = m.firstElementChild, f = freeLeft(); B.innerHTML = `<button class="btn x ol" data-x>✕</button><div class="live ol">LIVE NOW</div><div class="mt ol">THE RICE EMPEROR'S TRIAL</div>
      <div class="rcPr ol"><div class="c"><i></i><p><b>THE EMPEROR'S TRIAL</b><span>WIN THE RICE CROWN</span>${SV ? `<span>ENDS IN ${TIMER()}</span>` : ''}</p></div><div class="big"><canvas width="188" height="180"></canvas><div class="tx"><b>THE RICE CROWN</b><em>ONLY FOR THE CHAMPION</em><p>${RULE.crown.climbs} FREE TOWER CLIMBS EVERY DAY<br>ATTACK +${RULE.crown.atk}%</p></div></div></div>
      <div class="ln ol"><b>THE FASTEST TIME WINS</b><span>${RULE.free} free tries a day, then ${fmtT(RULE.cost)} MAGIC FIRE each.</span> <span>All heroes are equally strong here.</span></div>
      <div class="rcBt"><button class="btn sbtn ol go" data-go style="background:#3fbf5a">▶ FACE HIM${f || dev() ? ' · FREE' : ''}</button><button class="btn sbtn ol" data-no style="background:#c2304e">LATER</button></div>`;
    const q = (s) => B.querySelector(s), shut = () => { m.classList.remove('show'); sfx('tap'); }, later = () => { shut(); setTimeout(next, 400); }, face1 = () => { shut(); open(); };
    q('[data-x]').onclick = q('[data-no]').onclick = later; q('[data-go]').onclick = q('.c').onclick = face1; m.classList.add('show'); treasure(q('.big canvas')); sfx('up'); }
  window.RiceTrial = { open, ad, badge, won, fight, load, RULE, get state() { return ST; }, get server() { return SV; } };
})();
