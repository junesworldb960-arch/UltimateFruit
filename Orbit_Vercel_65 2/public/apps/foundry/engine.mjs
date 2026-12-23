export const Foundry = (function engine(){
 const modes={sum:"Mental arithmetic",multiply:"Multiplication",gcd:"Greatest common divisor",lcm:"Least common multiple",fraction:"Fraction reduction",percent:"Percentages",algebra:"Algebra",sequence:"Number sequences",binary:"Binary decoding",modulo:"Modular arithmetic",combinations:"Combinations",factor:"Prime factorization",four:"FourNums 24"};
 const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return Math.abs(a)};
 const seedOK=s=>typeof s==="string"&&/^\d{12}$/.test(s);
 function rng(seed,round,mode,level){let h=2166136261;for(const c of seed+":"+round+":"+mode+":"+level){h=Math.imul(h^c.charCodeAt(0),16777619)}return (a,b)=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^(h>>>15),1|h);t^=t+Math.imul(t^(t>>>7),61|t);return a+Math.floor(((t^(t>>>14))>>>0)/4294967296*(b-a+1))}}
 function choose(n,k){let v=1;for(let i=1;i<=k;i++)v=v*(n-i+1)/i;return Math.round(v)}
 function primes(n){const a=[];for(let i=2;i*i<=n;i++)while(n%i===0){a.push(i);n/=i}if(n>1)a.push(n);return a}
 function puzzle(seed,round,mode,level){
  if(!seedOK(seed)||!Number.isInteger(round)||round<0||round>99||!Object.hasOwn(modes,mode)||![0,1,2].includes(level))throw Error("Invalid challenge");
  const r=rng(seed,round,mode,level),cap=[20,100,1000][level];let a=r(2,cap),b=r(2,cap),c=r(2,cap),q,answer,hint,explanation,nums;
  const set=(p,v,h,e)=>{q=p;answer=String(v);hint=h;explanation=e||"Answer: "+v};
  switch(mode){
   case "sum":set(`${a} + ${b} − ${c}`,a+b-c,"Add the first two numbers, then subtract.");break;
   case "multiply":set(`${a} × ${b}`,a*b,"Break one factor into tens and units.");break;
   case "gcd":{let k=r(2,10+level*5);a*=k;b*=k;set(`GCD(${a}, ${b})`,gcd(a,b),"Repeatedly divide and take the remainder.");break}
   case "lcm":a=r(2,12+level*20);b=r(2,12+level*20);set(`LCM(${a}, ${b})`,a*b/gcd(a,b),"Multiply and divide by the GCD.");break;
   case "fraction":{let k=r(2,12);a*=k;b*=k;const g=gcd(a,b);set(`Reduce ${a}/${b} to lowest terms`,`${a/g}/${b/g}`,"Divide both parts by their GCD.");break}
   case "percent":{let p=r(1,10+level*10)*5,n=r(2,cap)*20;set(`${p}% of ${n}`,p*n/100,"Multiply by the percentage, then divide by 100.");break}
   case "algebra":{let x=r(-cap,cap),m=r(2,9+level*5),k=r(1,cap);set(`${m}x + ${k} = ${m*x+k}. Find x.`,x,`Subtract ${k} from both sides, then divide by ${m}.`);break}
   case "sequence":{const step=r(2,10+level*10),delta=level===0?0:r(1,level*5);let seq=[a];for(let i=0;i<4;i++)seq.push(seq.at(-1)+step+i*delta);set(`${seq.slice(0,4).join(", ")}, ?`,seq[4],delta?"Compare consecutive differences; they increase by a constant.":"Find the common difference.");break}
   case "binary":set(`Convert ${a.toString(2)}₂ to decimal`,a,"Starting from the right, place values are 1, 2, 4, 8, …");break;
   case "modulo":{let m=r(2,10+level*13);set(`${a*b+c} mod ${m}`, (a*b+c)%m,"Find the remainder after division.");break}
   case "combinations":{let n=r(4,10+level*8),k=r(2,Math.min(5+level,n-1));set(`How many ways to choose ${k} from ${n} (order does not matter)?`,choose(n,k),"Use n! / (k! × (n−k)!).");break}
   case "factor":{let ps=[2,3,5,7,11,13,17,19,23,29].slice(0,4+level*3);let factors=Array.from({length:3+level},()=>ps[r(0,ps.length-1)]);let n=factors.reduce((x,y)=>x*y,1);set(`Prime factorization of ${n}`,primes(n).join("*"),"Divide by small primes until the quotient is 1.");break}
   case "four":{let max=[30,100,1000][level];a=r(13,Math.floor((max+24)/2));b=r(13,Math.floor((max+24)/2));c=r(1,a+b-25);let d=a+b-c-24;nums=[a,b,c,d];for(let i=3;i>0;i--){let j=r(0,i);[nums[i],nums[j]]=[nums[j],nums[i]]}set(`Make 24 using ${nums.join(", ")} exactly once`,`${a}+${b}-${c}-${d}`,"Try adding two numbers and subtracting the other two.",`${a} + ${b} − ${c} − ${d} = 24`);break}
  }
  return {mode,q,answer,hint,explanation,nums};
 }
 function fourValue(raw,nums){
  const s=raw.replace(/[×]/g,"*").replace(/[÷]/g,"/").replace(/[−]/g,"-").replace(/\s/g,"");
  if(s.length>120||!/^[\d()+*/-]+$/.test(s))return false;
  const tokens=s.match(/\d+|[()+*/-]/g)||[];let i=0,used=[];
  const norm=(n,d)=>{if(d===0n)throw Error("zero");if(d<0n){n=-n;d=-d}return [n,d]};
  function atom(){let t=tokens[i++];if(t==="("){let x=expr();if(tokens[i++]!==")")throw Error("paren");return x}if(!t||!/^(0|[1-9]\d*)$/.test(t)||t.length>4)throw Error("number");used.push(Number(t));return [BigInt(t),1n]}
  function term(){let x=atom();while(tokens[i]==="*"||tokens[i]==="/"){let op=tokens[i++],y=atom();x=op==="*"?norm(x[0]*y[0],x[1]*y[1]):norm(x[0]*y[1],x[1]*y[0])}return x}
  function expr(){let x=term();while(tokens[i]==="+"||tokens[i]==="-"){let op=tokens[i++],y=term();x=norm(x[0]*y[1]+(op==="+"?1n:-1n)*y[0]*x[1],x[1]*y[1])}return x}
  try{let x=expr();return i===tokens.length&&used.sort((a,b)=>a-b).join(",")===nums.slice().sort((a,b)=>a-b).join(",")&&x[0]===24n*x[1]}catch{return false}
 }
 function check(p,raw){let s=String(raw).trim().replace(/−/g,"-");
  if(p.mode==="four")return fourValue(s,p.nums);
  if(p.mode==="fraction"){let a=s.match(/^(\d{1,9})\s*\/\s*(\d{1,9})$/);return !!a&&`${Number(a[1])}/${Number(a[2])}`===p.answer}
  if(p.mode==="factor"){let v=s.replace(/[×·]/g,"*").split(/\s*\*\s*/);return v.every(x=>/^\d{1,9}$/.test(x))&&v.map(Number).sort((a,b)=>a-b).join("*")===p.answer}
  return /^[+-]?\d{1,12}$/.test(s)&&Number(s)===Number(p.answer)
 }
 const points=(correct,hinted)=>correct?(hinted?6:10):0;
 function daily(date){return date.toISOString().slice(0,10).replace(/-/g,"")+"0000"}
 return {modes,seedOK,puzzle,check,points,daily};
})();
