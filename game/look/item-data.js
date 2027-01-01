// PIXELORIA — the 50 items heroes can wear: what they are and how strong they can be. Numbers only, no pictures and no page, so the game,
// the wiki and the tests all read the same list. supabase/items.sql holds the same table and rolls every real item:
// change both together, the server first.
//
// An item has a SLOT, a RARITY and a MAIN BONUS that never change. Every copy that comes out of a chest rolls how strong its main bonus is,
// and a random TRAIT on top: any bonus of the game, about half as strong as a main bonus. Two copies are almost never the same.
// Skill bonuses (fire, water, wind, light, dark) work only on a hero of that element. MAGIC FIRE and Shard luck count for the whole team.
(() => {
const SLOTS = { weapon: 'WEAPON', armor: 'ARMOR', boots: 'BOOTS', ring: 'RING', wing: 'WINGS', crown: 'CROWN' };
// C: crowns are rarer than every MYTHIC. chance = out of 1000 chests · lo, hi = what a player may ask for one in the market
const RAR = {
  R: { n: 'RARE', c: '#4ca8ff', chance: 714, lo: 1000, hi: 1e6, fair: 1e4 },
  E: { n: 'EPIC', c: '#c77dff', chance: 270, lo: 1000, hi: 4e6, fair: 6e4 },
  L: { n: 'LEGEND', c: '#ffd84a', chance: 8, lo: 1000, hi: 1e8, fair: 3e6 },
  M: { n: 'MYTHIC', c: '#ff4d6d', chance: 5, lo: 1000, hi: 2.5e8, fair: 8e6 },
  C: { n: 'CROWN', c: '#fff0a8', chance: 3, lo: 1000, hi: 5e8, fair: 2e7 },
};
// n = name · s = the short line on an item · d = what it does · v = the main bonus in %, lowest and highest, for R, E, L, M and C
const EL = { R: [2, 3], E: [4, 5], L: [6, 8], M: [9, 11], C: [12, 15] };
const STATS = {
  atk: { n: 'ATTACK', d: 'The hero hits harder, with normal hits and skills', v: { R: [1, 2], E: [3, 4], L: [5, 6], M: [7, 8], C: [10, 12] } },
  hp: { n: 'HEALTH', d: 'The hero has more HP', v: { R: [2, 3], E: [4, 5], L: [6, 8], M: [9, 11], C: [13, 16] } },
  speed: { n: 'ATTACK SPEED', d: 'The hero hits more often', v: { R: [1, 1], E: [2, 2], L: [3, 4], M: [5, 6], C: [7, 8] } },
  mana: { n: 'MANA', d: 'The skill is ready sooner', v: { R: [1, 2], E: [3, 4], L: [5, 6], M: [7, 9], C: [10, 12] } },
  heal: { n: 'HEALING', d: 'The hero gives and gets more healing', v: { R: [2, 3], E: [4, 6], L: [7, 9], M: [10, 12], C: [14, 17] } },
  token: { n: 'MAGIC FIRE', d: 'The whole team earns more MAGIC FIRE', v: { R: [1, 1], E: [2, 2], L: [3, 3], M: [4, 4], C: [5, 6] } },
  shard: { n: 'SHARD LUCK', d: 'Bosses drop Shards more often for the whole team', v: { R: [1, 1], E: [2, 2], L: [3, 4], M: [5, 6], C: [7, 9] } },
  fire: { n: 'FIRE SKILL', d: 'A fire hero does more damage with its skill', el: 1, v: EL },
  water: { n: 'WATER SKILL', d: 'A water hero does more damage with its skill', el: 1, v: EL },
  wind: { n: 'WIND SKILL', d: 'A wind hero does more damage with its skill', el: 1, v: EL },
  light: { n: 'LIGHT SKILL', d: 'A light hero does more damage with its skill', el: 1, v: EL },
  dark: { n: 'DARK SKILL', d: 'A dark hero does more damage with its skill', el: 1, v: EL },
  skill: { n: 'ALL SKILLS', d: 'Any hero does more damage with its skill', v: EL }, // only the MOON CROWN has it, it is never a trait
};
const TRAITS = ['atk', 'hp', 'speed', 'mana', 'heal', 'token', 'shard', 'fire', 'water', 'wind', 'light', 'dark'];
const traitsOf = (rar) => (rar === 'R' || rar === 'E' ? TRAITS.filter((t) => t !== 'token') : TRAITS); // RARE and EPIC never have MAGIC FIRE (since 2026-12-18)
// every item counts for half of the number it rolled (since 2026-12-18): v 6 = +3%. supabase/items.sql (item_luck, item_might) does the same
const POWER = .5, WEAK = { shard: .4 }; // SHARD LUCK is 60% weaker since 2027-01-01, its cap too. supabase/shard-nerf.sql does the same
const powerOf = (s) => POWER * (WEAK[s] || 1), pct = (v, u = 0, s = '') => { const r = WEAK[s] ? 100 : 10; return Math.round(v * powerOf(s) * (1 + UP.step * u) * r) / r; }; // u = how often it was upgraded
const CAP = 15, capOf = (s) => CAP * (WEAK[s] || 1); // MAGIC FIRE and Shard luck of the whole team together, in %
const CHEST = 100; // Medals for one Arena Chest,
const CHEST_T = 25000; // or this much MAGIC FIRE. 1, 5 or 10 at once
const BAG = 300; // the most items a player can hold when opening chests,
const BAG_UP = { step: 50, cost: [1e5, 2e5, 3e5, 4e5, 5e5] }; // and 50 more for every upgrade of the BACKPACK, paid once with MAGIC FIRE (supabase/backpack.sql has the same numbers)
const TRASH = .003; // the chance that an item thrown away leaves 1 or 2 Shards
const FEE = .10; // the market keeps 10%, like the Marketplace

// k: the order here is the order of the pictures in look/item-art/i-items.png
// UPGRADES. An item goes from +0 to +15 at the FORGE. One try burns 3 other items and 20,000 MAGIC FIRE.
// Every + makes both of its bonuses 10% stronger. Up to +5 it always works. From +6 to +10 it can fail and the item keeps its level.
// From +11 on a failed try BREAKS the item: it is gone. With 1 Shard as PROTECTION (shield) that try only fails; the Shard is used either way. supabase/forge.sql holds the same table and rolls on the server: change both together.
const UP = { max: 15, fee: 20000, need: 3, step: .1, glow: [5, 10, 15],
  ok: [100, 100, 100, 100, 100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50], // % that the try for +1, +2 ... +15 works
  breaks: 11, // from the try for this level on, a failed one breaks the item
  shield: 1, // Shards that protect the item for one try from "breaks" on (supabase/forge-shield.sql)
  epic: 6 }; // from the try for this level on, the 3 items must be EPIC or better. Before that RARE is fine too
// what the upgrades of a +n item cost on average (3 items at their fair price, the fee, and the failed tries): only for the suggested market price
const SPENT = [0, 5e4, 1e5, 1.5e5, 2e5, 2.5e5, 4.6e5, 6.8e5, 9.2e5, 1.17e6, 1.43e6, 2.33e6, 3.9e6, 6.8e6, 1.27e7, 2.58e7], LUCKY = [1.43, 2.2, 3.66, 6.66, 13.3];
const lvl = (it) => it?.u || 0, boost = (u = 0) => 1 + UP.step * u, chance = (to) => UP.ok[to - 1] ?? 0, risky = (to) => to >= UP.breaks, only = (it) => !!BY[it?.k]?.only; // only: one of a few in the whole game. It never comes out of a chest, and it can not be burned or thrown away. The FORGE can break it like every other item
const fuel = (it, to) => !BY[it.k].one && !only(it) && !lvl(it) && !it.h && !it.p && !it.w && (BY[it.k].rar !== 'R' || to < UP.epic), dear = (it) => 'LMC'.includes(BY[it.k].rar); // can this one be burned for a try for +to · dear: LEGEND or better, burned only when the player picks it
const fair = (it) => RAR[BY[it.k].rar].fair * (LUCKY[lvl(it) - 11] || 1) + SPENT[lvl(it)], most = (it) => RAR[BY[it.k].rar].hi + 3 * SPENT[lvl(it)];
// one try. Gives 'up', 'fail' or 'break'
const forge = (it, safe = false, r = Math.random) => { const to = lvl(it) + 1; return r() * 100 < chance(to) ? 'up' : risky(to, it) && !safe ? 'break' : 'fail'; };

const LIST = [
  // rings
  ['r-fire', 'RING OF FIRE', 'ring', 'R', 'fire', 'A small flame that never burns its owner.'],
  ['r-tide', 'TIDE RING', 'ring', 'R', 'water', 'Hold it to your ear and you hear the sea.'],
  ['r-breeze', 'BREEZE RING', 'ring', 'R', 'wind', 'Woven from a leaf that never touched the ground.'],
  ['r-sun', 'SUN RING', 'ring', 'E', 'light', 'Warm, even on the coldest night.'],
  ['r-shade', 'SHADE RING', 'ring', 'E', 'dark', 'It is always a little darker around it.'],
  ['r-coin', 'COIN RING', 'ring', 'R', 'shard', 'An old lucky coin on a copper band.'],
  ['r-shard', 'SHARD RING', 'ring', 'E', 'shard', 'A splinter of a Shard. It knows where others hide.'],
  ['r-clover', 'CLOVER RING', 'ring', 'R', 'heal', 'Four green leaves that close small wounds.'],
  ['r-snake', 'SNAKE RING', 'ring', 'L', 'speed', 'It bites its own tail and makes hands quick.'],
  ['r-eye', 'DRAGON EYE', 'ring', 'M', 'atk', 'It opens when a fight begins.'],
  // weapons
  ['w-wood', 'WOODEN SWORD', 'weapon', 'R', 'atk', 'Every master started with one of these.'],
  ['w-bow', 'HUNTER BOW', 'weapon', 'R', 'speed', 'Light, quiet and fast.'],
  ['w-axe', 'IRON AXE', 'weapon', 'R', 'atk', 'Made for wood. Good at everything else too.'],
  ['w-dagger', 'TWIN DAGGERS', 'weapon', 'E', 'speed', 'Two blades, twice the trouble.'],
  ['w-hammer', 'WAR HAMMER', 'weapon', 'E', 'atk', 'One hit is usually enough.'],
  ['w-katana', 'FLAME KATANA', 'weapon', 'L', 'fire', 'The smith forgot to cool it down. It never did.'],
  ['w-spear', 'FROST SPEAR', 'weapon', 'L', 'water', 'A spike of ice that does not melt.'],
  ['w-fan', 'STORM FAN', 'weapon', 'E', 'wind', 'One wave starts a storm.'],
  ['w-staff', 'STAR STAFF', 'weapon', 'E', 'mana', 'A fallen star, tied to a branch.'],
  ['w-scepter', 'SUN SCEPTER', 'weapon', 'L', 'light', 'It shines on those who are right.'],
  ['w-scythe', 'SOUL SCYTHE', 'weapon', 'L', 'dark', 'It cuts shadows first.'],
  ['w-dragon', 'DRAGON BLADE', 'weapon', 'M', 'atk', 'Cut from a dragon tooth. It is still angry.'],
  // wings
  ['g-leaf', 'LEAF WINGS', 'wing', 'R', 'speed', 'Two big leaves and a lot of hope.'],
  ['g-paper', 'PAPER WINGS', 'wing', 'R', 'mana', 'Folded from pages of an old spell book.'],
  ['g-fly', 'DRAGONFLY WINGS', 'wing', 'R', 'wind', 'They hum when the wind turns.'],
  ['g-crow', 'CROW WINGS', 'wing', 'E', 'dark', 'Black feathers from the Crimson Castle.'],
  ['g-butter', 'BUTTERFLY WINGS', 'wing', 'E', 'heal', 'Their dust makes you feel better.'],
  ['g-ice', 'ICE WINGS', 'wing', 'L', 'mana', 'Clear and cold. They keep your head cool.'],
  ['g-angel', 'ANGEL WINGS', 'wing', 'L', 'heal', 'White feathers that look after everyone.'],
  ['g-phoenix', 'PHOENIX WINGS', 'wing', 'M', 'fire', 'They burn, fall to ash and grow back.'],
  // armor
  ['a-robe', 'TRAVEL ROBE', 'armor', 'R', 'mana', 'Full of pockets, and every pocket has a charm.'],
  ['a-vest', 'LEATHER VEST', 'armor', 'R', 'hp', 'Old, patched and still strong.'],
  ['a-chain', 'CHAIN MAIL', 'armor', 'R', 'hp', 'A thousand small rings.'],
  ['a-turtle', 'TURTLE SHELL', 'armor', 'E', 'hp', 'Its first owner lived 300 years.'],
  ['a-monk', 'MONK ROBE', 'armor', 'E', 'heal', 'Breathe in. Breathe out.'],
  ['a-coat', 'MERCHANT COAT', 'armor', 'E', 'shard', 'It smells of coins.'],
  ['a-samurai', 'SAMURAI ARMOR', 'armor', 'L', 'hp', 'Worn by the last guard of the mountain.'],
  ['a-crystal', 'CRYSTAL ARMOR', 'armor', 'L', 'shard', 'It rings softly when a Shard is near.'],
  ['a-dragon', 'DRAGON SCALES', 'armor', 'M', 'hp', 'Nothing has ever gone through them.'],
  // boots
  ['b-straw', 'STRAW SANDALS', 'boots', 'R', 'speed', 'Simple shoes for long roads.'],
  ['b-leather', 'LEATHER BOOTS', 'boots', 'R', 'hp', 'They have walked everywhere.'],
  ['b-rain', 'RAIN BOOTS', 'boots', 'R', 'water', 'Puddles are the best part of a fight.'],
  ['b-geta', 'LUCKY GETA', 'boots', 'R', 'shard', 'Clack, clack. Good luck with every step.'],
  ['b-spike', 'SPIKED BOOTS', 'boots', 'E', 'atk', 'Do not let them step on you.'],
  ['b-wind', 'WIND RUNNERS', 'boots', 'E', 'speed', 'Small wings that beat when you run.'],
  ['b-thunder', 'THUNDER BOOTS', 'boots', 'L', 'speed', 'First the flash, then the kick.'],
  ['b-star', 'STAR WALKERS', 'boots', 'M', 'mana', 'Their owner once walked across the sky.'],
  // crowns
  ['c-sun', 'SUN CROWN', 'crown', 'C', 'atk', 'Who wears it does not lose easily.'],
  ['c-moon', 'MOON CROWN', 'crown', 'C', 'skill', 'Every spell bows to it.'],
  ['c-dragon', 'DRAGON CROWN', 'crown', 'C', 'token', 'A whole dragon hoard, melted into one crown.'],
  ['c-beanie', 'NEON BEANIE', 'crown', 'C', 'mana', 'Knitted at night. Only three were ever made.', 3], // the prize for the top 3 of the ENDLESS TOWER, see look/tower-board.js
].map(([k, n, slot, rar, stat, d, only = 0]) => ({ k, n, slot, rar, stat, d, only }));
const BY = {}; LIST.forEach((q, i) => { q.i = i; BY[q.k] = q; });
// THE RICE CROWN: there is only one, the first prize of THE RICE EMPEROR'S TRIAL. It is not in LIST, so no chest can open it and no page counts it.
// v 6 = ATTACK +3%, no trait (tv 0), and 5 free climbs of the ENDLESS TOWER a day while the player has it, worn or not (supabase/rice-prizes.sql)
BY['c-rice'] = { k: 'c-rice', n: 'RICE CROWN', slot: 'crown', rar: 'C', stat: 'atk', d: 'It fell off the Emperor. There is only one.', i: LIST.length, one: { v: 6, climbs: 5 } };

const mainRange = (q) => q.one ? [q.one.v, q.one.v] : STATS[q.stat].v[q.rar];
const traitRange = (rar, t) => STATS[t].v[rar].map((v) => Math.ceil(v / 2)); // a trait is about half a main bonus
const roll = ([a, b], r) => a + Math.floor(r() * (b - a + 1));
// one item out of a chest: { k, v: main bonus, t: trait, tv: trait bonus }
function open(r = Math.random) {
  let x = r() * 1000, rar = 'R'; for (const q of ['C', 'M', 'L', 'E', 'R']) { if (x < RAR[q].chance) { rar = q; break; } x -= RAR[q].chance; }
  const pool = LIST.filter((q) => q.rar === rar && !q.only), q = pool[Math.floor(r() * pool.length)], T = traitsOf(rar), t = T[Math.floor(r() * T.length)];
  return { k: q.k, v: roll(mainRange(q), r), t, tv: roll(traitRange(rar, t), r) };
}
// how good a copy is for its rarity: 50 the lowest rolls, 100 the highest
function quality(it) { const q = BY[it.k]; if (q.one) return 100; const a = mainRange(q), b = traitRange(q.rar, it.t), f = (v, [x, y]) => (y > x ? (v - x) / (y - x) : 1); return 50 + Math.round((f(it.v, a) * 2 + f(it.tv, b)) / 3 * 50); }
// the bonuses a hero gets from the items it wears, in %. el = the hero's element
function bonuses(items, el) {
  const o = { atk: 0, hp: 0, speed: 0, mana: 0, heal: 0, token: 0, shard: 0, skill: 0 };
  for (const it of items) for (const [s, v] of [[BY[it.k]?.stat, it.v], [it.t, it.tv]]) { const w = v * powerOf(s) * boost(it.u); if (s in o) o[s] += w; else if (s === el) o.skill += w; }
  return o;
}
// S, A, B or C: how good a copy is, in one letter
const grade = (it) => { const q = quality(it); return q > 95 ? 'S' : q >= 85 ? 'A' : q >= 72 ? 'B' : 'C'; };
globalThis.ItemData = { UP, lvl, boost, chance, risky, only, fuel, dear, fair, most, forge, grade, POWER, pct, capOf, traitsOf, SLOTS, RAR, STATS, TRAITS, CAP, CHEST, CHEST_T, BAG, BAG_UP, TRASH, FEE, LIST, BY, mainRange, traitRange, open, quality, bonuses };
})();
