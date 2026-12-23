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

// XP is earned only through game-specific events; no floating notifications.
function updateBtns(){}
window.addEventListener('nexus:xp',e=>{if(e.detail?.leveledUp)SFX.play('levelUp')});
})();
