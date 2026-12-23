(()=>{'use strict';
const $=id=>document.getElementById(id),storage=window.OrbitStorage||localStorage,key='orbit.lineups.v1',catalog=new Map([...document.querySelectorAll('#library [data-id]')].map(c=>[c.dataset.id,{name:c.querySelector('h3').textContent,url:c.querySelector('.launch').getAttribute('href')}]));
const presets=[
 ['5-Minute Breaks',['drift','vault','arena2']],
 ['Study Mode',['four','summit','calculator','keystory','lab2']],
 ['Weekend Challenges',['expedition','frontier','dead-signal','riftbound']],
 ['Math circuit',['four','summit','calculator','expedition']],
 ['Arcade tour',['drift','arcade','arena2','riftbound','dead-signal']],
 ['Creative session',['studio','music','lab','voxel']],
 ['Focus & learn',['zen','keystory','wordwise','nile','lab2']]
];
const mk=(tag,txt,cls)=>{let n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n},btn=(txt,fn)=>{let b=mk('button',txt);b.type='button';b.onclick=fn;return b};
let data={v:1,active:0,lists:[{name:'My lineup',ids:[],cursor:0}]};
function read(){try{const d=JSON.parse(storage.getItem(key)||'null');if(d?.v===1&&Array.isArray(d.lists)&&d.lists.length){const lists=d.lists.slice(0,8).map(x=>{let ids=(Array.isArray(x?.ids)?x.ids:[]).filter(id=>catalog.has(id)).slice(0,30);return{name:String(x?.name||'Lineup').slice(0,40),ids,cursor:Math.min(ids.length,Math.max(0,Math.floor(+x?.cursor||0)))}});data={v:1,active:Math.min(lists.length-1,Math.max(0,Math.floor(+d.active||0))),lists}}}catch{}}
function save(){try{storage.setItem(key,JSON.stringify(data));return true}catch{msg('Browser storage unavailable.');return false}}
function current(){return data.lists[data.active]}function msg(t){$('lineup-status').textContent=t}
function code(ids){return 'ORBIT1:'+ids.join(',')}
function parse(s){if(!/^ORBIT1:[a-z0-9,-]+$/i.test(s.trim()))throw Error('Invalid lineup code.');let ids=s.trim().slice(7).split(',');if(ids.length>30||ids.some(x=>!catalog.has(x)))throw Error('Code contains unknown or too many Orbit apps.');return ids}
function launch(id){if(typeof window.openApp==='function')window.openApp(id);else location.href=catalog.get(id).url}
function addList(name,ids=[]){if(data.lists.length>=8){msg('Maximum eight lineups. Delete one first.');return}data.lists.push({name:name.slice(0,40)||'Lineup',ids:ids.slice(0,30),cursor:0});data.active=data.lists.length-1;save();render()}
function render(){const l=current();$('lineup-select').replaceChildren(...data.lists.map((x,i)=>new Option(x.name,String(i))));$('lineup-select').value=String(data.active);$('lineup-name').value=l.name;
 const list=$('lineup-rows');list.replaceChildren();if(!l.ids.length)list.append(mk('p','Add apps or choose a preset to build your lineup.','ol-muted'));
 for(let i=0;i<l.ids.length;i++){const id=l.ids[i],row=mk('div',undefined,'ol-row'),label=mk('span',(i+1)+'. '+catalog.get(id).name),actions=mk('div',undefined,'ol-actions');if(i===l.cursor)row.classList.add('ol-next');const up=btn('↑',()=>reorder(i,i-1)),down=btn('↓',()=>reorder(i,i+1)),remove=btn('Remove',()=>{l.ids.splice(i,1);if(i<l.cursor)l.cursor--;l.cursor=Math.min(l.cursor,l.ids.length);save();render()});up.disabled=i===0;down.disabled=i===l.ids.length-1;up.setAttribute('aria-label','Move '+catalog.get(id).name+' up');down.setAttribute('aria-label','Move '+catalog.get(id).name+' down');actions.append(up,down,remove);row.append(label,actions);list.append(row)}
 $('lineup-next').disabled=l.cursor>=l.ids.length;$('lineup-next').textContent=l.cursor>=l.ids.length?'Lineup complete':'Launch next: '+catalog.get(l.ids[l.cursor]).name;$('lineup-progress').value=l.cursor;$('lineup-progress').max=Math.max(1,l.ids.length);$('lineup-progress-text').textContent=l.cursor+' / '+l.ids.length+' launched';$('lineup-delete').disabled=data.lists.length<=1;$('lineup-copy').disabled=!l.ids.length;$('lineup-reset').disabled=!l.ids.length;$('lineup-add').disabled=l.ids.length>=30;save()}
function reorder(a,b){const l=current();if(b<0||b>=l.ids.length)return;[l.ids[a],l.ids[b]]=[l.ids[b],l.ids[a]];l.cursor=0;save();render();msg('Lineup order updated. Progress restarted.')}
const host=$('lineup-open'),dialog=$('lineup-dialog');if(!host||!dialog)return;read();
$('lineup-app').replaceChildren(...[...catalog].map(([id,x])=>new Option(x.name,id)));
$('lineup-presets').replaceChildren(...presets.map(([name,ids])=>btn(name,()=>addList(name,ids.filter(x=>catalog.has(x))))));
host.onclick=()=>{read();render();dialog.showModal()};$('lineup-close').onclick=()=>dialog.close();$('lineup-select').onchange=()=>{data.active=+$('lineup-select').value;save();render()};
$('lineup-name').onchange=()=>{current().name=$('lineup-name').value.trim().slice(0,40)||'Lineup';save();render()};
$('lineup-new').onclick=()=>addList('Lineup '+(data.lists.length+1));$('lineup-delete').onclick=()=>{if(data.lists.length>1&&confirm('Delete this lineup?')){data.lists.splice(data.active,1);data.active=Math.max(0,data.active-1);save();render()}};
$('lineup-add').onclick=()=>{const l=current(),id=$('lineup-app').value;if(l.ids.length<30&&catalog.has(id)){l.ids.push(id);save();render()}};
$('lineup-next').onclick=()=>{const l=current(),id=l.ids[l.cursor];if(!id)return;l.cursor++;save();launch(id)};
$('lineup-reset').onclick=()=>{current().cursor=0;save();render();msg('Lineup restarted.')};
$('lineup-copy').onclick=async()=>{const c=code(current().ids),url=new URL('./index.html',location.href);url.searchParams.set('lineup',c);try{await navigator.clipboard.writeText(url.href);msg('Shareable lineup URL copied.');}catch{$('lineup-code').value=c;$('lineup-code').select();msg('Select and copy the code.')}};
$('lineup-import').onclick=()=>{try{const ids=parse($('lineup-code').value);addList('Shared lineup',ids);msg('Shared lineup loaded.')}catch(e){msg(e.message)}};
window.OrbitLineups={open:()=>host.click()};
const shared=new URLSearchParams(location.search).get('lineup');if(shared){try{parse(shared);$('lineup-code').value=shared;host.onclick=()=>{read();render();dialog.showModal();msg('Shared lineup ready. Select Import lineup to save it.')};host.click()}catch{}}
})();
