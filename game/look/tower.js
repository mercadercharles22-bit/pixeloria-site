// PIXELORIA — the ENDLESS TOWER: a side-view action mode (asked by the owner, 2026-12-22). Original design.
//   Pick one of your heroes and climb: walk, run, dash, jump and jump again in the air, a 4-hit combo of 4 different blows (each
//   weapon has its own), attacks in the air, and the hero's own skill. Every floor has monsters on the floor and on ledges; every 5th floor is a
//   boss with skills of its own, always shown before they hit. The run ends when the hero falls.
//   Heroes are the same big models the main game and the Arena draw (look/art/a-<id>.png, through LOOK) with 11 frames the tower
//   adds (jump, fall, land, sprint and 3 more blows: tools/tower-hero-art.mjs -> look/tower-art/x-<id>.png). Monsters are drawn as in the battle.
//   The HUD and the windows use the main game's own pieces: the stage plate, the hero card, the boss bar, the gold panels.
//   Every 5 floors the tower changes hall (moonlit, ember, frost, neon, rice, jade). From floor 2 there are traps that hurt the hero: spikes in the
//   floor and on ledges, fire vents (from floor 4) and swinging blades (from floor 6); each one shows itself before it hurts.
//   Room art: tools/tower-art.mjs (Pixelorama). Effects: pixelfx. Strength: heroStats() (level, stars, ascends, items).
//   THE PRIZE RUN (phase 2, supabase/tower.sql): a signed-in player pays 50,000 MAGIC FIRE to climb (100,000 before the big update, 1 Shard till 2026-12-26), 5 runs a day. The server opens and closes the
//   run, counts the floors only as fast and as high as the hero could really go, and pays every floor (payOf)
//   cleared, withdrawable after the next 00:00 UTC; a boss floor may leave an item (0.3%).
//   A hero that falls can stand up again on the same floor with half its HP: 1 Shard each time, 3 times a climb (revive(), server: tower-revive.sql).
//   Until the server's switch is on, only developer wallets climb for prizes; everyone else (and anyone not signed in) gets a practice run.
//   PC: A/D or arrows walk · LEFT CLICK attack (hold for the whole combo) · RIGHT CLICK dash · S skill when the blue bar is full ·
//   SPACE/W/UP jump, again in the air, hold for higher · SHIFT run (or tap a direction twice) · DOWN + jump drops from a ledge · ESC
//   pause. J and K still attack and cast. Phones: the buttons.
(() => {
  const VW = 480, VH = 270, RW = 800, GY = 236, G = 980, TA = 'look/tower-art/', LA = 'look/art/';
  const FW = 144, FH = 112, OX = 58, OY = 101, HS = 1.3; // a hero frame and its feet; monsters are drawn 1.3x like in the battle
  // frames of a hero: 0-33 from the main game's sheet, 34-44 from the tower's own (first frame, how many, per second, loops)
  const CLIP = { ko: [26, 4, 9], jump: [34, 2], fall: [36, 2, 8, 1], land: [38, 1], sprint: [39, 6, 16, 1] };
  // each hero's weapon, as the art draws it, and the 4 blows of a combo: the battle's strike, then 3 more (frames 45-56)
  const WPN = { ren: 'sword', aka: 'sword', ryu: 'sword', kuro: 'scythe', taro: 'fist', goro: 'fist', kai: 'bow', rin: 'bow', mika: 'staff', hikari: 'staff', yuki: 'staff', sora: 'staff' };
  const BLOW = [{ w: .05, s: .13, r: .1, m: 1, kb: 70, go: 115, y: .55 }, { w: .05, s: .12, r: .1, m: 1.1, kb: 70, go: 95, y: .42 },
    { w: .06, s: .14, r: .1, m: 1.25, kb: 90, go: 70, y: .62 }, { w: .1, s: .17, r: .2, m: 2, kb: 200, go: 185, y: .55, big: 1 }];
  const BLOWX = { sword: [{}, { pop: 1 }, { around: 1 }, {}], scythe: [{}, { pop: 1 }, { around: 1 }, {}], fist: [{}, {}, { pop: 1 }, {}], staff: [{}, {}, {}, {}], bow: [{}, {}, {}, {}] };
  const C = { walk: 96, dash: 430, dashT: .17, dashCd: .42, sprint: 184, accG: 1350, accA: 820, fric: 1500, jump: 395, jump2: 350, cut: 170, coyote: .1, buffer: .13, hang: .28, inv: 1, mpHit: 6, mpSec: 3, bossEvery: 5, see: 240, wake: 9, grow: 1.05, hitGrow: 1.04, mobHp: 60, mobAtk: 56, trapHp: 5500, bossHp: .45, bossAtk: 1.4, touch: .2, start: 5, poise: 2, potFloors: 3, deep: 1.05, deepAt: 20, potWeak: .6, cleanHeal: .08, dodgeHeal: .02, blessEvery: 2, revives: 3, revHp: .5, potGap: 12, rage: 50, rageBoss: 80 };   // a floor up: monsters 1.05x health, 1.04x blows, and more of them
  // match: the monsters grow with the hero. All that makes a hero stronger than it was at LV 1 (level, stars, ascension, gear, items) makes them
  // stronger too, to the power .8: their health follows the hero's attack, their blows the hero's health. A LV 37 hero (16x) keeps a 1.7x edge
  // on each side instead of 16x, so levels still help a few floors but never walk through the tower. The server's floor cap counts the same (tower.sql)
  // monsters of the tower, by floor: the game's own (ENEMY in index.html). kind: melee · bomb (throws) · shot (spits)
  const MOBS = [{ k: 'ninja', from: 1, kind: 'melee' }, { k: 'brute', from: 1, kind: 'melee' }, { k: 'tengu', from: 2, kind: 'melee' }, { k: 'kappa', from: 3, kind: 'shot' },
    { k: 'bomber', from: 7, kind: 'bomb' }, { k: 'guard', from: 11, kind: 'melee' }];
  // floors 16-20 belong to World 4 and floors 21-25 to World 5: their own monsters (wd = how wide) and bosses. They come with loadBig() in index.html
  const HALLMOBS = { '-neon': [{ k: 'bug', kind: 'melee' }, { k: 'glitch', kind: 'melee' }, { k: 'drone', kind: 'shot' }, { k: 'firewall', kind: 'melee' }], '-rice': [{ k: 'riceguard', kind: 'melee' }, { k: 'ricearcher', kind: 'shot' }, { k: 'sparrow', kind: 'melee' }, { k: 'scarecrow', kind: 'melee' }] };
  const WIDE = { bug: 24, glitch: 27, drone: 25, firewall: 34, riceguard: 25, ricearcher: 24, sparrow: 26, scarecrow: 28, buch: 46, emperor: 50 };
  const BOSSES = ['boss', 'tlord', 'shogun', 'buch', 'emperor', 'tlord'];   // one for each hall
  const BOSSDO = { boss: ['quake'], tlord: ['call'], shogun: ['blades'], buch: ['call', 'quake'], emperor: ['blades', 'quake'] };   // what each boss can do beside slam, orbs and dash
  const CALLS = { tlord: 'tengu', buch: 'bug' };
  const mail = (s, x, y) => { const c = typeof SHOT_IMG !== 'undefined' && SHOT_IMG.mail; if (ok(c)) g.drawImage(c, x - 8, y - 5, 16, 11); else { g.fillStyle = '#ffffff'; g.fillRect(x - 6, y - 4, 12, 8); } };   // the letters of the SPAM DRONE and of BUCH
  // how a melee monster strikes: from = how near it starts, wind = how long the warning lasts, m = how hard. steady: a light blow does not break the warning
  const MOVES = { ninja: { k: 'lunge', from: 88, wind: .48, m: 1 }, tengu: { k: 'leap', from: 150, wind: .5, m: 1.05 }, brute: { k: 'smash', from: 44, wind: .75, m: 1.35, steady: 1 }, guard: { k: 'cut', from: 0, wind: .5, m: 1.1 },
    bug: { k: 'lunge', from: 78, wind: .42, m: .85 }, glitch: { k: 'lunge', from: 110, wind: .5, m: 1 }, firewall: { k: 'smash', from: 44, wind: .75, m: 1.3, steady: 1 }, riceguard: { k: 'cut', from: 46, wind: .5, m: 1.1 }, sparrow: { k: 'leap', from: 150, wind: .45, m: 1 }, scarecrow: { k: 'smash', from: 46, wind: .7, m: 1.35, steady: 1 } };
  // elites: from floor 3, one monster can be a stronger one with a golden edge. Beating it fills part of the skill bar
  const ELITE = { swift: { n: 'SWIFT', c: '#9effe0', hp: 1.5, atk: 1.05, spd: 1.55 }, giant: { n: 'GIANT', c: '#ffb347', hp: 2.4, atk: 1.25, spd: .85, sc: 1.28 }, bomb: { n: 'VOLATILE', c: '#ff7a8a', hp: 1.6, atk: 1.05, spd: 1.1 } };
  // blessings: after every 2nd floor you pick one of three. They last for this climb only. Each has levels, and the first one after a boss gives two levels at once.
  // Four paths: 3 levels in one path awaken it (WAKE)
  const PATH = { flame: { n: 'FLAME', c: '#ff8a5a' }, storm: { n: 'STORM', c: '#ffd84a' }, moon: { n: 'MOON', c: '#c8a8ff' }, earth: { n: 'EARTH', c: '#8ae07a' } };
  const WAKE = { need: 3, flame: { n: 'INFERNO', t: 'Your skill does 50% more damage' }, storm: { n: 'THUNDER GOD', t: 'Critical hits do 2x damage, not 1.6x' }, moon: { n: 'ECLIPSE', t: 'After a dash your next blow does 2x damage, once every 3 seconds' }, earth: { n: 'MOUNTAIN', t: 'Under 40% HP you take 25% less damage' } };
  const BLESS = [
    { k: 'atk', p: 'flame', max: 5, n: 'SHARP EDGE', i: 's-sword', t: (l) => '+' + 18 * l + '% attack' },
    { k: 'skill', p: 'flame', max: 4, n: 'INNER FLAME', i: 's-fire', t: (l) => '+' + 35 * l + '% skill damage' },
    { k: 'burn', p: 'flame', max: 3, n: 'EMBER BLADE', i: 'i-fire', t: (l) => 'Your hits burn: ' + 60 * l + '% of your attack over 3 seconds' },
    { k: 'burst', p: 'flame', max: 3, n: 'WILDFIRE', i: 'i-boom', t: (l) => 'A fallen monster blows up: ' + 130 * l + '% of your attack to the ones near it' },
    { k: 'crit', p: 'storm', max: 4, n: 'LUCKY STAR', i: 's-star', t: (l) => '+' + 12 * l + '% chance of a critical hit' },
    { k: 'mp', p: 'storm', max: 3, n: 'CLEAR MIND', i: 's-bolt', t: (l) => 'The skill bar fills ' + 25 * l + '% faster' },
    { k: 'chain', p: 'storm', max: 3, n: 'CHAIN LIGHTNING', i: 'i-chain', t: (l) => 'Every 5th hit: lightning does ' + 120 * l + '% of your attack to 3 monsters' },
    { k: 'spd', p: 'storm', max: 3, n: 'LIGHT STEPS', i: 's-wind', t: (l) => '+' + 8 * l + '% speed, dash is ready ' + 15 * l + '% sooner' },
    { k: 'dodge', p: 'moon', max: 3, n: 'MOON DANCE', i: 's-sparkle', t: (l) => 'A perfect dodge: +' + 12 * l + ' skill bar, ' + 20 * l + '% more damage' },
    { k: 'frost', p: 'moon', max: 3, n: 'FROST TOUCH', i: 's-water', t: (l) => 'Your hits slow monsters by ' + 12 * l + '%, bosses by half of that' },
    { k: 'ward', p: 'moon', max: 2, n: 'MOON WARD', i: 'i-moon', t: (l) => 'Blocks the first ' + (l > 1 ? l + ' blows' : 'blow') + ' on every 2nd floor' },
    { k: 'mark', p: 'moon', max: 3, n: 'LAST LIGHT', i: 's-skull', t: (l) => '+' + 25 * l + '% damage to enemies under 40% HP' },
    { k: 'hp', p: 'earth', max: 5, n: 'STRONG HEART', i: 's-heart', t: (l) => '+' + 6 * l + '% max HP' },
    { k: 'def', p: 'earth', max: 4, n: 'STONE SKIN', i: 's-lock', t: (l) => 'You take ' + 5 * l + '% less damage' },
    { k: 'thorn', p: 'earth', max: 3, n: 'THORNS', i: 's-warn', t: (l) => 'A blow that hits you gives ' + 150 * l + '% of your attack back to all near you' },
    { k: 'spring', p: 'earth', max: 3, n: 'WARM SPRING', i: 's-plus', t: (l) => 'Heals ' + l + '% HP on every new floor' },
    { k: 'pot', max: 2, n: 'ALCHEMIST', i: 'i-flask', c: '#7dff8a', t: (l) => 'A potion also gives +' + 20 * l + '% damage for 12 seconds' },
    { k: 'life', max: 1, n: 'SECOND DAWN', i: 's-light', c: '#fff2a8', t: () => 'Once, a deadly blow leaves you at 20% HP' }];
  for (const b of BLESS) if (b.p) b.c = PATH[b.p].c;
  // the same in short, for the cards: the number that grows, and what it is
  const SHORT = { atk: [(l) => '+' + 18 * l + '%', 'ATTACK'], skill: [(l) => '+' + 35 * l + '%', 'SKILL DAMAGE'], burn: [(l) => 60 * l + '%', 'OF YOUR ATTACK AS FIRE DAMAGE OVER 3 SECONDS'], burst: [(l) => 130 * l + '%', 'OF YOUR ATTACK TO ALL NEAR A MONSTER THAT FALLS'],
    crit: [(l) => '+' + 12 * l + '%', 'CHANCE OF A CRITICAL HIT'], mp: [(l) => '+' + 25 * l + '%', 'FASTER SKILL BAR'], chain: [(l) => 120 * l + '%', 'OF YOUR ATTACK TO 3 MONSTERS, EVERY 5TH HIT'], spd: [(l) => '+' + 8 * l + '%', 'SPEED, AND YOUR DASH IS READY SOONER'],
    dodge: [(l) => '+' + 20 * l + '%', 'DAMAGE AFTER A PERFECT DODGE, AND MORE SKILL BAR'], frost: [(l) => '-' + 12 * l + '%', 'SPEED OF MONSTERS YOU HIT. BOSSES: HALF'], ward: [(l) => l + (l > 1 ? ' BLOCKS' : ' BLOCK'), 'STOPS THE FIRST BLOWS ON EVERY 2ND FLOOR'], mark: [(l) => '+' + 25 * l + '%', 'DAMAGE TO ENEMIES UNDER 40% HP'],
    hp: [(l) => '+' + 6 * l + '%', 'MAX HP'], def: [(l) => '-' + 5 * l + '%', 'DAMAGE YOU TAKE'], thorn: [(l) => 150 * l + '%', 'OF YOUR ATTACK BACK TO ALL NEAR YOU WHEN YOU ARE HIT'], spring: [(l) => '+' + l + '%', 'HP ON EVERY NEW FLOOR'],
    pot: [(l) => '+' + 20 * l + '%', 'DAMAGE FOR 12 SECONDS AFTER A POTION'], life: [() => '1 LIFE', 'ONCE, A DEADLY BLOW LEAVES YOU AT 20% HP'] };
  // every hero climbs with the same HP and attack, as in the Emperor's Trial (look/rice-event.js): the player and the blessings decide, not the levels or the items.
  // mobHp and mobAtk (in C) are how much stronger the monsters are than in the main game, to fit these stats
  const SAME = { hp: 40000, atk: 2500 };
  const has = (k) => (R && R.bless && R.bless[k]) || 0;
  const pathOf = (p) => BLESS.reduce((n, b) => n + (b.p === p ? has(b.k) : 0), 0), awake = (p) => pathOf(p) >= WAKE.need;
  // the halls, the monsters, the elites and the blessings on offer are the same for every player on the same day (UTC), so a ranking compares the players and not their luck
  const power = () => (1 + .18 * has('atk')) * (R.dodgeT > 0 ? 1.25 + .2 * has('dodge') : 1) * (R.brewT > 0 ? 1 + .2 * has('pot') : 1);   // on top of the hero's attack
  // the hero's skill in the tower, from the skill's effect in the main game
  const SKFX = { slash: 'melee/sword-slash', pillar: 'holy/holy-pillar', wave: 'impacts/ground-slam', rain: 'impacts/crit-hit', ice: 'ice/ice-spikes', reaper: 'melee/scythe-reap',
    tide: 'water/wave-crash', bind: 'shadow/shadow-tendrils', flame: 'fire/flame-pillar', heal: 'holy/heal-aoe', meteor: 'fire/meteor', tornado: 'nature/tornado' };
  const FXN = ['fire/torch', 'fire/flamethrower', 'impacts/hit-spark', 'impacts/crit-hit', 'impacts/heavy-landing', 'impacts/ground-slam', 'spawn/poof', 'spawn/spawn-portal', 'ui/exclamation',
    'explosions/small-explosion', 'lightning/zap-hit', 'shadow/dark-explosion', 'holy/heal', ...new Set(Object.values(SKFX))];
  const RED = ['#ffb0a8', '#f04a5c', '#9c1c40'];
  const POTK = ['small', 'medium', 'full'];   // the potions on the board, keys 1, 2, 3 (look/potions.js)
  const IMG = {}, img = (n, dir = TA) => IMG[n] || (IMG[n] = Object.assign(new Image(), { src: dir + n + '.png' }));
  for (const n of ['t-bg', 't-tile', 't-plat', 't-door', 't-orb', 't-wave', 't-warn', 't-bomb', 't-spike', 't-blade', 't-vent', 't-chain', 't-hud', 't-bg-ember', 't-bg-frost', 't-bg-jade', 't-tile-ember', 't-tile-frost', 't-tile-jade', 't-bg-neon', 't-tile-neon']) img(n);
  // the halls: every 5 floors the stone, the night and the torches change colour
  const HALLS = [{ k: '', n: 'MOONLIT HALL' }, { k: '-ember', n: 'EMBER HALL', torch: ['#2a0808', '#5a0e10', '#8a1418', '#c4221e', '#f2481d', '#ff7a2a', '#ffb03d', '#ffe08a', '#ffffff'] },
    { k: '-frost', n: 'FROST HALL', torch: ['#0c1430', '#162c5c', '#1f4f94', '#2f7fcc', '#58b4ec', '#9bdcff', '#d8f4ff', '#ffffff', '#ffffff'] },
    { k: '-neon', n: 'NEON HALL', torch: ['#1a0630', '#3a0c5a', '#6a1490', '#b01fb8', '#ff4fae', '#ff8ad0', '#7ae8ff', '#c8f8ff', '#ffffff'] },
    { k: '-rice', n: 'RICE HALL', torch: ['#2a1604', '#5a300a', '#8a5210', '#c47a18', '#f2a51d', '#ffc83a', '#ffe06a', '#fff2b0', '#ffffff'] },
    { k: '-jade', n: 'JADE HALL', torch: ['#0d1a0c', '#173a14', '#265e18', '#3f8a1e', '#6cb82a', '#a8e04a', '#e0ff8a', '#f4ffd0', '#ffffff'] }];
  const hallOf = (f) => HALLS[Math.floor((f - 1) / 5) % HALLS.length];
  const art = (n, k) => (ok(IMG[n + k]) ? IMG[n + k] : IMG[n]);
  // traps: how long each part of a cycle lasts, how hard a touch hits on floor 1, as a part of a LV 1 hero's health
  const TRAP = { spike: { down: 1.6, warn: .5, up: .9, hurt: .1 }, vent: { down: 1.9, warn: .7, up: .8, hurt: .12 }, blade: { amp: 55, per: 2.6, len: 160, hurt: .14 } };
  const NEWTRAP = { 2: 'WATCH OUT FOR SPIKES!', 4: 'FIRE VENTS!', 6: 'SWINGING BLADES!' };
  for (const n of ['g-boss', 'g-band', 'u-ring']) img(n, LA);
  for (const b of BLESS) img(b.i, 'sprites/ui/');   // ready before the first choice
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  const $ = (id) => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const toward = (v, w, d) => (v < w ? Math.min(w, v + d) : Math.max(w, v - d));
  const RNG = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const fmt = (n) => (typeof fmtT === 'function' ? fmtT(n) : Math.round(n).toLocaleString());
  const look = () => typeof LOOK !== 'undefined';

  /* ---------- pixelfx: the game's loaded effects, and the few more the tower needs ---------- */
  const FX = { mods: {}, back: {}, live: [], frame: null, cv: null, g: null, img: null, o32: null };
  async function fxLoad() {
    if (FX.frame || typeof PFX === 'undefined' || !PFX.lib) return;
    FX.cv = document.createElement('canvas'); FX.cv.width = VW; FX.cv.height = VH; FX.g = FX.cv.getContext('2d'); FX.img = FX.g.createImageData(VW, VH); FX.o32 = new Uint32Array(FX.img.data.buffer); FX.frame = PFX.lib.createFrame(VW, VH);
    let base = './node_modules/pixelfx/src/'; if (await fetch(base + 'core/index.js').then((r) => r.status === 404, () => false)) base = './lib/pixelfx/src/';
    for (const n of FXN) { if (PFX.mods[n]) { FX.mods[n] = PFX.mods[n]; continue; } try { FX.mods[n] = await import(new URL(base + 'fx/' + n + '.js', location.href).href); } catch (e) { console.warn('tower effect', n, e); } }
    for (const n in FX.mods) FX.back[n] = Object.values(FX.mods[n]).some((v) => typeof v === 'function' && /drawBack/.test(String(v)));   // does it ever draw behind the characters?
  }
  function fx(n, x, y, o = {}) { if (!FX.frame || !FX.mods[n]) return null; const f = PFX.lib.createFx(FX.mods[n], { x: Math.round(x), y: Math.round(y), seed: (Math.random() * 1e6) | 0, ...o }); f.life = o.life ?? Infinity; f.keep = !!o.keep; f.back = !!FX.back[n]; FX.live.push(f);
    const one = FX.live.filter((l) => !l.keep); if (one.length > 14) FX.live.splice(FX.live.indexOf(one[0]), 1); return f; }

  /* ---------- hero frames ---------- */
  const XF = {};
  function frame(k, i) {
    if (!look() || !LOOK.on(k)) return null; if (i < 34) return LOOK.fr(k, i);
    const key = k + i; if (XF[key]) return XF[key]; const s = IMG['x-' + k]; if (!ok(s)) return LOOK.fr(k, i >= 45 ? [13, 14, 15, 17][(i - 45) % 4] : i >= 39 ? 6 + (i - 39) : i === 38 ? 23 : 7); // the tower's sheet not here yet: the closest frame of the main one
    const c = document.createElement('canvas'); c.width = FW; c.height = FH; c.getContext('2d').drawImage(s, (i - 34) * FW, 0, FW, FH, 0, 0, FW, FH); return (XF[key] = c);
  }
  const clip = (a, t) => { const [s, n, fps = 10, loop] = CLIP[a], i = Math.floor(Math.max(0, t) * fps); return s + (loop ? i % n : Math.min(n - 1, i)); };
  function flat(c, col) { const key = '__' + col; if (c[key]) return c[key]; const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const q = o.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, o.width, o.height); return (c[key] = o); }

  /* ---------- the run ---------- */
  let R = null, on = false, raf = 0, last = 0, wasPaused = false, best = +(localStorage.getItem('pixeloria.tower.best') || 0);
  // the prize run: what it costs and pays must match private.tower_rule() in supabase/tower.sql
  // cap: all the prizes of one day together are at most this much. The same numbers are in tower-fair.sql
  const TOWER = { runs: 5, cost: 50000, cap: 105000 };
  // what five floors pay together: each floor a tenth of it, the boss six tenths. Floor 15 brings the price of the climb back
  const blockPay = (b) => [10000, 25000, 35000, 40000][b] ?? 50000;
  const floorPay = (f) => blockPay(Math.floor((f - 1) / 5)) * (f % 5 ? 1 : 6) / 10;
  const payOf = (f) => { let t = 0; for (let i = 1; i <= f; i++) t += floorPay(i); return t; };
  const won = (f) => Math.min(payOf(f), R && R.run && TS ? Math.max(0, TS.cap - TS.paid - (TS.shared || 0)) : TOWER.cap);   // what this climb really pays: never over the day's limit
  const nextPay = (f) => { const v = won(f + 1) - won(f); return v > 0 ? 'NEXT FLOOR +' + fmt(v) : "TODAY'S LIMIT IS REACHED"; };
  let TS = null, tsAt = 0, tsBusy = false, busy = false;   // the server's tower state, and when it came
  const srv = () => typeof CLOUD !== 'undefined' && CLOUD.on && !S.noSave && !!window.PXCloud;
  const prize = () => srv() && TS && (TS.live || TS.dev);
  // since 2026-12-24 the tower is only for players with a deposit or a pack paid in SOL (shard-tower-gate.sql). Practice runs are left for tests on this PC
  const TEST = typeof GAME_VER !== 'undefined' && GAME_VER === 'dev';
  const barred = () => !(TS && TS.crown) && (TS ? TS.dep === false : !srv() && !TEST);
  const barTxt = () => TS && TS.dep_min > 0 ? 'Only for players who deposited ' + fmt(TS.dep_min) + ' $MAGIC in all, or bought a pass or pack.' + (TS.dep_sum > 0 ? ' You: ' + fmt(TS.dep_sum) + '.' : '') : 'Only for players who deposited 100,000 $MAGIC in all, or bought a pass or pack.';
  // the DEPOSIT button: out of the tower and into the deposit page of the WALLET
  function toDeposit() { adNext = null; close(); openEco(); let n = 0; const go = () => { if (!$('mEco').classList.contains('show') || DEP.on) return; if (depOn()) { DEP.on = true; DEP.msg = ''; renderEco(); } else if (n++ < 20) setTimeout(go, 300); }; go(); }
  async function call(fn, args) { const sb = await PXCloud.ready(); const { data, error } = await sb.rpc(fn, args || {}); if (error) throw error; return data; }
  const takeAll = (list) => { for (const q of list || []) takeRoll(q, !!(q.got && q.got[0] && q.got[0].tower)); };   // the tower's own rolls quietly: its window tells
  async function tsLoad() { if (!srv() || tsBusy) return; tsBusy = true;
    try { const r = await call('tower_state'); TS = r; tsAt = Date.now(); window.Potions?.set(r.potions); if (r.pending && r.pending.length) { takeRolls(r.pending); saveGame(); } } catch (e) { console.warn('tower', e); }
    tsBusy = false; if (on && !R && $('twM').classList.contains('show')) modal('pick'); }
  const NO = { deposit: 'The ENDLESS TOWER is for players who deposited or bought a pass or pack', off: 'The prize tower is not open yet', runs: 'No runs left today', poor: 'Not enough ⚡ MAGIC FIRE: a climb costs ' + fmt(TOWER.cost), old: 'The price of a climb has changed: reload the game', hero: 'That hero is not in your saved game yet: wait a moment', pending: 'Wait a moment and try again' };
  const price = () => (TS && TS.crown ? 0 : TOWER.cost);   // free for the player who has the RICE CROWN (supabase/rice-prizes.sql)
  const left = () => { const s = Math.max(0, (TS ? TS.day_left : 0) - (Date.now() - tsAt) / 1000); return Math.floor(s / 3600) + 'H ' + Math.floor(s % 3600 / 60) + 'M'; };
  // this browser's own random id: all accounts that climb in it share one day's limit
  const device = () => { const K = 'pixeloria.tower.dev'; let v = localStorage.getItem(K); if (!/^[a-zA-Z0-9-]{16,64}$/.test(v || '')) { v = crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join(''); localStorage.setItem(K, v); } return v; };
  async function climb(k) {
    if (busy) return; busy = true; modal('pick');
    try {
      saveGame(); await cloudSettle();
      const r = await PxGoods.withFee(async () => { const q = { p_hero: k, p_cost: price(), p_dev: device() }; let a = await call('tower_start', q); if (a.no === 'pending') { takeRolls(a.pending); saveGame(); await cloudSettle(); a = await call('tower_start', q); } return a; }, 'game');
      if (r.state) { TS = r.state; tsAt = Date.now(); window.Potions?.set(r.state.potions); }
      busy = false;
      if (!r.ok) { sfx('no'); toast(r.why || NO[r.no] || 'The server said no'); return modal('pick'); }
      takeAll(r.pending); saveGame(); cloudPush(true);   // the price
      sfx('up'); hudCard(k); start(k, { run: r.run, top: r.top });
    } catch (e) { busy = false; console.warn('tower', e); sfx('no'); toast('☁️ The server did not answer. Try again in a moment'); modal('pick'); }
  }
  // a floor was cleared: the server keeps count, so a closed page still pays for it. What it gets is the proof of the floor (tower_step in tower-update.sql): the climb's clock,
  // the monsters beaten, their health and what is left of the hero's. One call at a time; what did not arrive goes again with the next floor
  function report(n) { if (!R || !R.run) return; const h = R.hero; R.proof.push({ f: n, t: +R.t.toFixed(1), k: R.kills - R.lgK, d: Math.round(R.lgD), hp: +(h.hp / h.max).toFixed(2) }); R.lgK = R.kills; R.lgD = 0; tell(R); }
  function tell(rr) { return rr.telling = (rr.telling || Promise.resolve()).then(async () => { if (!rr.proof.length || rr.lost) return;
    try { const r = await call('tower_step', { p_run: rr.run, p_log: rr.proof }); if (r.no === 'run') rr.lost = true; else { if (!r.ok) console.warn('tower', r); rr.proof = rr.proof.filter((q) => q.f > r.floor); } } catch (e) { console.warn('tower', e); } }); }
  // the run is over: the server works out the prize
  async function finish() {
    const rr = R; if (!rr || !rr.run || rr.end) return; rr.end = { wait: true };
    try { for (let i = 0; i < 3 && (i === 0 || rr.proof.length && !rr.lost); i++) { if (i) await new Promise((q) => setTimeout(q, 1500)); await tell(rr); }   // the last floors first
      const r = await call('tower_end', { p_run: rr.run, p_floor: rr.floor - 1, p_why: rr.quit ? 'quit' : 'ko' });
      if (r.state) { TS = r.state; tsAt = Date.now(); } rr.end = r.ok ? r : { no: r.no };
      takeAll(r.pending); saveGame(); cloudPush(true); if (r.ok && (r.pay > 0 || r.items.length)) { sfx('coin'); setTimeout(() => sfx('star'), 160); }
    } catch (e) { console.warn('tower', e); rr.end = { err: true }; }
    if (R === rr && rr.shown) modal('over');   // the window is already up: show the prize in it
  }
  /* ---------- standing up again: 1 Shard, C.revives times a climb ---------- */
  // the climb stays open on the server until the player says no, so nothing is paid or lost while the window asks
  const freeRev = () => !R.run && srv();   // a practice climb of a signed-in player takes nothing
  const canRevive = () => !R.ev && !R.quit && !R.lost && R.revived < C.revives && (freeRev() || S.shard >= 1);
  async function revive() {
    const rr = R; if (!rr || !rr.ask || rr.revBusy) return;
    if (rr.run) {
      rr.revBusy = true; modal('revive'); let r = null;
      try { // p_n: which revive this is, so an answer that got lost is never paid twice
        const q = { p_run: rr.run, p_n: rr.revived + 1 };
        for (let n = 0; n < 2; n++) { saveGame(); await cloudSettle(); r = await call('tower_revive', q); if (r.no !== 'pending') break; takeRolls(r.pending); }
        takeAll(r.pending); saveGame(); cloudPush(true);
      } catch (e) { console.warn('tower', e); r = null; }
      rr.revBusy = false; if (R !== rr) return;
      if (!r) { sfx('no'); toast('☁️ The server did not answer. Try again in a moment'); return modal('revive'); }
      if (r.no) { sfx('no'); if (r.no === 'pending') { toast(NO.pending); return modal('revive'); } toast(r.no === 'shard' ? 'You have no 🔷 Shard' : 'This climb is closed already'); return endClimb(); }
      rr.top = r.top;
    } else if (!freeRev()) { if (S.shard < 1) { sfx('no'); return endClimb(); } S.shard--; saveGame(); }
    standUp();
  }
  function endClimb() { if (!R || !R.ask) return; R.ask = false; finish(); modal('over'); }
  function standUp() {
    const h = R.hero; R.revived++; R.over = R.shown = R.ask = false; R.endT = R.slow = 0; R.floorT = 0;
    Object.assign(R, { shots: R.shots.filter((q) => q.me), waves: [], warns: [], blasts: [] });
    Object.assign(h, { dead: false, deadT: 0, hp: h.max * C.revHp, inv: 3, hurt: 0, act: null, vx: 0 });
    for (const e of R.mobs) if (e.hp > 0 && Math.abs(e.x - h.x) < 130) { if (e.kind !== 'boss') e.vx = (e.x < h.x ? -1 : 1) * 240; e.stun = Math.max(e.stun || 0, 1.2); }   // room to breathe
    for (const k in keys) keys[k] = false; for (const k in tap) tap[k] = false; hk = ''; last = performance.now(); modal(null); R.flash = .14; R.shake = .25;
    fx('holy/holy-pillar', h.x, h.y, { life: 1.2 }); R.rings.push({ x: h.x, y: h.y - h.hh / 2, t: 0, col: '#8ae6ff' }); sparks(h.x, h.y - h.hh / 2, '#8ae6ff', 16); num('REVIVED!', h.x, h.y - h.hh - 18, '#8ae6ff', 2); sfx('star'); potHud();
  }
  const keys = {}, tap = {};   // keys held · pressed this frame
  function heroOf(k, same) {   // same: the stats of an event; the tower itself gives every hero SAME
    const d = HEROES[k], s = same || SAME;
    return { k, d, x: 60, y: GY, vx: 0, vy: 0, face: 1, ground: true, air: 0, hp: s.hp, max: s.hp, atk: s.atk, mp: 30, inv: 0, hurt: 0, land: 0, coyote: 0, jbuf: 0, abuf: 0, drop: 0, hang: .28, dashT: 0, dashCd: 0, airDashed: false, w: WPN[k] || (d.melee ? 'sword' : 'staff'),
      act: null, t: 0, run: 0, dbl: 9, dblD: 0, dash: false, sprint: false, dustT: 0, trailT: 0, trail: [], dead: false, deadT: 0, hh: Math.min(look() ? LOOK.tall(k) : 64, 76), ranged: !d.melee, padRun: false, mh: 1, ma: 1 };
  }
  // ev: an event that changes the climb (look/rice-event.js): its own room, doors, monsters and windows. Without it R.ev is null and nothing changes
  function start(k, run, ev) {
    if ($('twPot')) $('twPot').style.visibility = ev && ev.dry ? 'hidden' : '';
    img('x-' + k);
    R = { ev: ev || null, day: Math.floor((window.TowerUp ? TowerUp.now() : Date.now()) / 864e5), proof: [], lgK: 0, lgD: 0, telling: null, run: run ? run.run : null, top: run ? run.top : 0, hero: heroOf(k, ev && ev.same), floor: 0, mobs: [], shots: [], waves: [], warns: [], nums: [], parts: [], rings: [], plats: [], torches: [], portal: null, cam: 0, t: 0, kills: 0, bosses: 0,
      flawless: 0, revived: 0, ask: false, drunk: 0, bless: {}, used: {}, blessing: null, rerolls: 1, hitN: 0, ward: 0, eclT: 0, ecl: false, dodgeT: 0, brewT: 0, fade: 1, fadeTo: 0, hits: [], paused: false, over: false, boss: null, shake: 0, banner: 0, stop: 0, slow: 0, flash: 0, combo: 0, comboT: 0, clearT: 0, bossHp: 1, endT: 0, best0: best };
    next(); modal(null); hudFloor(); potHud(); loop0();
  }
  // a new floor: ledges, torches, monsters (or the boss)
  function next() {
    const f = ++R.floor, rng = RNG(f * 7919 + 13 + R.day % 9973 * 104729), boss = f % C.bossEvery === 0; if (f > 1) report(f - 1);
    Object.assign(R, { clean: true, dodgeN: 0, mobs: [], shots: [], waves: [], warns: [], blasts: [], parts: [], rings: [], hits: [], portal: null, boss: null, banner: 2.4, clearT: 0, combo: 0, floorT: 0, rage: 0 }); FX.live = [];
    const h = R.hero; Object.assign(h, { x: 60, y: GY, vx: 0, vy: 0, face: 1, ground: true, air: 0, inv: 1, act: null, trail: [] }); if (boss) h.hp = Math.min(h.max, h.hp + h.max * .1);
    if (has('spring')) { const v = Math.min(h.max - h.hp, h.max * .01 * has('spring')); if (v > 0) { h.hp += v; num('+' + fmt(v), h.x + 20, h.y - h.hh - 8, '#7dff8a', 1); } }
    R.ward = f % 2 ? 0 : has('ward');
    if (f > 1 && (f - 1) % C.potFloors === 0) { if (Object.keys(R.used).length) num('POTIONS ARE READY AGAIN', h.x + 60, h.y - h.hh - 26, '#7dff8a', 1); R.used = {}; potHud(); }   // floors 4, 7, 10...
    R.cam = 0;
    if (R.ev && R.ev.room) return R.ev.room();
    // ledges: two rows, never on top of each other, all reachable with one jump from the row under them
    R.plats = []; if (!boss || rng() < .5) { for (const [y, n] of [[176, 2 + (rng() * 2 | 0)], [116, 1 + (rng() * 2 | 0)]]) { for (let i = 0; i < n; i++) { const w = 16 * (5 + (rng() * 4 | 0)); let x = 0, fit = false; for (let t = 0; t < 24 && !fit; t++) { x = 112 + Math.floor(rng() * (RW - 220 - w) / 16) * 16; fit = !R.plats.some((p) => p.y === y && x < p.x + p.w + 40 && x + w + 40 > p.x); } if (fit) R.plats.push({ x, y, w }); } } }
    R.torches = [150, 400, 650].map((x) => ({ x }));   // drawn from a baked strip (torchStrip)
    R.hall = hallOf(f);
    // traps: spikes from floor 2, fire vents from 4, swinging blades from 6; never by the door you come in by or the door up, never two close together
    R.traps = []; const nT = boss ? Math.floor(f / 10) : f < 2 ? 0 : f < 4 ? 1 : f < 10 ? 2 : f < 15 ? 3 : 4, kinds = ['spike', ...(f >= 4 ? ['vent'] : []), ...(f >= 6 ? ['blade'] : [])];
    for (let i = 0, tries = 0; i < nT && tries < 60; tries++) {
      const k = i === 0 && NEWTRAP[f] ? kinds[kinds.length - 1] : kinds[(rng() * kinds.length) | 0], x = 160 + Math.floor(rng() * (RW - 290) / 8) * 8;   // the newest kind shows up first on the floor it arrives
      if (R.traps.some((t) => Math.abs(t.x - x) < 100)) continue;
      let y = GY, w = k === 'spike' ? 32 + 16 * (rng() * 2 | 0) : 24;
      if (k === 'spike' && rng() < .35) { const wide = R.plats.filter((p) => p.w >= 96 && Math.abs(p.x + p.w / 2 - x) < 120); if (wide.length) { const p = wide[0]; y = p.y; w = 32; R.traps.push({ k, x: p.x + p.w / 2, y, w, t: rng() * 3 }); i++; continue; } }
      R.traps.push({ k, x, y, w, t: rng() * 3, fire: null }); i++;
    }
    if (boss) { const k = BOSSES[(f / C.bossEvery - 1) % HALLS.length]; R.boss = mob(k, RW - 150, GY, 'boss', f); R.boss.skill = 2.2; R.mobs.push(R.boss); R.bossHp = 1; }
    else { const pool = HALLMOBS[R.hall.k] || MOBS.filter((m) => f >= m.from), n = Math.min(10, C.start + Math.floor(f / 4)); for (let i = 0; i < n; i++) { const far = R.plats.filter((p) => p.x + p.w > 270), m = pool[(rng() * pool.length) | 0], onP = far.length && rng() < .4 ? far[(rng() * far.length) | 0] : null;   // nobody waits right at the door you came in by
      const x = onP ? Math.max(onP.x + 14, 250) + rng() * Math.max(0, onP.x + onP.w - 14 - Math.max(onP.x + 14, 250)) : 250 + rng() * (RW - 290), e = mob(m.k, x, onP ? onP.y : GY, m.kind, f); R.mobs.push(e); }
      for (let q = 0; q < (f < 11 ? 1 : f < 21 ? 2 : 3); q++) if (f >= 3 && rng() < Math.min(.85, .4 + f * .03)) { const c = R.mobs.filter((e) => e.kind === 'melee' && !e.elite), e = c[(rng() * c.length) | 0], ks = Object.keys(ELITE), E = ELITE[ks[(rng() * ks.length) | 0]];
        if (e) { e.elite = E; e.hp = e.max = e.max * E.hp; e.atk *= E.atk; e.fast = E.spd; if (E.sc) { e.sc *= E.sc; e.z *= E.sc; e.w *= E.sc; e.h *= E.sc; } } } }
    for (const e of R.mobs) fx('spawn/poof', e.x, e.y, { life: 1 });
    sfx(boss ? 'boss' : 'star'); hudFloor();
  }
  // where a trap is in its cycle: 0 down, 1 warning, 2 up (hurts). A blade always hurts; its angle comes from its clock
  function trapState(t) { const T = TRAP[t.k]; if (t.k === 'blade') return 2; const q = t.t % (T.down + T.warn + T.up); return q < T.down ? 0 : q < T.down + T.warn ? 1 : 2; }
  const bladeAt = (t) => { const T = TRAP.blade, a = T.amp * Math.sin(t.t / T.per * Math.PI * 2), r = a * Math.PI / 180; return { a, px: t.x + Math.sin(r) * T.len, py: Math.cos(r) * T.len, cx: t.x + Math.sin(r) * (T.len + 21), cy: Math.cos(r) * (T.len + 21) }; };
  function trapsStep(dt) {
    const h = R.hero, hurt = (k) => Math.min(h.max * .4, C.trapHp * TRAP[k].hurt * 0.38 * Math.pow(1.1, R.floor - 1)),   // grows with the floor, not with your HP
       seen = (x) => x > R.cam - 20 && x < R.cam + VW + 20;
    for (const t of R.traps) {
      const was = trapState(t); t.t += dt; const st = trapState(t);
      if (t.k === 'spike') { if (st === 2 && was !== 2 && seen(t.x)) sfx('tap');
        if (st === 2 && !h.dead && Math.abs(h.x - t.x) < t.w / 2 + 3 && h.y > t.y - 12 && h.y <= t.y + 1) hurtHero(hurt('spike'), t.x, 1); }
      else if (t.k === 'vent') {
        if (st === 1) { if (Math.random() < dt * 14) R.parts.push({ dust: 1, x: t.x + rnd(-9, 9), y: GY - 2, vx: rnd(-8, 8), vy: -rnd(20, 50), life: rnd(.4, .7), max: .7, sz: 2, g: -10 }); if (Math.random() < dt * 8) R.parts.push({ x: t.x + rnd(-8, 8), y: GY - 3, vx: rnd(-20, 20), vy: -rnd(60, 120), life: .3, max: .3, col: '#ffb347', sz: 1, g: 200 }); }
        if (st === 2 && was !== 2) { t.fire = fx('fire/flamethrower', t.x, GY - 2, { angle: -90, reach: 64, keep: true, light: .8 }); if (seen(t.x)) sfx('boom'); }
        if (st !== 2 && t.fire) { t.fire.stop(); t.fire = null; }
        if (st === 2 && !h.dead && Math.abs(h.x - t.x) < 11 && h.y > GY - 74) hurtHero(hurt('vent'), t.x, 1); }
      else { const b = bladeAt(t), bx = clamp(b.cx, h.x - 9, h.x + 9), by = clamp(b.cy, h.y - h.hh * .9, h.y);
        if (!h.dead && Math.hypot(b.cx - bx, b.cy - by) < 12) hurtHero(hurt('blade'), b.cx, 1); }
    }
  }
  // how much stronger the monsters of a floor are. Past floor 20 they grow faster (C.deep), so potions alone do not carry a climb
  const rise = (g, f) => Math.pow(g, f - 1) * Math.pow(C.deep, Math.max(0, f - C.deepAt));
  function mob(k, x, y, kind, f) {
    const d = ENEMY[k], B = kind === 'boss', Z = !!(d.look && d.look.big), sc = Z ? d.h / 50 : HS * (d.scale || 1), hp = d.hp * (B ? C.bossHp : 1) * rise(C.grow, f) * C.mobHp, atk = d.atk * (B ? C.bossAtk : 4.4) * rise(C.hitGrow, f) * C.mobAtk;
    return { k, d, kind, x, y, vx: 0, vy: 0, face: -1, hp, max: hp, atk, sc, w: Z ? WIDE[k] || 26 : 18 * sc, h: Z ? Math.min(d.h, 92) : 40 * sc, z: Z ? 1 : 0, st: 'idle', stT: rnd(.3, 1.2), cd: rnd(.8, 1.8), flash: 0, stun: 0, ground: true, awake: false, fast: 1, elite: null, hop: 0, thru: 0, t: rnd(0, 9), skill: 0, sk: null, rage: false };
  }

  /* ---------- the hero ---------- */
  function heroStep(dt) {
    const h = R.hero; h.t += dt;
    for (const q of ['inv', 'hurt', 'land', 'coyote', 'jbuf', 'abuf', 'drop', 'dashT', 'dashCd']) h[q] = Math.max(0, h[q] - dt);
    if (h.dead) { h.deadT += dt; h.vx = toward(h.vx, 0, 600 * dt); move(h, dt); return; }
    h.dodge = Math.max(0, (h.dodge || 0) - dt); R.dodgeT = Math.max(0, R.dodgeT - dt); R.brewT = Math.max(0, R.brewT - dt); R.eclT = Math.max(0, R.eclT - dt);
    if (!R.clearT) mpUp(C.mpSec * dt);   // not on a cleared floor: no waiting there for a free skill
    h.dbl += dt;
    const dir = keys.left && !keys.right ? -1 : keys.right && !keys.left ? 1 : 0, a = h.act;
    // tapping a direction twice runs, until it is let go
    for (const [k, d] of [['left', -1], ['right', 1]]) if (tap[k]) { if (h.dbl < .26 && h.dblD === d) h.dash = true; h.dbl = 0; h.dblD = d; }
    if (!dir) h.dash = false;
    h.sprint = !!dir && (keys.run || h.dash || h.padRun);
    let want = dir * (h.sprint ? C.sprint : C.walk) * (1 + .08 * has('spd'));
    if (a) want = a.k === 'skill' ? 0 : want * .2;
    if (h.hurt > 0) want = h.vx;
    // the dash (right click): a burst the way you hold, or the way you face; it goes on as a run while the direction is held
    if (tap.dash && h.dashCd <= 0 && h.hurt <= 0 && (!a || a.k === 'atk') && (h.ground || !h.airDashed)) {
      const d = dir || h.face; h.face = d; h.act = null; h.dashT = C.dashT; h.dashCd = C.dashCd * (1 - .15 * has('spd')); h.dodge = .24; h.vx = d * C.dash; h.inv = Math.max(h.inv, .14); if (dir) h.dash = true; if (R.eclT <= 0 && awake('moon')) R.ecl = true;
      if (!h.ground) { h.airDashed = true; h.vy = Math.min(h.vy, 0); } puff(h.x - d * 6, h.y, 6, 1.2, -d); R.rings.push({ x: h.x - d * 8, y: h.y - h.hh / 2, t: 0, col: '#ffffff' }); sfx('tap'); }
    if (h.dashT > 0) { h.vx = Math.sign(h.vx || h.face) * C.dash; if (!h.ground) h.vy = 0; }
    else if (!a || a.k !== 'atk' || a.t > a.w + a.s * .5) h.vx = toward(h.vx, want, (h.ground ? (want ? C.accG : C.fric) : C.accA) * dt);
    if (dir && !a && h.hurt <= 0) h.face = dir;
    // jumping: pressed a little early or a little after leaving a ledge still counts; letting go early makes it lower
    if (tap.jump) h.jbuf = C.buffer;
    const free = !a || (a.k === 'atk' && a.t > a.w + a.s);
    if (h.jbuf > 0 && free && h.hurt <= 0) {
      if (keys.down && h.ground && onPlat(h)) { h.drop = .22; h.ground = false; h.y += 2; h.jbuf = 0; }
      else if (h.ground || h.coyote > 0) { h.vy = -C.jump; h.ground = false; h.coyote = 0; h.air = 1; h.jbuf = 0; h.act = null; puff(h.x, h.y, 6, 1); sfx('tap'); }
      else if (h.air < 2) { h.vy = -C.jump2; h.air = 2; h.jbuf = 0; h.act = null; R.rings.push({ x: h.x, y: h.y - 4, t: 0, col: h.d.skill.c || '#ffffff' }); puff(h.x, h.y, 4, .6); sfx('tap'); }
    }
    if (!keys.jump && h.vy < -C.cut && !h.ground && h.air === 1) h.vy = -C.cut;
    // attacking: a press during a swing is kept for the next one, so a combo flows
    if (tap.attack) h.abuf = .22; else if (keys.attack) h.abuf = Math.max(h.abuf, .05);   // held: the combo goes on by itself
    if (h.abuf > 0 && h.hurt <= 0 && h.dashT <= 0) { if (!h.act) atk(0); else if (h.act.k === 'atk' && h.act.hit && h.act.t > h.act.w + h.act.s * .55 && h.act.n < 3) atk(h.act.n + 1); }
    if (tap.skill) { if (h.mp >= 100 && h.hurt <= 0 && (!h.act || h.act.k === 'atk')) skill(); else if (h.mp < 100) sfx('no'); }
    if (h.act) actStep(h, dt);
    const hang = h.act && h.act.k === 'atk' && !h.ground && h.hang > 0; if (hang) h.hang -= dt;   // a short hang in the air, once per jump: then the hero falls, attacking or not
    const was = h.ground; move(h, dt, h.drop > 0, h.dashT > 0 && !h.ground ? 0 : hang ? .4 : 1); if (h.ground) { h.hang = C.hang; h.airDashed = false; }
    if (was && !h.ground && h.vy >= 0 && h.air === 0) { h.coyote = C.coyote; h.air = 1; }
    if (h.landed) { h.land = .1; const k = clamp(h.fall / 500, .3, 1.4); puff(h.x - 6, h.y, Math.round(4 + k * 5), k); puff(h.x + 6, h.y, Math.round(3 + k * 4), k); if (h.fall > 560) { fx('impacts/heavy-landing', h.x, h.y, { life: .7 }); R.shake = Math.max(R.shake, .12); } }
    if (h.ground && Math.abs(h.vx) > 30) { h.run += Math.abs(h.vx) * dt / (h.sprint ? 12.5 : 11); h.dustT -= dt; if (h.dustT <= 0) { h.dustT = h.sprint ? .07 : .17; puff(h.x - h.face * 8, h.y, h.sprint ? 2 : 1, .5, -h.face); } }
    h.trailT -= dt; if ((h.sprint && Math.abs(h.vx) > 120) || h.dashT > 0 || (h.act && h.act.k === 'skill')) { if (h.trailT <= 0) { h.trailT = h.dashT > 0 ? .03 : .06; const c = frame(h.k, heroFrame(h)); if (c) h.trail.push({ c, x: h.x, y: h.y, face: h.face, life: .24 }); } }
    for (const t of h.trail) t.life -= dt; h.trail = h.trail.filter((t) => t.life > 0);
  }
  const onPlat = (b) => b.y < GY && R.plats.some((p) => Math.abs(b.y - p.y) < 1 && b.x > p.x - 4 && b.x < p.x + p.w + 4);
  // gravity, walls and the ledges you can jump up through
  function move(b, dt, through, gk = 1) {
    const y0 = b.y; b.landed = false; b.vy = Math.min(620, b.vy + G * gk * dt); b.x = clamp(b.x + b.vx * dt, 14, RW - 14); b.y += b.vy * dt;
    if (b.y >= GY) { if (!b.ground) { b.landed = true; b.fall = b.vy; } b.y = GY; b.vy = 0; b.ground = true; b.air = 0; return; }
    if (b.vy >= 0 && !through) for (const p of R.plats) if (y0 <= p.y + .5 && b.y >= p.y && b.x > p.x - 4 && b.x < p.x + p.w + 4) { if (!b.ground) { b.landed = true; b.fall = b.vy; } b.y = p.y; b.vy = 0; b.ground = true; b.air = 0; return; }
    if (b.ground && !onPlat(b)) b.ground = false;
  }
  // the frame the hero shows now
  function heroFrame(h) {
    const t = h.t, a = h.act;
    if (h.dead) return clip('ko', h.deadT);
    if (h.hurt > 0) return h.hurt > .16 ? 24 : 25;
    if (h.dashT > 0) return h.ground ? 40 : 36;
    if (a && a.k === 'atk') { const q = a.t;
      if (!a.n) { if (q < a.w) return q < a.w / 2 ? 12 : 13; if (q < a.w + a.s) return 14 + Math.min(2, Math.floor((q - a.w) / a.s * 3)); return 17; }   // blow 1: the battle's strike
      const b = 45 + (a.n - 1) * 4; if (q < a.w) return b; if (q < a.w + a.s) return q < a.w + a.s * .35 ? b + 1 : b + 2; return b + 3; }               // blows 2-4: the tower's own
    if (a && a.k === 'skill') { const q = a.t; if (q < .14) return q < .07 ? 18 : 19; if (q < a.T) return 20 + Math.floor(q * 9) % 2; return 22; }   // lets go when the effect lands
    if (!h.ground) return h.vy < -90 ? 34 : h.vy < 70 ? 35 : clip('fall', t);
    if (h.land > 0) return 38;
    if (Math.abs(h.vx) > 24) return h.sprint ? 39 + Math.floor(h.run) % 6 : 6 + Math.floor(h.run) % 6;
    if (R.clearT > .2 && R.clearT < 1.8) return 30 + Math.floor(t * 7) % 4;
    return Math.floor(t * 7) % 6;
  }
  function atk(n) { const h = R.hero, B = BLOW[n]; h.act = { k: 'atk', n, t: 0, w: B.w, s: B.s, r: B.r, hit: false }; h.abuf = 0; }
  function actStep(h, dt) {
    const a = h.act; a.t += dt;
    if (a.k === 'atk') {
      if (!a.hit && a.t >= a.w) { a.hit = true; strike(h, a.n); }
      if (a.t >= a.w + a.s + a.r) h.act = null;
    } else if (a.t >= a.end) h.act = null;   // the skill's effect and hits run on their own clock (later), so they land even after the pose ends
  }
  // later(t, fn): runs fn after t seconds of the world's own time, so hit-stop and slow motion hold it too
  const later = (t, fn) => (t <= 0 ? fn() : R.hits.push({ t, fn }));
  const crit = () => Math.random() < .12 + .12 * has('crit');
  const critX = () => (awake('storm') ? 2 : 1.6);
  const mpUp = (v) => { const h = R.hero; h.mp = Math.min(100, h.mp + v * (1 + .25 * has('mp'))); };
  // same stats, but a close range hero has to stand next to the danger: its blows do 1.25x, a shot from far .95x
  function strike(h, n) {
    const B = BLOW[n], X = BLOWX[h.w][n], m = B.m, big = !!B.big;
    if (h.ground) h.vx = h.face * B.go;
    else if (big) { h.vy = Math.max(h.vy, 260); h.hang = 0; }   // the last hit in the air dives down
    else if (h.hang > 0 && h.vy > 0) h.vy *= .35;               // the others only slow the fall a little, never lift
    if (h.ranged) { const col = h.d.proj || h.d.skill.c || '#ffffff'; R.shots.push({ me: 1, x: h.x + h.face * 22, y: h.y - h.hh * B.y, vx: h.face * (big ? 440 : 380), vy: 0, life: ((h.d.range || 150) + 120) / 380, dmg: h.atk * m * .95 * power(), col, arrow: !!h.d.arrow, big, r: 4 }); sfx('tap'); return; }
    const reach = 46 + (big ? 12 : 0); let hit = 0;
    // a whirlwind cuts behind too; a rising cut or an uppercut throws the monster up instead of away
    for (const e of R.mobs) if (e.hp > 0 && e.y - e.h < h.y + 6 && e.y > h.y - h.hh - (X.pop ? 30 : 10) && (e.x - h.x) * h.face > (X.around ? -reach * .8 - e.w / 2 : -14) && Math.abs(e.x - h.x) < reach + e.w / 2) { const c = crit(); hurtMob(e, h.atk * m * 1.25 * power() * (c ? critX() : 1), X.pop ? 30 : B.kb, c, big || X.pop); hit++; }
    if (hit) { mpUp(C.mpHit * hit); R.stop = big ? .1 : n === 2 ? .065 : .05; R.shake = Math.max(R.shake, big ? .18 : n === 2 ? .09 : .06); sfx(big ? 'crit' : 'hit'); } else sfx('tap');
  }
  // when each skill's effect really lands, in seconds into the effect, read from its pixelfx file (HIT, ERUPT, OPEN, CRASH, act.hits),
  // where it goes (at: ahead of the hero · each: on the nearest monsters) and how far it reaches. front/ice: the hit runs out along the floor.
  const SKT = { slash: { hit: .06, at: 30, w: 78, ahead: 1, m: 6.2 }, pillar: { hit: .66, each: 3, w: 42, m: 3.9 }, wave: { hit: .02, at: 30, w: 104, front: 1, m: 3.8 },
    rain: { hit: .04, each: 4, w: 30, rain: 1, m: 3.3 }, ice: { hit: .04, at: 16, w: 172, ice: 1, m: 4.4 }, reaper: { hit: .14, at: 0, w: 80, ahead: 1, m: 7.8 },
    tide: { hit: 1.2, at: 80, w: 110 }, bind: { hit: .34, at: 70, w: 46 }, flame: { hit: .55, each: 1, w: 44, m: 5.4 }, heal: { hit: .3, at: 0, w: 96, m: 2.6, heal: 0.025 },
    meteor: { hit: .62, at: 110, w: 64, m: 7.4 }, tornado: { hit: .12, at: 60, w: 38, ticks: 3, m: 4.8 } };
  const slamAt = (d) => .015 + .6 * (1 - Math.cbrt(1 - clamp((d - 7) / 97, 0, 1)));                        // ground-slam: when its shock front reaches d
  const iceAt = (d) => .04 + .44 * (1 - Math.pow(1 - clamp(d / 172, 0, 1), 1 / 1.7)) + .05;               // ice-spikes: when the frost line reaches d and the spike is up
  // the skill: the hero gathers power (cast, hold) and lets go at the very moment the effect lands; that is when the damage comes
  function skill() {
    const h = R.hero, sk = h.d.skill || { m: 3, fx: 'slash' }, P = SKT[sk.fx] || { hit: .06, at: 30, w: 80, ahead: 1 }, face = h.face, fy = floorUnder(h);
    const T = clamp(P.hit, .3, .7), st = T - P.hit, start = Math.max(0, st), pre = Math.max(0, -st);   // a slow effect starts early (pre), a fast one waits
    let spots;
    if (P.each) { const near = R.mobs.filter((e) => e.hp > 0 && (e.x - h.x) * face > -12 && Math.abs(e.x - h.x) < 240 && Math.abs(e.y - fy) < 100).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x)).slice(0, P.each);
      spots = near.length ? near.map((e) => ({ x: e.x, y: e.y })) : [{ x: h.x + face * 90, y: fy }]; }
    else spots = [{ x: h.x + face * P.at, y: fy }];
    h.mp = 0; h.vx = 0; if (!h.ground) h.vy = Math.min(h.vy, 0); h.act = { k: 'skill', t: 0, T, end: T + .28 }; h.inv = Math.max(h.inv, T + .5);
    num(sk.n || 'SKILL!', h.x, h.y - h.hh - 18, sk.c || '#ffd84a', 2); sfx('energy');
    if (P.rain) for (const s of spots) for (let i = 0; i < 7; i++) { const y0 = -rnd(10, 60), x = s.x + rnd(-14, 14); R.parts.push({ arrow: 1, x: x - 30, y: y0, vx: 30 / T, vy: (s.y - 18 - y0) / T, g: 0, life: T, max: T, col: sk.c || '#d8ffe0', sz: 1 }); }
    later(start, () => { const n = SKFX[sk.fx] || 'impacts/crit-hit';
      for (const s of spots) { const f = fx(n, s.x, s.y, { life: P.hit + (P.ticks ? 1.6 : 1.2), flip: face < 0 }); if (f) for (let q = 0; q < pre; q += 1 / 60) f.update(Math.min(1 / 60, pre - q)); } });
    later(T, () => land(h, sk, P, spots, face));
  }
  function land(h, sk, P, spots, face) {
    if (R.over) return;
    R.shake = .35; R.stop = .12; R.flash = .12; sfx('skill');
    if (P.heal && h.healed !== R.floor && h.hp < h.max) { h.healed = R.floor; const v = Math.min(h.max - h.hp, h.max * P.heal); h.hp += v; num('+' + fmt(v), h.x, h.y - h.hh - 8, '#7dff8a', 1); sfx('heal'); }   // once on each floor: past that, potions are the way to heal
    const dmg = h.atk * power() * (1 + .35 * has('skill') + (awake('flame') ? .5 : 0)) * (P.m || sk.m || 3) * 1.2 / (P.ticks || 1), o = spots[0];
    // how long after the landing a monster is reached, or -1 when the skill misses it
    const reach = (e) => {
      if (P.each) return spots.some((s) => Math.abs(e.x - s.x) < P.w + e.w / 2 && Math.abs(e.y - s.y) < 40) ? 0 : -1;
      const d = Math.abs(e.x - o.x), ahead = (e.x - o.x) * face;
      if (P.front) return d < P.w + e.w / 2 && Math.abs(e.y - o.y) < 30 ? Math.max(0, slamAt(Math.max(0, d - e.w / 2)) - P.hit) : -1;
      if (P.ice) return ahead > -e.w / 2 && ahead < P.w + e.w / 2 && Math.abs(e.y - o.y) < 40 ? Math.max(0, iceAt(Math.max(0, ahead - e.w / 2)) - P.hit) : -1;
      if (P.ahead && (e.x - h.x) * face < -16) return -1;
      return d < P.w + e.w / 2 && e.y > o.y - 100 && e.y < o.y + 12 ? Math.max(0, d - e.w / 2) / 700 : -1;   // the blow spreads out from where it lands
    };
    for (let k = 0; k < (P.ticks || 1); k++) later(k * .5, () => {
      if (k) { R.shake = Math.max(R.shake, .15); sfx('hit'); }
      for (const e of R.mobs) { if (e.hp <= 0) continue; const t = reach(e); if (t < 0) continue;
        later(t, () => { if (e.hp <= 0) return; hurtMob(e, dmg, P.ticks ? 90 : 230, false, true); fx('impacts/crit-hit', e.x, e.y - e.h / 2, { life: .6 }); }); }
    });
  }
  // dashing through a blow at the last moment: the world slows, the skill bar fills a little and the hero hits harder for a while
  const mend = (k) => { const h = R.hero, v = Math.min(h.max - h.hp, h.max * k); if (v > 0) { h.hp += v; num('+' + fmt(v), h.x + 16, h.y - h.hh - 8, '#7dff8a', 1); } };
  function perfect(h) {
    if (!R.ev && R.dodgeN++ < 3) mend(C.dodgeHeal);   // the first three on a floor
    h.dodge = 0; h.inv = Math.max(h.inv, .35); R.slow = Math.max(R.slow, .28); R.dodgeT = 3; mpUp(15 + 12 * has('dodge')); R.dodges = (R.dodges || 0) + 1;
    num('PERFECT!', h.x, h.y - h.hh - 14, '#8af0ff', 1); R.rings.push({ x: h.x, y: h.y - h.hh / 2, t: 0, col: '#8af0ff' }); sparks(h.x, h.y - h.hh / 2, '#8af0ff', 10); sfx('star');
  }
  function hurtHero(dmg, from, soft) {   // soft: touching a monster or a trap, never a perfect dodge
    const h = R.hero; if (!soft && h.dodge > 0 && !h.dead && !R.over) return perfect(h);
    if (h.inv > 0 || h.dead || R.over) return; 
    if (!soft && R.ward > 0 && !R.quit) { R.ward--; h.inv = .8; num('BLOCKED!', h.x, h.y - h.hh - 14, '#c8a8ff', 1); R.rings.push({ x: h.x, y: h.y - h.hh / 2, t: 0, col: '#c8a8ff' }); sparks(h.x, h.y - h.hh / 2, '#c8a8ff', 10); sfx('star'); return; }
    dmg = Math.round(dmg * (1 - .05 * has('def')) * (h.hp < h.max * .4 && awake('earth') ? .75 : 1));
    if (!soft && has('thorn') && !R.quit) { const v = h.atk * 1.5 * has('thorn'), x = h.x, y = h.y; fx('impacts/ground-slam', x, y, { life: .7 }); later(.05, () => { for (const e of R.mobs) if (e.hp > 0 && Math.abs(e.x - x) < 80 && Math.abs(e.y - y) < 60) sting(e, v, '#8ae07a'); }); }
    if (dmg >= h.hp && has('life') && !h.saved && !R.quit) { h.saved = true; h.hp = dmg + h.max * .2; h.inv = 0; num('SECOND DAWN!', h.x, h.y - h.hh - 18, '#fff2a8', 2); fx('holy/heal', h.x, h.y, { life: 1.2 }); R.flash = .14; }
    if (!R.quit) R.clean = false;
    h.hp -= dmg; h.inv = C.inv; h.hurt = .32; h.act = null; let d = h.x < from ? -1 : 1, up = 210;
    if ((d < 0 && h.x < 44) || (d > 0 && h.x > RW - 44)) { d = -d; up = 330; }   // against a wall: thrown over the monster, never pinned there
    h.vx = d * (up > 300 ? 210 : 170); h.vy = -up; h.ground = false; h.air = 1;
    R.shake = .25; R.stop = .06; R.combo = 0; num('-' + fmt(dmg), h.x, h.y - h.hh, '#ff5a6a'); fx('impacts/hit-spark', h.x, h.y - h.hh / 2, { life: .5 }); sparks(h.x, h.y - h.hh / 2, '#ff6a7a', 6); sfx('hit');
    if (h.hp <= 0) { h.hp = 0; h.dead = true; h.deadT = 0; R.over = true; R.slow = 1.3; R.endT = 2; sfx('ko'); const got = R.floor - 1; if (got > best) { best = got; localStorage.setItem('pixeloria.tower.best', best); } if (R.ev) R.ev.ko(); else if (!(R.ask = canRevive())) finish(); }
  }

  /* ---------- the monsters ---------- */
  function hurtMob(e, dmg, kb, c, big) {
    if (e.own && e.own.hurt && !(dmg = e.own.hurt(e, dmg))) return;
    if (e.kind === 'melee' && e.d.shield && Math.sign(R.hero.x - e.x) === e.face && e.st !== 'strike') dmg *= 1 - e.d.shield;   // the Oni Guard blocks from the front
    if (e.kind === 'boss' && e.d.shield && e.rage) dmg *= 1 - e.d.shield;
    if (e.hp < e.max * .4) dmg *= 1 + .25 * has('mark');
    if (R.ecl) { R.ecl = false; R.eclT = 3; dmg *= 2; R.rings.push({ x: e.x, y: e.y - e.h / 2, t: 0, col: '#c8a8ff' }); }
    if (has('burn')) { e.burn = 3; e.burnT = e.burnT || .5; } if (has('frost')) e.slow = 2;
    if (has('chain') && ++R.hitN % 5 === 0) { const v = R.hero.atk * 1.2 * has('chain'); R.mobs.filter((m) => m.hp > 0 && Math.abs(m.x - e.x) < 170 && Math.abs(m.y - e.y) < 110).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x)).slice(0, 3).forEach((m, i) => later(.06 + i * .05, () => { if (m.hp > 0) { bolt(m); sting(m, v, '#ffe06a'); } })); }
    dmg = Math.max(1, Math.round(dmg * rnd(.92, 1.08))); e.hp -= dmg; e.flash = .1; for (const m of R.mobs) if (m === e || m.hp > 0 && Math.abs(m.x - e.x) < 110 && Math.abs(m.y - e.y) < 70) wake(m);
    if (e.kind !== 'boss') { const vx1 = e.vx; e.vx = Math.sign(e.x - R.hero.x || 1) * kb; // two light hits in a row and it stands firm for a moment: it strikes back through your blows, so step out or dash through it
      e.poise = (e.poise || 0) + (big ? 0 : 1); e.poiseT = 1.6; if (e.poise >= C.poise && !(e.firm > 0) && e.kind === 'melee') { e.firm = 2.2; e.poise = 0; e.cd = 0; e.stun = 0; }
      const steady = !big && (e.firm > 0 || (e.st === 'wind' || e.st === 'strike') && MOVES[e.k] && MOVES[e.k].steady); if (steady) e.vx = e.st === 'strike' ? vx1 : 0; else { e.stun = Math.max(e.stun, kb > 100 ? .5 : .2); if (big && e.ground) { e.vy = -190; e.ground = false; } if (e.st === 'wind' || e.st === 'strike') e.st = 'idle'; } }
    R.combo++; R.comboT = 1.4;
    num(fmt(dmg) + (c ? '!' : ''), e.x + rnd(-6, 6), e.y - e.h - 6, c ? '#ffd84a' : big ? '#ffe9a0' : '#ffffff', c ? 1 : 0); fx('impacts/hit-spark', e.x, e.y - e.h / 2, { life: .4 }); sparks(e.x, e.y - e.h / 2, R.hero.d.skill.c || '#ffffff', c ? 8 : 4);
    if (e.hp <= 0) fell(e);
  }
  // damage from a blessing (fire, lightning, thorns): it does not push, stop or stun, and brings no other blessing with it
  function sting(e, dmg, col) { if (e.hp <= 0) return; dmg = Math.max(1, Math.round(dmg)); e.hp -= dmg; e.flash = Math.max(e.flash, .05); wake(e); num(fmt(dmg), e.x + rnd(-10, 10), e.y - e.h - 2, col); if (e.hp <= 0) fell(e); }
  function bolt(m) { fx('lightning/zap-hit', m.x, m.y - m.h / 2, { life: .6 }); sparks(m.x, m.y - m.h / 2, '#ffe06a', 5); }
  function fell(e) {
    { e.hp = 0; e.dead = .55; R.kills++; R.lgD += e.max;
      if (has('burst')) { const x = e.x, y = e.y, v = R.hero.atk * 1.3 * has('burst'); later(.12, () => { fx('explosions/small-explosion', x, y - 14, { life: .8 }); for (const m of R.mobs) if (m.hp > 0 && Math.abs(m.x - x) < 75 && Math.abs(m.y - y) < 60) sting(m, v, '#ffb347'); }); }
      if (e.elite) { const h = R.hero; mpUp(35); num('+SKILL', h.x, h.y - h.hh - 8, '#8ab8ff', 1); if (e.elite === ELITE.bomb) { const x = e.x, y = e.y, d = e.atk; num('!', x, y - 30, '#ff7a8a', 1); R.blasts.push({ x, y, t: .8, d }); } } fx('spawn/poof', e.x, e.y, { life: 1 }); sparks(e.x, e.y - e.h / 2, '#c8b8ff', 10);
      if (e.kind === 'boss') { R.bosses++; R.shake = .6; R.slow = .8; fx('shadow/dark-explosion', e.x, e.y, { life: 1.8 }); sfx('win'); } else sfx('ko'); if (R.ev && R.ev.down) R.ev.down(e); }
  }
  function mobStep(e, dt) {
    const h = R.hero; if (e.slow > 0 && e.dead === undefined) { e.slow -= dt; dt *= 1 - .12 * has('frost') * (e.kind === 'boss' ? .5 : 1); if (Math.random() < dt * 6) R.parts.push({ x: e.x + rnd(-9, 9), y: e.y - rnd(4, e.h), vx: 0, vy: 12, life: .5, max: .5, col: '#a8e8ff', sz: 2, g: 20 }); }
    if (e.burn > 0 && e.hp > 0) { e.burn -= dt; if (Math.random() < dt * 9) R.parts.push({ x: e.x + rnd(-8, 8), y: e.y - rnd(4, e.h), vx: rnd(-8, 8), vy: -40, life: .4, max: .4, col: '#ff9a3a', sz: 2, g: -30 }); if ((e.burnT -= dt) <= 0) { e.burnT = .5; sting(e, h.atk * .1 * has('burn'), '#ff9a3a'); } }
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.cd -= dt;
    if (e.dead !== undefined) { e.dead -= dt; e.vx *= .9; move(e, dt); return; }
    if (e.stun > 0) { e.stun -= dt; e.vx = toward(e.vx, 0, 700 * dt); move(e, dt); return; }
    if (e.own && e.own.step) return e.own.step(e, dt);
    if (e.kind === 'boss') return bossStep(e, dt);
    const dx = h.x - e.x, dy = h.y - e.y;
    // awake: you came near on any level, it was hurt (hurtMob wakes the ones beside it too), or the floor has lasted a while. Awake monsters hunt you on every level
    if (!e.awake && !h.dead && (Math.abs(dx) < C.see && Math.abs(dy) < 70 || Math.abs(dx) < C.see * .75 || R.floorT > C.wake)) wake(e);
    if (e.firm > 0) e.firm -= dt; if (e.poiseT > 0 && (e.poiseT -= dt) <= 0) e.poise = 0;
    if (e.hop > 0) e.hop -= dt; if (e.thru > 0) e.thru -= dt;
    const near = e.awake && !h.dead, lv = levelOf(e), edge = lv && !near ? [lv.x + 8, lv.x + lv.w - 8] : [20, RW - 20];
    if (e.st === 'wind') { e.stT -= dt; e.vx = 0; if (e.stT <= 0) { e.st = 'strike'; e.stT = .2;
        if (e.kind === 'melee') { const M = MOVES[e.k] || MOVES.guard; e.hitOk = true;
          if (M.k === 'lunge') { e.stT = .26; puff(e.x, e.y, 4, 1, -e.face); sfx('tap'); }
          else if (M.k === 'leap') { e.stT = .7; e.vy = -270; e.ground = false; e.jx = clamp(dx / .55, -250, 250); puff(e.x, e.y, 4, .8); }
          else if (M.k === 'smash') { R.shake = Math.max(R.shake, .14); puff(e.x + e.face * 26, e.y, 8, 1.2); sfx('boom'); if (Math.abs(dx) < 46 + e.w / 2 && Math.abs(dy) < 40 && dx * e.face > -10) hurtHero(e.atk * M.m, e.x); }
          else if (Math.abs(dx) < 34 + e.w / 2 && Math.abs(dy) < 40 && dx * e.face > -6) hurtHero(e.atk * M.m, e.x); }
        else if (e.kind === 'bomb') R.shots.push({ bomb: 1, x: e.x, y: e.y - 40, vx: clamp(dx * 1.1, -200, 200), vy: -280, life: 3, dmg: e.atk * 1.2, r: 5 });
        else { const a = R.ev ? 0 : clamp(Math.atan2(h.y - h.hh / 2 - (e.y - 30), Math.max(40, Math.abs(dx))), -.75, .75); R.shots.push({ x: e.x + e.face * 16, y: e.y - 30, vx: e.face * 180 * Math.cos(a), vy: 180 * Math.sin(a), life: 2.4, dmg: e.atk * .9, col: '#5ab8ff', r: 4, own: typeof e.d.shot === 'function' ? e.d.shot : e.d.shot === 'mail' ? mail : null, arrow: e.d.shot === 'arrow' }); } } }   // the thrower aims, up and down too
    else if (e.st === 'strike') { e.stT -= dt; const M = MOVES[e.k] || MOVES.guard, on = e.kind === 'melee' && (M.k === 'lunge' || M.k === 'leap');
      if (on) { e.vx = M.k === 'lunge' ? e.face * 330 : e.ground ? 0 : e.jx; if (e.hitOk && Math.abs(dx) < e.w / 2 + 12 && Math.abs(dy) < 36) { e.hitOk = false; hurtHero(e.atk * M.m, e.x); } if (M.k === 'leap' && e.ground && e.stT < .5) e.stT = 0; }
      if (e.stT <= 0) { e.st = 'rec'; e.stT = on ? .5 : M.k === 'smash' ? .55 : .3; e.vx = 0; } }   // a big move leaves it open for a moment
    else if (e.st === 'rec') { e.stT -= dt; if (e.stT <= 0) { e.st = 'idle'; e.cd = rnd(.7, 1.3); } }
    else {
      const want = e.kind === 'melee' ? 0 : 120;   // throwers keep their distance
      if (near) { const to = e.ground ? chase(e, h, dx, dy) : null;   // null: the same level, or already in the air
        if (to !== null) { e.vx = Math.abs(to - e.x) < 5 ? 0 : Math.sign(to - e.x) * e.d.spd * 1.6; if (e.vx) e.face = Math.sign(e.vx); }
        else if (e.ground) { e.face = Math.sign(dx) || e.face; const gap = Math.abs(dx) - want; e.vx = Math.abs(gap) < 8 ? 0 : Math.sign(dx) * Math.sign(gap) * e.d.spd * (gap > 110 ? 1.75 : 1.35); }
        const M = MOVES[e.k] || MOVES.guard;
        // only a few strike at the same time; the others wait a step away for their turn
        const busy = e.kind === 'melee' && R.mobs.reduce((n, m) => n + (m !== e && m.hp > 0 && m.kind === 'melee' && (m.st === 'wind' || m.st === 'strike') ? 1 : 0), 0) >= (R.floor < 10 ? 2 : R.floor < 18 ? 3 : 4);
        if (busy && to === null && e.ground && Math.abs(dx) < 62) e.vx = Math.abs(dx) < 48 ? -Math.sign(dx) * e.d.spd : 0;
        const inReach = !e.ground || busy ? false : e.kind === 'melee' ? Math.abs(dx) < Math.max(28 + e.w / 2, M.from) && Math.abs(dy) < 40 : Math.abs(dy) < 130 && Math.abs(dx) < 260;
        if (inReach && e.cd <= 0) e.face = Math.sign(dx) || e.face;
        if (inReach && e.cd <= 0) { e.st = 'wind'; e.stT = e.kind === 'melee' ? M.wind : .6; e.vx = 0; } }
      else { e.stT -= dt; if (e.stT <= 0) { e.stT = rnd(1, 2.4); e.vx = Math.random() < .35 ? 0 : (Math.random() < .5 ? -1 : 1) * e.d.spd * .7; if (e.vx) e.face = Math.sign(e.vx); } }
    }
    const v0 = e.vx, fast = e.st === 'idle' && e.ground ? e.fast : 1; e.vx *= fast;
    if (e.st === 'idle') {   // side by side, never one inside another
      if (e.ground) for (const m of R.mobs) if (m !== e && m.hp > 0 && m.ground && Math.abs(m.y - e.y) < 6) { const d = e.x - m.x, w = (e.w + m.w) * .42; if (Math.abs(d) < w) e.x = clamp(e.x + Math.sign(d || e.t - m.t || 1) * 34 * dt, 16, RW - 16); } }
    const nx = e.x + e.vx * dt; if (nx < edge[0] && e.vx < 0 || nx > edge[1] && e.vx > 0) e.vx = 0;   // only on the way out: one thrown against the wall walks back in
    move(e, dt, e.thru > 0); if (fast !== 1 && e.vx) e.vx = v0;
    if (Math.abs(dx) < e.w / 2 + 8 && dy > -e.h && dy < 10) hurtHero(e.atk * C.touch, e.x, 1);   // touching hurts a little
  }
  const levelOf = (b) => b.y >= GY - 1 ? null : R.plats.find((p) => Math.abs(p.y - b.y) < 2 && b.x > p.x - 5 && b.x < p.x + p.w + 5) || null;
  function wake(e) { if (e.awake || e.kind === 'boss') return; e.awake = true; e.hop = rnd(.25, .7); }   // no sign over it: '!' means a strike is coming
  // the way to a hero on another level: where to walk, or null when it stands on the same one. It hops up a row at a time (two when there is no step on the way) and drops through a ledge, like you do
  function chase(e, h, dx, dy) {
    const hy = h.ground ? h.y : floorUnder(h), up = e.y - hy, lv = levelOf(e);   // a jump alone does not count as another level
    if (Math.abs(up) < 24) return null;
    if (e.kind !== 'melee' && Math.abs(up) < 100 && Math.abs(dx) < 230) return null;   // a thrower reaches you from where it is
    if (up < 0) { if (Math.abs(dx) < 150 && e.hop <= 0 && lv) { e.thru = .16; e.ground = false; e.y += 1; e.hop = rnd(.5, .9); return e.x; } return h.x; }   // near: down through the ledge; far: over its end
    let best = null, bq = 0, bd = 1e9;
    for (const p of R.plats) { const q = e.y - p.y; if (q < 24 || q > 125 || p.y < hy - 2) continue; const a = clamp(e.x, p.x + 10, p.x + p.w - 10), d = Math.abs(a - e.x) + Math.abs(clamp(h.x, p.x, p.x + p.w) - h.x) * (p.y > hy + 2 ? 1.4 : 3) + (q > 70 ? 60 : 0) + (p.y > hy + 2 ? 40 : 0); if (d < bd) { bd = d; best = a; bq = q; } }
    if (best === null) return h.x;
    if (Math.abs(best - e.x) < 6 && e.hop <= 0) { e.vy = -Math.sqrt(2 * G * (bq + 17)); e.ground = false; e.hop = rnd(.6, 1.1); puff(e.x, e.y, 3, .7); }
    return best;
  }
  // the boss: walks to you and uses a skill every few seconds, faster under half health. Every skill shows itself first.
  function bossStep(e, dt) {
    const h = R.hero, dx = h.x - e.x; if (!e.rage && e.hp < e.max / 2) { e.rage = true; num('ENRAGED!', e.x, e.y - e.h - 16, '#ff4a5c', 2); R.shake = .4; sfx('boss'); }
    const sk = e.sk;
    if (!sk) {
      e.face = Math.sign(dx) || e.face; e.vx = Math.abs(dx) > 90 && !h.dead ? Math.sign(dx) * e.d.spd * (e.rage ? 2.8 : 2.2) : 0; e.skill -= dt;
      if (e.skill <= 0 && !h.dead) { const list = h.y < GY - 44 ? ['orbs'] : ['slam', 'orbs', 'dash']; for (const m of BOSSDO[e.k] || ['blades']) if (m !== 'call' || R.mobs.filter((x) => x.hp > 0).length < 5) list.push(m);   // on a ledge only the orbs reach you, so it throws them
        const k = list[(Math.random() * list.length) | 0]; e.sk = { k, t: 0 }; e.vx = 0;
        if (k === 'slam') { e.sk.tx = clamp(h.x, 50, RW - 50); R.warns.push({ x: e.sk.tx, life: .95 }); }
        else fx('ui/exclamation', e.x, e.y - e.h - 8, { life: 1 }); }
    } else {
      sk.t += dt; const k = sk.k;
      if (k === 'slam') { if (sk.t > .95 && !sk.up) { sk.up = 1; e.vy = -460; e.vx = (sk.tx - e.x) / .95; e.ground = false; } if (sk.up && e.landed) { e.vx = 0; R.shake = .5; R.stop = .06; fx('impacts/ground-slam', e.x, GY, { life: 1.2 }); puff(e.x - 20, GY, 8, 1.4); puff(e.x + 20, GY, 8, 1.4);
          if (Math.abs(h.x - e.x) < 54 && h.y > GY - 44) hurtHero(e.atk * 1.4, e.x); for (const s of [-1, 1]) R.waves.push({ x: e.x, dir: s, life: 2.4, dmg: e.atk }); sfx('boom'); e.sk = null; e.skill = e.rage ? 1.6 : 2.6; } }
      else if (k === 'orbs') { if (sk.t > .7 && !sk.done) { sk.done = 1; const oy = e.y - e.h * .6, a0 = Math.atan2(h.y - h.hh / 2 - oy, h.x - e.x), n = e.rage ? 7 : 5; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .22; R.shots.push({ orb: 1, own: e.k === 'buch' ? mail : null, x: e.x, y: oy, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 4, dmg: e.atk * .9, r: 5 }); } sfx('skill'); } if (sk.t > 1.1) { e.sk = null; e.skill = e.rage ? 1.5 : 2.4; } }
      else if (k === 'dash') { if (sk.t < .75) { e.vx = 0; e.flash = Math.floor(sk.t * 12) % 2 ? .05 : 0; e.face = Math.sign(dx) || e.face; } else { if (!sk.go) { sk.go = 1; sk.dir = e.face; sfx('boss'); } e.vx = sk.dir * 340; if (Math.floor(sk.t * 30) % 2) puff(e.x - sk.dir * 20, GY, 1, .8, -sk.dir);
          if (Math.abs(h.x - e.x) < e.w / 2 + 10 && h.y > e.y - e.h + 10) hurtHero(e.atk * 1.2, e.x - sk.dir * 30);
          if (e.x <= 24 || e.x >= RW - 24) { R.shake = .4; R.stop = .06; sfx('boom'); puff(e.x + sk.dir * 10, GY - 30, 8, 1.2, -sk.dir); e.sk = { k: 'bonk', t: 0 }; e.vx = -sk.dir * 140; e.vy = -230; e.ground = false; num('DIZZY!', e.x, e.y - e.h - 10, '#ffd84a', 1); }   // hits the wall: bounces back and is dizzy for a moment
          else if (sk.t > 3) { e.vx = 0; e.sk = null; e.skill = e.rage ? 1.4 : 2.3; } } }
      else if (k === 'bonk') { if (e.ground) e.vx = toward(e.vx, 0, 500 * dt); e.stun = 0; if (sk.t > 1.3) { e.sk = null; e.skill = e.rage ? 1.2 : 2; } }
      // quake: three falling rocks, each where you stand. blades: lines of fire over the whole hall with gaps to stand in, then the other way round
      else if (k === 'quake') { sk.n = sk.n || 0; if (sk.n < (e.rage ? 4 : 3) && sk.t > .35 + sk.n * .55) { sk.n++; R.warns.push({ x: clamp(h.x + h.vx * .3, 24, RW - 24), life: .8, d: e.atk * 1.1, r: 24, rock: 1 }); } if (sk.t > 3) { e.sk = null; e.skill = e.rage ? 1.2 : 2; } }
      else if (k === 'blades') { sk.n = sk.n || 0; if (sk.n < 2 && sk.t > .3 + sk.n * 1.25) { const o = sk.n * 60; for (let x = 40 + o; x < RW; x += 120) R.warns.push({ x, life: 1, d: e.atk * 1.1, r: 26 }); sk.n++; } if (sk.t > 3) { e.sk = null; e.skill = e.rage ? 1.2 : 2; } }
      else if (k === 'call') { if (sk.t > .7 && !sk.done) { sk.done = 1; if (e.d.summon) num(e.d.summon.say || 'SUMMON!', e.x, e.y - e.h - 12, '#7dffb0', 1); for (const s of [-1, 1]) { const m = mob(CALLS[e.k] || 'tengu', clamp(e.x + s * 70, 30, RW - 30), GY, 'melee', R.floor); m.hp = m.max = m.max * .6; R.mobs.push(m); fx('spawn/poof', m.x, GY, { life: 1 }); } } if (sk.t > 1.2) { e.sk = null; e.skill = 2.8; } }
    }
    move(e, dt);
    if (!e.sk || (e.sk.k !== 'dash' && e.sk.k !== 'bonk')) if (Math.abs(dx) < e.w / 2 + 4 && h.y > e.y - e.h && h.y < e.y + 6) hurtHero(e.atk * C.touch, e.x, 1);
  }
  function shotsStep(dt) {
    const h = R.hero;
    for (const s of R.shots) { s.life -= dt; if (s.bomb) s.vy += G * .8 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.me) { for (const e of R.mobs) if (e.hp > 0 && Math.abs(e.x - s.x) < e.w / 2 + 5 && s.y > e.y - e.h && s.y < e.y + 4) { const c = crit(); hurtMob(e, s.dmg * (c ? critX() : 1), s.big ? 150 : 50, c, s.big); mpUp(C.mpHit); s.life = 0; R.stop = .04; sfx('hit'); break; } }
      else if (s.bomb) { if (s.y >= GY || R.plats.some((p) => s.vy > 0 && Math.abs(s.y - p.y) < 6 && s.x > p.x && s.x < p.x + p.w)) { s.life = 0; fx('explosions/small-explosion', s.x, Math.min(GY, s.y), { life: .8 }); if (Math.hypot(h.x - s.x, h.y - 24 - s.y) < 40) hurtHero(s.dmg, s.x); R.shake = Math.max(R.shake, .15); sfx('boom'); } }
      else if (Math.abs(h.x - s.x) < 11 && s.y > h.y - h.hh && s.y < h.y + 2) { hurtHero(s.dmg, s.x); s.life = 0; }
      if (s.x < -20 || s.x > RW + 20 || s.y > VH + 20) s.life = 0; }
    R.shots = R.shots.filter((s) => s.life > 0);
    for (const w of R.waves) { w.life -= dt; w.x += w.dir * 200 * dt; if (!w.hit && Math.abs(h.x - w.x) < 13 && h.y > GY - 16) { w.hit = 1; hurtHero(w.dmg, w.x - w.dir * 20); } }
    R.waves = R.waves.filter((w) => w.life > 0 && w.x > -20 && w.x < RW + 20); for (const w of R.warns) { w.life -= dt; if (w.life <= 0 && w.d) { fx(w.rock ? 'impacts/ground-slam' : 'fire/flame-pillar', w.x, GY, { life: 1 }); puff(w.x, GY, 6, 1.2); R.shake = Math.max(R.shake, .15); sfx('boom'); if (Math.abs(h.x - w.x) < w.r && h.y > GY - 60) hurtHero(w.d, w.x); } } R.warns = R.warns.filter((w) => w.life > 0);
    for (const b of R.blasts) { b.t -= dt; if (b.t <= 0) { fx('explosions/small-explosion', b.x, b.y, { life: .8 }); R.shake = Math.max(R.shake, .2); sfx('boom'); if (Math.hypot(h.x - b.x, h.y - b.y) < 52) hurtHero(b.d, b.x); } } R.blasts = R.blasts.filter((b) => b.t > 0);
  }

  /* ---------- little things: dust, sparks, numbers ---------- */
  function puff(x, y, n, k = 1, dir = 0) { for (let i = 0; i < n; i++) R.parts.push({ dust: 1, x: x + rnd(-4, 4), y: y - rnd(0, 3), vx: (dir || (Math.random() < .5 ? -1 : 1)) * rnd(14, 46) * k, vy: -rnd(8, 34) * k, life: rnd(.25, .45), max: .45, sz: Math.random() < .4 ? 3 : 2, g: -20 }); }
  function sparks(x, y, col, n) { for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), v = rnd(60, 170); R.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rnd(.18, .38), max: .38, col: Math.random() < .35 ? '#ffffff' : col, sz: 2, g: 420 }); } }
  function num(s, x, y, col, big = 0) { s = String(s ?? ''); R.nums.push({ s, x, y, col, big, life: big ? 1.3 : .85, vy: big ? -22 : -46 }); }
  // a potion (look/potions.js): the keys 1, 2, 3 or a tap on the board. It heals at once; signed in, the server takes it and lets this climb count higher
  function drink(i) {
    const P = window.Potions, q = P && P.by(POTK[i]); if (!q || !R || R.paused || R.over || R.shown) return; const h = R.hero; if (h.dead) return;
    const no = (t) => { num(t, h.x, h.y - h.hh - 12, '#ffb0b8', 1); sfx('no'); potHud(i, false); };
    if (R.used[q.k]) return no('ONE ' + q.n + ' EVERY ' + C.potFloors + ' FLOORS');
    if (R.ev && R.ev.dry) return no('NO POTIONS HERE');
    if (P.count(q.k) < 1) return no('NO ' + q.n + ' LEFT');
    if (h.hp >= h.max) return no('HP IS FULL');
    if (R.potT > 0) return no('WAIT ' + Math.ceil(R.potT) + 'S');
    const weak = Math.max(.2, Math.pow(C.potWeak, R.drunk++)), v = Math.min(h.max - h.hp, h.max * q.heal * weak); h.hp += v;   /* each potion of a climb heals 40% less than the one before */ R.potT = C.potGap; R.used[q.k] = 1; hk = ''; if (has('pot')) { R.brewT = 12; num('POWER UP!', h.x, h.y - h.hh - 22, '#ffd84a', 1); }
    num('+' + fmt(v), h.x, h.y - h.hh - 8, '#7dff8a', 1); sfx('heal'); fx('holy/heal', h.x, h.y, { life: 1.2 }); sparks(h.x, h.y - h.hh / 2, '#ff8aa0', 12);
    const rr = R; (R.telling || Promise.resolve()).then(() => P.use(q.k, rr.run)).then((r) => { if (r && r.top && rr === R) rr.top = r.top; potHud(); });
    potHud(i, true);
  }
  // the board greys out and counts down until the next potion can be drunk
  let pw = 0;
  function potWait() { const n = Math.ceil((R && R.potT) || 0), b = $('twPot'); if (n === pw || !b) return; pw = n; b.classList.toggle('wait', n > 0); b.dataset.w = n || ''; }
  // the board: how many are left of each, and a flash on the one just pressed (used = true: drunk · false: it could not be)
  function potHud(flash, used) { const b = $('twPot'), P = window.Potions; if (!b || !P) return;
    b.querySelectorAll('.twPs').forEach((s, i) => { const n = P.count(POTK[i]); s.querySelector('b').textContent = 'x' + n; s.classList.toggle('none', n < 1 || !!(R && R.used[POTK[i]])); });
    if (flash !== undefined) { const s = b.children[flash]; s.classList.remove('use', 'bad'); void s.offsetWidth; s.classList.add(used ? 'use' : 'bad'); } }

  /* ---------- blessings ---------- */
  // three of different paths, the same ones for everybody on the same day; what is already at its top level is left out. n: which draw (a reroll is the next one)
  function drawB(n) { const rng = RNG(R.floor * 6007 + 101 + R.day % 9973 * 7717 + n * 3571), L = BLESS.slice(), out = [], used = {}; for (let i = 0; i < 9; i++) rng(); for (let i = L.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; }
    for (const same of [0, 1]) for (const b of L) if (out.length < 3 && !out.includes(b) && has(b.k) < b.max && (same || !used[b.p || 'star'])) { used[b.p || 'star'] = 1; out.push(b); } return out; }
  // the first blessing after a boss is worth two levels: floors 6, 10, 16, 20...
  const afterBoss = () => R.floor > C.bossEvery - 1 && R.floor % C.bossEvery < C.blessEvery;
  const gain = (b) => Math.min(b.max - has(b.k), afterBoss() ? 2 : 1);
  function offer() { R.blessed = R.floor; R.drawN = 0; const L = drawB(0); if (!L.length) { R.fadeTo = 1; sfx('up'); return; } if (afterBoss()) R.rerolls++; R.blessing = L; R.paused = true; for (const k in keys) keys[k] = false; sfx('win'); modal('bless'); }
  function reroll() { if (!R || !R.blessing || R.rerolls < 1) return sfx('no'); R.rerolls--; R.blessing = drawB(++R.drawN); sfx('star'); modal('bless'); }
  function take(i) { const b = R && R.blessing && R.blessing[i]; if (!b) return; const h = R.hero, n = gain(b), was = b.p && awake(b.p); R.bless[b.k] = has(b.k) + n; R.blessing = null;
    if (b.k === 'hp') { const v = SAME.hp * .06 * n; h.max += v; h.hp += v; hk = ''; }
    if (b.p && !was && awake(b.p)) { toast(WAKE[b.p].n + ' AWAKENS: ' + WAKE[b.p].t); sfx('energy'); }
    R.paused = false; modal(null); last = performance.now(); R.fadeTo = 1; sfx('up'); }
  const pathRow = () => '<div class="twPa ol">' + Object.keys(PATH).map((p) => { const n = pathOf(p); return '<span style="--bc:' + PATH[p].c + '" class="' + (awake(p) ? 'on' : '') + '" title="' + WAKE[p].t + '"><b>' + (awake(p) ? WAKE[p].n : PATH[p].n) + '</b><i>' + Array.from({ length: WAKE.need }, (_, q) => '<u class="' + (q < n ? 'f' : '') + '"></u>').join('') + '</i></span>'; }).join('') + '</div>';
  const blessRow = () => { const L = BLESS.filter((b) => has(b.k)); return L.length ? '<div class="twBs ol">' + L.map((b) => '<span title="' + b.t(has(b.k)) + '"><img src="sprites/ui/' + b.i + '.png" alt=""><i>' + b.n + '</i> ' + (has(b.k) >= b.max ? 'MAX' : has(b.k)) + '</span>').join('') + '</div>' : ''; };

  /* ---------- one frame ---------- */
  function step(dt) {
    if (R.potT > 0) { R.potT = Math.max(0, R.potT - dt); potWait(); }
    R.t += dt; R.shake = Math.max(0, R.shake - dt); R.banner = Math.max(0, R.banner - dt); R.flash = Math.max(0, R.flash - dt); R.comboT = Math.max(0, R.comboT - dt); if (!R.comboT) R.combo = 0;
    for (const p of R.parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= p.dust ? .92 : 1; } R.parts = R.parts.filter((p) => p.life > 0); if (R.parts.length > 300) R.parts.splice(0, R.parts.length - 300);
    for (const r of R.rings) r.t += dt; R.rings = R.rings.filter((r) => r.t < .35);
    for (const n of R.nums) { n.life -= dt; n.y += n.vy * dt; n.vy *= .94; } R.nums = R.nums.filter((n) => n.life > 0);
    if (R.stop > 0) { R.stop -= dt; return; }   // the hit stops the world for a moment
    if (R.fadeTo) { R.fade += dt * 3; if (R.fade >= 1) { R.fadeTo = 0; next(); } } else R.fade = Math.max(0, R.fade - dt * 3);
    if (!R.fadeTo) { const due = []; R.hits = R.hits.filter((q) => ((q.t -= dt) > 0 ? true : (due.push(q), false))); due.forEach((q) => q.fn());
      heroStep(dt); for (const e of R.mobs) mobStep(e, dt); shotsStep(dt); trapsStep(dt); }
    R.mobs = R.mobs.filter((e) => !(e.dead !== undefined && e.dead <= 0));
    if (R.ev && R.ev.step) R.ev.step(dt);
    if (!R.portal && !R.mobs.some((e) => e.hp > 0) && !R.over && !(R.ev && R.ev.room)) { R.portal = { x: RW - 50, t: 0 }; R.clearT = .01; if (R.clean) { const h = R.hero; R.flawless++; mend(C.cleanHeal); num('FLAWLESS!', h.x, h.y - h.hh - 26, '#ffd84a', 2); sfx('star'); } fx('spawn/spawn-portal', RW - 50, GY, { life: 3 }); sfx('win'); }
    if (R.banner <= 0 && !R.over && !R.ev) R.floorT += dt;
    // too long on one floor: the monsters rage, harder and faster every few seconds
    if (!R.clearT && !R.over && R.floorT > (R.boss ? C.rageBoss : C.rage) + (R.rage || 0) * 5) { if (!R.rage) { num('THE TOWER IS ANGRY!', R.hero.x, R.hero.y - R.hero.hh - 20, '#ff4a5c', 2); sfx('boss'); R.shake = .4; } R.rage = (R.rage || 0) + 1; for (const e of R.mobs) { e.atk *= 1.12; e.fast = Math.min(2.2, e.fast * 1.08); wake(e); } }
    if (R.clearT) R.clearT += dt;
    if (R.portal) { R.portal.t += dt; if (!R.fadeTo && !R.over && Math.abs(R.hero.x - R.portal.x) < 20 && R.hero.y > GY - 30) { if (R.floor % C.blessEvery === 0 && R.blessed !== R.floor) offer(); else { R.fadeTo = 1; sfx('up'); } } }
    if (R.over && R.endT > 0) { R.endT -= dt; if (R.endT <= 0) { R.shown = true; modal(R.ask ? 'revive' : 'over'); } }
    const h = R.hero, see = R.ev && R.ev.see ? R.ev.see() : null, want = clamp(see === null ? h.x - VW / 2 + h.face * 36 : see - VW / 2, 0, RW - VW); R.cam += (want - R.cam) * Math.min(1, dt * 5);
    for (const f of FX.live) { f.update(dt); if (f.t > f.life) f.stop(); } FX.live = FX.live.filter((f) => !f.done());
  }

  // keeps the numbers and words over the fight readable, just before they are drawn: the newest one stays in its place and pushes the older ones up,
  // a skill's name has a line of its own with the numbers above or under it, and no more than four stand over one spot; it makes room for CLEAR!
  function tidyNums() {
    const w = (n) => n.s.length * (n.big === 2 ? 8 : 4), by = (a, b) => Math.abs(a.x - b.x) < w(a) + w(b) + 4, live = (n) => n.life > 0, clear = R.clearT > 0 && R.clearT < 1.6;
    const big = R.nums.filter((n) => n.big === 2 && live(n)), sm = R.nums.filter((n) => n.big !== 2 && live(n));
    big.forEach((n, i) => { if (clear || big.some((b, k) => k > i && by(n, b))) n.life = 0; });
    const names = big.filter(live), on = (n) => names.find((B) => by(n, B) && n.y > B.y - 24 && n.y < B.y + 14);
    for (const n of sm) { const B = on(n); if (B) n.y = n.y <= B.y - 6 ? B.y - 24 : B.y + 14; }
    for (let i = sm.length - 1; i > 0; i--) { const n = sm[i]; let over = 0; if (!live(n)) continue;
      for (let k = i - 1; k >= 0; k--) { const o = sm[k]; if (!live(o) || !by(n, o)) continue; const d = n.y - o.y; if (d > -30 && d < 12) o.y = n.y - 12; if (++over > 3 || on(o)) o.life = 0; } }
  }

  /* ---------- drawing ---------- */
  let cv, g, VIG = null;
  const said = (s) => (window.PXLang && / |!$/.test(s) ? PXLang.t(s) : s);   // a word over the fight in the player's language; our own small letters have only English
  const word = (s, x, y, col, size = 8, al = 'center') => { const own = typeof s === 'string' && s.length > 3 ? said(s) : s; if (own !== s) s = own; else if (look() && LOOK.word(g, s, x, y, col, size, al)) return; g.font = size + 'px "Press Start 2P", monospace'; g.textAlign = al; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = '#0e0716'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  // numbers change all the time: drawn a letter at a time, so only a few dozen little pictures are made (a whole new picture for every new number was slow)
  const nword = (s, x, y, col, size = 8, al = 'center') => { s = String(s); if (!look()) return word(s, x, y, col, size, al); let x0 = al === 'left' ? x : al === 'right' ? x - s.length * size : x - s.length * size / 2;
    for (const ch of s) { if (ch !== ' ') word(ch, x0 + size / 2, y, col, size); x0 += size; } };
  const floorUnder = (b) => { let y = GY; for (const p of R.plats) if (p.y >= b.y - 1 && p.y < y && b.x > p.x - 4 && b.x < p.x + p.w + 4) y = p.y; return y; };
  function shadow(x, y, r, k = 1) { if (k <= 0) return; r = Math.max(4, Math.round(r * k)); g.globalAlpha = .42 * k; g.fillStyle = '#0e0512'; x = Math.round(x); y = Math.round(y); g.fillRect(x - r + 3, y - 2, r * 2 - 6, 1); g.fillRect(x - r + 1, y - 1, r * 2 - 2, 1); g.fillRect(x - r, y, r * 2, 2); g.fillRect(x - r + 1, y + 2, r * 2 - 2, 1); g.globalAlpha = 1; }
  const MPOSE = (e) => { if (e.k === 'buch' && e.sk && e.sk.k === 'call') return 'call' + (Math.floor(e.t * 6) % 2); if (e.dead !== undefined || (e.sk && e.sk.k === 'bonk')) return 'recover'; if (e.st === 'wind' || (e.sk && e.sk.t < .75 && !e.sk.up)) return 'wind'; if (e.st === 'strike' || (e.sk && (e.sk.up || e.sk.go))) return 'strike'; if (e.st === 'rec') return 'recover';
    if (Math.abs(e.vx) > 6 && e.ground) return 'walk' + (Math.floor(e.t * 9) % 4); return 'idle' + (Math.floor(e.t * 5) % 4); };
  function drawMob(e) {
    if (e.own && e.own.draw) return e.own.draw(e);
    let spr = sprite(e.d.look, MPOSE(e)); if (!spr) return; const x = Math.round(e.x - R.cam), dead = e.dead !== undefined, a = dead ? clamp(e.dead / .4, 0, 1) : 1;
    if (dead) spr = e.dead > .45 ? whiteOf(spr) : tintOf(spr, 'ko'); else if (e.flash > 0) spr = whiteOf(spr); else if (e.stun > .25 || (e.sk && e.sk.k === 'bonk')) spr = tintOf(spr, 'stun'); else if (e.rage || e.firm > 0) spr = tintOf(spr, 'rage');   // red: standing firm, light hits do not stop it
    const fy = floorUnder(e); shadow(e.x - R.cam, fy, 11 * e.sc, clamp(1 - (fy - e.y) / 120, .3, 1));
    g.save(); g.globalAlpha = a; g.translate(x, Math.round(e.y)); if (e.face < 0) g.scale(-1, 1); const B = e.z && spr.ax > 0, bx = B ? [-spr.ax * e.z, -spr.ay * e.z, spr.width * e.z, spr.height * e.z] : [-25 * e.sc, -43 * e.sc, 60 * e.sc, 48 * e.sc];   // B: a bigger sheet with its own feet (loadBig)
    if (e.elite && !dead && typeof rarOutline === 'function') g.drawImage(rarOutline(spr, e.elite.c), ...bx); g.drawImage(spr, ...bx); g.restore();
    if (e.elite && !dead) word(e.elite.n, x, Math.round(e.y - e.h - 20), e.elite.c, 8);
    if (!dead && e.kind !== 'boss' && e.hp < e.max) bar(e.x - R.cam, e.y - e.h - 8, Math.round(22 * Math.min(e.sc, 1.6)), e.hp / e.max, e);
    if (e.st === 'wind' && e.kind !== 'boss' && !dead) word('!', x, Math.round(e.y - e.h - 12), '#ffd84a', 8);
    if (!dead && (e.stun > .25 || (e.sk && e.sk.k === 'bonk'))) { const hy = Math.round(e.y - e.h - 4), r = 8 + e.sc * 3; for (let i = 0; i < 3; i++) { const a = R.t * 6 + i * 2.1, sx = Math.round(x + Math.cos(a) * r), sy = Math.round(hy + Math.sin(a) * r * .35);   // dizzy stars
        g.fillStyle = Math.sin(a) > 0 ? '#ffd84a' : '#b88a2a'; g.fillRect(sx - 1, sy, 3, 1); g.fillRect(sx, sy - 1, 1, 3); } }
  }
  // the blessings of this climb, small under the hero's plate, with their level
  function blessIcons() { let i = 0; for (const b of BLESS) { const l = has(b.k), im = IMG[b.i]; if (!l || !ok(im)) continue; const x = 6 + (i % 9) * 15, y = 78 + ((i / 9) | 0) * 17; i++; g.globalAlpha = .75; g.fillStyle = '#0e0716'; g.fillRect(x, y, 14, 14); g.fillStyle = b.c; g.fillRect(x, y + 13, 14, 1); g.globalAlpha = 1; g.drawImage(im, x + 1, y + 1, 11, 11); if (l > 1) nword(l, x + 13, y + 13, '#ffffff', 6, 'right'); } }
  function drawHero(h) {
    const k = h.k, i = heroFrame(h), c = frame(k, i); if (!c) return; const x = Math.round(h.x - R.cam), y = Math.round(h.y), fy = floorUnder(h);
    shadow(h.x - R.cam, fy, h.dead ? 22 : 15, clamp(1 - (fy - h.y) / 140, .25, 1));
    const tc = h.d.elem === 'fire' ? '#ff7a4a' : h.d.elem === 'water' ? '#4aa8ff' : h.d.elem === 'wind' ? '#5ae0a0' : h.d.elem === 'light' ? '#ffd84a' : '#a86aff';
    for (const t of h.trail) { g.globalAlpha = t.life / .24 * .32; put(flat(t.c, tc), t.x - R.cam, t.y, t.face); } g.globalAlpha = 1;   // afterimages in the colour of the hero's element
    if (R.ward > 0 && !h.dead) { g.globalAlpha = .5 + .25 * Math.sin(R.t * 5); g.strokeStyle = '#c8a8ff'; g.lineWidth = 1; for (let i = 0; i < R.ward; i++) { g.beginPath(); g.ellipse(x, y - h.hh / 2, 22 + i * 4, h.hh / 2 + 4 + i * 4, 0, 0, Math.PI * 2); g.stroke(); } g.globalAlpha = 1; }
    if (h.act && h.act.k === 'skill' && h.act.t < h.act.T + .05) castRing(h, x, y);
    if (h.inv > 0 && !h.act && Math.floor(h.inv * 20) % 2 && !h.dead) return;
    if (h.dead) { put(tintOf(c, 'ko'), x, y, h.face); return; }
    if (h.d.rar !== 'R' && typeof rarOutline === 'function') put(rarOutline(c, RAR[h.d.rar].c), x, y, h.face);
    put(c, x, y, h.face); if (h.hurt > .2) { g.globalAlpha = .65; put(flat(c, '#ffffff'), x, y, h.face); g.globalAlpha = 1; }
  }
  const put = (c, x, y, face) => { x = Math.round(x); y = Math.round(y); if (face < 0) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(c, -OX, y - OY); g.restore(); } else g.drawImage(c, x - OX, y - OY); };
  function castRing(h, x, y) { // a ring at the feet and light rising in the skill's colour, as in the battle
    const r = IMG['u-ring'], col = h.d.skill.c || '#ffd84a', a = Math.min(1, h.act.t * 6); if (ok(r)) { g.globalAlpha = a; g.drawImage(r, (2 + Math.floor(R.t * 12) % 4) * 64, 0, 64, 24, x - 32, y - 11, 64, 24); }
    g.fillStyle = col; for (let i = 0; i < 9; i++) { const q = (R.t * 2.4 + i * .37) % 1, w = i % 3 ? 1 : 2; g.globalAlpha = a * (1 - q) * .8; g.fillRect(x - 24 + i * 6, Math.round(y - 8 - q * 58), w, Math.round(16 - q * 8)); } g.globalAlpha = 1; }
  // a small bar over a monster, drawn like the battle's: ink frame, lit filling, the last hits pale
  const LAG = new WeakMap();
  function bar(cx, y, w, hp, who) { const x = Math.round(cx - w / 2); y = Math.round(y); const Rc = (c, a, b, d, e) => { g.fillStyle = c; g.fillRect(a, b, d, e); };
    Rc('#0e0716', x - 1, y, w + 2, 6); Rc('#0e0716', x - 2, y + 1, w + 4, 4); Rc('#2c1024', x, y + 1, w, 4); Rc('#16060f', x, y + 1, w, 1);
    let l = LAG.get(who) ?? hp; l = l > hp ? Math.max(hp, l - .012) : hp; LAG.set(who, l); const n = hp <= 0 ? 0 : Math.max(1, Math.round(w * hp)), m = Math.round(w * l);
    if (m > n) Rc('#ffe9d0', x + n, y + 1, m - n, 4); if (n) { Rc(RED[0], x, y + 1, n, 1); Rc(RED[1], x, y + 2, n, 2); Rc(RED[2], x, y + 4, n, 1); } }
  // the boss: one long bar under the floor plate, with its name, like the battle's
  function bossBar() { const e = R.boss; if (!e || (e.hp <= 0 && e.dead === undefined)) return; const i = IMG['g-boss'], k = Math.max(0, e.hp / e.max); if (!ok(i)) return; R.bossHp = Math.max(k, R.bossHp - .006);
    const x = 155, y = 48; g.drawImage(i, e.rage ? 170 : 0, 0, 170, 30, x, y, 170, 30); const bx = x + 27, by = y + 15, w = 136, n = Math.round(w * k), m = Math.round(w * R.bossHp);
    g.fillStyle = '#ffe0c8'; g.fillRect(bx, by, m, 6); ['#ffd4cc', '#ff7c80', '#f04c62', '#e03a54', '#b82448', '#84163c'].forEach((q, j) => { g.fillStyle = q; g.fillRect(bx, by + j, n, 1); });
    g.fillStyle = 'rgba(14,7,22,.55)'; for (let q = 1; q < 10; q++) g.fillRect(bx + Math.round(w * q / 10), by, 1, 6);
    word(e.d.name, bx + 1, y + 12, e.rage ? '#ffb04a' : '#ffd8dc', 8, 'left'); nword(Math.ceil(k * 100) + '%', bx + w, y + 12, '#ffffff', 8, 'right'); }
  // big words sit on a dark band with gold edges, like the battle's
  function band(y, k, a, b, col) { const i = IMG['g-band']; if (!ok(i) || k <= 0) return; const hh = Math.max(2, Math.round(40 * k)); g.drawImage(i, 0, 0, 480, 40, 0, Math.round(y - hh / 2), 480, hh); if (k > .8) { word(a, VW / 2, y + 2, col, 16); if (b) word(b, VW / 2, y + 16, '#ffffff', 8); } }
  // the wall torches: one fire baked per hall into a strip of 60 pictures (its 2 s loop at 30 a second), then drawn like any picture.
  // Painting three fires every frame was most of what the effects cost; each torch starts at its own place in the loop
  const TORCH = {};
  function torchStrip(pal) { const key = pal ? pal.join() : '-'; if (TORCH[key]) return TORCH[key]; const mod = FX.mods['fire/torch']; if (!mod || !FX.frame) return null;
    const m = mod.meta, [W, H] = m.size, [ox, oy] = m.origin, N = Math.round(m.duration * m.fps), fr = PFX.lib.createFrame(W, H), c = document.createElement('canvas'); c.width = W * N; c.height = H;
    const q = c.getContext('2d'), im = q.createImageData(W, H), f = PFX.lib.createFx(mod, { x: ox, y: oy, light: .5, ...(pal ? { palette: pal } : {}) });
    for (let i = 0; i < N; i++) { PFX.lib.clearFrame(fr); f.draw(fr, 'front'); PFX.lib.composite(fr, im.data, null); q.putImageData(im, i * W, 0); f.update(1 / m.fps); }
    return (TORCH[key] = { c, W, H, ox, oy, N, fps: m.fps }); }
  // pixelfx paints into a frame; only the box it painted is turned into pixels and drawn. The whole view, twice a frame, was most of the tower's time
  function fxLayer(layer) {
    if (!FX.frame || !FX.live.length) return; const back = layer === 'back'; if (back && !FX.live.some((f) => f.back)) return;
    const F = FX.frame, C = F.color, L = F.light, O = FX.o32; C.fill(0); L.fill(0); F.ox = Math.round(R.cam);
    let bx0 = VW, bx1 = 0, by0 = VH, by1 = 0;   // the box all of them can paint in: each effect stays inside its size around its origin
    for (const f of FX.live) { if (back && !f.back) continue; f.draw(F, layer); const m = f.meta, o = f.options, sz = m.size, og = m.origin;
      if (!sz || !og) { bx0 = by0 = 0; bx1 = VW - 1; by1 = VH - 1; continue; }
      let rx = Math.max(og[0], sz[0] - og[0]), ru = og[1], rd = sz[1] - og[1]; if (o.angle) rx = ru = rd = Math.hypot(rx, Math.max(ru, rd));
      const sx = (o.x ?? 0) - F.ox, sy = o.y ?? 0; bx0 = Math.min(bx0, sx - rx); bx1 = Math.max(bx1, sx + rx); by0 = Math.min(by0, sy - ru); by1 = Math.max(by1, sy + rd); }
    bx0 = Math.max(0, Math.floor(bx0)); bx1 = Math.min(VW - 1, Math.ceil(bx1)); by0 = Math.max(0, Math.floor(by0)); by1 = Math.min(VH - 1, Math.ceil(by1)); if (bx1 < bx0 || by1 < by0) return;
    let x0 = VW, x1 = -1, y0 = -1, y1 = -1;
    for (let y = by0; y <= by1; y++) { let hit = false;
      for (let x = bx0, i = y * VW + bx0; x <= bx1; x++, i++) { const c = C[i], l = L[i] & 0xffffff; if (c === 0 && l === 0) { O[i] = 0; continue; }
        let r = c & 255, gg = (c >>> 8) & 255, b = (c >>> 16) & 255, a = c >>> 24;   // as PFX.lib.composite does over nothing: colour keeps its alpha, light is added
        if (l) { const lr = l & 255, lg = (l >>> 8) & 255, lb = (l >>> 16) & 255;
          if (a < 255) { const pa = a / 255, na = Math.min(1, Math.max(pa, Math.max(lr, lg, lb) / 255)); if (na > 0) { r = Math.min(255, (r * pa + lr) / na); gg = Math.min(255, (gg * pa + lg) / na); b = Math.min(255, (b * pa + lb) / na); a = na * 255; } }
          else { r = Math.min(255, r + lr); gg = Math.min(255, gg + lg); b = Math.min(255, b + lb); } }
        O[i] = (((a + .5) | 0) << 24 | ((b + .5) | 0) << 16 | ((gg + .5) | 0) << 8 | ((r + .5) | 0)) >>> 0; hit = true; if (x < x0) x0 = x; if (x > x1) x1 = x; }
      if (hit) { if (y0 < 0) y0 = y; y1 = y; } }
    if (x1 < 0) return; const w = x1 - x0 + 1, hh = y1 - y0 + 1; FX.g.putImageData(FX.img, 0, 0, x0, y0, w, hh); g.drawImage(FX.cv, x0, y0, w, hh, x0, y0, w, hh);
  }
  function draw() {
    const h = R.hero, sx = R.shake > 0 ? Math.round(rnd(-2, 2)) : 0, sy = R.shake > 0 ? Math.round(rnd(-2, 2)) : 0, cam = R.cam;
    g.setTransform(1, 0, 0, 1, sx, sy); g.imageSmoothingEnabled = false; g.fillStyle = '#120a24'; g.fillRect(-4, -4, VW + 8, VH + 8);
    const hk2 = R.hall.k, BG = art('t-bg', hk2), TI = art('t-tile', hk2);
    const own = !!(R.ev && R.ev.scene && R.ev.scene(cam));   // an event with a world of its own draws it all: sky, walls, floor and ledges
    if (!own && ok(BG)) { const bx = -Math.round(cam * .5); g.drawImage(BG, bx, 0); if (bx + 600 < VW) g.drawImage(BG, bx + 600, 0); }
    // chains with lanterns hang between the wall and the room, so they move at their own speed
    if (ok(IMG['t-chain']) && !(R.ev && R.ev.room)) for (const x0 of [90, 330, 570, 810]) { const x = Math.round(x0 - cam * .75); if (x > -14 && x < VW + 2) g.drawImage(IMG['t-chain'], x, -4 + (x0 % 3) * 6); }
    const ts = torchStrip(R.hall.torch); if (ts && !own) for (const t of R.torches) { const x = Math.round(t.x - cam) - ts.ox; if (x > -ts.W && x < VW) g.drawImage(ts.c, ((Math.floor(R.t * ts.fps) + t.x) % ts.N) * ts.W, 0, ts.W, ts.H, x, 116 - ts.oy, ts.W, ts.H); }
    // the floor and the ledges
    if (!own && ok(TI)) for (let x = -(Math.round(cam) % 16) - 16; x < VW + 16; x += 16) { g.drawImage(TI, 0, 0, 16, 16, x, GY, 16, 16); g.drawImage(TI, 16, 0, 16, 16, x, GY + 16, 16, 16); g.drawImage(TI, 16, 0, 16, 16, x, GY + 32, 16, 16); }
    if (!own && ok(IMG['t-plat'])) for (const p of R.plats) for (let i = 0; i < p.w; i += 16) g.drawImage(IMG['t-plat'], (i === 0 ? 0 : i + 16 >= p.w ? 2 : 1) * 16, 0, 16, 10, Math.round(p.x + i - cam), p.y, 16, 10);
    if (R.portal && ok(IMG['t-door'])) { const k = Math.min(1, R.portal.t * 2); g.globalAlpha = k; g.drawImage(IMG['t-door'], (Math.floor(R.t * 10) % 4) * 40, 0, 40, 56, Math.round(R.portal.x - 20 - cam), GY - 56 + Math.round((1 - k) * 20), 40, 56); g.globalAlpha = 1; }
    for (const w of R.warns) if (ok(IMG['t-warn'])) g.drawImage(IMG['t-warn'], (Math.floor(R.t * 8) % 2) * 40, 0, 40, 8, Math.round(w.x - 20 - cam), GY - 4, 40, 8);
    for (const t of R.traps) { const st = trapState(t), x = Math.round(t.x - cam);
      if (t.k === 'spike' && ok(IMG['t-spike'])) { const f = st === 2 ? 2 + Math.floor(R.t * 6) % 2 : st; for (let i = 0; i < t.w; i += 16) g.drawImage(IMG['t-spike'], f * 16, 0, 16, 14, x - t.w / 2 + i, t.y - 12, 16, 14); }
      if (t.k === 'vent' && ok(IMG['t-vent'])) { g.drawImage(IMG['t-vent'], (st === 1 && Math.floor(R.t * 10) % 2 ? 1 : st === 2 ? 1 : 0) * 24, 0, 24, 8, x - 12, GY - 6, 24, 8);
        if (st === 2 && !t.fire) { g.fillStyle = '#ff8a2a'; g.fillRect(x - 6, GY - 66, 12, 62); g.fillStyle = '#ffe26b'; g.fillRect(x - 3, GY - 60, 6, 56); } } }   // the effect not loaded yet: a plain column
    for (const b of R.blasts) { const k = Math.floor(b.t * 14) % 2; g.globalAlpha = .35 + k * .3; g.fillStyle = '#ff4a5c'; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; g.fillRect(Math.round(b.x - cam + Math.cos(a) * 50), Math.round(b.y - 4 + Math.sin(a) * 12), 3, 2); } g.globalAlpha = 1; }
    if (R.dodgeT > 0 || R.brewT > 0) { g.fillStyle = R.dodgeT > 0 ? '#8af0ff' : '#ffd84a'; for (let i = 0; i < 6; i++) { const q = (R.t * 1.8 + i * .17) % 1; g.globalAlpha = (1 - q) * .8; g.fillRect(Math.round(h.x - cam - 16 + i * 6), Math.round(h.y - q * 46), 1, 5); } g.globalAlpha = 1; }   // hits harder for a while
    fxLayer('back'); if (R.ev && R.ev.under) R.ev.under(cam);
    for (const e of R.mobs) drawMob(e);
    drawHero(h);
    // swinging blades: a chain from the dark above, the blade in front of everyone
    for (const t of R.traps) if (t.k === 'blade') { const b = bladeAt(t), ax = t.x - cam, n = Math.ceil(TRAP.blade.len / 3);
      g.fillStyle = '#c98a28'; g.fillRect(Math.round(ax) - 4, 0, 9, 3); g.fillStyle = '#ffe27a'; g.fillRect(Math.round(ax) - 4, 0, 9, 1);
      for (let i = 1; i < n; i++) { const k = i / n, x = Math.round(ax + (b.px - t.x) * k), y = Math.round(b.py * k); g.fillStyle = i % 2 ? '#5a5470' : '#2a2436'; g.fillRect(x - 1, y - 1, 3, 3); if (i % 2) { g.fillStyle = '#0e0716'; g.fillRect(x, y, 1, 1); } }
      if (ok(IMG['t-blade'])) { const f = clamp(Math.round((b.a + 60) / 10), 0, 12); g.drawImage(IMG['t-blade'], f * 64, 0, 64, 44, Math.round(b.px - cam) - 32, Math.round(b.py) - 5, 64, 44); } }
    for (const r of R.rings) { const k = r.t / .35, rad = 6 + k * 18; g.globalAlpha = 1 - k; g.fillStyle = r.col; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; g.fillRect(Math.round(r.x - cam + Math.cos(a) * rad), Math.round(r.y + Math.sin(a) * rad * .35), 2, 1); } g.globalAlpha = 1; }
    for (const s of R.shots) { const x = Math.round(s.x - cam), y = Math.round(s.y); if (s.own) { s.own(s, x, y); continue; }
      if (s.orb && ok(IMG['t-orb'])) g.drawImage(IMG['t-orb'], (Math.floor(R.t * 12) % 4) * 12, 0, 12, 12, x - 6, y - 6, 12, 12);
      else if (s.bomb && ok(IMG['t-bomb'])) g.drawImage(IMG['t-bomb'], (Math.floor(R.t * 10) % 2) * 10, 0, 10, 10, x - 5, y - 5, 10, 10);
      else if (s.arrow) { const d = Math.sign(s.vx); g.fillStyle = '#5a3a22'; g.fillRect(x - 8, y, 16, 1); g.fillStyle = '#ffffff'; g.fillRect(x + (d > 0 ? 6 : -8), y - 1, 2, 3); g.fillStyle = s.col; g.fillRect(x - (d > 0 ? 9 : -7), y - 1, 2, 3); g.globalAlpha = .35; g.fillRect(x - d * 14, y, 6, 1); g.globalAlpha = 1; }
      else { g.fillStyle = s.col; g.globalAlpha = .35; g.fillRect(x - 6 - Math.sign(s.vx) * 6, y - 3, 12, 6); g.globalAlpha = 1; g.fillRect(x - 3, y - 3, 6, 6); g.fillRect(x - 4, y - 2, 8, 4); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); } }
    for (const w of R.waves) if (ok(IMG['t-wave'])) { g.save(); g.translate(Math.round(w.x - cam), GY); if (w.dir < 0) g.scale(-1, 1); g.drawImage(IMG['t-wave'], (Math.floor(R.t * 12) % 4) * 20, 0, 20, 18, -10, -18, 20, 18); g.restore(); }
    fxLayer('front'); if (R.ev && R.ev.above) R.ev.above(cam);
    for (const p of R.parts) { if (p.arrow) { const x = Math.round(p.x - cam), y = Math.round(p.y); g.globalAlpha = .9; g.fillStyle = p.col; g.fillRect(x - 2, y - 8, 1, 7); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 1, 2); continue; }
      const a = clamp(p.life / p.max * 1.6, 0, 1); g.globalAlpha = p.dust ? a * .7 : a; g.fillStyle = p.dust ? (p.sz > 2 ? '#b8b0d8' : '#d8d0f0') : p.col; g.fillRect(Math.round(p.x - cam), Math.round(p.y), p.sz, p.sz); } g.globalAlpha = 1;
    tidyNums(); for (const n of R.nums) { g.globalAlpha = Math.min(1, n.life * 3); const hw = n.s.length * (n.big === 2 ? 8 : 4) + 4, x = clamp(Math.round(n.x - cam), hw, VW - hw); nword(n.s, x, Math.round(n.y), n.col, n.big === 2 ? 16 : 8); } g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!VIG) { VIG = document.createElement('canvas'); VIG.width = VW; VIG.height = VH; const q = VIG.getContext('2d'), gr = q.createRadialGradient(VW / 2, VH / 2, VH * .45, VW / 2, VH / 2, VW * .62); gr.addColorStop(0, 'rgba(10,5,22,0)'); gr.addColorStop(1, 'rgba(10,5,22,.55)'); q.fillStyle = gr; q.fillRect(0, 0, VW, VH); }
    g.drawImage(VIG, 0, 0);   // the edges of the view a little darker
    // a red arrow at the edge for every monster you cannot see
    if (ok(IMG['t-hud'])) for (const e of R.mobs) { if (e.hp <= 0) continue; const sx = e.x - cam, L = sx < -6, Rt = sx > VW + 6; if (!L && !Rt) continue; const y = Math.round(clamp(e.y - e.h / 2, 64, 226) + Math.sin(R.t * 6) * 2), x = L ? 3 : VW - 17;
      g.save(); g.translate(x + 7, y); if (L) g.scale(-1, 1); g.drawImage(IMG['t-hud'], 5 * 14, 0, 14, 14, -7, -7, 14, 14); g.restore(); }
    bossBar();
    // the combo stands on the side of the view where the hero is not, so the damage numbers never run into it
    if (R.combo >= 3) { const k = Math.min(1, R.comboT * 3), hx = h.x - cam; if (hx > 320) R.comboL = true; else if (hx < 180) R.comboL = false; const X = R.comboL ? 10 : VW - 10, al = R.comboL ? 'left' : 'right'; g.globalAlpha = k; nword(R.combo + ' HITS', X, 112, R.combo >= 20 ? '#ff9a3c' : '#ffd84a', 16, al); word('COMBO', X, 124, '#ffffff', 8, al); g.globalAlpha = 1; }
    if (R.banner > 0 && R.ev && R.ev.title) band(130, Math.min(1, R.banner * 4), ...R.ev.title);
    else if (R.banner > 0) { const t = 2.4 - R.banner, k = Math.min(1, t * 6, R.banner * 4), boss = !!R.boss; band(130, k, 'FLOOR ' + R.floor, boss ? 'BOSS: ' + R.boss.d.name : NEWTRAP[R.floor] || (R.floor % 5 === 1 && R.floor > 1 ? R.hall.n : 'DEFEAT EVERY MONSTER'), boss ? '#ff8a96' : '#ffe08a'); }
    else if (R.clearT > 0 && R.clearT < 1.6 && !R.over) band(130, Math.min(1, R.clearT * 6, (1.6 - R.clearT) * 4), R.clean ? 'FLAWLESS!' : 'CLEAR!', R.clean ? 'NOT ONE HIT: +' + Math.round(C.cleanHeal * 100) + '% HP' : 'THE WAY UP IS OPEN', '#7dff8a');
    if (R.over && h.deadT > .4 && !(R.ev && R.ev.oneLife)) band(130, Math.min(1, (h.deadT - .4) * 5), 'KNOCKED OUT', (R.ev && R.ev.koText) || 'FLOORS CLEARED: ' + (R.floor - 1), '#ff8a96');
    if (R.ev && R.ev.hud) R.ev.hud();
    if (R.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + (R.flash / .14 * .5) + ')'; g.fillRect(0, 0, VW, VH); }
    if (R.fade > 0) { g.fillStyle = 'rgba(14,7,22,' + R.fade + ')'; g.fillRect(0, 0, VW, VH); }
    blessIcons(); hud();
  }

  /* ---------- the HUD: the main game's own pieces ---------- */
  let hk = '';
  function hudFloor() { if (!$('twPlate')) return; if (R && R.ev && R.ev.plate) return R.ev.plate($('twPlate')); const f = R ? R.floor : 1, b = f % C.bossEvery || C.bossEvery; $('twPlate').querySelector('.t').textContent = 'FLOOR ' + f;
    $('twPlate').querySelector('.w').textContent = f % C.bossEvery === 0 ? 'BOSS FLOOR' : hallOf(f).n;
    $('twPlate').querySelector('.p').innerHTML = [1, 2, 3, 4, 5].map((i) => `<i class="pip${i === 5 ? ' boss' : ''}${i < b ? ' done' : i === b ? ' cur' : ''}"></i>`).join(''); }
  function hudCard(k) { const c = $('twCard'), d = HEROES[k]; if (!d) return; c.className = 'card c-' + d.rar;
    c.innerHTML = `<canvas width="32" height="32"></canvas>${look() ? LOOK.el(d.elem) : ''}<div class="nm ol">${d.name}</div><div class="lv ol">ATK ${SAME.atk / 1000}K</div><div class="bar hp"><i></i><u></u><b class="ol"></b></div><div class="bar en"><i></i></div>`;
    if (look()) LOOK.portrait(k, c.querySelector('canvas')); c.onclick = () => { if (R && !R.over) tap.skill = true; }; hk = ''; }
  function hud() {
    const h = R.hero, c = $('twCard'), left = R.mobs.filter((e) => e.hp > 0).length, key = [Math.ceil(h.hp), Math.floor(h.mp), left, best, R.floor, h.dead, h.dashCd > 0, !!R.portal].join('|'); if (key === hk) return; hk = key;
    $('twCtl').querySelector('.sk').classList.toggle('on', h.mp >= 100 && !h.dead); $('twCtl').querySelector('.da').classList.toggle('off', h.dashCd > 0);
    if (look()) LOOK.cardHp(c, { hp: h.hp, maxhp: h.max, energy: h.mp }); else c.querySelector('.hp i').style.width = (h.hp / h.max * 100) + '%';
    c.querySelector('.hp b').textContent = kfmt(Math.ceil(h.hp)); c.classList.toggle('ready', h.mp >= 100 && !h.dead); c.classList.toggle('ko', h.dead);
    $('twLeft').innerHTML = left ? `<i class="twI"></i><b>${left}</b> LEFT` : R.portal ? '<i class="twI go"></i><b style="color:#7dff8a">GO UP!</b>' : ''; $('twBest').innerHTML = `<i class="twI fl"></i>MY BEST <b>${R.ev ? R.ev.best : Math.max(best, R.floor - 1)}</b>`;
  }

  /* ---------- the loop ---------- */
  function loop0() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); }
  // the next frame is asked for first, and an error costs one frame: before, one error stopped the climb for good
  let errs = 0; const oops = (e) => { if (errs++ < 5) console.error('tower', e); };
  function loop(now) { if (!on) return; raf = requestAnimationFrame(loop); let dt = Math.min(.05, (now - last) / 1000); last = now;
    if (R && !R.paused) { if (R.slow > 0) { R.slow -= dt; dt *= .35; } try { step(dt); } catch (e) { oops(e); } for (const k in tap) tap[k] = false; }
    if (R && !(R.still && (R.paused || R.shown))) try { draw(); } catch (e) { oops(e); g.globalAlpha = 1; } if (R) R.still = R.paused || R.shown; }

  /* ---------- the window: pick a hero, pause, the end ---------- */
  const css = `
#tw{position:absolute;inset:0;z-index:25;display:none;touch-action:none;user-select:none}#tw.show{display:block}
#tw::before{content:'';position:absolute;inset:calc(-1*var(--wy,0px)) calc(-1*var(--wx,0px));background:#0b0618}
#twCv{position:absolute;left:0;top:0;width:960px;height:540px;image-rendering:pixelated}
#twPlate{position:absolute;left:324px;top:4px;width:312px;height:92px;background:url(${LA}g-stage.png) 0 0/312px 92px;text-align:center;cursor:pointer}
#twPlate .t{position:absolute;left:0;right:0;top:10px;color:#ffe08a}#twPlate .w{position:absolute;left:0;right:0;top:27px;height:18px;line-height:18px;color:#e8b8d8}
#twPlate .p{position:absolute;left:36px;right:36px;top:47px;height:30px;display:flex;justify-content:space-between;align-items:center}
#twInfo{position:absolute;left:770px;top:10px;width:180px;height:68px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:0 10px;font-size:14px;line-height:28px;pointer-events:none}
#twInfo span{display:flex;align-items:center;height:30px}#twInfo b{color:#ffd84a;font-weight:normal;margin-right:7px}#twLeft{color:#ffb0b8}#twBest{color:#c8c0f0}#twBest b{margin:0 0 0 8px}
.twI{display:inline-block;flex:none;width:28px;height:28px;margin-right:8px;background:url(${TA}t-hud.png) 0 0/168px 28px;image-rendering:pixelated}.twI.fl{background-position:-28px 0}.twI.go{background-position:-140px 0}
#twCtl{position:absolute;right:10px;top:494px;display:flex;gap:8px;pointer-events:none}#tw.touch #twCtl{display:none}
#twCtl span{display:flex;align-items:center;gap:6px;height:36px;padding:0 10px 0 5px;background:#1d1542d0;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 2px #4e4190;font-size:12px;color:#c8c0f0;transition:opacity .2s,box-shadow .2s}
#twCtl .twI{margin:0;width:28px;height:28px}#twCtl .da.off{opacity:.45}#twCtl .sk.on{color:#fff;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 2px #ffd84a,0 0 12px #ffd84a;animation:twPulse .6s ease-in-out infinite alternate}
@keyframes twPulse{to{box-shadow:0 0 0 2px #0e0716,inset 0 0 0 2px #fff3b0,0 0 20px #ffd84a}}
#twPot{position:absolute;left:404px;top:478px;width:153px;height:60px;background:url(${TA}p-board.png) 0 0/153px 60px;image-rendering:pixelated}   /* in the dark stone under the floor's gold line (GY 236 = 472 here), in the middle */
.twPs{position:absolute;top:9px;width:42px;height:42px;cursor:pointer}.twPs:nth-child(1){left:9px}.twPs:nth-child(2){left:57px}.twPs:nth-child(3){left:105px}
.twPs i{position:absolute;left:3px;top:2px;width:36px;height:36px;background:0 0/144px 36px no-repeat;image-rendering:pixelated;animation:twPotF .8s steps(4) infinite}
@keyframes twPotF{to{background-position:-144px 0}}.twPs:hover{filter:brightness(1.2)}
.twPs b{position:absolute;right:2px;bottom:-1px;font-size:11px;line-height:13px;color:#fff;font-weight:normal}
.twPs.none i{filter:grayscale(1) brightness(.7);opacity:.5;animation:none}.twPs.none b{color:#ff8a9a}
.twPs.use{animation:twPotUse .45s ease-out}@keyframes twPotUse{0%{transform:scale(1.25);filter:brightness(1.9)}100%{transform:none}}
.twPs.bad{animation:twPotBad .3s}@keyframes twPotBad{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
#twCard{left:10px;top:8px;scale:1.5;transform-origin:0 0}   /* big, in the top corner: at the bottom it would hide the hero's feet by the left wall */
#twPad{position:absolute;left:0;top:0;width:960px;height:540px;pointer-events:none;display:none}#tw.touch #twPad{display:block}
.twB{position:absolute;border-radius:50%;background:#1d1542b8;box-shadow:0 0 0 4px #0e0716,inset 0 0 0 3px #4e4190,inset 0 -6px 0 #0e071680;pointer-events:auto;display:flex;align-items:center;justify-content:center;color:#fff;font-size:28px}
.twB i{width:56px;height:52px;background:url(${TA}t-icon.png) 0 0/280px 52px;image-rendering:pixelated}.twB.dn{background:#4a3fa6d8;transform:translateY(2px)}
#twM .mbox{width:900px;min-height:0;padding:6px 14px 14px}
.twPk{display:flex;gap:12px;text-align:left;margin:2px 0 10px;align-items:stretch}
.twSel{position:relative;width:250px;flex:none;box-sizing:border-box;padding:6px 10px;text-align:center}
.twSel canvas.big{display:block;width:150px;height:178px;margin:-8px auto -2px;image-rendering:pixelated}
#twPot.wait .twPs{filter:grayscale(.9) brightness(.55)}#twPot.wait:after{content:attr(data-w);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#ffe08a;font-size:26px;text-shadow:2px 2px 0 #0e0716,-2px 2px 0 #0e0716,2px -2px 0 #0e0716,-2px -2px 0 #0e0716;pointer-events:none}
.twBl{display:flex;gap:12px;margin:10px 0 8px}.twBc{position:relative;flex:1;min-height:190px;padding:20px 12px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;cursor:pointer;color:#fff;font:inherit;text-align:center;border:8px solid transparent;border-image:url(${TA}u-slot.png) 8 fill/16px;background:none}
.twBc:hover,.twBc:focus-visible{border-image-source:url(${TA}u-sloton.png);box-shadow:0 0 14px #ffd84a90;outline:none}.twBc img{width:48px;height:48px;object-fit:contain;image-rendering:pixelated}.twBc b{color:var(--bc);font-weight:normal;font-size:17px;line-height:22px}.twBc small{color:#e4defa;font-size:14px;line-height:19px}.twBc em{color:#ffd84a;font-style:normal;font-size:12px;margin-top:auto}
.twBc .hd{display:flex;align-items:center;justify-content:center;gap:8px;min-height:36px;padding-top:12px}.twBc .hd img{width:32px;height:32px}.twBc .hd b{font-size:15px;line-height:18px;color:#fff}
.twBc .v{display:flex;align-items:center;justify-content:center;gap:8px;color:var(--bc);font-size:32px;line-height:40px;white-space:nowrap}.twBc .v s{text-decoration:none;color:#9a92c8;font-size:18px}.twBc .v q{quotes:none;color:#9a92c8;font-size:14px}.twBc>small{min-height:38px}
.twBc .lv{position:absolute;right:4px;top:0;color:#ffe08a;font-style:normal;font-size:13px;line-height:18px}.twBc .lv.new{color:#7dff8a}
.twBc .pt{align-self:stretch;margin-top:auto;padding:8px 4px 2px;box-shadow:0 -2px 0 #3b3080;display:flex;flex-direction:column;align-items:center;gap:5px;min-height:64px;box-sizing:border-box}.twBc .pt>span{display:flex;align-items:center;gap:4px}.twBc .pt b{font-size:13px;line-height:16px;margin-right:4px}.twBc .pt em{margin:0;color:#c8c0f0;font-size:12px;line-height:15px}.twBc .pt small{font-size:12px;line-height:15px}
.twBc u{width:16px;height:8px;background:#241a44;box-shadow:0 0 0 1px #0e0716}.twBc u.f{background:var(--bc)}.twBc u.a{animation:twAdd .8s steps(2,jump-none) infinite}@keyframes twAdd{from{opacity:1}to{opacity:.35}}.twBc.get .pt em{color:#ffe08a}
.twHave{display:flex;align-items:center;justify-content:center;gap:12px;margin:6px 0 2px;font-size:12px}.twHave>b{color:#9a92c8;font-weight:normal;white-space:nowrap}.twHave .twBs{margin:0;justify-content:flex-start}.twBs i{font-style:normal}.twHave.many .twBs i{display:none}.twHave.many .twBs{flex-wrap:nowrap;gap:4px 10px}#twRr[disabled]{cursor:default}
.twPa{display:flex;gap:16px;justify-content:center;margin:4px 0 10px;font-size:12px;line-height:16px}.twPa span{display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--bc);opacity:.75}.twPa span.on{opacity:1;text-shadow:0 0 8px var(--bc)}.twPa b{font-weight:normal}.twPa i{display:flex;gap:3px}.twPa u{width:14px;height:6px;background:#241a44;box-shadow:0 0 0 1px #0e0716}.twPa u.f{background:var(--bc)}
.twBc kbd{position:absolute;left:4px;top:0;color:#9a92c8;font:inherit;font-size:13px}#tw.touch .twBc kbd{display:none}.twBs{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;margin:6px 0;color:#c8c0f0;font-size:12px;line-height:18px}.twBs span{display:flex;align-items:center;gap:4px}.twBs img{width:16px;height:16px;object-fit:contain;image-rendering:pixelated}
.twSel .n{color:#ffe08a;font-size:16px;line-height:20px}.twSel .r{font-size:12px;line-height:16px;margin-bottom:4px}
.twSel .s{display:flex;justify-content:space-between;font-size:13px;line-height:18px;color:#c8c0f0}.twSel .s b{color:#fff;font-weight:normal}
.twList{flex:1;display:grid;grid-template-columns:repeat(5,1fr);gap:8px;align-content:start;overflow:auto;padding:4px;max-height:318px}
.twH{position:relative;height:96px;cursor:pointer;background:#1d1542;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 3px var(--rc,#3b3080);text-align:center;font-size:13px;line-height:15px}
.twH canvas{display:block;width:64px;height:64px;margin:4px auto 2px;image-rendering:pixelated}.twH small{display:block;color:#c8c0f0;font-size:11px}
.twH:hover{filter:brightness(1.15)}.twH.on{background:#3b2f86;box-shadow:0 0 0 2px #0e0716,inset 0 0 0 3px #ffd84a,0 0 0 4px #ffd84a}
.twNote{color:#ffd84a;font-size:13px;line-height:18px;margin:0 0 6px}.twKeys{color:#9a92c8;font-size:12px;line-height:16px;margin-top:8px}
.twRv{display:flex;align-items:center;gap:6px;margin:4px 0;color:#8ae6ff;font-size:14px}.twRv img{height:30px;image-rendering:pixelated}.twRv img.off{filter:grayscale(1) brightness(.4)}.twRv span{margin-left:6px}
.twBig{color:#ffe08a;font-size:22px;line-height:30px;margin:4px 0}
.twPrize{display:flex;gap:8px;padding:6px 8px;margin:0 0 6px}.twPrize>div{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}
.twPrize span{color:#9a92c8;font-size:11px}.twPrize b{color:#ffe08a;font-weight:normal;font-size:15px;line-height:20px;display:flex;align-items:center;gap:4px}.twPrize small{color:#c8c0f0;font-size:10px}
.twSh{display:inline-block;width:14px;height:14px;background:#5ab8ff;clip-path:polygon(50% 0,100% 40%,50% 100%,0 40%);box-shadow:inset -3px -3px 0 #2a6ad0;vertical-align:middle}
.twWon{margin-top:8px;padding:6px 10px;text-align:center}.twPay{color:#ffd84a;font-size:24px;line-height:32px}.twPay small{font-size:13px;color:#ffe08a}
#twGo{width:228px}#twGo[disabled]{filter:grayscale(.8) brightness(.7);cursor:default}.twLine{color:#c8c0f0;font-size:14px;line-height:22px}
.twEnd{display:flex;align-items:center;gap:14px;justify-content:center;margin:0 0 10px;text-align:left}.twEnd canvas{width:168px;height:200px;image-rendering:pixelated}
/* the tower's own windows: a stone frame with moon stones, a battlement title board, the hero in a moonlit window, slate tablets (tools/tower-ui-art.mjs) */
#twM .mbox{padding:4px 16px 12px;border-image:url(${TA}u-panel.png) 14/28px round;background:linear-gradient(#0000 50%,#06030f99),#160e2c url(${TA}u-wall.png) 0 0/80px 80px border-box;image-rendering:pixelated}
#twM .mt{height:60px;line-height:36px;padding:14px 10px 0;border-width:0 76px;border-image:url(${TA}u-title.png) 0 38 fill/0 76px round;margin:-2px auto 6px}
.twSel{width:252px;padding:0}.twShow{position:relative;width:248px;height:200px;margin:0 auto;background:url(${TA}u-show.png) 0 0/248px 200px;box-shadow:0 0 0 2px #0e0716}
.twShow canvas.big{position:absolute;left:49px;top:-6px;margin:0}.twSel .n{margin-top:6px}.twSel .sg{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;padding:2px 10px 0}.twSel .sg .w{grid-column:1/-1}
.twList{gap:6px}.twH{height:104px;box-sizing:border-box;border:8px solid transparent;border-image:url(${TA}u-slot.png) 8 fill/16px;background:none;box-shadow:none}
.twH canvas{margin:-2px auto 1px}.twH.on{background:none;border-image-source:url(${TA}u-sloton.png);box-shadow:0 0 14px #ffd84a90}
.twH::after{content:'';position:absolute;right:-3px;top:-3px;width:8px;height:8px;background:var(--rc,#4ea8ff);box-shadow:0 0 0 2px #0e0716,inset -2px -2px 0 #0005}
.twPrize{padding:0;margin:2px 0 6px}.twPrize>div{flex-direction:row;align-items:center;gap:6px;text-align:left;border:8px solid transparent;border-image:url(${TA}u-tab.png) 8 fill/16px;padding:0 2px;min-height:44px}
.twPrize p{margin:0;display:flex;flex-direction:column;gap:1px;min-width:0}.twPrize b,.twPrize small{white-space:nowrap}
.twIc{flex:none;width:40px;height:40px;background:url(${TA}u-icons.png) 0 0/160px 40px;image-rendering:pixelated}.twIc.ch{background-position:-40px 0}
img.twIc{width:36px;height:36px;margin:2px;background:none}
.twMed{position:relative;flex:none;width:128px;height:128px;background:url(${TA}u-medal.png) 0 0/128px 128px;text-align:center}
.twMed b{position:absolute;left:0;right:0;top:40px;font-size:30px;line-height:32px;color:#ffe08a;font-weight:normal}.twMed small{position:absolute;left:0;right:0;top:76px;font-size:10px;color:#c8c0f0}
.twWon{display:flex;align-items:center;gap:8px;text-align:left;border:8px solid transparent;border-image:url(${TA}u-tab.png) 8 fill/16px;padding:2px 8px 2px 2px;margin-top:6px}
.twHoard{flex:none;width:160px;height:68px;background:url(${TA}u-hoard.png) 0 0/640px 68px;image-rendering:pixelated;animation:twGlint 1.2s steps(4) infinite}@keyframes twGlint{to{background-position:-640px 0}}
/* the tower's windows a size smaller: at full size the hero list ran off the screen (2026-12-22) */
#twM .mbox{zoom:.76}.twH{height:112px}.twH small{font-size:10px;line-height:13px;white-space:nowrap;overflow:hidden}
.twFl{display:inline-block;width:20px;height:20px;background:url(${TA}u-icons.png) -60px 0/80px 20px;image-rendering:pixelated;vertical-align:-4px;margin-right:6px}.twGo{background-position:-40px 0}
`;
  const kfmt = (n) => n < 1e4 ? fmt(Math.round(n)) : n < 1e6 ? (n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace(/\.0$/, '') + 'K' : (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace(/\.?0+$/, '') + 'M';   // 348295 -> 348K: fits a hero card
  function build() {
    if ($('tw')) return;
    document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>');
    const root = document.createElement('div'); root.id = 'tw'; root.className = 'ol';
    root.innerHTML = `<canvas id="twCv" width="${VW}" height="${VH}"></canvas>
      <div id="twPlate"><div class="t px ol">FLOOR 1</div><div class="w ol">ENDLESS TOWER</div><div class="p"></div></div>
      <div id="twInfo" class="inset ol"><span id="twLeft"></span><span id="twBest"></span></div>
      <div id="twCtl" class="ol"><span class="at"><i class="twI" style="background-position:-56px 0"></i>ATTACK</span><span class="da"><i class="twI" style="background-position:-84px 0"></i>DASH</span><span class="sk"><i class="twI" style="background-position:-112px 0"></i>SKILL</span></div>
      <div id="twCard" class="card"></div>
      <div id="twPot">${POTK.map((k, i) => `<div class="twPs" data-i="${i}" title="${k.toUpperCase()} POTION · KEY ${i + 1}"><i style="background-image:url(${TA}p-${k}.png)"></i><b class="ol"></b></div>`).join('')}</div>
      <div id="twPad">
        <div class="twB" data-k="left" style="left:24px;top:420px;width:100px;height:100px">◀</div><div class="twB" data-k="right" style="left:144px;top:420px;width:100px;height:100px">▶</div>
        <div class="twB" data-k="down" style="left:94px;top:330px;width:70px;height:70px;font-size:20px">▼</div>
        <div class="twB" data-k="dash" style="left:604px;top:446px;width:80px;height:80px"><i style="background-position:-56px 0;transform:scale(.8)"></i></div>
        <div class="twB" data-k="attack" style="left:706px;top:410px;width:112px;height:112px"><i style="background-position:-112px 0"></i></div>
        <div class="twB" data-k="jump" style="left:840px;top:420px;width:100px;height:100px"><i style="background-position:0 0"></i></div>
        <div class="twB" data-k="skill" style="left:812px;top:300px;width:92px;height:92px"><i style="background-position:-168px 0"></i></div></div>
      <div class="modal" id="twM"><div class="mbox pnl" id="twBox"></div></div>`;
    $('game').append(root);
    cv = $('twCv'); g = cv.getContext('2d');
    $('twPot').addEventListener('pointerdown', (e) => { const s = e.target.closest('.twPs'); if (!s) return; e.preventDefault(); e.stopPropagation(); drink(+s.dataset.i); });
    if (window.Potions) Potions.on(() => potHud()); else $('twPot').hidden = true;
    $('twPlate').onclick = () => { if (R && !R.over && !R.paused) { R.paused = true; modal('menu'); sfx('tap'); } };   // no PAUSE button: Esc, or a tap on the floor plate (on a phone)
    // touch: hold to walk, run is a switch, the rest are taps
    root.querySelectorAll('.twB').forEach((b) => { const k = b.dataset.k;
      const dn = (e) => { e.preventDefault(); if (b.dataset.t) { if (R) R.hero.padRun = !R.hero.padRun; b.classList.toggle('dn', !!(R && R.hero.padRun)); return; } if (!keys[k]) tap[k] = true; keys[k] = true; b.classList.add('dn'); };
      const up = (e) => { e.preventDefault(); if (b.dataset.t) return; keys[k] = false; b.classList.remove('dn'); };
      b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); });
    if (matchMedia('(pointer:coarse)').matches) root.classList.add('touch');
    addEventListener('resize', padPlace);
    // the mouse on a PC: left click attacks (held: the whole combo), right click dashes. Not on the HUD, the windows or a phone.
    root.addEventListener('mousedown', (e) => { if (root.classList.contains('touch') || !R || R.paused || R.over || e.target.closest('button, .card, .modal, .twB, #twPlate, #twPot')) return; e.preventDefault();
      if (e.button === 0) { if (!keys.attack) tap.attack = true; keys.attack = true; } else if (e.button === 2) tap.dash = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) keys.attack = false; });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // on a tall phone the buttons go down into the free space under the game, so they cover less of the floor
  function padPlace() { const p = $('twPad'), gm = $('game'); if (!p || !gm) return; const r = gm.getBoundingClientRect(), turn = r.height > r.width, k = (turn ? r.height : r.width) / 960 || 1, free = (turn ? r.left : innerHeight - r.bottom) / k;   // a phone held upright: the game lies on its side, so below it is the left edge
    p.style.transform = 'translateY(' + Math.round(clamp(free - 16, 0, 200)) + 'px)'; }
  let pick = null;
  // a hero that keeps breathing (the main game's live canvases); a set "w" time shows the win pose until then
  const live = (k, w, hh, x, y, cls = '', win = 0) => { if (!look()) return ''; let s = LOOK.live(k, w, hh, x, y); if (cls) s = s.replace('class="lkLive"', 'class="lkLive ' + cls + '"'); if (win) s = s.replace('<canvas ', '<canvas data-w="' + win + '" '); return s; };
  function modal(w) {
    const M = $('twM'), B = $('twBox'); if (!w) { M.classList.remove('show'); return; } M.classList.add('show'); B.style.width = w === 'menu' ? '540px' : '';
    if (typeof w === 'function') { w(B); if (look()) LOOK.alive(); return; }
    if (w === 'over' && R.ev && R.ev.end) { R.ev.end(B); if (look()) LOOK.alive(); return; }
    if (w === 'pick') {
      const P = prize(), bar = barred(), kept = P && TS.open && !TS.open.floor, go = !busy && !bar && (P ? kept || ecoBal() >= price() && TS.runs < TS.max : TEST);
      const Q = P ? TS : TEST && !srv() ? { runs: 0, max: TOWER.runs, paid: 0, cap: TOWER.cap } : null;   // on this PC the row is shown too, with nothing taken
      const row = () => !Q ? '' : `<div class="twPrize ol">${price() ? `<div><img class="twIc" src="sprites/token/magicfire-icon.png" alt=""><p><span>ENTRY + ${PxGoods.SOLFEE.game} SOL</span><b>${fmt(TOWER.cost)}</b><small>YOU HAVE ${fmt(Math.floor(ecoBal()))}</small></p></div>` : '<div><img class="twIc" src="look/event-art/crown.png" alt=""><p><span>ENTRY</span><b>FREE</b><small>YOUR RICE CROWN PAYS</small></p></div>'}
          <div><i class="twIc"></i><p><span>RUNS TODAY</span><b>${Q.max - Q.runs} OF ${Q.max} LEFT</b><small>${Q.runs >= Q.max ? 'NEW RUNS IN ' + left() : 'NEW DAY 00:00 UTC'}</small></p></div>
          <div><img class="twIc" src="sprites/token/magicfire-icon.png" alt=""><p><span>PRIZE</span><b>FLOOR 20: ${kfmt(won(20))}</b><small>10: ${kfmt(payOf(10))} · 15: ${kfmt(payOf(15))}</small></p></div>
          <div><i class="twIc ch"></i><p><span>WON TODAY</span><b>${fmt(Q.paid + (Q.shared || 0))} / ${fmt(Q.cap)}</b><small>${Q.shared ? 'ALL ACCOUNTS ON THIS DEVICE' : 'WITHDRAW AFTER 00:00 UTC'}</small></p></div></div>`;
      const entry = () => row() + (P ? `<div class="twNote ol">${bar ? '🔒 ' + barTxt() : kept ? (price() ? 'You paid for this climb already and cleared no floor yet: climb now, it costs nothing more.' : 'This climb is open already and no floor is cleared yet: climb now.') : TS.runs >= TS.max ? 'No runs left today. Come back after 00:00 UTC.' : ecoBal() < price() ? 'You need ' + fmt(TOWER.cost) + ' MAGIC FIRE to climb.' : TS.live ? 'The server counts every floor you clear, as fast and as high as your hero can really go.' : 'DEVELOPER TEST: the prize tower is not open to players yet.'}${TS.best && !bar ? ' · YOUR BEST: FLOOR ' + TS.best : ''}</div>`
        : `<div class="twNote ol">${!TEST ? (srv() ? (TS ? 'The tower opens soon.' : tsBusy ? 'Asking the server...' : 'The server did not answer. Close this window and try again in a moment.') : '🔒 Connect your wallet first. ' + barTxt()) : srv() ? (TS ? 'PRACTICE RUN: the prize tower opens soon. Nothing is taken and nothing is won.' : tsBusy ? 'Asking the server...' : 'PRACTICE RUN: the server did not answer, so nothing is taken and nothing is won.') : 'PRACTICE RUN: connect a wallet to climb for MAGIC FIRE. Nothing is taken and nothing is won.'}${best ? ' · YOUR BEST: FLOOR ' + best : ''}</div>`);
      const own = Object.keys(S.owned).filter((k) => HEROES[k]).sort((a, b) => 'RELM'.indexOf(HEROES[b].rar) - 'RELM'.indexOf(HEROES[a].rar)); if (!pick || !S.owned[pick]) pick = own[0];
      const d = HEROES[pick], st = SAME, r = RAR[d.rar];
      B.innerHTML = `<div class="mt ol">ENDLESS TOWER</div>
        <div class="twPk"><div class="twSel"><div class="twShow">${live(pick, 84, 100, 40, 96, 'big')}</div><div class="n ol">${look() ? LOOK.el(d.elem) : ''} ${d.name}</div><div class="r ol" style="color:${r.c}">${r.n} · ${d.title}</div>
          <div class="sg"><div class="s ol"><span>HP</span><b>${fmt(st.hp)}</b></div><div class="s ol"><span>ATK</span><b>${fmt(st.atk)}</b></div><div class="s w ol"><span>SKILL</span><b style="color:${d.skill.c || '#ffd84a'}">${d.skill.n.replace(/!$/, '')}</b></div><div class="s w ol"><span>${d.melee ? 'CLOSE RANGE' : 'LONG RANGE'}</span><b>SAME STATS</b></div></div></div>
        <div class="twList" id="twHs"></div></div><div class="twNote ol" style="color:#7dff8a">EVERY HERO HAS THE SAME HP AND ATTACK. LEVELS AND ITEMS DO NOT COUNT HERE.</div>
        ${entry()}
        <button class="btn sbtn ol" id="twGo" style="background:${bar && srv() ? '#3d86e8' : '#3fbf5a'}"${go || bar && srv() ? '' : ' disabled'}>${bar && srv() ? 'DEPOSIT' : busy ? 'OPENING...' : prize() ? kept ? '▶ CLIMB · ' + (price() ? 'PAID' : 'FREE') : '▶ CLIMB · ' + (price() ? fmt(TOWER.cost) : 'FREE') : '▶ CLIMB'}</button>${window.TowerBoard ? TowerBoard.BTN : ''}<button class="btn sbtn ol" id="twLeave" style="background:#c2304e">LEAVE</button>
        <div class="twKeys ol">LEFT CLICK: ATTACK (HOLD FOR THE COMBO) · RIGHT CLICK: DASH · S: SKILL · A D: WALK · SPACE: JUMP, AGAIN IN THE AIR · SHIFT: RUN · ↓ + SPACE: DROP · 1 2 3: POTIONS${window.Potions ? ' (YOU HAVE ' + POTK.map((k) => Potions.count(k)).join(' · ') + ')' : ''} · ESC: PAUSE<br><span style="color:#8ae6ff">KNOCKED OUT? 1 SHARD REVIVES YOU ON THE SAME FLOOR, UP TO ${C.revives} TIMES A CLIMB</span></div>`;
      const hs = $('twHs'); for (const k of own) { const b = document.createElement('div'); b.className = 'twH ol' + (k === pick ? ' on' : ''); b.style.setProperty('--rc', RAR[HEROES[k].rar].c);
        const c = document.createElement('canvas'); c.width = c.height = 32; if (look()) LOOK.portrait(k, c); b.append(c); b.insertAdjacentHTML('beforeend', `${HEROES[k].name}<small>${HEROES[k].melee ? 'CLOSE' : 'LONG'} RANGE</small>`);
        b.onclick = () => { pick = k; sfx('tap'); hudCard(k); modal('pick'); }; hs.append(b); }
      $('twGo').onclick = () => { if (bar && srv()) { sfx('tap'); return toDeposit(); } if (!pick || !go) return; if (P) return climb(pick); sfx('up'); hudCard(pick); start(pick); }; $('twLeave').onclick = close; if ($('twRk')) { TowerBoard.build(); $('twRk').onclick = () => { sfx('tap'); TowerBoard.open(); }; }
    } else if (w === 'bless') {
      const boss = afterBoss();
      // one card: what it is, the number it gives (and what you have now), and what is missing for the bonus of its path
      const card = (b, i) => { const l = has(b.k), g = gain(b), n = l + g, [v, d] = SHORT[b.k], P = b.p && PATH[b.p], W = b.p && WAKE[b.p], was = b.p ? pathOf(b.p) : 0, now = Math.min(WAKE.need, was + g), more = WAKE.need - now, on = b.p && awake(b.p), get = b.p && !on && !more;
        return `<button class="twBc ol${get ? ' get' : ''}" data-i="${i}" style="--bc:${b.c}"><kbd>${i + 1}</kbd><i class="lv${l ? '' : ' new'}">${n >= b.max && b.max > 1 ? 'MAX' : l ? 'LV ' + n : 'NEW'}</i>
          <span class="hd"><img src="sprites/ui/${b.i}.png" alt=""><b>${b.n}</b></span><span class="v">${l ? '<s>' + v(l) + '</s><q>▸</q>' : ''}${v(n)}</span><small>${d}</small>
          <span class="pt">${!b.p ? '<em>GOOD FOR EVERY HERO</em>' : `<span><b>${P.n}</b>${Array.from({ length: WAKE.need }, (_, q) => `<u class="${q < was ? 'f' : q < now ? 'f a' : ''}"></u>`).join('')}</span><em>${on ? 'BONUS IS ON' : get ? 'BONUS: ' + W.n + '!' : more + ' MORE FOR A BONUS'}</em>${get ? `<small>${W.t}</small>` : ''}`}</span></button>`; };
      B.innerHTML = `<div class="mt ol">${boss ? 'BOSS BLESSING' : 'CHOOSE A BLESSING'}</div><div class="twLine ol" style="text-align:center">${boss ? 'PICK ONE · THE BOSS GIVES TWO LEVELS AT ONCE' : 'PICK ONE · YOU KEEP IT UNTIL THIS CLIMB ENDS'}</div>
        <div class="twBl">${R.blessing.map(card).join('')}</div>
        <button class="btn sbtn ol" id="twRr" style="width:auto;padding:0 18px;white-space:nowrap;background:${R.rerolls ? '#6a4ad0' : '#4a4460'}"${R.rerolls ? '' : ' disabled'}>${R.rerolls ? '↻ SHOW OTHERS · ' + R.rerolls + ' LEFT' : 'NO MORE SWAPS'}</button>
        ${BLESS.some((b) => has(b.k)) ? '<div class="twHave ol' + (BLESS.filter((b) => has(b.k)).length > 5 ? ' many' : '') + '"><b>YOU HAVE</b>' + blessRow() + '</div>' : ''}
        <div class="twLine ol" style="text-align:center;font-size:12px">${R.run ? 'WON SO FAR' : 'PRACTICE · A REAL CLIMB PAYS'} ${fmt(won(R.floor))} ⚡ · ${nextPay(R.floor)}</div>`;
      $('twRr').onclick = reroll;
      const t0 = performance.now(); B.querySelectorAll('.twBc').forEach((b) => { b.onclick = () => { if (performance.now() - t0 > 350) take(+b.dataset.i); }; });   // a click meant for the fight does not choose
    } else if (w === 'revive') {
      const n = C.revives - R.revived, got = R.floor - 1, free = freeRev(), wait = !!R.revBusy;
      B.innerHTML = `<div class="mt ol">KNOCKED OUT</div><div class="twEnd">${live(R.hero.k, 84, 100, 40, 96)}<div class="twMed ol"><b>${R.floor}</b><small>FLOOR</small></div><div>
        <div class="twBig ol" style="margin:0">STAND UP AGAIN?</div><div class="twRv">${Array.from({ length: C.revives }, (_, i) => `<img src="sprites/shard.png" alt="" class="${i < n ? '' : 'off'}">`).join('')}<span class="ol">${n} OF ${C.revives} LEFT</span></div>
        <div class="twLine ol">SAME FLOOR · ${Math.round(C.revHp * 100)}% HP · BLESSINGS STAY</div><div class="twLine ol" style="color:#8ae6ff">${free ? 'PRACTICE: IT COSTS NOTHING' : 'YOU HAVE ' + S.shard + (S.shard === 1 ? ' SHARD' : ' SHARDS')}</div>
        <div class="twLine ol" style="color:#ffd84a">${R.run ? 'WON SO FAR' : 'PRACTICE. A REAL CLIMB HAS WON'}: ${fmt(won(got))} ⚡</div></div></div>${blessRow()}
        <button class="btn sbtn ol" id="twRev" style="background:#3d86e8;width:auto;padding:0 20px;white-space:nowrap"${wait ? ' disabled' : ''}>${wait ? 'ONE MOMENT...' : 'REVIVE' + (free ? '' : ' · 1 <img src="sprites/shard.png" alt="SHARD" style="height:26px;vertical-align:-6px;image-rendering:pixelated">')}</button><button class="btn sbtn ol" id="twStop" style="background:#c2304e;width:auto;padding:0 20px;white-space:nowrap"${wait ? ' disabled' : ''}>END THE CLIMB</button>`;
      const t0 = performance.now(), safe = (fn) => () => { if (performance.now() - t0 > 500) fn(); };   // a click meant for the fight spends nothing
      $('twRev').onclick = safe(revive); $('twStop').onclick = safe(() => { sfx('tap'); endClimb(); });
    } else if (w === 'menu') {
      B.innerHTML = `<div class="mt ol">PAUSED</div>${R.ev ? '<div class="twLine ol" style="margin-top:10px">THE CLOCK KEEPS RUNNING</div>' : `<div class="twMed ol" style="margin:0 auto 4px"><b>${R.floor}</b><small>FLOOR</small></div><div class="twLine ol">${R.kills} MONSTERS · BEST FLOOR ${Math.max(best, R.floor - 1)}</div>${pathRow()}${blessRow()}`}<div style="height:12px"></div>
        <button class="btn sbtn ol" id="twRes" style="background:#3fbf5a">▶ GO ON</button><button class="btn sbtn ol" id="twQuit" style="background:#c2304e">GIVE UP</button>`;
      $('twRes').onclick = () => { R.paused = false; modal(null); last = performance.now(); sfx('tap'); }; $('twQuit').onclick = () => { R.paused = false; modal(null); R.quit = true; if (R.hero.dead && R.ev) return R.ev.ko(); R.hero.inv = 0; R.hero.dodge = 0; hurtHero(R.hero.hp * 9 + 1, R.hero.x + 1); };
    } else {
      const got = R.floor - 1, m = Math.floor(R.t / 60), s = Math.floor(R.t % 60), nb = got > R.best0 && got > 0, E = R.end;
      const won = () => { if (!R.run) return ''; if (!E || E.wait) return '<div class="twWon ol" style="padding:6px 10px"><div class="twLine">COUNTING YOUR PRIZE...</div></div>';
        if (E.err) return '<div class="twWon ol" style="padding:6px 10px"><div class="twLine" style="color:#ffb0b8">☁️ The server did not answer. Every floor it was told about is paid within 20 minutes.</div></div>';
        if (E.no) return '<div class="twWon ol" style="padding:6px 10px"><div class="twLine" style="color:#ffb0b8">This run was closed on the server (another run was opened).</div></div>';
        const it = (E.items || []).map((i) => { const d = window.ItemData && ItemData.BY[i.k]; return d ? d.n : 'an item'; });
        return `<div class="twWon ol">${E.pay > 0 ? '<i class="twHoard"></i>' : ''}<div><div class="twPay">+${fmt(E.pay)} ⚡ <small>MAGIC FIRE</small></div>
          <div class="twLine">${E.pay > 0 ? 'WITHDRAWABLE AFTER 00:00 UTC · YOURS TO SPEND NOW' : E.floor > 0 ? 'YOUR LIMIT FOR TODAY IS REACHED' : 'CLEAR A FLOOR TO WIN MAGIC FIRE'}</div>
          ${E.pay > 0 && E.pay < E.full ? '<div class="twLine" style="color:#ffd84a">YOUR LIMIT FOR TODAY IS REACHED' + '</div>' : ''}
          ${E.floor < got ? '<div class="twLine" style="color:#ffb0b8">THE SERVER COUNTED ' + E.floor + ' FLOORS</div>' : ''}
          ${it.length ? '<div class="twLine" style="color:#7dff8a">+ ' + it.join(', ') + ' (IN YOUR BAG)</div>' : ''}</div></div>`; };
      B.innerHTML = `<div class="mt ol">THE CLIMB IS OVER</div><div class="twEnd">${live(R.hero.k, 84, 100, 40, 96, '', nb ? Date.now() + 864e5 : 0)}<div class="twMed ol"><b style="${got > 99 ? 'font-size:22px' : ''}">${got}</b><small>FLOOR${got === 1 ? '' : 'S'} CLEARED</small></div><div>
        <div class="twLine ol">${R.kills} MONSTERS · ${R.bosses} BOSS${R.bosses === 1 ? '' : 'ES'} · ${R.flawless} FLAWLESS${R.revived ? ' · ' + R.revived + (R.revived > 1 ? ' REVIVES' : ' REVIVE') : ''} · ${m}:${String(s).padStart(2, '0')}</div>
        <div class="twLine ol" style="color:${nb ? '#7dff8a' : '#c8c0f0'}"><i class="twFl"></i>${nb ? 'A NEW BEST!' : 'YOUR BEST: FLOOR ' + best}</div>${won()}</div></div>${blessRow()}
        <button class="btn sbtn ol" id="twAgain" style="background:#3fbf5a">↻ AGAIN</button><button class="btn sbtn ol" id="twOut" style="background:#c2304e">LEAVE</button>`;
      $('twAgain').onclick = () => { sfx('tap'); R = null; modal('pick'); if (srv()) tsLoad(); }; $('twOut').onclick = close;
    }
    if (look()) LOOK.alive();
  }
  function open(win) {   // win: a window of an event instead of the tower's own
    // the torches are baked while the hero is chosen, not on the way up
    build(); if (typeof loadBig === 'function') loadBig(); if (!IMG['t-bg-rice']) for (const [n, f] of [['t-bg-rice', 'e-hall'], ['t-tile-rice', 'e-tile']]) IMG[n] = Object.assign(new Image(), { src: 'look/event-art/' + f + '.png' });   // the RICE HALL is the Emperor's own palace
    fxLoad().then(() => HALLS.forEach((h, i) => setTimeout(() => { if (on) torchStrip(h.torch); }, 150 + i * 120))); on = true; wasPaused = S.paused; S.paused = true; $('tw').classList.add('show'); R = null; hudFloor(); padPlace();
    g.imageSmoothingEnabled = false; g.fillStyle = '#120a24'; g.fillRect(0, 0, VW, VH); if (ok(IMG['t-bg'])) g.drawImage(IMG['t-bg'], 0, 0);
    const own = Object.keys(S.owned).filter((k) => HEROES[k]); hudCard(pick && S.owned[pick] ? pick : own[0]);
    if (typeof win === 'function') modal(win); else { modal('pick'); tsLoad(); } cancelAnimationFrame(raf); raf = requestAnimationFrame((t) => { last = t; loop(t); });
  }
  function close() { on = false; cancelAnimationFrame(raf); R = null; FX.live = []; $('tw').classList.remove('show'); modal(null); S.paused = wasPaused; for (const k in keys) keys[k] = false; sfx('tap');
    if (adNext) { const f = adNext; adNext = null; setTimeout(f, 700); } }   // climbed from the ad: the next ad (Premium Pass) comes after
  // the ad: the first time the game opens on a day it pops up before the Premium Pass one (premPromo in index.html). CLIMB NOW opens the tower,
  // LATER and ✕ go on to the next ad. Art: the moonlit window with the player's strongest hero, the slate tablets and the treasure (tools/tower-ui-art.mjs)
  let adNext = null;
  function ad(next = () => {}) {
    build(); const own = Object.keys(S.owned).filter((k) => HEROES[k]); if (!own.length) return next();
    const k = own.sort((a, b) => heroStats(b).atk - heroStats(a).atk)[0]; let m = $('twAd');
    if (!m) { document.head.insertAdjacentHTML('beforeend', `<style>
#twAd .mbox{width:820px;min-height:0;zoom:.8;padding:4px 18px 16px;border-image:url(${TA}u-panel.png) 14/28px round;background:linear-gradient(#0000 50%,#06030f99),#160e2c url(${TA}u-wall.png) 0 0/80px 80px border-box;image-rendering:pixelated}
#twAd .mt{height:60px;line-height:36px;padding:14px 10px 0;border-width:0 76px;border-image:url(${TA}u-title.png) 0 38 fill/0 76px round;margin:-2px auto 6px;width:fit-content}
.twAdNew{position:absolute;left:22px;top:22px;padding:2px 8px;background:#e0354f;color:#fff;box-shadow:0 0 0 2px #0e0716;font-size:16px;line-height:22px;animation:ppb .6s steps(2) infinite;rotate:-8deg}
.twAdR{display:flex;gap:16px;align-items:center;text-align:left}.twAdS{position:relative;flex:none;width:248px;height:200px;background:url(${TA}u-show.png) 0 0/248px 200px;box-shadow:0 0 0 2px #0e0716}
.twAdS .lkLive{position:absolute;left:40px;top:-4px;width:168px;height:200px;image-rendering:pixelated}.twAdT{flex:1;min-width:0}
.twAdT h3{margin:0 0 4px;color:#ffe08a;font-size:20px;line-height:28px;font-weight:normal}.twAdT>p{margin:0 0 8px;color:#c8c0f0;font-size:13px;line-height:20px}
.twAdG{display:grid;grid-template-columns:1fr 1fr;gap:6px}.twAdG>div{display:flex;align-items:center;gap:6px;border:8px solid transparent;border-image:url(${TA}u-tab.png) 8 fill/16px;padding:0 2px;min-height:40px}
.twAdG b{display:block;color:#ffe08a;font-size:14px;line-height:18px;font-weight:normal;white-space:nowrap}.twAdG small{display:block;color:#c8c0f0;font-size:10px;line-height:14px;white-space:nowrap}
.twAdG .twIc{width:32px;height:32px;background-size:128px 32px}.twAdG img.twIc{width:30px;height:30px;margin:1px}.twAdH{display:flex;align-items:center;justify-content:center;gap:10px;margin:10px 0 2px;color:#7dff8a;font-size:13px}
</style>`);
      document.getElementById('mSum').insertAdjacentHTML('beforebegin', '<div class="modal" id="twAd"><div class="mbox pnl"></div></div>'); m = $('twAd'); }
    const B = m.querySelector('.mbox');
    B.innerHTML = `<button class="btn x ol" data-x>✕</button><div class="twAdNew ol">NEW!</div><div class="mt ol">ENDLESS TOWER</div>
      <div class="twAdR"><div class="twAdS">${live(k, 84, 100, 40, 96)}</div><div class="twAdT">
        <h3 class="ol">HOW HIGH CAN ${HEROES[k].name} CLIMB?</h3><p class="ol">You move the hero yourself: jump, dash, combo and skill. Every floor you clear pays MAGIC FIRE you can withdraw.</p>
        <div class="twAdG">
          <div><img class="twIc" src="sprites/token/magicfire-icon.png" alt=""><p style="margin:0"><b>UP TO ${kfmt(TOWER.cap)}</b><small>A DAY, WITHDRAWABLE</small></p></div>
          <div><i class="twIc ch"></i><p style="margin:0"><b>BOSSES PAY MOST</b><small>EVERY 5 FLOORS · ITEMS 0.3%</small></p></div>
          <div><img class="twIc" src="sprites/token/magicfire-icon.png" alt=""><p style="margin:0"><b>${fmt(TOWER.cost)}</b><small>A CLIMB · 5 A DAY</small></p></div>
          <div><i class="twIc"></i><p style="margin:0"><b>UP TO 3 REVIVES</b><small>A CLIMB · 1 SHARD EACH</small></p></div>
        </div></div></div>
      <div class="twAdH ol"><i class="twHoard"></i>NEEDS 100,000 $MAGIC DEPOSITED, OR A PASS OR PACK</div>
      <button class="btn sbtn ol" id="twAdGo" style="background:#3fbf5a">▶ CLIMB NOW</button><button class="btn sbtn ol" id="twAdNo" style="background:#c2304e">LATER</button>`;
    const later = () => { m.classList.remove('show'); sfx('tap'); setTimeout(next, 400); };
    B.querySelector('[data-x]').onclick = later; $('twAdNo').onclick = later;
    $('twAdGo').onclick = () => { m.classList.remove('show'); adNext = next; open(); };
    m.classList.add('show'); sfx('up'); if (look()) LOOK.alive(); }

  // keys: taken before the main game sees them while the tower is open
  const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'down', KeyS: 'skill', ShiftLeft: 'run', ShiftRight: 'run', KeyJ: 'attack', KeyZ: 'attack', KeyK: 'skill', KeyX: 'skill' };
  addEventListener('keydown', (e) => { if (!on) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); if (R && !R.over && !R.blessing) { if (R.paused) { R.paused = false; modal(null); last = performance.now(); } else { R.paused = true; modal('menu'); } } return; }
    if (e.code === 'KeyR' && R && R.blessing) { e.preventDefault(); if (!e.repeat) reroll(); return; }
    const pi = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code]; if (pi !== undefined) { e.preventDefault(); if (!e.repeat && R) { if (R.blessing) take(pi); else if (!R.paused) drink(pi); } return; }
    const k = MAP[e.code]; if (!k || !R || R.paused) return; e.preventDefault(); if (!keys[k]) tap[k] = true; keys[k] = true; }, true);
  addEventListener('keyup', (e) => { if (!on) return; e.stopImmediatePropagation(); const k = MAP[e.code]; if (k) keys[k] = false; }, true);
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  const kit = { VW, VH, RW, GY, FX, FXN, HALLS, IMG, img, ok, fx, num, puff, sparks, later, mob, move, floorUnder, shadow, bar, word, nword, flat, tintOf: (c, k) => tintOf(c, k), hurtHero, hurtMob, start, modal, offer, hudCard, hudFloor, live, keys, get g() { return g; } };   // what an event builds with
  window.Tower = { kit, open, close, get run() { return R; }, get best() { return best; }, get on() { return on; }, ad };   // on: the main game stops drawing its battle under the tower (tick in index.html)
})();
// GAMES opens the tower (index.html keeps "COMING SOON" otherwise). On this PC always; on the website only for developer wallets,
// The tower lives in the ARENA tile (since 2026-12-22; GAMES stays COMING SOON): a click there asks ARENA or ENDLESS TOWER.
// Everyone gets the question. The Arena choice shows the hero count while there are fewer than 4 (arena.js puts it on the tile)
// open to everyone since 2026-12-22 (private.tower_cfg.live = true); signed out it is a practice climb. TA and LA: this runs outside the tower's own closure
(() => { if (!document.getElementById('arenaB')) return; const TA = 'look/tower-art/', LA = 'look/art/';
  document.head.insertAdjacentHTML('beforeend', `<style>
#twC .mbox{width:600px;min-height:0;padding:4px 16px 16px;border-image:url(${TA}u-panel.png) 14/28px round;background:linear-gradient(#0000 50%,#06030f99),#160e2c url(${TA}u-wall.png) 0 0/80px 80px border-box;image-rendering:pixelated}
#twC .mt{height:60px;line-height:36px;padding:14px 10px 0;border-width:0 76px;border-image:url(${TA}u-title.png) 0 38 fill/0 76px round;margin:-2px auto 10px;width:fit-content}
.twCh{display:flex;gap:14px}.twCh>div{flex:1;cursor:pointer;border:8px solid transparent;border-image:url(${TA}u-tab.png) 8 fill/16px;padding:8px 6px 10px;text-align:center;transition:filter .1s}
.twCh>div:hover{filter:brightness(1.18)}.twCh>div:active{transform:translateY(2px)}.twCh i{display:block;margin:0 auto 8px;image-rendering:pixelated}
.twCh .a i{width:120px;height:110px;background:url(${LA}h-arena.png) 0 0/240px 110px}.twCh .t i{width:136px;height:110px;background:url(${TA}u-show.png) 0 0/136px 110px}
.twCh b{display:block;color:#ffe08a;font-size:18px;line-height:26px;font-weight:normal}.twCh small{display:block;color:#c8c0f0;font-size:11px;line-height:16px}
#twC .mbox{zoom:.85}.twCh em{display:none;font-style:normal;color:#ff8a9a;font-size:12px;line-height:18px;margin-top:4px}.twCh .lk em{display:block}
.twCh .a.lk i{background-position:-120px 0}
.twCh .lk b{color:#a9a0cc}.twCh p{margin:0}
/* the tower in the middle, lit up, since the big update of 2027-01-01; THE EMPEROR'S TRIAL goes to its right, small and grey, once it is over (.rcE, rice-event.js) */
#twC.twF .mbox{width:680px}#twC.twF.rc3 .mbox{width:950px}#twC.twF .twCh{align-items:center;gap:10px}#twC.twF .twCh>.a,#twC.twF .twCh>.rcE{order:1;box-sizing:border-box;height:232px;margin-top:6px}#twC.twF .twCh>.rcE{order:3}
#twC.twF .twCh>.t.t{order:2;flex:0 0 360px;height:356px;margin:-26px -10px 12px;padding:0;border:0;border-image:none;box-sizing:border-box;position:relative;transition:none}
#twC.twF .twCh>.t::before{content:'';position:absolute;left:26px;right:26px;top:50px;bottom:6px;box-shadow:0 0 34px 10px #a66bff,0 0 90px 26px #3d6cffb0;animation:twLit 1s ease-in-out infinite alternate;pointer-events:none}
#twC.twF .twCh>.t i{position:absolute;left:0;top:0;width:360px;height:356px;margin:0;background:url(${TA}c-tower.png) 0 0/8640px 356px;animation:twCard 2s steps(24) infinite}
#twC.twF .twCh>.t p{position:absolute;left:32px;right:32px;top:252px;height:90px;display:flex;flex-direction:column;justify-content:center}
#twC.twF .t b{font-size:22px;line-height:28px;color:#ffe9a0;white-space:nowrap}#twC.twF .t small{color:#dccfff;font-size:12px;line-height:17px}
#twC .twCh>.rcE{padding:0 6px 6px;display:flex;flex-direction:column;justify-content:center}.twCh .rcE i{width:168px;height:168px;margin:-10px auto 2px;background:url(${TA}c-ended.png) 0 0/168px 168px}.twCh .rcE b{color:#b3abcc;white-space:nowrap;line-height:22px}.twCh .rcE small{color:#9088b4}
@keyframes twCard{to{background-position:-8640px 0}}@keyframes twLit{from{opacity:.45}to{opacity:1}}
@media (prefers-reduced-motion:reduce){#twC.twF .twCh>.t i,#twC.twF .twCh>.t::before{animation:none}}
</style>`);
  const box = () => { let m = document.getElementById('twC'); if (m) return m;
    document.body.querySelector('#mSum')?.insertAdjacentHTML('beforebegin', `<div class="modal twF" id="twC"><div class="mbox pnl"><button class="btn x ol" data-x>✕</button><div class="mt ol">CHOOSE A BATTLE</div>
      <div class="twCh"><div class="a ol" data-g="arena"><i></i><b>ARENA</b><small>4 HEROES · PLAYERS' TEAMS<br>MEDALS AND FARM TIME</small><em></em></div>
      <div class="t ol" data-g="tower"><i></i><p><b>ENDLESS TOWER</b><small>1 HERO · A BOSS EVERY 5 FLOORS<br>WITHDRAWABLE MAGIC FIRE</small></p></div></div></div></div>`);
    m = document.getElementById('twC'); const shut = () => m.classList.remove('show');
    m.querySelector('[data-x]').onclick = () => { sfx('tap'); shut(); }; m.onclick = (e) => { if (e.target === m) shut(); };
    m.querySelector('[data-g=arena]').onclick = () => { shut(); LOOK.arena(); };
    m.querySelector('[data-g=tower]').onclick = () => { shut(); sfx('tap'); Tower.open(); };
    return m; };
  const ask = () => { sfx('tap'); const m = box(), a = m.querySelector('.a'), n = +($('arenaB').dataset.heroes ?? 4);
    a.classList.toggle('lk', n < 4); a.querySelector('em').textContent = '🔒 YOU HAVE ' + n + '/4 HEROES'; m.classList.add('show'); window.TowerUp?.card(m); };
  // caught on the way down from the page, before the tile's own handler (the tile may be rebuilt, so it is found by its id each time)
  const mine = (e) => e.target.closest && e.target.closest('#arenaB') && !e.target.closest('.fmI');
  document.addEventListener('click', (e) => { if (!mine(e)) return; e.stopPropagation(); e.preventDefault(); ask(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && mine(e)) { e.stopPropagation(); e.preventDefault(); ask(); } }, true);
})();
