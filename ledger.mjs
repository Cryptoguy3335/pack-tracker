// Every PACK movement since launch, read from the Robinhood Chain itself.
// The page imports read() for the newest blocks. Run with Node, this file saves
// everything older in ledger.json, so the page does not have to load it from the chain.
const T = '0x27495511b8a2e163efc75d788706a40dd100bc27', PM = '0x8366a39cc670b4001a1121b8f6a443a643e40951';
const POOL = '0x1318b3ffba2a8f04a9ce03b2370705c4e17040c5303436ab84e7831912c6c1c3';
const SWAP = '0x40e9cecb9f5f1f1c5b9c97dec2917b7ee92e57ba5563708daca94dd84ad7112f', XFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const RPC = 'https://rpc.mainnet.chain.robinhood.com';
export const STEP = 1e7, START = 4e7;  // the chain allows 10 million blocks per question; PACK started after block 40 million
const sleep = ms => new Promise(r => setTimeout(r, ms)), hex = n => '0x' + n.toString(16);

export async function rpc(body) {
  for (let i = 0; ; i++) {
    let j;
    try {
      const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(25000), body: JSON.stringify(body) });
      j = await r.json();
    } catch (e) { j = { error: { message: e.message } } }
    if (!j.error) return j;
    if (/exceeds limit|timed out$/.test(j.error.message) && j.error.code === -32000) throw Error('split');
    if (i >= 8) throw Error('chain data not readable');
    await sleep(700 + 500 * i);
  }
}
const call = async (method, params) => (await rpc({ jsonrpc: '2.0', id: 1, method, params })).result;
export const latest = async () => Number(await call('eth_blockNumber', []));

async function logs(address, topics, lo, hi) {
  try {
    const r = await call('eth_getLogs', [{ address, topics, fromBlock: hex(lo), toBlock: hex(hi) }]);
    if (!Array.isArray(r)) throw Error('chain data not readable');
    await sleep(300);
    return r;
  } catch (e) {
    if (e.message !== 'split' || hi - lo < 1000) throw e;
    const m = Math.floor((lo + hi) / 2);
    return [...await logs(address, topics, lo, m), ...await logs(address, topics, m + 1, hi)];
  }
}
// One entry per transaction: { h: hash, t: seconds, e: ETH swapped (0 = no trade), net: { wallet: PACK in or out } }
export async function read(lo, hi, step = () => {}) {
  const out = [];
  for (let a = lo; a <= hi; a += STEP) {
    const b = Math.min(hi, a + STEP - 1), tr = await logs(T, [XFER], a, b), sw = await logs(PM, [SWAP, POOL], a, b), eth = new Map, m = new Map;
    for (const x of sw) eth.set(x.transactionHash, (eth.get(x.transactionHash) || 0) + Number(BigInt.asIntN(128, BigInt(x.data.slice(0, 66)))) / 1e18);
    for (const x of tr) {
      let g = m.get(x.transactionHash);
      if (!g) m.set(x.transactionHash, g = { h: x.transactionHash, t: Number(x.blockTimestamp), e: Math.abs(eth.get(x.transactionHash) || 0), net: {} });
      if (!g.t) throw Error('no block times');
      const v = BigInt(x.data);
      for (const [i, s] of [[1, -1n], [2, 1n]]) { const w = '0x' + x.topics[i].slice(26); g.net[w] = (g.net[w] || 0n) + s * v }
    }
    for (const g of m.values()) {
      // Less than a hundredth of a PACK is rounding, not a movement.
      g.net = Object.fromEntries(Object.entries(g.net).map(([w, v]) => [w, Math.round(Number(v) / 1e16) / 100]).filter(x => x[1]));
      if (Object.keys(g.net).length) out.push(g);
    }
    step((b - lo + 1) / (hi - lo + 1));
  }
  return out;
}
export function pack(tx, block, eth) {
  const w = [], at = new Map;
  const id = a => at.get(a) ?? (at.set(a, w.push(a) - 1), w.length - 1);
  return { block, eth, x: tx.map(g => [g.h.slice(2), g.t, Number(g.e.toPrecision(6)), ...Object.entries(g.net).flatMap(([a, v]) => [id(a), v])]), w };
}
export function unpack(d) {
  return d.x.map(r => { const net = {}; for (let i = 3; i < r.length; i += 2) net[d.w[r[i]]] = r[i + 1]; return { h: '0x' + r[0], t: r[1], e: r[2], net } });
}
// ETH price per UTC day, for the dollar value of a trade.
export async function ethPrices(tries = 5) {
  const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/robinhood/pools/${POOL}/ohlcv/day?limit=1000&currency=usd&token=quote`, { signal: AbortSignal.timeout(25000) }).catch(e => ({ status: e.message }));
  if (!r.ok) {
    if (tries <= 1) throw Error('HTTP ' + r.status);
    await sleep(8000);
    return ethPrices(tries - 1);
  }
  return Object.fromEntries((await r.json()).data.attributes.ohlcv_list.map(x => [new Date(x[0] * 1000).toISOString().slice(0, 10), x[4]]));
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('ledger.mjs')) {
  const { readFile, writeFile } = await import('node:fs/promises');
  let old = { block: START, eth: {}, x: [], w: [] };
  try { old = JSON.parse(await readFile('ledger.json', 'utf8')) } catch (e) { if (e.code !== 'ENOENT') throw e }
  const to = await latest() - 2000;
  // Only once per 10 million blocks (about 12 days): the page reads the rest live.
  if (to - old.block < STEP) console.log('Ledger is recent enough');
  else {
    const eth = { ...old.eth, ...await ethPrices() }, tx = [...unpack(old), ...await read(old.block + 1, to)];
    await writeFile('ledger.json', JSON.stringify(pack(tx, to, eth)) + '\n');
    console.log('Saved', tx.length, 'transactions up to block', to);
  }
}
