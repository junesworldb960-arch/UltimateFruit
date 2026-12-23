const games=[["voxel", "Voxelcraft"], ["four", "Twenty Four Lab"], ["summit", "FourNums Summit"], ["drift", "Gravity Drift"], ["chess", "Chess Studio"], ["calculator", "Human Calculator Academy"], ["keystory", "KeyStory"], ["wordwise", "Wordwise"], ["nile", "Nile Atlas"], ["arcade", "Mega Arcade"], ["studio", "Orbit Studio"], ["zen", "Orbit Focus Lab"], ["lab", "Orbit Code Lab"], ["christmas", "Winter Wonderland"], ["arcade2", "Holiday Arcade 15-in-1"], ["games2", "Classic & Brain 15-in-1"], ["lab2", "Science & Space Lab"], ["mega", "Orbit Infinity"], ["vault", "Orbit Arcade Vault"], ["arena2", "Orbit Hyper-Arena"], ["music", "Orbit Synth & Rhythm Lab"], ["trivia", "Orbit Trivia & Word Forge"], ["riftbound", "Riftbound Omega"], ["dead-signal", "Dead Signal"], ["hyper-suite", "Orbit Hyper-Suite"], ["expedition", "Orbit Expedition Lab"], ["frontier", "Frontier Command"]];
(()=>{
'use strict';
const $=id=>document.getElementById(id),account=window.NexusAccount;
const status=$('owner-status'),form=$('owner-form'),featured=$('featured'),announcement=$('announcement');
if(!account){$('gate-title').textContent='Account service unavailable';$('gate-copy').textContent='Reload the page to retry. No permissions have been granted.';$('retry').onclick=()=>location.reload();return}
account.attach('owner-account');$('owner-account').disabled=false;
let revision=0,published=null,allowed=false,checking=false,publishing=false,analyticsBusy=false,stats=null,requestId=0;
const ownerStart=performance.now();
const metrics=[['accounts','Registered accounts'],['googleAccounts','Google accounts'],['activeSessions','Unexpired sessions'],['scoreRecords','Score records'],['verifiedQuests','Verified quests'],['newAccounts7d','New accounts · 7 days'],['newAccounts30d','New accounts · 30 days'],['scoringAccounts','Accounts with scores'],['questPlayers','Verified quest players'],['scoredEvents','Scored game events']];
const draftKey=()=> 'orbit.owner.draft.v1.'+account.identity.id;
const format=n=>Number.isFinite(n)?n.toLocaleString():'—';
const gameName=id=>games.find(x=>x[0]===id)?.[1]||'Gravity Drift';
const gameUrl=id=>new URL('./apps/'+id+'/index.html',location.href).href;
const setStatus=t=>status.textContent=t;
const make=(tag,text,parent)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(parent)parent.append(el);return el};
for(const [id,title] of games){const o=make('option',title,featured);o.value=id}
for(const [key,label] of metrics){const box=make('div',undefined,$('metric-grid'));box.className='loading';const value=make('strong','—',box);value.id='stat-'+key;make('span',label,box)}
function gate(state,message){
 allowed=state;$('owner-content').hidden=!state;$('owner-gate').hidden=state;$('access-chip').textContent=state?'Owner verified':'Private access';
 if(!state){stats=null;$('export-stats').disabled=true;$('gate-title').textContent='Private access';$('gate-copy').textContent=message||'Sign in with the verified owner Google account to continue.';for(const [key] of metrics)$('stat-'+key).textContent='—'}
}
function readDraft(){try{const d=JSON.parse(sessionStorage.getItem(draftKey()));return d&&games.some(x=>x[0]===d.featured)&&typeof d.announcement==='string'&&d.announcement.length<=180?d:null}catch{return null}}
function dirty(){return !!published&&(featured.value!==published.featured||announcement.value!==published.announcement)}
function persistDraft(){if(!allowed)return;try{if(dirty())sessionStorage.setItem(draftKey(),JSON.stringify({featured:featured.value,announcement:announcement.value,at:Date.now()}));else sessionStorage.removeItem(draftKey())}catch{}}
function preview(save=false){
 $('preview').textContent=announcement.value.trim()||'No announcement will be shown.';$('length').textContent=announcement.value.length+' / 180';$('spotlight-preview').textContent=gameName(featured.value);
 $('world-preview').href=gameUrl(featured.value);$('publish').disabled=!allowed||publishing||!dirty();
 $('publish-state').textContent=publishing?'Publishing…':dirty()?'Unsaved changes · draft saved for this tab':'No unpublished changes';
 if(save)persistDraft();
}
function showSettings(p,{restore=false}={}){
 if(!p||!games.some(x=>x[0]===p.featured)||typeof p.announcement!=='string'||!Number.isSafeInteger(p.revision))throw Error('Unexpected settings response.');
 const draft=restore?readDraft():null;
 revision=p.revision;published={featured:p.featured,announcement:p.announcement};
 featured.value=p.featured;announcement.value=p.announcement;
 $('revision').textContent='Revision '+revision;$('updated').textContent=p.updated?'Last published '+new Date(p.updated).toLocaleString():'Default spotlight · no announcement';
 $('load-draft').hidden=!draft||(draft.featured===p.featured&&draft.announcement===p.announcement);
 preview();renderGames();
}
function updateControls(){featured.disabled=!allowed||publishing;announcement.disabled=!allowed||publishing;for(const b of form.querySelectorAll('button:not(#publish)'))b.disabled=!allowed||publishing;preview()}
function renderGames(){
 const host=$('game-list'),q=$('game-search').value.trim().toLowerCase();host.replaceChildren();let count=0;
 for(const [id,title] of games){if(!title.toLowerCase().includes(q)&&!id.includes(q))continue;count++;const row=make('article',undefined,host);row.classList.toggle('selected',featured.value===id);make('strong',title,row);const act=make('div',undefined,row);act.className='row';const a=make('a','Open',act);a.href=gameUrl(id);a.target='_blank';a.rel='noopener';const b=make('button',featured.value===id?'Featured':'Feature',act);b.type='button';b.disabled=featured.value===id||publishing;b.onclick=()=>{featured.value=id;preview(true);renderGames()}}
 $('game-count').textContent=count+' / '+games.length+' worlds';if(!count)make('p','No matching worlds.',host);
}
function showStats(data){stats=data;for(const [key] of metrics){const el=$('stat-'+key);el.textContent=format(data[key]);el.parentElement.classList.remove('loading')}$('stats-status').textContent='Updated '+new Date(data.asOf||Date.now()).toLocaleTimeString();$('export-stats').disabled=false}
async function refreshStats(){
 if(!allowed||analyticsBusy)return;
 const seq=requestId;analyticsBusy=true;$('refresh-stats').disabled=true;$('stats-status').textContent=stats?'Refreshing analytics…':'Loading cloud analytics…';
 try{const d=await account.api('owner/stats','GET',undefined,true);if(seq!==requestId||!allowed)return;if(!d.stats)throw Error('Unexpected analytics response.');showStats(d.stats)}
 catch(e){if(seq!==requestId||!allowed)return;if(['HTTP_401','HTTP_403'].includes(e.code)){gate(false,'Your session or owner access changed. Sign in again.');setStatus(e.message)}else $('stats-status').textContent='Analytics unavailable: '+e.message+' · use Refresh to retry.'}
 finally{analyticsBusy=false;$('refresh-stats').disabled=false}
}
async function read(){
 if(checking||publishing)return;
 checking=true;const seq=++requestId,begin=performance.now();$('retry').disabled=true;
 $('access-chip').textContent='Checking session';setStatus('Verifying owner account…');
 try{
  // If the account bridge is restoring a Google session, wait for its already
  // in-flight status request. A valid cloud identity can skip that extra wait.
  if(account.identity.kind!=='cloud'){
   const state=await account.status();
   if(account.identity.kind!=='cloud'){
    if(state.user&&['google','guest'].includes(account.identity.kind)&&!account.identity.manual){setStatus('Restoring your signed-in account…');return}
    gate(false);setStatus('Sign in with your owner Google account.');return
   }
  }
  const d=await account.api('owner/settings','GET',undefined,true);
  if(seq!==requestId)return;
  showSettings(d.portal,{restore:true});gate(true);updateControls();setStatus('Owner access verified. Homepage controls are ready.');
  $('connection-time').textContent='Editor loaded in '+Math.round(performance.now()-begin)+' ms';$('latency').textContent='Last owner check: '+Math.round(performance.now()-begin)+' ms · page setup '+Math.round(performance.now()-ownerStart)+' ms';
  refreshStats();
 }catch(e){gate(false,e.message);setStatus('Could not verify owner access. '+e.message)}
 finally{checking=false;$('retry').disabled=false}
}
announcement.addEventListener('input',()=>preview(true));featured.addEventListener('change',()=>{preview(true);renderGames()});
$('game-search').oninput=renderGames;
$('clear').onclick=()=>{announcement.value='';preview(true);announcement.focus()};
for(const b of form.querySelectorAll('[data-template]'))b.onclick=()=>{announcement.value=b.dataset.template;preview(true)};
$('random-world').onclick=()=>{const alternatives=games.filter(x=>x[0]!==featured.value);featured.value=alternatives[Math.floor(Math.random()*alternatives.length)][0];preview(true);renderGames()};
$('reload').onclick=()=>{if(!dirty()||confirm('Discard the unpublished draft and restore the last loaded settings?')){featured.value=published.featured;announcement.value=published.announcement;$('load-draft').hidden=true;persistDraft();preview();renderGames()}};
$('load-draft').onclick=()=>{const d=readDraft();if(!d)return;featured.value=d.featured;announcement.value=d.announcement;$('load-draft').hidden=true;preview(true);renderGames()};
$('retry').onclick=read;$('refresh-stats').onclick=refreshStats;
async function copy(text){try{await navigator.clipboard.writeText(text);setStatus('Copied to clipboard.')}catch{setStatus('Copy manually: '+text)}}
$('copy-site').onclick=()=>copy(new URL('./index.html',location.href).href);$('copy-featured').onclick=()=>copy(gameUrl(featured.value));$('copy-announcement').onclick=()=>copy(announcement.value);
$('export-stats').onclick=()=>{if(!allowed||!stats)return;const lines=['Metric,Value',...metrics.map(([k,l])=>'"'+l+'",'+Number(stats[k]||0)),'Updated UTC,'+new Date(stats.asOf||Date.now()).toISOString()];const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=make('a',undefined,document.body);a.href=url;a.download='nexus-aggregate-stats-'+new Date().toISOString().slice(0,10)+'.csv';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!allowed||publishing||!dirty())return;
 if(!confirm('Publish these homepage changes for all visitors?'))return;
 publishing=true;updateControls();setStatus('Publishing…');
 try{const d=await account.api('owner/dashboard','POST',{featured:featured.value,announcement:announcement.value,revision},true);showSettings(d.portal);persistDraft();$('load-draft').hidden=true;setStatus('Published successfully. Visitors will see the new homepage settings on refresh.')}
 catch(e){setStatus(e.message);if(['HTTP_401','HTTP_403'].includes(e.code))gate(false,'Owner access expired. Sign in again.');if(e.code==='HTTP_409'){setStatus('Another session changed the homepage. Your draft is preserved; check access again before retrying.');$('owner-gate').hidden=false;$('gate-title').textContent='Refresh server revision';$('gate-copy').textContent='Check access again and restore your saved draft before publishing.'}}
 finally{publishing=false;updateControls();renderGames()}
});
window.addEventListener('pageshow',e=>{if(e.persisted)read()});
window.addEventListener('storage',e=>{
 if(e.key!=='nexus.identity.v1')return;
 let next=null;try{next=JSON.parse(e.newValue)}catch{}
 if(next?.id===account.identity.id){
  // A cloud connection update is not a profile switch; do not navigate.
  if(next.kind!=='cloud'){gate(false,'Cloud session needs verification. Your unpublished draft is preserved.');setStatus('Check access again to verify your owner session.')}
  return
 }
 gate(false,'Account changed in another tab. Reload to verify.');setStatus('Account changed. Reloading account session…');location.reload()
});
fetch('./build.json',{cache:'no-store'}).then(r=>r.json()).then(d=>{$('build-info').textContent='Deployed build: '+d.build+' · '+d.applications+' worlds'}).catch(()=>{$('build-info').textContent='Build information unavailable'});
read();
})();
