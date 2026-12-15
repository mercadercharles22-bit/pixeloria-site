/* PIXELORIA cloud: Solana wallet sign-in and cloud saves on Supabase.
   Used by the website (Play for Free signs in) and by the game (loads and saves progress).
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

  // provider: window.phantom.solana or window.solflare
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

  // { players, earned: [{pos, w, v, me}], stage, mints, me: {earned: {pos, v}, ...} } (supabase/beta.sql)
  const leaderboard = () => call('leaderboard');

  // referrals (supabase/referrals.sql): { code, earned, claimable, friends, spent, list: [{w, at, best, spent, reward}], by, can_join }
  const referralInfo = () => call('referral_info');
  const useReferral = code => call('use_referral', { p_code: code });   // { ok: wallet } · { no: 'why' }
  const claimReferral = () => call('claim_referral');                   // { pending: [...] } handed out like a summon

  // developer wallets only: the testers panel (/admin/) and the top players review
  const testers = () => call('testers');
  const topPlayers = () => call('top_players');
  const review = (wallet, action) => call('review_player', { p_wallet: wallet, p_action: action });
  const playerCount = () => call('player_count');

  // is the signed-in wallet on the server's developer list? (supabase/dev-wallets.sql)
  async function isDev() {
    const sb = await ready();
    if (!await user()) return false;
    const { data, error } = await sb.rpc('is_dev');
    if (error) throw error;
    return data === true;
  }

  window.PXCloud = { ready, hasSession, user, signIn, signOut, load, save, summon, leaderboard, referralInfo, useReferral, claimReferral, testers, topPlayers, review, playerCount, isDev };
})();
