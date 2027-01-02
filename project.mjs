// "Project check": how active the socials are, whether more than the price grows, and who made the coin.
// Shared by PACK, PACK One, Altcoin Radar and the Altcoin finder, so all four say the same. mount(element, coin) fills an element.
// Days come from project.json, which Altcoin Radar keeps (socials.mjs); the finder passes its own. The rest is read live.
const RAW='https://raw.githubusercontent.com/cryptoguy3335/altcoin-radar/data/project.json',DS='https://api.dexscreener.com/tokens/v1/',DAY=864e5,GP={ethereum:1,base:8453,bsc:56,robinhood:4663,arbitrum:42161,polygon:137};
export const PACK='robinhood:0x27495511b8a2e163efc75d788706a40dd100bc27';
export const keyOf=(c,a)=>c+':'+(/^0x/i.test(a)?a.toLowerCase():a);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),N=v=>Number.isFinite(v)?v:null,pos=v=>N(v)>0?v:null,int=v=>Math.round(v).toLocaleString('en-US'),med=l=>{l=[...l].sort((a,b)=>a-b);return l.length?(l[l.length>>1]+l[l.length-1>>1])/2:null};
const pc=(v,d=Math.abs(v)<10?1:0)=>{const t=Math.abs(v).toFixed(d);return(+t?v<0?'−':'+':'')+(+t>=1000?int(+t):+t)+'%'},usd=v=>v==null?'–':v>=1e9?'$'+(v/1e9).toFixed(1)+'B':v>=1e6?'$'+(v/1e6).toFixed(1)+'M':v>=1e3?'$'+Math.round(v/1e3)+'k':'$'+Math.round(v);
const many=(n,w)=>`${int(n)} ${w}${n===1?'':'s'}`,ago=t=>{const h=(Date.now()-t)/36e5;return h<1?'under an hour':h<48?many(Math.floor(h),'hour'):h<24*60?many(Math.floor(h/24),'day'):h<24*730?many(Math.floor(h/24/30.4),'month'):many(Math.floor(h/24/365.25),'year')},day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const get=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(15e3)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
export const handle=u=>{const m=/^(?:https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/)?@?(\w{1,15})\/?(?:[?#].*)?$/i.exec(String(u||'').trim());return m&&!/^(i|home|search|intent|share|hashtag)$/i.test(m[1])?m[1]:''};

// The same as in altcoin-radar/socials.mjs: keep them equal.
const own=(l,h)=>(l||[]).filter(t=>t.author?.screen_name?.toLowerCase()===h.toLowerCase()&&!t.reposted_by&&t.created_timestamp>0);
async function readX(h){const l=own((await get(`https://api.fxtwitter.com/2/profile/${h}/statuses`)).results,h);if(!l.length)throw Error('no posts');
  const a=l[0].author,p=l.filter(t=>!t.replying_to).map(t=>[Math.round(t.created_timestamp/60),(t.likes||0)+(t.reposts||0)+(t.replies||0)]).sort((x,y)=>y[0]-x[0]);return{xa:Date.now(),f:pos(a.followers),j:Date.parse(a.joined)||null,p}}
export const react=e=>{const l=(e.p||[]).filter(x=>Date.now()-x[0]*6e4>108e5).map(x=>x[1]);return e.f>=50&&l.length>=4?med(l)/e.f*1e3:null};

let all=null,allAt=0;const file=()=>{if(!all||Date.now()-allAt>6e5){allAt=Date.now();const was=all,p=all=get(RAW).then(d=>d.coins||{},()=>{if(all===p){all=was;allAt=0}return was||{}})}return all};
// Smaller accounts always get more reactions per follower, so a coin is compared with accounts of about its own size.
function peers(A,k,f){const l=Object.entries(A).filter(([q,e])=>q!==k&&Date.now()-e.xa<3*DAY).map(([,e])=>[e.f,react(e)]).filter(x=>x[1]!=null),n=l.filter(x=>x[0]>f/4&&x[0]<f*4);return n.length>=8?{v:med(n.map(x=>x[1])),n:n.length}:null}

export function socials(e,A={},k=''){
  if(!e.x)return{c:'mute',t:'No X account known',s:'The project gave no account, or the app could not find it.'};
  if(!e.xa)return e.busy?{c:'mute',t:'Loading…',s:''}:{c:'mute',t:'Unknown right now',s:`@${e.x} could not be read. The source is often silent for a while. Unknown does not count as bad.`,x:e.x};
  const r=react(e),q=e.f?peers(A,k,e.f):null,last=e.p[0]?e.p[0][0]*6e4:null,quiet=last?(Date.now()-last)/DAY:null,wk=e.p.filter(x=>Date.now()-x[0]*6e4<7*DAY).length,cut=!e.n7&&e.p.length>=12&&wk===e.p.length,o={x:e.x,f:e.f,r,q,last,n:e.n7||wk,cut,j:e.j,at:e.xa},low=r!=null&&q&&r<q.v*.3&&e.f>=2000;
  if(quiet==null)return{...o,c:'mute',t:'No own posts seen lately',s:'Only replies or posts of others were found.'};
  if(quiet>14)return{...o,c:'down',t:`Silent for ${many(Math.floor(quiet),'day')}`,s:'A project that stops posting has often stopped working too.'};
  if(low)return{...o,c:'am',t:'Large but quiet',s:'Many followers, few reactions. That can mean bought followers, but it is no proof.'};
  if(quiet>5)return{...o,c:'am',t:`No post for ${many(Math.floor(quiet),'day')}`,s:'Quieter than most projects that are still being worked on.'};
  if(r!=null&&q&&r>q.v*1.5)return{...o,c:'up',t:'Lively',s:'More reactions than accounts of about the same size.'};
  return{...o,c:'up',t:'Active',s:r!=null&&q?'Posts regularly, with a normal number of reactions.':'Posts regularly. Whether the reactions are normal cannot be said yet.'}}

// A day is [day, price, holders, followers, buyers in 24 hours, % the maker owns, reactions per 1,000 followers].
const ROWS=[['Price',1,0],['Holders',2,1],['Followers on X',3,1],['Buyers in 24 hours',4,1]];
export function growth(e){
  const d=(e.d||[]).filter(x=>Array.isArray(x)),z=d.at(-1),near=(l,t)=>l.reduce((m,x)=>Math.abs(x[0]-t)<Math.abs(m[0]-t)?x:m),L=ROWS.map(([n,i,show])=>{const l=d.filter(x=>x[i]!=null&&z[0]-x[0]<=8);return l.length&&z[0]-l.at(-1)[0]<=3?{n,show,i,l,a:near(l,z[0]-7)[0]}:null}).filter(Boolean);
  // Everything over the same days: from the first day on which both the price and the people are known.
  const old=i=>{const x=L.find(r=>r.i===i);return x&&x.l.at(-1)[0]-x.a>=3?x.a:null},from=Math.max(old(1)??0,old(2)??old(3)??0),R=L.map(({n,show,i,l,a})=>{const k=l.filter(x=>x[0]>=Math.max(a,from?near(l,from)[0]:0)),b=l.at(-1),q=k[0]||b,n0=b[0]-q[0];return{n,show,i,v:b[i],l:k.length?k:[b],days:n0,g:n0>=3&&q[i]>0?(b[i]/q[i]-1)*100:null}});
  if(!d.length)return{c:'mute',t:'Not measured for this coin',s:'Growth is known for PACK, for the coins with the most attention in Altcoin Radar, for coins in the finder, and for coins you follow in PACK One on this device.',R:[]};
  const g=i=>R.find(r=>r.i===i)?.g??null,p=g(1),h=g(2),f=g(3),w=h??f,o={R,at:z[0]*DAY};
  if(p==null||w==null)return{...o,c:'mute',t:'Not enough days yet',s:`The app needs at least 3 days of ${p==null?'prices':'holders or followers'}. It counts from ${day(Math.min(...R.filter(r=>r.i>1).map(r=>r.l[0][0]),z[0])*DAY)} on.`};
  const who=h!=null?'holders':'followers',s=`In ${many(Math.max(...R.filter(r=>r.i===1||r.i===(h!=null?2:3)).map(r=>r.days)),'day')}: price ${pc(p)}, ${who} ${pc(w)}${h!=null&&f!=null?`, followers ${pc(f)}`:''}.`;
  if(w<=-5)return{...o,c:'down',t:'People are leaving',s};
  if(p>=25&&w<5&&!(f>=10))return{...o,c:'down',t:'Only the price is growing',s:s+' A few buyers can cause that.'};
  if(p>=5&&w>=5)return{...o,c:'up',t:'Price and people grow together',s};
  if(p<5&&w>=8)return{...o,c:'up',t:'More people, price does not follow',s:s+' Whether the price follows later is not known.'};
  if(p<=-20)return{...o,c:'am',t:'Price falls, people stay',s};
  return{...o,c:'mute',t:'Little changes',s}}

export function maker(m,e={}){
  if(!m)return{c:'mute',t:'Loading…',s:''};
  if(m.err)return{c:'mute',t:'Unknown right now',s:'The source did not answer. Close this page and try again in a minute.'};
  if(m.none)return{c:'mute',t:'Unknown',s:'The wallet that made this coin is not known to the source.'};
  const d=(e.d||[]).filter(x=>x[5]!=null),a=d[0],L=m.l||[],bad=L.filter(x=>!(x.mc>=1e4)).length,o={...m,was:a&&Date.now()/DAY-a[0]>=2?a:null,bad};
  const sold=o.was&&o.was[5]>=1&&m.pct!=null&&m.pct<o.was[5]*.5;
  if(sold)return{...o,sold,c:'down',t:'The maker sold a lot',s:`From ${o.was[5]}% to ${pct(m.pct)} of all coins since ${day(o.was[0]*DAY)}.`};
  if(m.pct>15)return{...o,c:'down',t:'The maker owns a lot',s:`${pct(m.pct)} of all coins. Selling that can push the price down hard.`};
  if(L.length>=3&&bad/L.length>=.7)return{...o,c:'down',t:'Made many coins before',s:`${bad} of ${m.n>L.length?'the last ':''}${L.length} other coins are now worth almost nothing.`};
  if(L.length)return{...o,c:'am',t:`Made ${many(m.n,'other coin')}`,s:bad?`${bad} of them ${bad===1?'is':'are'} worth almost nothing now.`:'They still have some value.'};
  if(m.sol)return{...o,c:'mute',t:'No other coins found',s:'That is no proof of trust: a maker can use a new wallet each time.'};
  return{...o,c:m.pct>5?'am':'mute',t:m.pct==null?'Unknown':`The maker owns ${pct(m.pct)}`,s:'Other coins by this maker can only be looked up on Solana.'}}
const pct=v=>v==null?'unknown':v===0?'0%':v<.01?'under 0.01%':(v<1?+v.toFixed(2):+v.toFixed(1))+'%';

async function made(c,a){
  if(c==='solana'){
    const r=await get(`https://api.rugcheck.xyz/v1/tokens/${a}/report`);if(!r.creator)return{none:1};const sup=+r.token?.supply,pc0=sup>0?(+r.creatorBalance||0)/sup*100:null,l=(r.creatorTokens||[]).filter(x=>x.mint&&x.mint!==a).sort((x,y)=>Date.parse(y.createdAt)-Date.parse(x.createdAt)),o={sol:1,pct:pc0>100?null:pc0,n:l.length,l:[]};
    // The values of RugCheck are often far off, so they come from the pools themselves. No pool means nobody trades it.
    if(l.length){const t=l.slice(0,30),b={};for(const p of await get(DS+'solana/'+t.map(x=>x.mint).join(','))){const m=p.baseToken.address;if(!b[m]||(p.liquidity?.usd||0)>(b[m].liquidity?.usd||0))b[m]=p}
      o.l=t.map(x=>{const p=b[x.mint],q=p?.liquidity?.usd;return{at:Date.parse(x.createdAt)||0,s:p?.baseToken.symbol||x.mint.slice(0,4)+'…'+x.mint.slice(-4),mc:p?q!=null&&q<500?0:p.marketCap??p.fdv??0:null}})}
    return o}
  if(!GP[c])return{none:1};
  const s=Object.values((await get(`https://api.gopluslabs.io/api/v1/token_security/${GP[c]}?contract_addresses=${a}`)).result||{})[0];if(!s||!Object.keys(s).length)throw Error('empty');
  return!s.creator_address||s.creator_percent===undefined||s.creator_percent===''?{none:1}:{pct:+s.creator_percent*100}}

const S=new Map(),again=async f=>{try{return await f()}catch{await new Promise(r=>setTimeout(r,6e3));return f()}};
function load(c){
  const k=keyOf(c.c,c.a);let s=S.get(k);if(s&&Date.now()-s.at<9e5)return s;
  s={k,c,at:Date.now(),e:{x:handle(c.x),d:[],t0:c.t0||null,busy:1,...(c.rec||{})},A:{},m:null,open:s?.open||{},v:new Set()};S.set(k,s);const tell=()=>{for(const f of[...s.v])f()};
  s.ready=(async()=>{
    const[A,H]=await Promise.all([file(),k===PACK?get('/pack-tracker/history.json').catch(()=>null):null]),r=A[k];s.A=A;
    // The newest of both: what Radar knows and what the finder passed on.
    if(r){const mine=s.e,d=new Map([...(mine.d||[]),...(r.d||[])].map(x=>[x[0],x]));s.e={...mine,...r,x:r.x||mine.x,...(mine.xa>(r.xa||0)?{xa:mine.xa,f:mine.f,p:mine.p,j:mine.j}:{}),d:[...d.values()].sort((a,b)=>a[0]-b[0])}}
    if(H?.days){const d=new Map(s.e.d.map(x=>[x[0],[...x]]));for(const[t,x]of Object.entries(H.days)){const n=Math.round(Date.parse(t)/DAY),y=d.get(n)||[n,null,null,null,null,null,null];y[2]??=pos(x.holders);y[3]??=pos(x.x);d.set(n,y)}s.e.d=[...d.values()].sort((a,b)=>a[0]-b[0])}
    // PACK One checks followed coins on this device: their price and number of holders are days too.
    try{const h=JSON.parse(localStorage.getItem('pack.onesec')||'{}')[k]?.h;if(h?.length){const d=new Map(s.e.d.map(x=>[x[0],[...x]]));for(const x of h){const n=Math.floor(x.at/DAY),y=d.get(n)||[n,null,null,null,null,null,null];y[1]??=pos(x.p);y[2]??=pos(x.n);d.set(n,y)}s.e.d=[...d.values()].sort((a,b)=>a[0]-b[0])}}catch{}
    s.e.busy=!s.e.xa;tell();
    if(!s.e.x&&c.c&&c.a){const l=await get(DS+c.c+'/'+c.a).catch(()=>[]);for(const p of l){s.e.t0||=p.pairCreatedAt||null;for(const y of p.info?.socials||[])if(y.type==='twitter')s.e.x||=handle(y.url)}}
    if(s.e.x&&k!==PACK&&!(Date.now()-s.e.xa<12*36e5))try{Object.assign(s.e,await again(()=>readX(s.e.x)))}catch{}
    s.e.busy=0;tell()})().catch(()=>{s.e.busy=0;tell()});
  if(k!==PACK)again(()=>made(c.c,c.a)).catch(()=>({err:1})).then(m=>{s.m=m;tell()});
  return s}

const fig=(l,n)=>`<dl>${l.filter(Boolean).map(([a,b,x='',c=''])=>`<div><dt>${a}</dt><dd>${b}</dd>${x?`<small class="${c}">${x}</small>`:''}</div>`).join('')}</dl>${n?`<p class="n">${n}</p>`:''}`;
function socT(v,e){if(!v.at)return'';const w=e.d?.filter(x=>x[3]!=null)||[],z=w.at(-1),a=w.find(x=>z[0]-x[0]<=7),d=z&&a&&z[0]-a[0]>=1?z[3]-a[3]:null,mx=Math.max(v.r||0,v.q?.v||0)||1,bar=(t,x,c)=>`<div class="b"><span>${t}</span><b>${x<10?x.toFixed(1):int(x)}</b><i><i class="${c}" style="width:${Math.max(1.5,x/mx*100)}%"></i></i></div>`;
  return fig([['Followers on X',v.f?int(v.f):'Unknown',d==null?'':`${d<0?'−':'+'}${int(Math.abs(d))} in ${many(z[0]-a[0],'day')}`,d>0?'up':d<0?'down':''],['Last post',v.last?ago(v.last)+' ago':'–','@'+esc(v.x)],['Posts in 7 days',v.n+(v.cut?' or more':'')],v.j&&['Account age',ago(v.j),e.t0&&Date.now()-e.t0<60*DAY?`coin: ${ago(e.t0)}`:'']])
   +(v.r==null?'<p class="n">Too few posts to count reactions.</p>':`<h4>Reactions per post</h4><p class="n">Likes, reposts and replies per 1,000 followers, middle of the last ${e.p.length} posts</p>${bar('This coin',v.r,v.c==='am'?'am':'lime')}${v.q?bar(`${v.q.n} accounts of about the same size`,v.q.v,''):'<p class="n">There are not enough accounts of this size yet to compare with.</p>'}`)
   +(v.j&&e.t0&&Date.now()-e.t0<60*DAY&&e.t0-v.j>365*DAY?'<p class="n">⚠ The account is much older than the coin. It may have been used for something else before.</p>':'')
   +`<p class="n">Read ${ago(v.at)} ago. Activity can be bought, so this does not count in any score.</p>`}
function groT(v){if(!v.R.length)return'';const G=v.R.map(r=>r.l.map(x=>x[r.i]/r.l[0][r.i])),lo=Math.min(.9,...G.flat()),hi=Math.max(1.1,...G.flat()),t0=Math.min(...v.R.map(r=>r.l[0][0])),t1=Math.max(...v.R.map(r=>r.l.at(-1)[0]),t0+1),X=t=>4+(t-t0)/(t1-t0)*112,Y=y=>46-(y-lo)/(hi-lo)*42,f=x=>x.toFixed(1);
  return`<div class="g">${v.R.map((r,i)=>{const P=r.l.map((x,j)=>[X(x[0]),Y(G[i][j])]),q=P.at(-1);return`<div><span><b>${r.n}</b>${r.show?`<small>${int(r.v)} now</small>`:''}</span><svg viewBox="0 0 120 50" aria-hidden="true"><line x1="4" x2="116" y1="${f(Y(1))}" y2="${f(Y(1))}"/>${P.length>1?`<path d="M${P.map(p=>p.map(f).join(' ')).join('L')}"/>`:''}<circle cx="${f(q[0])}" cy="${f(q[1])}" r="3.5"/></svg><span class="${r.g==null?'mute':r.g>=.05?'up':r.g<=-.05?'down':''}">${r.g==null?'–':pc(r.g)}${r.g!=null?`<small>${r.days} days</small>`:''}</span></div>`}).join('')}</div><p class="n">Change in at most 7 days, all lines on the same scale. Last measured ${day(v.at)}. The app measures once a day.</p>`}
function makT(v){if(!('pct'in v))return'';return fig([['Maker still owns',pct(v.pct),v.was&&v.pct!=null?`${v.was[5]}% on ${day(v.was[0]*DAY)}`:''],v.sol&&['Other coins made',v.n?int(v.n):'None found']])
   +(v.l?.length?`<h4>${v.n>5?'Newest other coins':'Other coins'}</h4><ul>${v.l.slice(0,5).map(x=>`<li><span><b>${esc(x.s)}</b><small>${x.at?day(x.at):''}</small></span><span class="${x.mc>=1e4?'':'down'}">${x.mc==null?'Not traded':x.mc?usd(x.mc):'Empty pool'}<small>${x.mc==null?'no pool found':x.mc?'market cap now':'hardly any money in it'}</small></span></li>`).join('')}</ul>`:'')
   +'<p class="n">The maker is the wallet that created the coin. That can also be a launch site. A maker can use a new wallet each time.</p>'}
const CSS=`:host{display:block;color:inherit;font:inherit;--u:var(--up,var(--ok,#86e05c));--o:var(--down,var(--bad,#ff7b70));--w:var(--amber,var(--warn,#ffc65c));--l:var(--lime,#b8f22e);--e:color-mix(in srgb,currentColor 16%,transparent)}*{box-sizing:border-box;margin:0}
.up{color:var(--u)}.down{color:var(--o)}.am{color:var(--w)}.mute,small,.n,dt{color:color-mix(in srgb,currentColor 66%,transparent)}small.up{color:var(--u)}small.down{color:var(--o)}
h3{font:inherit;font-size:18px;font-weight:600;margin:0 0 2px}h4{font:inherit;font-weight:600;margin:16px 0 2px}details{border-top:1px solid var(--e)}details:last-child{border-bottom:1px solid var(--e)}summary{list-style:none;cursor:pointer;padding:13px 28px 13px 0;position:relative;min-height:44px;-webkit-tap-highlight-color:transparent}summary::-webkit-details-marker{display:none}summary:after{content:'';position:absolute;right:6px;top:20px;width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);opacity:.6}details[open]>summary:after{transform:rotate(225deg);top:25px}details.no>summary{cursor:default}details.no>summary:after{display:none}summary:focus-visible{outline:2px solid currentColor;outline-offset:2px;border-radius:6px}
summary small{display:block;font-size:13.5px}summary b{display:block;font-weight:600}summary span{display:block;font-size:14.5px;line-height:1.4}.in{padding:0 0 16px}
dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:4px 0 0}dt,small,.n{font-size:13.5px;line-height:1.4}dd{margin:0;font-weight:600;font-size:17px}.n{margin-top:10px}h4+.n{margin-top:0}
.b{display:grid;grid-template-columns:1fr auto;gap:5px 12px;margin-top:12px}.b b{font-weight:600}.b>i{grid-column:1/-1;height:8px;border-radius:4px;background:var(--e);overflow:hidden}.b i i{display:block;height:100%;border-radius:4px;background:color-mix(in srgb,currentColor 50%,transparent)}.b i .lime{background:var(--l)}.b i .am{background:var(--w)}
.g>div{display:grid;grid-template-columns:minmax(88px,1fr) minmax(50px,110px) 58px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--e)}.g>div:first-child{border:0}.g b,ul b{font-weight:600;display:block}.g small,ul small{display:block;font-weight:400}.g>div>span:last-child{text-align:right;font-weight:600}svg{display:block;width:100%}path{fill:none;stroke:var(--l);stroke-width:2;stroke-linejoin:round}circle{fill:var(--l)}line{stroke:currentColor;opacity:.3;stroke-dasharray:3 4}
ul{list-style:none;padding:0;margin-top:6px}li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--e);overflow-wrap:anywhere}li>span:last-child{text-align:right;flex:none}`;
// coin: {c: network, a: address, x: X account or link, t0: start of the pool, rec: saved days of the finder}
export function mount(el,coin){
  if(!el||!coin?.a)return;const k=keyOf(coin.c,coin.a),s=load(coin);if(el.dataset.pj===k&&el._pj===s)return;if(el._pj)el._pj.v.delete(el._f);el.dataset.pj=k;el._pj=s;
  const root=el.shadowRoot||el.attachShadow({mode:'open'});let was='';
  const f=el._f=()=>{if(!el.isConnected&&was){s.v.delete(f);return}const e=s.e,a=socials(e,s.A,k),g=growth(e),b=k===PACK?null:maker(s.m,e),B=[['soc','Socials',a,socT(a,e)],['gro','Is it really growing?',e.busy&&!e.d?.length?{c:'mute',t:'Loading…',s:''}:g,groT(g)],b&&['mak','Who made it?',b,makT(b)]].filter(Boolean),
    h=`<style>${CSS}</style>${coin.title===false?'':'<h3>Project check</h3><p class="n" style="margin:0 0 12px">Tap a line for the figures.</p>'}${B.map(([i,t,v,x])=>`<details data-i="${i}"${x?'':' class="no"'}${x&&s.open[i]?' open':''}><summary${x?'':' tabindex="-1"'}><small>${t}</small><b class="${v.c}">${esc(v.t)}</b>${v.s?`<span>${esc(v.s)}</span>`:''}</summary>${x?`<div class="in">${x}</div>`:''}</details>`).join('')}`;
    if(h===was)return;was=h;root.innerHTML=h;for(const d of root.querySelectorAll('details'))d.ontoggle=()=>{if(d.className==='no'){d.open=false;return}s.open[d.dataset.i]=d.open}};
  s.v.add(f);f()}
