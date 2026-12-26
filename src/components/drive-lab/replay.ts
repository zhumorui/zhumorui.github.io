// Fictional traces in display coordinates. Both the scoreboard and playback
// use these times. The deadline truncates a trace, never changes its motion.
export const routes=[
  {name:'Straight road',finish:7,base:6,info:'Both cars follow the lane to the finish.'},
  {name:'Cross traffic',finish:13,base:4,hit:true,info:'A car crosses from the left. The baseline enters the junction too early.'},
  {name:'Bend',finish:8,base:7,info:'Both cars follow a gentle bend between trees.'},
  {name:'Clear crossing',finish:7,base:8,info:'The crossing stays clear. Both cars continue.'},
  {name:'Crosswalk',finish:12,base:4,hit:true,info:'The pedestrian clears the lane at 5 s. The new car waits until 8 s and finishes at 12 s.'},
  {name:'Lane change',finish:9,base:8,info:'Both cars move into the right lane.'},
  {name:'Parked van',finish:17,base:4,hit:true,info:'The baseline clips the van. The new car waits until 13 s before passing on the left.'},
  {name:'Roadworks',finish:9,base:9,info:'Both cars move left to pass a row of cones.'}
];
export const endTime=(i:number,n:number)=>n?routes[i].finish:routes[i].base;
export const outcome=(i:number,n:number,limit:number)=>!n&&routes[i].hit?1:endTime(i,n)>limit?2:0;
export const states=['Finished','Collision','Timeout'], colors=['#177467','#b64335','#995d0c'];
const sat=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>sat(v)**2*(3-2*sat(v));
const rounded=Math.round;
function pos(i:number,n:number,t:number){
  const r=routes[i],end=endTime(i,n);
  let y=187-175*sat(t/end);
  if(r.hit){
    const strike=i===6?125:i===1?116:110;
    if(!n)y=187-(187-strike)*sat(t/4);
    else y=187-45*sat(t/3)-130*sat((t-(end-4))/4);
  }
  let x=146;
  if(i===2)x+=30*Math.sin((y-12)*Math.PI/175);
  if(i===5)x-=40*smooth((y-60)/70);
  if((i===6&&n)||i===7)x-=43*smooth((148-y)/37)*smooth((y-24)/42);
  return {x,y};
}
export function paint(c:HTMLCanvasElement,i:number,n:number,t:number,limit:number){
  const g=c.getContext('2d')!;
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{
    g.fillStyle=color;g.fillRect(rounded(x),rounded(y),rounded(w),rounded(h));
  };
  const dot=(x:number,y:number,r:number,col:string)=>{
    g.beginPath();g.arc(rounded(x),rounded(y),r,0,Math.PI*2);g.fillStyle=col;g.fill();
  };
  const car=(x:number,y:number,a:number,body:string,van=false)=>{
    g.save();g.translate(rounded(x),rounded(y));g.rotate(a);
    rect(-10,-13,20,29,'#2b2c36');rect(-8,-16,16,32,'#322c3a');
    rect(-8,-14,16,28,body);rect(-6,-10,12,17,'#1a354d');
    rect(-7,-6,14,van?18:12,body);rect(-6,-6,12,2,'#ffffff80');
    for(const s of [-7,3]){rect(s,-14,4,2,'#fffbd0');rect(s,12,4,2,'#c9342a')}
    g.restore();
  };
  rect(0,0,254,200,'#87ae68');
  for(let a=0;a<80;a++)rect((a*71)%254,(a*a*7)%199,4,2,'#a8c469');
  for(let y=0;y<200;y++){
    const d=i===2?30*Math.sin((y-12)*Math.PI/175):0;
    rect(70+d,y,112,1,'#d8bd91');rect(77+d,y,98,1,'#f6e7b9');rect(80+d,y,92,1,'#474e5d');
    if(y%15<8)rect(125+d,y,2,1,'#ffe699');
  }
  for(let k=0;k<12;k++){
    const x=(k%2?221:19)+((k*33)%28)-7,y=k*19%201;
    dot(x+4,y+3,14,'#567352');dot(x,y,13,'#375c42');dot(x-2,y-3,11,k%3?'#488055':'#bd6831');
    dot(x-4,y-7,7,k%3?'#79a842':'#f9ad3c');
  }
  if(i===1){
    rect(0,62,254,75,'#efdcb1');rect(0,66,254,67,'#474e5d');
    for(let x=0;x<254;x+=15)rect(x,99,8,2,'#ffe699');
    car(146+38*(Math.min(t,8)-4),92,Math.PI/2,'#ef7971');
  }
  if([3,4].includes(i)){
    for(let x=81;x<171;x+=10)rect(x,84,6,20,'#f4ecd9');
    rect(128,117,40,3,'#eee4d5');
    if(i===4){
      const px=Math.min(191,Math.max(61,146+(t-4)*26));
      dot(px,94,6,'#30222d');rect(px-5,91,10,6,'#ffb04a');dot(px,94,4,'#532819');
      rect(px-7,94,3,Math.sin(t*10)*3+3,'#ffd999');rect(px+4,94,3,3-Math.sin(t*10)*3,'#ffd999');
    }
  }
  if(i===6) car(149,94,0,'#dcd7b8',true);
  if(i===7)for(let y=76;y<105;y+=12){rect(143,y,12,5,'#f27b24');rect(146,y-3,6,4,'#ffdea5')}
  const time=Math.min(t,endTime(i,n),limit);
  for(let s=0;s<time;s+=.16){
    const p=pos(i,n,s);dot(p.x,p.y,1.8,n?'#ffd393':'#78d4ff')
  }
  const p=pos(i,n,time),q=pos(i,n,time+.03),z=pos(i,n,Math.max(time-.03,0));
  car(p.x,p.y,Math.atan2(q.x-z.x,z.y-q.y||.0001),n?'#ff9a30':'#3bbcf4');
  const status=outcome(i,n,limit);
  if(t>=Math.min(limit,endTime(i,n))&&status){
    g.strokeStyle=status===1?'#ff5e4e':'#ffce52';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y,23,0,2*Math.PI);g.stroke();
  }
}
