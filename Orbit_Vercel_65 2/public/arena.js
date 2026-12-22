(()=>{
const $=id=>document.getElementById(id),A=NexusAccount;
let rngState=0,dailyMode=false,delay,seed;
const rand=()=>{rngState=(rngState*1664525+1013904223)>>>0;return rngState/4294967296;};
const random=n=>Math.floor(rand()*n),pick=a=>a[random(a.length)],shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const dailySeed=()=>{const d=new Date(),k=app+':'+d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();let h=2166136261;for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);return h>>>0;};
const games={
 cipher:['Codebreaker','Puzzle club','#ffb682','Find the hidden code in ten guesses. Use distinct digits from 1 to 9. Exact means correct position. Misplaced means right digit, wrong position.'],
 rush:['Number rush','Puzzle club','#c4fe6f','Tap every number in order, starting at 1. Each miss costs 25 points.'],
 lights:['Afterglow','Puzzle club','#ffd573','Switch off every light. Each tap flips its tile and its horizontal and vertical neighbors.'],
 memory:['Echo pairs','Puzzle club','#e4acff','Find the matching symbols. A peek reveals the whole deck once, at a cost of 80 points.'],
 slide:['Slipstream','Puzzle club','#73efcc','Slide the numbers into order with the space last. Tap a neighbor or use arrows to move the gap.'],
 reef:['Hidden reef','Puzzle club','#7edaff','Open every safe tile. Numbers count surrounding reefs, including diagonals. Right-click or use Flag mode to mark a reef. The first opening is safe.'],
 chess:['Knight route','Chess Studio','#b2a8ff','Capture each gold star in as few knight moves as possible. Move two squares one way and one sideways.'],
 calculator:['Sum trail','Calculator Academy','#72efd4','Trace a path of adjacent numbers to hit the target exactly. Use the required number of cells. Arrow/WASD keys supported.'],
 keystory:['Wordfall','KeyStory','#ffbc6b','Type a falling word to catch it before it lands. Catch 15 to win. Gold words restore a heart!'],
 wordwise:['Twin words','Wordwise','#b6ed75','Connect each word to its synonym. Build combos for bonus points. Clear the deck to win.'],
 nile:['Time dig','Nile Atlas','#ffcb70','Rebuild the timeline from earliest to latest. A correct pick reveals its approximate date.'],
 arcade:['Prism shift','Mega Arcade','#ff96c3','Rotate the four colors around any selected square clockwise. Match the reference grid within par moves.'],
 simon:['Pulse echo','Puzzle club','#70e6ff','Watch and repeat the glowing light-and-tone sequence. Each round adds one more step!'],
 stroop:['Color clash','Puzzle club','#ff7eb3','Tap the INK color of the word — ignore what the word says! Score as many hits as possible in 30 seconds.']
};
const id=new URLSearchParams(location.search).get('game'),app=Object.hasOwn(games,id)?id:'chess',[title,original,color,guide]=games[app],grid=$('grid'),panel=$('extras'),recKey=A.scope('nexus.arena.'+app);
A.attach('identity');document.title=title+' · Nexus';document.querySelector('h1').textContent=title;document.body.style.setProperty('--a',color);
$('guide').textContent=guide;$('label').textContent=original.toUpperCase()+'   /   ARCADE';
$('classic').href=$('full').href='./apps/'+app+'/index.html';$('classic').textContent='Open '+original+' ↗';
if(original==='Puzzle club'){$('classic').href=$('full').href='./';$('classic').textContent='All games';$('full').hidden=true}
for(const [k,g] of Object.entries(games)){const a=document.createElement('a');a.href='?game='+k;a.textContent=g[0];if(k===app)a.className='on';document.querySelector('nav').append(a)}

let muted=false;
try{muted=window.OrbitStorage.getItem('nexus.arena.mute')==='1';}catch{}
const muteBtn=$('mute');
function syncMute(){if(!muteBtn)return;muteBtn.textContent=muted?'🔇 Muted':'🔊 SFX';muteBtn.setAttribute('aria-pressed',String(muted));}
syncMute();
if(muteBtn)muteBtn.onclick=()=>{muted=!muted;try{window.OrbitStorage.setItem('nexus.arena.mute',muted?'1':'0')}catch{}syncMute();if(!muted)sfx('tick');};

let actx=null;
function sfx(kind){
 if(muted||typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined')return;
 try{
  if(!actx){const C=window.AudioContext||window.webkitAudioContext;actx=new C();}
  if(actx.state==='suspended')actx.resume();
  const now=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();
  o.connect(g);g.connect(actx.destination);
  if(kind==='tick'){o.type='triangle';o.frequency.setValueAtTime(520,now);g.gain.setValueAtTime(.05,now);g.gain.exponentialRampToValueAtTime(.001,now+.06);o.start(now);o.stop(now+.06);}
  else if(kind==='good'){o.type='sine';o.frequency.setValueAtTime(540,now);o.frequency.exponentialRampToValueAtTime(810,now+.11);g.gain.setValueAtTime(.08,now);g.gain.exponentialRampToValueAtTime(.001,now+.14);o.start(now);o.stop(now+.14);}
  else if(kind==='gold'){o.type='sine';o.frequency.setValueAtTime(660,now);o.frequency.setValueAtTime(880,now+.07);o.frequency.setValueAtTime(1174,now+.14);g.gain.setValueAtTime(.09,now);g.gain.exponentialRampToValueAtTime(.001,now+.24);o.start(now);o.stop(now+.24);}
  else if(kind==='bad'){o.type='sawtooth';o.frequency.setValueAtTime(210,now);o.frequency.exponentialRampToValueAtTime(130,now+.16);g.gain.setValueAtTime(.07,now);g.gain.exponentialRampToValueAtTime(.001,now+.18);o.start(now);o.stop(now+.18);}
  else if(kind==='win'){o.type='triangle';[523,659,784,1046].forEach((f,i)=>o.frequency.setValueAtTime(f,now+i*.07));g.gain.setValueAtTime(.09,now);g.gain.exponentialRampToValueAtTime(.001,now+.38);o.start(now);o.stop(now+.38);}
 }catch{}
}

let best=0,bestStreak=0,diff,score,streak=0,roundStart=0,done,frame,keyHandler=null;
try{bestStreak=+window.OrbitStorage.getItem(recKey+'.stk')||0}catch{}
try{best=+window.OrbitStorage.getItem(recKey)||0}catch{}
A.fetchBest().then(x=>{best=Math.max(best,x[app+'_run']||0);hud()}).catch(()=>{});
function hud(){$('status').textContent='Score '+score+'   ·   Best '+best+(streak>1?'   ·   Streak '+streak+'🔥':'')+(bestStreak>1?' (Max '+bestStreak+')':'')+(dailyMode?'   ·   DAILY':'')}
const relay=['chess','calculator','wordwise','nile','arcade','keystory','lights','memory','slide','reef','rush','cipher','simon','stroop'];
const dailyKey=A.scope('orbit.dailyMedals.v1');
let medals={};try{medals=JSON.parse(window.OrbitStorage.getItem(dailyKey))||{}}catch{}
function localDay(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function drawMedals(){
 const box=$('medals');box.replaceChildren();
 const today=medals[localDay()]||{};
 const complete=relay.filter(k=>today[k]).length;
 const line=document.createElement('summary');line.textContent='Daily league · '+complete+' / '+relay.length+' · '+relay.reduce((n,k)=>n+(today[k]||0),0)+' ★';box.append(line);
 const links=document.createElement('div');links.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:12px 0';
 for(const k of relay){
  const a=document.createElement('a');a.href='?game='+k+'&daily=1&level='+$('difficulty').value;
  a.textContent=games[k][0]+' '+('★'.repeat(today[k]||0));a.style.cssText='padding:8px;font-size:12px;color:'+(today[k]?'#ffda87':'white');links.append(a)
 }
 box.append(links)
}
let dayStarted='';
const tourKey=A.scope('nexus.tour.5');
let tour=null;try{tour=JSON.parse(window.OrbitSession.getItem(tourKey));if(!Number.isInteger(tour?.i)||tour.i<0||tour.i>relay.length)tour=null}catch{}
const tourBox=document.createElement('div');$('status').after(tourBox);
const saveTour=()=>{if(tour)window.OrbitSession.setItem(tourKey,JSON.stringify(tour));else window.OrbitSession.removeItem(tourKey)};
function tourRender(){
 tourBox.replaceChildren();$('difficulty').disabled=!!(tour&&tour.level&&relay[tour.i]===app);
 const txt=document.createElement('p');tourBox.append(txt);
 const action=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;tourBox.append(b)};
 const go=()=>location.href='?game='+relay[tour.i]+'&level='+(tour.level||1);
 if(!tour){txt.textContent='Fourteen-game marathon · One round in each arena.';action('Start marathon',()=>{tour={i:0,total:0,wins:0,level:+$('difficulty').value};saveTour();go()});return}
 if(tour.i===relay.length){txt.textContent='Finished · '+tour.wins+' wins · '+tour.total+' pts';action('Close results',()=>{tour=null;saveTour();tourRender()});return}
 txt.textContent='Marathon '+(tour.i+1)+'/'+relay.length+' · '+tour.total+' pts · '+games[relay[tour.i]][0];
 if(app!==relay[tour.i])action('Next game →',go);
 action('Exit marathon',()=>{tour=null;saveTour();tourRender()})
}
tourRender();
let battle=null;
function announce(msg){$('match').textContent=msg}
function choose(kind){
 if(tour){announce('Exit the marathon first.');return}
 battle={kind,scores:[]};dailyMode=false;seed=roll();streak=0;start();
 announce(kind==='duel'?'Player 1 · Finish this board, then pass the device.':'Board 1 / 3 · Score as much as possible.')
}
$('versus').onclick=()=>choose('duel');$('surge').onclick=()=>choose('sprint');
function advance(){
 if(!battle)return;
 let a=battle.scores;a.push(score);
 let duel=battle.kind==='duel';
 if(a.length===(duel?2:3)){
 const sum=a.reduce((x,y)=>x+y,0);
 announce(duel?(a[0]===a[1]?'Draw':a[0]>a[1]?'Player 1 wins':'Player 2 wins')+' · '+a.join(' vs '):'Sprint complete · '+sum+' points');
 if(!duel)A.best(app+'_circuit',sum);
 battle=null;return
 }
 announce((duel?'Pass to Player 2':'Board '+(a.length+1)+' / 3')+' · '+a.join(' + ')+' pts ');
 let b=document.createElement('button');b.textContent=duel?'Start same board':'Continue sprint';
 b.onclick=()=>{if(!duel)seed=roll();streak=0;start();announce(duel?'Player 2 · Beat '+a[0]:'Board '+(a.length+1)+' / 3')};$('match').append(b)
}
function finish(win=true,stars=0){
 if(done)return;
 stats.rounds++;if(win)stats.wins++;
 if(win&&dailyMode&&dayStarted===localDay()){
 stats.daily=new Date().toDateString();
 const day=medals[dayStarted]||={};day[app]=Math.max(day[app]||0,diff);
 medals=Object.fromEntries(Object.entries(medals).slice(-31));try{window.OrbitStorage.setItem(dailyKey,JSON.stringify(medals))}catch{}
 drawMedals()
}
 const ms=Math.round(performance.now()-roundStart);
 if(win)stats.times[diff]=Math.min(ms,stats.times[diff]||Infinity);
 try{window.OrbitStorage.setItem(recKey+'.history',JSON.stringify(stats))}catch{}
 records();
 done=true;cancelAnimationFrame(frame);
 if(win){
 streak++;bestStreak=Math.max(bestStreak,streak);
 try{window.OrbitStorage.setItem(recKey+'.stk',bestStreak)}catch{}
 const secs=(performance.now()-roundStart)/1000,spd=Math.max(0,Math.round(60-secs));
 score+=diff*100+spd+(streak>1?(streak-1)*40:0);sfx('win');
}
 else{streak=0;sfx('bad');}
 best=Math.max(score,best);
 try{window.OrbitStorage.setItem(recKey,best)}catch{}
 if(win&&!dailyMode&&seed>=1&&seed<=1000000){
 const key=app+'-'+diff+'-'+seed;campaign[key]=Math.max(campaign[key]||0,score);
 try{window.OrbitStorage.setItem(campaignKey,JSON.stringify(campaign))}catch{}
 renderLevel()
 }
 stats.runs=[{win,ms,level:diff,seed,points:score},...(stats.runs||[])].slice(0,12);
 try{window.OrbitStorage.setItem(recKey+'.history',JSON.stringify(stats))}catch{}
 records();if(win&&dailyMode&&dayStarted===localDay())A.best(app+'_daily',score);A.best(app+'_run',score);hud();advance();
 if(tour&&relay[tour.i]===app){tour.total+=score;tour.i++;if(win)tour.wins++;saveTour();if(tour.i===relay.length)A.best('arcade_marathon',tour.total);tourRender()}
 const starTxt=win&&stars?'   '+'★'.repeat(stars)+'☆'.repeat(3-stars):'';
 $('result').textContent=(win?'Cleared! ':'Round over · ')+score+' points'+starTxt;
 $('hint').textContent='Press New round to play again.';
}
function btn(host,text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=()=>{if(!done)fn(b)};host.append(b);return b}
function layout(n,cls=''){grid.replaceChildren();grid.className=cls;grid.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))'}
const query=new URLSearchParams(location.search);
const stats={rounds:0,wins:0,times:{}};
try{Object.assign(stats,JSON.parse(window.OrbitStorage.getItem(recKey+'.history')))}catch{}
function records(){
 const host=$('past');host.replaceChildren();
 if(!stats.runs?.length)host.textContent='Finish a round to save a replay.';
 for(const row of stats.runs||[]){
  const b=document.createElement('button');b.textContent=(row.win?'✓ ':'↺ ')+['','Easy','Normal','Expert'][row.level]+' · '+row.points+' pts · '+(row.ms/1000).toFixed(1)+'s';
  b.onclick=()=>{if(tour){announce('Exit marathon first.');return}battle=null;dailyMode=false;streak=0;seed=row.seed;$('difficulty').value=row.level;start();announce('Beat your time of '+(row.ms/1000).toFixed(1)+'s · '+row.points+' pts')};
  host.append(b)
 }

 const t=stats.times[diff];$('records').textContent=stats.wins+' wins / '+stats.rounds+' finished'+(t?' · Fastest '+(t/1000).toFixed(1)+'s':'')+(stats.daily===new Date().toDateString()?' · Daily ✓':'')
}
function start(){if(tour&&tour.level&&relay[tour.i]===app)$('difficulty').value=tour.level;dayStarted=localDay();drawMedals();
 cancelAnimationFrame(frame);
 if(keyHandler){document.removeEventListener('keydown',keyHandler);keyHandler=null;}
 clearTimeout(delay);rngState=seed;roundStart=performance.now();diff=+$('difficulty').value;$('attempts')?.remove();renderLevel();records();done=false;score=0;hud();layout(1);panel.replaceChildren();$('hint').textContent=$('result').textContent='';
 ({rush,cipher,lights:cross,memory:recall,slide,reef,chess:knight,calculator:sum,wordwise:pairs,nile:time,keystory:fall,arcade:prism,simon,stroop})[app]()
}

function knight(){
 let p=56,moves=0,got=0,count=diff+2,par=count*3,history=[],trail=new Set([p]);
 const blocked=new Set();
 let goal=7;
 const valid=(i,j)=>!blocked.has(i)&&!blocked.has(j)&&Math.abs(i%8-j%8)*Math.abs((i>>3)-(j>>3))===2;
 function bfsFrom(src){
  const dist=new Map([[src,0]]),prev=new Map(),q=[src];
  for(let qi=0;qi<q.length;qi++){
   const u=q[qi],d=dist.get(u);
   for(let i=0;i<64;i++)if(!dist.has(i)&&valid(u,i)){dist.set(i,d+1);prev.set(i,u);q.push(i);}
  }
  return {dist,prev};
 }
 function path(){
  const {dist,prev}=bfsFrom(p);
  if(!dist.has(goal))return [];
  const route=[goal];
  let cur=goal;
  while(cur!==p){cur=prev.get(cur);route.push(cur);}
  return route.reverse();
 }
 function allReachable(){
  const {dist}=bfsFrom(p);
  for(let i=0;i<64;i++)if(!blocked.has(i)&&!dist.has(i))return false;
  return true;
 }
 function pickGoal(){
  const {dist}=bfsFrom(p);
  const far=[],mid=[];
  for(let i=0;i<64;i++){
   if(i===p||blocked.has(i)||!dist.has(i))continue;
   const d=dist.get(i);
   if(d>=2)far.push(i);
   else if(d===1)mid.push(i);
  }
  const pool=far.length?far:mid;
  return pool.length?pick(pool):goal;
 }
 if(diff===3){
  // Safely place up to 6 obstacles while keeping p, goal, and ALL open tiles 100% connected
  let tries=0;
  while(blocked.size<6&&tries<120){
   tries++;
   const sq=random(64);
   if(sq===p||sq===goal||blocked.has(sq))continue;
   blocked.add(sq);
   if(!allReachable())blocked.delete(sq);
  }
 }
 if(!path().length)goal=pickGoal();
 btn(panel,'Show next jump −15',()=>{const r=path();const i=r[1];if(i!=null&&grid.children[i]){score=Math.max(0,score-15);grid.children[i].style.outline='3px solid #ffce77';hud()}});
 function draw(){
  const opt=Math.max(0,path().length-1);
  layout(8,'chess');
  $('result').textContent='★ '+got+' / '+count+'   ·   '+moves+' moves (par '+par+(got<count&&opt?' · min '+opt:'')+')';
  for(let i=0;i<64;i++){
   const blk=blocked.has(i),ok=!blk&&valid(i,p),visited=trail.has(i)&&i!==p&&i!==goal;
   const b=btn(grid,blk?'▪':i===p?'♞':i===goal?'★':ok&&diff<3?'•':visited?'·':'',()=>{
    if(blk){sfx('bad');$('hint').textContent='Blocked square — jump around it.';return;}
    if(!ok){sfx('bad');$('hint').textContent='Try an L-shaped move.';return;}
    history.push({p,goal,got,score,trail:new Set(trail)});moves++;p=i;trail.add(i);$('hint').textContent='';
    if(i===goal){
     sfx('gold');score+=150;got++;
     if(got<count)goal=pickGoal();
    }else sfx('tick');
    score=Math.max(0,score-4);hud();draw();
    if(got===count){const stars=moves<=par?3:moves<=par+4?2:1;finish(true,stars);}
   });
   b.disabled=blk;
   b.style.background=blk?'#181c2b':i===goal?'#ffcf64':i===p?color:(i+(i>>3))%2?'#515275':'#a8adc9';
   b.style.color=blk?'#505875':'#161523';
   b.title='abcdefgh'[i%8]+(8-(i>>3));b.setAttribute('aria-label',b.title+' '+b.textContent);
  }
 }
 btn(panel,'Undo',()=>{if(history.length){const h=history.pop();p=h.p;goal=h.goal;got=h.got;score=h.score;trail=h.trail;moves=Math.max(0,moves-1);hud();draw();}});
 draw();
}

function sum(){
 let n=diff+3,k=diff+3,a=Array.from({length:n*n},()=>1+random(9)),path=[],answer=[],tries=0,tips=0;
 const near=(i,j)=>Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))===1;
 do{answer=[random(a.length)];while(answer.length<k){let opts=a.map((_,i)=>i).filter(i=>!answer.includes(i)&&near(i,answer.at(-1)));if(!opts.length)break;answer.push(pick(opts))}}while(answer.length<k);
 const total=l=>l.reduce((s,i)=>s+a[i],0),target=total(answer);
 function stepCell(i){
  if(i===path.at(-1)){path.pop();sfx('tick');}
  else if(path.includes(i)||path.length===k||path.length&&!near(path.at(-1),i)){sfx('bad');return;}
  else{path.push(i);sfx('tick');}
  draw();
  if(path.length===k){
   if(total(path)===target){score=Math.max(10,300-tries*25-tips*15);const stars=tries+tips===0?3:tries+tips<=2?2:1;finish(true,stars);}
   else{tries++;sfx('bad');$('hint').textContent='Off by '+Math.abs(total(path)-target)+'. Undo or clear the path.';}
  }
 }
 function draw(){
  layout(n);$('result').textContent=total(path)+' / '+target+'   ·   '+path.length+' of '+k+' tiles';
  a.forEach((v,i)=>{
   const b=btn(grid,v,()=>stepCell(i));
   if(path.includes(i))b.className='chosen';
   if(i===path.at(-1))b.style.outline='2px solid #fff';
   b.style.aspectRatio='1.25';
  });
 }
 keyHandler=e=>{
  if(e.target.tagName==='INPUT'||done||!path.length||document.querySelector('dialog[open]'))return;
  const cur=path.at(-1),r=Math.floor(cur/n),c=cur%n;
  let nxt=-1;
  const kLow=e.key.toLowerCase();
  if(e.key==='ArrowUp'||kLow==='w')nxt=r>0?cur-n:-1;
  else if(e.key==='ArrowDown'||kLow==='s')nxt=r<n-1?cur+n:-1;
  else if(e.key==='ArrowLeft'||kLow==='a')nxt=c>0?cur-1:-1;
  else if(e.key==='ArrowRight'||kLow==='d')nxt=c<n-1?cur+1:-1;
  else if(e.key==='Backspace'){e.preventDefault();path.pop();draw();return;}
  if(nxt>=0){e.preventDefault();stepCell(nxt);}
 };
 document.addEventListener('keydown',keyHandler);
 btn(panel,'Undo',()=>{path.pop();draw()});
 btn(panel,'Clear',()=>{path=[];draw()});
 btn(panel,'Hint −15',()=>{
  tips++;
  const idx=path.length<k&&path.every((v,i)=>v===answer[i])?path.length:0;
  if(idx===0)path=[answer[0]];else path.push(answer[idx]);
  sfx('tick');draw();
  if(path.length===k&&total(path)===target){score=Math.max(10,300-tries*25-tips*15);finish(true,2);}
 });
 draw();
}

function pairs(){
 const deck='abundant:plentiful vivid:bright wary:cautious rapid:swift calm:serene scarce:rare sturdy:strong tiny:minute ponder:consider brave:valiant lucid:clear brief:short eager:keen bleak:gloomy vast:immense peril:danger humble:modest fragile:delicate diligent:hardworking clever:astute timid:shy ancient:archaic rigid:stiff bold:audacious peaceful:tranquil fierce:ferocious feeble:frail joyful:elated candid:frank obscure:vague prompt:punctual thrive:flourish'.split(' ');
 const list=shuffle(deck).slice(0,3+2*diff).flatMap((p,i)=>p.split(':').map(word=>({word,i})));
 let chosen,combo=0,maxCombo=0,misses=0,left=list.length/2;layout(3,'match');
 for(const obj of shuffle(list)){const b=btn(grid,obj.word,()=>{
  if(!chosen){chosen={obj,b};b.className='chosen';sfx('tick');return}
  chosen.b.className='';
  if(chosen.b!==b){
   if(chosen.obj.i===obj.i){
    combo++;maxCombo=Math.max(maxCombo,combo);
    score+=30+combo*12;left--;chosen.b.disabled=b.disabled=true;chosen.b.style.opacity=b.style.opacity='.2';
    sfx(combo>=3?'gold':'good');$('hint').textContent='Matched! Combo ×'+combo;
   }else{combo=0;misses++;sfx('bad');$('hint').textContent='Different meanings. Try another pair.';}
  }
  chosen=null;hud();$('result').textContent=left+' pairs left'+(combo>1?' · ×'+combo:'');
  if(!left)finish(true,misses===0?3:misses<=2?2:1);
 })}
 $('result').textContent=left+' pairs left';
}

function time(){
 const periods=[
  ['Gobekli Tepe',9500,'Neolithic'],['Catalhoyuk',7400,'Neolithic'],['Sumerian Uruk',3500,'Bronze Age'],
  ['Early Dynastic Period',3100,'Egypt'],['Old Kingdom',2686,'Egypt'],['Indus Valley',2500,'Bronze Age'],
  ['Middle Kingdom',2055,'Egypt'],['Code of Hammurabi',1750,'Mesopotamia'],['New Kingdom',1550,'Egypt'],
  ['Iron Age Levant',1200,'Iron Age'],['Classical Athens',480,'Greece'],['Ptolemaic rule',305,'Egypt'],
  ['Qin Dynasty',221,'China'],['Roman annexation',30,'Egypt']
 ];
 let next=0,miss=0,totalMiss=0,order=shuffle(periods).slice(0,4+diff).sort((a,b)=>b[1]-a[1]);
 layout(2,'match');$('result').textContent='Earliest → latest';
 const buttons=new Map();
 shuffle(order).forEach(v=>{
  const b=btn(grid,v[0],()=>{
   if(v!==order[next]){miss++;totalMiss++;sfx('bad');$('hint').textContent='An earlier event remains.';return}
   next++;b.disabled=true;b.className='chosen';b.textContent=next+' · '+v[0]+' · c. '+v[1]+' BCE';
   score+=Math.max(5,70-miss*10);miss=0;sfx('good');hud();
   $('hint').textContent='Correct ('+v[2]+'). '+(order.length-next)+' left.';
   if(next===order.length)finish(true,totalMiss===0?3:totalMiss<=2?2:1);
  });
  buttons.set(v,b);
 });
 btn(panel,'Era Hint −10',()=>{
  if(next<order.length){score=Math.max(0,score-10);hud();sfx('tick');$('hint').textContent='Next event is from: '+order[next][2];}
 });
}

function fall(){
 const words='lake fern moss sand dawn wind oak tree sun map cabin climb river light stone coral grove maple breeze summit compass lantern violet orchard horizon thunder glacier eclipse emerald crystal meadow canyon aurora beacon harbor timber'.split(' ').filter(w=>diff===1?w.length<=5:diff===2?w.length>=4:w.length>=6);
 layout(1);const sky=document.createElement('div');sky.id='sky';grid.append(sky);
 const input=document.createElement('input');input.autocomplete='off';input.placeholder='Type a word to catch it';input.spellcheck=false;input.disabled=true;panel.append(input);
 let live=[],timer=0,last=0,startAt=0,pausedAt=0,lives=3,hits=0,combo=0,paused=false,started=false;
 const update=()=>{
  const mins=Math.max(.05,(performance.now()-startAt)/60000);
  const wpm=started?Math.round(hits/mins):0;
  $('result').textContent='♥'.repeat(lives)+'   ·   '+hits+' / 15'+(combo>1?' · ×'+combo:'')+(started?' · '+wpm+' WPM':'');
 };
 update();
 input.oninput=()=>{
  if(done||paused)return;
  const val=input.value.trim().toLowerCase();
  const i=live.findIndex(x=>x.t===val);if(i<0)return;
  const x=live.splice(i,1)[0];x.el.remove();input.value='';
  combo++;hits++;
  if(x.gold){lives=Math.min(4,lives+1);score+=100+combo*10;sfx('gold');$('hint').textContent='Golden word! +1 ♥  ×'+combo;}
  else{score+=Math.max(10,Math.floor(55-x.y/7)+combo*4);sfx('good');$('hint').textContent='Caught! Combo ×'+combo;}
  hud();update();
  if(hits>=15){input.disabled=true;finish(true,lives>=3?3:lives===2?2:1);}
 };
 function step(t){
  if(done||paused)return;
  let dt=Math.min(.08,(t-last)/1000);last=t;timer-=dt;
  if(timer<=0){
   timer=Math.max(1.1,2.5-diff*.36-hits*.02);
   const x=pick(words.filter(w=>!live.some(v=>v.t===w)));
   if(x){
    const gold=rand()<.16,el=document.createElement('span');
    el.textContent=x;el.style.left=(2+random(54))+'%';if(gold)el.className='gold';
    sky.append(el);live.push({el,t:x,y:0,gold});
   }
  }
  for(let i=live.length-1;i>=0;i--){
   const x=live[i];
   x.y+=dt*(24+diff*9+hits)*(x.gold?1.22:1);
   x.el.style.top=x.y+'px';
   if(!x.gold&&x.y>215)x.el.className='warn';
   const skyH=(sky.clientHeight||287)-24;if(x.y>skyH){
    x.el.remove();live.splice(i,1);lives--;combo=0;sfx('bad');update();
    if(lives<=0){input.disabled=true;return finish(false);}
   }
  }
  frame=requestAnimationFrame(step);
 }
 btn(panel,'Start',b=>{
  if(started&&!paused){paused=true;pausedAt=performance.now();cancelAnimationFrame(frame);b.textContent='Resume';input.disabled=true;return;}
  if(!started)roundStart=startAt=performance.now();else{startAt+=performance.now()-pausedAt;roundStart=startAt}
  started=true;paused=false;input.disabled=false;input.focus();last=performance.now();b.textContent='Pause';frame=requestAnimationFrame(step);
 });
}

function prism(){
 const n=diff+2,par=diff*2,colors=['#69eac4','#ffb05e','#a894ff','#fc698d'],goal=Array.from({length:n*n},(_,i)=>i%4),a=goal.slice(),history=[];
 const turn=i=>{let t=a[i];a[i]=a[i+n];a[i+n]=a[i+n+1];a[i+n+1]=a[i+1];a[i+1]=t};
 for(let k=0;k<par;k++){const i=random(n-1)*n+random(n-1);turn(i);turn(i);turn(i)}if(a.join()===goal.join()){turn(0);turn(0);turn(0)}
 const initial=a.slice();
 const ref=document.createElement('div');ref.style.cssText='display:grid;gap:2px;grid-template-columns:repeat('+n+',14px)';
 goal.forEach(v=>{const e=document.createElement('i');e.style.cssText='height:14px;background:'+colors[v];ref.append(e)});panel.append(ref);
 function draw(){
  layout(n);$('result').textContent='Rotate a 2 × 2 square · '+history.length+' moves (par '+par+')';
  a.forEach((v,i)=>{
   const ok=i%n<n-1&&(i/n|0)<n-1;
   const b=btn(grid,ok?'↻':'',()=>{
    history.push(a.slice());turn(i);sfx('tick');draw();
    if(a.join()===goal.join()){score=Math.max(20,500-history.length*5);finish(true,history.length<=par?3:history.length<=par+3?2:1);}
   });
   b.disabled=!ok;b.style.cssText='aspect-ratio:1.4;color:#161829;opacity:'+(ok?'1':'.72')+';background:'+colors[v];
  });
 }
 btn(panel,'Undo',()=>{if(history.length){a.splice(0,a.length,...history.pop());sfx('tick');draw();}});
 btn(panel,'Reset',()=>{history.length=0;a.splice(0,a.length,...initial);sfx('tick');draw();});
 draw();
}

function cross(){
 const n=diff+2,lit=new Set(),solution=new Set(),moves=[];
 const flip=(set,i)=>set.has(i)?set.delete(i):set.add(i);
 function tap(i){
  flip(solution,i);
  for(let j=0;j<n*n;j++)if(Math.abs(i%n-j%n)+Math.abs((i/n|0)-(j/n|0))<=1)flip(lit,j)
 }
 shuffle(Array.from({length:n*n},(_,i)=>i)).slice(0,diff*3+1).forEach(tap);
 if(!lit.size)tap(0);
 let hints=0;
 function draw(){
  layout(n);$('result').textContent=lit.size+' lit · '+moves.length+' taps';
  for(let i=0;i<n*n;i++){
   const b=btn(grid,lit.has(i)?'✦':'·',()=>{tap(i);moves.push(i);draw();sfx('tick');
    if(!lit.size){score=Math.max(10,520-8*moves.length-hints*40);finish(true,hints?1:moves.length<=diff*3+1?3:2)}});
   b.style.cssText='aspect-ratio:1.32;font-size:26px;'+(lit.has(i)?'background:#fff3ab;color:#b34900;box-shadow:0 0 20px #ffd54033':'color:#8492b1');
   b.setAttribute('aria-label','Tile '+(i+1)+(lit.has(i)?' lit':' dark'))
  }
 }
 btn(panel,'Show a tap −40',()=>{draw();const nxt=solution.values().next().value;if(nxt!=null&&grid.children[nxt]){hints++;grid.children[nxt].style.outline='3px solid #ff5976';}});
 btn(panel,'Undo',()=>{if(moves.length)tap(moves.pop());draw()});
 btn(panel,'Reset',()=>{while(moves.length)tap(moves.pop());draw()});draw()
}
function recall(){
 const count=diff*2+4,faces=Array.from('♜☂♨✿☀♫♞◆☁⚡').slice(0,count);
 const deck=shuffle([...faces,...faces]),found=new Set();let first=-1,miss=0,locked=false,peek=1;
 layout(count===10?5:4);
 const turn=(i,on)=>{const b=grid.children[i];b.textContent=on?deck[i]:'?';b.className=on?'chosen':''};
 const stats=()=>$('result').textContent=found.size/2+' / '+count+' pairs · '+miss+' misses';
 deck.forEach((v,i)=>{
  let b=btn(grid,'?',()=>{
   if(locked||found.has(i)||i===first)return;
   turn(i,true);
   if(first<0){first=i;return}
   if(v===deck[first]){
    found.add(i);found.add(first);first=-1;sfx('good');stats();
    if(found.size===deck.length){score=Math.max(20,560-miss*18-(1-peek)*80);finish(true,miss<=count/2?3:miss<=count?2:1)}
   }else{locked=true;miss++;stats();sfx('bad');delay=setTimeout(()=>{turn(first,false);turn(i,false);locked=false;first=-1},680)}
  });b.style.cssText='aspect-ratio:1.2;font-size:clamp(19px,4vw,31px)'
 });
 btn(panel,'Peek once −80',b=>{if(locked||!peek)return;b.disabled=true;peek=0;locked=true;deck.forEach((_,i)=>turn(i,true));delay=setTimeout(()=>{deck.forEach((_,i)=>turn(i,found.has(i)||i===first));locked=false},1100)});stats()
}
function slide(){
 const n=diff+2,a=Array.from({length:n*n},(_,i)=>(i+1)%(n*n)),history=[];
 const near=(i,j)=>Math.abs(i%n-j%n)+Math.abs((i/n|0)-(j/n|0))===1;
 const solved=()=>a.every((v,i)=>v===(i+1)%a.length);
 const swap=(i,j)=>{[a[i],a[j]]=[a[j],a[i]]};
 let prev=-1;
 do{for(let t=0;t<diff*14;t++){
  const gap=a.indexOf(0),i=pick(a.map((_,i)=>i).filter(i=>near(gap,i)&&i!==prev));swap(gap,i);prev=gap
 }}while(solved());
 const initial=a.slice();
 function draw(){
  layout(n);const gap=a.indexOf(0);$('result').textContent=history.length+' moves · '+a.filter((v,i)=>v===i+1).length+' in place';
  a.forEach((v,i)=>{
   let b=btn(grid,v||'',()=>{if(!near(gap,i))return;history.push(gap);swap(gap,i);sfx('tick');draw();
    if(solved()){score=Math.max(20,650-history.length*3);finish(true,history.length<=diff*14?3:history.length<=diff*30?2:1)}
   });b.disabled=!v;b.style.cssText='aspect-ratio:1.25;'+(!v?'opacity:.12':v===i+1?'color:#78e8be;border-color:#449582':'')
  })
 }
 btn(panel,'Undo',()=>{if(history.length)swap(history.pop(),a.indexOf(0));draw()});
 btn(panel,'Reset',()=>{history.length=0;a.splice(0,a.length,...initial);draw()});
 keyHandler=e=>{if(e.target.tagName==='INPUT'||done||document.querySelector('dialog[open]'))return;const off={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[e.key];if(!off)return;e.preventDefault();const g=a.indexOf(0);grid.children[g+off]?.click()};
 document.addEventListener('keydown',keyHandler);draw()
}
function reef(){
 const n=diff+5,slots=Array.from({length:n*n},(_,i)=>i),count=[0,5,9,14][diff],open=new Set(),marked=new Set();
 let rocks,mark=false,lost=false;
 const around=i=>slots.filter(j=>j!==i&&Math.abs(i%n-j%n)<=1&&Math.abs((i/n|0)-(j/n|0))<=1);
 const number=i=>around(i).filter(j=>rocks.has(j)).length;
 function uncover(i){
  if(open.has(i)||marked.has(i))return;
  if(!rocks)rocks=new Set(shuffle(slots.filter(j=>i!==j&&!around(i).includes(j))).slice(0,count));
  if(rocks.has(i)){lost=true;return}
  open.add(i);if(!number(i))around(i).forEach(uncover)
 }
 function flag(i){if(open.has(i))return;if(marked.has(i))marked.delete(i);else if(marked.size<count)marked.add(i);draw()}
 function draw(){
  layout(n);$('result').textContent=(count-marked.size)+' flags left · '+(slots.length-count-open.size)+' safe tiles left';
  slots.forEach(i=>{
   const v=open.has(i)?number(i):0;
   const b=btn(grid,lost&&rocks.has(i)?'✹':marked.has(i)?'⚑':open.has(i)?v||'·':'',()=>{
    if(mark)return flag(i);
    if(open.has(i)){
     const adj=around(i);
     const fCount=adj.filter(j=>marked.has(j)).length;
     if(fCount===number(i)&&fCount>0)adj.forEach(j=>{if(!marked.has(j)&&!open.has(j))uncover(j);});
    }else uncover(i);
    draw();
    if(lost){score=0;finish(false)}else if(open.size===slots.length-count){score=500;finish(true,3)}else sfx('tick')
   });
   b.oncontextmenu=e=>{e.preventDefault();if(!done)flag(i)};
   b.style.cssText='aspect-ratio:1;padding:0;min-height:0;border-radius:6px;'+(open.has(i)?'background:#0f1728;color:'+(['#48526b','#73cdff','#9af3a9','#ff997c'][v]||'#f0b3ff'):marked.has(i)?'color:#ffcb62':'');
   b.setAttribute('aria-label','Cell '+(i+1)+' '+(open.has(i)?v:marked.has(i)?'flagged':'covered'))
  })
 }
 btn(panel,'Flag mode · off',b=>{mark=!mark;b.classList.toggle('chosen',mark);b.textContent='Flag mode · '+(mark?'on':'off')});draw()
}

function rush(){
 const n=diff+3,order=shuffle(Array.from({length:n*n},(_,i)=>i+1));let next=1,errors=0;
 layout(n);
 const show=()=>$('result').textContent='Find '+next+' · '+errors+' misses';
 order.forEach(v=>{
  const b=btn(grid,v,()=>{
   if(v!==next){errors++;sfx('bad');show();return}
   sfx('good');b.disabled=true;b.style.opacity='.18';next++;
   if(next>n*n){score=Math.max(20,600-errors*25);finish(true,!errors?3:errors<=3?2:1)}else show()
  });b.style.aspectRatio='1.15'
 });show()
}
function cipher(){
 const n=diff+2,code=shuffle([1,2,3,4,5,6,7,8,9]).slice(0,n);
 let digits=[],left=10;
 layout(3);
 const log=document.createElement('div');panel.after(log);log.id='attempts';log.style.cssText='font:15px/1.65 monospace;white-space:pre-wrap;color:#aff7e0';
 const show=()=>$('result').textContent=digits.join(' ')+' _'.repeat(n-digits.length)+' · '+left+' guesses left';
 const add=v=>{if(digits.length<n&&!digits.includes(v)){digits.push(v);show();sfx('tick')}};
 for(let i=1;i<=9;i++)btn(grid,i,()=>add(i));
 const back=()=>{digits.pop();show()};
 function check(){
  if(digits.length<n){$('hint').textContent='Choose '+n+' different digits.';return}
  let exact=digits.filter((v,i)=>v===code[i]).length,near=digits.filter(x=>code.includes(x)).length-exact;
  left--;log.textContent=digits.join(' ')+'   '+exact+' exact · '+near+' misplaced\n'+log.textContent;
  digits=[];show();$('hint').textContent='';
  if(exact===n||!left){score=exact===n?150+left*55:0;finish(exact===n,left>=5?3:left>=2?2:1);$('hint').textContent='Code · '+code.join(' ')}
 }
 btn(panel,'Erase',back);btn(panel,'Check guess',check).className='main';show();
 keyHandler=e=>{if(done||document.querySelector('dialog[open]')||/INPUT|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey)return;
 if(/^[1-9]$/.test(e.key))add(+e.key);else if(e.key==='Backspace')back();else if(e.key==='Enter'){e.preventDefault();check()}};
 document.addEventListener('keydown',keyHandler)
}

function simon(){
 const target=[0,5,7,10][diff];
 const pads=[['#46c478','C',262],['#e85d75','E',330],['#ffd166','G',392],['#5ab2ff','B',494]];
 let seq=[],user=[],showing=false,round=0;
 layout(2);
 const playTone=(f)=>{
  if(muted||typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined')return;
  try{
   if(!actx){const C=window.AudioContext||window.webkitAudioContext;actx=new C();}
   if(actx.state==='suspended')actx.resume();
   const now=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();
   o.type='sine';o.frequency.setValueAtTime(f,now);g.gain.setValueAtTime(.11,now);
   g.gain.exponentialRampToValueAtTime(.001,now+.22);
   o.connect(g);g.connect(actx.destination);o.start(now);o.stop(now+.22);
  }catch{}
 };
 const flash=(i)=>{
  const b=grid.children[i];if(!b)return;
  playTone(pads[i][2]);b.style.filter='brightness(1.7)';b.style.transform='scale(.96)';
  setTimeout(()=>{b.style.filter='';b.style.transform='';},220);
 };
 pads.forEach(([col,lbl],i)=>{
  const b=btn(grid,lbl,()=>{
   if(showing||done||!seq.length)return;
   flash(i);user.push(i);
   const idx=user.length-1;
   if(user[idx]!==seq[idx]){sfx('bad');finish(false);return;}
   score+=20;hud();
   if(user.length===seq.length){
    round++;user=[];sfx('gold');
    if(round>=target){finish(true,3);return;}
    $('result').textContent='Round '+round+' / '+target+' · Watch…';
    delay=setTimeout(nextStep,650);
   }
  });
  b.style.cssText='aspect-ratio:1.2;font-size:28px;font-weight:800;color:#0e1620;background:'+col+';transition:filter .1s,transform .1s';
 });
 function nextStep(){
  seq.push(random(4));showing=true;user=[];
  $('result').textContent='Round '+(round+1)+' / '+target+' · Watch sequence';
  const stepMs=Math.max(300,560-diff*70);
  seq.forEach((p,idx)=>{delay=setTimeout(()=>flash(p),350+idx*stepMs);});
  delay=setTimeout(()=>{showing=false;$('result').textContent='Your turn ('+seq.length+' steps)';},380+seq.length*stepMs);
 }
 $('result').textContent='Tap Start to begin ('+target+' rounds)';
 btn(panel,'Start',b=>{b.disabled=true;nextStep();});
}

function stroop(){
 const cols=[['RED','#ff5c77'],['BLUE','#5ab2ff'],['GREEN','#5be08c'],['GOLD','#ffd166']];
 let hits=0,misses=0,left=30,curInk=0,started=false,timer=null;
 const wordEl=document.createElement('div');
 wordEl.style.cssText='grid-column:1/-1;text-align:center;font:900 clamp(32px,8vw,54px) system-ui;letter-spacing:.08em;padding:22px 8px;background:#0d1424;border-radius:12px;margin-bottom:8px';
 function nextCard(){
  const wIdx=random(cols.length);
  curInk=random(cols.length);
  if(diff>=2&&curInk===wIdx)curInk=(curInk+1+random(cols.length-1))%cols.length;
  wordEl.textContent=cols[wIdx][0];
  wordEl.style.color=cols[curInk][1];
 }
 layout(2);grid.append(wordEl);
 cols.forEach(([name,hex],i)=>{
  const b=btn(grid,name,()=>{
   if(!started||done)return;
   if(i===curInk){hits++;score+=40+diff*10;sfx('good');}
   else{misses++;score=Math.max(0,score-15);sfx('bad');}
   hud();$('result').textContent=left+'s · '+hits+' hits · '+misses+' misses';
   nextCard();
  });
  b.style.cssText='aspect-ratio:2.1;font-weight:800;font-size:18px;border:2px solid '+hex+';color:'+hex;
 });
 wordEl.textContent='TAP START';wordEl.style.color='#d7ff97';
 $('result').textContent='30s · Tap the INK color, not the word';
 btn(panel,'Start 30s Sprint',b=>{
  if(started)return;
  started=true;b.disabled=true;roundStart=performance.now();nextCard();
  timer=setInterval(()=>{
   if(done){clearInterval(timer);return;}
   left--;$('result').textContent=left+'s · '+hits+' hits · '+misses+' misses';
   if(left<=0){clearInterval(timer);finish(hits>=6,hits>=16?3:hits>=10?2:1);}
  },1000);
 });
}
const campaignKey=A.scope('pulse.levels');
let campaign={};
try{campaign=JSON.parse(window.OrbitStorage.getItem(campaignKey))||{}}catch{}
function renderLevel(){
 const valid=seed>=1&&seed<=1000000&&!dailyMode;
 $('numbered').value=valid?seed:'';
 $('nextBoard').disabled=!valid||seed===1000000;
 const medal=campaign[app+'-'+diff+'-'+seed];
 $('progression').textContent=(valid?'Challenge '+seed.toLocaleString()+(medal?' · Best '+medal:''):'Free play')+' · '+Object.keys(campaign).length+' cleared on device'
}
function jump(v){battle=null;announce("");
 if(!Number.isInteger(v)||v<1||v>1000000){$('progression').textContent='Choose a whole number from 1 to 1,000,000.';return}
 dailyMode=false;seed=v;streak=0;start()
}
$('loadBoard').onclick=()=>jump(Number($('numbered').value));
$('nextBoard').onclick=()=>jump(seed+1);
$('numbered').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')jump(Number(e.target.value))};
$('lucky').onclick=()=>jump(1+roll()%1000000);

for(const key of ['daily','new','difficulty','again','loadBoard','nextBoard','lucky'])$(key).addEventListener(key==='difficulty'?'change':'click',()=>{battle=null;announce('')});
const roll=()=>crypto.getRandomValues(new Uint32Array(1))[0];
if(['1','2','3'].includes(query.get('level')))$('difficulty').value=query.get('level');
seed=/^\d{1,10}$/.test(query.get('seed'))?Number(query.get('seed'))>>>0:roll();
$('new').onclick=()=>{dailyMode=false;seed=roll();start()};
$('daily').onclick=()=>{streak=0;dailyMode=true;seed=dailySeed();start()};
$('difficulty').onchange=()=>{streak=0;start()};
$('again').onclick=()=>{streak=0;start()};
$('share').onclick=async()=>{
 const url=new URL(location.href);url.search=new URLSearchParams({game:app,level:diff,seed});
 try{await navigator.clipboard.writeText(url.href);$('hint').textContent='Challenge link copied'}catch{prompt('Copy challenge link',url.href)}
};
if(query.get('daily')==='1'){dailyMode=true;seed=dailySeed()}
start();
})();
