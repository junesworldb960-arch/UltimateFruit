/* Original, offline-capable arcade remasters. All record writes stay in the
   existing selected player's Mega Arcade storage. */
(() => {
'use strict';
const meta={
 snake:{title:'Snake',accent:'#7ee5a4',desc:'Garden course',metric:'Fruit collected',goal:'Collect fruit, grab gold bonuses, and avoid walls, rocks and your tail.',variants:{classic:['Classic garden','Collect the standard fruit target.'],portal:['Portal garden','Wrap through the edges; avoid your own tail.'],sprint:['Fruit sprint','Shorter course at a faster pace.'],boulder:['Boulder garden','Navigate a pre-seeded rocky garden.']}},
 runner:{title:'Block Dash',accent:'#80c8ff',desc:'Skyline course',metric:'Hazards cleared',goal:'Jump over 30 obstacles, time your landings, and collect floating prisms.',variants:{classic:['Skyline','Clear 30 obstacles.'],express:['Express','15 hazards at higher speed.'],marathon:['Marathon','60 hazards with steadily increasing speed.'],prism:['Prism hunt','Clear 30 hazards and collect at least 8 prisms.']}},
 asteroids:{title:'Asteroid Storm',accent:'#f4be83',desc:'Deep-space patrol',metric:'Rocks destroyed',goal:'Clear three asteroid fields with three hulls. Large asteroids split when hit.',variants:{classic:['Patrol','Three sectors and three hulls.'],deep:['Deep space','Five sectors and four hulls.'],iron:['Iron hull','Three sectors with one life.'],salvage:['Salvage sprint','Two extra-dense sectors with three hulls.']}}
};
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const num=v=>Math.max(0,Number(v)||0),fmt=v=>Math.floor(num(v)).toLocaleString(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rankLevels=[0,100,300,750,1500,3000], rankNames=['Rookie','Bronze','Silver','Gold','Diamond','Legend'];
function profile(id,rec={},diff=2){
 const m=meta[id];if(!m)return '';const accent=window.OrbitProgress?.palette()?.accent||m.accent;
 const name=window.NexusAccount?.identity?.name||'Guest',mastery=num(rec.mastery),rank=rankLevels.reduce((n,v,i)=>mastery>=v?i:n,0),next=rankLevels[rank+1],fraction=next?clamp((mastery-rankLevels[rank])/(next-rankLevels[rank]),0,1):1;
 const plays=num(rec.plays),wins=num(rec.wins),history=Array.isArray(rec.premiumRuns)?rec.premiumRuns.slice(0,8):[];
 const diffBest=rec.premiumBest||{},stats=rec.premiumStats||{};
 const badgeList=[['First finish',plays>=1],['First victory',wins>=1],['Five victories',wins>=5],['Hot streak',num(rec.bestStreak)>=3],['Gold mastery',mastery>=750],['Hard clear',num(stats.hardWins)>0]];
 return `<section id="maPremiumProfile" class="ma-premium-profile ma-${id}" style="--game-accent:${accent}">
 <div class="ma-profile-top"><div><div class="ma-profile-kicker">PLAYER PROFILE · ${esc(m.desc)}</div><strong>${esc(name)}</strong></div><div class="ma-profile-rank"><b>${rankNames[rank]}</b><span>${fmt(mastery)} mastery</span></div></div>
 <div class="ma-rank-meter" role="progressbar" aria-label="Mastery towards next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(fraction*100)}"><i style="width:${fraction*100}%"></i></div>
 <div class="ma-rank-label">${next?`${fmt(next-mastery)} mastery to ${rankNames[rank+1]}`:'Maximum rank reached'}</div>
 <div class="ma-profile-stats"><div><span>Personal best</span><b>${fmt(rec.best)}</b></div><div><span>Rounds</span><b>${fmt(plays)}</b></div><div><span>Victories</span><b>${fmt(wins)}</b></div><div><span>Win rate</span><b>${plays?Math.round(wins/plays*100):0}%</b></div></div>
 <details class="ma-profile-details"><summary>Records &amp; achievements</summary><div class="ma-record-line"><span>Best streak <b>${fmt(rec.bestStreak)}</b></span><span>Play time <b>${fmt(num(rec.seconds)/60)} min</b></span><span>Fastest win <b>${rec.fastest?num(rec.fastest).toFixed(1)+'s':'—'}</b></span><span>${m.metric} <b>${fmt(stats.total||0)}</b></span></div>
 <div class="ma-record-line">${['Easy','Normal','Hard'].map((s,i)=>`<span${i+1===diff?' class="ma-selected-diff"':''}>${s} best <b>${diffBest[i+1]===undefined?'—':fmt(diffBest[i+1])}</b></span>`).join('')}</div>
 <div class="ma-badges">${badgeList.map(([label,ok])=>`<span class="${ok?'earned':'unearned'}">${ok?'✓':'○'} ${label}</span>`).join('')}</div>
 <h3>Recent ranked rounds</h3>${history.length?`<div class="ma-runs">${history.map(h=>`<div><span class="${h.win?'ma-win':'ma-loss'}">${h.win?'Won':'Finished'}</span><b>${fmt(h.score)}</b><span>${esc(['','Easy','Normal','Hard'][h.diff]||'—')} · ${esc(h.mode)}</span><span>${num(h.seconds).toFixed(1)}s</span></div>`).join('')}</div>`:'<p class="ma-no-runs">Your next ranked result will appear here.</p>'}</details></section>`;
}
function record(id,rec,entry){
 if(!meta[id])return;
 if(!rec.premiumBest||typeof rec.premiumBest!=='object')rec.premiumBest={};
 if(!rec.premiumStats||typeof rec.premiumStats!=='object')rec.premiumStats={};
 const old=rec.premiumBest[entry.diff]||0;rec.premiumBest[entry.diff]=Math.max(num(old),num(entry.score));
 rec.premiumStats.total=num(rec.premiumStats.total)+num(entry.progress);
 if(entry.win&&entry.diff===3)rec.premiumStats.hardWins=num(rec.premiumStats.hardWins)+1;
 rec.premiumRuns=[{score:num(entry.score),win:!!entry.win,diff:entry.diff,mode:entry.mode,seconds:num(entry.seconds),progress:num(entry.progress),date:Date.now()},...(Array.isArray(rec.premiumRuns)?rec.premiumRuns:[])].slice(0,12);
}
function refresh(id,rec,diff){
 const old=document.getElementById('maPremiumProfile');if(!old)return;const expanded=old.querySelector('details')?.open;old.outerHTML=profile(id,rec,diff);if(expanded)document.querySelector('#maPremiumProfile details').open=true;
}
function rounded(c,x,y,w,h,rad,color){
 c.fillStyle=color;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,Math.max(0,Math.min(rad,w/2,h/2)));else c.rect(x,y,w,h);c.fill();
}
function circle(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
function line(c,x,y,x2,y2,col,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function poly(c,pts,fill,stroke,width=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}}
function text(c,v,x,y,color='#ecf5ff',size=13,align='left'){c.font=`600 ${size}px system-ui,sans-serif`;c.textAlign=align;c.fillStyle=color;c.fillText(v,x,y)}
function makeCanvas(env,W,H){
 const cv=env.canvas(W,H),ratio=Math.max(1,Math.min(2,window.devicePixelRatio||1));cv.width=Math.round(W*ratio);cv.height=Math.round(H*ratio);cv.style.maxWidth=W+'px';cv.style.aspectRatio=W+'/'+H;const c=cv.getContext('2d');c.scale(cv.width/W,cv.height/H);return {cv,c};
}
function HUD(env,fields){
 const el=document.createElement('div');el.className='ma-game-hud';for(const field of fields){const box=document.createElement('div'),lab=document.createElement('span'),val=document.createElement('b');lab.textContent=field;val.textContent='—';box.append(lab,val);el.append(box)}env.stage.prepend(el);
 return values=>{values.forEach((v,i)=>{const n=el.children[i]?.lastChild;if(n&&n.textContent!==String(v))n.textContent=v})};
}
function buttons(env,spec,key=()=>{}){
 const row=document.createElement('div');row.className='row macontrol ma-premium-controls';for(const [k,title] of spec){const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.k=k;b.setAttribute('aria-label',title);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);if(env.isPlaying()){env.keys.add(k);key(k)}};const clear=()=>env.keys.delete(k);b.onpointerup=b.onpointercancel=b.onlostpointercapture=clear;b.onkeydown=e=>{if(!['Enter',' '].includes(e.key))return;e.preventDefault();e.stopPropagation();if(!e.repeat&&env.isPlaying()){env.keys.add(k);key(k)}};b.onkeyup=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();clear()}};row.append(b)}env.stage.append(row);
}
function ready(env,cv,draw,step){
 draw(0);const b=document.createElement('button');b.className='mastart accent ma-start-premium';b.textContent='Start round';env.stage.append(b);b.onclick=env.guard(()=>{b.remove();env.start();cv.focus({preventScroll:true});env.run((dt)=>step(dt))});
}
function particles(c,arr,dt){
 for(let i=arr.length-1;i>=0;i--){const p=arr[i];p.life-=dt;if(p.life<=0){arr.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;c.globalAlpha=clamp(p.life*2,0,1);circle(c,p.x,p.y,p.r,p.col)}c.globalAlpha=1;
}
function burst(arr,x,y,color,count=12,power=80){for(let i=0;i<count;i++){let a=Math.random()*Math.PI*2,v=power*(.3+Math.random()*.7);arr.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.25+Math.random()*.5,r:1+Math.random()*2,col:color})}if(arr.length>200)arr.splice(0,arr.length-200)}
function snake(env){
 const {r,difficulty,stage}=env,variant=env.variant||'classic',palette=window.OrbitProgress?.palette(),n=20,W=460,H=460,tile=W/n,{cv,c}=makeCanvas(env,W,H),hud=HUD(env,['Fruit','Golden fruit','Length','Speed']);
 stage.classList.add('ma-snake-stage');env.msg('Arrows / WASD / swipe · Gold fruit lasts 5 seconds.');
 let body=[[10,10],[9,10],[8,10]],previous=body.map(v=>v.slice()),dir=[1,0],queue=[],food=null,bonus=null,bonusAge=0,fruit=0,gold=0,acc=0,rocks=new Set(),target=variant==='sprint'?12+difficulty*5:20+difficulty*10,fx=[],time=0,started=false;
 const speed=()=>Math.max(.05,(.205-.022*difficulty-fruit*.0022)*(variant==='sprint'?.78:1)),value=()=>fruit*10+gold*35;
 function free(){let a=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!body.some(v=>v[0]===x&&v[1]===y)&&!rocks.has(y*n+x)&&(!food||food[0]!==x||food[1]!==y)&&(!bonus||bonus[0]!==x||bonus[1]!==y))a.push([x,y]);return a.length?a[Math.floor(r()*a.length)]:null}
 if(variant==='boulder')for(let i=0;i<16;i++){const spot=free();if(spot&&Math.abs(spot[0]-10)+Math.abs(spot[1]-10)>4)rocks.add(spot[1]*n+spot[0])}food=free();if(variant==='portal')env.msg('Portal garden · cross the edges · arrows / WASD / swipe');const key=k=>{let d=env.directions[k];if(!d||!started||queue.length>=2)return;const against=queue.at(-1)||dir;if(d[0]===against[0]&&d[1]===against[1]||d[0]===-against[0]&&d[1]===-against[1])return;queue.push(d)};env.klisten(key);buttons(env,[['arrowleft','← Left'],['arrowup','↑ Up'],['arrowdown','↓ Down'],['arrowright','→ Right']],key);
 let finger=null;cv.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){finger=[e.clientX,e.clientY];cv.setPointerCapture?.(e.pointerId)}});cv.addEventListener('pointerup',e=>{if(!finger)return;let dx=e.clientX-finger[0],dy=e.clientY-finger[1];finger=null;if(!env.isPlaying()||Math.hypot(dx,dy)<15)return;key(Math.abs(dx)>Math.abs(dy)?dx>0?'arrowright':'arrowleft':dy>0?'arrowdown':'arrowup')});cv.addEventListener('pointercancel',()=>finger=null);
 function draw(dt=0){
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#142c2a');g.addColorStop(1,'#071c22');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){if((x+y)%2===0){c.fillStyle='#9ccfb609';c.fillRect(x*tile,y*tile,tile,tile)}}
  c.strokeStyle='#84c6a22d';c.lineWidth=1.5;c.strokeRect(.75,.75,W-1.5,H-1.5);
  for(const i of rocks){let x=(i%n+.5)*tile,y=(Math.floor(i/n)+.5)*tile;poly(c,[[x-9,y+6],[x-10,y-4],[x-4,y-10],[x+7,y-8],[x+10,y+3],[x+4,y+10]],'#607b7d','#9db6ae');poly(c,[[x-10,y-4],[x-4,y-10],[x+7,y-8],[x+3,y-1],[x-4,y+1]],'#91aaa1');}
  if(food){let x=(food[0]+.5)*tile,y=(food[1]+.5)*tile;circle(c,x,y,12,'#f1718133');circle(c,x-3,y+1,7,'#e65e79');circle(c,x+3,y+1,7,'#fb8d98');circle(c,x-4,y-2,2,'#ffd7cd');line(c,x,y-5,x+1,y-11,'#b4e68f',2);poly(c,[[x+1,y-7],[x+6,y-12],[x+9,y-8]],'#8fdf81');}
  if(bonus){let x=(bonus[0]+.5)*tile,y=(bonus[1]+.5)*tile;circle(c,x,y,12+Math.sin(time*7)*1.5,'#f4ce6144');poly(c,[[x,y-10],[x+9,y],[x,y+10],[x-9,y]],'#ffd665','#fff0ad',1.3);rounded(c,x-9,y+10,18,2,1,'#5d502b');rounded(c,x-9,y+10,18*clamp(bonusAge/5,0,1),2,1,'#ffe386');}
  const f=started?clamp(acc/speed(),0,1):1;const pts=body.map((v,i)=>{let b=previous[Math.min(i,previous.length-1)]||v;if(variant==='portal'&&(Math.abs(v[0]-b[0])>1||Math.abs(v[1]-b[1])>1))b=v;return [(b[0]+(v[0]-b[0])*f+.5)*tile,(b[1]+(v[1]-b[1])*f+.5)*tile]});
  c.lineJoin='round';c.lineCap='round';if(pts.length>1){c.beginPath();pts.slice().reverse().forEach(([x,y],i,a)=>i&&Math.hypot(x-a[i-1][0],y-a[i-1][1])<tile*2.1?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=palette?.dark||'#224d43';c.lineWidth=tile*.91;c.stroke();c.strokeStyle=palette?.body||'#64bf8e';c.lineWidth=tile*.73;c.stroke();}
  for(let i=pts.length-1;i>0;i--){const [x,y]=pts[i];circle(c,x,y,tile*.29,palette?.body||(i%2?'#75d39c':'#82dba2'));circle(c,x-tile*.08,y-tile*.1,tile*.06,'#b3f5bb66')}
  const [x,y]=pts[0];circle(c,x,y,tile*.48,palette?.head||'#b9f4a1');const [dx,dy]=dir;for(const a of [-1,1]){let ex=x+dx*3-dy*a*4.6,ey=y+dy*3+dx*a*4.6;circle(c,ex,ey,3.2,'#15352a');circle(c,ex-1,ey-1,1.1,'#ffffff')}
  particles(c,fx,dt);hud([fruit+'/'+target,gold,body.length,(1/speed()).toFixed(1)+' /s']);env.progress?.(fruit);
 }
 function step(dt){
  time+=dt;if(bonus&&(bonusAge-=dt)<=0)bonus=null;acc+=dt;
  while(acc>=speed()){acc-=speed();dir=queue.shift()||dir;let h=[body[0][0]+dir[0],body[0][1]+dir[1]];if(variant==='portal')h=h.map(v=>(v+n)%n);const eat=food&&h[0]===food[0]&&h[1]===food[1];if(h.some(v=>v<0||v>=n)||rocks.has(h[1]*n+h[0])||body.slice(0,eat?body.length:-1).some(p=>p[0]===h[0]&&p[1]===h[1])){previous=body.map(v=>v.slice());draw(dt);return env.finish(value(),false,'Collision · '+fruit+' fruit · '+gold+' golden fruit',fruit)}
   previous=body.map(v=>v.slice());body.unshift(h);
   if(bonus&&bonus[0]===h[0]&&bonus[1]===h[1]){gold++;bonus=null;burst(fx,(h[0]+.5)*tile,(h[1]+.5)*tile,'#ffd665');env.score(value())}
   if(eat){fruit++;food=null;burst(fx,(h[0]+.5)*tile,(h[1]+.5)*tile,'#ff9eaa');env.score(value());if(fruit>=target){previous=body.map(v=>v.slice());draw(dt);return env.finish(value(),true,'Garden cleared · '+gold+' golden fruit',fruit)}
    if(fruit%5===0&&difficulty>1){let spot=free();for(let i=0;i<20&&spot&&Math.abs(spot[0]-h[0])+Math.abs(spot[1]-h[1])<=3;i++)spot=free();if(spot&&Math.abs(spot[0]-h[0])+Math.abs(spot[1]-h[1])>3)rocks.add(spot[1]*n+spot[0])}
    if(fruit%3===0&&!bonus){bonus=free();bonusAge=5}food=free();if(!food)return env.finish(value(),true,'Board filled!',fruit)
   }else body.pop();
  }draw(dt);
 }
 ready(env,cv,draw,dt=>{started=true;step(dt)});
}
function runner(env){
 const {r,difficulty,stage}=env,variant=env.variant||'classic',palette=window.OrbitProgress?.palette(),total=variant==='marathon'?60:variant==='express'?15:30,fast=variant==='express'?35:0,W=720,H=340,{cv,c}=makeCanvas(env,W,H),ground=H-62,hud=HUD(env,['Hazards','Prisms','Speed','Next']);
 stage.classList.add('ma-runner-stage');env.msg('Space / ↑ / W / tap · clear '+total+' hazards'+(variant==='prism'?' and collect 8 prisms.':'.'));
 let x=112,y=ground-14,vy=0,distance=0,time=0,count=0,gems=0,buffer=0,grounded=true,rotation=0,fx=[],haz=[],speed=190+difficulty*19+fast;
 let at=520;for(let i=0;i<total;i++){const height=23+r()*(22+difficulty*3),width=25+r()*(17+difficulty*2);haz.push({at,width,height,passed:false,gem:i%3!==1,got:false});at+= (245+ r()*100 + difficulty*20+fast)+Math.min(i,24)*3;}
 const key=k=>{if([' ','arrowup','w'].includes(k)&&env.isPlaying())buffer=.135};env.klisten(key);buttons(env,[[' ','↑ Jump']],key);cv.onpointerdown=e=>{e.preventDefault();key(' ');cv.focus({preventScroll:true})};
 const v=()=>count*25+gems*15;
 function draw(dt=0){
  const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#112342');sky.addColorStop(.62,'#416887');sky.addColorStop(1,'#d48f7f');c.fillStyle=sky;c.fillRect(0,0,W,H);
  const sun=c.createRadialGradient(575,92,10,575,92,87);sun.addColorStop(0,'#ffd5a3a8');sun.addColorStop(1,'#ffd5a300');circle(c,575,92,86,sun);circle(c,575,92,34,'#f6c6a2');
  for(let layer=0;layer<3;layer++){let step=[135,83,49][layer],scroll=distance*[.12,.26,.48][layer],base=ground-[22,12,0][layer],colors=['#30516c','#27465e','#1a3447'];const start=Math.floor(scroll/step)-1;for(let i=start;i<start+Math.ceil(W/step)+3;i++){let xx=i*step-scroll,hh=33+((i*i*17+layer*59)%87+87)%87;poly(c,[[xx,base],[xx,base-hh],[xx+step*.55,base-hh-14],[xx+step*.84,base-hh],[xx+step*.84,base]],colors[layer]);if(layer===2)for(let j=18;j<hh-7;j+=15){rounded(c,xx+10,base-j,5,3,1,'#a7c3d33b');rounded(c,xx+23,base-j,5,3,1,'#a7c3d322')}}}
  const road=c.createLinearGradient(0,ground,0,H);road.addColorStop(0,'#243b4b');road.addColorStop(1,'#111f35');c.fillStyle=road;c.fillRect(0,ground,W,H-ground);line(c,0,ground,W,ground,'#b9e5ff',2);
  for(let i=-1;i<17;i++){let xx=i*52-distance%52;line(c,xx,ground+27,xx+29,ground+27,'#7194aa88',3);line(c,xx,ground+56,xx+15,ground+48,'#5b7f9b44',1)}
  for(const a of haz){let ax=x+a.at-distance;if(ax<-70||ax>W+70)continue;const top=ground-a.height;rounded(c,ax-a.width/2-3,ground-3,a.width+6,5,2,'#07152199');poly(c,[[ax-a.width/2,ground],[ax-a.width/2,top+7],[ax-a.width/2+7,top],[ax+a.width/2,top],[ax+a.width/2,ground]],'#d86f76','#f3b4aa',1.5);poly(c,[[ax-a.width/2,top+7],[ax-a.width/2+7,top],[ax+a.width/2,top],[ax+a.width/2-7,top+7]],'#ffbfa9');for(let j=0;j<2;j++)line(c,ax-a.width/2+5+j*10,ground-5,ax+a.width/2-8+j*0,top+10,'#8c3d52',2);
   if(a.gem&&!a.got){let gy=ground-a.height-25+Math.sin(time*5+a.at)*2;circle(c,ax,gy,13,'#f5dc9b44');poly(c,[[ax,gy-9],[ax+7,gy],[ax,gy+9],[ax-7,gy]],'#ffe5a3','#fff5d3');}}
  c.globalAlpha=.35;rounded(c,x-17,ground+2,34,4,3,'#050a16');c.globalAlpha=1;
  c.save();c.translate(x,y);c.rotate(rotation);rounded(c,-15,-15,30,30,5,palette?.dark||'#10273f');rounded(c,-13,-13,26,26,4,palette?.body||'#65bdeb');rounded(c,-10,-10,20,7,3,palette?.light||'#b7e9ff');rounded(c,-8,0,16,9,2,palette?.trim||'#2f688f');rounded(c,2,-4,7,5,2,palette?.light||'#e4f9ff');c.restore();particles(c,fx,dt);
  const next=haz.find(a=>!a.passed);hud([count+'/'+total,gems,speed.toFixed(0)+' px/s',next?Math.max(0,(next.at-distance)/speed).toFixed(1)+'s':'Finish']);env.progress?.(count);
 }
 function step(dt){
  time+=dt;speed=Math.min(330+fast,190+difficulty*19+count*3.3+fast);distance+=speed*dt;
  if(buffer>0&&grounded){buffer=0;grounded=false;vy=-390;burst(fx,x-8,ground-4,'#a8d9f0',7,55)}else buffer=Math.max(0,buffer-dt);
  if(!grounded){vy+=950*dt;y+=vy*dt;rotation+=dt*7.7;if(y>=ground-14){y=ground-14;vy=0;grounded=true;rotation=0;burst(fx,x-6,ground-3,'#a9bace',5,43)}}
  for(const a of haz){let ax=x+a.at-distance;let gy=ground-a.height-25+Math.sin(time*5+a.at)*2;if(a.gem&&!a.got&&Math.hypot(ax-x,gy-y)<23){a.got=true;gems++;env.score(v());burst(fx,ax,gy,'#ffe5a3',9)}
   if(!a.passed&&Math.abs(ax-x)<a.width/2+10&&y+10>ground-a.height+3){draw(dt);return env.finish(v(),false,'Obstacle hit · '+count+'/'+total+' hazards · '+gems+' prisms',count)}
   if(!a.passed&&ax+a.width/2<x-13){a.passed=true;count++;env.score(v());}
  }
  draw(dt);if(count>=total){const win=variant!=='prism'||gems>=8;return env.finish(v(),win,win?'Course completed · '+gems+' prisms collected':'Course finished, but '+gems+'/8 prisms collected.',count);}
 }
 ready(env,cv,draw,step);
}
function asteroids(env){
 const {r,difficulty,stage}=env,variant=env.variant||'classic',palette=window.OrbitProgress?.palette(),sectors=variant==='deep'?5:variant==='salvage'?2:3,maxHull=variant==='iron'?1:variant==='deep'?4:3,W=720,H=400,{cv,c}=makeCanvas(env,W,H),hud=HUD(env,['Sector','Hull','Asteroids','Speed']);
 stage.classList.add('ma-asteroids-stage');env.msg('← → rotate · ↑ thrust · ↓ brake · Space fire · wrap around the edges.');
 const tau=Math.PI*2,player={x:W/2,y:H/2,vx:0,vy:0,a:-Math.PI/2},stars=Array.from({length:150},(_,i)=>({x:(i*113.731)%W,y:(i*i*37.619)%H,s:.4+(i*7%13)/11,bright:.12+(i*31%80)/100})),fx=[],shots=[];
 let rocks=[],sector=1,hull=maxHull,points=0,kills=0,t=0,cooldown=0,invuln=2,gap=0;
 const wrap=o=>{o.x=(o.x%W+W)%W;o.y=(o.y%H+H)%H},delta=(a,b,span)=>((a-b+span/2)%span+span)%span-span/2,dist=(a,b)=>Math.hypot(delta(a.x,b.x,W),delta(a.y,b.y,H));
 function rock(x,y,size,vx,vy){let count=8+Math.floor(r()*4);return {x,y,size,vx,vy,a:r()*tau,rot:(r()-.5)*1.1,shape:Array.from({length:count},(_,i)=>[i*tau/count,.78+r()*.22]),pits:Array.from({length:4},()=>[r()*tau,.2+r()*.4,.1+r()*.13]),tone:r()}}
 function wave(){rocks=[];shots.length=0;const n=3+difficulty+sector+(variant==='salvage'?3:0);for(let i=0;i<n;i++){let a=i*tau/n+r()*.6;const x=player.x+Math.cos(a)*(W*.35),y=player.y+Math.sin(a)*(H*.37),v=30+r()*20+sector*10+difficulty*4;let o=rock(x,y,23+r()*12,Math.cos(a+1.7)*v,Math.sin(a+1.7)*v);wrap(o);rocks.push(o)}}
 wave();env.klisten(()=>{});buttons(env,[['arrowleft','↶ Turn left'],['arrowright','↷ Turn right'],['arrowup','↑ Thrust'],['arrowdown','↓ Brake'],[' ','Fire']]);
 function atEdges(o,r,fn){for(let xx of [-W,0,W])for(let yy of [-H,0,H]){let x=o.x+xx,y=o.y+yy;if(x+r>=0&&x-r<=W&&y+r>=0&&y-r<=H)fn(x,y)}}
 function drawRock(a,x,y){c.save();c.translate(x,y);c.rotate(a.a);let pts=a.shape.map(([q,m])=>[Math.cos(q)*m*a.size,Math.sin(q)*m*a.size]);
  let grad=c.createLinearGradient(-a.size,-a.size,a.size*.8,a.size);grad.addColorStop(0,a.tone>.5?'#c6b8a6':'#aebaca');grad.addColorStop(.38,a.tone>.5?'#867c73':'#8493a5');grad.addColorStop(1,'#35424e');poly(c,pts,grad,'#c0c7ca',.85);
  c.save();c.clip();for(const [q,rr,s] of a.pits){let px=Math.cos(q)*rr*a.size,py=Math.sin(q)*rr*a.size,rad=s*a.size;circle(c,px,py,rad,'#30394366');circle(c,px+rad*.16,py+rad*.16,rad*.63,'#1d263855');line(c,px-rad*.55,py+rad*.55,px+rad*.35,py+rad*.82,'#d3c7b966',1)}
  for(let i=0;i<pts.length;i+=2)line(c,pts[i][0]*.4,pts[i][1]*.4,pts[i][0]*.99,pts[i][1]*.99,'#e4e5e51e');c.restore();c.restore();}
 function drawShip(x,y){c.save();c.translate(x,y);c.rotate(player.a);let boost=env.isPlaying()&&env.up();
  if(boost){const f=9+Math.sin(t*44)*3;poly(c,[[-9,-4],[-17-f,0],[-9,4]],'#ec9e63');poly(c,[[-10,-2],[-15-f*.5,0],[-10,2]],'#e0f8ff');}
  poly(c,[[16,0],[-11,-12],[-6,-4],[-13,-5],[-13,5],[-6,4],[-11,12]],palette?.body||'#adcbe3',palette?.light||'#e2f6ff',1);poly(c,[[14,0],[-7,-5],[-4,0],[-7,5]],palette?.dark||'#4f8db0');poly(c,[[7,0],[-2,-3],[-2,3]],palette?.light||'#b9f4ff');c.restore();if(invuln>0){c.strokeStyle='#a2f3ff99';c.lineWidth=1.6;c.beginPath();c.arc(x,y,21,0,tau);c.stroke()}}
 function draw(dt=0){
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0b1228');g.addColorStop(.55,'#101a34');g.addColorStop(1,'#060d1a');c.fillStyle=g;c.fillRect(0,0,W,H);
  let neb=c.createRadialGradient(W*.74,H*.36,4,W*.74,H*.36,W*.43);neb.addColorStop(0,'#6679bf32');neb.addColorStop(.5,'#855ba21b');neb.addColorStop(1,'#0a112700');c.fillStyle=neb;c.fillRect(0,0,W,H);
  for(const s of stars){c.globalAlpha=s.bright*(.84+.16*Math.sin(t*.8+s.x));circle(c,(s.x+W-player.vx*.018)%W,(s.y+H-player.vy*.018)%H,s.s,'#dbe6ff')}c.globalAlpha=1;
  for(const a of rocks)atEdges(a,a.size+2,(x,y)=>drawRock(a,x,y));
  for(const s of shots)atEdges(s,10,(x,y)=>{line(c,x-s.vx*.022,y-s.vy*.022,x,y,'#59d3ff',3.5);circle(c,x,y,2.5,'#e6fbff')});
  particles(c,fx,dt);if(hull>0)atEdges(player,24,drawShip);
  if(gap>0){rounded(c,W/2-123,H/2-37,246,74,9,'#07182ad9');text(c,'SECTOR '+(sector-1)+' CLEARED',W/2,H/2-6,'#b9f3ff',16,'center');text(c,'Next field in '+Math.max(1,Math.ceil(gap))+'s',W/2,H/2+17,'#acbcd7',13,'center')}
  hud([sector+'/'+sectors,hull+'/'+maxHull,rocks.length,Math.hypot(player.vx,player.vy).toFixed(0)]);env.progress?.(kills);
 }
 function step(dt){
  t+=dt;invuln=Math.max(0,invuln-dt);cooldown=Math.max(0,cooldown-dt);player.a+=(env.right()-env.left())*3.7*dt;
  if(env.up()){player.vx+=Math.cos(player.a)*245*dt;player.vy+=Math.sin(player.a)*245*dt;if(Math.random()<dt*23)fx.push({x:player.x-Math.cos(player.a)*12,y:player.y-Math.sin(player.a)*12,vx:player.vx-Math.cos(player.a)*70,vy:player.vy-Math.sin(player.a)*70,life:.28,r:2,col:'#ffc988'})}
  const damping=Math.pow(env.down()?.055:.81,dt);player.vx*=damping;player.vy*=damping;let speed=Math.hypot(player.vx,player.vy);if(speed>350){player.vx*=350/speed;player.vy*=350/speed}player.x+=player.vx*dt;player.y+=player.vy*dt;wrap(player);
  if(env.keys.has(' ')&&cooldown<=0&&gap<=0){cooldown=.16;let s={x:player.x+Math.cos(player.a)*17,y:player.y+Math.sin(player.a)*17,vx:Math.cos(player.a)*495+player.vx*.45,vy:Math.sin(player.a)*495+player.vy*.45,age:0};wrap(s);shots.push(s)}
  if(gap>0){gap-=dt;if(gap<=0){wave();invuln=2.5}draw(dt);return}
  for(const a of rocks){a.x+=a.vx*dt;a.y+=a.vy*dt;a.a+=a.rot*dt;wrap(a)}
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.age+=dt;if(s.age>1.45){shots.splice(i,1);continue}const steps=Math.max(1,Math.ceil(Math.hypot(s.vx,s.vy)*dt/7));let hit=null;for(let j=0;j<steps;j++){s.x+=s.vx*dt/steps;s.y+=s.vy*dt/steps;wrap(s);hit=rocks.find(a=>dist(s,a)<a.size*.89);if(hit)break}
   if(hit){shots.splice(i,1);rocks.splice(rocks.indexOf(hit),1);kills++;points+=hit.size>=21?25:50;env.score(points);burst(fx,hit.x,hit.y,'#dcc5aa',14,110);if(hit.size>=21)for(let j of [-1,1]){let a=Math.atan2(hit.vy,hit.vx)+j*1.1,part=rock(hit.x+Math.cos(a)*7,hit.y+Math.sin(a)*7,hit.size*.52,Math.cos(a)*(85+sector*16),Math.sin(a)*(85+sector*16));wrap(part);rocks.push(part)}}
  }
  if(invuln<=0&&rocks.some(a=>dist(player,a)<a.size*.87+9)){hull--;burst(fx,player.x,player.y,'#a4d9ff',25,160);if(!hull){draw(dt);return env.finish(points,false,'Ship lost · sector '+sector+'/'+sectors+' · '+kills+' rocks destroyed',kills)}
   const candidates=[{x:W/2,y:H/2},{x:W/4,y:H/4},{x:W*.75,y:H*.25},{x:W*.25,y:H*.75},{x:W*.75,y:H*.75}];const safe=candidates.sort((a,b)=>Math.min(...rocks.map(o=>dist(b,o)))-Math.min(...rocks.map(o=>dist(a,o))))[0];Object.assign(player,safe,{vx:0,vy:0});invuln=2.8;
  }
  if(!rocks.length){if(sector>=sectors){draw(dt);return env.finish(points,true,'All '+sectors+' fields clear · '+hull+' hull remaining',kills)}sector++;gap=2;invuln=4;shots.length=0}
  draw(dt);
 }
 ready(env,cv,draw,step);
}
window.OrbitArcadeUpgrade={meta,profile,record,refresh,launch(id,env){({snake,runner,asteroids}[id])(env)}};
})();
