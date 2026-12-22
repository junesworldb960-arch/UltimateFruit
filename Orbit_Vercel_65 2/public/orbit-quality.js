(()=>{
'use strict';
if(window.OrbitSFX)return;
const MUTE_KEY='orbit.sfx.muted.v1';
let ctx=null,muted=false;
try{muted=window.OrbitStorage.getItem(MUTE_KEY)==='1'}catch{}

function ensureAudio(){
 if(muted)return null;
 if(!ctx){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return null;
  try{ctx=new AC()}catch{return null}
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 return ctx;
}
function tone(freq,dur=0.09,type='sine',vol=0.08,slideTo=0,delay=0){
 const c=ensureAudio();if(!c)return;
 try{
  const t=c.currentTime+delay;
  const o=c.createOscillator(),g=c.createGain();
  o.type=type;
  o.frequency.setValueAtTime(freq,t);
  if(slideTo>0)o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(vol,t+0.01);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g).connect(c.destination);
  o.start(t);o.stop(t+dur+0.02);
 }catch{}
}
const SFX={
 get muted(){return muted},
 setMuted(v){muted=!!v;try{window.OrbitStorage.setItem(MUTE_KEY,muted?'1':'0')}catch{};updateBtns()},
 toggle(){SFX.setMuted(!muted);if(!muted)SFX.play('click');return muted},
 play(kind='click'){
  if(muted)return;
  switch(kind){
   case 'click': tone(520,0.045,'triangle',0.05,680); break;
   case 'hit': tone(240,0.055,'square',0.045,140); break;
   case 'bounce': tone(340,0.06,'triangle',0.06,500); break;
   case 'pop': tone(440,0.07,'sine',0.07,780); break;
   case 'score': tone(587,0.09,'triangle',0.075,880); break;
   case 'coin': tone(988,0.07,'sine',0.065,1319); tone(1319,0.11,'sine',0.06,1568,0.055); break;
   case 'explosion': tone(140,0.24,'sawtooth',0.075,38); tone(95,0.28,'triangle',0.07,28,0.02); break;
   case 'lose': tone(300,0.16,'sawtooth',0.055,140); tone(190,0.22,'triangle',0.055,92,0.12); break;
   case 'win':
    tone(523,0.11,'triangle',0.07,0,0);
    tone(659,0.11,'triangle',0.07,0,0.09);
    tone(784,0.13,'triangle',0.08,0,0.18);
    tone(1047,0.26,'triangle',0.09,0,0.28);
    break;
   case 'levelUp':
    tone(440,0.1,'triangle',0.075,0,0);
    tone(554,0.1,'triangle',0.075,0,0.08);
    tone(659,0.1,'triangle',0.08,0,0.16);
    tone(880,0.32,'sine',0.09,1047,0.24);
    break;
   default: tone(480,0.05,'sine',0.05);
  }
 }
};
window.OrbitSFX=SFX;

// XP toast notification
let toastHost=null;
function showToast(text,gold=false){
 if(!document.body)return;
 if(!toastHost){
  toastHost=document.createElement('div');
  toastHost.id='orbitToastHost';
  toastHost.style.cssText='position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99995;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;font:700 12.5px/1.2 system-ui,-apple-system,sans-serif';
  document.body.append(toastHost);
 }
 const t=document.createElement('div');
 t.textContent=text;
 t.style.cssText=`padding:8px 14px;border-radius:999px;background:${gold?'linear-gradient(135deg,#ffd166,#ff9f43)':'rgba(12,22,40,.92)'};color:${gold?'#0c1220':'#7ef2c8'};border:1px solid ${gold?'#ffe599':'rgba(126,242,200,.5)'};box-shadow:0 8px 24px rgba(0,0,0,.45);backdrop-filter:blur(8px);opacity:0;transform:translateY(-8px);transition:opacity .2s,transform .2s`;
 toastHost.append(t);
 requestAnimationFrame(()=>{t.style.opacity='1';t.style.transform='translateY(0)'});
 setTimeout(()=>{t.style.opacity='0';t.style.transform='translateY(-8px)';setTimeout(()=>t.remove(),240)},gold?3000:1800);
}
window.addEventListener('nexus:xp',e=>{
 const d=e.detail||{};
 if(d.leveledUp){SFX.play('levelUp');showToast(`LEVEL UP! Lv ${d.level} · +${d.gained} XP`,true)}
 else if(d.gained>=10){showToast(`+${d.gained} XP${d.label?' · '+d.label:''}`,false)}
});

// Add compact Sound + Fullscreen buttons into the floating Nexus SSO dock if present
let muteBtn=null,fsBtn=null;
function updateBtns(){
 if(muteBtn){muteBtn.textContent=muted?'🔇':'🔊';muteBtn.title=muted?'Unmute game audio (M)':'Mute game audio (M)';}
}
function attachDockControls(){
 const dock=document.getElementById('nxSsoDock');
 if(!dock||muteBtn)return;
 muteBtn=document.createElement('button');muteBtn.type='button';muteBtn.className='nx-dock-btn';muteBtn.style.padding='0 9px';
 muteBtn.onclick=()=>SFX.toggle();
 fsBtn=document.createElement('button');fsBtn.type='button';fsBtn.className='nx-dock-btn';fsBtn.style.padding='0 9px';fsBtn.textContent='⛶';fsBtn.title='Toggle fullscreen';
 fsBtn.onclick=()=>{
  try{
   if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();
   else document.exitFullscreen?.();
  }catch{}
 };
 dock.prepend(muteBtn,fsBtn);
 updateBtns();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(attachDockControls,40),{once:true});
else setTimeout(attachDockControls,40);

// Prevent accidental page scrolling on Arrow keys when interacting with a game canvas
addEventListener('keydown',e=>{
 const t=e.target;
 if(t&&(t.matches?.('input,textarea,select')||t.isContentEditable))return;
 if((e.key==='m'||e.key==='M')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&document.querySelector('canvas')){
  if(!document.querySelector('#nxAccountDialog[open]')){SFX.toggle();return}
 }
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&document.querySelector('canvas')){
  if(!document.querySelector('#nxAccountDialog[open]'))e.preventDefault();
 }
},{passive:false});

// Award small daily/session XP on first real interaction in a sub-app
let awardedSession=false;
function giveSessionXP(){
 if(awardedSession||!window.NexusAccount?.awardXP)return;
 const p=location.pathname;
 if(!/\/apps\//i.test(p)&&!/arena\.html/i.test(p))return;
 awardedSession=true;
 const appMatch=p.match(/\/apps\/([^\/]+)/i);
 const label=appMatch?appMatch[1].replace(/^\w/,c=>c.toUpperCase()):'Arena';
 window.NexusAccount.awardXP(15,label);
}
addEventListener('pointerdown',giveSessionXP,{once:true,passive:true});
})();
