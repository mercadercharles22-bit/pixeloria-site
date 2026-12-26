// PIXELORIA — one Solana payment, straight from the player's own wallet. No library: a transfer and a memo are a few hundred bytes.
//   SolPay.wallets()                       the wallets in this browser that can pay: ['Phantom', 'Solflare', 'MetaMask', ...]
//   SolPay.pay(name, order)                order = { from, to, lamports, memo, blockhash } → the signature. The wallet shows everything and the player decides;
//                                          this page never sees a key and can not send anything by itself
//   SolPay.bytes(order)                    the unsigned transaction (tests compare it with Solana's own library)
// Wallets are found through the Wallet Standard, which Phantom, Solflare and MetaMask all speak.
(() => {
const AZ = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', SYSTEM = '1'.repeat(32), MEMO = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr', SEND = 'solana:signAndSendTransaction', CHAIN = 'solana:mainnet';
const un58 = (s) => { let n = 0n; for (const c of s) { const i = AZ.indexOf(c); if (i < 0) throw new Error('not an address'); n = n * 58n + BigInt(i); } const b = []; while (n) { b.unshift(Number(n & 255n)); n >>= 8n; } for (const c of s) { if (c !== '1') break; b.unshift(0); } return b; };
const to58 = (b) => { let n = 0n, s = ''; for (const v of b) n = n * 256n + BigInt(v); while (n) { s = AZ[Number(n % 58n)] + s; n /= 58n; } for (const v of b) { if (v) break; s = '1' + s; } return s; };
const key = (s) => { const b = un58(s); if (b.length !== 32) throw new Error('not an address'); return b; };
const short = (n) => { const b = []; do { b.push((n & 127) | (n > 127 ? 128 : 0)); n >>= 7; } while (n); return b; }; // Solana's way to write a length
function bytes({ from, to, lamports, memo, blockhash }) {
  if (!Number.isSafeInteger(lamports) || lamports <= 0 || from === to) throw new Error('bad order');
  const amount = [2, 0, 0, 0]; for (let i = 0, n = BigInt(lamports); i < 8; i++, n >>= 8n) amount.push(Number(n & 255n)); // system program, instruction 2: transfer
  const text = [...new TextEncoder().encode(memo)];
  const msg = [1, 0, 2, ...short(4), ...key(from), ...key(to), ...key(SYSTEM), ...key(MEMO), ...key(blockhash), // one signer, the last two accounts are programs
    ...short(2), 2, ...short(2), 0, 1, ...short(amount.length), ...amount, 3, ...short(1), 0, ...short(text.length), ...text];
  return new Uint8Array([...short(1), ...Array(64).fill(0), ...msg]); // the empty signature is the wallet's to fill in
}

const list = [], api = { register: (...ws) => { for (const w of ws) if (w?.features && !list.includes(w)) { list.push(w); window.dispatchEvent(new Event('solpay')); } return () => {}; } };
window.addEventListener('wallet-standard:register-wallet', (e) => { try { e.detail(api); } catch {} });
const ask = () => window.dispatchEvent(new CustomEvent('wallet-standard:app-ready', { detail: api })); ask();
const can = (w) => w.features['standard:connect'] && w.features[SEND] && (w.chains || []).includes(CHAIN);
const wallets = () => { ask(); return [...new Set(list.filter(can).map((w) => w.name))]; };
const icon = (name) => { const i = list.find((w) => w.name === name && can(w))?.icon; return typeof i === 'string' && /^data:image\/(svg\+xml|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(i) ? i : ''; };
async function pay(name, order) {
  const w = list.find((q) => q.name === name && can(q)); if (!w) throw Object.assign(new Error('no wallet'), { why: 'wallet' });
  const { accounts } = await w.features['standard:connect'].connect(), all = [...(accounts || []), ...(w.accounts || [])];
  const account = all.find((a) => a.address === order.from); if (!account) throw Object.assign(new Error('another account'), { why: 'account' }); // the pack belongs to the wallet the player signed in with
  const [out] = await w.features[SEND][SEND.slice(7)]({ account, chain: CHAIN, transaction: bytes(order), options: { preflightCommitment: 'confirmed' } });
  return typeof out.signature === 'string' ? out.signature : to58(out.signature);
}

// $MAGIC deposits (supabase deposit.sql): a token transfer (transferChecked) from the player's account of the token to the
// treasury's, with the memo. The node at order.rpc finds both accounts and a blockhash; the wallet only signs, and the game
// sends it to that node itself, so it lands on order.cluster (devnet while testing) whatever network the wallet shows.
//   SolPay.tokenWallets(cluster)           the wallets in this browser that can sign it
//   SolPay.tokenHave(rpc, owner, mint)     how many whole tokens that wallet has
//   SolPay.payToken(name, order)           order = { from, treasury, mint, amount (whole tokens), memo, rpc, cluster } → the signature
//                                          rpc may be a function (method, params) → { result } · { error }: the game passes PXCloud.solNode
//   SolPay.tokenBytes(t)                   the unsigned transaction (tests compare it with Solana's own library)
const SIGN = 'solana:signTransaction', TOKEN_PROGRAMS = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
const why = (w, more) => Object.assign(new Error(w), { why: w }, more);
const b64 = (b) => { let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s); };
// url: a node's address, or a function (method, params) → { result } · { error } that asks one some other way (the game's server)
async function node(url, method, params) {
  let j = null;
  if (typeof url === 'function') j = await url(method, params).catch(() => null);
  else { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }); j = await r.json().catch(() => null); }
  if (!j) throw why('node');
  if (j.error) { const m = String(j.error.message || '') + ' ' + JSON.stringify(j.error.data?.logs || ''); throw why(/prior credit|insufficient (funds|lamports)/i.test(m) ? 'sol' : 'node', { detail: j.error.message }); }
  return j.result;
}
const tokenAccounts = async (url, owner, mint) => ((await node(url, 'getTokenAccountsByOwner', [owner, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }]))?.value || [])
  .map((a) => ({ key: a.pubkey, program: a.account.owner, amount: BigInt(a.account.data.parsed.info.tokenAmount.amount), decimals: a.account.data.parsed.info.tokenAmount.decimals }))
  .sort((a, b) => (b.amount > a.amount) - (b.amount < a.amount)); // the fullest first
function tokenBytes({ from, source, dest, mint, program, units, decimals, memo, blockhash }) {
  if (typeof units !== 'bigint' || units <= 0n || source === dest || !Number.isInteger(decimals)) throw new Error('bad order');
  const data = [12]; for (let i = 0, n = units; i < 8; i++, n >>= 8n) data.push(Number(n & 255n)); data.push(decimals); // token program, instruction 12: transferChecked
  const text = [...new TextEncoder().encode(memo)];
  const msg = [1, 0, 3, ...short(6), ...key(from), ...key(source), ...key(dest), ...key(mint), ...key(program), ...key(MEMO), ...key(blockhash), // one signer; mint and the two programs only read
    ...short(2), 4, ...short(4), 1, 3, 2, 0, ...short(data.length), ...data, 5, ...short(1), 0, ...short(text.length), ...text];
  return new Uint8Array([...short(1), ...Array(64).fill(0), ...msg]);
}
// how much of the token the wallet has, whole tokens
const tokenHave = async (rpc, owner, mint) => (await tokenAccounts(rpc, owner, mint)).reduce((s, a) => s + Number(a.amount / 10n ** BigInt(a.decimals)), 0);
const canToken = (w, chain) => w.features['standard:connect'] && (w.features[SIGN] || (w.features[SEND] && (w.chains || []).includes(chain)));
const tokenWallets = (cluster) => { ask(); return [...new Set(list.filter((w) => canToken(w, 'solana:' + cluster)).map((w) => w.name))]; };
async function payToken(name, order) {
  const chain = 'solana:' + order.cluster, w = list.find((q) => q.name === name && canToken(q, chain)); if (!w) throw why('wallet');
  const { accounts } = await w.features['standard:connect'].connect(), all = [...(accounts || []), ...(w.accounts || [])];
  const account = all.find((a) => a.address === order.from); if (!account) throw why('account'); // the deposit belongs to the wallet the player signed in with
  const [mine, theirs, bh] = await Promise.all([tokenAccounts(order.rpc, order.from, order.mint), tokenAccounts(order.rpc, order.treasury, order.mint), node(order.rpc, 'getLatestBlockhash', [{ commitment: 'confirmed' }])]);
  const dest = theirs[0]; if (!dest) throw why('treasury');
  if (!TOKEN_PROGRAMS.includes(dest.program)) throw why('token');
  const units = BigInt(order.amount) * 10n ** BigInt(dest.decimals), source = mine.find((a) => a.program === dest.program && a.amount >= units);
  if (!source) throw why('poor', { have: Number(mine.reduce((s, a) => s + a.amount, 0n) / 10n ** BigInt(dest.decimals)) });
  const tx = tokenBytes({ from: order.from, source: source.key, dest: dest.key, mint: order.mint, program: dest.program, units, decimals: dest.decimals, memo: order.memo, blockhash: bh.value.blockhash });
  if (w.features[SIGN]) {
    const [out] = await w.features[SIGN].signTransaction({ account, chain, transaction: tx }), signed = out.signedTransaction;
    const sig = to58([...signed.slice(1, 65)]); // the first signature is the transaction's name
    await node(order.rpc, 'sendTransaction', [b64(signed), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
    return sig;
  }
  const [out] = await w.features[SEND][SEND.slice(7)]({ account, chain, transaction: tx, options: { preflightCommitment: 'confirmed' } });
  return typeof out.signature === 'string' ? out.signature : to58(out.signature);
}
globalThis.SolPay = { wallets, icon, pay, bytes, to58, un58, tokenWallets, tokenHave, payToken, tokenBytes };
})();
