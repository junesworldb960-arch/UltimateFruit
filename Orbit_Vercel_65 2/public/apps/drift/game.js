const $=id=>document.getElementById(id),c=$('sky'),ctx=c.getContext('2d'),A=$('angle'),P=$('power'),key='orbit.drift.v1'
let save={},i,m,ghost=[],run,frame,help=0,aim=false,showGhost=true,lastAim=null,flightLog=[],savedAim={}
try{save=JSON.parse(window.OrbitStorage[key]||'{}')||{}}catch{}
try{const v=JSON.parse(window.OrbitStorage.getItem('orbit.drift.training.v1')||'{}');flightLog=Array.isArray(v.log)?v.log.filter(x=>x&&Number.isInteger(x.sector)&&x.sector>=0&&x.sector<24&&Number.isFinite(x.angle)&&Number.isFinite(x.power)&&Number.isFinite(x.stars)&&typeof x.win==='boolean').slice(0,50):[];savedAim=v.aim&&typeof v.aim==='object'?v.aim:{};showGhost=v.ghost!==false}catch{}
ctx.scale(1.5,1.5)
const sky=document.createElement('canvas');sky.width=c.width;sky.height=c.height
const g=sky.getContext('2d');g.scale(1.5,1.5)
function dot(x,y,r,color,o=ctx){o.fillStyle=color;o.beginPath();o.arc(x,y,r,0,7);o.fill()}
function background(){
 let bg=g.createRadialGradient(600,330,20,600,330,660)
 bg.addColorStop(0,'#36265e');bg.addColorStop(1,'#070f26')
 g.fillStyle=bg;g.fillRect(0,0,960,480)
 for(let n=0;n<450;n++)dot(n*717.788%960,n*n*237.672%480,.35+n%5*.22,'#d1dfff88',g)
 m.planets.forEach(([x,y,r],j)=>{
 let col=['#ffa975','#88caff','#de91ff'][j]
 g.save();g.translate(x,y);g.rotate(-.28)
 for(let d of [1.35,1.7,2.05]){g.strokeStyle=col+'34';g.beginPath();g.arc(0,0,r*d,0,7);g.stroke()}
 let grad=g.createRadialGradient(-r*.5,-r*.6,1,0,0,r)
 ;['#fff1cb',col,'#553362','#160e31'].forEach((v,k)=>grad.addColorStop(k/3,v))
 g.shadowColor=col;g.shadowBlur=22;dot(0,0,r,grad,g);g.shadowBlur=0;g.clip()
 for(let k=0;k<32;k++){g.fillStyle=k%3?'#ffdac418':'#22074425';g.fillRect(-r,(k/16-1)*r,2*r,1+k%6)}
 g.restore()
 })
 g.strokeStyle=g.shadowColor='#73ffdc';g.shadowBlur=18;g.lineWidth=5;g.beginPath();g.arc(...m.gate,25,0,7);g.stroke();g.shadowBlur=0
}
function paint(){
 ctx.drawImage(sky,0,0,960,480)
 let path=run?.path||flight(m.planets,+A.value,+P.value,m.gate).path
 if(showGhost)ghost.forEach(([x,y],k)=>{if(k%4===0)dot(x,y,1.6,'#adb9e877')})
 let n=run?run.n:0
 path.slice(0,run?n:Math.max(25,110-i*4)).forEach(([x,y],k)=>{if(run||k%3===0)dot(x,y,run?2:2.2,run?'#99edff':'#dcf6ffab')})
 m.stars.forEach(([x,y],j)=>{
 ctx.save();ctx.translate(x,y);ctx.fillStyle=run?.hits.has(j)?'#76768b':'#ffdd73';ctx.shadowBlur=14;ctx.shadowColor=ctx.fillStyle;ctx.beginPath()
 for(let k=0;k<10;k++){let t=k*Math.PI/5,r=k%2?7:16;ctx.lineTo(Math.sin(t)*r,-Math.cos(t)*r)}ctx.fill();ctx.restore()
 })
 const [x,y]=path[n],[u,v]=path[n+1]||path[n-1]
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v-y,u-x)+(path[n+1]?0:Math.PI))
 ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-11,-10);ctx.lineTo(-6,0);ctx.lineTo(-11,10);ctx.fill();dot(-12,0,4,'#70ffed');ctx.restore()
 $('deg').value=A.value+'°';$('pct').value=P.value+'%'
}
function stats(){
 $('score').textContent=Object.keys(save).length+' / 24 sectors   ·   ★ '+Object.values(save).reduce((a,b)=>a+b,0)+' / 72'
 $('map').replaceChildren()
 levels.forEach((_,j)=>{let b=document.createElement('button');b.textContent=(j+1)+(j in save?' ✓ '+save[j]+'★':'');b.classList.toggle('active',i===j);b.onclick=()=>load(j);$('map').append(b)})
}
function reset(){cancelAnimationFrame(frame);run=null;A.disabled=P.disabled=$('hint').disabled=$('driftSpeed').disabled=false;$('fire').textContent='Launch';paint()}
function load(j){
 i=j;m=levels[i];ghost=[];lastAim=null;help=0;A.value=0;P.value=70;$('level').value=i
 $('msg').textContent='Sector '+(i+1)+'  /  '+['Single orbit','Binary system','Triple pull'][Math.floor(i/8)]
 background();reset();stats();renderTraining()
}
function launch(){
 if(run){reset();$('msg').textContent='Recalled. Adjust your course.';return}
 lastAim={sector:i,angle:+A.value,power:+P.value};run={...flight(m.planets,+A.value,+P.value,m.gate),hits:new Set(),n:0};const speed=Number($('driftSpeed').value)||1
 A.disabled=P.disabled=$('hint').disabled=$('driftSpeed').disabled=true;$('fire').textContent='Recall';$('msg').textContent='In flight…'
 let start=performance.now()
 function tick(t){
 let end=Math.min(run.path.length-1,Math.floor((t-start)*.155*speed))
 while(run.n<end){let [x,y]=run.path[++run.n];m.stars.forEach(([a,b],k)=>{if(Math.hypot(x-a,y-b)<23)run.hits.add(k)})}
 paint()
 if(run.n<run.path.length-1){frame=requestAnimationFrame(tick);return}
 ghost=run.path;flightLog.unshift({...lastAim,win:!!run.win,stars:run.hits.size,date:Date.now()});flightLog=flightLog.slice(0,50);saveTraining();renderTraining();
 if(run.win){let s=run.hits.size;if(s===3)window.OrbitProgress?.event('perfect',{id:'drift:'+i});save[i]=Math.max(save[i]||0,s);$('msg').textContent='Docked!  '+s+' / 3 stars. '+(s===3?'Perfect flight.':'Try again for all three.');try{window.OrbitStorage[key]=JSON.stringify(save)}catch{$('msg').textContent+=' Progress is temporary.'}stats()}
 else $('msg').textContent='Missed the gate. Use the trail to adjust your launch.'
 reset()
 }
 frame=requestAnimationFrame(tick)
}
levels.forEach((_,j)=>$('level').add(new Option('Sector '+(j+1),j)))
$('level').onchange=e=>load(+e.target.value);$('fire').onclick=launch;$('next').onclick=()=>load((i+1)%24)
$('hint').onclick=()=>{$('msg').textContent=help++?'Try '+m.a+'° with '+m.p+'% thrust.':'Start at '+m.a+'°. Adjust thrust to line up the stars.'}
A.oninput=P.oninput=paint
function drag(e){if(run||!aim)return;let r=c.getBoundingClientRect(),x=(e.clientX-r.left)*960/r.width-74,y=240-(e.clientY-r.top)*480/r.height;A.value=Math.round(Math.atan2(y,x)*180/Math.PI);P.value=Math.round(Math.hypot(x,y)/3.5);paint()}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);aim=true;drag(e)};c.onpointermove=drag;c.onlostpointercapture=()=>aim=false
onkeydown=e=>{if(e.target.matches('select,summary,button,input,textarea,a')||e.target.isContentEditable||e.altKey||e.ctrlKey||e.metaKey)return
if(e.code==='Space'&&!e.repeat){e.preventDefault();launch()}
if(!run&&e.key.startsWith('Arrow')){e.preventDefault();let t=/Up|Down/.test(e.key)?A:P;t.value=+t.value+(/Right|Up/.test(e.key)?1:-1);paint()}}
function saveTraining(){try{window.OrbitStorage.setItem('orbit.drift.training.v1',JSON.stringify({log:flightLog,aim:savedAim,ghost:showGhost}));return true}catch{return false}}
function renderTraining(){const entries=flightLog.filter(x=>x.sector===i);$('driftTrainingStatus').textContent='Sector '+(i+1)+' · '+entries.length+' logged flights · '+entries.filter(x=>x.win).length+' docked · best '+Math.max(0,...entries.filter(x=>x.win).map(x=>x.stars))+' / 3 stars';$('driftGhost').textContent=showGhost?'Hide ghost':'Show ghost';$('driftLog').replaceChildren();for(const x of flightLog.slice(0,15)){let li=document.createElement('li');li.textContent='Sector '+(x.sector+1)+' · '+x.angle+'° / '+x.power+'% · '+(x.win?'Docked':'Missed')+' · '+x.stars+' stars';$('driftLog').append(li)}if(!flightLog.length)$('driftLog').textContent='No completed flights yet.'}
function useAim(v){if(run||!v||!Number.isFinite(v.angle)||!Number.isFinite(v.power))return false;A.value=v.angle;P.value=v.power;paint();return true}
$('driftPrevious').onclick=()=>load((i+23)%24);
$('driftMissing').onclick=()=>{for(let n=1;n<=24;n++){let j=(i+n)%24;if(save[j]!==3){load(j);return}}$('driftTrainingStatus').textContent='All 72 stars collected!'};
$('driftReplay').onclick=()=>{if(!run&&lastAim&&lastAim.sector===i&&useAim(lastAim))launch();else if(!run)$('driftTrainingStatus').textContent='Launch once before replaying.'};
$('driftGhost').onclick=()=>{showGhost=!showGhost;saveTraining();paint();renderTraining()};
$('driftSaveAim').onclick=()=>{if(run)return;savedAim[i]={angle:+A.value,power:+P.value};$('driftTrainingStatus').textContent=saveTraining()?'Aim preset saved for this sector.':'Aim preset is temporary.'};
$('driftLoadAim').onclick=()=>{$('driftTrainingStatus').textContent=useAim(savedAim[i])?'Aim preset loaded.':'No available preset (or flight in progress).'};
$('driftExport').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({format:'orbit-drift-flights-v1',flights:flightLog},null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='gravity-drift-flights.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
let first=levels.findIndex((_,j)=>!(j in save));load(first<0?0:first)
