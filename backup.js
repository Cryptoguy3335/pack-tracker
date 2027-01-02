// The backup of PACK and PACK One: what the visitor filled in, as one piece of text. Every part is checked again when it comes back.
// Both pages load this file, so a backup of one always fits the other.
window.PACKBK=(()=>{
const store={get(k,d){try{return JSON.parse(localStorage.getItem('pack.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('pack.'+k,JSON.stringify(v))}catch{}}};
const BK='PACK-BACKUP-1:',bkAdr=a=>typeof a==='string'&&/^0x[0-9a-f]{40}$/.test(a),bkNum=(lo,hi)=>v=>Number.isFinite(v)&&v>=lo&&v<=hi,bkStr=(v,n)=>typeof v==='string'&&v.length<=n,bkMany=f=>v=>Array.isArray(v)&&v.length<=500&&v.every(f),bkNamed=bkMany(w=>bkAdr(w?.a)&&bkStr(w.n,80)),bkOne=(...l)=>v=>l.includes(v);
const PARTS={myw:bkMany(bkAdr),mynot:bkMany(bkAdr),mine:bkNum(0,1e10),fomo:bkNamed,watch:bkNamed,alert:v=>bkNum(1e-18,1e9)(v?.b)&&bkNum(0,1e6)(v.p),amt:bkNum(0,1e12),goal:bkNum(0,1e12),goalX:bkNum(0,1e12),candle:bkOne(1,7,14,30),soldD:bkOne(1,7,30),list:v=>['top','fomo','watch','sold','profit'].includes(v),pjs:bkOne('ch','mc','vol'),
  proj:v=>bkMany(c=>bkStr(c?.s,80)&&bkStr(c.n,200)&&bkStr(c.note??'',200)&&bkStr(c.img??'',600)&&/^[a-z0-9_-]{1,40}$/.test(c.c)&&/^[A-Za-z0-9:_-]{3,120}$/.test(c.a)&&bkNum(0,1e12)(c.p0??0)&&bkNum(0,9e12)(c.at??0))(v)&&v.length<=30,
  onestart:v=>typeof v==='boolean',
  onevs:bkOne('','q','e'),
  oneplan:v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length<=500&&Object.entries(v).every(([k,p])=>bkStr(k,170)&&bkStr(p?.w??'',200)&&bkStr(p.x??'',200)&&bkNum(0,9e12)(p.at??0)),
  onetot:v=>!!v&&bkNum(0,9e12)(v.at)&&Number.isFinite(v.b)&&Array.isArray(v.d)&&v.d.length<=900&&v.d.every(x=>bkNum(0,9e12)(x?.t)&&Number.isFinite(x.v)&&Number.isFinite(x.b))&&bkMany(x=>bkNum(0,9e12)(x?.t)&&bkStr(x.k,170)&&bkStr(x.s,80)&&Number.isFinite(x.n)&&Number.isFinite(x.u))(v.ch)&&!!v.a&&typeof v.a==='object'&&bkMany(x=>bkNum(0,1e18)(x?.n)&&bkNum(0,1e12)(x.p)&&bkStr(x.s,80))(Object.values(v.a)),
  onelog:bkMany(c=>bkStr(c?.s,80)&&bkStr(c.n??'',200)&&bkStr(c.note??'',200)&&bkStr(c.img??'',600)&&bkStr(c.why??'',40)&&bkStr(c.x??'',200)&&/^[a-z0-9_-]{1,40}$/.test(c.c)&&/^[A-Za-z0-9:_-]{3,120}$/.test(c.a)&&bkNum(0,1e12)(c.p0??0)&&bkNum(0,1e12)(c.p1??0)&&bkNum(0,9e12)(c.at??0)&&bkNum(0,9e12)(c.end)),
  coins:bkMany(c=>bkStr(c?.s,80)&&bkStr(c.n,200)&&/^[a-z0-9_-]{1,40}$/.test(c.c)&&/^[A-Za-z0-9:_-]{3,120}$/.test(c.a)&&bkNum(0,1e18)(c.v)&&bkNum(0,1e12)(c.p??0)&&(c.ch==null||Number.isFinite(c.ch)))};
function bkMake(){
  const d={},skip=[];for(const k in PARTS){const v=store.get(k,null);if(v===null)continue;if(PARTS[k](v))d[k]=v;else skip.push({myw:'wallets',fomo:'FOMO list',watch:'watchlist',coins:'coins',proj:'projects'}[k]||'a setting')}
  return{skip,t:BK+btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({at:Date.now(),k:Object.keys(PARTS),d}))))};
}
function bkRead(t){
  const m=t.replace(/\s+/g,'').match(/PACK-BACKUP-1:([A-Za-z0-9+/=]+)/);if(!m)throw Error('This is not a backup from this page.');
  let o;try{o=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0))))}catch{throw Error('This backup is not complete. Copy the whole text again.')}
  const d={};for(const k in PARTS)if(o?.d&&Object.hasOwn(o.d,k)){if(!PARTS[k](o.d[k]))throw Error('This backup is damaged, so nothing was changed.');d[k]=o.d[k]}
  if(!Object.keys(d).length)throw Error('This backup is empty.');
  // A part that did not exist yet when the backup was made is left alone on this device.
  return{d,at:o.at,k:Array.isArray(o.k)?o.k:Object.keys(PARTS).filter(k=>k!=='proj'&&k!=='pjs')};
}
// What was found, in words.
function bkWhat({d,at}){const n=(l,a,b)=>l?.length?[`${l.length} ${l.length===1?a:b}`]:[],f=[...n(d.myw,'wallet','wallets'),...n(d.fomo,'FOMO holder','FOMO holders'),...n(d.watch,'wallet on your watchlist','wallets on your watchlist'),...n(d.coins,'coin','coins'),...n(d.proj,'project','projects'),...n(d.onelog,'coin in your logbook','coins in your logbook')];
  return`Found: ${f.length?f.join(', '):'only settings'}.\n${bkNum(1e12,9e12)(at)?'Saved on '+new Date(at).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})+'. ':''}This replaces what is on this device now.`}
function bkApply({d,k}){for(const p in PARTS){if(p in d)store.set(p,d[p]);else if(k.includes(p))try{localStorage.removeItem('pack.'+p)}catch{}}
  // PACK One must not read the swap as coins you stopped following.
  store.set('onemine',store.get('proj',[]))}
// The copy is locked with a password: a key made from it (PBKDF2) and AES-GCM. Nobody can open it without, us included. Older copies without a password still work.
const SEAL='PACK-BACKUP-2:',ITER=600000,MIN=8,b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},sealed=t=>/PACK-BACKUP-2:/.test(t.replace(/\s+/g,''));
const keyOf=async(pw,salt,use)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITER},await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.trim().normalize('NFC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,[use]);
async function seal(t,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(pw,salt,'encrypt'),new TextEncoder().encode(t))),o=new Uint8Array(28+c.length);o.set(salt);o.set(iv,16);o.set(c,28);return SEAL+b64(o)}
async function unseal(t,pw){const m=t.replace(/\s+/g,'').match(/PACK-BACKUP-2:([A-Za-z0-9+/=]+)/);let u;try{u=Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0));if(u.length<45)throw 0}catch{throw Error('This backup is not complete. Copy the whole text again.')}
  try{return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(16,28)},await keyOf(pw,u.slice(0,16),'decrypt'),u.slice(28)))}catch{throw Error('This password does not fit, or the backup is not complete.')}}
// The same form in both apps. K: new password, S: status, F: the paste part, T: text, W: its password, I: what was found, R: the button.
function form(g){const $=g;let found=null,turn=0;
  const clear=()=>{found=null;turn++;$('bkI').textContent='';$('bkI').classList.remove('down');$('bkR').disabled=true;$('bkR').textContent='Restore'},say=(t,bad)=>{$('bkI').textContent=t;$('bkI').classList.toggle('down',!!bad)};
  const show=open=>{$('bkF').hidden=!open;$('bkP').setAttribute('aria-expanded',open);$('bkT').value=$('bkW').value='';$('bkT').readOnly=false;$('bkWL').hidden=true;$('bkR').hidden=false;clear()};
  const ready=r=>{found=r;$('bkR').textContent='Restore';$('bkR').disabled=false;say(bkWhat(r))};
  async function copy(){const pw=$('bkK').value;if(pw.trim().length<MIN){$('bkS').textContent=`Choose a password of at least ${MIN} characters first.`;$('bkK').focus();return}
    show(false);const{t,skip}=bkMake(),w=(skip.length?`Not included, because it could not be read: ${skip.join(', ')}. `:'')+'Paste it in a note or a message to yourself, and keep the password somewhere else. Without it nobody can open this backup.';$('bkC').disabled=true;$('bkS').textContent='Locking your backup…';
    const job=seal(t,pw);let done=false;
    // Safari only copies when it is asked during the tap itself, so it gets the promise and not the finished text.
    try{await(window.ClipboardItem&&navigator.clipboard.write?navigator.clipboard.write([new ClipboardItem({'text/plain':job.then(x=>new Blob([x],{type:'text/plain'}))})]):job.then(x=>navigator.clipboard.writeText(x)));done=true}catch{}
    try{const x=await job;store.set('onebk',Date.now());if(done){$('bkS').textContent='Copied ✓ '+w;$('bkK').value=''}else{$('bkF').hidden=false;$('bkR').hidden=true;$('bkT').value=x;$('bkT').readOnly=true;$('bkT').select();$('bkS').textContent='Copying did not work by itself. Copy the text below. '+w}}catch{$('bkS').textContent='The backup could not be locked on this device, so nothing was copied.'}
    $('bkC').disabled=false}
  function text(){if($('bkT').readOnly)return;clear();const t=$('bkT').value,l=sealed(t);$('bkWL').hidden=!l;if(!t.trim())return;if(l){say('This backup is locked. Fill in its password.');$('bkR').textContent='Open';$('bkR').disabled=!$('bkW').value.trim();return}try{ready(bkRead(t))}catch(x){say(x.message,1)}}
  async function go(){if(found){bkApply(found);location.reload();return}const n=++turn;$('bkR').disabled=true;say('Opening…');try{const r=bkRead(await unseal($('bkT').value,$('bkW').value));if(n===turn)ready(r)}catch(x){if(n===turn){say(x.message,1);$('bkR').disabled=false}}}
  $('bkC').onclick=copy;$('bkP').onclick=()=>{const o=$('bkF').hidden||$('bkT').readOnly;show(o);if(o){$('bkS').textContent='';$('bkT').focus()}};$('bkT').oninput=$('bkW').oninput=text;$('bkR').onclick=go;$('bkW').onkeydown=e=>{if(e.key==='Enter'&&!$('bkR').disabled)go()};return{close:()=>{show(false);$('bkS').textContent=$('bkK').value=''}}}
return{make:bkMake,read:bkRead,apply:bkApply,seal,unseal,form}
})();
