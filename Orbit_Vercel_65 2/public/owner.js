const games=[["voxel", "Voxelcraft"], ["four", "Twenty Four Lab"], ["summit", "FourNums Summit"], ["drift", "Gravity Drift"], ["chess", "Chess Studio"], ["calculator", "Human Calculator Academy"], ["keystory", "KeyStory"], ["wordwise", "Wordwise"], ["nile", "Nile Atlas"], ["arcade", "Mega Arcade"], ["studio", "Orbit Studio"], ["zen", "Orbit Focus Lab"], ["lab", "Orbit Code Lab"], ["christmas", "Winter Wonderland"], ["arcade2", "Holiday Arcade 15-in-1"], ["games2", "Classic & Brain 15-in-1"], ["lab2", "Science & Space Lab"], ["mega", "Orbit Infinity"], ["vault", "Orbit Arcade Vault"], ["arena2", "Orbit Hyper-Arena"], ["music", "Orbit Synth & Rhythm Lab"], ["trivia", "Orbit Trivia & Word Forge"], ["riftbound", "Riftbound Omega"], ["dead-signal", "Dead Signal"], ["hyper-suite", "Orbit Hyper-Suite"], ["expedition", "Orbit Expedition Lab"], ["frontier", "Frontier Command"]];
(()=>{
'use strict';
const $=id=>document.getElementById(id), account=window.NexusAccount;
let revision=0,busy=false,allowed=false;
const status=$('owner-status'),form=$('owner-form'),featured=$('featured'),announcement=$('announcement');
for(const [id,title] of games){const o=document.createElement('option');o.value=id;o.textContent=title;featured.append(o)}
account.attach('owner-account');
function gate(authorized){allowed=authorized;form.hidden=!authorized;$('owner-stats').hidden=!authorized;$('owner-gate').hidden=authorized}
function preview(){$('preview').textContent=announcement.value.trim()||'No announcement will be shown.';$('length').textContent=announcement.value.length+' / 180';$('spotlight-preview').textContent=featured.selectedOptions[0]?.textContent||'Gravity Drift'}
announcement.addEventListener('input',preview);featured.addEventListener('change',preview);
function loadSettings(p){revision=p.revision;featured.value=p.featured;announcement.value=p.announcement;preview();$('updated').textContent=p.updated?'Last published '+new Date(p.updated).toLocaleString():'Default spotlight · no announcement'}
function busyState(value){busy=value;for(const x of form.querySelectorAll('button,input,select,textarea'))x.disabled=value;$('retry').disabled=value}
async function read(){
 if(busy)return;
 gate(false);
 if(account.identity.kind!=='cloud'){status.textContent='Sign in with your owner Google account to continue.';return}
 busyState(true);status.textContent='Checking owner permissions…';
 try{
  const d=await account.api('owner/dashboard','GET',undefined,true);
  if(!d.portal||!d.stats)throw Error('Unexpected server response.');
  $('accounts').textContent=d.stats.accounts.toLocaleString();$('scores').textContent=d.stats.scoreRecords.toLocaleString();$('google-count').textContent=d.stats.googleAccounts.toLocaleString();$('active-count').textContent=d.stats.activeSessions.toLocaleString();$('quest-count').textContent=d.stats.verifiedQuests.toLocaleString();loadSettings(d.portal);gate(true);status.textContent='Owner access verified.';
 }catch(e){status.textContent=e.message}
 finally{busyState(false)}
}
$('retry').onclick=read;
$('copy-site').onclick=async()=>{try{await navigator.clipboard.writeText(new URL('./index.html',location.href).href);status.textContent='Public link copied.'}catch{status.textContent=new URL('./index.html',location.href).href}};
$('reload').onclick=()=>{if(confirm('Reload published settings? Unsaved edits will be discarded.'))read()};
$('clear').onclick=()=>{announcement.value='';preview();announcement.focus()};
form.addEventListener('submit',async event=>{
 event.preventDefault();if(!allowed||busy)return;
 if(!confirm('Publish these changes to the public Nexus Orbit homepage?'))return;
 busyState(true);status.textContent='Publishing…';
 try{const d=await account.api('owner/dashboard','POST',{featured:featured.value,announcement:announcement.value,revision},true);loadSettings(d.portal);status.textContent='Published. Visitors will see the changes when they open or refresh the homepage.'}
 catch(e){status.textContent=e.message;if(['HTTP_401','HTTP_403'].includes(e.code))gate(false)}
 finally{busyState(false)}
});
window.addEventListener('pageshow',e=>{if(e.persisted)read()});
read();
})();
