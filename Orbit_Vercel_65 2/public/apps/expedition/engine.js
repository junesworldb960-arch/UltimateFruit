/* Orbit Expedition deterministic puzzle engine (v1). No network or dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ExpeditionEngine=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const COUNT=300000000000000, MODES=[
 ['four','24 Foundry','Use all four numbers exactly once to make 24.'],
 ['sequence','Sequence Scan','Find the missing number in a changing sequence.'],
 ['cipher','Cipher Vault','Crack a unique code from exact and misplaced clues.'],
 ['maze','Maze Runner','Navigate a generated labyrinth to the exit.'],
 ['lights','Circuit Breaker','Switch off every light on the board.'],
 ['memory','Memory Signal','Memorize the signal and re-enter it.'],
 ['route','Optimal Route','Find the smallest total travel cost.'],
 ['code','Letter Cipher','Decode the shifted word.']
];
const RULES=['practice','classic','sprint','survival','daily'], TIERS=['Rookie','Expert','Master'];
const mask=(1n<<64n)-1n;
function rng(seed){
 let state=BigInt(seed);
 return ()=>{state=(state+0x9e3779b97f4a7c15n)&mask;let z=state;z=((z^(z>>30n))*0xbf58476d1ce4e5b9n)&mask;z=((z^(z>>27n))*0x94d049bb133111ebn)&mask;return Number((z^(z>>31n))>>11n)/9007199254740992}
}
const int=(r,a,b)=>a+Math.floor(r()*(b-a+1));
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=int(r,0,i);[a[i],a[j]]=[a[j],a[i]]}return a}
function pick(a,r){return a[int(r,0,a.length-1)]}
function validSeed(s){return Number.isSafeInteger(s)&&s>=0&&s<COUNT}
function code({seed,mode='mixed',tier=2,rule='classic'}){
 if(!validSeed(seed)||!['mixed',...MODES.map(x=>x[0])].includes(mode)||!Number.isInteger(tier)||tier<1||tier>3||!RULES.includes(rule))throw Error('Invalid challenge parameters.');
 return 'OX1-'+seed.toString(36).toUpperCase()+'-'+mode.toUpperCase()+'-'+tier+'-'+rule.toUpperCase();
}
function parseCode(raw){
 const m=/^OX1-([0-9A-Z]{1,11})-([A-Z]+)-([123])-([A-Z]+)$/i.exec(String(raw).trim());
 if(!m)throw Error('Use a valid OX1 Expedition code.');
 const param={seed:parseInt(m[1],36),mode:m[2].toLowerCase(),tier:+m[3],rule:m[4].toLowerCase()};code(param);
 // Disallow noncanonical overflow or rounding and ambiguous leading zeroes.
 if(param.seed.toString(36).toUpperCase()!==m[1].toUpperCase())throw Error('Invalid challenge seed.');
 return param;
}
function randomSeed(){const a=new Uint32Array(2);if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(a);else{a[0]=Math.random()*4294967296;a[1]=Math.random()*4294967296}return Number(((BigInt(a[0])<<32n)|BigInt(a[1]))%BigInt(COUNT))}
function hash(s){let h=0xcbf29ce484222325n;for(const c of String(s)){h^=BigInt(c.codePointAt(0));h=h*0x100000001b3n&mask}return Number(h%BigInt(COUNT))}
function daily(date){return {seed:hash('Orbit Expedition daily v1 '+date),mode:'mixed',tier:2,rule:'daily'}}
function roundSeed(seed,round){if(!validSeed(seed)||!Number.isInteger(round)||round<0||round>10000)throw Error('Invalid round');return Number((BigInt(seed)+BigInt(round)*104729876543n)%BigInt(COUNT))}
function modeFor(p,round){if(p.mode!=='mixed')return p.mode;const order=shuffle(MODES.map(x=>x[0]),rng(p.seed));return order[round%order.length]}
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a||1n}
function frac(n,d=1n){if(!d)throw Error('Cannot divide by zero.');if(d<0n){n=-n;d=-d}const g=gcd(n,d);return[n/g,d/g]}
function evaluate(raw,tiles){
 // Exact rationals; expression grammar permits only four supplied integer leaves.
 const input=String(raw).replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replace(/\s/g,'');
 if(!input||input.length>100||!/^[0-9()+*\/\-]+$/.test(input))throw Error('Enter an arithmetic expression using +, −, ×, ÷ and parentheses.');
 const tokens=input.match(/\d+|[()+*\/\-]/g)||[],used=[],available=tiles.slice();let i=0,depth=0;
 function primary(){const token=tokens[i++];if(token==='('){if(++depth>12)throw Error('Too many parentheses.');const v=expr();if(tokens[i++]!==')')throw Error('Close the parentheses.');depth--;return v}if(!/^\d+$/.test(token||''))throw Error('Expected a number or opening parenthesis.');const n=Number(token),at=available.indexOf(n);if(at<0||String(n)!==token)throw Error('Use only the supplied tiles, each at most once.');available.splice(at,1);used.push(n);return frac(BigInt(n))}
 function term(){let a=primary();while(tokens[i]==='*'||tokens[i]==='/'){const op=tokens[i++],b=primary();a=op==='*'?frac(a[0]*b[0],a[1]*b[1]):frac(a[0]*b[1],a[1]*b[0])}return a}
 function expr(){let a=term();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++],b=term();a=frac(a[0]*b[1]+(op==='+'?1n:-1n)*b[0]*a[1],a[1]*b[1])}return a}
 const a=expr();if(i!==tokens.length||available.length)throw Error('Use all four tiles exactly once.');return {correct:a[0]===24n*a[1],value:a[1]===1n?String(a[0]):a[0]+'/'+a[1]};
}
function four(r,tier){
 const cap=[13,100,1000][tier-1],q=pick([2,3,4,6,8,12],r),d=24/q;
 const low=tier===1?1:Math.max(1,Math.floor(cap/(q*5))),c=int(r,low,Math.min(cap,Math.floor(2*cap/q)));
 const sum=q*c,a=int(r,Math.max(1,sum-cap),Math.min(cap,sum-1)),b=sum-a;
 let tiles=[a,b,c,d],solution='('+a+'+'+b+')*'+d+'/'+c;
 if(tier>1&&r()<.7){
  const t=int(r,1,Math.floor(cap/24)),k=int(r,1,Math.min(12,cap-t)),den=int(r,1,Math.floor(cap/k)),num=k*den,top=24*t,base=t+k;
  tiles=[top,base,num,den];solution=top+'/('+base+'-'+num+'/'+den+')';
 }
 return {tiles:shuffle(tiles,r),solution,hint:'Try building a factor or a small denominator, then scale it to 24.'}
}
function seq(r,tier){
 const len=7,a=int(r,2,12),b=int(r,2,9),kind=int(r,0,tier===1?1:tier===2?3:4),arr=[];
 for(let i=0;i<len;i++)arr.push(kind===0?a+i*b:kind===1?a+b*i*(i+1)/2:kind===2?a*b**i:kind===3?a+i*b+(i%2)*b*2:a+b*i*i);
 const missing=int(r,3,len-2),answer=arr[missing],hint=['Constant difference: '+b,'Differences increase by '+b,'Each term is multiplied by '+b,'Two alternating patterns interleave.','Difference of differences is constant.'][kind];
 return {values:arr.map((n,i)=>i===missing?null:n),answer,hint,solution:arr.join(', ')}
}
function feedback(secret,guess){let exact=0;const a=Array(6).fill(0),b=Array(6).fill(0);for(let i=0;i<secret.length;i++){if(secret[i]===guess[i])exact++;else{a[+secret[i]-1]++;b[+guess[i]-1]++}}return [exact,a.reduce((s,v,i)=>s+Math.min(v,b[i]),0)]}
function pool(length){const out=[];for(let i=0;i<6**length;i++){let n=i,s='';for(let j=0;j<length;j++){s=String(1+n%6)+s;n=Math.floor(n/6)}out.push(s)}return out}
function cipher(r,tier){
 const length=tier+2,all=pool(length),secret=pick(all,r),clues=[];let candidates=all;
 // Every clue is truthful, and at the end only the target satisfies all clues.
 while(candidates.length>1){
  let best=null,remaining=candidates;
  for(let j=0;j<8;j++){const guess=pick(j<4?all:candidates,r);if(guess===secret)continue;const f=feedback(secret,guess),next=candidates.filter(v=>{const a=feedback(v,guess);return a[0]===f[0]&&a[1]===f[1]});if(next.length<remaining.length){remaining=next;best={guess,exact:f[0],misplaced:f[1]}}}
  if(!best){const guess=candidates.find(x=>x!==secret),f=feedback(secret,guess);best={guess,exact:f[0],misplaced:f[1]};remaining=candidates.filter(v=>{const a=feedback(v,guess);return a[0]===f[0]&&a[1]===f[1]})}
  clues.push(best);candidates=remaining;
 }
 return {length,clues,answer:secret,hint:'The first digit is '+secret[0]+'. Digits can repeat.',solution:secret}
}
function neighbors(i,n){const x=i%n,y=Math.floor(i/n),out=[];if(x)out.push(i-1);if(x<n-1)out.push(i+1);if(y)out.push(i-n);if(y<n-1)out.push(i+n);return out}
function shortest(cells,n){let end=n*n-1;const dist=Array(n*n).fill(Infinity),prev=Array(n*n).fill(-1),done=new Set();dist[0]=0;
 while(done.size<n*n){let i=-1;for(let j=0;j<dist.length;j++)if(!done.has(j)&&dist[j]!==Infinity&&(i<0||dist[j]<dist[i]))i=j;if(i<0)break;if(i===end)break;done.add(i);for(const j of neighbors(i,n)){if(cells[j]===null)continue;const v=dist[i]+cells[j];if(v<dist[j]){dist[j]=v;prev[j]=i}}}
 if(!Number.isFinite(dist[end]))return null;let path=[];for(let i=end;i>=0;i=prev[i]){path.unshift(i);if(i===0)break}return {cost:dist[end],path}
}
function maze(r,tier,weighted=false){
 const n=weighted?tier+3:tier*2+5,prob=weighted?.16:.30;
 let cells=Array.from({length:n*n},()=>r()<prob?null:weighted?int(r,1,9):1);
 cells[0]=0;cells[n*n-1]=weighted?int(r,1,9):1;
 let result=shortest(cells,n);
 if(!result){let x=0,y=0;while(x<n-1||y<n-1){if(x===n-1||(y<n-1&&r()<.5))y++;else x++;const i=y*n+x;if(cells[i]===null)cells[i]=weighted?int(r,1,9):1}result=shortest(cells,n)}
 return {n,cells,path:result.path,answer:result.cost,hint:weighted?'Count the cost of every entered cell, including the exit. Never count S.':'The shortest route takes '+result.cost+' moves.',solution:result.cost+' '+(weighted?'cost units':'moves')}
}
function toggle(board,n,i){const b=board.slice();for(const j of [i,...neighbors(i,n)])b[j]=b[j]?0:1;return b}
function lights(r,tier){
 const n=tier+2;let board=Array(n*n).fill(0);const moves=shuffle([...board.keys()],r).slice(0,int(r,tier+2,Math.min(n*n,tier*3+3)));
 for(const i of moves)board=toggle(board,n,i);if(!board.some(Boolean)){moves.push(0);board=toggle(board,n,0)}
 return {n,board,moves,hint:'One valid solution starts at row '+(Math.floor(moves[0]/n)+1)+', column '+(moves[0]%n+1)+'.',solution:moves.map(i=>'R'+(Math.floor(i/n)+1)+'C'+(i%n+1)).join(' → ')}
}
const WORDS=['ORBIT','SPECTRUM','VECTOR','PULSE','NEBULA','GRAVITY','CIRCUIT','RADIANT','QUANTUM','SOLSTICE','COMPASS','ELEMENT','PHOTON','ECLIPSE','TITANIUM','SYMMETRY','MAGNETIC','HORIZON','VELOCITY','ZENITH','EQUATION','FRAGMENT','ASTEROID','MOMENTUM','ALGORITHM','TELESCOPE','WAVELENGTH','CONSTELLATION','OBSERVATORY','TRAJECTORY'];
function letter(r,tier){const answer=pick(WORDS.filter(w=>w.length>=[4,7,9][tier-1]),r),shift=int(r,1,25),cipher=[...answer].map(c=>String.fromCharCode(65+(c.charCodeAt(0)-65+shift)%26)).join('');
 return {cipher,shift,answer,hint:'First decoded letter: '+answer[0]+'.',solution:answer}}
function puzzle(seed,mode,tier){if(!validSeed(seed)||!Number.isInteger(tier)||tier<1||tier>3)throw Error('Invalid puzzle');const r=rng(seed),base={seed,mode,tier};let p;
 switch(mode){case 'four':p=four(r,tier);break;case 'sequence':p=seq(r,tier);break;case 'cipher':p=cipher(r,tier);break;case 'maze':p=maze(r,tier);break;case 'route':p=maze(r,tier,true);break;case 'lights':p=lights(r,tier);break;case 'memory':{let answer=Array.from({length:4+tier*2},()=>int(r,0,9)).join('');p={answer,hint:'The first two digits are '+answer.slice(0,2)+'.',solution:answer,seconds:6+tier*2};break}case 'code':p=letter(r,tier);break;default:throw Error('Unknown challenge type')}
 return {...base,...p}
}
function getRound(p,round){return puzzle(roundSeed(p.seed,round),modeFor(p,round),p.tier)}
function answer(p,entered){if(p.mode==='four')return evaluate(entered,p.tiles);const s=String(entered).trim();if(['sequence','route'].includes(p.mode))return {correct:/^\d+$/.test(s)&&Number(s)===p.answer};return {correct:s.toUpperCase()===String(p.answer).toUpperCase()}}
return {COUNT,MODES,RULES,TIERS,code,parseCode,daily,randomSeed,hash,roundSeed,puzzle,getRound,modeFor,neighbors,shortest,toggle,evaluate,answer,feedback,pool,validSeed};
});
