(()=>{'use strict';
const E=window.ExpeditionEngine,$=id=>document.getElementById(id),KEY='orbit.expedition.v1',RUN='orbit.expedition.active.v1',store=window.OrbitStorage||localStorage;
const read=(k,f)=>{try{return JSON.parse(store.getItem(k)||'null')??f}catch{return f}},write=(k,v)=>{try{store.setItem(k,JSON.stringify(v));return true}catch{return false}};
const base=()=>({version:1,solved:0,clean:0,played:0,best:0,score:0,bestCombo:0,byMode:{},history:[],seen:[],saved:[],daily:{},prefs:{accent:'mint',sound:false,motion:false,confirmSkip:true}});
let old=read(KEY,{});let state={...base(),...(old?.version===1?old:{}),prefs:{...base().prefs,...old?.prefs}};
for(const k of ['history','seen','saved'])if(!Array.isArray(state[k]))state[k]=[];
for(const k of ['solved','clean','played','best','score','bestCombo'])state[k]=Number.isSafeInteger(state[k])&&state[k]>=0?state[k]:0;
if(!state.byMode||typeof state.byMode!=='object')state.byMode={};if(!state.daily||typeof state.daily!=='object')state.daily={};
let run=read(RUN,null),p=null,view='launch',mode='mixed';
const MODE=Object.fromEntries(E.MODES.map(x=>[x[0],x])),icons={mixed:'✦',four:'24',sequence:'≋',cipher:'⊙',maze:'▦',lights:'◈',memory:'▤',route:'⤳',code:'Aa'};
const labels={practice:'Practice',classic:'Classic',sprint:'Sprint',survival:'Survival',daily:'Daily'};
const scopeSave=()=>write(KEY,state),saveRun=()=>write(RUN,run),fmt=x=>Number(x||0).toLocaleString(),dateKey=()=>new Date().toLocaleDateString('en-CA');
const dateStamp=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n},text=(id,v)=>$(id).textContent=v;
function button(label,fn,cls='secondary'){const b=node('button',label,cls);b.type='button';b.onclick=fn;return b}
function metric(host,values){host.replaceChildren(...values.map(([n,l])=>{const div=node('div');div.append(node('strong',fmt(n)),node('span',l));return div}))}
function playSound(good){if(!state.prefs.sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const c=new AC(),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(good?620:220,c.currentTime);o.frequency.exponentialRampToValueAtTime(good?880:160,c.currentTime+.12);g.gain.setValueAtTime(.09,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.17);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.18);o.onended=()=>c.close()}catch{}}
function applyPrefs(){document.body.dataset.accent=['mint','blue','gold'].includes(state.prefs.accent)?state.prefs.accent:'mint';document.body.classList.toggle('reduce-motion',!!state.prefs.motion);$('accent').value=document.body.dataset.accent;$('sound').checked=!!state.prefs.sound;$('motion').checked=!!state.prefs.motion;$('confirmSkip').checked=!!state.prefs.confirmSkip}
function show(next){view=next;for(const x of document.querySelectorAll('.view'))x.hidden=x.id!==next;for(const b of document.querySelectorAll('[data-view]')){b.classList.toggle('active',b.dataset.view===next);b.setAttribute('aria-current',b.dataset.view===next?'page':'false')}if(next==='launch')renderLaunch();if(next==='play')renderRun();if(next==='records')renderRecords();if(next==='saved')renderSaved();if(next==='settings')applyPrefs();window.scrollTo({top:0,behavior:'auto'})}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));
function dateLabel(t){try{return new Date(t).toLocaleString()}catch{return''}}
function codeLabel(c){try{const q=E.parseCode(c);return (q.mode==='mixed'?'Mixed expedition':MODE[q.mode][1])+' · '+labels[q.rule]+' · '+E.TIERS[q.tier-1]}catch{return'Invalid code'}}
function validCode(c){try{E.parseCode(c);return true}catch{return false}}
function renderHistory(host,items){host.replaceChildren();if(!items.length){host.append(node('p','No completed runs yet.','dim'));return}for(const item of items){if(!item||!validCode(item.code))continue;const row=node('div',undefined,'list-row'),left=node('div'),actions=node('div',undefined,'action-row');left.append(node('h3',codeLabel(item.code)),node('small',fmt(item.score)+' pts · '+fmt(item.solved)+' solved · '+dateLabel(item.time)));actions.append(button('Replay',()=>start(E.parseCode(item.code))),button('Save',()=>bookmark(item.code)));row.append(left,actions);host.append(row)}}
function renderLaunch(){ $('resumeRun').hidden=!run||run.finished;text('totalSolved',fmt(state.solved));text('bestRun',fmt(state.best));renderHistory($('recent'),state.history.slice(0,3));const today=state.daily[dateStamp()];$('dailyStart').textContent=today?'Daily · best '+fmt(today.score):"Today's expedition"}
function renderModes(){const box=$('modeGrid');box.replaceChildren();for(const [id,name,desc] of [['mixed','Mixed','All eight engines, shuffled.'],...E.MODES]){const b=node('button',undefined,'mode-btn');b.type='button';b.setAttribute('aria-pressed',String(mode===id));const content=node('span');content.append(node('b',name),node('small',desc));const mark=node('span',id==='mixed'?'':icons[id],'mode-icon');if(id==='mixed')mark.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="vertical-align:-.12em;display:inline-block"><path fill="currentColor" d="M12 0 15.1 8.9 24 12 15.1 15.1 12 24 8.9 15.1 0 12 8.9 8.9Z"/></svg>';b.append(mark,content);b.onclick=()=>{mode=id;renderModes()};box.append(b)}}
function setupRound(){p=E.getRound(run.params,run.index);run.round={attempts:0,assisted:false,stage:'active',start:Date.now(),entered:'',path:[0],board:p.board?.slice()||[],moves:0,revealUntil:0,memoryShown:false,hintShown:false,solved:false,points:0};saveRun()}
function safeParams(params){try{E.code(params);return true}catch{return false}}
function safeResume(){if(!run||!safeParams(run.params)||!Number.isInteger(run.index)||run.index<0||run.index>=30||!Array.isArray(run.results)||!run.round||!Number.isFinite(run.start)||!Number.isFinite(run.score))return false;try{p=E.getRound(run.params,run.index);return true}catch{return false}}
if(!safeResume())run=null;
function start(params,force=false){
 if(!safeParams(params)){text('launchMessage','Invalid seed, rule or challenge type.');return}
 if(run&&!run.finished&&!force&&!confirm('Replace the current unfinished expedition? Its completed challenges stay in your records.'))return;
 const now=Date.now();run={params,index:0,start:now,deadline:params.rule==='sprint'?now+120000:0,score:0,solved:0,combo:0,bestCombo:0,lives:3,results:[],finished:false,round:null,day:params.rule==='daily'?dateStamp():null};setupRound();show('play')
}
function launchCustom(){
 let raw=$('seed').value.trim(),seed=raw?Number(raw):E.randomSeed();if(raw&&!/^\d{1,15}$/.test(raw)||!E.validSeed(seed)){text('launchMessage','Seed must be a whole number from 0 to 299,999,999,999,999.');return}
 text('launchMessage','');start({seed,mode,tier:+$('tier').value,rule:$('rule').value})
}
$('startCustom').onclick=launchCustom;$('startRandom').onclick=()=>start({seed:E.randomSeed(),mode:'mixed',tier:2,rule:'classic'});$('dailyStart').onclick=()=>start(E.daily(dateStamp()));
$('joinBtn').onclick=()=>{try{start(E.parseCode($('joinCode').value))}catch(e){text('launchMessage',e.message)}};$('joinCode').addEventListener('keydown',e=>{if(e.key==='Enter')$('joinBtn').click()});
$('resumeRun').onclick=()=>show('play');$('allRecords').onclick=()=>show('records');$('newRun').onclick=()=>show('launch');$('goLaunch').onclick=()=>show('launch');
function elapsed(){return Math.max(0,Math.floor(((run.finished?run.end:Date.now())-run.start)/1000))}
function clockFmt(t){return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function limit(){return run.params.rule==='practice'?1:['daily','classic'].includes(run.params.rule)?8:30}
function tick(){
 if(!run)return;if(!run.finished&&run.deadline&&Date.now()>=run.deadline){finish('Time is up');return}
 if(view!=='play')return;text('clock',clockFmt(run.deadline?Math.max(0,Math.ceil((run.deadline-(run.finished?run.end:Date.now()))/1000)):elapsed()));
 if(!run.finished&&p?.mode==='memory'&&run.round.stage==='active'&&run.round.revealUntil){const left=Math.max(0,Math.ceil((run.round.revealUntil-Date.now())/1000));if(left===0){run.round.revealUntil=0;saveRun();renderPuzzle()}else text('memoryCountdown','Memorize · '+left+'s')}
}
function renderRun(){
 $('emptyRun').hidden=!!run;$('runArea').hidden=!run;if(!run)return;
 p=E.getRound(run.params,run.index);
 text('runLabel',labels[run.params.rule].toUpperCase()+' · '+E.TIERS[run.params.tier-1].toUpperCase());text('runTitle',run.params.mode==='mixed'?'Mixed expedition':MODE[p.mode][1]);text('roundCount',(run.index+1)+' / '+limit());text('runScore',fmt(run.score));text('clockLabel',run.deadline?'Remaining':'Elapsed');text('lifeLabel',run.params.rule==='survival'?'Lives':'Solved');text('lives',run.params.rule==='survival'?run.lives:run.solved);
 $('runProgress').style.width=(100*(run.index+(run.round.stage!=='active'?1:0))/limit())+'%';text('shareCode',E.code(run.params));text('runRules',run.params.rule==='survival'?'Wrong answers and skipped boards cost one life.':run.params.rule==='sprint'?'The clock continues even when switching views.':run.params.rule==='daily'?'Daily boards are fixed by the calendar day.':'Solve cleanly for full points. Hints reduce score.');
 $('rounds').replaceChildren(...Array.from({length:limit()},(_,i)=>{const result=run.results[i],b=node('span',i+1,result?(result.solved?'win':'skip'):i===run.index?'current':'');b.title=result?result.mode+(result.solved?' solved':' skipped'):'Round '+(i+1);return b}));
 $('endRun').disabled=!!run.finished;$('finish').hidden=!run.finished;document.querySelector('.game-layout').hidden=!!run.finished;
 if(run.finished){text('finishTitle',run.reason||'Expedition completed');metric($('finishMetrics'),[[run.score,'Total points'],[run.solved,'Solved'],[run.bestCombo,'Best combo']]);text('finishNote',clockFmt(elapsed())+' elapsed · Scores are recorded on this Orbit profile. Eligible signed-in accounts also sync personal bests.')}
 else renderPuzzle();tick()
}
function setMessage(v,good=false){$('message').textContent=v;$('message').classList.toggle('good',good)}
function renderPuzzle(){
 if(!run||run.finished)return;const round=run.round,active=round.stage==='active';text('challengeTag','ROUND '+(run.index+1));text('challengeName',MODE[p.mode][1]);text('challengeTier',E.TIERS[p.tier-1]);text('instructions',MODE[p.mode][2]);
 const host=$('puzzle');host.replaceChildren();$('resetBoard').hidden=!['maze','lights'].includes(p.mode)||!active;$('answerForm').hidden=true;
 $('answer').value=round.entered||'';$('answer').disabled=!active;$('hint').hidden=!active;$('hint').disabled=round.hintShown;$('skip').hidden=!active;$('next').hidden=active;
 $('next').textContent=(run.index+1>=limit()||run.params.rule==='survival'&&run.lives<=0)?'Finish run →':'Next round →';
 $('hintBox').hidden=!round.hintShown;text('hintBox',round.hintShown?((p.mode==='lights'?'On the initial board: ':'')+p.hint):'');
 setMessage(round.stage==='solved'?'Solved · +'+round.points+' points'+(round.assisted?' · assisted':''):round.stage==='skipped'?'Solution: '+p.solution:round.attempts?'Try again. '+(run.params.rule==='survival'?run.lives+' lives remaining.':''):'',round.stage==='solved');
 function answerField(ph,keyboard='text'){$('answerForm').hidden=false;$('answer').placeholder=ph;$('answer').inputMode=keyboard}
 if(p.mode==='four'){
  const tiles=node('div',undefined,'tiles');for(const n of p.tiles){const t=button(String(n),()=>appendAnswer(String(n)),'tile');t.disabled=!active;tiles.append(t)}host.append(tiles);const tools=node('div',undefined,'formula-tools');['+','−','×','÷','(',')','⌫','Clear'].forEach(x=>{const b=button(x,()=>{if(x==='Clear')setInput('');else if(x==='⌫')setInput($('answer').value.slice(0,-1));else appendAnswer(x)});b.disabled=!active;tools.append(b)});host.append(tools);answerField('e.g. (a+b)×c÷d');text('instructions','Build an expression equal to 24 using all four tiles exactly once. Exact fractions are accepted.')
 }else if(p.mode==='sequence'){
  const row=node('div',undefined,'sequence');for(const n of p.values)row.append(node('span',n===null?'?':String(n),n===null?'missing':''));host.append(row);answerField('Missing number','numeric')
 }else if(p.mode==='cipher'){
  text('instructions','Find the '+p.length+'-digit code. Digits are 1–6 and can repeat. Exact means correct digit and position; misplaced means correct digit, wrong position.');
  const table=node('table',undefined,'clues'),head=node('tr');for(const v of ['Guess','Exact','Misplaced'])head.append(node('th',v));table.append(head);for(const c of p.clues){const r=node('tr');for(const v of [c.guess,c.exact,c.misplaced])r.append(node('td',v));table.append(r)}host.append(table);answerField(p.length+' digits','numeric')
 }else if(p.mode==='maze'||p.mode==='route'){
  const grid=node('div',undefined,'grid-board');grid.style.setProperty('--n',p.n);const here=round.path.at(-1);
  for(let i=0;i<p.cells.length;i++){const wall=p.cells[i]===null;let cls='grid-cell'+(wall?' wall':'')+(i===0?' start':i===p.cells.length-1?' exit':'')+(p.mode==='maze'&&round.path.includes(i)?' path':'')+(p.mode==='maze'&&here===i?' player':'')+(round.hintShown&&p.path.includes(i)?' hint-path':'');const label=wall?'■':i===0?'S':i===p.cells.length-1?(p.mode==='route'?'E·'+p.cells[i]:'E'):p.mode==='route'?String(p.cells[i]):p.mode==='maze'&&here===i?'●':'';const c=button(label,()=>move(i),cls);c.setAttribute('aria-label','Row '+(Math.floor(i/p.n)+1)+', column '+(i%p.n+1)+(wall?', wall':i===0?', start':i===p.cells.length-1?', exit':p.mode==='route'?', cost '+p.cells[i]:''));c.disabled=!active||wall||p.mode==='route';grid.append(c)}host.append(grid);
  if(p.mode==='route'){text('instructions','Move orthogonally from S to E. Add each entered cell’s cost (including E, excluding S). Walls cannot be entered. What is the minimum total cost?');answerField('Minimum total cost','numeric')}else{
   text('instructions','Click an adjacent cell or use arrow keys to move from S to E. Walls block movement.');host.append(node('p','Moves: '+round.moves+' · Shortest route: '+(round.hintShown?p.answer:'hidden'),'board-caption'));const keys=node('div',undefined,'maze-keys');[['↑',-p.n],['←',-1],['↓',p.n],['→',1]].forEach(([l,d])=>{const b=button(l,()=>move(round.path.at(-1)+d));b.disabled=!active;keys.append(b)});host.append(keys)
  }
 }else if(p.mode==='lights'){
  const grid=node('div',undefined,'grid-board');grid.style.setProperty('--n',p.n);for(let i=0;i<round.board.length;i++){const c=button(round.board[i]?'●':'○',()=>light(i),'grid-cell'+(round.board[i]?' lit':''));c.disabled=!active;c.setAttribute('aria-label','Row '+(Math.floor(i/p.n)+1)+', column '+(i%p.n+1)+(round.board[i]?', on':', off'));grid.append(c)}host.append(grid,node('p','Moves: '+round.moves+' · '+round.board.filter(Boolean).length+' lights on','board-caption'));text('instructions','Tap a tile to toggle it and its orthogonal neighbors. Turn every light off.')
 }else if(p.mode==='memory'){
  text('instructions','Reveal the signal, memorize it, then enter the digits in order. A second reveal counts as a hint.');
  if(round.revealUntil>Date.now()&&active){const nums=node('div',undefined,'memory-digits');for(const v of p.answer)nums.append(node('span',v));host.append(nums);const count=node('p','Memorize · '+Math.ceil((round.revealUntil-Date.now())/1000)+'s','board-caption');count.id='memoryCountdown';host.append(count)}else if(active){
   const b=button(round.memoryShown?'Reveal again (hint)':'Reveal for '+p.seconds+' seconds',()=>revealMemory(),'primary');host.append(b);if(round.memoryShown){host.append(node('p',p.answer.length+' digits · Enter the signal from memory.','dim'));answerField('Signal digits','numeric')}
  }else host.append(node('div',p.answer,'cipher-word'))
 }else if(p.mode==='code'){
  text('instructions','The encoded word was shifted forward '+p.shift+' letters in the alphabet. Shift backward to decode it (wrap after A).');host.append(node('div',p.cipher,'cipher-word'));answerField('Decoded word')
 }
}
function setInput(value){if(!run||run.round.stage!=='active')return;$('answer').value=value.slice(0,100);run.round.entered=$('answer').value;saveRun()}
function appendAnswer(s){setInput($('answer').value+s)}
$('answer').addEventListener('input',()=>{if(run){run.round.entered=$('answer').value;saveRun()}});
$('answerForm').onsubmit=e=>{e.preventDefault();if(!run||run.finished||run.round.stage!=='active')return;try{const result=E.answer(p,$('answer').value);if(result.correct)solve();else wrong(result.value!==undefined?'That evaluates to '+result.value+', not 24.':'Not quite. Try again.')}catch(err){setMessage(err.message)}};
function wrong(msg){if(!run||run.finished||run.round.stage!=='active')return;run.round.attempts++;run.combo=0;playSound(false);if(run.params.rule==='survival'){run.lives--;text('lives',run.lives);if(run.lives<=0){complete(false);finish('All lives used');return}}saveRun();setMessage(msg+(run.params.rule==='survival'?' · '+run.lives+' lives remaining.':''))}
function move(i){if(!run||p.mode!=='maze'||run.round.stage!=='active')return;const r=run.round,here=r.path.at(-1);if(!E.neighbors(here,p.n).includes(i)||p.cells[i]===null){setMessage('Choose an adjacent open tile.');return}r.moves++;r.path.push(i);if(i===p.cells.length-1)solve();else{saveRun();renderPuzzle()}}
function light(i){if(!run||p.mode!=='lights'||run.round.stage!=='active')return;const r=run.round;r.board=E.toggle(r.board,p.n,i);r.moves++;if(!r.board.some(Boolean))solve();else{saveRun();renderPuzzle()}}
$('resetBoard').onclick=()=>{if(!run||run.round.stage!=='active')return;run.round.path=[0];run.round.board=p.board?.slice()||[];run.round.moves=0;run.round.assisted=true;saveRun();renderPuzzle();setMessage('Board reset · assisted round')};
function revealMemory(){const r=run.round;if(r.memoryShown){r.assisted=true;r.hintShown=true}r.memoryShown=true;r.revealUntil=Date.now()+p.seconds*1000;saveRun();renderPuzzle()}
$('hint').onclick=()=>{if(!run||run.round.stage!=='active')return;run.round.assisted=true;run.round.hintShown=true;saveRun();renderPuzzle();setMessage('Hint used · half-score round')};
$('skip').onclick=()=>{if(!run||run.round.stage!=='active')return;if(state.prefs.confirmSkip&&!confirm('Reveal the solution and skip scoring for this round?'))return;if(run.params.rule==='survival')run.lives=Math.max(0,run.lives-1);complete(false);if(run.params.rule==='survival'&&!run.lives)finish('All lives used');else renderRun()};
function solve(){if(!run||run.finished||run.round.stage!=='active')return;complete(true);playSound(true);renderRun()}
function complete(solved){
 const r=run.round;if(r.stage!=='active')return;
 r.stage=solved?'solved':'skipped';r.solved=solved;
 const clean=solved&&!r.assisted&&!r.attempts,basePts=100*p.tier;
 if(solved){run.combo++;run.bestCombo=Math.max(run.bestCombo,run.combo);r.points=Math.max(10,Math.round((basePts+Math.min(5,run.combo-1)*15)*(r.assisted?.5:r.attempts?.8:1)));if(p.mode==='maze'&&r.moves>p.answer)r.points=Math.max(10,r.points-Math.min(40,(r.moves-p.answer)*2));run.score+=r.points;run.solved++;state.solved++;if(clean)state.clean++;state.score+=r.points;state.bestCombo=Math.max(state.bestCombo,run.bestCombo);
  const m=state.byMode[p.mode]||(state.byMode[p.mode]={solved:0,clean:0,best:0});m.solved++;if(clean)m.clean++;m.best=Math.max(+m.best||0,r.points);
  const key=p.mode+':'+p.tier+':'+p.seed;if(!state.seen.includes(key)&&state.seen.length<5000){state.seen.push(key);window.NexusAccount?.awardXP?.(clean?15*p.tier:5*p.tier,'Expedition '+MODE[p.mode][1]);if(p.mode==='four')window.OrbitProgress?.event?.('puzzle',{id:'expedition:'+key,solo:clean})}
 }else{r.points=0;run.combo=0}
 run.results[run.index]={mode:p.mode,solved,points:r.points,clean,attempts:r.attempts};
 window.OrbitProgress?.event?.('round',{game:'expedition_'+p.mode,win:solved,difficulty:p.tier});
 scopeSave();saveRun()
}
$('next').onclick=()=>{if(!run||run.finished||run.round.stage==='active')return;if(run.index+1>=limit()||run.params.rule==='survival'&&!run.lives){finish('Expedition completed');return}run.index++;setupRound();renderRun()};
function finish(reason){
 if(!run||run.finished)return;run.finished=true;run.end=Date.now();run.reason=reason;const entry={code:E.code(run.params),score:run.score,solved:run.solved,time:run.end,elapsed:elapsed(),combo:run.bestCombo};
 state.played++;state.best=Math.max(state.best,run.score);state.history.unshift(entry);state.history=state.history.slice(0,80);
 if(run.params.rule==='daily'&&run.day&&run.params.seed===E.daily(run.day).seed&&run.params.mode==='mixed'&&run.params.tier===2){const prev=state.daily[run.day];if(!prev||run.score>prev.score)state.daily[run.day]={score:run.score,solved:run.solved};for(const k of Object.keys(state.daily).sort().slice(0,-180))delete state.daily[k]}
 if(run.score>0&&run.params.rule!=='practice'){const category=({sprint:'relay',survival:'lives',daily:'daily',classic:'run'})[run.params.rule];window.NexusAccount?.best?.('expedition_'+category,run.score)}
 scopeSave();saveRun();if(view==='play')renderRun();else renderLaunch()
}
$('endRun').onclick=()=>{if(run&&!run.finished&&confirm('End the run and record your current score?'))finish('Run ended')};$('replay').onclick=()=>start(run.params,true);$('another').onclick=()=>start({...run.params,rule:run.params.rule==='daily'?'classic':run.params.rule,seed:E.randomSeed()},true);$('seeRecords').onclick=()=>show('records');
document.addEventListener('keydown',e=>{if(view!=='play'||!run||run.finished||p?.mode!=='maze'||run.round.stage!=='active'||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
 const d={ArrowUp:-p.n,ArrowDown:p.n,ArrowLeft:-1,ArrowRight:1}[e.key];if(d!==undefined){e.preventDefault();move(run.round.path.at(-1)+d)}});
async function copy(c){try{await navigator.clipboard.writeText(c);return true}catch{const t=node('textarea');t.value=c;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}}
function bookmark(c){if(!validCode(c))return;const has=state.saved.includes(c);if(!has){state.saved.unshift(c);state.saved=state.saved.slice(0,100);scopeSave()}if(view==='saved')renderSaved();if(view==='play')text('saveCode',has?'Already saved':'Saved');else if(view==='records'||view==='launch')text('launchMessage',has?'Code already saved.':'Code saved.')}
$('copyCode').onclick=async()=>{const ok=await copy(E.code(run.params));text('copyCode',ok?'Copied':'Copy unavailable');setTimeout(()=>text('copyCode','Copy code'),1200)};$('saveCode').onclick=()=>bookmark(E.code(run.params));$('copyLink').onclick=async()=>{const link=new URL(location.href);link.search='';link.hash='';link.searchParams.set('code',E.code(run.params));text('copyLink',await copy(link.href)?'Link copied':'Copy unavailable');setTimeout(()=>text('copyLink','Copy link'),1200)};
function renderSaved(){const host=$('savedList');host.replaceChildren();const items=state.saved.filter(validCode);if(!items.length){host.append(node('p','Save a run code to replay or share it later.','dim'));return}for(const c of items){const row=node('div',undefined,'list-row'),left=node('div'),actions=node('div',undefined,'action-row');left.append(node('h3',codeLabel(c)),node('small',c));const cp=button('Copy',async()=>{cp.textContent=await copy(c)?'Copied':'Unavailable'});actions.append(button('Play',()=>start(E.parseCode(c))),cp,button('Remove',()=>{state.saved=state.saved.filter(v=>v!==c);scopeSave();renderSaved()}));row.append(left,actions);host.append(row)}}
const achievementDefs=[['First contact','Solve one challenge',s=>s.solved>=1],['Clean flight','Solve 10 without hints or misses',s=>s.clean>=10],['Veteran','Solve 50 challenges',s=>s.solved>=50],['Grandmaster','Solve 300 challenges',s=>s.solved>=300],['Full spectrum','Solve every challenge type',s=>E.MODES.every(x=>(s.byMode[x[0]]?.solved||0)>0)],['Combo pilot','Solve eight in a row in one run',s=>s.bestCombo>=8],['Daily traveler','Record five distinct daily runs',s=>Object.keys(s.daily).length>=5],['Code collector','Save ten challenge codes',s=>s.saved.length>=10],['Score hunter','Score 2,500 points in one run',s=>s.best>=2500],['24 specialist','Solve 25 FourNums challenges',s=>(s.byMode.four?.solved||0)>=25],['Cipher specialist','Solve 25 Cipher Vault challenges',s=>(s.byMode.cipher?.solved||0)>=25],['Route architect','Solve 25 route and maze challenges',s=>(s.byMode.maze?.solved||0)+(s.byMode.route?.solved||0)>=25]];
function renderRecords(){metric($('recordMetrics'),[[state.solved,'Solved'],[state.best,'Best run'],[state.clean,'Clean solves']]);$('modeStats').replaceChildren(...E.MODES.map(([id,name])=>{const a=state.byMode[id]||{},card=node('div',undefined,'stat-card');card.append(node('h3',name),node('strong',fmt(a.solved)),node('p','Solved · '+fmt(a.clean)+' clean · best '+fmt(a.best)));return card}));
 $('achievements').replaceChildren(...achievementDefs.map(([name,desc,test])=>{const unlocked=test(state),card=node('div',undefined,'stat-card'+(unlocked?'':' locked'));card.append(node('h3',(unlocked?'✓ ':'○ ')+name),node('p',desc));return card}));renderHistory($('history'),state.history);text('cloudState','Local records are saved separately for each Orbit profile.');}
$('sync').onclick=async()=>{try{const a=window.NexusAccount;if(a?.identity.kind!=='cloud'){text('cloudState','Sign in to a cloud account to see synchronized bests.');return}text('cloudState','Checking private cloud records…');const best=await a.fetchBest();const entries=Object.entries(best).filter(([k])=>k.startsWith('expedition_'));text('cloudState',entries.length?entries.map(([k,v])=>({run:'Classic',relay:'Sprint',lives:'Survival',daily:'Daily'}[k.split('_')[1]]||k)+': '+fmt(v)).join(' · '):'No cloud Expedition scores yet. Complete a scored run.')}catch(e){text('cloudState','Cloud records unavailable: '+e.message)}};
$('exportRecords').onclick=()=>{const a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,expedition:state},null,2)],{type:'application/json'}));a.download='orbit-expedition-records.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
$('accent').onchange=()=>{state.prefs.accent=$('accent').value;scopeSave();applyPrefs()};for(const id of ['sound','motion','confirmSkip'])$(id).onchange=()=>{state.prefs[id]=$(id).checked;scopeSave();applyPrefs()};
$('clearData').onclick=()=>{if(confirm('Reset only local Expedition runs, badges and saved codes? Existing cloud bests and other apps will not be reset.')){const prefs=state.prefs;state={...base(),prefs};run=null;p=null;scopeSave();saveRun();text('settingMessage','Local Expedition progress reset.')}};
$('profile').onclick=()=>window.NexusAccount?.show?.();window.nexusBeforeAccountSwitch=()=>{scopeSave();saveRun()};window.addEventListener('pagehide',()=>{scopeSave();saveRun()});
renderModes();applyPrefs();renderLaunch();const url=new URL(location.href),shared=url.searchParams.get('code');if(shared){try{$('joinCode').value=E.code(E.parseCode(shared));text('launchMessage','Shared code loaded. Select Load code to start.')}catch{text('launchMessage','Invalid shared challenge code.')}}
setInterval(tick,250);
if(run&&!run.finished&&run.deadline&&Date.now()>=run.deadline)finish('Time is up');
})();
