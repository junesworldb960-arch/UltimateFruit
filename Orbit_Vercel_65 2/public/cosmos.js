(()=>{
const c=document.querySelector('#cosmos'),g=c.getContext('2d')
g.scale(2,2)
let seed=74,r=()=> (seed=seed*16807%2147483647)/2147483647
function gradient(a,colors){colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a}
function oval(x,y,r,h,color,stroke=0,start=0,end=Math.PI*2){
 g.beginPath();g.ellipse(x,y,r,h,0,start,end)
 if(stroke){g.strokeStyle=color;g.lineWidth=stroke;g.stroke()}else{g.fillStyle=color;g.fill()}
}
g.fillStyle=gradient(g.createRadialGradient(546,220,25,546,220,530),['#ee896b','#884382','#342865','#16162f','#12132a']);g.fillRect(0,0,940,440)
for(let i=0;i<1300;i++){
 let x=r()*940,y=r()*440,s=r()**5*1.5+.2
 oval(x,y,s,s,'#fff9')
 if(i%65===0){oval(x,y,.7,5,'#fff');oval(x,y,4,.7,'#fff')}
}
g.save();g.translate(568,211);g.rotate(-.32)
for(let i=0;i<4;i++)oval(0,0,302+i*68,127+i*34,'#ffded448',.7)
function rings(start){
 for(let j=0;j<175;j++){
 let x=181+j*.57
 if(x>249&&x<259||x>267&&x<278)continue
 g.globalAlpha=.3+r()*.65
 oval(0,0,x,x*.206,x<204?'#e78898':x<245?'#ffe8b9':'#ffafa2',.9,start,start+Math.PI)
 }g.globalAlpha=1
}
rings(Math.PI)
g.save()
g.shadowBlur=55;g.shadowColor='#fbb79d'
oval(0,0,149,149,gradient(g.createLinearGradient(0,-148,0,135),['#fff3be','#ffb178','#fc6764','#9c396a','#401e61']))
g.shadowBlur=0;g.clip()
for(let i=0;i<170;i++){
 let y=r()*360-180
 g.globalAlpha=r()*.25
 oval(0,y-390,460,400,i%2?'#ffe3a3':'#ac224b',r()**4*18+1)
}
g.globalAlpha=1
oval(0,0,150,150,gradient(g.createRadialGradient(-125,-100,5,-90,-100,288),['#fffaba88','#ffec8a00','#58174930','#150e4bdf','#0c0b34']))
g.restore();rings(0);g.restore()
for(let [x,y,s] of [[302,124,21],[808,296,43],[402,364,10]]){
 oval(x,y,s,s,gradient(g.createRadialGradient(x-s*.63,y-s*.77,0,x,y,s*1.16),['#fffaca','#efa59f','#764f99','#1c143f','#080820']))
}
g.translate(364,274);g.rotate(-.58)
g.fillStyle=gradient(g.createLinearGradient(-141,0,0,0),['#77eaff00','#80f6ff','#ffffff'])
g.beginPath();g.moveTo(-150,0);g.lineTo(0,-6);g.lineTo(0,6);g.fill()
function hull(color,...points){g.fillStyle=color;g.beginPath();for(let p of points)g.lineTo(...p);g.fill()}
hull('#fff',[-6,-6],[42,0],[-6,8],[2,0]);hull('#7ac3eb',[-6,8],[42,0],[2,0]);hull('#fe6f59',[2,4],[-13,18],[21,3]);hull('#f88263',[2,-4],[-13,-18],[21,-3])
})()
