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
globalThis.SolPay = { wallets, icon, pay, bytes, to58, un58 };
})();
