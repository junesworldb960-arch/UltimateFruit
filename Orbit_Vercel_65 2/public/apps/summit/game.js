const $=id=>document.getElementById(id),symbols=['+','−','×','÷'],key='orbit.summit.v1'
let records={},index,tiles,stack,chosen,op,hints,assisted=false,exposed=false,awarded=false,sessionSolved=0,sessionSolo=0,boardStarted=Date.now()
try{records=JSON.parse(window.OrbitStorage[key]||'{}')||{}}catch{}
function fmt([a,b]){return b===1?String(a):a+'/'+b}
function gcd(x,y){return y?gcd(y,x%y):x}
function button(id,label,fn,on=false){let b=document.createElement('button');b.textContent=label;b.classList.toggle('active',on);b.onclick=fn;$(id).append(b)}
function store(){try{window.OrbitStorage[key]=JSON.stringify(records)}catch{$('score').textContent+=' · Temporary'}}
function enter(j){
 if(!Number.isInteger(j)||j<0||j>=puzzles.length)return;if(index!==j)exposed=false;index=j;hints=0;$('jump').hidden=j<72;if(j>=72)$('target').value=j-71;$('solution').textContent='';$('tier').selectedIndex=Math.min(3,Math.floor(j/24))
 $('desc').textContent=['Find the hidden product.','Two fractional steps.','Denominators of 12 or more.','1,000 more puzzles'][Math.min(3,Math.floor(j/24))]
 restart()
}
function restart(){assisted=exposed;awarded=false;boardStarted=Date.now();hints=0;$('solution').textContent='';tiles=puzzles[index][0].map(a=>[a,1]);stack=[];clear();draw()}
function clear(){chosen=op=null}
function draw(){
 let start=Math.floor(index/24)*24,drill=index>=72
 let marks=Object.keys(records).filter(n=>(+n>=72)===drill).map(n=>records[n])
 $('name').textContent=drill?'Drill '+(index-71):'Board '+(index%24+1)+' / 24'
 $('score').textContent=marks.filter(v=>v>0).length+(drill?' / 1,000   ·   ★ ':' / 72   ·   ★ ')+marks.filter(v=>v===2).length
 for(let k of ['tiles','ops','map'])$(k).replaceChildren()
 for(let j=start;j<Math.min(start+24,puzzles.length);j++)button('map',(drill?j-71:j-start+1)+(records[j]===2?' ★':records[j]?' ✓':''),()=>enter(j),j===index)
 tiles.forEach((t,j)=>button('tiles',fmt(t),()=>pick(j),j===chosen))
 symbols.forEach((s,j)=>button('ops',s,()=>select(j),op===j))
 $('undo').disabled=!stack.length
 $('trail').textContent=stack.map(s=>s.text).join('\n');trainingStats()
 $('msg').textContent=tiles.length===1?(fmt(tiles[0])==='24'?'Exactly 24! Board complete.':'Try a different move. Undo to continue.'):chosen===null?'Choose a tile.':op===null?'Choose an operation.':'Choose the second tile.'
}
function select(j){if(chosen===null)return;op=j;draw()}
function pick(j){
 if(!tiles[j]||tiles.length===1)return
 if(chosen===j){clear();draw();return}
 if(chosen===null||op===null){chosen=j;draw();return}
 let [a,b]=tiles[chosen],[c,d]=tiles[j],[x,y]=[[a*d+b*c,b*d],[a*d-b*c,b*d],[a*c,b*d],[a*d,b*c]][op]
 if(!y){$('msg').textContent='Cannot divide by zero.';return}
 let k=gcd(Math.abs(x),Math.abs(y))*Math.sign(y),v=[x/k,y/k]
 stack.push({tiles,text:'('+fmt(tiles[chosen])+') '+symbols[op]+' ('+fmt(tiles[j])+') = '+fmt(v)})
 tiles=tiles.filter((_,n)=>n!==j&&n!==chosen).concat([v])
 clear()
 if(tiles.length===1&&x===24*y){records[index]=Math.max(records[index]||0,assisted?1:2);if(!awarded){awarded=true;sessionSolved++;if(!assisted){sessionSolo++;const t=readTimes(),ms=Math.max(1,Date.now()-boardStarted);if(!Number.isFinite(t[index])||ms<t[index]){t[index]=ms;try{window.OrbitStorage.setItem('orbit.summit.times.v1',JSON.stringify(t))}catch{}}}window.OrbitProgress?.event('puzzle',{id:'summit:'+index,solo:!assisted})}draw();store()}else draw()
}
function assist(n){if(n>0){assisted=true;exposed=true;}if(!records[index])records[index]=0;hints=n;$('solution').textContent=puzzles[index][1].slice(0,n).join('\n');store()}
$('hint').onclick=()=>assist(Math.min(3,hints+1));$('reveal').onclick=()=>hints===3?assist(0):assist(3)
$('undo').onclick=()=>{if(stack.length)tiles=stack.pop().tiles;clear();draw()}
$('next').onclick=()=>enter(index<72?(index+1)%72:72+(index-71)%1000);$('reset').onclick=restart
function resume(start){let i=puzzles.findIndex((_,n)=>n>=start&&n<(start===72?1072:start+24)&&!records[n]);enter(i<0?start:i)}
$('tier').onchange=e=>resume(e.target.selectedIndex*24)
onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('select,input,textarea,button,a')||e.target.isContentEditable)return
if(/^[1-4]$/.test(e.key))pick(+e.key-1)
if(['+','-','*','/'].includes(e.key)){e.preventDefault();select('+-*/'.indexOf(e.key))}
if(e.key==='Backspace'){e.preventDefault();$('undo').click()}}
$('jump').onsubmit=e=>{e.preventDefault();enter(71+Number($('target').value))}
$('random').onclick=()=>enter(72+Math.floor(Math.random()*1000))
function readTimes(){try{const t=JSON.parse(window.OrbitStorage.getItem('orbit.summit.times.v1')||'{}');return t&&typeof t==='object'&&!Array.isArray(t)?t:{}}catch{return {}}}
function trainingStats(){const best=readTimes()[index],solved=puzzles.reduce((n,_,j)=>n+Number(records[j]>0),0),solo=puzzles.reduce((n,_,j)=>n+Number(records[j]===2),0);$('summitStats').textContent=solved+'/'+puzzles.length+' solved · '+solo+' solo stars · Session '+sessionSolved+' solves / '+sessionSolo+' solo · Board best '+(Number.isFinite(best)?(best/1000).toFixed(1)+'s':'—');const start=Math.floor(index/24)*24,filter=$('summitFilter').value;Array.from($('map').children).forEach((b,k)=>{const v=records[start+k]||0;b.hidden=filter==='unsolved'?v>0:filter==='solo'?v===2:filter==='solved'?v===0:false})}
function goMissing(solo){const start=index>=72?72:Math.floor(index/24)*24,end=index>=72?puzzles.length:start+24;for(let offset=1;offset<=end-start;offset++){const j=start+(index-start+offset)%(end-start);if(solo?records[j]!==2:!(records[j]>0)){enter(j);$('summitStatus').textContent='';return}}$('summitStatus').textContent=solo?'All solo stars in this tier collected!':'All boards in this tier solved!'}
$('summitUnsolved').onclick=()=>goMissing(false);$('summitSolo').onclick=()=>goMissing(true);
$('summitDaily').onclick=()=>{enter(72+Math.floor(Date.now()/86400000)%1000);$('summitStatus').textContent='UTC daily drill: '+new Date().toISOString().slice(0,10)};
$('summitPrevious').onclick=()=>enter(index>=72?72+(index-72+999)%1000:(index+71)%72);
$('summitFilter').onchange=draw;
$('summitCopy').onclick=async()=>{const u=new URL(location.href);u.searchParams.set('board',String(index+1));try{await navigator.clipboard.writeText(u.href);$('summitStatus').textContent='Board link copied.'}catch{prompt('Copy this board link:',u.href)}};
const shared=Number(new URLSearchParams(location.search).get('board'));if(Number.isInteger(shared)&&shared>=1&&shared<=puzzles.length)enter(shared-1);else resume(0);
