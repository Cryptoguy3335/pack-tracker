// Saves today's PACK holders, X followers and Telegram members in history.json.
// GitHub runs this a few times a day; the last good reading of a day is kept.
import { readFile, writeFile } from 'node:fs/promises';

const FILE = 'history.json';
const TOKEN = '0x27495511b8A2e163efC75d788706a40Dd100Bc27';
const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const count = v => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw Error('unexpected value');
  return n;
};
async function load(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw Error('HTTP ' + r.status);
  return r;
}
async function attempt(name, read) {
  for (let i = 1; i <= 5; i++) {
    try {
      const v = await read();
      console.log(name, JSON.stringify(v));
      return v;
    } catch (e) {
      console.log(`${name}: try ${i} failed (${e.message})`);
      if (i < 5) await sleep(4000 * i);
    }
  }
  return {};
}

// A missing file starts a new history; a damaged one stops the job instead of being overwritten.
let data = { days: {} };
try {
  data = JSON.parse(await readFile(FILE, 'utf8'));
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}

const found = Object.assign({}, ...await Promise.all([
  attempt('holders', async () => ({
    holders: count((await (await load('https://robinhoodchain.blockscout.com/api/v2/tokens/' + TOKEN)).json()).holders_count)
  })),
  // Share of supply held by the 10 largest holders, without the pool, lock and burn addresses.
  attempt('top10', async () => {
    const { items } = await (await load('https://robinhoodchain.blockscout.com/api/v2/tokens/' + TOKEN + '/holders')).json();
    const top = items.filter(x => !x.is_burn_address && !/PoolManager|Lock/i.test(x.address.name || '')).slice(0, 10);
    const share = top.reduce((sum, x) => sum + x.value / 1e25, 0);
    if (top.length < 10 || !(share > 0 && share <= 100)) throw Error('unexpected value');
    return { top10: Number(share.toFixed(2)) };
  }),
  attempt('x', async () => {
    const api = 'https://api.fxtwitter.com/';
    try {
      return { x: count((await (await load(api + 'NoWolfAlone')).json()).user.followers) };
    } catch {
      // The posts carry the follower count too, for when the profile itself is not found.
      const { results } = await (await load(api + '2/profile/NoWolfAlone/statuses?with_replies=true')).json();
      return { x: count(results.find(p => p.author?.screen_name === 'NoWolfAlone')?.author.followers) };
    }
  }),
  attempt('telegram', async () => {
    const html = await (await load('https://t.me/thebrotherhoodrobin')).text();
    const m = html.match(/([\d\s]+) members(?:, ([\d\s]+) online)?/);
    if (!m) throw Error('count not found');
    const num = s => Number((s || '0').replace(/\s/g, ''));
    return { tg: count(num(m[1])), tgOnline: num(m[2]), tgAt: new Date().toISOString() };
  })
]));

if (!Object.keys(found).length) throw Error('No source could be read');
data.days[day] = { ...data.days[day], ...found };
data.updated = new Date().toISOString();
await writeFile(FILE, JSON.stringify(data, null, 1) + '\n');
console.log('Saved', day);
