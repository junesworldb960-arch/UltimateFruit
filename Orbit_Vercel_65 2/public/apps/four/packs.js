(()=>{
function decks(id){
 if(!Number.isInteger(id)||id<1||id>1048576)throw RangeError('Invalid pack')
 let i=id-1,s=id;
 function r(n){s=(Math.imul(s,1664525)+1013904223)>>>0;return (s>>>8)%n}
 const a=1+(i&255),g=25+((i>>8)&255),c=617+(i>>16);
 const x=1+r(12),y=1+r(12),p=2+r(5),q=2+r(5),u=101+r(200),v=401+r(120),t=[2,3,4,6,8,12][r(6)],m=2+r(28),h=2+r(18),f=4+r(19),j=5+r(30),l=10+r(180),k=4+r(37),z=2+r(39);
 const rows=[[a,a+g,c,c+g-24],[x,x+p,y,y+24-p],[u,u+t,v,v+24/t],[m,m*h+24*5,h,5],[f,j,f*j+24+l,l],[h,h*t,m,m*(24/t)],[1000,1000-24*t,j,j*t],[24*k-1,k,z,24*z]];
 for(const row of rows)for(let b=3;b;b--){let d=r(b+1);[row[b],row[d]]=[row[d],row[b]]}
 return rows
}

const host=document.getElementById("studioHost"),shadow=host.attachShadow({mode:"open"});shadow.innerHTML="<style>\n*{box-sizing:border-box}:host{display:block;margin:auto;max-width:1140px;padding:1vw;background:radial-gradient(ellipse at 80% 12%,#282650,transparent 56%),#0c0d18;color:#fafaff;font:16px system-ui;min-height:0}header,nav,.line{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between;border-bottom:1px solid #37394a;padding-bottom:20px}a{color:#a4fdda;text-decoration:none}small{font:700 12px monospace;letter-spacing:2px;color:#a4fdda}h1{letter-spacing:-.07em;font-size:clamp(30px,4vw,50px);margin:20px 0 0}p{color:#bcbfd4;line-height:1.6}button,input{font:600 15px system-ui;color:inherit;background:#292b44;border:1px solid #454968;border-radius:12px;padding:12px;cursor:pointer;min-height:46px;min-width:0}input{width:126px;background:#10111f}button:hover{border-color:#acffdb}button:disabled{opacity:.42;cursor:default}button.on,#go,#next{background:#afffdc;color:#101429}main{display:grid;grid-template-columns:1fr 2.25fr;gap:20px;margin:22px 0}section,aside{min-width:0;border:1px solid #434467;border-radius:22px;background:#16182acf;padding:clamp(14px,2vw,26px)}#steps{display:grid;gap:6px;margin:15px 0}#steps button{text-align:left;font-size:14px}#steps button:not(.on){background:transparent}#tiles,#ops{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin:18px 0}#tiles button{background:#f0eeff;color:#1c1732;min-height:clamp(100px,13vw,158px);font-size:clamp(19px,3vw,42px);letter-spacing:-.05em;overflow-wrap:anywhere;padding:4px;border-radius:16px;box-shadow:0 5px #a69cdb}#tiles button.on{background:#acffde;transform:translateY(-5px);box-shadow:0 6px #49ae96}#tiles button:disabled{opacity:.18}#ops button{font-size:26px}#ops button.on{background:#cfb7ff}#target{font-size:44px;letter-spacing:-.06em;color:#afffdc}#feedback{min-height:54px;font-size:18px;color:#ebdcff}#log{font:16px/1.7 monospace;color:#afffdc;overflow-wrap:anywhere}#next{margin-top:12px}#stage{font-size:26px;letter-spacing:-.04em}#tray{margin-top:16px}#tray button{margin:3px} @media(max-width:760px){main{display:flex;flex-direction:column-reverse}#steps{grid-template-columns:1fr 1fr}#steps button{font-size:12px;padding:7px}button{padding:9px;font-size:13px}#tiles,#ops{gap:5px}#tiles button{font-size:clamp(15px,5vw,26px)}h1{margin:12px 0}header{padding-bottom:10px}}\n[hidden]{display:none!important} #steps button.on{outline:2px solid #96f6d9}@media(max-width:760px){:host{background:transparent;padding:0}h1{font-size:26px;letter-spacing:-.05em;margin:12px 0 4px}h1+p{font-size:13px;margin:0 0 12px;line-height:1.35}nav{display:grid;grid-template-columns:1fr 1fr 42px 42px;gap:6px}nav input{width:100%}nav button,nav input{padding:6px 2px;min-height:40px;font-size:12px}#share{grid-column:1/3;grid-row:2}#pin{grid-row:2;grid-column:3/5}#random{grid-row:3;grid-column:1/3}#daily{grid-row:3;grid-column:3/5}#tray:empty{display:none}main{margin-top:10px}#tiles button{min-height:72px}#tiles,#ops{margin:12px 0}#ops button{padding:4px}#feedback{min-height:28px;font-size:15px;margin:10px 0}}#journal{margin:12px 0;border:1px solid #414969;background:#191e36;border-radius:14px;padding:12px;color:#eef0ff;font-size:14px}summary{cursor:pointer;color:#9efbd9;font-weight:700}#journal h3{font-size:13px;color:#bec3f9;margin:14px 0 5px}#journal button,.tools button,#skill{font-size:13px;padding:8px 10px;min-height:39px}#journal button{margin:3px}#skill{background:#2a2f4d;color:white;border-radius:9px;border:1px solid #575d7a;max-width:100%}#meter{display:flex;gap:4px;margin:14px 0}#meter i{height:6px;border-radius:8px;background:#363a56;flex:1}#meter .solo{background:#ffcf69}#meter .help{background:#85e7c8}#meter .active{outline:1px solid #fff}#saved{font-size:12px;color:#a6eacb}#log{font-size:14px}.tools{margin:12px 0}#tiles button{transition:transform .1s ease}#ops button:focus-visible,button:focus-visible{outline:3px solid #f8cf75}#feedback{min-height:42px;margin:10px 0}button:disabled{cursor:default}@media(max-width:760px){#journal{margin:8px 0}#steps{gap:4px}.tools button{flex:1}#stage{font-size:20px}#tiles button{min-height:76px}#meter{margin:9px 0}#tray{display:flex;overflow:auto}#tray button{flex-shrink:0}}:host(.compact) h1,:host(.compact) h1+p,:host(.compact) nav,:host(.compact) #tray,:host(.compact) #journal,:host(.compact) aside,:host(.compact) section>p:last-child{display:none!important}:host(.compact) main{display:block;max-width:800px;margin:5px auto}:host(.compact) section{padding:clamp(10px,2vw,25px)}#focus{padding:7px;min-height:36px;font-size:13px;margin-left:auto}</style>\n<h1>Numbered packs<span style=\"color:#adffda\">.</span></h1><p>Enter 1\u20131,048,576, a stage code like 42-3, or a classic code like P0042.</p>\n<nav><input id=\"pack\" type=text inputmode=numeric maxlength=18 aria-label=\"Pack number\"><button id=go>Open pack</button><button id=previous>\u2190</button><button id=forward>\u2192</button><button id=random>Shuffle</button><button id=daily>Daily</button><button id=pin>\u2606 Pin</button><button id=share>Share stage</button></nav><div id=tray></div>\n<details id=journal><summary>My progress &amp; backups</summary><p id=summary></p><h3>Continue a puzzle</h3><div id=unfinished></div><h3>Retry without help</h3><div id=revisit></div><h3>Recently opened</h3><div id=recent></div><h3>Move your stars and pins between devices</h3><button id=export>Export progress</button><button id=import>Merge backup</button><input type=file id=restore hidden accept=\".txt\"><div id=backupNote>Includes numbered pack marks and pins. Unfinished moves stay on this device.</div></details><main><aside><small id=label></small><div id=steps></div><span id=total></span><div class=\"line tools\"><button id=openNext>Next unfinished \u2192</button><button id=train>Shuffle same skill</button></div><select id=skill aria-label=\"Choose skill\"></select><p>\u2605 Solo solve<br>\u2713 Solved with help</p></aside>\n<section><div class=line style=\"justify-content:space-between\"><div><small id=round></small><div id=stage></div></div><button id=focus>Focus</button><b id=target>24</b></div><div id=meter></div><div id=tiles></div><div id=ops></div><p id=feedback aria-live=polite></p><div class=line><button id=undo>Undo</button><button id=redo>Redo</button><button id=reset>Reset</button><button id=hint>Hint</button><button id=auto>Coach step</button></div><button id=next hidden>Next stage \u2192</button><div class=\"line tools\"><button id=checkRoute>Check path</button><button id=swapPair>Reverse order</button><span id=saved></span></div><p id=log></p><p>Use every tile once. Choose a number, an operator, then another number. Use 1\u20134, + \u2212 * / and Backspace. H gives a hint. R resets. Path checks and hints count as assisted.</p></section></main>\n";
const $=id=>shadow.getElementById(id),A=NexusAccount,E=Engine,K=A.scope('studio24.'),limit=1048576;

const read=(k,d)=>{try{return JSON.parse(window.OrbitStorage.getItem(K+k))??d}catch{return d}};
function save(k,v){try{window.OrbitStorage.setItem(K+k,JSON.stringify(v))}catch{storageFailed=true}}
const titles=['Offset','Split pairs','Factor hunt','Cross product','Double take','Twin ratios','The thousand','Fraction finale'];
let redoStack=[],storageFailed=false;
function focusBoard(on){
 host.classList.toggle('compact',on);
 $('focus').textContent=on?'Full view':'Focus';
 $('focus').setAttribute('aria-pressed',String(on));
 if(on)host.scrollIntoView({block:'start'})
}
$('focus').onclick=()=>focusBoard(!host.classList.contains('compact'));

const validId=n=>Number.isInteger(n)&&n>=1&&n<=limit;
const goodMarks=a=>Array.isArray(a)&&a.length===8&&a.every(x=>[0,1,2].includes(x));
const cleanIds=x=>Array.isArray(x)?[...new Set(x.filter(validId))].slice(0,12):[];
const progress=n=>{const v=read(n,[]);return goodMarks(v)?v:Array(8).fill(0)};
const slot=()=> 'draft.'+id+'.'+r;
function checkpoint(){
 const payload={moves:history.map(x=>x.move),assist};
 try{
  if(won||(!history.length&&!assist))window.OrbitStorage.removeItem(K+slot());
  else window.OrbitStorage.setItem(K+slot(),JSON.stringify(payload))
 }catch{storageFailed=true}
}
function move(a,o,b){
 if(!Number.isInteger(a)||!Number.isInteger(b)||a===b||!tiles[a]||!tiles[b]||!E.operators.includes(o))return false;
 const x=tiles[a],y=tiles[b],v=E.combine(x,o,y);if(!v)return false;
 history.push({tiles:tiles.slice(),move:[a,o,b],text:value(x)+' '+E.signs[o]+' '+value(y)+' = '+value(v)});
 tiles[a]=v;tiles[b]=null;first=op=null;return true
}
function resume(){
 const d=read(slot(),null);
 tiles=rows[r].map(E.leaf);history=[];redoStack=[];first=op=null;won=assist=false;
 if(d&&Array.isArray(d.moves)&&d.moves.length<=3){
  assist=!!d.assist;
  for(const m of d.moves)if(!Array.isArray(m)||m.length!==3||!move(...m))return reset();
 }
 draw(history.length===3?'Undo a move to try a different route.':history.length?'Resumed your last move.':'Combine all four tiles to make 24.')
}
function nextOpen(n,solo=false){
 const a=progress(n);let i=a.findIndex(x=>solo?x!==2:!x);return i<0?0:i
}
function library(){
 const entries=[];
 try{
  for(let i=0;i<window.OrbitStorage.length;i++){
   const k=window.OrbitStorage.key(i);if(!k?.startsWith(K))continue;
   let tail=k.slice(K.length),m=tail.match(/^draft\.(\d+)\.([0-7])$/);
   if(m&&validId(+m[1]))entries.push({n:+m[1],stage:+m[2]});
   else if(/^\d+$/.test(tail)&&validId(+tail))entries.push({n:+tail,marks:progress(+tail)})
  }
 }catch{storageFailed=true}
 return entries
}
function showLibrary(){
 let all=library(),records=all.filter(x=>x.marks),ongoing=all.filter(x=>!x.marks);
 const cleared=records.reduce((s,x)=>s+x.marks.filter(Boolean).length,0);
 const solo=records.reduce((s,x)=>s+x.marks.filter(v=>v===2).length,0);
 $('summary').textContent=records.filter(x=>x.marks.every(Boolean)).length+' packs complete · '+cleared+' clears · '+solo+' stars';
 $('unfinished').replaceChildren();
 for(const x of ongoing.slice(-12).reverse())button('unfinished','Resume '+x.n+'–'+(x.stage+1),()=>openPack(x.n,x.stage));
 if(!ongoing.length)$('unfinished').textContent='No unfinished moves.';
 $('revisit').replaceChildren();
 let retry=records.filter(x=>x.marks.includes(1));
 for(const x of retry.slice(-12))button('revisit','★ '+x.n+'–'+(x.marks.indexOf(1)+1),()=>openPack(x.n,x.marks.indexOf(1)));
 if(!retry.length)$('revisit').textContent='No assisted clears to retry.';
 $('recent').replaceChildren();
 for(const n of cleanIds(read('recent',[])))button('recent','#'+n,()=>openPack(n,nextOpen(n)));
}
$('journal').ontoggle=()=>{if($('journal').open)showLibrary()};
$('export').onclick=()=>{
 const snapshot={version:'orbit24-1',pins,cleared:library().filter(x=>x.marks).map(x=>[x.n,x.marks])};
 const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot)],{type:'text/plain'}));
 const a=document.createElement('a');a.href=url;a.download='Orbit24-progress.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
};
$('import').onclick=()=>$('restore').click();
$('restore').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>5000000)throw Error();
  const d=JSON.parse(await f.text());
  if(d.version!=='orbit24-1'||!Array.isArray(d.cleared)||!d.cleared.every(x=>Array.isArray(x)&&validId(x[0])&&goodMarks(x[1])))throw Error();
  for(const [n,m] of d.cleared){let before=progress(n);save(n,before.map((x,i)=>Math.max(x,m[i])))}
  pins=cleanIds([...pins,...cleanIds(d.pins)]);save('pins',pins);marks=progress(id);draw('Best marks merged.');showLibrary();
  $('backupNote').textContent=storageFailed?'Storage full. Some progress could not be saved.':'Merged '+d.cleared.length+' pack records.'
 }catch{$('backupNote').textContent='Choose an Orbit24 progress text file.'}
};
$('redo').onclick=()=>{if(!won&&redoStack.length){move(...redoStack.pop());checkpoint();draw(history.length===3?'Undo to try a new result.':'Move restored.')}};
$('openNext').onclick=()=>{
 for(let j=1;j<=8;j++){const i=(r+j)%8;if(!marks[i])return openPack(id,i)}
 openPack(id%limit+1,nextOpen(id%limit+1))
};
$('checkRoute').onclick=()=>{
 if(won)return;
 const h=E.hint(tiles,new Set(),24);
 assist=true;checkpoint();draw(h?'A path to 24 remains.':'Dead end. Undo your last move.')
};
$('swapPair').onclick=()=>{if(first!==null&&op&&tiles.filter(Boolean).length===2){
 const other=tiles.findIndex((x,i)=>x&&i!==first);first=other;draw('Order reversed. Choose the second tile.')
}};
$('skill').onchange=()=>{if($('skill').value!=='')openPack(id,+$('skill').value)};
$('train').onclick=()=>openPack(1+Math.floor(Math.random()*limit),r);

let id,r,rows,tiles,first,op,history,marks,assist,won,pins=cleanIds(read('pins',[]));
titles.forEach((v,i)=>$('skill').add(new Option((i+1)+' · '+v,i)));
function button(host,t,fn,on=false){let b=document.createElement('button');b.textContent=t;b.onclick=fn;b.classList.toggle('on',on);$(host).append(b);return b}
const value=x=>E.valueText(x.value);
function openPack(n,i=0){
 if(!Number.isInteger(n)||n<1||n>limit){$('feedback').textContent='Enter a pack number from 1 to 1,048,576.';return}
 id=n;r=Number.isInteger(i)&&i>=0&&i<8?i:0;rows=decks(id);marks=progress(id);$('pack').value=id;
 const href=routeHref('packs',{pack:id,stage:r+1});
 try{window.history.replaceState(null,'',href)}catch{}
 $('previous').disabled=id===1;$('forward').disabled=id===limit;save('last',[id,r]);save('recent',cleanIds([id,...cleanIds(read('recent',[]))]));$('skill').value=r;resume();if($('journal').open)showLibrary()
}
function reset(){tiles=rows[r].map(E.leaf);history=[];redoStack=[];first=op=null;won=assist=false;checkpoint();draw('Combine all four tiles to make 24.')}
function draw(msg){
 $('meter').replaceChildren();marks.forEach((m,i)=>{const part=document.createElement('i');part.className=(m===2?'solo':m?'help':'')+(i===r?' active':'');$('meter').append(part)});
 $('redo').disabled=won||!redoStack.length;
 $('checkRoute').disabled=won||history.length>=3;
 $('swapPair').hidden=won||first===null||!op||tiles.filter(Boolean).length!==2;
 $('saved').textContent=storageFailed?'Storage unavailable':won?'Saved':assist?'Assisted':history.length?'Moves saved':'Solo';
 if($('journal').open)showLibrary();

 $('label').textContent='PACK '+id.toLocaleString();$('round').textContent='STAGE 0'+(r+1)+' / 08';$('stage').textContent=titles[r];
 for(const h of ['tiles','ops','steps','tray'])$(h).replaceChildren();
 titles.forEach((t,i)=>button('steps',(['0'+(i+1),'✓','★'][marks[i]])+'  '+t,()=>openPack(id,i),i===r));
 $('total').textContent=marks.filter(Boolean).length+' / 8 cleared · '+marks.filter(x=>x===2).length+' stars';
 $('pin').textContent=pins.includes(id)?'★ Pinned':'☆ Pin';
 pins.forEach(n=>button('tray','#'+n,()=>openPack(n,nextOpen(n))));
 tiles.forEach((x,i)=>{const b=button('tiles',x?value(x):'·',()=>tap(i),i===first);b.disabled=!x;if(x&&value(x).length>4)b.style.fontSize='clamp(13px,1.7vw,22px)'});
 E.operators.forEach(o=>button('ops',E.signs[o],()=>{op=o;draw('Choose the second tile.')},o===op).disabled=won||first===null);
 $('feedback').textContent=msg;$('log').textContent=history.map(x=>x.text).join('   •   ');
 $('next').hidden=!won;$('next').textContent=r===7?'Next pack →':'Next stage →';$('undo').disabled=won||(!history.length&&first===null);
 $('auto').disabled=$('hint').disabled=won
}
function tap(i){
 if(!tiles[i]||won)return;
 if(first===i){first=op=null;return draw('Selection cleared.')}
 if(!op){first=i;return draw('Choose an operator.')}
 if(!move(first,op,i))return draw('Cannot divide by zero.');
 redoStack=[];checkpoint();
 const v=tiles.find(Boolean);
 if(history.length<3)return draw('Choose another pair.');
 if(v.value.n!==24*v.value.d)return draw('You got '+value(v)+'. Undo to try another route.');
 won=true;checkpoint();marks=progress(id);marks[r]=Math.max(marks[r],assist?1:2);save(id,marks);A.best('four_packs',marks.reduce((a,v)=>a+v,0)*100);
 draw((assist?'✓ ':'★ ')+E.format(v)+' = 24'+(marks.every(Boolean)?' · Pack complete!':''))
}
function guide(move){
 let h=E.hint(tiles,new Set(),24);if(!h)return draw('No solution from here. Undo the last step.');
 assist=true;checkpoint();first=h.a;op=h.op;if(move)tap(h.b);else draw('Try '+value(tiles[h.a])+' '+E.signs[op]+' '+value(tiles[h.b]))
}
$('hint').onclick=()=>guide(false);$('auto').onclick=()=>guide(true);
$('undo').onclick=()=>{if(first===null&&history.length){const prev=history.pop();tiles=prev.tiles;redoStack.push(prev.move)}first=op=null;checkpoint();draw('Choose a tile.')};
$('reset').onclick=reset;$('previous').setAttribute('aria-label','Previous pack');$('forward').setAttribute('aria-label','Next pack');$('previous').onclick=()=>openPack(id-1);$('forward').onclick=()=>openPack(id+1);
$('go').onclick=()=>{const hit=/^#?(\d+)(?:[-.](\d))?$/i.exec($('pack').value.trim().replaceAll(',',''));const legacy=/^p(\d{1,4})$/i.exec($('pack').value.trim());if(legacy&&+legacy[1]>0&&+legacy[1]<=1024){document.getElementById('packSearch').value=legacy[1];document.getElementById('packCategory').value='';document.getElementById('packUnplayed').checked=false;showView('packs',{collection:'classic'});return}if(!hit||hit[2]&&!(+hit[2]>=1&&+hit[2]<=8))return draw('Enter a pack number or stage code such as 42-3.');openPack(+hit[1],hit[2]?+hit[2]-1:0)};$('random').onclick=()=>openPack(1+Math.floor(Math.random()*limit));
$('daily').onclick=()=>openPack(1+Math.imul(Math.floor(Date.now()/86400000),7919)%limit);
$('next').onclick=()=>r===7?openPack(id%limit+1):openPack(id,r+1);
$('pin').onclick=()=>{pins=pins.includes(id)?pins.filter(x=>x!==id):[id,...pins].slice(0,12);save('pins',pins);draw($('feedback').textContent)};
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(offline?id+'-'+(r+1):location.href);$('feedback').textContent=offline?'Stage code copied. Enter it in Open pack.':'Stage link copied.'}catch{prompt('Copy stage code',id+'-'+(r+1))}};
document.addEventListener('keydown',e=>{
 if(view!=='packs'||host.hidden||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.composedPath()[0].tagName==='INPUT'){if(e.key==='Enter')$('go').click();return}
 if(e.composedPath()[0].tagName==='SELECT'||e.repeat)return;
 if(e.key==='Escape')focusBoard(false);
 if(e.key.toLowerCase()==='f')$('focus').click();
 if(e.key.toLowerCase()==='h')$('hint').click();
 if(e.key.toLowerCase()==='r')$('reset').click();
 if(e.key.toLowerCase()==='y')$('redo').click();
 if(/^[1-4]$/.test(e.key))tap(+e.key-1);
 if(E.operators.includes(e.key)){e.preventDefault();$('ops').children[E.operators.indexOf(e.key)].click()}
 if(e.key==='Backspace'){e.preventDefault();$('undo').click()}
});

const classic=document.getElementById('classicList'),tabs=[document.getElementById('numberTab'),document.getElementById('classicTab')];
function selectClassic(on){
 host.hidden=on;classic.hidden=!on;
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(on))));
 if(on)renderPacks()
}
tabs[0].onclick=()=>showView('packs');
tabs[1].onclick=()=>showView('packs',{collection:'classic'});
window.loadStudio=q=>{
 const classicMode=q.get('collection')==='classic';selectClassic(classicMode);
 if(classicMode)return;
 const n=Number(q.get('pack')),st=Number(q.get('stage'))-1;
 if(n>=1&&n<=limit&&Number.isInteger(n))openPack(n,st);
 else{
 const last=read('last',[1,0]);if(!id)openPack(...(Array.isArray(last)&&validId(last[0])?last.slice(0,2):[1,0]));
 else try{window.history.replaceState(null,'',routeHref('packs',{pack:id,stage:r+1}))}catch{}
 }
};
if(view==='packs')window.loadStudio(currentRoute().params);
})();
