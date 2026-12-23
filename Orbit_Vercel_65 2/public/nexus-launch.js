(()=>{
'use strict';
if(window.NexusLaunch)return;
const account=window.NexusAccount, byId=id=>document.getElementById(id);
const make=(tag,content,cls)=>{const n=document.createElement(tag);if(content!=null)n.textContent=String(content);if(cls)n.className=cls;return n};
const btn=(label,fn,cls)=>{const b=make('button',label,cls);b.type='button';b.addEventListener('click',fn);return b};
const collections=[
 ['all','All worlds',()=>true],
 ['arcade','Arcade & action',a=>['Arcade','Action'].includes(a.cat)],
 ['brain','Puzzles & strategy',a=>['Puzzle','Strategy','Brain','Word'].includes(a.cat)],
 ['create','Build & create',a=>['Sandbox','Create','Build','Music'].includes(a.cat)],
 ['learn','Learn & explore',a=>['Learn','Skill','Explore','Infinity'].includes(a.cat)],
 ['relax','Relax & seasonal',a=>['Focus','Holiday'].includes(a.cat)||a.id==='arcade2'],
 ['untouched','New to me',a=>!data.counts[a.id]&&!activity()[a.id]?.visits],
 ['played','Recently explored',a=>!!(data.counts[a.id]||activity()[a.id]?.visits)]
];
let collection='all';
function activity(){try{return account.getActivity()||{}}catch{return {}}}
window.NexusLaunch={matches:a=>(collections.find(x=>x[0]===collection)||collections[0])[2](a)};
const collectionHost=byId('nx-collections');
for(const [id,name] of collections){
 const b=btn(name,()=>{collection=id;byId('category').value='All';only=false;byId('search').value='';collectionHost.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.collection===id)));render()});
 b.dataset.collection=id;b.setAttribute('aria-pressed',String(id==='all'));collectionHost.append(b);
}
function resetCollections(){collection='all';collectionHost.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.collection==='all')))}
byId('clearFilters')?.addEventListener('click',()=>{resetCollections();render()});
function metrics(host,items,cls='nx-metric-grid'){const grid=make('div',null,cls);for(const [value,label] of items){let cell=make('div');cell.append(make('strong',value),make('span',label));grid.append(cell)}host.append(grid);return grid}
function timeLabel(s){let min=Math.max(0,Math.floor((Number(s)||0)/60));return min>=60?Math.floor(min/60)+'h '+min%60+'m':min+'m'}
function updateDesk(){
 const a=activity(),rows=Object.values(a).filter(x=>x&&typeof x==='object'),played=apps.filter(x=>!!(data.counts[x.id]||a[x.id]?.visits)).length;
 byId('nx-player-summary').textContent=account.identity.name+' · Activity tracked on this device';
 const host=byId('nx-player-metrics');host.replaceChildren();
 const xp=account.getXP?.()||{level:1};
 const v=[played+'/'+apps.length,'Worlds explored',timeLabel(rows.reduce((n,x)=>n+(Number(x.seconds)||0),0)),'Page time',xp.level,'Level'];
 for(let i=0;i<v.length;i+=2){const cell=make('div');cell.append(make('strong',v[i]),make('span',v[i+1]));host.append(cell)}
 const last=apps.map(game=>({game,t:Math.max(Number(a[game.id]?.last)||0,...data.history.filter(h=>h.id===game.id).map(h=>Number(h.t)||0))})).filter(x=>x.t>0).sort((x,y)=>y.t-x.t)[0]?.game;
 const link=byId('continue');link.hidden=false;link.style.removeProperty('display');link.setAttribute('aria-disabled',String(!last));link.tabIndex=last?0:-1;link.title=last?last.name:'';
 if(last){link.href=last.url;link.textContent=last.name;link.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();openApp(last.id)}}}else{link.removeAttribute('href');link.textContent='';link.onclick=null}
 for(const game of apps){const card=staticCards.get(game.id),visits=Math.max(Number(data.counts[game.id])||0,Number(a[game.id]?.visits)||0);if(visits)card.querySelector('.count').textContent=visits+(visits===1?' visit':' visits')+' · '+timeLabel(a[game.id]?.seconds)+' page time';}
 if(collection!=='all')byId('clearFilters').hidden=false;updateCircuit(a);
}
document.addEventListener('nexus-render',updateDesk);
function openDialog(title){
 const prior=byId('nxLaunchDialog');if(prior?.open)prior.close();prior?.remove();
 const dialog=make('dialog',null,'nx-dialog');dialog.id='nxLaunchDialog';dialog.setAttribute('aria-labelledby','nxLaunchDialogTitle');
 const host=make('div',null,'nx-modal-body'),top=make('div',null,'nx-modal-top'),heading=make('h2',title);heading.id='nxLaunchDialogTitle';
 top.append(heading,btn('Close',()=>dialog.close()));host.append(top);dialog.append(host);document.body.append(dialog);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();return {dialog,host};
}
async function shareLink(url,title,msg){
 try{
  if(navigator.share){await navigator.share({title,url});msg.textContent='Shared.';return}
  if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(url);msg.textContent='Link copied!';return}
 }catch(e){if(e.name==='AbortError')return;}
 const box=openDialog('Share '+title);box.host.append(make('p','Copy this link and share it with a friend.'));const input=make('input');input.readOnly=true;input.value=url;input.setAttribute('aria-label','Share link');box.host.append(input);input.focus();input.select();
}
function gameUrl(game){return new URL(game.url,location.href).href}
function profile(game,title){
 const {dialog,host}=openDialog(title||game.name);
 const original=staticCards.get(game.id),art=make('div',null,'nx-modal-art');art.style.setProperty('--appaccent',original.style.getPropertyValue('--appaccent'));art.dataset.game=game.id;art.setAttribute('aria-hidden','true');
 const icon=original.querySelector('.preview svg');if(icon)art.append(icon.cloneNode(true));host.append(art,make('p',game.cat+' · '+game.desc));
 const row=activity()[game.id]||{},visits=Math.max(Number(row.visits)||0,Number(data.counts[game.id])||0),seconds=Number(row.seconds)||0;
 metrics(host,[[visits,'Visits'],[timeLabel(seconds),'Page time'],[row.last?new Date(row.last).toLocaleDateString():'—','Last active']]);
 host.append(make('h3','Your milestones'));
 const marks=make('div',null,'nx-milestones');
 for(const [name,done] of [['First visit',visits>=1],['Five visits',visits>=5],['30 minutes exploring',seconds>=1800],['One hour exploring',seconds>=3600]]){let el=make('span',(done?'✓ ':'○ ')+name);el.dataset.done=String(done);marks.append(el)}
 host.append(marks,make('p','Profile for '+account.identity.name+'. Activity is saved on this device. Cloud library can merge your activity across devices; supported game scores sync separately.'));
 const actions=make('div',null,'nx-modal-actions'),status=make('p');status.setAttribute('role','status');
 const fav=btn(data.favorites.includes(game.id)?'Remove favorite':'Add favorite',()=>{const b=original.querySelector('.favorite');b.click();fav.textContent=data.favorites.includes(game.id)?'Remove favorite':'Add favorite';status.textContent=data.favorites.includes(game.id)?'Added to favorites.':'Removed from favorites.'});
 actions.append(btn('Play now →',()=>openApp(game.id),'nx-main-action'),fav,btn('Share game',()=>shareLink(gameUrl(game),game.name,status)));
 host.append(actions,status);
}
for(const game of apps){
 const card=staticCards.get(game.id),anchor=card.querySelector('.card-profile');
 const tag=make('div',game.cat,'nx-category');card.insertBefore(tag,card.querySelector('h3'));
 anchor.textContent='Profile';anchor.setAttribute('aria-label','Open '+game.name+' profile');anchor.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();profile(game)});
 const preview=card.querySelector('.preview');preview.removeAttribute('aria-hidden');preview.setAttribute('role','img');preview.setAttribute('aria-label',game.name+' cover illustration');
}
function dailyCircuit(){
 const groups=[apps.filter(x=>['Arcade','Action'].includes(x.cat)),apps.filter(x=>['Puzzle','Strategy','Brain'].includes(x.cat)),apps.filter(x=>['Create','Learn','Skill','Explore','Build','Music','Focus','Holiday','Infinity','Sandbox'].includes(x.cat))];
 let hash=2166136261;for(const ch of today())hash=Math.imul(hash^ch.charCodeAt(0),16777619);
 return groups.map((g,i)=>g[((hash>>>0)+Math.imul(i+1,1009))%g.length]);
}
function updateCircuit(a){
 const host=byId('nx-circuit-games'),next=byId('nx-circuit-next'),chosen=dailyCircuit();
 const done=g=>Boolean((data.days[today()]||[]).includes(g.id)||(a[g.id]?.last&&new Date(a[g.id].last).toDateString()===new Date().toDateString()));
 let complete=chosen.filter(done).length;byId('nx-circuit-progress').textContent=complete+' / 3';
 host.replaceChildren(...chosen.map(g=>{const item=btn((done(g)?'✓ ':'')+g.name,()=>profile(g),done(g)?'nx-circuit-done':'');item.setAttribute('aria-label',(done(g)?'Explored: ':'Explore: ')+g.name);return item}));
 next.disabled=complete===3;next.textContent=complete===3?'Circuit complete!':'Explore next →';next.onclick=()=>{const fresh=activity();const g=dailyCircuit().find(x=>!((data.days[today()]||[]).includes(x.id)||(fresh[x.id]?.last&&new Date(fresh[x.id].last).toDateString()===new Date().toDateString())));if(g){location.assign(gameUrl(g));}else{updateCircuit(fresh);}};
}
function pickDaily(){const day=today();let seed=2166136261;for(const ch of day)seed=Math.imul(seed^ch.charCodeAt(0),16777619);return apps[(seed>>>0)%apps.length]}
byId('nx-daily').onclick=()=>profile(pickDaily(),'Daily pick · '+pickDaily().name);
function surprise(){let pool=apps.filter(a=>window.NexusLaunch.matches(a)&&!activity()[a.id]?.visits);if(!pool.length)pool=apps.filter(a=>window.NexusLaunch.matches(a));if(!pool.length)pool=apps;const g=pool[Math.floor(Math.random()*pool.length)];profile(g,'Surprise pick · '+g.name)}
byId('nx-surprise').onclick=surprise;byId('random').onclick=surprise;
byId('nx-share').onclick=()=>shareLink(new URL('./index.html',location.href).href,'Nexus Orbit',byId('nx-discovery-status'));
for(const a of document.querySelectorAll('.discover-grid a')){const game=apps.find(x=>new URL(x.url,location.href).pathname===new URL(a.href).pathname);if(game)a.addEventListener('click',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();openApp(game.id)}})}
// Local library backup: intentionally excludes notebook, credentials, individual saves and game scores.
function librarySnapshot(){return {version:1,favorites:data.favorites.slice(),counts:{...data.counts},history:data.history.slice(0,80),days:Object.fromEntries(Object.entries(data.days).slice(-366)),activity:activity()}}
function mergeLibrary(saved){
 const incoming=cleanProfile({...saved,name:data.name,notes:data.notes});
 data={...data,favorites:[...new Set([...data.favorites,...incoming.favorites])],counts:Object.fromEntries(apps.map(a=>[a.id,Math.max(data.counts[a.id]||0,incoming.counts[a.id]||0)])),history:[...data.history,...incoming.history].sort((a,b)=>b.t-a.t).filter((x,i,all)=>all.findIndex(y=>x.id===y.id&&x.t===y.t)===i).slice(0,80),days:Object.fromEntries([...new Set([...Object.keys(data.days),...Object.keys(incoming.days)])].map(k=>[k,[...new Set([...(data.days[k]||[]),...(incoming.days[k]||[])])]]))};if(saved.activity)account.mergeActivity(saved.activity);save();render()
}
byId('nx-cloud').onclick=async()=>{
 const {host}=openDialog('Cloud library');host.append(make('p','Save favorites, launcher visits, page-time records and activity history to your private Nexus account. Your notebook, individual game progress and credentials are not included.'));
 const status=make('p','Checking your account…');status.setAttribute('role','status');host.append(status);
 if(account.identity.kind!=='cloud'){status.textContent='Sign in to your cloud account to use this feature.';host.append(btn('Open sign-in',()=>{byId('nxLaunchDialog')?.close();account.show()}));return}
 let remote=null,busy=false;const actions=make('div',null,'nx-modal-actions');
 const run=fn=>async()=>{if(busy)return;busy=true;for(const b of actions.querySelectorAll('button'))b.disabled=true;try{await fn()}catch(e){status.textContent=e.message}finally{busy=false;saveBtn.disabled=false;loadBtn.disabled=!remote?.snapshot;deleteBtn.disabled=!remote?.snapshot}};
 const refresh=async()=>{remote=await account.api('library','GET',undefined,true);status.textContent=remote.snapshot?'Cloud library saved '+new Date(remote.updated).toLocaleString()+'.':'No cloud library saved yet.'};
 const saveBtn=btn('Save this library',run(async()=>{if(profileLocked)throw Error('Local profile is unreadable. Export it before using cloud backup.');if(remote?.snapshot&&!confirm('Replace the previous cloud library with this device’s library? Restore and merge first if you want to keep both.'))return;await account.api('library','POST',{snapshot:librarySnapshot(),revision:remote?.revision||0},true);await refresh();status.textContent='Library saved to your cloud account.'}),'nx-main-action');
 const loadBtn=btn('Restore and merge',run(async()=>{if(profileLocked)throw Error('Local profile is unreadable. Export it before restoring.');await refresh();if(!remote.snapshot)return;mergeLibrary(remote.snapshot);status.textContent='Cloud library merged into this device. Existing notebook and game saves were kept.'}));
 const deleteBtn=btn('Delete cloud copy',run(async()=>{if(!remote?.snapshot||!confirm('Delete your cloud library backup? Device data will be kept.'))return;await account.api('library','DELETE',{revision:remote.revision},true);await refresh();status.textContent='Cloud library copy deleted.'}));actions.append(saveBtn,loadBtn,deleteBtn);host.append(actions);saveBtn.disabled=loadBtn.disabled=deleteBtn.disabled=true;
 try{await refresh();saveBtn.disabled=false;loadBtn.disabled=deleteBtn.disabled=!remote.snapshot}catch(e){status.textContent=e.message}
};
// Public settings never gate gameplay or loading the local catalog.
async function portalSettings(){
 try{
  const settings=await account.api('portal');
  if(!settings.available)return;
  const game=apps.find(x=>x.id===settings.featured),featured=byId('startDrift');
  if(game){featured.textContent=game.name+' →';featured.onclick=()=>openApp(game.id)}
  const message=String(settings.announcement||'');
  byId('nx-announcement-text').textContent=message;byId('nx-announcement').hidden=!message;
 }catch{}
}
async function verifyOwner(){
 const link=byId('nx-owner-link'),who=account.identity;
 // Showing a link confers no privileges. Every private request still requires
 // the matching authenticated, server-verified Google owner.
 const likelyOwner=String(who.email||'').trim().toLowerCase()==='junesworldb960@gmail.com'&&['cloud','google'].includes(who.kind);
 link.hidden=!likelyOwner;
 if(who.kind!=='cloud')return;
 try{link.hidden=(await account.api('owner/access','GET',undefined,true)).owner!==true}catch(e){if(e.code==='HTTP_403')link.hidden=true}
}
portalSettings();verifyOwner();
window.addEventListener('pageshow',e=>{if(e.persisted)verifyOwner()});
 document.querySelector('.nx-brand')?.addEventListener('click',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();window.scrollTo({top:0,behavior:'auto'})}});
render();window.addEventListener('pageshow',updateDesk);document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDesk()});
})();

