// PIXELORIA — turn-based Arena rules (beta). Pure rules: no screen, no clock.
// Only critical hits are luck, and they come from the match's seed: the same state and the same move always give the same result, so a server can check every match later.
// Works in the browser (window.ArenaRules) and in Node (import "./arena-rules.js"; globalThis.ArenaRules).
(() => {
  const CFG = { rounds: 15, skillCost: 3, maxEnergy: 5, startEnergy: 1, guard: 0.5, strong: 1.3, weak: 0.8, crit: 1.5, stunRest: 2 };
  const BEATS = { fire: "wind", wind: "water", water: "fire", light: "dark", dark: "light" };
  // far: can hit the back row while the front still stands. spd 100 = one turn each round.
  // skill: to = "all" | "front" (the row that blocks) | "one" | "team"; m = damage in normal hits
  // crit = the chance in % that a hit does CFG.crit times the damage, rolled for every enemy it hits. Burn and healing never crit.
  // hp = how tough the hero is built. Its ATK is not written here: every hero of one rarity has the same power
  // (HP x ATK x speed x what crits add), so a tough hero hits softer, and one that is fast or often crits hits a bit less. See statsOf.
  const H = {
    ryu:    { elem: "fire",  rar: "M", hp: 5900, spd: 97, crit: 15, far: 0, sk: { n: "DRAGON METEOR",  to: "all",   m: 1.2, d: "Hits every enemy hard" } },
    kuro:   { elem: "dark",  rar: "M", hp: 5500, spd: 106, crit: 25, far: 0, sk: { n: "NIGHT REAPER",   to: "one",   m: 1.9, exec: 1.5, any: 1, d: "One enemy, front or back. +50% if it is below half HP" } },
    yuki:   { elem: "water", rar: "L", hp: 5000, spd: 96, crit: 10, far: 1, sk: { n: "GLACIER BLOOM",  to: "all",   m: 1.05, stun: 1, any: 1, d: "Hits all. Your target is frozen and loses a turn" } },
    hikari: { elem: "light", rar: "L", hp: 5300, spd: 98, crit: 5, far: 1, sk: { n: "DAWN BLESSING",  to: "team",  heal: 0.28, d: "Heals your whole team by 28% of max HP" } },
    mika:   { elem: "light", rar: "E", hp: 5000, spd: 100, crit: 10, far: 1, sk: { n: "SAKURA SEAL",    to: "all",   m: 0.65, drain: 1, d: "Hits all and takes 1 energy from each" } },
    sora:   { elem: "wind",  rar: "E", hp: 4800, spd: 107, crit: 12, far: 1, sk: { n: "TEMPEST",        to: "all",   m: 0.7, push: 0.2, d: "Hits all and delays their next turns a little" } },
    rin:    { elem: "dark",  rar: "E", hp: 4700, spd: 110, crit: 20, far: 1, sk: { n: "SHADOW BIND",    to: "all",   m: 0.6, bind: 1, any: 1, d: "Hits all. Your target can't use its skill next turn" } },
    ren:    { elem: "wind",  rar: "R", hp: 5500, spd: 108, crit: 20, far: 0, sk: { n: "CRESCENT CUT",   to: "front", m: 2.45, d: "Cuts the whole front row" } },
    taro:   { elem: "fire",  rar: "R", hp: 6700, spd: 92, crit: 8, far: 0, sk: { n: "QUAKE PALM",     to: "front", m: 1.4, stun: 1, d: "Hits the front row. Your target loses a turn" } },
    kai:    { elem: "wind",  rar: "R", hp: 4600, spd: 112, crit: 25, far: 1, sk: { n: "ARROW STORM",    to: "all",   m: 0.55, d: "Arrows hit every enemy" } },
    goro:   { elem: "water", rar: "R", hp: 6900, spd: 90, crit: 8, far: 0, sk: { n: "TIDAL CRASH",    to: "front", m: 2.25, last: 1, d: "Hits the front row. Your target goes to the end of the line" } },
    aka:    { elem: "fire",  rar: "R", hp: 5200, spd: 109, crit: 18, far: 0, sk: { n: "BLAZE PILLAR",   to: "one",   m: 2.1, burn: 2, d: "One enemy burns: more damage at its next 2 turns" } },
  };
  // A hero's stats come from its rarity and from how far it has grown. Nothing else.
  const POWER = 5.55e6, RARITY = { R: 1, E: 1.06, L: 1.12, M: 1.2 }, GROW = { lv: 0.02, star: 0.06, asc: 0.06 };
  const NEW = { lv: 1, st: 0, asc: 0 };
  const growth = (w = NEW) => (1 + GROW.lv * (w.lv - 1)) * (1 + GROW.star * w.st) * (1 + GROW.asc * w.asc);
  const might = (k, w) => RARITY[H[k].rar] * growth(w);
  const critAvg = (k) => 1 + (H[k].crit / 100) * (CFG.crit - 1); // what crits add to the damage over many hits
  function statsOf(k, w) { const d = H[k], m = might(k, w); return { hp: Math.round(d.hp * m), atk: Math.round((POWER / d.hp / (d.spd / 100) / critAvg(k)) * m), spd: d.spd, crit: d.crit }; }
  const teamMight = (t, g = {}) => t.reduce((a, k) => a + might(k, g[k]), 0) / t.length;
  // the growth that makes a computer team as strong as `goal` (a teamMight): one level and star count for all four
  function matchTo(team, goal, st = 0) {
    let best = null, bd = 1e9;
    for (let s = 0; s <= 5; s++) for (let lv = 1; lv <= 100; lv++) { const w = { lv, st: s, asc: Math.ceil(lv / 20) - 1 }, d = Math.abs(teamMight(team, Object.fromEntries(team.map((k) => [k, w]))) / goal - 1) + Math.abs(s - st) * 0.004; if (d < bd) { bd = d; best = w; } }
    return { w: best, off: bd };
  }
  const BURN = 0.4; // burn per turn, in normal hits of the hero who lit it
  const mul = (a, b) => (BEATS[a] === b ? CFG.strong : BEATS[b] === a && a !== "light" && a !== "dark" ? CFG.weak : 1);
  // teams: 1 to 4 hero keys each (null = an empty place), slots 0-1 = front row, 2-3 = back row. grow: [{hero: {lv, st, asc}}, {...}], nothing = LV 1
  function start(teamA, teamB, opt = {}) {
    const u = [];
    [teamA, teamB].forEach((t, side) => t.forEach((k, slot) => { if (!k) return; const d = H[k], w = ((opt.grow || [])[side] || {})[k] || NEW, { hp, atk } = statsOf(k, w);
      // equal speed: the sides take turns at going first, slot by slot
      u.push({ id: u.length, side, slot, k, lv: w.lv, hp, max: hp, atk, en: CFG.startEnergy, next: 10000 / d.spd + ((slot + side) % 2 ? 0 : 0.5) + slot * 0.01, guard: false, stun: 0, rest: 0, bind: 0, burn: 0, burnBy: 0, dealt: 0, healed: 0 }); }));
    return { u, ref: u.reduce((a, x) => a + x.atk, 0) / u.length, seed: (opt.seed ?? Math.random() * 4294967296) >>> 0, time: 0, turns: 0, over: false, win: -1 };
  }
  // does this hit crit? Mixed from the seed, the turn and the two heroes
  function crits(s, x, y) { let t = (s.seed ^ Math.imul(s.turns + 1, 0x9e3779b1) ^ Math.imul(x.id * 8 + y.id + 1, 0x85ebca6b)) | 0; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 < H[x.k].crit / 100; }
  const copy = (s) => ({ ...s, u: s.u.map((x) => ({ ...x })) });
  const live = (s, side) => s.u.filter((x) => x.hp > 0 && (side === undefined || x.side === side));
  const actor = (s) => live(s).reduce((a, b) => (b.next < a.next ? b : a));
  const round = (s) => Math.min(CFG.rounds, Math.max(1, Math.ceil(actor(s).next / 100 - 0.06)));
  const row = (x) => (x.slot < 2 ? 0 : 1);
  // the row that takes the blows: the front while anyone stands there, then the back
  const wall = (s, side) => { const l = live(s, side), f = l.filter((x) => row(x) === 0); return f.length ? f : l; };
  function queue(s, n = 8) { const l = live(s).map((x) => ({ id: x.id, t: x.next, d: 10000 / H[x.k].spd })), out = []; while (out.length < n && l.length) { const a = l.reduce((p, q) => (q.t < p.t ? q : p)); out.push(a.id); a.t += a.d; } return out; }
  const canSkill = (s, x) => x.en >= CFG.skillCost && !x.bind;
  // who may be chosen: empty = no choice needed, the move just happens
  function targets(s, x, act) {
    const foe = 1 - x.side, d = H[x.k];
    if (act === "guard" || (act === "skill" && d.sk.to === "team")) return [];
    if (act === "attack") return (d.far ? live(s, foe) : wall(s, foe)).map((y) => y.id);
    if (d.sk.to === "front") return d.sk.stun || d.sk.last ? wall(s, foe).map((y) => y.id) : [];
    if (d.sk.to === "all" && !d.sk.any) return [];
    return (d.sk.any || d.far ? live(s, foe) : wall(s, foe)).map((y) => y.id);
  }
  const hitOf = (x, y, m) => Math.max(1, Math.round(x.atk * m * mul(H[x.k].elem, H[y.k].elem) * (y.guard ? CFG.guard : 1)));
  // what a move would do without a crit: [{id, dmg}]
  function preview(s, x, act, tid) {
    const sk = H[x.k].sk, foe = 1 - x.side;
    if (act === "guard" || (act === "skill" && sk.to === "team")) return [];
    if (act === "attack") return [{ id: tid, dmg: hitOf(x, s.u[tid], 1) }];
    const L = sk.to === "all" ? live(s, foe) : sk.to === "front" ? wall(s, foe) : [s.u[tid]];
    return L.map((y) => ({ id: y.id, dmg: hitOf(x, y, sk.m * (sk.exec && y.hp < y.max / 2 ? sk.exec : 1)) }));
  }
  const hpShare = (s, side) => { const l = s.u.filter((x) => x.side === side); return l.reduce((a, x) => a + x.hp / x.max, 0) / l.length; };
  function finish(s, ev) {
    const a = live(s, 0).length, b = live(s, 1).length;
    if (!a || !b) { s.over = true; s.win = a ? 0 : 1; }
    else if (actor(s).next > CFG.rounds * 100 + 6) { s.over = true; s.time_up = true; s.win = hpShare(s, 0) > hpShare(s, 1) ? 0 : 1; }
    if (s.over) ev.push({ t: "end", win: s.win, time: !!s.time_up });
  }
  // start of a turn: guard drops, burn ticks, a frozen hero passes. Returns the events and whether the hero may move
  function begin(s) {
    const ev = [], x = actor(s); s.time = x.next; s.turns++; x.guard = false;
    if (x.burn > 0) { x.burn--; const d = Math.min(x.hp, x.burnD); x.hp -= d; s.u[x.burnBy].dealt += d; ev.push({ t: "burn", id: x.id, n: d }); if (x.hp <= 0) { ev.push({ t: "ko", id: x.id }); finish(s, ev); return { ev, x, move: false }; } }
    if (x.stun > 0) { x.stun = 0; x.rest = CFG.stunRest; ev.push({ t: "skip", id: x.id }); pass(s, x); finish(s, ev); return { ev, x, move: false }; }
    return { ev, x, move: true };
  }
  function pass(s, x) { x.next = s.time + 10000 / H[x.k].spd; }
  // one move: act = "attack" | "skill" | "guard"
  function play(s, x, act, tid) {
    if (act === "skill" && !canSkill(s, x)) throw new Error("no energy");
    const T = targets(s, x, act); if (T.length && !T.includes(tid)) throw new Error("bad target");
    const sk = H[x.k].sk, ev = [{ t: act, id: x.id, to: tid }];
    if (act === "guard") { x.guard = true; x.en = Math.min(CFG.maxEnergy, x.en + 1); }
    else if (act === "skill" && sk.to === "team") { x.en -= CFG.skillCost; for (const y of live(s, x.side)) { const n = Math.min(y.max - y.hp, Math.round(y.max * sk.heal)); y.hp += n; x.healed += n; y.burn = 0; ev.push({ t: "heal", id: y.id, n }); } }
    else {
      const P = preview(s, x, act, tid);
      for (const p of P) { const y = s.u[p.id], c = !s.sim && crits(s, x, y), dmg = Math.round(p.dmg * (s.sim ? critAvg(x.k) : c ? CFG.crit : 1)), n = Math.min(y.hp, dmg), e = mul(H[x.k].elem, H[y.k].elem); y.hp -= n; x.dealt += n; ev.push({ t: "hit", id: y.id, n: dmg, e, g: y.guard, c }); if (y.hp <= 0) ev.push({ t: "ko", id: y.id }); }
      if (act === "attack") x.en = Math.min(CFG.maxEnergy, x.en + 1);
      else { x.en -= CFG.skillCost;
        for (const p of P) { const y = s.u[p.id]; if (y.hp <= 0) continue;
          if (sk.drain && y.en > 0) { y.en--; ev.push({ t: "drain", id: y.id }); }
          if (sk.push) y.next += (10000 / H[y.k].spd) * sk.push; }
        const y = s.u[tid];
        if (y && y.hp > 0) {
          if (sk.stun) { if (y.rest > 0 || y.stun) ev.push({ t: "resist", id: y.id }); else { y.stun = 1; ev.push({ t: "stun", id: y.id }); } }
          if (sk.bind) { y.bind = 1; ev.push({ t: "bind", id: y.id }); }
          if (sk.last) { const m = Math.max(...live(s).map((z) => z.next)); if (y.next < m) y.next = m + 0.1; ev.push({ t: "last", id: y.id }); }
          if (sk.burn) { y.burn = sk.burn; y.burnBy = x.id; y.burnD = Math.round(x.atk * BURN * mul(H[x.k].elem, H[y.k].elem)); ev.push({ t: "lit", id: y.id }); }
        } }
    }
    if (x.bind) x.bind = 0; if (x.rest > 0) x.rest--;
    pass(s, x); finish(s, ev); return ev;
  }
  // ---------- the computer player: tries every move and scores the result. It can't see coming crits (sim): it counts on the average. level 0 = easy, 1 = normal ----------
  const acts = (s, x) => { const o = []; for (const a of ["attack", "skill", "guard"]) { if (a === "skill" && !canSkill(s, x)) continue; const T = targets(s, x, a); if (T.length) for (const t of T) o.push([a, t]); else o.push([a]); } return o; };
  function worth(s, side) { let v = 0; for (const y of s.u) { if (y.hp <= 0) continue; const k = 0.35 + (0.65 * y.hp) / y.max + y.en * 0.045 - (y.stun ? 0.22 : 0) - (y.bind ? 0.1 : 0) - (y.burn * (y.burnD || 0)) / y.max * 0.6 - ((y.next - s.time) / 100) * 0.07 + (y.guard ? 0.05 * (1.4 - y.hp / y.max) : 0);
      v += (y.side === side ? 1 : -1) * k * (y.atk / s.ref); } return v; }
  function think(s, level = 1) {
    const x = actor(s); let best = null, bv = -1e9;
    for (const [a, t] of acts(s, x)) { const c = copy(s); c.sim = true; play(c, c.u[x.id], a, t); let v = c.over ? (c.win === x.side ? 99 : -99) : worth(c, x.side);
      // easy: ignores weaknesses it could use and keeps its skill for later more often
      if (level === 0) v = a === "skill" ? v * 0.5 : v + (a === "attack" ? (((t * 7 + s.turns * 3) % 5) / 5) * 0.4 : 0);
      if (v > bv) { bv = v; best = [a, t]; } }
    return best;
  }
  function auto(teamA, teamB, la = 1, lb = 1, opt) { const s = start(teamA, teamB, opt); let g = 0; while (!s.over && g++ < 400) { s.time = actor(s).next; const b = begin(s); if (s.over || !b.move) continue; const [a, t] = think(s, b.x.side ? lb : la); play(s, b.x, a, t); } return s; }
  globalThis.ArenaRules = { CFG, HEROES: H, BEATS, RARITY, GROW, statsOf, growth, might, teamMight, matchTo, mul, start, copy, live, actor, round, queue, canSkill, targets, preview, begin, play, think, auto, hpShare, wall };
})();
