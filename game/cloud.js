/* PIXELORIA cloud: Solana wallet sign-in and cloud saves on Supabase.
   Used by the website (Play for Free signs in) and by the game (loads and saves progress).
   The project URL and publishable key are meant to be public: the saves table only lets a
   signed-in player read and write their own row (row level security, see supabase/schema.sql).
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

  // provider: window.phantom.solana, window.solflare or window.backpack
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

  // write the whole save; the server fills in wallet, wave, best and the time
  // base: the row's updated_at as we last saw it (null = no row yet). Returns the new updated_at, or null when
  // the row changed since then (another device saved), in which case nothing is written.
  async function save(saveData, wallet, base) {
    const sb = await ready(), u = await user();
    if (!u) throw new Error('signed out');
    const row = { data: saveData, wallet: wallet || null }, t = sb.from('saves');
    const { data, error } = base
      ? await t.update(row).eq('user_id', u.id).eq('updated_at', base).select('updated_at').maybeSingle()
      : await t.insert({ user_id: u.id, ...row }).select('updated_at').maybeSingle();
    if (error) { if (error.code === '23505') return null; throw error; }
    return data ? data.updated_at : null;
  }

  // is the signed-in wallet on the server's developer list? (supabase/dev-wallets.sql)
  async function isDev() {
    const sb = await ready();
    if (!await user()) return false;
    const { data, error } = await sb.rpc('is_dev');
    if (error) throw error;
    return data === true;
  }

  window.PXCloud = { ready, hasSession, user, signIn, signOut, load, save, isDev };
})();
