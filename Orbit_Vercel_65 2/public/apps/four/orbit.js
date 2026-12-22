(()=>{
const root=document.createElement('section');root.id='orbit';
const homePage=document.querySelector('#homePage');if(!homePage)return;homePage.prepend(root);
const E=Engine,N=window.NexusAccount,key=N.scope('orbit-records-2');
let rec={};try{rec=JSON.parse(window.OrbitStorage.getItem(key)||'{}')||{}}catch{}
const save=()=>{try{window.OrbitStorage.setItem(key,JSON.stringify(rec))}catch{}};
N.fetchBest().then(s=>{for(let m of ['circuit','run','duel','daily','flux','gauntlet','century'])rec[m]=Math.max(rec[m]||0,s['four_'+m]||0);save();hud()}).catch(()=>{});
let lives=3,cleared=0,fail=false,mode='circuit',deck,tiles,stack,select,op,stage,points,streak=0,goal,notice,phase,deadline,skips,log,help,turn,duel,firstOp;
const by=id=>root.querySelector('#'+id),v=t=>E.valueText(t.value),ops=E.operators,sign=E.signs;
const types={circuit:['Circuit','8 stages · opening move locks'],run:['Overtime','60 seconds · +8s per solve'],duel:['Couch duel','Two players · first to 3'],daily:['Daily 24','One shared puzzle each day'],flux:['Target shift','Six targets from 12 to 100'],gauntlet:['Perfect run','Three lives · no undo'],century:['Century','Make 100 on five boards'],coach:['Tutor','Live path check · unranked']};
let oMuted=false,oCtx=null;try{oMuted=window.OrbitStorage.getItem('nexus.orbit.mute')==='1'}catch{}
const oSfx=k=>{if(oMuted||typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined')return;try{if(!oCtx){const AC=window.AudioContext||window.webkitAudioContext;oCtx=new AC()}if(oCtx.state==='suspended')oCtx.resume();const t=oCtx.currentTime,o=oCtx.createOscillator(),g=oCtx.createGain();o.connect(g);g.connect(oCtx.destination);if(k==='tap'){o.type='triangle';o.frequency.setValueAtTime(480,t);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);o.start(t);o.stop(t+.06);}else if(k==='win'){o.type='sine';[523,659,784,1046].forEach((f,i)=>o.frequency.setValueAtTime(f,t+i*.06));g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.start(t);o.stop(t+.32);}else if(k==='err'){o.type='sawtooth';o.frequency.setValueAtTime(190,t);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.start(t);o.stop(t+.14);}}catch{}};
root.innerHTML=`<div class="oLead"><small>TWENTY FOUR LAB &nbsp; / &nbsp; ARCADE</small><h1>Orbit<span>24</span></h1><p>Combine four numbers into one. Choose a tile, an operator, then another tile.</p><a id="directPractice" href="${routeHref('game',{mode:'practice'})}" style="display:block;background:#b8afff;color:#17152d;border-radius:12px;font-weight:bold;padding:14px;margin-bottom:8px">Practice · 1–1,000 →</a><a id="directStudio" href="${routeHref('packs')}" style="background:#b0ffda;color:#151831;display:block;padding:14px;border-radius:12px;font-weight:bold">1,048,576 packs · 1–1,000 →</a><div class="oModes">${Object.entries(types).map(([k,t],i)=>'<button data-type="'+k+'"><b>0'+(i+1)+'</b><span>'+t[0]+'<small>'+t[1]+'</small></span></button>').join('')}</div><div class="oUser"><button id="oAccount"></button><button id="oMute">${oMuted?'🔇 Muted':'🔊 SFX'}</button><button id="oClassic">Classic play ↗</button></div></div>
<div class="oDeck"><div class="oHud"><span id="oStage"></span><strong id="oPoints"></strong><span id="oBest"></span></div><div id="oTrack"></div><div class="oTarget"><small>TARGET</small><b id="oGoal"></b><span id="oLock"></span></div><div id="oTiles"></div><div id="oOps"></div><div id="oMsg" role="status"></div><div id="oLog"></div><div class="oBar"><button id="oUndo">↶ Undo</button><button id="oRetry">Reset</button><button id="oHint">Hint</button><button id="oSkip">Skip</button><button id="oNext">Next →</button></div></div>`;
by('directStudio').onclick=e=>{e.preventDefault();showView('packs')};
by('directPractice').onclick=e=>{e.preventDefault();$('numberRange').value='mega';$('highestBand').value='0';setMode('practice');showView('game')};
N.attach('oAccount');by('oMute').onclick=()=>{oMuted=!oMuted;try{window.OrbitStorage.setItem('nexus.orbit.mute',oMuted?'1':'0')}catch{}by('oMute').textContent=oMuted?'🔇 Muted':'🔊 SFX';};by('oClassic').onclick=()=>playMode('practice');
function random(a){return a[Math.floor(Math.random()*a.length)]}
function beginGame(m){
 lives=3;cleared=0;mode=m;stage=1;points=0;streak=0;skips=2;turn=0;duel=[0,0];deadline=0;
 root.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.type===m));
 deal()
}
function deal(){
 goal=24;firstOp=null;fail=false;
 if(mode==='century'){
  goal=100;
  const x=1+Math.floor(Math.random()*40),y=1+Math.floor(Math.random()*20),f=random([2,4,5,10,20]);
  deck=[[x,100-x,y,y],[x,x+100/f,y,y+f],[x,x+f,y,y+100/f],[x,100-y,x,y],[x+100/f,x,f*y<=100?f*y:f,f*y<=100?y:1]][stage-1];
  for(let i=3;i;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 }else if(mode==='coach'){deck=random(levels.mega.Medium).slice(0,4)}
 else if(mode==='flux'){
  goal=[12,18,36,48,60,100][stage-1];
  const n=1+Math.floor(Math.random()*10),m=1+Math.floor(Math.random()*10),f=random([2,3,4,5,6,10].filter(i=>goal%i===0));
  deck=[goal/f+n,f,n+m,m];
  for(let i=3;i;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 }else if(mode==='gauntlet'){
  deck=random(stage<=2?levels.mega.Easy:stage<=5?levels.mega.Medium:levels.mega.Hard).slice(0,4);
 }else
 if(mode==='circuit'){
  const rows=[[1,2,3,4],[2,4,6,8],[1,5,6,8],[3,3,8,8],[4,4,7,7],[5,5,5,1],[1000,904,120,30],[1000,42,8,24]];
  deck=rows[stage-1];
  if(!E.solve(deck,24).length)deck=random(levels.mega.Hard).slice(0,4);
  if(stage%2===0){const h=E.hint(deck.map(E.leaf),new Set(),goal);firstOp=h?h.op:null}
 }else if(mode==='daily'){
   const d=new Date(),ds=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
   const pool=levels.mega.Medium;deck=pool[(ds+stage*37)%pool.length].slice(0,4);
  }else deck=random(mode==='duel'?levels.mega.Medium:levels.mega.Easy).slice(0,4);
 help=0;phase=mode==='run'&&!deadline?'wait':'live';resetBoard()
}
function resetBoard(){tiles=deck.map(E.leaf);stack=[];log=[];op=null;select=null;notice=phase==='wait'?'Press Start to launch the clock.':firstOp?'Your first move must use '+sign[firstOp]+'.':'Pick your first number.';draw()}
function hud(){
 by('oStage').textContent=mode==='century'?'Century '+stage+' / 5':mode==='coach'?'Tutor · '+cleared+' solved':mode==='free'?'Replay':mode==='gauntlet'?'♥'.repeat(lives)+' · '+cleared+' solved':mode==='daily'?'Daily 24':mode==='flux'?'Target '+stage+' / 6':mode==='run'?(deadline?Math.max(0,Math.ceil((deadline-Date.now())/1000)):60)+'s':mode==='duel'?'Player '+(turn+1):'Stage '+stage+' / 8';
 by('oPoints').textContent=mode==='duel'?duel.join('  :  '):points+' pts'+(streak>1?' · '+streak+'🔥':'');
 by('oBest').textContent=mode==='coach'?'Unranked':'Best '+(rec[mode]||0);
}
function draw(){
 hud();const live=phase==='live';
 by('oTrack').innerHTML=Array.from({length:mode==='century'?5:mode==='flux'?6:mode==='daily'?1:8},(_,i)=>'<i class="'+(i<stage-1||i===stage-1&&(phase==='win'||phase==='end'&&!fail)?'on':'')+'"></i>').join('');
 by('oGoal').textContent=goal;
 by('oLock').textContent=mode==='duel'?'P1 vs P2':firstOp&&!stack.length?'LOCK  '+sign[firstOp]:'× '+(stack.length+1);
 by('oTiles').innerHTML=tiles.map((t,i)=>'<button '+(!t||!live?'disabled':'')+' data-t="'+i+'" aria-pressed="'+(select===i)+'"><small>0'+(i+1)+'</small><strong style="font-size:'+(t&&v(t).length>3?'clamp(14px,2vw,28px)':'clamp(24px,4.5vw,62px)')+'">'+(t?v(t):'·')+'</strong></button>').join('');
 by('oOps').innerHTML=ops.map((o,i)=>'<button data-o="'+i+'" aria-pressed="'+(o===op)+'" '+(!live||firstOp&&!stack.length&&o!==firstOp?'disabled':'')+'>'+sign[o]+'</button>').join('');
 by('oMsg').textContent=notice;
 if(live&&mode==='coach'&&stack.length&&select===null&&!op&&!notice.startsWith('Try '))by('oMsg').textContent=E.hint(tiles,new Set(),goal)?'✓ Still solvable. Keep going!':'Dead end. Undo one step and try another pair.';by('oLog').textContent=log.join('   •   ');
 by('oUndo').disabled=!live||((mode==='gauntlet'||!stack.length)&&select===null&&!op);
 by('oRetry').disabled=!live||mode==='gauntlet';by('oHint').hidden=!['century','coach','flux','daily','circuit','free'].includes(mode);by('oHint').disabled=!live;
 by('oSkip').hidden=!live||!['run','duel'].includes(mode);by('oSkip').disabled=mode==='run'&&!skips;
 by('oSkip').textContent=mode==='duel'?'Pass turn':'Skip · '+skips;
 by('oNext').hidden=live;by('oNext').textContent=phase==='wait'?'Start →':phase==='win'?(fail?'Try next →':'Next →'):'New run ↻';
}
function bank(){if(mode==='coach')return;
 const n=mode==='duel'?(rec.duel||0)+1:points;
 rec[mode]=Math.max(rec[mode]||0,n);save();N.best('four_'+mode,rec[mode]);
}
function expired(){
 if(mode==='run'&&deadline&&Date.now()>=deadline&&phase!=='end'){phase='end';notice='Time! '+cleared+' solved · '+points+' points';bank();draw();return true}
 return phase==='end'
}
function pickTile(i){
 if(expired()||phase!=='live'||!tiles[i])return;
 if(select===i){select=null;op=null;notice='Selection cleared.'}
 else if(select===null||!op){select=i;notice=op?'Pick the second tile.':'Choose an operator.'}
 else{
  const t=E.combine(tiles[select],op,tiles[i]);if(!t){oSfx('err');notice='Cannot divide by zero.';draw();return}oSfx('tap');
  stack.push(tiles.slice());log.push(v(tiles[select])+' '+sign[op]+' '+v(tiles[i])+' = '+v(t));
  tiles[select]=t;tiles[i]=null;select=op=null;
  if(tiles.filter(Boolean).length===1){
   if(t.value.n===goal*t.value.d){
    phase='win';cleared++;oSfx('win');streak++;points+=Math.max(25,100+stage*10-25*help+(streak>1?(streak-1)*15:0));
    notice='Solved!  '+E.format(t)+' = '+goal;
    if(mode==='duel'){duel[turn]++;if(duel[turn]===3){phase='end';notice='Player '+(turn+1)+' wins!';bank()}else turn=1-turn}
    else{if(mode==='run')deadline+=8000;if(mode==='free'){phase='end';notice='Solved! '+E.format(t)+' = '+goal;draw();return}if(mode==='daily'||mode==='flux'&&stage===6){phase='end';notice=(mode==='daily'?'Daily':'Target shift')+' solved! '+E.format(t)+' = '+goal}
    if(mode==='century'&&stage===5){phase='end';notice='Century complete! '+points+' points'}if(mode==='circuit'&&stage===8){phase='end';notice='Circuit complete! '+points+' points'}bank()}
   }else if(mode==='gauntlet'){streak=0;fail=true;lives--;phase=lives?'win':'end';notice='You got '+v(t)+'. '+(lives?'One life lost.':'Run over! '+cleared+' solved.');bank()}
   else notice='You made '+v(t)+'. Undo to try a different path.'
  }else notice='Choose the next pair.';
 }
 draw()
}
root.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.type)return beginGame(d.type);
 if(d.t!==undefined)return pickTile(+d.t);
 if(d.o!==undefined){op=ops[+d.o];notice=select===null?'Choose the first tile.':'Pick the second tile.';draw()}
};
by('oUndo').onclick=()=>{if(select!==null||op){select=op=null}else if(stack.length&&mode!=='gauntlet'){tiles=stack.pop();log.pop()}notice='Move undone.';draw()};
by('oRetry').onclick=resetBoard;
by('oHint').onclick=()=>{const h=E.hint(tiles,new Set(),goal);help++;notice=h?'Try '+v(tiles[h.a])+' '+sign[h.op]+' '+v(tiles[h.b])+'.':'No path left. Undo your last move.';draw()};
by('oSkip').onclick=()=>{if(mode==='duel'){duel[1-turn]++;if(duel[1-turn]>=3){phase='end';notice='Player '+(2-turn)+' wins!';bank();draw();return}turn=1-turn}else{skips--;streak=0;}deal()};
by('oNext').onclick=()=>{if(expired())return mode==='free'?puzzle([...deck,goal]):beginGame(mode);if(phase==='wait'){deadline=Date.now()+60000;phase='live';resetBoard()}else if(phase==='win'){stage++;deal()}};
setInterval(()=>{if(mode==='run'&&deadline&&phase!=='end'&&!expired())hud()},200);

document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(homePage.hidden||homePage.classList.contains('hidden'))return;
 if(e.target&&['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
 if(e.key>='1'&&e.key<='4'){const idx=+e.key-1;if(phase==='live'&&tiles[idx])pickTile(idx);return;}
 const opMap={'+':0,'-':1,'*':2,'x':2,'/':3};
 if(opMap[e.key]!==undefined){
  const oi=opMap[e.key],btnOp=root.querySelector('[data-o="'+oi+'"]');
  if(btnOp&&!btnOp.disabled){op=ops[oi];notice=select===null?'Choose the first tile.':'Pick the second tile.';draw();}
  return;
 }
 if(e.key==='Backspace'){if(!by('oUndo').disabled){e.preventDefault();by('oUndo').click();}return;}
 if((e.key==='r'||e.key==='R')&&!by('oRetry').disabled){by('oRetry').click();return;}
 if((e.key==='h'||e.key==='H')&&!by('oHint').hidden&&!by('oHint').disabled){by('oHint').click();return;}
 if(e.key==='Enter'&&!by('oNext').hidden){e.preventDefault();by('oNext').click();}
});

const extras=document.createElement('div');extras.className='oBar';extras.style.marginTop='12px';
by('oLog').parentNode.append(extras);
function tool(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;extras.append(b)}
tool('AI Tutor step',()=>{
 if(phase!=='live'){notice='Start or resume a round to use AI Tutor.';draw();return}
 const h=E.hint(tiles,new Set(),goal);
 if(!h){notice='Dead end — hit Undo to return to a solvable path.';draw();return}
 help++;select=h.a;op=h.op;pickTile(h.b);
 if(window.OrbitSFX)window.OrbitSFX.click?.();
});
tool('Full solution',()=>{
 if(!deck.length){notice='Deal a puzzle first.';draw();return}
 const sols=E.solve(deck,goal)||[];
 if(!sols.length){notice='No exact solution found for this deck.';draw();return}
 const top=sols[0];
 notice='Solution: '+(top.text||top)+(sols.length>1?'  (+'+(sols.length-1)+' more)':'');
 help++;draw();
});
const pinsKey=N.scope('orbit-saved-challenges');
let pins=[];try{pins=JSON.parse(window.OrbitStorage.getItem(pinsKey)||'[]').filter(x=>Array.isArray(x)&&x.length===5&&x.every(i=>Number.isInteger(i)&&i>=1&&i<=1000))}catch{}
function puzzle(x){mode='free';goal=x[4];deck=x.slice(0,4);phase='live';stage=1;help=points=cleared=streak=deadline=0;firstOp=null;fail=false;root.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed','false'));resetBoard()}
tool('☆ Save puzzle',()=>{const x=[...deck,goal];pins=[x,...pins.filter(a=>a.join()!=x.join())].slice(0,40);try{window.OrbitStorage.setItem(pinsKey,JSON.stringify(pins));notice='Saved on device · '+pins.length+' puzzles'}catch{notice='Browser storage unavailable'}draw()});
tool('Replay saved',()=>{if(pins.length){puzzle(pins[0]);pins.push(pins.shift())}else{notice='Save a puzzle first.';draw()}});
tool('Copy challenge',async()=>{const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('orbit',[...deck,goal].join(','));try{await navigator.clipboard.writeText(url.href);notice='Challenge link copied.';draw()}catch{prompt('Copy challenge link',url.href)}});
const challenge=(new URLSearchParams(location.search).get('orbit')||'').split(',').map(Number);
if(challenge.length===5&&challenge.every(v=>Number.isInteger(v)&&v>=1&&v<=1000)&&E.solve(challenge.slice(0,4),challenge[4]).length)puzzle(challenge);else beginGame(mode);
const opsEl=$('operators');
if(opsEl){
 const tools=document.createElement('div');tools.id='orbitTools';
 tools.innerHTML='<button id="checkReach">Check path</button><button id="autoStep">Play a hint</button><span id="reach"></span>';
 opsEl.after(tools);
 function check(move){
  if(!available())return;
  const h=E.hint(state.slots,new Set(),state.target);
  $('reach').textContent=h?'Still solvable':'Dead end · undo';
  if(h&&move){state.assisted=true;state.revealed=true;begin();combine(h.a,h.op,h.b);render();$('reach').textContent='Assisted · unranked'}
 }
 $('checkReach').onclick=()=>check(false);$('autoStep').onclick=()=>check(true);
}
})();
