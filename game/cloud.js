/* PIXELORIA cloud: Solana wallet sign-in and cloud saves on Supabase.
   Used by the website (PLAY signs in) and by the game (loads and saves progress).
   The project URL and publishable key are meant to be public: a signed-in player can only read their own
   save, and every write goes through save_game(), which checks it on the server (supabase/anticheat.sql).
   Signing in asks the wallet to sign a short message. It is not a transaction and costs nothing. */
(() => {
  const URL = 'https://fyjflglhddscovyvonpc.supabase.co';
  const KEY = 'sb_publishable_nHhMX7fecVflbBw25AxnSQ_bqc5NAfJ';
  const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
  const STATEMENT = 'Sign in to PIXELORIA. This only proves you own this wallet: no transaction, no fee.';
  const AUTH_KEY = 'sb-fyjflglhddscovyvonpc-auth-token';   // where supabase-js keeps the session

  let client = null;
  const ready = () => client || (client = import(LIB).then(({ createClient }) =>
    createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })));

  // a quick, offline check: is there a saved session in this browser at all?
  const hasSession = () => { try { return !!localStorage.getItem(AUTH_KEY); } catch (e) { return false; } };

  async function user() {
    const sb = await ready();
    const { data } = await sb.auth.getSession();
    return data.session ? data.session.user : null;
  }

  // Wallets that announce themselves with the Wallet Standard instead of a window object of their own (MetaMask does
  // this for Solana). They answer 'app-ready', or register later with 'register-wallet'; either way the page hears 'pxwallets'.
  const std = [];
  const register = (...ws) => { for (const w of ws) if (w && w.features && !std.includes(w)) std.push(w); window.dispatchEvent(new Event('pxwallets')); return () => {}; };
  window.addEventListener('wallet-standard:register-wallet', e => { try { e.detail({ register }); } catch (err) {} });
  window.dispatchEvent(new CustomEvent('wallet-standard:app-ready', { detail: { register } }));

  // one of those by name, as a provider signIn() below can use, or null. Made fresh each time, so it always asks for the current account
  function standardWallet(name) {
    const w = std.find(x => x.name === name && x.features['standard:connect'] && x.features['solana:signMessage'] && (x.chains || []).some(c => c.startsWith('solana:')));
    if (!w) return null;
    let account = null;
    return {
      publicKey: null,
      async connect() {
        const { accounts } = await w.features['standard:connect'].connect();
        account = (accounts || []).find(a => (a.chains || []).some(c => c.startsWith('solana:')));
        if (!account) throw new Error('no Solana account was shared');
        const address = account.address;
        this.publicKey = { toBase58: () => address, toString: () => address };
      },
      async signMessage(message) {
        const [out] = await w.features['solana:signMessage'].signMessage({ account, message });
        return Uint8Array.from(out.signature);
      },
    };
  }

  // provider: window.phantom.solana, window.solflare or standardWallet('MetaMask')
  async function signIn(provider) {
    const sb = await ready();
    if (!provider.publicKey) await provider.connect();
    const { data, error } = await sb.auth.signInWithWeb3({ chain: 'solana', statement: STATEMENT, wallet: provider });
    if (error) throw error;
    const address = String(provider.publicKey || '');
    return { user: data.user, address };
  }

  async function signOut() { const sb = await ready(); await sb.auth.signOut(); }

  // the player's cloud save, or null
  async function load() {
    const sb = await ready(), u = await user();
    if (!u) return null;
    const { data, error } = await sb.from('saves').select('data, updated_at').eq('user_id', u.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async function call(fn, args) {
    const sb = await ready();
    if (!await user()) throw new Error('signed out');
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw error;
    return data;
  }

  // write the whole save. base: the row's updated_at as we last saw it (null = no row yet). Returns one of
  // { updated_at, pending: [summons the game never received] } · { conflict: true } another device saved since,
  // nothing written · { rejected: 'why' } the server does not believe it, nothing written
  const save = (saveData, base) => call('save_game', { p_data: saveData, p_base: base || null });

  // x1 or x10, rolled on the server: { roll } · { pending: [...] } an earlier one to hand out first · { poor: true }
  const summon = n => call('summon', { p_n: n });

  // the Arena (supabase/arena.sql). state = { medals, n, won, got, own, day_left, week_left }
  const arenaState = () => call('arena_state');
  const arenaStart = level => call('arena_start', { p_level: level });                            // { match, state } · { no: 'heroes', state }
  const arenaFinish = (match, win) => call('arena_finish', { p_match: match, p_win: !!win });       // { sum, base, first, why, state } · { no: 'why', state }
  const arenaRivals = might => call('arena_rivals', { p_might: might });                          // [{ name, team, chosen, w: { hero: { lv, st, asc } }, frame, title, skin }]
  const arenaBuy = item => call('arena_buy', { p_item: item });                                    // { ok, state, pending: [...] } · { no: 'why', state }
  // the daily missions and the login streak (supabase/daily.sql). state = { missions: [{ k, need, have, paid }], bonus, streak, best, taken, slot, pay, medals, day_left }
  const dailyState = () => call('daily_state');
  // the SALES board of the market (supabase/market-stats.sql): { today, week, all: { n, vol, fee, buyers, sellers }, days, top, big, recent }
  const marketStats = () => call('market_stats');
  const dailyClaim = what => call('daily_claim', { p_what: what });                               // { ok, sum, state } · { no: 'taken' | 'not yet' | 'no mission', state }

  // items (supabase/items.sql). state = { items: [{ id, k, v, t, tv, h: hero, p: price, w: not paid yet }], hist }
  const itemsState = () => call('items_state');
  const bagUpgrade = (lv) => call('bag_upgrade', { p_lv: lv });                                  // the BACKPACK (supabase/backpack.sql): { ok, pending } · { no }
  const itemChest = (n, pay) => call('item_chest', { p_n: n, p_pay: pay });                        // 1, 5 or 10. 'medal': { ok, items, state: the Arena's } · 'token': { ok, pending } · { no }
  const itemForge = (id, up, burn, safe) => call('item_forge', { p_id: id, p_up: up, p_burn: burn, p_safe: !!safe }); // safe: 1 Shard, a failed try does not break the item (forge-shield.sql)
     // THE FORGE (supabase/forge.sql): state + { ok, res: up, fail or break, to, pending } or { no }
  const itemTrash = ids => call('item_trash', { p_ids: ids });                                     // state + { ok, n, s: Shards found, pending } or { no }
  const itemWear = (id, hero) => call('item_wear', { p_id: id, p_hero: hero || null });             // state + { ok } or { no: 'why' }, hero null = take it off
  const itemSell = (id, price) => call('item_sell', { p_id: id, p_price: price || null });          // the same, price null = take the offer back
  const itemMarket = () => call('item_market');                                                    // [{ id, k, v, t, tv, p, who, me }]
  const itemBuy = (id, price) => call('item_buy', { p_id: id, p_price: price });                    // { ok, pending } · { no: 'why', pending? }

  // heroes and Shards in the market (supabase/goods.sql). thing = { t: 'hero', k, lv, st, asc } or { t: 'shard', n }
  const goodsState = () => call('goods_state');                                                    // { mine, hist, locks }
  const goodsMarket = () => call('goods_market');                                                  // [{ id, ...thing, p: price (of one Shard), who, me, ago }]
  const goodsSell = (thing, price) => call('goods_sell', { p_thing: thing, p_price: price });      // state + { ok, pending } or { no: 'why' }
  const goodsBack = id => call('goods_back', { p_id: id });                                        // the same
  const goodsBuy = (id, price, n) => call('goods_buy', { p_id: id, p_price: price, p_n: n });      // { ok, pending } · { no: 'why' }

  // the SOL fee of a sale or purchase in the market (market-fee.sql): { id, from, to, lamports, memo, blockhash, sent } · { paid, id } · { free } · { no }
  const marketFee = (kind) => call('market_fee_for', { p_kind: kind });                            // 'buy', 'sell' or 'game' (sol-fees.sql)
  const gameFeeUse = (what) => call('game_fee_use', { p_what: what });                            // SHOP boosts ('boost') and ASCEND ('ascend'): { ok } · { no: 'fee' }
  const marketFeeCheck = (id, sig) => call('market_fee_check', { p_id: id, p_sig: sig });          // { paid } · { wait } · { no: 'failed' | 'other' | 'gone' }

  // the Pioneer Pack (supabase/pioneer.sql). state = { on, price, launched, no, paid, given, open: a payment is on its way, left: seconds it still has }
  const pioneerState = () => call('pioneer_state');
  const pioneerOrder = () => call('pioneer_order');                                                // { ok, from, to, lamports, memo, blockhash } · { no: 'why', state }
  const pioneerCheck = sig => call('pioneer_check', sig ? { p_sig: sig } : {});                    // { see: 'ok' | 'wait' | 'failed' | 'other' | 'none', state }
  const pioneerList = () => call('pioneer_list');                                                  // developers: who bought it
  // withdrawals (supabase/withdraw.sql): state = { on, cluster, mint, treasury, fee, now, min, left, reset, list: [{ id, part, amount, net, status, sig, due, sent, at }] }
  const withdrawState = () => call('withdraw_state');
  const withdrawFee = () => call('withdraw_fee_order');                                            // the SOL fee: { id, from, to, lamports, memo, blockhash, sent } · { paid, id } · { free } · { no }
  const withdraw = (amount, fee, sig) => call('withdraw_request', { p_amount: amount, p_fee: fee ?? null, p_sig: sig ?? null });                         // { roll } taken like a summon · { pending: [...] } · { no: 'why', min?, left? }
  // $MAGIC deposits (deposit.sql): an order, then the transfer's signature is checked on the chain until it is final
  const depositOrder = amount => call('deposit_order', { p_amount: amount });                       // { ok, id, from, treasury, mint, amount, memo, cluster, rpc, sent } · { no: 'why', min? }
  // the Solana node through the server (sol-node.sql): Solana's public node refuses calls from web pages. { result } · { error }
  const solNode = (method, params) => call('sol_node', { p_method: method, p_params: params });
  const entryState = () => call('entry_state'); // the gate of new players (supabase/entry-gate.sql): { in: true } · { in: false, min, sum, need, on, cluster, mint, wallet, dep: { id, sent } }
  const poolLive = () => call('pool_live');   // the REWARD POOL box, live totals for everyone (supabase/pool-live.sql)
  const depositCheck = (id, sig) => call('deposit_check', { p_id: id, p_sig: sig });                // { see: 'ok', roll, amount } · { see: 'wait' } · { see: 'failed' | 'other' | 'gone' | 'used' | 'none' }
  // the Budget, Starter and Warrior Packs (supabase/packs.sql). state = { budget: {...}, starter: {...}, warrior: {...} } each { on, price, stock, free, launched, mine, given, open, left, no, sig }
  const packState = () => call('pack_state');
  const packOrder = kind => call('pack_order', { p_kind: kind });                                      // { ok, from, to, lamports, memo, blockhash } · { no: 'why', state }
  const packCheck = (kind, sig) => call('pack_check', sig ? { p_kind: kind, p_sig: sig } : { p_kind: kind }); // { see: 'ok' | 'wait' | 'failed' | 'other' | 'late' | 'none', state }
  const packList = () => call('pack_list');                                                        // developers: who bought them
  // developers: give a pack (or a Pioneer) to a wallet, no SOL (packs.sql) · { ok, id, kind, kept, given, no } or { no: 'wallet' | 'treasury' | 'sold' | 'has' }
  const packGift = (kind, wallet, note) => call('pack_gift', { p_kind: kind, p_wallet: wallet, p_note: note || null });
  const passGift = (kind, to, days, note) => call('pass_gift', { p_kind: kind, p_to: to, p_days: days ?? null, p_note: note || null }); // farm / premium (days) or merchant, to a wallet or username: { ok, kind, days, wallet, name } or { no }
  const magicGift = (to, amount, note) => call('magic_gift', { p_to: to, p_amount: amount, p_note: note || null }); // GAME-ONLY MAGIC FIRE to a wallet or username (magic-gift.sql): { ok, amount, wallet, name } or { no }
  // the WORLD CHAT (supabase/chat.sql, draft/chat.js): usernames only, no links or wallet addresses; developers can hide and mute
  const chatList = (after = 0) => call('chat_list', { p_after: after }), chatSend = (body) => call('chat_send', { p_body: body }), chatPeek = () => call('chat_peek');
  const chatHide = (id, hide = true) => call('chat_hide', { p_id: id, p_hide: hide }), chatMute = (id, hours = 24, why = null) => call('chat_mute', { p_id: id, p_hours: hours, p_why: why });
  const towerAdmin = () => call('tower_admin');   // the ENDLESS TOWER for the admin panel (supabase/tower-admin.sql), developers only
  const shardGift = (to, amount, note) => call('shard_gift', { p_to: to, p_amount: amount, p_note: note || null }); // Shards to a wallet or username (shard-gift.sql): { ok, amount, wallet, name } or { no }
  const shardGifts = () => call('shard_gifts_list');                                                // { given, delivered, gifts: [...] }
  const magicGifts = () => call('magic_gifts_list');                                                // { given, delivered, gifts: [...] }
  const packGiftUndo = id => call('pack_gift_undo', { p_id: id });                                  // true = taken back (only before it arrived)
  const packGifts = () => call('pack_gifts_list');                                                  // { packs: [{ kind, name, stock, kept, sold, given }], gifts: [...] }

  // THE WORLD OF ROKAXI (rokaxi-online/supabase/raid.sql): the lobby · a ticket for the raid's server · developers: every fight and who won what
  const raidState = () => call('raid_state');      // { open, prizes, lost, left, fights, bank, day_bank, wins, skin, skin_wins, skin_own, day_left }
  const raidTicket = () => call('raid_ticket');    // { ok, ticket, server, state } · { no: 'closed' | 'hidden' | 'wait', state }
  const raidList = () => call('raid_list');

  // usernames (supabase/usernames.sql): the player's own or null · pick one: { ok: name } or { no: 'why' }
  const username = () => call('my_username');
  const setUsername = name => call('set_username', { p_name: name });

  // { players, earned: [{pos, w, v, me}], stage, mints, me: {earned: {pos, v}, ...} } (supabase/beta.sql)
  const leaderboard = () => call('leaderboard');
  // tap a player on a leaderboard: { kind, pos, w, v, me, best, team: [k], heroes: [{ k, lv, st, a }], items: [{ k, v, t, tv, h }] } or null
  const playerProfile = (kind, pos) => call('player_profile', { p_kind: kind, p_pos: pos });
  // when the official beta closes (supabase/close.sql): a time, or null while it stays open
  const betaClose = async () => { const { data, error } = await (await ready()).rpc('beta_close'); if (error) throw error; return data; };   // also signed out

  // referrals (supabase/referrals.sql): { code, earned, claimable, friends, spent, list: [{w, at, best, spent, reward}], by, can_join }
  const referralInfo = () => call('referral_info');
  const useReferral = code => call('use_referral', { p_code: code });   // { ok: wallet } · { no: 'why' }
  const claimReferral = () => call('claim_referral');                   // { pending: [...] } handed out like a summon

  // developer wallets only: the players panel (/admin/) and the top players review
  const testers = () => call('testers');
  const econStats = () => call('econ_stats');   // the charts of the players panel (supabase/econ.sql)
  const inviteList = () => call('invite_list'); // who invites whom, for the admin panel (supabase/invite-list.sql)
  const topPlayers = () => call('top_players');
  const review = (wallet, action) => call('review_player', { p_wallet: wallet, p_action: action });
  const resetUsername = wallet => call('reset_username', { p_wallet: wallet });
  const playerCount = () => call('player_count');

  // is the signed-in wallet on the server's developer list? (supabase/dev-wallets.sql)
  async function isDev() {
    const sb = await ready();
    if (!await user()) return false;
    const { data, error } = await sb.rpc('is_dev');
    if (error) throw error;
    return data === true;
  }

  window.PXCloud = { raidState, raidTicket, raidList, solNode, entryState, poolLive, ready, hasSession, econStats, inviteList, towerAdmin, chatList, chatSend, chatPeek, chatHide, chatMute, betaClose, playerProfile, user, standardWallet, signIn, signOut, load, save, summon, arenaState, arenaStart, arenaFinish, arenaRivals, arenaBuy, dailyState, dailyClaim, marketStats, itemsState, itemChest, bagUpgrade, itemForge, gameFeeUse, itemTrash, itemWear, itemSell, itemMarket, itemBuy, goodsState, goodsMarket, goodsSell, goodsBack, goodsBuy, marketFee, marketFeeCheck, pioneerState, pioneerOrder, pioneerCheck, pioneerList, packState, packOrder, packCheck, packList, packGift, passGift, magicGift, magicGifts, shardGift, shardGifts, packGiftUndo, packGifts, username, setUsername, resetUsername, leaderboard, referralInfo, useReferral, claimReferral, testers, topPlayers, review, playerCount, isDev, withdrawState, withdraw, withdrawFee, depositOrder, depositCheck };
})();
