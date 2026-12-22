function flight(planets,angle,power,gate){
 let x=74,y=240,vx=power*.065*Math.cos(angle*Math.PI/180),vy=-power*.065*Math.sin(angle*Math.PI/180),path=[]
 for(let i=0;i<800;i++){
  path.push([x,y])
  if(gate&&Math.hypot(x-gate[0],y-gate[1])<23)return {path,win:true}
  if(x<0||y<0||x>960||y>480)break
  for(let [a,b,r] of planets){
   let d=Math.hypot(a-x,b-y)
   if(d<r+5)return {path}
   let k=16*r/d**3
   vx+=(a-x)*k;vy+=(b-y)*k
  }
  x+=vx;y+=vy
 }
 return {path}
}
