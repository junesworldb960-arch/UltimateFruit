(()=>{
'use strict';
if(window.NexusAccount)return;
// Keep legacy launchers quiet even when an older HTML page was served from cache.
try{const style=document.createElement('style');style.textContent='header #connection,header #profileGreeting{display:none!important}body:has(#nxLegacyAccount) #logInOpen,body:has(#nxLegacyAccount) #accountOpen{display:none!important}';(document.head||document.documentElement).append(style)}catch{}
const key='nexus.identity.v1',guest={id:'guest',kind:'guest',name:'Guest'},profiles='nexus.localProfiles.v1',vaultKey='nexus.cloudVault.v1';
const read=(k,d,store=localStorage)=>{try{return JSON.parse(store.getItem(k))??d}catch{return d}};
const vault=()=>read(vaultKey,{}),legacy=id=>Object.values(vault()).some(a=>a?.id===id);
const list=()=>{const a=read(profiles,[]);return Array.isArray(a)?a.filter(v=>/^local-[a-f0-9-]{36}$/.test(v?.id)):[]};
const readCookie=n=>{try{const m=document.cookie.match(new RegExp('(?:^|; )'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'=([^;]*)'));return m?JSON.parse(decodeURIComponent(m[1])):null}catch{return null}};
const writeCookie=(n,v)=>{try{if(location.protocol==='http:'||location.protocol==='https:'){if(v===null)document.cookie=n+'=; max-age=0; path=/; SameSite=Lax';else document.cookie=n+'='+encodeURIComponent(JSON.stringify(v))+'; max-age=31536000; path=/; SameSite=Lax'}}catch{}};
let identity=read(key,null,localStorage)||readCookie('nexus_id')||read(key,guest,sessionStorage);
try{if(identity&&identity.kind!=='guest'){localStorage.setItem(key,JSON.stringify(identity));writeCookie('nexus_id',identity)}}catch{}
if(identity?.id!=='guest'&&!/^(cloud|local)-[a-f0-9-]{36}$/.test(identity?.id)&&!/^google-[a-zA-Z0-9_-]{1,64}$/.test(identity?.id)||typeof identity?.name!=='string')identity=guest;
if(legacy(identity.id))identity={...identity,kind:'device'};
// Account-scoped storage. A running page keeps the identity it started with.
function ownStorageKey(k,id=identity.id){
 k=String(k)
 if(id==='guest')return k
 const stamp='.account.'+id
 if(k.includes(stamp))return k
 return k+stamp
}
const isCredentialKey=k=>/token|password|passphrase|secret|auth[-.:_]|clientid|apikey|api.key|session|accounts|profiles|vault\.v1|remember|identity|google.*user|activeuser|nexus-user/i.test(k)
const isGuestGameKey=k=>/^(nexus\.(?!identity|cloudVault|localProfiles|sync\.)|nexus273launcher|orbit[._]|op\.|oi_|ap_|cp_|kp_|wp_|vp_|voxelcraft\.|vale\.|twenty-four-lab-|studio24\.|chess-studio-v[13]|ks-user-|keystory-|keystory_|wordwise-|nile-atlas-|hca[-.]|trivia\.|pulse\.|four\.|dead-signal-)/i.test(k)&&!k.includes('.account.')&&!/^(ks-user-nexus-|chess-studio-v3:account:nexus-)(?!@)/.test(k)
function dataKeys(store,id=identity.id){
 const rows=[]
 for(let i=0;i<store.length;i++){
  const k=store.key(i)
  if(k&&(id==='guest'?isGuestGameKey(k):k===ownStorageKey(k,id))&&!isCredentialKey(k))rows.push(k)
 }
 return rows
}
function legacyProfileKey(k,id){
 // These two engines already used stable IDs in their own save names.
 const chess='chess-studio-v3:account:nexus-'+id.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,48)+':'
 const typing='ks-user-nexus-'+id.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,32)+'-'
 return k.startsWith(chess)||k.startsWith(typing)
}
function profileStorage(store){
 const methods={
  getItem(k){const scoped=ownStorageKey(k);let value=store.getItem(scoped)
   if(value===null&&identity.id!=='guest'&&legacyProfileKey(String(k),identity.id)){
    value=store.getItem(String(k));if(value!==null)try{store.setItem(scoped,value)}catch{}
   }
   return value},
  setItem(k,v){store.setItem(ownStorageKey(k),String(v))},
  removeItem(k){store.removeItem(ownStorageKey(k))},
  key(i){const k=dataKeys(store)[i];return k??null},
  clear(){for(const k of dataKeys(store))store.removeItem(k)}
 }
 return new Proxy(methods,{
  get(target,k){if(k==='length')return dataKeys(store).length;if(typeof k==='symbol')return Reflect.get(target,k);return Object.hasOwn(target,k)?target[k]:target.getItem(k)??undefined},
  set(target,k,v){target.setItem(k,v);return true},
  deleteProperty(target,k){target.removeItem(k);return true}
 })
}
function browserStore(name){
 try{return window[name]}catch{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
}
window.OrbitStorage=profileStorage(browserStore('localStorage'))
window.OrbitSession=profileStorage(browserStore('sessionStorage'))
function exportProfileData(){
 const out=Object.create(null)
 for(const k of dataKeys(localStorage)){
  if(/sync.pending|\.account\.[^\.]+\.account\./.test(k))continue
  const raw=localStorage.getItem(k);if(typeof raw!=='string')continue
  let base=identity.id==='guest'?k:k.replace('.account.'+identity.id,'.account.@')
  if(identity.id!=='guest'){
   base=base.replace('ks-user-nexus-'+identity.id.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,32)+'-','ks-user-nexus-@-').replace('chess-studio-v3:account:nexus-'+identity.id.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,48)+':','chess-studio-v3:account:nexus-@:')
  }
  if(!isGuestGameKey(base.replace('.account.@','')))continue
  // Keep account credentials, local password stores and encrypted login records out of progress backups.
  if(/(?:refresh_token|access_token|password_hash|passwordHash|apiKey|passphrase|"salt"\s*:|"hash"\s*:)/i.test(raw))continue
  out[base]=raw
 }
 return out
}
function destinationProgressKey(k){
 const id=identity.id,sanitized=id.replace(/[^a-zA-Z0-9_-]/g,'')
 k=k.replace('ks-user-nexus-@-','ks-user-nexus-'+sanitized.slice(0,32)+'-').replace('chess-studio-v3:account:nexus-@:','chess-studio-v3:account:nexus-'+sanitized.slice(0,48)+':')
 if(k.includes('.account.@'))return k.replace('.account.@',id==='guest'?'':'.account.'+id)
 if(k.startsWith('studio24.'))return ownStorageKey('studio24.')+k.slice('studio24.'.length)
 const arena=k.match(/^(nexus\.arena\.[^.]+)(\.(?:stk|history))$/)
 return arena?ownStorageKey(arena[1])+arena[2]:ownStorageKey(k)
}
function importProfileData(payload){
 if(!payload||payload.format!=='orbit-progress-2'||!payload.data||typeof payload.data!=='object'||Array.isArray(payload.data))throw Error('Select a valid Orbit progress backup.')
 const rows=Object.entries(payload.data)
 if(rows.length>30000||JSON.stringify(payload.data).length>8*1024*1024)throw Error('Backup exceeds the supported size.')
 const entries=rows.filter(([k,v])=>typeof v==='string'&&k.length<=600&&(!k.includes('.account.')||k.includes('.account.@')&&!k.replace('.account.@','').includes('.account.'))&&!isCredentialKey(k)&&isGuestGameKey(k.replace('.account.@',''))&&!/(?:refresh_token|access_token|password_hash|passwordHash|apiKey|passphrase|"salt"\s*:|"hash"\s*:)/i.test(v))
 const applied=[]
 try{
  for(const [k,v] of entries){const target=destinationProgressKey(k);applied.push([target,localStorage.getItem(target)]);localStorage.setItem(target,v)}
 }catch(e){
  for(const [k,v] of applied.reverse())try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}
  throw Error('Browser storage is full. Import cancelled.')
 }
 return entries.length
}

function syncOriginalGames(id){
 const signedIn=id&&id.kind!=='guest'&&id.id!=='guest';
 // Shared active user marker for any app
 try{
  if(signedIn)localStorage.setItem('orbit.activeUser',JSON.stringify({id:id.id,name:id.name,email:id.email||'',kind:id.kind}));
  else localStorage.removeItem('orbit.activeUser');
 }catch{}
 // KeyStory automatic sign-in bridge
 try{
  const ksAccKey='ks-local-accounts-v1',ksSessKey='ks-local-session-v1';
  if(signedIn){
   let users={};try{users=JSON.parse(localStorage.getItem(ownStorageKey(ksAccKey,id.id))||'{}')}catch{}
   const uid='nexus-'+String(id.id).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,32);
   users['nexus:'+id.id]={id:uid,provider:id.kind==='google'||id.provider==='google'?'google':'nexus',name:String(id.name||'Player').slice(0,32),email:String(id.email||'').slice(0,254)};
   localStorage.setItem(ownStorageKey(ksAccKey,id.id),JSON.stringify(users));
   localStorage.setItem(ownStorageKey(ksSessKey,id.id),uid);
  }else{
   const cur=localStorage.getItem(ksSessKey)||'';
   if(cur.startsWith('nexus-'))localStorage.removeItem(ksSessKey);
  }
 }catch{}
 // Chess Studio automatic sign-in bridge
 try{
  if(signedIn){
   localStorage.setItem(ownStorageKey('chess-studio-nexus-user',id.id),JSON.stringify({id:id.id,name:id.name,email:id.email||'',kind:id.kind}));
   sessionStorage.setItem(ownStorageKey('chess-studio-guest-name',id.id),id.name);
   sessionStorage.removeItem(ownStorageKey('chess-studio-tab-guest-override-v3',id.id));
  }else{
   localStorage.removeItem('chess-studio-nexus-user');
   sessionStorage.removeItem('chess-studio-guest-name');
  }
 }catch{}
}
syncOriginalGames(identity);
function unifyLegacyControls(){
 if(!document.body)return;
 const root=document.createElement('style');root.textContent='[data-nx-legacy-auth]{display:none!important}#nxLegacyAccount{white-space:nowrap;max-width:100%;font:inherit;padding:8px 12px;border:1px solid currentColor;border-radius:9px;background:transparent;color:inherit;cursor:pointer}';
 document.head.append(root);
 const path=location.pathname;
 if(path.includes('/apps/calculator/')){const login=document.getElementById('accountLogin'),create=document.getElementById('accountCreate');if(login)login.textContent='Unlock saved AI key';if(create)create.textContent='Create an encrypted key vault';return}
 const selectors=path.includes('/apps/four/')?'#logInOpen,#accountOpen':path.includes('/apps/keystory/')?'.account-quick,.account-wrap,.ks-auth-button':path.includes('/apps/chess/')?'#profile-entry':null;
 if(!selectors)return;
 const refresh=()=>{
  const legacy=[...document.querySelectorAll(selectors)];
  if(!legacy.length)return;
  for(const x of legacy)x.dataset.nxLegacyAuth='true';legacy[0].closest('.account-actions')?.removeAttribute('data-pending');
  let b=document.getElementById('nxLegacyAccount');
  if(!b){b=document.createElement('button');b.id='nxLegacyAccount';b.type='button';b.onclick=()=>show();legacy[0].before(b)}
  b.textContent=identity.kind==='guest'?'Nexus account':identity.name;
 };
 refresh();const observer=new MutationObserver(()=>{if(!document.getElementById('nxLegacyAccount')||[...document.querySelectorAll(selectors)].some(x=>!x.hasAttribute('data-nx-legacy-auth')))refresh()});
 observer.observe(document.body,{childList:true,subtree:true});
}
document.addEventListener('DOMContentLoaded',unifyLegacyControls,{once:true});
const scope=k=>ownStorageKey(k);
// Orbit mission ledger. One browser-local record per selected player.
const orbitMission=(()=>{
 const ledgerKey='orbit.missions.v1',num=v=>Number.isFinite(+v)?Math.min(1e12,Math.max(0,Math.floor(+v))):0,today=()=>{
  const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 },weekStart=()=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const counters=['rounds','wins','hard','seconds','xp','puzzles','solo','perfect','gifts','songs','voyages','arcadeWins','rift'];
 const blank=()=>({apps:[],games:[],unique:[],...Object.fromEntries(counters.map(k=>[k,0]))});
 const init=()=>{const s={v:1,days:{},all:blank(),credits:0,owned:['original'],equipped:'original',claimed:{},journal:[]};try{const a=JSON.parse(window.OrbitStorage.getItem('orbit.profile.activity.v2')||'{}');for(const [id,row] of Object.entries(a)){if(/^[a-z0-9-]+$/.test(id)&&num(row?.visits)>0&&s.all.apps.length<27){s.all.apps.push(id);s.all.seconds+=num(row.seconds)}}}catch{}return s};
 function readLedger(){
  try{const s=JSON.parse(window.OrbitStorage.getItem(ledgerKey)||'null');if(s?.v===1&&s.days&&s.all&&s.claimed&&Array.isArray(s.owned)&&Array.isArray(s.journal)){const row=v=>{const result=blank();for(const k of counters)result[k]=num(v?.[k]);for(const [k,cap] of [['apps',27],['games',100],['unique',5000]])if(Array.isArray(v?.[k]))result[k]=[...new Set(v[k].filter(x=>typeof x==='string').map(x=>x.slice(0,190)))].slice(0,cap);return result};s.all=row(s.all);s.days=Object.fromEntries(Object.entries(s.days).filter(([k])=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort(([a],[b])=>a.localeCompare(b)).slice(-35).map(([k,v])=>[k,row(v)]));s.credits=num(s.credits);s.owned=[...new Set(['original',...s.owned.filter(x=>typeof x==='string').slice(0,6)])];if(!s.owned.includes(s.equipped))s.equipped='original';s.journal=s.journal.filter(x=>x&&typeof x.name==='string'&&Number.isFinite(x.delta)&&Number.isFinite(x.date)).slice(0,40);return s}}catch{}
  return init();
 }
 function store(s){try{window.OrbitStorage.setItem(ledgerKey,JSON.stringify(s));return true}catch{return false}}
 const setAdd=(a,k,cap=5000)=>{if(!k||a.includes(k)||a.length>=cap)return false;a.push(k);return true};
 const event=(name,p={})=>{
  // Event labels and keys are bounded to prevent a long session from bloating saves.
  let s=readLedger(),day=today(),d=s.days[day]||(s.days[day]=blank()),all=s.all;
  const count=(row,k,n=1)=>row[k]=num(row[k])+num(n);
  if(name==='activity'){
   if(!/^[a-z0-9-]{1,40}$/.test(p.app||''))return;
   for(const row of [d,all]){if(p.visit)setAdd(row.apps,p.app,27);count(row,'seconds',Math.min(300,num(p.seconds)))}
  }else if(name==='xp'){for(const row of [d,all])count(row,'xp',Math.min(5000,num(p.amount)))}
  else if(name==='round'){
   if(!/^[a-z0-9_-]{1,40}$/.test(p.game||''))return;
   for(const row of [d,all]){count(row,'rounds');setAdd(row.games,p.game,100);if(p.win){count(row,'wins');if(p.arcade)count(row,'arcadeWins');if(+p.difficulty===3)count(row,'hard')}}
  }else if(['puzzle','perfect','gift','song','voyage','rift'].includes(name)){
   const k=name+':'+String(p.id??'').slice(0,180);if(k.endsWith(':'))return;
   for(const row of [d,all]){
    const stat=({puzzle:'puzzles',perfect:'perfect',gift:'gifts',song:'songs',voyage:'voyages',rift:'rift'})[name];
    if(setAdd(row.unique,k))count(row,stat);
    if(name==='puzzle'&&p.solo&&setAdd(row.unique,'solo:'+k))count(row,'solo');
   }
  }else return;
  const dates=Object.keys(s.days).sort();while(dates.length>35)delete s.days[dates.shift()];
  store(s);
 };
 const defs={
  daily:[
   ['explore','World hop','Visit 3 different Orbit apps.','apps',3,35,''],
   ['warmup','Arcade warm-up','Finish 3 ranked Mega Arcade rounds.','rounds',3,40,'arcade'],
   ['victory','One victory','Win a ranked Mega Arcade round.','wins',1,45,'arcade'],
   ['numbers','Number explorer','Solve a new 4Nums or Summit board today.','puzzles',1,35,'summit'],
   ['clean','Clean solution','Solve a 4Nums or Summit board without hints.','solo',1,45,'four'],
   ['focus','Focus session','Spend 5 minutes in visible Orbit apps.','seconds',300,30,'zen'],
   ['rift-one','Rift patrol','Clear one Riftbound Omega sector.','rift',1,45,'riftbound']
  ],
  weekly:[
   ['tour','Grand tour','Visit 8 different apps this week.','apps',8,100,''],
   ['marathon','Arcade marathon','Finish 12 ranked arcade rounds.','rounds',12,120,'arcade'],
   ['win5','Five victories','Win 5 ranked arcade rounds.','wins',5,160,'arcade'],
   ['variety','Variety challenge','Finish rounds in 5 different arcade games.','games',5,130,'arcade'],
   ['logic','Logic master','Solve 5 distinct number boards unaided.','solo',5,180,'summit'],
   ['pilot','Perfect pilot','Earn all three stars in 2 distinct Gravity Drift sectors.','perfect',2,150,'drift'],
   ['hard','Hard mode','Win 2 ranked Hard arcade rounds.','hard',2,180,'arcade'],
   ['composer','Composer','Save 2 original melodies in the songbook.','songs',2,100,'music'],
   ['rift-three','Rift expedition','Clear 3 different Riftbound sectors.','rift',3,150,'riftbound']
  ],
  career:[
   ['first','First steps','Visit an Orbit app.','apps',1,25,''],
   ['ten','Explorer','Visit 10 different Orbit apps.','apps',10,130,''],
   ['all23','Orbit passport','Visit 23 Orbit apps.','apps',23,350,''],
   ['all26','Complete atlas','Visit 26 Orbit apps.','apps',26,500,''],
   ['all27','Frontier explorer','Visit all 27 Orbit apps.','apps',27,600,''],
   ['25','Arcade regular','Finish 25 ranked arcade rounds.','rounds',25,150,'arcade'],
   ['10wins','Champion','Win 10 ranked arcade rounds.','wins',10,250,'arcade'],
   ['50wins','Master of play','Win 50 ranked arcade rounds.','wins',50,500,'arcade'],
   ['hard5','Elite','Win 5 ranked Hard arcade rounds.','hard',5,300,'arcade'],
   ['games10','Arcade collector','Finish rounds in 10 different Mega Arcade games.','games',10,200,'arcade'],
   ['puzzle10','Puzzle apprentice','Solve 10 distinct number puzzles.','puzzles',10,150,'summit'],
   ['solo25','Unaided genius','Solve 25 distinct puzzles without hints.','solo',25,400,'four'],
   ['pilot5','Star navigator','Perfect 5 different Gravity Drift sectors.','perfect',5,250,'drift'],
   ['voyage','Trailblazer','Complete a Voxelcraft beacon run.','voyages',1,100,'voxel'],
   ['music','Songwriter','Save your first custom song.','songs',1,70,'music'],
   ['advent','Holiday collector','Open 10 eligible Advent doors.','gifts',10,120,'christmas'],
   ['time','One hour of Orbit','Spend 60 minutes in visible apps.','seconds',3600,150,''],
   ['rift-nine','Omega pilot','Clear 9 distinct Riftbound Omega sectors.','rift',9,350,'riftbound']
  ]
 };
 const skins=[
  {id:'original',name:'Original',price:0,colors:null,description:'The three original remaster palettes.'},
  {id:'glacier',name:'Glacier',price:90,colors:{accent:'#8bdefb',head:'#bdefff',body:'#60bdde',light:'#e2f8ff',dark:'#24516f',trim:'#76caed',trail:'#bcf6ff'},description:'Cool cyan and ice-blue player colors.'},
  {id:'sunset',name:'Solar Flare',price:180,colors:{accent:'#ffc17b',head:'#ffe3a2',body:'#ee9a56',light:'#fff3cc',dark:'#8e4032',trim:'#ffaf69',trail:'#ffe0a5'},description:'Amber, copper and warm golden highlights.'},
  {id:'orchid',name:'Orchid',price:260,colors:{accent:'#d1a5ff',head:'#ead2ff',body:'#ae81e4',light:'#faeaff',dark:'#583f86',trim:'#bd99f8',trail:'#f4befa'},description:'Lilac and violet arcade vehicles.'},
  {id:'aurora',name:'Aurora',price:400,colors:{accent:'#7fffe5',head:'#a4ffe9',body:'#48d9bb',light:'#e4fff7',dark:'#1d6661',trim:'#79efd6',trail:'#a4f5e7'},description:'Bright seafoam with luminous teal detailing.'},
  {id:'crimson',name:'Crimson Comet',price:550,colors:{accent:'#ff9db1',head:'#ffd2d8',body:'#eb6c8a',light:'#fff0f0',dark:'#803b5a',trim:'#ff8fa9',trail:'#ffc4d0'},description:'Rose and coral with deep red detailing.'}
 ];
 function sumPeriod(s,period){
  if(period==='career')return s.all;const now=today();if(period==='daily')return s.days[now]||blank();
  const out=blank(),start=weekStart();for(const [date,row] of Object.entries(s.days)){if(date<start||date>now)continue;for(const k of counters){if(['puzzles','solo','perfect','gifts','songs','voyages','rift'].includes(k))continue;out[k]+=num(row[k])}for(const k of ['apps','games','unique'])for(const item of row[k]||[])setAdd(out[k],item); }
  for(const [k,prefix] of Object.entries({puzzles:'puzzle:',solo:'solo:puzzle:',perfect:'perfect:',gifts:'gift:',songs:'song:',voyages:'voyage:',rift:'rift:'}))out[k]=out.unique.filter(v=>v.startsWith(prefix)).length;
  return out;
 }
 function tasks(s,period){
  const row=sumPeriod(s,period),stamp=period==='career'?'career':period==='daily'?today():weekStart();
  return defs[period].map(([id,title,desc,metric,goal,reward,app])=>{const key=period+':'+stamp+':'+id,n=Array.isArray(row[metric])?row[metric].length:num(row[metric]);return{key,title,desc,goal,value:Math.min(goal,n),reward,metric,app,claimed:!!s.claimed[key],ready:n>=goal&&!s.claimed[key]}});
 }
 const snapshot=()=>{const s=readLedger();return {credits:s.credits,owned:s.owned,equipped:s.equipped,days:today(),week:weekStart(),career:s.all,missions:{daily:tasks(s,'daily'),weekly:tasks(s,'weekly'),career:tasks(s,'career')},skins,journal:s.journal}};
 function claim(key){
  const s=readLedger(),t=['daily','weekly','career'].flatMap(period=>tasks(s,period)).find(t=>t.key===key);if(!t?.ready)throw Error('This mission is not ready to claim.');
  s.credits+=t.reward;s.claimed[t.key]=true;s.journal.unshift({name:t.title,delta:t.reward,date:Date.now()});s.journal=s.journal.slice(0,40);
  if(!store(s))throw Error('Browser storage is full. Reward not saved.');return t.reward;
 }
 function claimAll(){const s=readLedger(),ready=['daily','weekly','career'].flatMap(p=>tasks(s,p)).filter(x=>x.ready);let earned=0;for(const t of ready){earned+=t.reward;s.claimed[t.key]=true;s.journal.unshift({name:t.title,delta:t.reward,date:Date.now()})}
  s.credits+=earned;s.journal=s.journal.slice(0,40);if(!store(s))throw Error('Reward could not be saved.');return earned;
 }
 function equip(id){
  const s=readLedger(),skin=skins.find(v=>v.id===id);if(!skin)throw Error('Unknown player skin.');
  if(!s.owned.includes(id)){if(s.credits<skin.price)throw Error('Not enough credits. Complete missions first.');s.credits-=skin.price;s.owned.push(id);s.journal.unshift({name:skin.name+' unlocked',delta:-skin.price,date:Date.now()});s.journal=s.journal.slice(0,40)}
  s.equipped=id;if(!store(s))throw Error('Skin could not be saved.');return skin;
 }
 return {event,snapshot,claim,claimAll,equip,palette:()=>skins.find(v=>v.id===readLedger().equipped)?.colors||null};
})();
window.OrbitProgress=orbitMission;

const verified=x=>x&&typeof x.username==='string'&&((/^cloud-[a-f0-9-]{36}$/.test(x.id)&&x.provider!=='google')||(/^google-[a-zA-Z0-9_-]{1,64}$/.test(x.id)&&x.provider==='google'));
const account=x=>({id:x.id,kind:'cloud',name:x.username,provider:x.provider==='google'?'google':'password',...(x.provider==='google'?{email:x.email||'',picture:x.picture||''}:{})});
const isGoogleProfile=x=>x.kind==='google'||x.provider==='google'||/^google-/.test(x.id);
let lastError='',confirmed=false,switchingAccount=false;

// Resolve root prefix dynamically from this script's own src so relative links work at any depth
const selfScript=document.currentScript||document.querySelector('script[src*="account.js"]');
const rootPrefix=(()=>{
 try{
  if(selfScript?.hasAttribute('data-standalone'))return '../../';
  const src=selfScript?.getAttribute('src')||'./account.js';
  const idx=src.lastIndexOf('account.js');
  return idx>=0?src.slice(0,idx):'./';
 }catch{return './'}
})();
const standalone=selfScript?.hasAttribute('data-standalone');
const isHome=(()=>{
 if(standalone)return false;
 try{
  const p=location.pathname.replace(/\\/g,'/');
  return rootPrefix==='./'&&(p.endsWith('/index.html')||p.endsWith('/')||!/\/apps\//i.test(p));
 }catch{return false}
})();

// Global Nexus XP & Level system scoped to the signed-in account
const xpKey=()=>scope('nexus.globalXp.v1');
const checkinKey='orbit.dashboard.checkins.v1';
function checkinDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function streakSnapshot(record=false){
 const now=new Date(),today=checkinDate(now);let saved=[];try{saved=JSON.parse(window.OrbitStorage.getItem(checkinKey)||'[]')}catch{}
 const dates=new Set((Array.isArray(saved)?saved:[]).filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&x<=today));
 try{const history=JSON.parse(window.OrbitStorage.getItem('orbit.missions.v1')||'{}');for(const [d,row] of Object.entries(history.days||{}))if(row?.apps?.length&&d<=today)dates.add(d)}catch{}
 if(record){dates.add(today);try{window.OrbitStorage.setItem(checkinKey,JSON.stringify([...dates].sort().slice(-400)))}catch{return {streak:0,days:[...dates],rewards:[]}}}
 let day=new Date(now);day.setHours(12,0,0,0);if(!dates.has(today))day.setDate(day.getDate()-1);
 let streak=0;while(dates.has(checkinDate(day))){streak++;day.setDate(day.getDate()-1)}
 const rewards=[[3,75],[7,175],[14,350],[30,900]];
 if(record)for(const [goal,xp] of rewards)if(streak>=goal)awardXP(xp,goal+'-day check-in streak','checkin:'+goal);
 const claimed=read(xpKey(),{}).rewardKeys||[];
 return {streak,days:[...dates],rewards:rewards.map(([goal,xp])=>({goal,xp,claimed:claimed.includes('checkin:'+goal)}))};
}
function getXP(){
 const raw=read(xpKey(),{xp:0,plays:0,lastDay:'',streak:0,log:[]});
 const xp=Math.max(0,Number(raw?.xp)||0);
 const level=Math.floor(Math.sqrt(xp/100))+1;
 const prevReq=(level-1)*(level-1)*100;
 const nextReq=level*level*100;
 return {xp,level,prevReq,nextReq,pct:Math.min(100,Math.round(((xp-prevReq)/(nextReq-prevReq))*100)),plays:Number(raw?.plays)||0,streak:Number(raw?.streak)||0,lastDay:raw?.lastDay||''};
}
function awardXP(amount,label='',rewardKey=''){
 const pts=Math.max(0,Math.min(5000,Math.round(Number(amount)||0)));
 if(!pts)return getXP();
 const raw=read(xpKey(),{xp:0,plays:0,lastDay:'',streak:0});
 if(rewardKey){raw.rewardKeys=Array.isArray(raw.rewardKeys)?raw.rewardKeys:[];if(raw.rewardKeys.includes(rewardKey))return getXP();raw.rewardKeys.push(rewardKey)}
 const beforeLv=Math.floor(Math.sqrt((Number(raw.xp)||0)/100))+1;
 raw.xp=(Number(raw.xp)||0)+pts;
 raw.plays=(Number(raw.plays)||0)+1;
 const d=new Date(),today=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 if(raw.lastDay!==today){
  const y=new Date(Date.now()-86400000),yStr=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');
  raw.streak=raw.lastDay===yStr?(Number(raw.streak)||0)+1:1;
  raw.lastDay=today;
 }
 try{localStorage.setItem(xpKey(),JSON.stringify(raw))}catch{}
 try{
 const key=scope('orbit.earned-xp-history.v1'),history=read(key,[]);
 const name=appDirectory.find(a=>a[0]===appId)?.[1]||'Nexus Orbit';
 const entry={name,amount:pts,label:String(label||'').slice(0,120),at:Date.now()};
 localStorage.setItem(key,JSON.stringify([entry,...(Array.isArray(history)?history:[])].slice(0,40)));
 }catch{}
 orbitMission.event('xp',{amount:pts});
 const after=getXP();
 labels();
 try{window.dispatchEvent(new CustomEvent('nexus:xp',{detail:{...after,gained:pts,label,leveledUp:after.level>beforeLv}}))}catch{}
 return after;
}

async function api(path,method='GET',body,expect=false){
 if(location.protocol==='file:')throw Error('This is a file preview. Open the deployed HTTPS site to use cloud sign-in.');
 const headers={Accept:'application/json'};
 if(body!==undefined)headers['Content-Type']='application/json';
 if(expect)headers['X-Nexus-Account']=identity.id;
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),path.startsWith('worlds')?60000:15000);
 try{
  const r=await fetch('/api/nexus/'+path,{method,headers,credentials:'same-origin',cache:'no-store',signal:abort.signal,body:body===undefined?undefined:JSON.stringify(body)});
  let d;try{d=await r.json()}catch{const e=Error('The Orbit cloud API is not answering on this website. Check that the deployed Render server is running.');e.code='NO_CLOUD';throw e}
  if(!r.ok){const e=Error(d?.error||'Server returned '+r.status+'. Retry in a moment.');e.code=d?.code||'HTTP_'+r.status;throw e}
  if(path==='status'&&d?.configured!==true){const e=Error('Optional cloud sync is not enabled on this host.');e.code='NO_CLOUD';throw e}
  if((path==='login'||path==='register'||path==='google/login')&&!verified(d))throw Error('Invalid account response. Check the cloud deployment.');
  return d
 }catch(e){if(e.name==='AbortError')throw Error('Connection timed out. Check your network, then retry.');if(e instanceof TypeError)throw Error('Cannot reach the account server. Check your connection.');throw e}
 finally{clearTimeout(timer)}
}
function recoverLegacyGoogleProgress(x){
 if(x.kind!=='cloud'||x.provider!=='google')return;
 // Copy, never overwrite. Original game-local records remain available on this browser.
 try{
  const copy=(src,dst)=>{const raw=localStorage.getItem(src);if(raw!==null&&localStorage.getItem(dst)===null)localStorage.setItem(dst,raw)};
  copy('twenty-four-lab-v1-profile-'+x.id,ownStorageKey('twenty-four-lab-v1',x.id));
  const old=read('ks-local-accounts-v1',{})['google:'+x.id.slice(7)];
  if(old?.provider==='google'&&old.sub===x.id.slice(7)&&/^[a-f0-9]{32}$/.test(old.id||'')){
   const uid='nexus-'+x.id.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,32);
   for(const k of ['keystory-guest-settings','keystory-guest-history','keystory_training_lab_2026','keystory_typing_profile_v1'])
    copy('ks-user-'+old.id+'-'+k,ownStorageKey('ks-user-'+uid+'-'+k,x.id));
  }
 }catch{}
}
function setSession(x){
 let saved=false;
 if(x.kind==='guest'&&!x.manual){
  try{localStorage.removeItem(key)}catch{}
  try{sessionStorage.removeItem(key)}catch{}
  writeCookie('nexus_id',null);
  syncOriginalGames(guest);
  return;
 }
 recoverLegacyGoogleProgress(x);
 const s=JSON.stringify(x);
 try{localStorage.setItem(key,s);saved=true}catch{}
 try{sessionStorage.setItem(key,s);saved=true}catch{}
 writeCookie('nexus_id',x);
 syncOriginalGames(x);
 if(!saved)throw Error('Allow browser site storage and retry.');
}
const before=async()=>{if(window.nexusBeforeAccountSwitch)await window.nexusBeforeAccountSwitch()};
function enter(x){if(x.kind==='guest')x={...guest,manual:true};setSession(x);location.reload()}
async function leaveCloud(){
 if(identity.kind==='cloud'||isGoogleProfile(identity))await api('logout','POST',{});
 try{window.google?.accounts?.id?.disableAutoSelect?.()}catch{}
}
async function enterDevice(x){await before();await leaveCloud();enter(x)}
const buttons=new Set();
function labels(){
 // The selected profile never changes merely because a network check is pending.
 // Connection details belong in the profile dialog and tooltip, not in the header.
 const tag=identity.kind==='guest'?'Sign in':identity.name;
 const state=identity.kind==='guest'?'Open account sign-in':isGoogleProfile(identity)?(confirmed?'Google cloud connected':identity.kind==='cloud'?'Checking Google cloud session':'Google profile saved on this device; reconnect in account settings'):identity.kind==='cloud'?(confirmed?'Cloud connected':'Checking cloud session'):'Local profile';
 for(const b of buttons){
  if(isHome&&b.id==='accountButton'&&b.dataset.nxLabelReady)continue;
  if(b.textContent!==tag)b.textContent=tag;
  if(b.title!==state)b.title=state;
  const label=identity.kind==='guest'?'Sign in':tag+' — account settings';
  if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);
  if(isHome&&b.id==='accountButton')b.dataset.nxLabelReady='true';
 }
 updateDock();
}
function adoptSameProfile(next,persist=true){
 if(!next||next.id!==identity.id)return false;
 const changed=next.kind!==identity.kind||next.name!==identity.name||next.email!==identity.email||next.provider!==identity.provider||next.picture!==identity.picture;
 if(changed){identity=next;if(persist)try{setSession(next)}catch{}}
 if(next.kind!=='cloud')confirmed=false;
 labels();return true
}
let refreshBusy=false;
function refreshIdentityFromStorage(){
 const next=read(key,null,localStorage)||readCookie('nexus_id')||guest
 if(next.id===identity.id){
  const reconnect=next.kind==='cloud'&&identity.kind!=='cloud';
  adoptSameProfile(next,false);
  if(reconnect)status().catch(()=>{});
  return
 }
 if(refreshBusy)return
 refreshBusy=true
 before().then(()=>location.reload()).catch(()=>{
  refreshBusy=false
  let n=document.getElementById('nxSwitchNotice')
  if(!n){n=el('button','Profile changed in another tab. Return to menu, then reload.',document.body);n.id='nxSwitchNotice';n.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99998;max-width:90vw;padding:10px;color:#fff;background:#263a4b;border:1px solid #7ef2c8;border-radius:8px';n.onclick=refreshIdentityFromStorage}
 })
}
let statusPending=null;
async function status(){
 if(!statusPending)statusPending=api('status').finally(()=>{statusPending=null});
 const d=await statusPending;
 confirmed=verified(d.user)&&d.user.id===identity.id;
 // Metadata refresh on the SAME account can safely happen without a navigation.
 if(!switchingAccount&&confirmed)adoptSameProfile(account(d.user));
 else if(!switchingAccount&&!d.user&&identity.kind==='cloud'&&isGoogleProfile(identity))adoptSameProfile({...identity,kind:'google'});
 labels();return d
}
const queueKey=scope('nexus.sync.pending.2'),personal=new Map();
const scoreName=game=>game==='dead-signal'?'deadsignal_run':game==='riftbound'?'riftbound_run':game;
const scorePattern=/^(cipher|rush|lights|memory|slide|reef|four|chess|calculator|keystory|wordwise|nile|arcade|voxel|expedition|frontier|deadsignal|riftbound)_(ten|perfect|packs|century|relay|lives|cup|circuit|duel|run|trail|daily|flux|gauntlet|precision|marathon)$/;
let queue=read(queueKey,{}),flushing=false;
// Recover scores previously queued under the old game IDs without blocking other score uploads.
for(const legacy of ['dead-signal','riftbound']){
 const game=scoreName(legacy),v=Math.max(Number(queue[legacy])||0,Number(read(scope('nexus.best.'+legacy),0))||0);
 if(Number.isSafeInteger(v)&&v>0&&v<=1e8){queue[game]=Math.max(queue[game]||0,v);try{localStorage.setItem(scope('nexus.best.'+game),String(Math.max(v,Number(localStorage.getItem(scope('nexus.best.'+game)))||0)))}catch{}}
 delete queue[legacy];
}
try{localStorage.setItem(queueKey,JSON.stringify(queue))}catch{}
function storeQueue(){try{localStorage.setItem(queueKey,JSON.stringify(queue))}catch{}}
async function flush(){
 if(flushing||identity.kind!=='cloud'||!confirmed)return;
 flushing=true;lastError='';
 try{
  for(const [game,points] of Object.entries(queue)){
   if(!scorePattern.test(game)){delete queue[game];storeQueue();continue}
   if(points>(personal.get(game)||0))await api('scores','POST',{game,points},true);
   personal.set(game,Math.max(points,personal.get(game)||0));
   if(queue[game]===points)delete queue[game];storeQueue()
  }
 }catch(e){lastError=e.message}finally{flushing=false}
}
async function best(game,points){
 game=scoreName(game);
 if(!Number.isSafeInteger(points)||points<1||points>1e8)return;
 try{const k=scope('nexus.best.'+game);localStorage.setItem(k,String(Math.max(points,+localStorage.getItem(k)||0)))}catch{}
 if(identity.kind!=='cloud'||points<=(personal.get(game)||0))return;
 if(!scorePattern.test(game))return;
 queue[game]=Math.max(queue[game]||0,points);storeQueue();return flush()
}
async function fetchBest(){
 if(identity.kind!=='cloud')return {};
 const {scores}=await api('scores','GET',undefined,true);
 for(const [k,v] of Object.entries(scores))personal.set(k,v);
 return scores
}
window.addEventListener('online',flush);
window.addEventListener('storage',e=>{if(e.key===key||!e.key)refreshIdentityFromStorage();else if(e.key===xpKey())labels()});
window.addEventListener('focus',refreshIdentityFromStorage);
window.addEventListener('pageshow',e=>{if(e.persisted)refreshIdentityFromStorage()});

function el(tag,text='',parent){const n=document.createElement(tag);n.textContent=text;if(parent)parent.append(n);return n}
function field(host,label,type='text',auto='off'){
 const l=el('label',label,host),i=el('input','',l);i.type=type;i.autocomplete=auto;i.maxLength=type==='password'?128:80;i.required=true;i.name=auto;return i
}
async function oldAccount(username,password){
 const v=vault(),user=v[username];if(!Object.hasOwn(v,username)||!user?.salt)throw Error('That browser account was not found here.');
 const bytes=new TextEncoder().encode(user.salt+':'+password);
 let digest;if(user.hash.length===64){digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')}
 else{let h=2166136261;for(const b of bytes)h=Math.imul(h^b,16777619);digest=(h>>>0).toString(16)}
 if(digest!==user.hash)throw Error('Check the old browser password.');return user
}
// The Worker is the single source of truth for the public OAuth Client ID.
// Do not accept browser-only configuration or trust unsigned JWT payloads.
let gsiPromise=null;
function canGoogleOAuth(){return location.protocol==='https:'||(location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname))}
function loadGsi(){
 if(typeof window.google?.accounts?.id?.renderButton==='function'&&typeof window.google?.accounts?.id?.initialize==='function')return Promise.resolve();
 if(gsiPromise)return gsiPromise;
 gsiPromise=new Promise((resolve,reject)=>{
  const old=document.querySelector('script[data-google-gsi="1"]');if(old)old.remove();
  const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;script.dataset.googleGsi='1';
  const timer=setTimeout(()=>{script.remove();reject(Error('Google Sign-In did not load. Check your network or content blocker and retry.'))},12000);
  script.onload=()=>{clearTimeout(timer);if(typeof window.google?.accounts?.id?.renderButton==='function'&&typeof window.google?.accounts?.id?.initialize==='function')resolve();else{script.remove();reject(Error('Google Sign-In could not initialize. Retry.'))}};
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Could not load Google Sign-In. Check connection or content blocker.'))};
  document.head.append(script)
 }).catch(e=>{gsiPromise=null;throw e});
 return gsiPromise
}
const appDirectory=[
 ['voxel','Voxelcraft'],['four','Twenty Four Lab'],['summit','FourNums Summit'],['drift','Gravity Drift'],['chess','Chess Studio'],['calculator','Human Calculator Academy'],['keystory','KeyStory'],['wordwise','Wordwise'],['nile','Nile Atlas'],['arcade','Mega Arcade'],['studio','Orbit Studio'],['zen','Orbit Focus Lab'],['lab','Orbit Code Lab'],['christmas','Winter Wonderland'],['arcade2','Holiday Arcade 15-in-1'],['games2','Classic & Brain 15-in-1'],['lab2','Science & Space Lab'],['mega','Orbit Infinity'],['vault','Orbit Arcade Vault'],['arena2','Orbit Hyper-Arena'],['music','Orbit Synth & Rhythm Lab'],['trivia','Orbit Trivia & Word Forge'],['riftbound','Riftbound Omega'],['dead-signal','Dead Signal'],['hyper-suite','Orbit Hyper-Suite'],['expedition','Orbit Expedition Lab'],['frontier','Frontier Command']
]
const activityKey=scope('orbit.profile.activity.v2'),activity=()=>read(activityKey,{})
function getCachedGameHistory(launcherHistory=[],cached=activity()){
 return appDirectory.map(([id,name])=>{
  let t=Number(cached?.[id]?.last)||0;
  for(const row of Array.isArray(launcherHistory)?launcherHistory:[]){
   if(row?.id===id&&Number.isFinite(row.t))t=Math.max(t,row.t);
  }
  return {id,name,t,url:'./apps/'+id+'/index.html'};
 }).filter(row=>Number.isFinite(row.t)&&row.t>0).sort((a,b)=>b.t-a.t);
}
const appId=standalone?'four':(location.pathname.match(/\/apps\/([^/]+)/)?.[1]||(location.pathname.endsWith('arena.html')?'arcade':null))
let activeSince=0,activePage=false
function activityWrite(id,secs,visit){
 if(!appDirectory.some(a=>a[0]===id))return
 if(visit||secs>0)orbitMission.event('activity',{app:id,seconds:secs,visit});
 const data=activity(),v=data[id]||{visits:0,seconds:0,last:0}
 v.visits=Math.max(0,Number(v.visits)||0)+(visit?1:0)
 v.seconds=Math.max(0,Number(v.seconds)||0)+Math.max(0,secs)
 v.last=Date.now();data[id]=v
 try{localStorage.setItem(activityKey,JSON.stringify(data))}catch{}
}
function flushActivity(){
 if(activePage&&activeSince){activityWrite(appId,Math.round((Date.now()-activeSince)/1000),false);activeSince=document.hidden?0:Date.now()}
}
function startActivity(){
 if(!appId||activePage)return
 activePage=true;activityWrite(appId,0,true);streakSnapshot(true);activeSince=document.hidden?0:Date.now()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startActivity,{once:true});else startActivity()
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushActivity();else if(activePage)activeSince=Date.now()})
window.addEventListener('pagehide',()=>{flushActivity();activeSince=0})
window.addEventListener('pageshow',()=>{if(activePage&&!document.hidden)activeSince=Date.now()})
setInterval(flushActivity,30000)
function profileActivity(host){
 flushActivity()
 const data=activity(),rows=appDirectory.filter(([id])=>data[id]?.visits>0).sort((a,b)=>data[b[0]].last-data[a[0]].last)
 const visits=rows.reduce((a,[id])=>a+data[id].visits,0),seconds=rows.reduce((a,[id])=>a+data[id].seconds,0)
 const panel=el('details','',host);panel.className='nx-activity';el('summary','Your activity · '+rows.length+' / 27 apps',panel)
 el('p',visits+' visits · '+Math.floor(seconds/60)+' minutes in visible game pages',panel)
 if(!rows.length){el('p','Your played apps will appear here.',panel);return}
 for(const [id,title] of rows){const row=el('div','',panel);row.className='nx-record';const a=el('a',title,row);a.href=rootPrefix+'apps/'+id+'/index.html';a.style.color='#b0f3e1';if(standalone&&location.protocol==='file:'){a.removeAttribute('href')}el('span',data[id].visits+' visits · '+Math.floor(data[id].seconds/60)+'m',row)}
}

// Per-profile, per-game display and dock preferences. No game data is reset.
const displayKey=()=>scope('orbit.display.v1.'+(appId||'home'));
const dockPositions=['br','bl','tr','tl','bc'];
let displayPref=(()=>{const v=read(displayKey(),{});return {brightness:Math.max(.55,Math.min(2.5,Number(v?.brightness)||(appId==='dead-signal'?1.15:appId==='voxel'?.85:1))),position:dockPositions.includes(v?.position)?v.position:appId==='dead-signal'?'bc':'br'}})();
function applyDisplay(){
 document.documentElement.classList.toggle('orbit-canvas-boost',displayPref.brightness!==1);
 document.documentElement.style.setProperty('--orbit-canvas-boost',String(displayPref.brightness));

}
function saveDisplay(){try{localStorage.setItem(displayKey(),JSON.stringify(displayPref))}catch{}applyDisplay()}
function gameProfile(host){
 if(!appId)return;
 flushActivity();
 const title=appDirectory.find(x=>x[0]===appId)?.[1]||appId;
 const row=activity()[appId]||{};
 const box=el('section','',host);box.className='nx-game-profile';
 const hero=el('div','',box);hero.style.cssText='display:flex;align-items:center;gap:12px;margin-bottom:12px';
 const avatar=el('span','',hero);avatar.style.cssText='width:48px;height:48px;border-radius:50%;background:#284b40;display:grid;place-items:center;overflow:hidden;font-size:22px;flex:none';
 if(identity.picture){const img=el('img','',avatar);img.src=identity.picture;img.alt='';img.style.cssText='width:100%;height:100%;object-fit:cover'}else avatar.textContent=identity.name.slice(0,1).toUpperCase();
 const heading=el('div','',hero);el('h3',title+' profile',heading);el('small',identity.name,heading);
 const metrics=el('div','',box);metrics.className='nx-game-metrics';
 for(const [label,value] of [['Player',identity.name],['Visits',String(row.visits||0)],['Page time',Math.floor((row.seconds||0)/60)+' min'],['Level',String(getXP().level)]]){const cell=el('div','',metrics);el('small',label,cell);el('strong',value,cell)}
 const prefix=appId==='dead-signal'?'deadsignal':appId==='summit'?'four':appId;
 let bestScore=0;
 for(const key of ['run','daily','gauntlet','marathon','cup','packs','trail'])bestScore=Math.max(bestScore,Number(read(scope('nexus.best.'+prefix+'_'+key),0))||0);
 el('p',bestScore>0?'Personal best · '+bestScore.toLocaleString():'No supported personal best recorded yet.',box);
 const coaching=el('details','',box);el('summary','Practice goals & game notebook',coaching);
 const tips={
 voxel:['Gather wood and craft a basic tool','Build a safe shelter before sunset','Explore a cave and return safely'],
 four:['Solve five puzzles without hints','Try a new number range','Compare two different solutions'],
 summit:['Clear a new challenge tier','Practice ten difficult number sets','Review a mistake and retry'],
 drift:['Try a new gravity field','Complete a route without crashing','Improve a previous star rating'],
 chess:['Analyze a tactical position','Play a match and review three moves','Practice endgame technique'],
 calculator:['Master a new lesson','Solve a drill without a calculator','Review your weakest topic'],
 keystory:['Complete a typing sprint','Practice accuracy above speed','Try a new story passage'],
 wordwise:['Discover five new words','Practice a challenging spelling set','Replay a vocabulary drill'],
 nile:['Explore an unfamiliar dynasty','Build a three-event timeline','Compare two historical periods'],
 arcade:['Try an unplayed minigame','Improve a personal best','Complete three different arcade rounds'],
 studio:['Create a 16-step original beat','Draw a pixel-art sprite','Try a new color palette'],
 zen:['Run a focused work session','Organize three goals','Finish a breathing exercise'],
 lab:['Build a small HTML project','Try a CSS gradient','Experiment with a JavaScript interaction'],
 christmas:['Learn a piano melody','Create a greeting card','Try the gift-catching challenge'],
 arcade2:['Complete a festive minigame','Practice a timing challenge','Try three different modes'],
 games2:['Beat a puzzle challenge','Try a memory game','Improve a typing sprint'],
 lab2:['Compare travel speeds below 1 km/h','Explore exact prime factors','Compare kinetic energy at two speeds'],
 mega:['Explore a new seeded maze','Create a fractal','Try a new chord progression'],
 vault:['Try an unfamiliar arcade game','Practice a high-score run','Improve a reaction time'],
 arena2:['Complete a focused arcade session','Try three modes','Practice a perfect combo'],
 music:['Record an original rhythm','Try an ear-training drill','Compose a short chord sequence'],
 trivia:['Solve a word scramble','Try a timed math round','Review incorrect trivia answers'],
 riftbound:['Try a different expedition loadout','Practice avoiding hazards','Explore a new sector'],
 'dead-signal':['Use manual fire and active regen','Try a new armory weapon','Reach the next boss wave'],
 'hyper-suite':['Buy a generator using earned energy','Complete a verified quest','Create a new seeded challenge'],
 expedition:['Try a new puzzle engine','Beat a previous time','Share a challenge seed'],
 frontier:['Build a balanced colony','Research a new technology','Complete a weather mission']
 };
 const goals=tips[appId]||['Try a new activity'],goalKey=scope('orbit.practice.v2.'+appId),stored=read(goalKey,{index:0,minutes:15,baseline:Math.floor(row.seconds||0),note:''});
 const goalLabel=el('p',goals[(Number(stored.index)||0)%goals.length]||goals[0],coaching);
 const next=el('button','Next practice idea',coaching);next.type='button';next.onclick=()=>{stored.index=((Number(stored.index)||0)+1)%goals.length;goalLabel.textContent=goals[stored.index];persist()};
 const targetLabel=el('label','Practice time goal (minutes)',coaching),target=el('select','',targetLabel);for(const n of [5,10,15,25,45,60])target.add(new Option(n+' min',String(n)));target.value=String(stored.minutes||15);
 const progress=el('progress','',coaching);progress.max=1;progress.setAttribute('aria-label','Local practice time progress');
 const status=el('p','',coaching);
 const notebook=el('textarea','',coaching);notebook.placeholder='Private game strategies and observations';notebook.setAttribute('aria-label','Game notebook');notebook.maxLength=4000;notebook.value=String(stored.note||'');
 function persist(){try{localStorage.setItem(goalKey,JSON.stringify(stored))}catch{}}
 function update(){flushActivity();const seconds=Math.max(0,(activity()[appId]?.seconds||0)-(Number(stored.baseline)||0)),goal=60*(Number(stored.minutes)||15);progress.value=Math.min(1,seconds/goal);status.textContent=Math.floor(seconds/60)+' / '+stored.minutes+' min · local practice, no verified quest rewards'}
 target.onchange=()=>{stored.minutes=Number(target.value);persist();update()};notebook.oninput=()=>{stored.note=notebook.value;persist()};
 const restart=el('button','Start a new practice session',coaching);restart.type='button';restart.onclick=()=>{flushActivity();stored.baseline=activity()[appId]?.seconds||0;persist();update()};update();
 const achievements=el('div','',box);el('h3','Activity milestones',achievements);
 for(const [name,done] of [['First visit',row.visits>=1],['Regular player',row.visits>=10],['One hour in game',row.seconds>=3600],['Personal record',bestScore>0]])el('p',(done?'✓ ':'○ ')+name,achievements);
 if(row.last)el('p','Last active · '+new Date(row.last).toLocaleDateString(),box);
 el('p',identity.kind==='guest'?'Playing as guest. Create a profile to keep your own progress.':'Progress is scoped to your selected profile. Supported cloud scores sync when signed in.',box);
}
function displayPanel(host){
 const panel=el('details','',host);panel.id='nxDisplayPanel';panel.className='nx-display-panel';el('summary','Display settings',panel);
 const label=el('label','Game canvas brightness',panel),readout=el('strong',' '+Math.round(displayPref.brightness*100)+'%',label);
 const range=el('input','',label);range.type='range';range.min='.55';range.max='2.5';range.step='.05';range.value=displayPref.brightness;range.setAttribute('aria-label','Game canvas brightness');
 const update=v=>{displayPref.brightness=Math.max(.55,Math.min(2.5,Number(v)||1));range.value=displayPref.brightness;readout.textContent=' '+Math.round(displayPref.brightness*100)+'%';saveDisplay()};
 range.oninput=()=>update(range.value);
 const row=el('div','',panel);for(const [name,v] of [['Dim',.75],['Normal',1],['Bright',1.4],['High contrast',2],['Maximum',2.5]]){const b=el('button',name,row);b.type='button';b.onclick=()=>update(v)}
 el('p','Canvas brightness is saved for this game and profile. Dead Signal also has its own arena lighting control.',panel);
 el('p','Open Nexus tools with Alt + Shift + T, or open your profile with Alt + Shift + P.',panel);
 return panel;
}

function show(section){
 const old=document.getElementById('nxAccountDialog');if(old?.open){if(section==='display'){const panel=document.getElementById('nxDisplayPanel');if(panel){panel.open=true;panel.scrollIntoView({block:'nearest'})}}return}old?.remove();
 try{window.nexusOnProfileOpen?.()}catch{}
 const d=el('dialog');d.id='nxAccountDialog';d.setAttribute('aria-label','Nexus accounts');document.body.append(d);
 let busy=false;
 const run=fn=>async ev=>{
  ev?.preventDefault();if(busy)return;busy=true;d.setAttribute('aria-busy','true');msg.textContent='Working…';
  try{await fn();if(msg.textContent==='Working…')msg.textContent=''}catch(e){msg.textContent=e.message}
  finally{busy=false;d.removeAttribute('aria-busy')}
 };
 const btn=(host,text,fn,cls='')=>{const b=el('button',text,host);b.type='button';b.className=cls;b.onclick=run(fn);return b};
 const msg=el('p');msg.setAttribute('role','alert');msg.className='nx-msg';
 const close=btn(d,'Close',()=>d.close());close.style.float='right';
 el('small','N E X U S   /   U N I F I E D   S S O',d);el('h2',appId?(appDirectory.find(x=>x[0]===appId)?.[1]||appId)+' · Player profile':'One sign-in, every game',d);
 const info=el('p','Sign in once to use the same Nexus account across the 27 apps. Individual game saves may still be stored on this device.',d);info.setAttribute('role','status');d.append(msg);

 // Global XP card
 const xp=getXP();
 const xpBox=el('div','',d);xpBox.className='nx-xp-card';
 el('div','Lv '+xp.level+' · '+xp.xp+' XP · '+(xp.streak||0)+' day streak',xpBox);
 const bar=el('div','',xpBox);bar.className='nx-xp-bar';
 const fill=el('i','',bar);fill.style.width=xp.pct+'%';gameProfile(d);const displayBox=displayPanel(d);profileActivity(d);
 if(!standalone||location.protocol!=='file:'){const missionsLink=el('a','Missions, rewards & cosmetics →',d);missionsLink.href=rootPrefix+'missions.html';missionsLink.style.cssText='display:block;color:#b0f3e1;margin:8px 0 12px;font-weight:600';}


 const qSection=el('section','',d);qSection.className='nx-quick-box';
 if(identity.kind==='guest'){
  el('h3','Create a device profile',qSection);
  const qRow=el('div','',qSection);qRow.className='nx-quick-row';
  const qName=el('input','',qRow);qName.type='text';qName.placeholder='Pick a display name (e.g. Alex)';qName.maxLength=28;qName.setAttribute('aria-label','Display name');
  btn(qRow,'Create profile',async()=>{
   const n=(qName.value.trim()||'Player-'+Math.floor(1000+Math.random()*9000)).slice(0,28);
   await before();
   const x={name:n,id:'local-'+(crypto.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const n=crypto.getRandomValues(new Uint8Array(1))[0]&15;return (c==='x'?n:(n&3)|8).toString(16)})),kind:'local'};
   localStorage.setItem(profiles,JSON.stringify([...list(),x]));
   enter(x)
  },'nx-primary');

 }else{
  const sRow=el('div','',qSection);sRow.className='nx-google-badge';
  if(identity.picture){const av=el('img','',sRow);av.src=identity.picture;av.alt='';av.className='nx-google-avatar'}
  const meta=el('div','',sRow);el('strong','Signed in as '+identity.name,meta);el('span',(isGoogleProfile(identity)?(confirmed?'Google cloud account':'Google profile · reconnect to cloud'):identity.kind==='cloud'?'Cloud account':'Nexus profile')+' · Active across all 27 Orbit apps',meta);
  const actRow=el('div','',qSection);
  btn(actRow,'Export progress',async()=>{
   const data=exportProfileData(),payload={format:'orbit-progress-2',name:identity.name,createdAt:new Date().toISOString(),data}
   const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}));a.download='orbit-progress-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
   msg.textContent='Exported '+Object.keys(data).length+' progress records. World backups, uploaded audio and account credentials are separate.'
  },'nx-primary')
  if(identity.kind==='local')btn(actRow,'Copy guest progress',async()=>{
   await before();
   let n=0;for(const k of dataKeys(localStorage,'guest')){
    const raw=localStorage.getItem(k);if(!raw||/(?:refresh_token|access_token|password_hash|passwordHash|apiKey|passphrase|"salt"\s*:|"hash"\s*:)/i.test(raw))continue;
    const target=destinationProgressKey(k);if(localStorage.getItem(target)!==null)continue;
    localStorage.setItem(target,raw);n++
   }msg.textContent='Copied '+n+' previously unowned guest progress records. Reloading…';location.reload()
  })
  const importBox=el('details','',qSection);el('summary','Import progress into this profile',importBox)
  const input=el('input','',importBox);input.type='file';input.accept='.json,application/json'
  el('p','Matching progress records will be replaced. World files and uploaded audio have separate browser storage. Export your current progress first if you want a backup.',importBox)
  btn(importBox,'Import selected backup',async()=>{if(!input.files.length)throw Error('Choose an Orbit progress backup.');await before();const f=input.files[0];if(f.size>10*1024*1024)throw Error('Backup too large.');const n=importProfileData(JSON.parse(await f.text()));msg.textContent='Imported '+n+' records. Reloading…';location.reload()},'nx-primary');
  if(identity.kind==='local'){
   const ren=el('details','',qSection);el('summary','Rename display name',ren);
   const rnInput=el('input','',ren);rnInput.type='text';rnInput.maxLength=28;rnInput.value=identity.name;
   btn(ren,'Save name',async()=>{
    const n=rnInput.value.trim();if(!n)throw Error('Enter a display name.');
    const updated={...identity,name:n.slice(0,28)};
    const nextList=list().map(p=>p.id===identity.id?updated:p);
    localStorage.setItem(profiles,JSON.stringify(nextList));
    enter(updated)
   },'nx-primary')
  }
  btn(actRow,'Return to guest',()=>enterDevice(guest))
 }
 const gSection=el('section','',d);gSection.className='nx-google-box';gSection.hidden=identity.kind==='cloud';
 d.insertBefore(gSection,qSection);
 el('h3',isGoogleProfile(identity)?'Google account':'Sign in with Google',gSection);
 if(isGoogleProfile(identity)){
  const badge=el('div','',gSection);badge.className='nx-google-badge';
  if(identity.picture){const av=el('img','',badge);av.src=identity.picture;av.alt='';av.className='nx-google-avatar'}
  const meta=el('div','',badge);el('strong',identity.name,meta);el('span',identity.email||'Google profile',meta);
 }
 const gHost=el('div','',gSection);gHost.className='nx-google-host';
 const gStatus=el('p','Connecting to Google cloud sign-in…',gSection);gStatus.className='nx-msg';gStatus.setAttribute('role','status');
 const gActions=el('div','',gSection);gActions.className='nx-google-actions';
 let rendering=false,submitting=false,generation=0,fedcm=true;
 const retry=btn(gActions,'Reload Google button',()=>renderGoogleBtn());retry.hidden=false;
 const mode=btn(gActions,'Try classic popup',()=>{fedcm=!fedcm;mode.textContent=fedcm?'Try classic popup':'Try browser sign-in';return renderGoogleBtn()});mode.hidden=true;
 if(canGoogleOAuth()){
  const checkLink=el('a','Check cloud connection',gActions);checkLink.href='/cloud-check.html';checkLink.target='_blank';checkLink.rel='noopener';
 }
 async function renderGoogleBtn(){
  if(rendering||submitting||!d.isConnected)return;
  const attempt=++generation;
  rendering=true;retry.disabled=true;mode.disabled=true;gHost.replaceChildren();
  const loading=el('span','Loading Google’s secure sign-in button…',gHost);loading.className='nx-google-placeholder';
  gStatus.textContent='Checking Orbit cloud server…';
  try{
   if(!canGoogleOAuth())throw Error('Open your deployed HTTPS Orbit website, not a downloaded HTML file, to use Google sign-in.');
   if(window.top!==window.self){const link=el('a','Open sign-in directly',gHost);link.href='/cloud-check.html';link.target='_blank';link.rel='noopener';throw Error('Google sign-in may be blocked inside this preview. Open Orbit in its own browser tab.')}
   const cfg=await api('google/config');
   if(!cfg.configured)throw Error(cfg.reason||'Google cloud sign-in is not set up on this deployment.');
   if(cfg.build!=='64-pages')throw Error('The site is running an older cloud backend. Deploy the build 64 Pages ZIP again, then open /refresh.html.');
   if(typeof cfg.clientId!=='string'||!/^[-_A-Za-z0-9]+\.apps\.googleusercontent\.com$/.test(cfg.clientId)||!/^[a-f0-9]{64}$/.test(cfg.nonce||''))throw Error('Invalid server Google configuration. Contact the site owner.');
   gStatus.textContent='Checking sign-in cookies…';
   await api('google/check','POST',{nonce:cfg.nonce});
   gStatus.textContent='Loading Google Identity Services…';await loadGsi();
   if(!d.isConnected||!d.open||attempt!==generation)return;
   const sdk=window.google.accounts.id;
   // Each rendered button has its own callback and server-issued challenge.
   sdk.initialize({client_id:cfg.clientId,nonce:cfg.nonce,auto_select:false,button_auto_select:false,ux_mode:'popup',use_fedcm_for_button:fedcm,callback:async result=>{
    if(!d.open||busy||submitting||attempt!==generation)return;
    submitting=true;switchingAccount=true;busy=true;retry.disabled=true;mode.disabled=true;d.setAttribute('aria-busy','true');
    gStatus.textContent='Verifying your Google account…';
    try{
     if(!result?.credential)throw Error('Google did not return a credential. Reload the Google button and try again.');
     await before();
     const a=await api('google/login','POST',{credential:result.credential,nonce:cfg.nonce});
     gStatus.textContent='Checking your cloud session…';
     let check;
     for(const delay of [0,250,800]){
      if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
      check=await status();
      if(check.user?.id===a.id&&check.user?.provider==='google')break;
     }
     if(check?.user?.id!==a.id||check.user?.provider!=='google')throw Error('The account was verified but the session cookie was not saved. Open Orbit directly and allow site cookies, then retry.');
     enter(account(check.user))
    }catch(e){gStatus.textContent=e.message;gHost.replaceChildren();el('span','Reload the Google button to try again.',gHost)}
    finally{submitting=false;switchingAccount=false;busy=false;retry.disabled=false;mode.disabled=false;d.removeAttribute('aria-busy')}
   }});
   gHost.replaceChildren();
   const width=Math.max(200,Math.min(320,Math.floor(gHost.clientWidth||300)));
   sdk.renderButton(gHost,{theme:'outline',size:'large',shape:'rectangular',text:'continue_with',logo_alignment:'left',width:String(width)});
   mode.hidden=false;
   gStatus.textContent='Choose a Google account. If the button is missing or the popup does not open, try the other sign-in mode.';
   setTimeout(()=>{if(d.open&&attempt===generation&&!submitting&&!gHost.querySelector('iframe,button,[role="button"]')){gStatus.textContent='Google did not display a button. Try classic popup, disable a site content blocker, or check the cloud connection.'}},4500);
  }catch(e){
   if(loading.isConnected)loading.remove();
   if(!gHost.childElementCount)el('span','Google sign-in needs attention.',gHost);
   gStatus.textContent=e.code==='NO_CLOUD'?'The cloud API did not reply. Upload the complete build 64 ZIP using a Cloudflare Pages Direct Upload project (not the Workers static uploader). Then check /cloud-check.html.':e.message;
  }finally{rendering=false;retry.disabled=false;mode.disabled=false}
 }
 const cloud=el('section','',d);
 const details=el('details','',d);details.open=true;el('summary','Switch or create device profiles',details);
 el('p','These profiles stay in this browser and work across every game even offline.',details);
 const sel=el('select','',details);sel.setAttribute('aria-label','Device profile');
 const opts=[guest,...list()];opts.forEach(x=>sel.add(new Option(x.name,x.id)));sel.value=opts.some(x=>x.id===identity.id)?identity.id:'guest';
 btn(details,'Open on device',()=>enterDevice({...opts[sel.selectedIndex],kind:sel.value==='guest'?'guest':'local',manual:true}));
 btn(details,'Delete profile',async()=>{if(sel.value==='guest')throw Error('Guest profile cannot be deleted.');const target=opts[sel.selectedIndex];if(!confirm('Delete device profile "'+target.name+'" and its saved progress from this browser?'))return;await before();for(const k of dataKeys(localStorage,target.id))localStorage.removeItem(k);localStorage.setItem(profiles,JSON.stringify(list().filter(p=>p.id!==target.id)));if(identity.id===target.id)enter(guest);else show()});
 const name=field(details,'New device profile');
 btn(details,'Create device profile',async()=>{const n=name.value.trim();if(!n)throw Error('Enter a name.');await before();const x={name:n,id:'local-'+(crypto.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const n=crypto.getRandomValues(new Uint8Array(1))[0]&15;return (c==='x'?n:(n&3)|8).toString(16)})),kind:'local'};localStorage.setItem(profiles,JSON.stringify([...list(),x]));await leaveCloud();enter(x)});
 const legacyNames=Object.keys(vault()).filter(k=>vault()[k]?.hash);
 if(legacyNames.length){
  el('h3','Previous browser vault',details);
  const u=field(details,'Previous username'),p=field(details,'Previous password','password');u.value=legacyNames[0];
  btn(details,'Open previous saves',async()=>{const a=await oldAccount(u.value.toLowerCase().trim(),p.value);await enterDevice({id:a.id,name:a.username,kind:'device'})});
  if(identity.kind==='cloud')btn(details,'Copy previous best scores to cloud',async()=>{
   const a=await oldAccount(u.value.toLowerCase().trim(),p.value);
   for(const [k,v] of Object.entries(a.scores||{}))await best(k,v);
   msg.textContent=lastError||'Best scores merged. Original saves are unchanged.'
  })
 }
 d.addEventListener('keydown',e=>e.stopPropagation());
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});d.showModal();if(section==='display'){displayBox.open=true;displayBox.scrollIntoView({block:'nearest'})}if(!gSection.hidden)renderGoogleBtn();
 function signin(){
  const tabs=el('div','',cloud),login=btn(tabs,'Sign in',()=>mode(false)),signup=btn(tabs,'Create account',()=>mode(true));
  const form=el('form','',cloud),u=field(form,'Username','text','username'),p=field(form,'Password','password','current-password'),confirm=field(form,'Confirm password','password','new-password');
  u.maxLength=32;u.autocapitalize='none';u.spellcheck=false;
  const tip=el('p','',form);let create=false;
  btn(form,'Show password',()=>{const visible=p.type==='text';p.type=confirm.type=visible?'password':'text';toggle.textContent=visible?'Show password':'Hide password'});
  const toggle=form.lastChild,submit=el('button','',form);submit.type='submit';submit.className='nx-primary';
  function mode(on){create=on;login.className=on?'':'nx-primary';signup.className=on?'nx-primary':'';p.autocomplete=on?'new-password':'current-password';confirm.required=on;confirm.parentNode.hidden=!on;submit.textContent=on?'Create cloud account':'Sign in to cloud';tip.textContent=on?'Use 3–32 letters, digits, dots, dashes or underscores. Choose a password of 12–128 characters.':'Use your Nexus username. Older browser-only accounts are below.'}
  mode(false);
  form.onsubmit=run(async()=>{
   const username=u.value.toLowerCase().trim(),password=p.value;
   if(!/^[a-z0-9_.-]{3,32}$/.test(username))throw Error('Use your username, 3–32 letters, numbers, dots, dashes or underscores.');
   if(create&&password.length<12)throw Error('Use at least 12 characters.');
   if(create&&password!==confirm.value)throw Error('Passwords do not match.');
   await before();
   const a=await api(create?'register':'login','POST',{username,password});
   const check=await status();
   if(check.user?.id!==a.id)throw Error((create?'Account created. ':'')+'Session cookie was not saved. Open the site directly and allow site cookies, then sign in.');
   enter(account(check.user))
  })
 }
 async function connect(){
  cloud.replaceChildren();msg.textContent='';info.textContent='Checking cloud connection…';
  try{
   const s=await status();info.textContent='Connected · '+(s.worlds?'Cloud scores and manual world backups':'Cloud scores enabled')+'. Other game progress stays on this device.';
   if(!verified(s.user)){if(gSection.hidden){gSection.hidden=false;renderGoogleBtn()}signin();return}
   if(s.user.id===identity.id){gSection.hidden=true;generation++;gHost.replaceChildren();}
   if(s.user.id!==identity.id)btn(cloud,'Resume '+s.user.username,async()=>{await before();enter(account(s.user))},'nx-primary');
   else{
    el('h3',s.user.username,cloud);
    const scores=el('div','',cloud);
    async function refresh(){await flush();const rows=Object.entries(await fetchBest()).sort((a,b)=>b[1]-a[1]);scores.replaceChildren();el('p',rows.length?'Personal bests · '+rows.length+' events':'No cloud records yet. Finish a challenge to start.',scores);
     for(const [k,v] of rows){const row=el('div','',scores);row.className='nx-record';el('span',k.replace('_',' / '),row);el('b',String(v),row)}
     el('p',lastError||Object.keys(queue).length+' pending · Refreshed '+new Date().toLocaleTimeString(),scores)
    }
    btn(cloud,'Sync now',refresh);refresh().catch(e=>msg.textContent=e.message);
    if(s.user.provider!=='google'){const pw=el('details','',cloud);el('summary','Change password',pw);
    const old=field(pw,'Current password','password','current-password'),next=field(pw,'New password · 12+ characters','password','new-password'),again=field(pw,'Confirm new password','password','new-password');
    btn(pw,'Change and sign out everywhere',async()=>{if(next.value!==again.value)throw Error('Passwords do not match.');await before();await api('password','POST',{current:old.value,next:next.value},true);enter(guest)});}else el('p','Manage your password through Google.',cloud);
    btn(cloud,'Sign out everywhere',async()=>{await before();await api('logout-all','POST',{},true);try{window.google?.accounts?.id?.disableAutoSelect?.()}catch{}enter(guest)})
   }
   btn(cloud,'Sign out',async()=>{await before();await api('logout','POST',{});try{window.google?.accounts?.id?.disableAutoSelect?.()}catch{}enter(guest)})
  }catch(e){info.textContent='One sign-in works across all 27 Orbit apps · Saved in this browser';msg.textContent=e.code==='NO_CLOUD'?'':e.message;cloud.replaceChildren();if(e.code!=='NO_CLOUD')btn(cloud,'Retry connection',connect);if(gSection.hidden){gSection.hidden=false;renderGoogleBtn()}}
 }
 connect()
}

// Shared tools live in page flow, never above a playing field.
let dock=null,dockBtn=null;
function updateDock(){
 if(dockBtn)dockBtn.title='Nexus tools · '+identity.name+' · '+getXP().xp+' XP';
}
function openTools(){
 document.getElementById('nxToolsDialog')?.remove();
 try{if(document.pointerLockElement)document.exitPointerLock()}catch{}
 const d=el('dialog');d.id='nxToolsDialog';d.setAttribute('aria-label','Nexus tools');document.body.append(d);
 const heading=el('h2','Nexus tools',d);heading.id='nxToolsTitle';
 const title=appDirectory.find(a=>a[0]===appId)?.[1]||'Nexus Orbit';
 el('p',title+' · '+identity.name+' · Level '+getXP().level+' · '+getXP().xp+' XP',d);
 const actions=el('div','',d);actions.className='nx-tools-grid';
 function button(label,click){const b=el('button',label,actions);b.type='button';b.onclick=click;return b}
 button('Player profile',()=>{d.close();show('game')});
 button('Display settings',()=>{d.close();show('display')});
 if(window.OrbitSFX){const b=button(window.OrbitSFX.muted?'Shared effects: off':'Shared effects: on',()=>{window.OrbitSFX.toggle();b.textContent=window.OrbitSFX.muted?'Shared effects: off':'Shared effects: on'})}
 if(document.fullscreenEnabled)button(document.fullscreenElement?'Exit fullscreen':'Fullscreen',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();d.close()}catch{msg.textContent='Fullscreen is not available in this browser.'}});
 if(!standalone||location.protocol!=='file:'){button('Game library',()=>location.href=rootPrefix+'index.html');button('Missions & rewards',()=>location.href=rootPrefix+'missions.html')}
 const msg=el('p','',d);msg.setAttribute('role','status');
 const details=el('details','',d);el('summary','Recent earned XP',details);
 const history=read(scope('orbit.earned-xp-history.v1'),[]);
 if(!Array.isArray(history)||!history.length)el('p','Complete an activity that awards XP to see rewards here. Opening a game no longer awards XP.',details);
 else for(const v of history.slice(0,12)){const row=el('p','+'+v.amount+' XP · '+v.name+(v.label&&v.label.toLowerCase()!==appId?' · '+v.label:'')+' · '+new Date(v.at).toLocaleString(),details)}
 const close=el('button','Close',d);close.type='button';close.onclick=()=>d.close();
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
}
function ensureDock(){
 if(isHome||!appId||!document.body||dock?.isConnected)return;
 const header=document.querySelector('.header-actions,.top-actions,header');
 let host=header;
 if(appId==='voxel')host=document.getElementById('menu');
 if(!host&&appId!=='dead-signal')host=document.querySelector('main, .app, #app, #root');
 // Dead Signal swaps its full menu for a fullscreen arena. Never add a dock to that arena.
 if(!host&&appId==='dead-signal')return;
 if(!host)return;
 dock=el('span','',host);dock.id='nxSsoDock';dock.className='nx-tools-control';
 dockBtn=el('button','Nexus tools',dock);dockBtn.type='button';dockBtn.className='nx-dock-btn';dockBtn.onclick=openTools;dockBtn.setAttribute('aria-haspopup','dialog');
 updateDock();
}
function tidyApp(){
 if(isHome||!appId)return;
 if(/\/apps\/[^/]+\/(?:index\.html)?$/.test(location.pathname)){const title=appDirectory.find(a=>a[0]===appId)?.[1];if(title)document.title=title+' | Nexus Orbit'}
 for(const a of document.querySelectorAll('a[href]')){
  try{const url=new URL(a.href),home=new URL(rootPrefix+'index.html',location.href);if(url.origin===home.origin&&url.pathname===home.pathname&&/^(?:←\s*)?(?:Nexus|Orbit\+?|Orbit library|Library)$/i.test(a.textContent.trim()))a.textContent='Back to Nexus'}catch{}
 }
 // Targeted accessibility and presentation corrections.
 if(appId==='chess'){
  for(const x of document.querySelectorAll('select')){const gm=[...x.options].find(o=>/Grandmaster/.test(o.text));if(gm){const selected=x.value;x.append(gm);x.value=selected}}
 }
 if(appId==='four')for(const img of document.querySelectorAll('img[src=""]')){img.removeAttribute('src');img.hidden=true}
 ensureDock();
 if(appId==='dead-signal'){let pending=false;const ob=new MutationObserver(()=>{if(dock?.isConnected||pending)return;pending=true;requestAnimationFrame(()=>{pending=false;ensureDock()})});ob.observe(document.body,{childList:true,subtree:true})}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tidyApp,{once:true});else tidyApp();
applyDisplay();
window.addEventListener('keydown',e=>{
 if(!e.altKey||!e.shiftKey)return;
 if(e.code==='KeyP'||e.code==='KeyT'){e.preventDefault();e.stopImmediatePropagation();if(e.code==='KeyP')show();else if(appId)openTools()}
},true);

const css=el('style',`
#nxAccountDialog{box-sizing:border-box;margin:auto;width:min(470px,94vw);position:fixed;inset:0;max-height:90dvh;padding:24px;border:1px solid #455782;border-radius:20px;background:#131b2e;color:#f1f6ff;text-align:left;overflow:auto;box-shadow:0 28px 100px #0008;font:15px/1.45 system-ui;color-scheme:dark;z-index:99999}

.cd-box,.door,#rdBar,.bar>i,.meter>i,.progress>i,[class*="progress"]>i,[class*="xp-bar"]>i{background-repeat:no-repeat!important;background-clip:padding-box!important}
#nxAccountDialog::backdrop{background:#060a15cf}#nxAccountDialog [hidden]{display:none!important}
#nxAccountDialog h2{font:800 24px system-ui;margin:6px 0;color:white}#nxAccountDialog small{font-size:11px;color:#7affce;letter-spacing:.08em}
#nxAccountDialog p{font:13.5px/1.45 system-ui;color:#bdd0ef;margin:8px 0}#nxAccountDialog .nx-msg{color:#ffcb8a}
#nxAccountDialog label{display:block;margin:13px 0}
#nxAccountDialog input,#nxAccountDialog select{display:block;background:#0d1423;color:white;padding:11px;width:100%;box-sizing:border-box;border-radius:9px;border:1px solid #425375;font:16px system-ui;margin-top:4px}
#nxAccountDialog button{width:auto;background:#283553;color:#f5faff;border:1px solid #425778;padding:10px 13px;cursor:pointer;border-radius:9px;margin:3px;font:650 14px system-ui}
#nxAccountDialog .nx-primary{background:#76efc4;color:#10232b;border-color:transparent}
#nxAccountDialog summary{cursor:pointer;padding:14px 0;font-weight:bold}
#nxAccountDialog details{border-top:1px solid #3b4c67;margin-top:14px}
#nxAccountDialog .nx-record{display:flex;justify-content:space-between;padding:6px;background:#1b2740;margin:2px;text-transform:capitalize}
#nxAccountDialog[aria-busy=true] button{opacity:.5}
#nxAccountDialog .nx-xp-card{background:linear-gradient(135deg,#132a36,#1b2442) no-repeat;background-clip:padding-box;border:1px solid #35586d;border-radius:11px;padding:9px 12px;margin:8px 0;font:700 12.5px system-ui;color:#a8ffdf}
#nxAccountDialog .nx-xp-bar{height:6px;background:#0b1220;border-radius:99px;overflow:hidden;margin-top:6px}
#nxAccountDialog .nx-xp-bar i{display:block;height:100%;background:linear-gradient(90deg,#7ef2c8,#4fd1c5) no-repeat;background-clip:padding-box;border-radius:99px;transition:width .3s}
#nxAccountDialog .nx-quick-box{border:1px solid #3c595c;border-radius:12px;padding:12px;margin:10px 0;background:#162333}
#nxAccountDialog .nx-quick-box h3{margin:0 0 8px;font:700 14px system-ui;color:#e4ffc1}
#nxAccountDialog .nx-quick-row{display:flex;gap:8px;align-items:center}
#nxAccountDialog .nx-quick-row input{margin:0;flex:1}
#nxAccountDialog .nx-quick-row button{margin:0;white-space:nowrap}
#nxAccountDialog .nx-google-box{border-top:1px solid #3b4c67;border-bottom:1px solid #3b4c67;padding:12px 0;margin:10px 0}
#nxAccountDialog .nx-google-host{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;margin:8px 0;min-height:48px;max-width:100%;overflow:visible}
#nxAccountDialog .nx-google-placeholder{font-size:13px;color:#bdd0ef}
#nxAccountDialog .nx-google-actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
#nxAccountDialog .nx-google-actions a,#nxAccountDialog .nx-google-host a{color:#9be9d2;font-size:13px;text-decoration:underline}
#nxAccountDialog button:disabled{cursor:wait;opacity:.55}
#nxAccountDialog .nx-google-badge{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;background:#1b2b34;border:1px solid #5f9e7a;margin-bottom:8px}
#nxAccountDialog .nx-google-avatar{width:34px;height:34px;border-radius:50%;object-fit:cover}
#nxAccountDialog .nx-google-badge strong{display:block;font-size:14px;color:#e4ffc1}
#nxAccountDialog .nx-google-badge span{display:block;font-size:12px;color:#bdd0ef}
#nxSsoDock{position:static;display:inline-flex;flex:0 0 auto;align-items:center;max-width:100%;margin:4px 6px;vertical-align:middle;z-index:auto}
#nxSsoDock .nx-dock-btn{font:650 12px/1.3 system-ui;padding:8px 11px;color:#eafff7;border:1px solid #4a8072;background:#19382e;border-radius:8px;white-space:nowrap;cursor:pointer}
#nxSsoDock .nx-dock-btn:focus-visible{outline:2px solid #7ef2c8;outline-offset:3px}
#nxToolsDialog{box-sizing:border-box;margin:auto;width:min(510px,94vw);max-height:87dvh;overflow:auto;padding:22px;border:1px solid #467466;background:#131e2b;color:#ecfaff;border-radius:18px;font:15px/1.5 system-ui;box-shadow:0 20px 90px #0009}
#nxToolsDialog::backdrop{background:#050a13b8}
#nxToolsDialog h2{font:800 24px system-ui;margin:0;color:#eafff7}
#nxToolsDialog p{color:#bed5e0;overflow-wrap:anywhere}
#nxToolsDialog button{font:650 14px system-ui;min-height:42px;padding:9px 12px;cursor:pointer;background:#203b3b;color:#effff8;border:1px solid #477065;border-radius:8px}
#nxToolsDialog .nx-tools-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:8px;margin-bottom:14px}
#nxToolsDialog details{padding:10px 0;border-top:1px solid #355053}
#nxToolsDialog summary{cursor:pointer;color:#9df1d1;font-weight:700}
html.orbit-canvas-boost canvas{filter:brightness(var(--orbit-canvas-boost)) !important}
#nxAccountDialog .nx-game-profile{padding:12px;border:1px solid #4c7665;background:#132820;border-radius:12px;margin:10px 0}
#nxAccountDialog .nx-game-profile h3{margin:0 0 10px;color:#c5f6aa}
#nxAccountDialog .nx-game-metrics{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#nxAccountDialog .nx-game-metrics>div{border:1px solid #426154;border-radius:8px;padding:8px;min-width:0}
#nxAccountDialog .nx-game-metrics strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#effff8}
#nxAccountDialog .nx-display-panel input[type=range]{padding:8px 0;accent-color:#9af4b7}
`,document.head);

function autoOpenGameProfile(){
 try{const u=new URL(location.href);if(u.searchParams.get('orbit_profile')!=='1')return;u.searchParams.delete('orbit_profile');history.replaceState(history.state,'',u.href);setTimeout(()=>show('game'),120)}catch{}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',autoOpenGameProfile,{once:true});else autoOpenGameProfile();
window.NexusAccount={
 get identity(){return identity},
 get rootPrefix(){return rootPrefix},
 getActivity(){flushActivity();return activity()},
 getCachedGameHistory,
 mergeActivity(incoming){const current=activity();for(const [id] of appDirectory){const row=incoming?.[id];if(!row||typeof row!=='object')continue;const old=current[id]||{};const n=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,Number.MAX_SAFE_INTEGER):0;current[id]={visits:Math.max(n(old.visits),n(row.visits)),seconds:Math.max(n(old.seconds),n(row.seconds)),last:Math.max(n(old.last),n(row.last))}}localStorage.setItem(activityKey,JSON.stringify(current));},
 show,api,status,scope,best,fetchBest,getXP,awardXP,streakSnapshot,exportProfileData,importProfileData,
 attach(id){const b=document.getElementById(id);if(b){buttons.add(b);b.onclick=show;labels()}}
};
status().then(async s=>{
 if(switchingAccount)return;
 if(verified(s.user)&&['cloud','google'].includes(identity.kind)&&s.user.id!==identity.id){setSession(account(s.user));location.reload();return}
 if(confirmed){
  if(isGoogleProfile(identity)){
   const games=/^(cipher|rush|lights|memory|slide|reef|four|chess|calculator|keystory|wordwise|nile|arcade|voxel|expedition|frontier|deadsignal|riftbound)_(ten|perfect|packs|century|relay|lives|cup|circuit|duel|run|trail|daily|flux|gauntlet|precision|marathon)$/;
   const marks='nexus.best.',suffix='.account.'+identity.id;
   const done=scope('nexus.sync.googleMigration.v1');
   if(!localStorage.getItem(done)){
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k?.startsWith(marks)||!k.endsWith(suffix))continue;const game=k.slice(marks.length,-suffix.length),points=Number(localStorage.getItem(k));if(games.test(game)&&Number.isSafeInteger(points)&&points>0&&points<=1e8)queue[game]=Math.max(queue[game]||0,points)}
    storeQueue();localStorage.setItem(done,'1')
   }
  }
  if(identity.kind!=='cloud')adoptSameProfile(account(s.user));
  await flush();return
 }
 if(identity.kind==='cloud'&&s.configured===true){
  if(isGoogleProfile(identity)){adoptSameProfile({...identity,kind:'google'});return}
  if(!s.user){setSession(guest);location.reload()}
  return
 }
 if(verified(s.user)&&identity.kind==='guest'&&!identity.manual){setSession(account(s.user));location.reload()}
}).catch(()=>{});
})();
