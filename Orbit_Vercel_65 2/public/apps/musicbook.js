(()=>{
'use strict';
const root=document.querySelector('[data-musicbook]');if(!root)return
const $=id=>root.querySelector('#mb'+id),el=(tag,text='',cls='')=>{let e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
const base=[
 ['wish','We Wish You a Merry Christmas','Christmas',126,'D4 G4 G4 A4 G4 F#4 E4:2 E4 E4 A4 A4 B4 A4 G4 F#4:2 D4 D4 B4 B4 C5 B4 A4 G4 E4:2 D4 D4 E4 A4 F#4 G4:3 D4 G4 G4 G4 F#4:2 F#4 G4 F#4 E4 D4:2 A4 B4 A4 G4 D5:2 D4 D4 E4 A4 F#4 G4:3'],
 ['jingle','Jingle Bells','Christmas',122,'G4 E4 D4 C4 G4:3 G4 G4 E4 D4 C4 A4:3 A4 F4 E4 D4 B4:3 B4 G4 G4 F4 D4 E4:3 G4 E4 D4 C4 G4:3 G4 G4 E4 D4 C4 A4:3 A4 F4 E4 D4 G4 G4 G4 G4 A4 G4 F4 D4 C4:2 G4:2 E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4 D4 E4:3 F4 F4 F4 F4 F4 E4 E4 E4 E4 D4 D4 E4 D4:2 G4:2 E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4 D4 E4:3 F4 F4 F4 F4 F4 E4 E4 E4 G4 G4 F4 D4 C4:3'],
 ['silent','Silent Night','Christmas',100,'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:3'],
 ['deck','Deck the Halls','Christmas',135,'G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 D4:1.5 E4:.5 F4 D4 E4:1.5 F4:.5 G4 D4 E4:.5 F#4:.5 G4 A4 B4 C5:2 B4 A4 G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4 D4 C4:2'],
 ['joy','Joy to the World','Christmas',112,'C5:1.5 B4:.5 A4:1.5 G4:.5 F4:1.5 E4:.5 D4:1.5 C4:.5 G4 A4 A4 B4 B4 C5:2 C5 C5 B4 A4 G4:1.5 G4:.5 F4 E4 C5 C5 B4 A4 G4:1.5 G4:.5 F4 E4 E4 E4 E4 E4:.5 F4:.5 G4:2 F4:.5 E4:.5 D4 D4 D4 D4:.5 E4:.5 F4:2 E4:.5 D4:.5 C4 C5 A4 G4 F4 E4 F4 E4 D4 C4:3'],
 ['noel','The First Noel','Christmas',100,'E4:.5 D4:.5 C4 D4 E4 F4 G4:2 A4:.5 B4:.5 C5 B4 A4 G4:2 A4:.5 B4:.5 C5 B4 A4 G4 A4 B4 C5 G4 F4 E4:2 E4:.5 D4:.5 C4 D4 E4 F4 G4:2 A4:.5 B4:.5 C5 B4 A4 G4:2 A4:.5 B4:.5 C5 B4 A4 G4 A4 B4 C5 G4 F4 E4:2 E4:.5 D4:.5 C4:2 E4 F4 G4:2 C5 B4 A4:2 A4 G4 F4 E4 F4 E4 D4 C4:3'],
 ['tree','O Christmas Tree','Christmas',108,'G3 C4 C4:.5 C4:.5 D4 E4 E4:.5 E4:.5 E4 D4 E4 F4 B3 D4 C4:2 G3 C4 C4:.5 C4:.5 D4 E4 E4:.5 E4:.5 E4 D4 E4 F4 B3 D4 C4:2 G4 G4 E4 A4 G4 G4 F4 F4 F4 D4 G4 F4 F4 E4 G3 C4 C4:.5 C4:.5 D4 E4 E4:.5 E4:.5 E4 D4 E4 F4 B3 D4 C4:3'],
 ['king','Good King Wenceslas','Christmas',116,'G4 G4 G4 A4 G4 G4 D4:2 E4 D4 E4 F#4 G4 G4 G4:2 G4 G4 G4 A4 G4 G4 D4:2 E4 D4 E4 F#4 G4 G4 G4:2 D5 C5 B4 A4 B4 A4 G4:2 E4 D4 E4 F#4 G4 G4 G4:2 D4 D4 E4 F#4 G4 G4 A4:2 D5 C5 B4 A4 G4 C5 G4:3'],
 ['auld','Auld Lang Syne','Traditional',103,'G3 C4:1.5 C4:.5 C4 E4 D4:1.5 C4:.5 D4 E4 C4:1.5 C4:.5 E4 G4 A4:2 A4 G4:1.5 E4:.5 E4 C4 D4:1.5 C4:.5 D4 E4 C4:1.5 A3:.5 A3 G3 C4:2 A4 G4:1.5 E4:.5 E4 C4 D4:1.5 C4:.5 D4 A4 G4:1.5 E4:.5 E4 G4 A4:2 A4 G4:1.5 E4:.5 E4 C4 D4:1.5 C4:.5 D4 E4 C4:1.5 A3:.5 A3 G3 C4:3'],
 ['twinkle','Twinkle, Twinkle, Little Star','Piano',105,'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2'],
 ['ode','Ode to Joy — Theme','Piano',112,'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2 D4 D4 E4 C4 D4 E4:.5 F4:.5 E4 C4 D4 E4:.5 F4:.5 E4 D4 C4 D4 G3:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2'],
 ['round','Frère Jacques','Piano',112,'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2'],
 ['lumen','Winter Lanterns','Original',86,'C4+E4+G4:2 A4 G4 E4+G4:2 D4 C4 F4+A4:2 G4 E4 D4+F4:2 C4 G3 C4+E4+G4:2 G4 C5 B4 A4 G4+E4:2 F4 E4 D4+F#4:2 A3 D4 G3+B3+D4:2 D4 B3 C4+E4+G4:4']
].map(([id,title,group,bpm,notes])=>({id,title,group,bpm,notes}))
const saveKey='orbit.musicbook.v2'
let saved={songs:[],favorite:'wish',repeats:1,volume:65}
try{const o=JSON.parse(OrbitStorage.getItem(saveKey)||'{}');saved={...saved,...o};if(!Array.isArray(saved.songs))saved.songs=[]}catch{}
const pitchNames=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
function midi(note){const m=/^([A-G])([#b]?)([0-8])$/.exec(note);if(!m)throw Error('Invalid note '+note+' (use C4, F#4 or Bb4).');let n=12*(+m[3]+1)+[0,2,4,5,7,9,11]['CDEFGAB'.indexOf(m[1])]+(m[2]==='#'?1:m[2]==='b'?-1:0);if(n<21||n>108)throw Error('Note outside piano range: '+note);return n}
function parse(notes){
 const tokens=String(notes).trim().split(/[\s,|]+/).filter(Boolean)
 if(!tokens.length||tokens.length>4000)throw Error('Enter between 1 and 4,000 note groups.')
 return tokens.map((token,i)=>{let [names,b='1',...rest]=token.split(':');let beats=Number(b);if(rest.length||!Number.isFinite(beats)||beats<.125||beats>16)throw Error('Invalid duration at note '+(i+1));let ns=names==='-'?[]:names.split('+').map(midi);if(ns.length>8)throw Error('Use at most eight notes per chord.');return {ns,beats}})
}
function checkedSong(o,i=0){if(!o||typeof o.title!=='string'||!o.title.trim()||!Number.isFinite(+o.bpm)||+o.bpm<40||+o.bpm>240||typeof o.notes!=='string')throw Error('Invalid song entry '+(i+1))
 parse(o.notes);return {id:'custom-'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)),title:o.title.trim().slice(0,120),group:'My songs',bpm:+o.bpm,notes:o.notes.trim()}}
saved.repeats=Math.max(1,Math.min(4,Math.floor(Number(saved.repeats)||1)));saved.volume=Math.max(0,Math.min(100,Number.isFinite(+saved.volume)?+saved.volume:65));const initialFavorite=saved.favorite;
saved.songs=saved.songs.filter(o=>{try{checkedSong(o);return typeof o.id==='string'&&o.id.startsWith('custom-')}catch{return false}}).slice(0,150)
function persist(){try{OrbitStorage.setItem(saveKey,JSON.stringify(saved));return true}catch{$('Status').textContent='Browser storage is full. Export your songs before closing.';return false}}
root.innerHTML=`
<div class="mb-head"><div><strong id="mbTitle">Songbook</strong><small id="mbInfo"></small></div><label>Library <select id="mbGroup"><option value="All">All songs</option><option>Christmas</option><option>Piano</option><option>Traditional</option><option>Original</option><option>My songs</option><option>Audio files</option></select></label></div>
<select id="mbSelect" aria-label="Song title"></select>
<div class="mb-progress"><input id="mbSeek" aria-label="Playback position" type="range" min="0" max="1000" value="0"><span id="mbTime">0:00 / 0:00</span></div>
<div class="mb-controls"><button id="mbPlay" class="mb-primary">▶ Play full song</button><button id="mbStop">■ Stop</button><button id="mbLoop">Repeat ×1</button><label>Tempo <input type="number" id="mbTempo" min="40" max="240" value="120"></label><label>Volume <input type="range" id="mbVolume" min="0" max="100" value="65"></label></div>
<audio controls preload="metadata" id="mbAudio" hidden></audio>
<div id="mbStatus" role="status"></div>
<div class="mb-pianohead"><strong>Play the piano</strong><div><button id="mbDown" aria-label="Lower octave">−</button><span id="mbOctave"></span><button id="mbUp" aria-label="Higher octave">+</button><button id="mbRecord">Record notes</button></div></div>
<div id="mbKeyboard" class="mb-keyboard"></div><small>Use A W S E D F T G Y H U J K, or tap keys. Change octave with − and +.</small>
<details id="mbEditor"><summary>Add or edit your songs</summary>
<label>Title <input id="mbName" maxlength="120" placeholder="Your song title"></label><label>Tempo (BPM) <input type="number" id="mbEditTempo" min="40" max="240" value="110"></label>
<textarea id="mbNotes" rows="4" placeholder="C4 D4 E4 G4:2 C4+E4+G4:4 -:1" aria-label="Song notes"></textarea>
<small>Use notes such as C4, F#4 and Bb3. Add :2 for two beats, + for chords, or - for a rest.</small>
<div class="mb-controls"><button id="mbSave" class="mb-primary">Save song</button><button id="mbEdit">Edit selected</button><button id="mbDelete">Delete selected custom song</button><button id="mbExport">Export my songs</button><label class="mb-file">Import songs <input id="mbImport" type="file" accept=".json,application/json"></label></div></details>
<details><summary>Add full audio tracks</summary><p>Choose audio you have permission to use. Files stay in this browser under your selected profile.</p><input type="file" id="mbUpload" accept="audio/*" multiple><button id="mbRemoveAudio">Remove selected audio</button></details>`
let songs=[],files=[],song=null,events=[],duration=0,offset=0,playing=false,started=0,seekIndex=0,timer=null,ac=null,master=null,activeVoices=new Set(),oct=4,recording=false,editId=null,objectUrl='',audio=$('Audio')
const fmt=v=>{let n=Math.max(0,Math.floor(v));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function voice(n,t,len,vel=.19){
 const f=440*Math.pow(2,(n-69)/12);if(!ac||window.OrbitSFX?.muted)return
 const g=ac.createGain();g.connect(master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel,t+.008);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vel*.32),t+Math.min(.18,len*.6));g.gain.exponentialRampToValueAtTime(.0001,t+len+.12)
 const os=[]
 for(const [mul,amp] of [[1,1],[2,.27],[3,.11]]){const o=ac.createOscillator(),v=ac.createGain();o.type='sine';o.frequency.value=f*mul;v.gain.value=amp;o.connect(v).connect(g);o.start(t);o.stop(t+len+.15);os.push(o)}
 const v={os,g};activeVoices.add(v);os[0].onended=()=>{activeVoices.delete(v);g.disconnect()}
}
async function sound(){if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=+$('Volume').value/100;master.connect(ac.destination)}if(ac.state==='suspended')await ac.resume()}
function silence(){for(const v of activeVoices){for(const o of v.os)try{o.stop()}catch{}try{v.g.disconnect()}catch{}}activeVoices.clear()}
function position(){return playing&&ac?Math.min(duration,offset+Math.max(0,ac.currentTime-started)):offset}
function refreshTime(){
 const elapsed=position();$('Seek').value=duration?Math.round(elapsed/duration*1000):0;$('Time').textContent=fmt(elapsed)+' / '+fmt(duration)
}
function schedule(){
 const now=position();while(seekIndex<events.length&&events[seekIndex].at<=now+.25){let e=events[seekIndex++];if(e.at+e.len>now){const t=Math.max(ac.currentTime+.007,started+e.at-offset);for(const n of e.ns)voice(n,t,Math.max(.12,e.len-Math.max(0,now-e.at)),.18/Math.sqrt(Math.max(1,e.ns.length)));}}
 let pos=Math.min(seekIndex-1,events.length-1);while(pos>=0&&events[pos].at>now)pos--;const active=events[pos];const e=active&&now<active.at+active.len?active:null
 root.querySelectorAll('.mb-key').forEach(b=>b.classList.toggle('mb-sounding',!!e?.ns.includes(+b.dataset.note)))
 refreshTime()
 if(now>=duration){stop(true);$('Status').textContent='Finished '+song.title}
}
function stop(done=false){
 playing=false;clearInterval(timer);silence();offset=done?duration:0
 root.querySelectorAll('.mb-key').forEach(k=>k.classList.remove('mb-sounding'))
 $('Play').textContent='▶ Play full song';refreshTime()
}
function build(){
 stop();events=[];duration=0;if(!song||song.group==='Audio files')return
 try{const seq=parse(song.notes),beat=60/Math.max(40,Math.min(240,+$('Tempo').value||song.bpm))
 for(let r=0;r<(+saved.repeats||1);r++)for(let e of seq){events.push({ns:e.ns,at:duration,len:e.beats*beat*.88});duration+=e.beats*beat}
 refreshTime()
 }catch(e){$('Status').textContent=e.message}
}
async function play(){
 if(!song||song.group==='Audio files')return
 if(playing){offset=position();playing=false;clearInterval(timer);silence();$('Play').textContent='▶ Resume';refreshTime();return}
 try{await sound();if(offset>=duration)offset=0;seekIndex=events.findIndex(e=>e.at+e.len>offset);if(seekIndex<0)seekIndex=0;started=ac.currentTime+.025;playing=true;$('Play').textContent='❚❚ Pause';$('Status').textContent='Playing '+song.title;timer=setInterval(schedule,50);schedule()}catch(e){$('Status').textContent='Audio unavailable. Tap Play again.'}
}
function select(id){
 stop();audio.pause();if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=''}
 song=songs.find(o=>o.id===id)||songs[0];if(!song){$('Title').textContent='No songs in this library';$('Info').textContent='';$('Play').disabled=true;return}
 $('Select').value=song.id;$('Title').textContent=song.title;$('Info').textContent=song.group==='Audio files'?'Your complete audio track':song.group+' · '+parse(song.notes).length+' note groups';$('Tempo').value=song.bpm||110
 const isAudio=song.group==='Audio files';audio.hidden=!isAudio;$('Seek').disabled=$('Play').disabled=$('Tempo').disabled=$('Loop').disabled=isAudio
 $('Delete').disabled=$('Edit').disabled=song.group!=='My songs';$('RemoveAudio').disabled=!isAudio
 if(isAudio){objectUrl=URL.createObjectURL(song.blob);audio.src=objectUrl;audio.volume=+$('Volume').value/100;$('Time').textContent='Use player controls';$('Status').textContent='Press play in the audio player.'}
 else{audio.removeAttribute('src');audio.load();build();$('Status').textContent='Ready'}
 saved.favorite=song.id;persist()
}
function list(target=saved.favorite,group=$('Group').value){
 const groupName=group;const all=[...base,...saved.songs,...files];songs=groupName==='All'?all:all.filter(o=>o.group===groupName)
 $('Select').replaceChildren();for(const o of songs)$('Select').add(new Option(o.title,o.id))
 if(!songs.length){song=null;stop();audio.pause();if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=''}audio.removeAttribute('src');audio.load();audio.hidden=true;$('Delete').disabled=$('Edit').disabled=$('RemoveAudio').disabled=$('Seek').disabled=$('Tempo').disabled=$('Loop').disabled=true;$('Title').textContent='No songs here yet';$('Info').textContent='';$('Play').disabled=true;return}
 select(songs.some(o=>o.id===target)?target:songs[0].id)
}
function piano(){
 $('Octave').textContent='C'+oct;$('Keyboard').replaceChildren()
 const notes=[0,2,4,5,7,9,11,12],blacks=[1,3,6,8,10],keynames='awsedftgyhujk',start=12*(oct+1)
 function key(n,x,black){
  const b=el('button',pitchNames[n%12]+(Math.floor(n/12)-1),'mb-key'+(black?' mb-black':''));b.type='button';b.dataset.note=n;b.style.left=x+'%';b.title=b.textContent;b.setAttribute('aria-label','Play '+b.textContent)
  b.onpointerdown=e=>{e.preventDefault();manual(n,b)};b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();manual(n,b)}}
  $('Keyboard').append(b)
 }
 notes.forEach((n,i)=>key(start+n,i*12.5,false));blacks.forEach((n,i)=>key(start+n,([1,2,4,5,6][i]-.28)*12.5,true))
}
async function manual(n,b){try{await sound();voice(n,ac.currentTime+.008,.45,.2);b?.classList.add('mb-hit');setTimeout(()=>b?.classList.remove('mb-hit'),360)
 if(recording){$('Notes').value+=($('Notes').value.trim()?' ':'')+pitchNames[n%12]+(Math.floor(n/12)-1);$('Status').textContent='Recorded '+pitchNames[n%12]+(Math.floor(n/12)-1)}
 }catch{$('Status').textContent='Audio unavailable.'}}
document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select')||e.target.isContentEditable||!root.getClientRects().length)return
 const i='awsedftgyhujk'.indexOf(e.key.toLowerCase());if(i<0)return;e.preventDefault();const n=12*(oct+1)+i;manual(n,root.querySelector('[data-note="'+n+'"]'))})
$('Down').onclick=()=>{oct=Math.max(2,oct-1);piano()};$('Up').onclick=()=>{oct=Math.min(6,oct+1);piano()};$('Record').onclick=()=>{recording=!recording;$('Record').textContent=recording?'Stop recording':'Record notes';if(recording)$('Editor').open=true}
$('Select').onchange=e=>select(e.target.value);$('Group').onchange=()=>list();$('Play').onclick=play;$('Stop').onclick=()=>{stop();audio.pause();if(audio.src)try{audio.currentTime=0}catch{};$('Status').textContent='Stopped'}
$('Loop').onclick=()=>{saved.repeats=saved.repeats%4+1;$('Loop').textContent='Repeat ×'+saved.repeats;persist();build()}
$('Tempo').onchange=()=>{const n=Number($('Tempo').value);$('Tempo').value=Math.max(40,Math.min(240,n||song.bpm));build()}
$('Seek').oninput=e=>{let was=playing;playing=false;clearInterval(timer);silence();offset=duration*(+e.target.value/1000);refreshTime();$('Play').textContent='▶ Resume';if(was)play()}
$('Volume').oninput=()=>{saved.volume=+$('Volume').value;if(master)master.gain.value=saved.volume/100;audio.volume=saved.volume/100;persist()}
$('Save').onclick=()=>{try{const o=checkedSong({title:$('Name').value,bpm:+$('EditTempo').value,notes:$('Notes').value})
 if(editId){o.id=editId;saved.songs=saved.songs.map(x=>x.id===editId?o:x)}else{if(saved.songs.length>=150)throw Error('Custom song limit reached. Export or remove a song first.');saved.songs.push(o);window.OrbitProgress?.event('song',{id:o.id})}
 editId=null;$('Save').textContent='Save song';persist();$('Group').value='My songs';list(o.id);$('Status').textContent='Saved '+o.title
 }catch(e){$('Status').textContent=e.message}}
$('Edit').onclick=()=>{if(song?.group!=='My songs')return;editId=song.id;$('Editor').open=true;$('Name').value=song.title;$('EditTempo').value=song.bpm;$('Notes').value=song.notes;$('Save').textContent='Save changes'}
$('Delete').onclick=()=>{if(song?.group!=='My songs')return;const title=song.title;
saved.songs=saved.songs.filter(o=>o.id!==song.id);editId=null;$('Save').textContent='Save song';persist();list();$('Status').textContent='Removed '+title}
$('Export').onclick=()=>{const a=el('a');a.download='orbit-my-songs.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'orbit-songs-v1',songs:saved.songs},null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('Import').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>2e6)throw Error('Song list exceeds 2 MB.');const d=JSON.parse(await f.text());if(d.format!=='orbit-songs-v1'||!Array.isArray(d.songs)||d.songs.length+saved.songs.length>150)throw Error('Invalid song list or too many songs.');const rows=d.songs.map(checkedSong);saved.songs.push(...rows);persist();$('Group').value='My songs';list(rows[0]?.id);$('Status').textContent='Imported '+rows.length+' songs'}catch(e){$('Status').textContent=e.message}e.target.value=''}
let database
function openDB(){if(database)return Promise.resolve(database);return new Promise((res,rej)=>{let q=indexedDB.open(NexusAccount.scope('orbit.music.audio.v1'),1);q.onupgradeneeded=()=>q.result.createObjectStore('tracks',{keyPath:'id'});q.onsuccess=()=>{database=q.result;res(database)};q.onerror=()=>rej(q.error)})}
async function dbOp(mode,fn){let db=await openDB();return new Promise((res,rej)=>{let tx=db.transaction('tracks',mode),q=fn(tx.objectStore('tracks'));tx.oncomplete=()=>res(q.result);tx.onerror=tx.onabort=()=>rej(tx.error||q.error)})}
$('Upload').onchange=async e=>{let added=0;for(const f of e.target.files){if(f.size>50*1024*1024||!f.size){$('Status').textContent='Choose a nonempty audio file under 50 MB.';continue}const row={id:'audio-'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random()),title:f.name,group:'Audio files',blob:f};try{await dbOp('readwrite',st=>st.put(row));files.push(row);added++}catch{$('Status').textContent='Could not save audio. Check browser storage.'}}
 if(added){$('Group').value='Audio files';list(files.at(-1).id);$('Status').textContent=added+' full audio track(s) added'}e.target.value=''}
$('RemoveAudio').onclick=async()=>{if(song?.group!=='Audio files')return;try{await dbOp('readwrite',st=>st.delete(song.id));files=files.filter(o=>o.id!==song.id);list()}catch{$('Status').textContent='Could not remove audio.'}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){offset=position();playing=false;clearInterval(timer);silence();$('Play').textContent='▶ Resume';refreshTime()}})
$('Volume').value=saved.volume;$('Loop').textContent='Repeat ×'+saved.repeats
$('Group').value=root.dataset.musicbook==='christmas'?'Christmas':'All';piano();list()
dbOp('readonly',st=>st.getAll()).then(rows=>{files=rows;if(initialFavorite?.startsWith('audio-')&&files.some(f=>f.id===initialFavorite)){ $('Group').value='Audio files';list(initialFavorite)}else if($('Group').value==='Audio files'){list(song?.id)}else if($('Group').value==='All'){for(const f of files){if(songs.some(o=>o.id===f.id))continue;songs.push(f);$('Select').add(new Option(f.title,f.id))}}}).catch(()=>{})
})()
