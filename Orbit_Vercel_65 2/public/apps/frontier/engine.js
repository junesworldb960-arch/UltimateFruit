/* Frontier Command v1. Pure deterministic colony-simulation engine. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FrontierEngine=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX=10000000000000000n,W=12,H=10,N=W*H,HOME=4*W+5,RES=['credits','metal','food','water','science'],MASK=(1n<<64n)-1n;
const TERRAINS={plain:['Regolith','·'],ridge:['Ridge','▲'],ice:['Ice field','≈'],ore:['Metal deposit','◆'],geo:['Geothermal vent','◉'],crystal:['Crystal field','✦'],forest:['Biomass grove','♣']};
const B={
 road:{name:'Transit line',icon:'━',cost:{credits:5,metal:1},terr:['plain','ridge','ore','geo','crystal','forest'],desc:'Connect distant sites cheaply.',up:0},
 habitat:{name:'Habitat',icon:'⌂',cost:{credits:25,metal:15},terr:['plain','forest','ridge'],power:1,cap:8,desc:'+8 population capacity per level.'},
 solar:{name:'Solar array',icon:'☀',cost:{credits:18,metal:13},terr:['plain','ridge','forest','crystal'],gen:9,desc:'+9 power in normal weather.'},
 geo:{name:'Geothermal plant',icon:'◉',cost:{credits:35,metal:22},terr:['geo'],gen:15,desc:'+15 stable power; requires a vent.'},
 farm:{name:'Greenhouse',icon:'♣',cost:{credits:19,metal:10},terr:['plain','forest'],power:2,food:9,useWater:1,desc:'+9 food, consumes 1 water.'},
 pump:{name:'Ice extractor',icon:'≈',cost:{credits:22,metal:12},terr:['ice'],power:2,water:12,desc:'+12 water; requires ice.'},
 mine:{name:'Ore processor',icon:'◆',cost:{credits:20,metal:10},terr:['ore'],power:3,metal:8,desc:'+8 metal; requires an ore deposit.'},
 lab:{name:'Research lab',icon:'◇',cost:{credits:27,metal:18},terr:['plain','crystal','ridge'],power:3,science:6,desc:'+6 scientific data per turn.'},
 market:{name:'Trade terminal',icon:'⇄',cost:{credits:30,metal:16},terr:['plain','ridge'],power:2,credits:15,useMetal:1,desc:'+15 credits, consumes 1 metal.'},
 storage:{name:'Supply depot',icon:'▣',cost:{credits:16,metal:12},terr:['plain','ridge','forest'],store:80,desc:'+80 to food, water and metal capacity.'},
 medical:{name:'Medical center',icon:'✚',cost:{credits:28,metal:18},terr:['plain','forest'],power:2,morale:2,desc:'+2 morale per turn; protects your colony.'},
 shield:{name:'Storm shelter',icon:'⬡',cost:{credits:26,metal:20},terr:['plain','ridge','crystal'],power:2,shield:1,desc:'Reduces hazard penalty; improves extreme-weather resilience.'},
 relay:{name:'Orbital relay',icon:'⌁',cost:{credits:45,metal:30},terr:['plain','ridge','geo','crystal'],power:4,science:2,desc:'Communications infrastructure for settlement missions.',requires:'comms'}
};
const TECH={
 grid:{name:'Grid optimization',cost:18,desc:'Power output +25%.'},
 hydro:{name:'Hydroponics',cost:22,desc:'Greenhouse output +30%.'},
 auto:{name:'Automation',cost:28,desc:'Ore processor and trade terminal production +25%.'},
 resilient:{name:'Climate resilience',cost:24,desc:'Reduces severe-weather effects and morale penalty.'},
 design:{name:'Compact housing',cost:20,desc:'Habitats provide +3 capacity per level.'},
 comms:{name:'Orbital communications',cost:30,desc:'Unlocks the orbital relay.'}
};
const SCENARIOS={
 settlement:{name:'Settlement',turns:24,desc:'Reach 15 colonists, morale 60, and establish an orbital relay.'},
 discovery:{name:'Discovery',turns:24,desc:'Develop three technologies, build two lab levels and maintain morale 55.'},
 commerce:{name:'Commerce',turns:24,desc:'Accumulate 200 credits, build two trade-terminal levels and reach morale 55.'},
 survival:{name:'Survival',turns:20,desc:'Survive 20 turns with at least 10 colonists, morale 55, food 20 and water 20.'},
 sandbox:{name:'Sandbox',turns:0,desc:'No deadline. Expand at your own pace and experiment with your colony.'}
};
const TIERS=['Explorer','Engineer','Commander'];
const WEATHER=[
 {id:'clear',name:'Clear skies',solar:1,crop:1,penalty:0,desc:'Balanced production.'},
 {id:'sun',name:'Solar window',solar:1.5,crop:1.1,penalty:0,desc:'Increased solar power.'},
 {id:'dust',name:'Dust front',solar:.55,crop:.8,penalty:3,desc:'Solar and farm production reduced.'},
 {id:'cold',name:'Polar freeze',solar:.85,crop:.6,penalty:2,desc:'Greenhouse output reduced.'},
 {id:'ion',name:'Ion disturbance',solar:.7,crop:.9,penalty:4,desc:'Power and morale are strained.'},
 {id:'convoy',name:'Supply convoy',solar:1,crop:1,penalty:0,bonus:12,desc:'Receive 12 credits at turn end.'}
];
const clone=s=>JSON.parse(JSON.stringify(s));
function seedValue(raw){const s=String(raw);if(!/^(0|[1-9][0-9]{0,15})$/.test(s)||BigInt(s)>=MAX)throw Error('Seed must be an integer from 0 to 9,999,999,999,999,999.');return s}
function rng(raw){let state=BigInt(seedValue(raw));return()=>{state=(state+0x9e3779b97f4a7c15n)&MASK;let z=state;z=(z^(z>>30n))*0xbf58476d1ce4e5b9n&MASK;z=(z^(z>>27n))*0x94d049bb133111ebn&MASK;return Number((z^(z>>31n))>>11n)/9007199254740992}}
function hash(s){let h=0xcbf29ce484222325n;for(const c of String(s))h=(h^BigInt(c.codePointAt(0)))*0x100000001b3n&MASK;return String(h%MAX)}
function newSeed(){let a=new Uint32Array(2);if(globalThis.crypto?.getRandomValues)crypto.getRandomValues(a);else{a[0]=Math.random()*2**32;a[1]=Math.random()*2**32}return String(((BigInt(a[0])<<32n)|BigInt(a[1]))%MAX)}
function code(p){const seed=seedValue(p.seed);if(!Object.hasOwn(SCENARIOS,p.scenario)||!Number.isInteger(p.tier)||p.tier<1||p.tier>3)throw Error('Invalid Frontier scenario or difficulty.');return 'OF1-'+seed+'-'+p.scenario.toUpperCase()+'-'+p.tier}
function parse(raw){const m=/^OF1-(0|[1-9][0-9]{0,15})-([A-Z]+)-([123])$/i.exec(String(raw).trim());if(!m)throw Error('Enter a valid OF1 colony code.');const p={seed:m[1],scenario:m[2].toLowerCase(),tier:+m[3]};code(p);return p}
function daily(d){return {seed:hash('frontier daily '+d),scenario:'settlement',tier:2}}
function near(i){const x=i%W,y=Math.floor(i/W),out=[];if(x>0)out.push(i-1);if(x<W-1)out.push(i+1);if(y>0)out.push(i-W);if(y<H-1)out.push(i+W);return out}
function terrain(seed){const r=rng(seed),rows=[];for(let i=0;i<N;i++){const x=r();rows.push({terrain:x<.52?'plain':x<.62?'ridge':x<.74?'ore':x<.82?'ice':x<.89?'forest':x<.95?'crystal':'geo',building:null,level:0})}
 // Guaranteed landing zone and accessible resource sites on its perimeter.
 rows[HOME].terrain='plain';rows[HOME].building='hub';rows[HOME].level=1;
 near(HOME).forEach(i=>rows[i].terrain='plain');
 const special=[HOME-W-1,HOME-W+1,HOME+W-1,HOME+W+1],types=['ore','ice','geo','crystal'];for(let i=types.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[types[i],types[j]]=[types[j],types[i]]}special.forEach((i,j)=>rows[i].terrain=types[j]);
 return rows}
function create(params){
 code(params);return {version:1,params:{seed:String(params.seed),scenario:params.scenario,tier:params.tier},turn:1,map:terrain(String(params.seed)),r:{credits:[175,155,140][params.tier-1],metal:[105,90,78][params.tier-1],food:55,water:55,science:0},pop:6,morale:80,tech:[],tradeCount:0,log:[{turn:0,text:'Landing successful. Command hub established.'}],status:'active',reason:'',score:0}
}
function safe(s){return s&&s.version===1&&Array.isArray(s.map)&&s.map.length===N&&s.params&&Number.isInteger(s.turn)&&s.turn>=1&&s.turn<=10001&&s.r&&RES.every(k=>Number.isSafeInteger(s.r[k])&&s.r[k]>=0)&&Number.isInteger(s.pop)&&s.pop>=0&&Number.isInteger(s.morale)&&s.morale>=0&&s.morale<=100&&Array.isArray(s.tech)&&Array.isArray(s.log)&&['active','won','lost','ended'].includes(s.status)&&s.map[HOME]?.building==='hub'&&s.map.every((c,i)=>Object.hasOwn(TERRAINS,c?.terrain)&&(i===HOME?c.building==='hub':c.building===null||Object.hasOwn(B,c.building))&&Number.isInteger(c.level)&&c.level>=0&&c.level<=3)}
function validate(s){if(!safe(s))throw Error('Invalid colony state.');code(s.params);return s}
function connected(s){const found=new Set([HOME]),q=[HOME];while(q.length){const i=q.shift();for(const j of near(i))if(s.map[j].building&&!found.has(j)){found.add(j);q.push(j)}}return found}
function weather(s,turn=s.turn){if(turn<=2)return WEATHER[0];const x=rng(hash(s.params.seed+':weather:'+turn))(),tier=s.params.tier;
 const weights=tier===1?[.55,.15,.10,.08,.04,.08]:tier===2?[.42,.12,.18,.12,.08,.08]:[.33,.10,.22,.16,.13,.06];let value=x;for(let i=0;i<weights.length;i++){value-=weights[i];if(value<0)return WEATHER[i]}return WEATHER[0]}
function affordable(s,c){return Object.entries(c).every(([k,v])=>s.r[k]>=v)}
function pay(s,c){if(!affordable(s,c))throw Error('Not enough supplies.');for(const [k,v] of Object.entries(c))s.r[k]-=v}
function actionGuard(s){validate(s);if(s.status!=='active')throw Error('This colony mission has ended.')}
function record(s,text){s.log.unshift({turn:s.turn,text});s.log=s.log.slice(0,80)}
const has=(s,id)=>s.tech.includes(id);
function buildCheck(s,i,id){if(s.status!=='active')return 'Mission completed.';const b=B[id],cell=s.map[i];if(!b||!cell)return'Invalid facility.';if(cell.building)return'Tile already occupied.';if(!b.terr.includes(cell.terrain))return 'Requires '+b.terr.map(t=>TERRAINS[t][0]).join(' / ')+'.';if(b.requires&&!has(s,b.requires))return 'Research '+TECH[b.requires].name+' first.';const conn=connected(s);if(!near(i).some(j=>conn.has(j)))return 'Build adjacent to the connected colony.';if(!affordable(s,b.cost))return 'Insufficient resources.';return ''}
function build(s,i,id){actionGuard(s);const err=buildCheck(s,i,id);if(err)throw Error(err);const out=clone(s);pay(out,B[id].cost);out.map[i].building=id;out.map[i].level=1;record(out,'Built '+B[id].name+'.');return out}
function upgradeCost(s,i){const c=s.map[i],b=B[c?.building];if(!b||b.up===0||c.level>=3)return null;return Object.fromEntries(Object.entries(b.cost).map(([k,v])=>[k,Math.ceil(v*(.75+c.level*.3))]))}
function upgrade(s,i){actionGuard(s);const cost=upgradeCost(s,i);if(!cost)throw Error('This facility cannot be upgraded.');const out=clone(s);pay(out,cost);out.map[i].level++;record(out,'Upgraded '+B[out.map[i].building].name+' to level '+out.map[i].level+'.');return out}
function demolish(s,i){actionGuard(s);const c=s.map[i];if(!c?.building||c.building==='hub')throw Error('Select a removable facility.');const out=clone(s),b=B[c.building];out.map[i].building=null;out.map[i].level=0;if(connected(out).size!==out.map.filter(c=>c.building).length)throw Error('Removal would disconnect other facilities.');out.r.metal+=Math.floor((b.cost.metal||0)*.35);out.r.credits+=Math.floor((b.cost.credits||0)*.2);record(out,'Recycled '+b.name+'.');return out}
function research(s,id){actionGuard(s);const t=TECH[id];if(!t||has(s,id))throw Error('Technology is unavailable.');const out=clone(s);pay(out,{science:t.cost});out.tech.push(id);record(out,'Researched '+t.name+'.');return out}
const OFFERS=[
 {id:'buyMetal',name:'Buy 10 metal',cost:{credits:20},gain:{metal:10}},
 {id:'buyFood',name:'Buy 10 food',cost:{credits:15},gain:{food:10}},
 {id:'buyWater',name:'Buy 10 water',cost:{credits:15},gain:{water:10}},
 {id:'sellMetal',name:'Sell 10 metal',cost:{metal:10},gain:{credits:12}},
 {id:'sellFood',name:'Sell 10 food',cost:{food:10},gain:{credits:8}},
 {id:'sellWater',name:'Sell 10 water',cost:{water:10},gain:{credits:8}}
];
function trade(s,id){actionGuard(s);const offer=OFFERS.find(x=>x.id===id);if(!offer||s.tradeCount>=3)throw Error('Three trades are permitted each turn.');const out=clone(s);pay(out,offer.cost);for(const[k,v]of Object.entries(offer.gain))out.r[k]+=v;out.tradeCount++;record(out,offer.name+'.');return out}
function levelCount(s,id){return s.map.filter(c=>c.building===id).reduce((n,c)=>n+c.level,0)}
function projection(s,turn=s.turn){
 const w=weather(s,turn),counts=Object.fromEntries(Object.keys(B).map(id=>[id,0]));for(const i of connected(s)){const c=s.map[i];if(c.building!=='hub')counts[c.building]+=c.level}
 const shield=counts.shield+(has(s,'resilient')?1:0);const severe=w.penalty>0;
 let sun=w.solar,crop=w.crop;if(severe&&shield){sun=Math.min(1,sun+shield*.16);crop=Math.min(1,crop+shield*.14)}
 const output=Math.floor((8+counts.solar*9*sun+counts.geo*15)*(has(s,'grid')?1.25:1));
 let demand=0;for(const [id,n]of Object.entries(counts))demand+=(B[id].power||0)*n;
 const ratio=demand?Math.min(1,output/demand):1,popDemand=Math.ceil(s.pop/3);
 const supply={credits:6,metal:3,food:4,water:4,science:1};
 const multiplier=has(s,'auto')?1.25:1;
 const farmSupply=Math.floor(counts.farm*9*crop*(has(s,'hydro')?1.3:1)*ratio),pumpSupply=Math.floor(counts.pump*12*ratio);
 const waterNeed=Math.ceil(counts.farm*ratio);
 const watered=Math.min(1,(s.r.water+supply.water+pumpSupply)/(popDemand+waterNeed||1));
 supply.food+=Math.floor(farmSupply*watered);supply.water+=pumpSupply-waterNeed;
 supply.metal+=Math.floor(counts.mine*8*ratio*multiplier);
 const operatingMarket=Math.min(counts.market,Math.floor((s.r.metal+supply.metal)/Math.max(1,Math.ceil(ratio))));
 supply.credits+=Math.floor(operatingMarket*15*ratio*multiplier)+(w.bonus||0);
 supply.metal-=Math.ceil(operatingMarket*ratio);
 supply.science+=Math.floor((counts.lab*6+counts.relay*2)*ratio);
 supply.food-=popDemand;supply.water-=popDemand;
 const capacity=10+counts.habitat*(has(s,'design')?11:8),storage=140+counts.storage*80;
 const moraleDelta=Math.floor(counts.medical*ratio*2)+(ratio<1?-Math.ceil((1-ratio)*8):1)-Math.max(0,w.penalty-shield*2);
 return {weather:w,counts,output,demand,ratio,supply,capacity,storage,moraleDelta,shortFood:s.r.food+supply.food<0,shortWater:s.r.water+supply.water<0,popDemand}
}
function objective(s){
 const scen=s.params.scenario,checks=[];
 const add=(label,v,target)=>checks.push({label,value:v,target,done:v>=target});
 if(scen==='settlement'){add('Colonists',s.pop,15);add('Morale',s.morale,60);add('Orbital relays',levelCount(s,'relay'),1)}
 else if(scen==='discovery'){add('Technologies',s.tech.length,3);add('Lab levels',levelCount(s,'lab'),2);add('Morale',s.morale,55)}
 else if(scen==='commerce'){add('Credits',s.r.credits,200);add('Trade terminal levels',levelCount(s,'market'),2);add('Morale',s.morale,55)}
 else if(scen==='survival'){add('Turns survived',s.turn-1,20);add('Colonists',s.pop,10);add('Morale',s.morale,55);add('Food',s.r.food,20);add('Water',s.r.water,20)}
 return checks
}
function score(s){const levels=s.map.reduce((n,c)=>n+(c.building==='hub'?0:c.level),0);return Math.max(0,Math.min(100000000,Math.floor((s.pop*25+s.morale*4+levels*25+s.tech.length*80+Math.min(500,s.r.credits)+Math.min(200,s.r.science)+Math.min(50,s.turn-1)*10+(s.status==='won'?500:0))*s.params.tier)))}
function advance(s){
 actionGuard(s);const out=clone(s),q=projection(s),endTurn=out.turn;
 for(const k of RES){const v=out.r[k]+q.supply[k];out.r[k]=Math.max(0,Math.min(k==='food'||k==='water'||k==='metal'?q.storage:1000000,v))}
 let delta=q.moraleDelta;
 if(q.shortFood){delta-=12;out.pop=Math.max(0,out.pop-1)}if(q.shortWater){delta-=15;out.pop=Math.max(0,out.pop-1)}
 if(out.pop>q.capacity)delta-=5;out.morale=Math.max(0,Math.min(100,out.morale+delta));
 if(!q.shortFood&&!q.shortWater&&out.morale>=60&&out.pop<q.capacity&&out.r.food>=6&&out.r.water>=6&&endTurn%2===0){out.pop++;out.r.food-=2;out.r.water-=2}
 out.turn++;out.tradeCount=0;
 record(out,q.weather.name+' · '+(delta>=0?'+':'')+delta+' morale'+(q.ratio<1?' · power shortage':'')+(q.shortFood?' · food shortage':'')+(q.shortWater?' · water shortage':'')+'.');
 const limit=SCENARIOS[out.params.scenario].turns,goal=objective(out);
 if(out.pop<=0||out.morale<=0){out.status='lost';out.reason='Colony supplies or morale collapsed.'}
 else if(goal.length&&goal.every(x=>x.done)){out.status='won';out.reason='Mission objectives secured.'}
 else if(limit&&endTurn>=limit){out.status='lost';out.reason='Mission deadline reached.'}
 else if(endTurn>=10000){out.status='ended';out.reason='Maximum sandbox duration reached.'}
 out.score=score(out);return out
}
function end(s){actionGuard(s);const out=clone(s);out.status='ended';out.reason='Colony expedition ended.';out.score=score(out);return out}
return {W,H,N,HOME,MAX,TERRAINS,B,TECH,SCENARIOS,TIERS,OFFERS,seedValue,newSeed,hash,code,parse,daily,near,terrain,create,validate,connected,weather,buildCheck,affordable,build,upgradeCost,upgrade,demolish,research,trade,levelCount,projection,objective,score,advance,end,clone}
});
