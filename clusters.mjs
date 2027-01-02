// Linked wallets among the largest holders of a coin. Used by PACK (Scan & radar) and by Altcoin Radar (Check and Security).
// Everything is read live in the browser from free sources. It shows what was seen; it is no proof of one owner.
const RPC='https://rpc.mainnet.chain.robinhood.com',pause=ms=>new Promise(r=>setTimeout(r,ms));
const once=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
// Smart wallets look like contracts, but belong to a person. Their code is tiny: a marker (0xef01) or a short pointer.
const NODE={robinhood:RPC,bsc:'https://bsc-rpc.publicnode.com',ethereum:'https://ethereum-rpc.publicnode.com',base:'https://base-rpc.publicnode.com'},isWal=x=>x==='0x'||/^0xef01/i.test(x)||x.length<=202;
export async function smart(c,l){
  const sw=new Set;if(!l.length)return{sw,cx:0};if(!NODE[c.c])return{sw,cx:l.length};
  try{for(const x of await rhPost(l.map((a,i)=>({jsonrpc:'2.0',id:i,method:'eth_getCode',params:[a,'latest']})),NODE[c.c],c.c==='robinhood'?3:1))if(isWal(x.result))sw.add(l[x.id]);return{sw,cx:0}}catch{return{sw,cx:l.length}}
}
// The largest real wallets in an answer of GoPlus: no pools, locks, burned coins or contracts of an app.
export async function wallets(c,r,pools=[]){
  const H=(r.holders||[]).filter(x=>x.is_locked!==1&&!/^0x0*(dead)?$/i.test(x.address)&&!pools.includes(x.address.toLowerCase())),{sw}=await smart(c,H.filter(x=>x.is_contract===1).map(x=>x.address));
  return H.filter(x=>x.is_contract!==1||sw.has(x.address)).slice(0,10).map(x=>({a:x.address.toLowerCase(),p:x.percent*100,q:+x.balance}));
}
// Wallets that got their coins from each other, or from the same wallet.
const grp=(W,links)=>{const par={},f=a=>par[a]===a?a:par[a]=f(par[a]);for(const w of W)par[w.a]=w.a;for(const [a,b] of links)par[f(a)]=f(b);
  const m={};for(const w of W)(m[f(w.a)]||=[]).push(w);return Object.values(m).filter(g=>g.length>1).map(g=>[g.length,g.reduce((s,w)=>s+w.p,0)]).sort((a,b)=>b[1]-a[1])};
async function rhPost(b,u=RPC,tries=3){for(let i=0;;i++){const r=await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),signal:AbortSignal.timeout(25000)}).catch(e=>{if(i>=tries)throw e});
  const j=r?.ok?await r.json():null;if(Array.isArray(j)&&!j.some(x=>x.error))return j;if(i>=tries)throw Error('no answer from the chain');await pause(1200*(i+1))}}
// Answer: l = groups as [number of wallets, share], how = which source.
// c: {c: network, a: address}. s: {net, det} from RugCheck on Solana, otherwise {W} from wallets(). t0: when trading began.
export async function clusters(c,s,pools=[],t0=null){
  if(c.c==='solana'){const l=s.net;if(!l)return s.det===0?{l:[],how:'sol'}:null;const g=l.filter(x=>x[1]>=.1).sort((a,b)=>b[1]-a[1]);
    // Exchanges move coins between thousands of wallets, which says nothing about one owner. Those networks are left out, the other groups still count.
    const k=g.filter(x=>x[0]<=1000),o=g.filter(x=>x[0]>1000);
    return o.length&&!k.length||k.reduce((t,x)=>t+x[1],0)>100?{l:null,how:'many'}:{l:k,how:'sol',o:o.length,op:o.reduce((t,x)=>t+x[1],0)}}
  const W=s.W,links=[],from={};let cut=0,miss=0;if(!NODE[c.c])return{l:null,how:'net'};if(W.length<2)return null;
  const note=(w,src,v)=>{if(v<w.q*.05||src===w.a||pools.includes(src))return;if(W.some(x=>x.a===src))links.push([w.a,src]);else(from[src]||=new Set).add(w.a)};
  if(c.c==='robinhood'||c.c==='base'){
    // Base answers one question for all wallets, but per 50,000 blocks (28 hours), so there we look back 200 days at most. Robinhood wants a question per wallet, per 10 million blocks, and refuses more than a few at once.
    const N=NODE[c.c],base=c.c==='base',hx=n=>'0x'+n.toString(16),[tp,dc]=(await rhPost([{jsonrpc:'2.0',id:0,method:'eth_blockNumber',params:[]},{jsonrpc:'2.0',id:1,method:'eth_call',params:[{to:c.a,data:'0x313ce567'},'latest']}],N)).sort((a,b)=>a.id-b.id),tip=Number(tp.result),dec=Number(dc.result),TR='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
      st=base?5e4:1e7,age=t0?Math.ceil((Date.now()-t0)/864e5)+7:1e4,pad=a=>'0x'+a.slice(2).padStart(64,'0'),by={},b=[],L=[];
    let back=Math.min(200,age)*43200;if(base)cut=Math.min(200,age);
    else{const q=Math.max(1,tip-st),[x]=await rhPost([{jsonrpc:'2.0',id:0,method:'eth_getBlockByNumber',params:[hx(q),false]}],N),sec=Date.now()/1e3-Number(x.result?.timestamp);back=sec>0?(tip-q)/sec*86400*age*1.2:tip}
    for(const to of base?[W.map(w=>pad(w.a))]:W.map(w=>pad(w.a)))for(let e=tip,lo=Math.max(0,Math.floor(tip-back));e>=lo;e-=st)b.push({jsonrpc:'2.0',id:b.length,method:'eth_getLogs',params:[{address:c.a,fromBlock:hx(Math.max(0,e-st+1)),toBlock:hx(e),topics:[TR,null,to]}]});
    for(let i=0,n=base?20:4;i<b.length;i+=n){if(i)await pause(base?150:500);for(const x of await rhPost(b.slice(i,i+n),N,4))L.push(...x.result||[])}
    for(const y of L){const a='0x'+y.topics[1].slice(26).toLowerCase(),t='0x'+y.topics[2].slice(26).toLowerCase();(by[t]||={})[a]=(by[t][a]||0)+Number(BigInt(y.data))/10**dec}
    for(const w of W)for(const a in by[w.a]||{})note(w,a,by[w.a][a]);
    // Less came in than the wallet holds: its coins are older than what was read, so nothing can be said about it.
    miss=W.filter(w=>Object.values(by[w.a]||{}).reduce((t,x)=>t+x,0)<w.q/2).length;
  }else{
    // Free sources without an account: the first transfers on Ethereum, otherwise the latest ones. "freekey" is their public key for everybody.
    const ep=h=>async w=>((await once(`https://${h}/getAddressHistory/${w}?apiKey=freekey&token=${encodeURIComponent(c.a)}&type=transfer&limit=100`)).operations||[]).map(x=>[x.from,x.to,x.value/10**(x.tokenInfo?.decimals??18)]),
      rs=async w=>{const r=(await once(`https://api.routescan.io/v2/network/mainnet/evm/1/etherscan/api?module=account&action=tokentx&contractaddress=${encodeURIComponent(c.a)}&address=${w}&page=1&offset=100&sort=asc`)).result;if(!Array.isArray(r))throw Error('no list');return r.map(x=>[x.from,x.to,x.value/10**(x.tokenDecimal||18)])},
      two=f=>async w=>{for(let i=0;;i++)try{return await f(w)}catch(e){if(i>2)throw e;await pause(1500*(i+1))}},eth=c.c==='ethereum',rd=eth?async w=>{try{return await rs(w)}catch{return two(ep('api.ethplorer.io'))(w)}}:two(ep('api.binplorer.com'));
    for(const w of W){const by={};for(const[f,t,v]of await rd(w.a))if(String(t).toLowerCase()===w.a){const a=String(f).toLowerCase();by[a]=(by[a]||0)+v}
      for(const a in by)note(w,a,by[a]);await pause(450)}
  }
  // Exchanges and shared contracts send to everybody, so they link nobody. Thousands of transactions mark an exchange.
  const sh=Object.keys(from).filter(a=>from[a].size>1&&!/^0x0*(dead)?$/.test(a)),ask=[...new Set([...sh,...links.flat()])],skip=new Set;
  for(let i=0,n=c.c==='robinhood'?3:20;i<ask.length;i+=n){if(i)await pause(400);const l=ask.slice(i,i+n);for(const x of await rhPost(l.flatMap((a,j)=>[['eth_getCode',2*j],['eth_getTransactionCount',2*j+1]].map(([method,id])=>({jsonrpc:'2.0',id,method,params:[a,'latest']}))),NODE[c.c]))if(x.id%2?Number(x.result)>1e4:!isWal(x.result))skip.add(l[x.id>>1])}
  const ok=links.filter(l=>!l.some(a=>skip.has(a)));
  for(const a of sh)if(!skip.has(a)){const[x,...r]=[...from[a]];for(const y of r)ok.push([x,y])}
  return{l:grp(W,ok),how:c.c==='robinhood'||c.c==='base'?'rh':'part',n:W.length,cut,miss};
}
