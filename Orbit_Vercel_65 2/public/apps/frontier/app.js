(()=>{'use strict';
const E=window.FrontierEngine,$=id=>document.getElementById(id),STORE='orbit.frontier.profile.v1',ACTIVE='orbit.frontier.colony.v1',storage=window.OrbitStorage||localStorage;
const blank=()=>({version:1,history:[],saved:[],rewarded:[],prefs:{palette:'ice',sounds:false,motion:false,confirmEnd:false},missions:0,wins:0,best:0,turns:0,peakPop:0,techs:0});
const read=(k,f)=>{try{return JSON.parse(storage.getItem(k)||'null')??f}catch{return f}},write=(k,v)=>{try{storage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const old=read(STORE,{});let records={...blank(),...(old?.version===1?old:{}),prefs:{...blank().prefs,...old?.prefs}};
for(const k of ['history','saved','rewarded'])if(!Array.isArray(records[k]))records[k]=[];
for(const k of ['missions','wins','best','turns','peakPop','techs'])if(!Number.isSafeInteger(records[k])||records[k]<0)records[k]=0;
let colony=read(ACTIVE,null),selected=E.HOME,view='start',terrainView=false,undoStack=[];
if(colony)try{E.validate(colony)}catch{colony=null}
const text=(id,v)=>{$(id).textContent=v},fmt=v=>Number(v||0).toLocaleString(),date=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const node=(t,tx,cls)=>{const n=document.createElement(t);if(tx!==undefined)n.textContent=tx;if(cls)n.className=cls;return n},btn=(label,fn,cls)=>{const b=node('button',label,cls);b.type='button';b.onclick=fn;return b};
const names={credits:'Credits',metal:'Metal',food:'Food',water:'Water',science:'Science'};
const colors={plain:'#344650',ridge:'#56606a',ice:'#2c6d85',ore:'#654b3a',geo:'#7d5940',crystal:'#604f7b',forest:'#335d55'};
const signed=n=>n>0?'+'+n:String(n),costText=c=>Object.entries(c).map(([k,v])=>v+' '+names[k]).join(' · ');
function save(){const a=write(STORE,records),b=write(ACTIVE,colony);return a&&b}
function notify(msg,which=view){text(which==='research'?'researchStatus':which==='settings'?'settingsStatus':which==='start'?'startStatus':'commandStatus',msg)}
function audio(ok){if(!records.prefs.sounds)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(ok?480:180,c.currentTime);o.frequency.exponentialRampToValueAtTime(ok?650:110,c.currentTime+.10);g.gain.setValueAtTime(.07,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.13);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.15);o.onended=()=>c.close()}catch{}}
function settings(){const palette=['ice','gold','mint'].includes(records.prefs.palette)?records.prefs.palette:'ice';document.body.dataset.palette=palette;document.body.classList.toggle('reduce-motion',!!records.prefs.motion);$('palette').value=palette;for(const k of ['sounds','motion','confirmEnd'])$(k).checked=!!records.prefs[k]}
function show(next){view=next;for(const e of document.querySelectorAll('.view'))e.hidden=e.id!==view;for(const b of document.querySelectorAll('[data-view]')){b.classList.toggle('selected',b.dataset.view===next);b.setAttribute('aria-current',b.dataset.view===next?'page':'false')}render();window.scrollTo({top:0,behavior:'auto'})}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));
function start(p,force=false){try{if(colony?.status==='active'&&!force&&!confirm('Replace your unfinished colony? Current planning will be lost.'))return;colony=E.create(p);colony.reported=false;selected=E.HOME;undoStack=[];terrainView=false;save();show('command');notify('Select an empty neighboring tile and build a facility.')}catch(e){notify(e.message,'start')}}
$('scenario').replaceChildren(...Object.entries(E.SCENARIOS).map(([id,s])=>new Option(s.name,id)));$('scenario').value='settlement';
function scenarioDesc(){text('scenarioDesc',E.SCENARIOS[$('scenario').value]?.desc||'')}$('scenario').onchange=scenarioDesc;scenarioDesc();
$('randomize').onclick=()=>{$('seed').value=E.newSeed();notify('New map seed ready.','start')};
$('launch').onclick=()=>{try{start({seed:$('seed').value.trim()||E.newSeed(),scenario:$('scenario').value,tier:+$('difficulty').value})}catch(e){notify(e.message,'start')}};
$('quickStart').onclick=()=>start({seed:E.newSeed(),scenario:'settlement',tier:2});$('resume').onclick=()=>show('command');$('daily').onclick=()=>start(E.daily(date()));
$('load').onclick=()=>{try{start(E.parse($('codeInput').value))}catch(e){notify(e.message,'start')}};$('codeInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('load').click()});
$('goStart').onclick=()=>show('start');$('researchStart').onclick=()=>show('start');$('backMap').onclick=()=>show('command');$('reportsBtn').onclick=()=>show('reports');
function stats(host,items){host.replaceChildren(...items.map(([value,label])=>{const d=node('div');d.append(node('b',typeof value==='number'?fmt(value):value),node('span',label));return d}))}
function renderStart(){text('totalMissions',fmt(records.missions));text('wins',fmt(records.wins));$('resume').hidden=!colony;}
function resourceGrid(host){const q=E.projection(colony);const arr=Object.entries(names).map(([k,n])=>[n,fmt(colony.r[k]),signed(q.supply[k]),q.supply[k]<0]);
 arr.push(['Power',q.output+' / '+q.demand,q.ratio<1?'Shortage':'Balanced',q.ratio<1],['Colonists',colony.pop+' / '+q.capacity,'Capacity',false],['Morale',colony.morale+'%',signed(q.moraleDelta),q.moraleDelta<0]);
 host.replaceChildren(...arr.map(([label,value,delta,neg])=>{const d=node('div');d.append(node('span',label),node('b',value),node('small',delta,neg?'neg':''));return d}))}
function action(fn,msg){if(!colony||colony.status!=='active')return;try{const prev=colony;const next=fn(colony);if(!next)return;undoStack.push(prev);if(undoStack.length>25)undoStack.shift();colony=next;save();audio(true);render();notify(msg)}catch(e){audio(false);notify(e.message)}}
function renderMap(){const host=$('map'),adj=E.connected(colony);host.classList.toggle('show-terrain',terrainView);host.replaceChildren(...colony.map.map((c,i)=>{
 const b=btn(terrainView?E.TERRAINS[c.terrain][1]:c.building==='hub'?'H':c.building?E.B[c.building].icon:E.TERRAINS[c.terrain][1],()=>{selected=i;renderMap();renderTile();notify('')},'tile'+(c.building?' occupied':'')+(c.building==='hub'?' hub':'')+(selected===i?' selected':'')+(!c.building&&E.near(i).some(j=>adj.has(j))?' connected-edge':''));
 if(b.textContent==='✦')b.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="vertical-align:-.12em;display:inline-block"><path fill="currentColor" d="M12 0 15.1 8.9 24 12 15.1 15.1 12 24 8.9 15.1 0 12 8.9 8.9Z"/></svg>';
 b.dataset.terrain=c.terrain;b.setAttribute('aria-label','Row '+(Math.floor(i/E.W)+1)+', column '+(i%E.W+1)+', '+E.TERRAINS[c.terrain][0]+(c.building?', '+(c.building==='hub'?'Command hub':E.B[c.building].name)+' level '+c.level:', empty'));b.setAttribute('aria-pressed',String(selected===i));b.title=b.attrs?.['aria-label']||E.TERRAINS[c.terrain][0];
 if(c.building){b.append(node('span',c.level,'level'));if(!terrainView){const label=node('span',E.TERRAINS[c.terrain][1],'terrain-label');if(c.terrain==='crystal')label.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="vertical-align:-.12em;display:inline-block"><path fill="currentColor" d="M12 0 15.1 8.9 24 12 15.1 15.1 12 24 8.9 15.1 0 12 8.9 8.9Z"/></svg>';b.append(label)}}return b}));
 text('mapCaption',E.W+' × '+E.H+' map · '+adj.size+' connected '+(adj.size===1?'facility':'facilities'));
}
function renderTile(){
 const c=colony.map[selected],q=E.projection(colony),name=c.building==='hub'?'Command hub':c.building?E.B[c.building].name:'Empty site';
 text('tileTitle',name+' · R'+(Math.floor(selected/E.W)+1)+' C'+(selected%E.W+1));
 text('tileDesc',E.TERRAINS[c.terrain][0]+(c.building==='hub'?' · Provides initial power, food, water, science and credits.':c.building?' · Level '+c.level+' · '+E.B[c.building].desc:' · Choose a compatible facility below.'));
 const list=$('buildings'),actions=$('tileActions');list.replaceChildren();actions.replaceChildren();
 if(c.building){
  const cost=E.upgradeCost(colony,selected);if(cost){const upgrade=btn('Upgrade · '+costText(cost),()=>action(s=>E.upgrade(s,selected),'Facility upgraded.'));upgrade.disabled=colony.status!=='active'||!E.affordable(colony,cost);actions.append(upgrade)}
  if(c.building!=='hub'){const b=btn('Recycle',()=>{if(confirm('Recycle this facility? Only part of its base cost is recovered.'))action(s=>E.demolish(s,selected),'Facility recycled.')},'danger');b.disabled=colony.status!=='active';actions.append(b)}
  if(!cost&&c.building!=='hub')list.append(node('p',c.level>=3?'Maximum level reached.':'This facility cannot be upgraded.','muted'));return
 }
 const choices=Object.entries(E.B).map(([id,b])=>({id,b,reason:E.buildCheck(colony,selected,id)})).sort((x,y)=>Number(!!x.reason)-Number(!!y.reason));
 for(const {id,b,reason} of choices){const button=btn('',()=>action(s=>E.build(s,selected,id),'Built '+b.name+'.'),'build');button.disabled=!!reason;button.title=reason||b.desc;const d=node('div');d.append(node('b',b.name),node('small',costText(b.cost)),node('small',reason||b.desc));button.append(node('span',b.icon,'icon'),d);list.append(button)}
}
function renderObjectives(){const goals=E.objective(colony),host=$('objectives');host.replaceChildren();if(!goals.length){host.append(node('p','Sandbox mode: develop your colony without a fixed objective.','muted'));return}
 for(const g of goals){const row=node('div',undefined,'obj-row'),progress=node('progress');progress.max=g.target;progress.value=Math.min(g.value,g.target);progress.setAttribute('aria-label',g.label);row.append(node('span',(g.done?'✓ ':'')+g.label),node('strong',g.value+' / '+g.target),progress);host.append(row)}}
function renderForecast(){const q=E.projection(colony),prod=$('production');prod.replaceChildren(...Object.entries(q.supply).map(([k,v])=>{const n=node('div');n.append(node('span',names[k]),node('b',signed(v),v<0?'neg':''));return n}));const d=node('div');d.append(node('span','Powered output'),node('b',Math.round(q.ratio*100)+'%',q.ratio<1?'neg':''));prod.append(d);
 $('weather').replaceChildren(...[0,1,2].map(i=>{const w=E.weather(colony,colony.turn+i),n=node('div',undefined,'weather-item');n.append(node('strong',i?'T+'+i:'Current'),node('span',w.name+' · '+w.desc));return n}));
 $('journal').replaceChildren(...colony.log.slice(0,22).map(e=>{const n=node('p');n.append(node('b','T'+e.turn),document.createTextNode(' '+e.text));return n}));
}
function renderCommand(){
 const active=colony?.status==='active';$('noColony').hidden=!!colony;$('colonyArea').hidden=!colony;$('advance').disabled=!active;$('copyCode').disabled=$('copyLink').disabled=!colony;$('undo').disabled=!active||!undoStack.length;
 if(!colony){text('missionKicker','COLONY COMMAND');text('missionName','No colony');return}
 const scen=E.SCENARIOS[colony.params.scenario],q=E.projection(colony);text('missionKicker',E.TIERS[colony.params.tier-1].toUpperCase()+' · TURN '+colony.turn+(scen.turns?' / '+scen.turns:''));text('missionName',scen.name);text('turnLimit',scen.turns?Math.max(0,scen.turns-colony.turn+1)+' turns remaining':'No deadline');
 text('mapMode',terrainView?'View facilities':'View terrain');resourceGrid($('resources'));renderMap();renderTile();renderObjectives();renderForecast();$('endMission').disabled=!active;$('result').hidden=active;
 if(!active){text('resultTitle',colony.status==='won'?'Mission accomplished':colony.status==='lost'?'Mission incomplete':'Mission concluded');text('resultDetail',colony.reason+' · '+fmt(colony.score)+' points · '+colony.pop+' colonists · '+(colony.turn-1)+' turns completed.')}
}
$('mapMode').onclick=()=>{terrainView=!terrainView;renderCommand()};
$('undo').onclick=()=>{if(undoStack.length&&colony?.status==='active'){colony=undoStack.pop();save();render();notify('Last planning action undone.')}};
$('advance').onclick=()=>{if(!colony||colony.status!=='active')return;const q=E.projection(colony);if(records.prefs.confirmEnd&&!confirm('End this turn and apply projected resource changes?'))return;try{colony=E.advance(colony);undoStack=[];records.peakPop=Math.max(records.peakPop,colony.pop);records.techs=Math.max(records.techs,colony.tech.length);if(colony.status!=='active')recordFinish();save();audio(colony.status!=='lost');render();notify(colony.status==='active'?'New turn · '+E.weather(colony).name+'.':colony.reason)}catch(e){notify(e.message)}};
$('endMission').onclick=()=>{if(colony?.status==='active'&&confirm('Conclude this colony mission and record the result?')){colony=E.end(colony);undoStack=[];recordFinish();save();render();notify('Mission recorded.')}};
function recordFinish(){if(!colony||colony.reported||colony.status==='active')return;colony.reported=true;const code=E.code(colony.params),win=colony.status==='won';records.missions++;if(win)records.wins++;records.best=Math.max(records.best,colony.score);records.turns+=colony.turn-1;records.peakPop=Math.max(records.peakPop,colony.pop);records.techs=Math.max(records.techs,colony.tech.length);
 records.history.unshift({code,score:colony.score,result:colony.status,turns:colony.turn-1,pop:colony.pop,at:Date.now()});records.history=records.history.slice(0,80);
 if(win&&!records.rewarded.includes(code)&&records.rewarded.length<2000){records.rewarded.push(code);window.NexusAccount?.awardXP?.(60*colony.params.tier,'Frontier Command mission');window.OrbitProgress?.event?.('round',{game:'frontier_'+colony.params.scenario,win:true,difficulty:colony.params.tier})}
 if(win&&colony.params.scenario!=='sandbox'){const cat={settlement:'run',discovery:'perfect',commerce:'circuit',survival:'lives'}[colony.params.scenario];window.NexusAccount?.best?.('frontier_'+cat,colony.score)}
}
function renderResearch(){
 $('researchEmpty').hidden=!!colony;$('researchArea').hidden=!colony;if(!colony)return;resourceGrid($('researchResources'));
 text('techCount',colony.tech.length+' / '+Object.keys(E.TECH).length+' discovered');text('tradeCount',Math.max(0,3-colony.tradeCount)+' exchanges left this turn');
 const cards=$('techs');cards.replaceChildren(...Object.entries(E.TECH).map(([id,t])=>{const active=colony.tech.includes(id),card=node('div',undefined,'card'),b=btn(active?'Researched':'Research · '+t.cost+' science',()=>action(s=>E.research(s,id),'Research completed: '+t.name+'.'),active?'':'primary');b.disabled=active||colony.status!=='active'||colony.r.science<t.cost;card.append(node('h3',t.name),node('p',t.desc),b);return card}));
 $('trades').replaceChildren(...E.OFFERS.map(o=>{const d=node('div',undefined,'card'),b=btn('Exchange',()=>action(s=>E.trade(s,o.id),o.name+' completed.'));b.disabled=colony.status!=='active'||colony.tradeCount>=3||!E.affordable(colony,o.cost);d.append(node('h3',o.name),node('p','Pay '+costText(o.cost)+' · Receive '+costText(o.gain)),b);return d}))
}
function validCode(c){try{E.parse(c);return true}catch{return false}}
function labelCode(c){const p=E.parse(c);return E.SCENARIOS[p.scenario].name+' · '+E.TIERS[p.tier-1]}
async function copy(value){try{await navigator.clipboard.writeText(value);return true}catch{try{const t=node('textarea');t.value=value;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}catch{return false}}}
$('copyCode').onclick=async()=>{const c=E.code(colony.params);notify(await copy(c)?'Colony code copied.':c)};
$('copyLink').onclick=async()=>{const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('code',E.code(colony.params));notify(await copy(u.href)?'Colony link copied.':u.href)};
$('replay').onclick=()=>start(colony.params,true);
function bookmark(c){if(!validCode(c))return;if(!records.saved.includes(c)){records.saved.unshift(c);records.saved=records.saved.slice(0,80);save()}renderReports()}
$('saveMap').onclick=()=>{if(colony)bookmark(E.code(colony.params))};
const achievements=[
 ['Landing crew','Record your first mission',r=>r.missions>=1],['First colony','Complete a mission successfully',r=>r.wins>=1],['Pioneer','Win five missions',r=>r.wins>=5],['Researcher','Discover three technologies in a colony',r=>r.techs>=3],['Innovator','Discover all six technologies in one colony',r=>r.techs>=6],['Settlement architect','Reach 20 colonists',r=>r.peakPop>=20],['Long expedition','Complete 100 total turns',r=>r.turns>=100],['Commander','Score at least 5,000 points',r=>r.best>=5000],['Cartographer','Save five different colony codes',r=>r.saved.length>=5],['Diverse frontier','Win three distinct mission scenarios',r=>new Set(r.history.filter(h=>h.result==='won'&&validCode(h.code)).map(h=>E.parse(h.code).scenario)).size>=3]
];
function listRow(list,title,detail,actions){const row=node('div',undefined,'report-row'),left=node('div'),right=node('div',undefined,'row');left.append(node('h3',title),node('small',detail));right.append(...actions);row.append(left,right);list.append(row)}
function renderReports(){stats($('reportMetrics'),[[records.wins,'Mission victories'],[records.best,'Best score'],[records.turns,'Turns completed']]);
 $('badges').replaceChildren(...achievements.map(([title,desc,test])=>{const d=node('div',undefined,'card'+(test(records)?'':' locked'));d.append(node('h3',(test(records)?'✓ ':'○ ')+title),node('p',desc));return d}));
 const history=$('history');history.replaceChildren();if(!records.history.length)history.append(node('p','Completed missions will appear here.','muted'));
 for(const h of records.history){if(!validCode(h?.code))continue;listRow(history,labelCode(h.code),(h.result==='won'?'Won':h.result==='lost'?'Incomplete':'Ended')+' · '+fmt(h.score)+' pts · '+h.turns+' turns · '+new Date(h.at).toLocaleDateString(),[btn('Replay',()=>start(E.parse(h.code))),btn('Save',()=>bookmark(h.code))])}
 const saved=$('bookmarks');saved.replaceChildren();$('saveMap').disabled=!colony;
 if(!records.saved.length)saved.append(node('p','Save your favorite colony maps to return to them later.','muted'));
 for(const c of records.saved.filter(validCode)){const b=btn('Copy',async()=>{b.textContent=await copy(c)?'Copied':'Unavailable'});listRow(saved,labelCode(c),c,[btn('Play',()=>start(E.parse(c))),b,btn('Remove',()=>{records.saved=records.saved.filter(x=>x!==c);save();renderReports()})])}
 text('cloudMessage','Local history belongs to the selected Orbit profile.')
}
$('export').onclick=()=>{const a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,frontier:records,colony},null,2)],{type:'application/json'}));a.download='orbit-frontier-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
$('sync').onclick=async()=>{try{const a=window.NexusAccount;if(a?.identity.kind!=='cloud'){text('cloudMessage','Sign in to see private cloud bests.');return}text('cloudMessage','Checking cloud scores…');const scores=await a.fetchBest();const items=Object.entries(scores).filter(([k])=>k.startsWith('frontier_'));text('cloudMessage',items.length?items.map(([k,v])=>({run:'Settlement',perfect:'Discovery',circuit:'Commerce',lives:'Survival'}[k.slice(9)]||k)+': '+fmt(v)).join(' · '):'No cloud Frontier records yet. Complete a mission successfully.')}catch(e){text('cloudMessage',e.message)}};
$('palette').onchange=()=>{records.prefs.palette=$('palette').value;save();settings()};for(const k of ['sounds','motion','confirmEnd'])$(k).onchange=()=>{records.prefs[k]=$(k).checked;save();settings()};
$('clear').onclick=()=>{if(confirm('Reset only local Frontier progress and map history? Existing cloud bests and other games are not affected.')){const prefs=records.prefs;records={...blank(),prefs};colony=null;undoStack=[];save();notify('Local Frontier data reset.','settings')}};
function render(){if(view==='start')renderStart();else if(view==='command')renderCommand();else if(view==='research')renderResearch();else if(view==='reports')renderReports();else settings()}
$('account').onclick=()=>window.NexusAccount?.show?.();window.nexusBeforeAccountSwitch=()=>save();window.addEventListener('pagehide',save);
if(colony&&colony.status!=='active'&&!colony.reported){recordFinish();save()}
settings();renderStart();
const shared=new URL(location.href).searchParams.get('code');if(shared){try{$('codeInput').value=E.code(E.parse(shared));notify('Shared colony ready. Select Load code.','start')}catch{notify('Invalid shared colony code.','start')}}
})();
