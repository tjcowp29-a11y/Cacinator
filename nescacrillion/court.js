(()=>{
'use strict';
const canvas=document.getElementById('court'),W=900,H=440,HOOP={x:770,y:153},retro=window.NescacrillionRetro||null,pixelRatio=retro?.scale??1;const pixelScene=retro?document.createElement('canvas'):canvas,display=canvas.getContext('2d');let ctx=pixelScene.getContext('2d');const courtCache=document.createElement('canvas');courtCache.width=Math.ceil(W*pixelRatio);courtCache.height=Math.ceil(H*pixelRatio);let courtCached=false;
const plays={
  0:{title:'Shot clock violation',subtitle:'Referee whistle · No answer',duration:3000,icon:'◯'},
  10:{title:'Common ball',subtitle:'Babacar Pouye · Dunk',name:'POUYE',number:'23',school:'BATES',color:'#852142',trim:'#fff0e5',skin:'#56362a',hair:'#211b19',shoe:'#f4f4f0',duration:2300,icon:'−'},
  30:{title:'Jarrell middy',subtitle:'Jarrel Okorougo · Trinity #22 · 30 points',name:'OKOROUGO',number:'22',school:'TRINITY',color:'#fbfaf4',trim:'#193f63',ink:'#153452',skin:'#815538',hair:'#241b19',tights:true,shoe:'#17638b',duration:3350,icon:'🏀'},
  60:{title:'Three ball',subtitle:'Dylan Reilly · Tufts #3 · 60 points',name:'REILLY',number:'3',school:'TUFTS',lefty:true,color:'#f7f4ed',trim:'#4a9bd2',ink:'#246593',skin:'#edc09f',hair:'#29241e',duration:3700,icon:'🎯'},
  85:{title:'Max Poulton heave',subtitle:'Max Poulton · Colby #1 · 85 points',name:'POULTON',number:'1',school:'COLBY',color:'#295d96',trim:'#e8edf5',skin:'#f2c6a7',hair:'#c5a05a',duration:3850,icon:'🔥'},
  100:{title:'One in a NESCACrillion',subtitle:'Henry Vetter · Trinity #3 · Championship three',name:'VETTER',number:'3',school:'TRINITY',color:'#fbfaf4',trim:'#152e49',ink:'#152e49',shoe:'#1c3a64',skin:'#e6b58e',hair:'#302720',duration:5100,icon:'🏆'}
};
// Clip tails are allowed to finish naturally without slowing the ball or locking Next.
const REACTION_END_MS={0:3000,10:3932,30:5083,60:5875,85:8532,100:11588};
for(const tier of Object.keys(plays))plays[tier].reactionDuration=REACTION_END_MS[tier];
let clockActive=false,crowdRaf=0,crowdPressure=0,crowdPhase=0,crowdStart=0,crowdLast=0;
let raf=0,serial=0,last=null,pending=null,lastFrame={tier:0,t:0,idle:true,reduced:false},ratio=1,viewportW=matchMedia('(max-width:620px)').matches?720:W;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)},part=(t,a,b)=>clamp((t-a)/(b-a)),E=(t,a,b)=>smooth(part(t,a,b)),sin=Math.sin,PI=Math.PI;
const BALL_RADIUS=retro?.ballRadius??13.5;
const P=(x,y)=>({x,y}),lerpP=(a,b,t)=>P(mix(a.x,b.x,t),mix(a.y,b.y,t));
function line(pts,color,width=3){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()}
function poly(pts,fill,edge,width=1.5){ctx.fillStyle=fill;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}}
function ellipse(x,y,rx,ry,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,PI*2);ctx.fill()}
function text(x,y,txt,size,color='#fff',align='left',weight=800){if(retro)return retro.text(ctx,x,y,txt,size,color,align);ctx.font=Math.min(900,weight)+' '+size+'px system-ui, sans-serif';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(txt,x,y)}
function radial(x,y,r,a,b){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function fill(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function arc(x,y,rx,ry,start,end,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,start,end);ctx.stroke()}
// Cacinator Fieldhouse. A compact illustrated gym, not photorealism:
// ink-dark stands, forest paint, honey maple, and a warm spotlight on the play.
const ARENA={ink:'#132b30',back:'#15383b',dark:'#0a272b',forest:'#20584e',gold:'#e6bb68',cream:'#fff1cf'};
function fieldhouseCrowd(t,energy=0,pulse=false,tier=0){
 if(retro)return retro.crowd(ctx,t,energy,pulse,tier);
 const stage=ctx.createLinearGradient(0,0,0,100);stage.addColorStop(0,'#0d282d');stage.addColorStop(1,'#24484a');fill(0,0,W,100,stage);
 // Architecture and recessed rafters.
 for(let i=0;i<6;i++){const x=i*164-25;fill(x,0,12,95,'#112e33');fill(x+12,0,3,90,'#345355');line([[x+15,2],[x+120,18]],'#28464a',4)}
 fill(0,0,W,5,'#0c2025');fill(0,15,W,4,'#203a3c');
 const palette=['#526e70','#7b9b91','#dabc7d','#b7d5c7','#557c91','#a7645c','#668a6c','#d2d9c6','#7b6a99'];
 for(let r=0;r<3;r++){
  const yy=27+r*23;
  fill(0,yy+11,W,7,r%2?'#142f33':'#193b3f');fill(0,yy+11,W,1,'#63847c');
  for(let i=0;i<37;i++){
   const x=8+i*25+(r%2)*9,seed=(i*17+r*13)%29;
   if(Math.abs(x-150)<14||Math.abs(x-722)<14)continue;
   const phase=t*(pulse?PI*4:10.5)-i*.28+r*.83,rock=.5+.5*sin(phase);
   const threshold=((i*13+r*7)%17)/17,raising=energy>.12&&threshold<energy*.93;
   const lift=energy*(pulse?2.7+3*rock:4+4*sin(i*.7+t*10.5));
   const y=yy+sin(i*4.8+r)*2-lift,skin=['#bc8f65','#78513a','#d1a67f','#896745','#e0ba8f'][(i+r)%5];
   const jersey=palette[(i*13+r*5)%palette.length],body=seed%4===0?jersey:seed%4===1?'#294c4c':jersey;
   if(raising){
    const h=5+11*(pulse?rock:Math.max(0,sin(phase))),sway=2*sin(phase*.5);
    for(const side of [-1,1]){
     const x1=x+side*3,x2=x+side*7,handX=x+side*(10+rock*2)+sway,handY=y+1-h;
     line([[x1,y+7],[x2,y+3-h*.55]],body,4.4);
     line([[x2,y+3-h*.55],[handX,handY]],skin,3);
     ellipse(handX,handY,1.7,1.7,skin);
    }
   }
   // Different clothes, faces, caps and occasional signs as intentional silhouettes.
   ctx.beginPath();ctx.moveTo(x-6.4,y+12);ctx.lineTo(x-6,y+7);ctx.quadraticCurveTo(x-5.2,y+3.8,x-2,y+3.5);
   ctx.lineTo(x+2,y+3.5);ctx.quadraticCurveTo(x+5.6,y+4.2,x+6.1,y+7);ctx.lineTo(x+6.5,y+12);ctx.closePath();ctx.fillStyle=body;ctx.fill();
   if(seed%6===0)line([[x-5,y+9],[x+5,y+9]],'#e9dfba90',1.3);
   ellipse(x,y,4.2,4.8,skin);
   if(seed%5===0){poly([[x-5,y-2],[x-4,y-5],[x+3,y-5],[x+6,y-1],[x+1,y-1]],'#d8bb7c')}
   else if(seed%3!==0){ctx.beginPath();ctx.ellipse(x,y-1.7,4.3,3.3,0,PI,2*PI);ctx.fillStyle=['#2b302b','#54403a','#312b2c','#a7885f'][(r+i)%4];ctx.fill()}
   if(raising&&tier>=85&&seed%11===0){const z=y-14-5*rock;line([[x+9,y+2],[x+9,z]],'#efe2bd',1);poly([[x+9,z],[x+23,z+2],[x+19,z+6],[x+9,z+5]],tier===85?'#b88bf1':'#ffcf6a')}
  }
 }
 // Painted aisles and rails behind the arena.
 for(const x of [150,722]){
  poly([[x-15,18],[x+15,18],[x+19,93],[x-19,93]],'#173337');
  for(let y=29;y<93;y+=12){line([[x-13,y],[x+13,y]],'#5f7974',1);fill(x-13,y+1,26,2,'#0b2528')}
  line([[x-16,19],[x-19,90]],'#95a797',1.6);line([[x+16,19],[x+19,90]],'#95a797',1.6)
 }
 // LED strips use soft light with a strong architectural edge.
 for(let i=0;i<6;i++){const x=43+i*163;fill(x-23,4,46,5,'#102729');fill(x-19,5,38,2,'#f6ddb1');poly([[x-18,8],[x+18,8],[x+70,89],[x-70,89]],'#fff4ce0c')}
 fill(0,88,W,7,'#112e32');line([[0,88],[W,88]],'#c4a873',1.8);
}
function court(t,energy=0){
 if(retro)return retro.court(ctx,t,energy);
 ctx.clearRect(0,0,W,H);fieldhouseCrowd(t,energy);
 fill(0,95,W,5,'#e4be75');
 // Alternating parquet squares; consistent planks, seams and distinctive
 // alternating grain, not flat, diagonal or random-looking stripes.
 fill(0,100,W,340,'#d9a765');
 const wood=['#e0b37a','#d9a96d','#e6b982','#d8a66d','#dfb075','#e4b47b'];
 for(let row=0;row<8;row++)for(let col=0;col<20;col++){
   const x=col*46,y=100+row*46,vertical=(row+col)%2===0;
   for(let i=0;i<5;i++){
    const seed=(row*31+col*17+i*3)%wood.length;
    if(vertical){fill(x+i*9.2,y,9.2,46,wood[seed]);line([[x+i*9.2,y],[x+i*9.2,y+46]],'#985e3b33',.65)}
    else{fill(x,y+i*9.2,46,9.2,wood[seed]);line([[x,y+i*9.2],[x+46,y+i*9.2]],'#985e3b33',.65)}
    if(i%2===0){const d=(row*7+col*5+i*13)%15;
     if(vertical)line([[x+i*9.2+5,y+3+d],[x+i*9.2+5.7,y+28+d/2]],'#885f3920',.55);
     else line([[x+3+d,y+i*9.2+4],[x+31+d/2,y+i*9.2+4.6]],'#885f3920',.55)
    }
   }
   ctx.strokeStyle='#9d6d444b';ctx.lineWidth=.7;ctx.strokeRect(x,y,46,46)
 }
 // Large, very soft pool of light makes the inked athletes easy to read.
 const glow=ctx.createLinearGradient(0,100,0,440);glow.addColorStop(0,'#ffe4b52a');glow.addColorStop(.55,'#ffedc31b');glow.addColorStop(1,'#79421c16');fill(0,100,W,340,glow);
 fill(815,100,85,340,'#24574f');fill(0,416,900,24,'#24574f');
 const paint=ctx.createLinearGradient(640,193,815,329);paint.addColorStop(0,'#3e7161');paint.addColorStop(1,'#214f48');fill(640,193,175,136,paint);
 // Thin gold trim, bright consistent floor markings, solid lane.
 line([[815,100],[815,416],[0,416]],'#b99151',5);ctx.strokeStyle='#fff3cf';ctx.lineWidth=2.6;ctx.strokeRect(1,101,814,315);
 line([[125,101],[125,416]],'#fff3cf',2.6);arc(125,258,91,72,0,PI*2,'#fff3cf',2.6);
 ctx.strokeStyle='#fff3cf';ctx.lineWidth=2.7;ctx.strokeRect(640,193,175,136);
 arc(640,261,63,68,PI/2,3*PI/2,'#fff3cf',2.7);ctx.setLineDash([7,8]);arc(640,261,63,68,-PI/2,PI/2,'#fff3cf',2.1);ctx.setLineDash([]);
 ctx.beginPath();ctx.moveTo(815,130);ctx.lineTo(720,130);ctx.bezierCurveTo(370,130,370,391,720,391);ctx.lineTo(815,391);ctx.strokeStyle='#fff3cf';ctx.lineWidth=2.7;ctx.stroke();
 arc(778,261,47,38,PI/2,3*PI/2,'#fff3cf',2.5);line([[778,223],[815,223]],'#fff3cf',2.5);line([[778,299],[815,299]],'#fff3cf',2.5);
 for(let i=0;i<3;i++){let x=671+i*25;line([[x,193],[x,187]],'#fff3cf',2.4);line([[x,329],[x,335]],'#fff3cf',2.4)}
 // CAC wordmark vertical in the restricted area, screened into the pine paint.
 ctx.save();ctx.translate(770,261);ctx.rotate(PI/2);ctx.textBaseline='middle';text(0,0,'CAC',26,'#e9d5a1','center',950);ctx.restore();
 // Portable stanchion: thick illustrated perimeter, padded base, struts and a glass backboard.
 ellipse(856,323,40,8,'#20373775');
 poly([[821,294],[880,290],[895,307],[895,319],[827,320],[814,307]],'#17383c','#10262b',2.5);
 poly([[821,294],[880,290],[895,307],[834,309]],'#577771','#132b30',1.7);
 ellipse(831,321,7,4,'#10262b');ellipse(883,320,7,4,'#10262b');
 line([[866,298],[847,139],[800,120]],'#132b30',16);line([[866,298],[847,139],[800,120]],'#7d9791',11.5);line([[868,296],[849,140],[801,119]],'#b7cbbe',2.5);
 poly([[850,168],[866,164],[882,299],[857,304]],'#286054','#132b30',2.6);
 line([[855,178],[870,291]],'#6a9a84',2);
 ctx.save();ctx.translate(869,239);ctx.rotate(-PI/2-.1);text(0,0,'CAC',11,'#f3e5b9','center',900);ctx.restore();
 poly([[777,111],[803,102],[807,103],[807,162],[803,164],[777,173]],'#314e50','#132b30',2);
 const glass=ctx.createLinearGradient(778,108,803,170);glass.addColorStop(0,'#e8f8e6ca');glass.addColorStop(1,'#b9d4c2a3');
 poly([[777,111],[803,102],[803,161],[777,170]],glass,'#fff7d9',2.5);
 line([[778,113],[801,105]],'#f9fff4',1.1);poly([[780,132],[792,128],[792,151],[780,155]],'#ecf4d32a','#fff9e3',1.8);
 line([[795,154],[780,157]],'#1b2b2d',3.8);line([[794,153],[774,153]],'#d55730',4.5);arc(HOOP.x,HOOP.y,25,7,PI,PI*2,'#ce512b',5);
}
function net(t,hit,impact){
 // Actual crossing diamond weave: rows narrow toward the base and react
 // to the ball with a damped ripple rather than a whole-net translation.
 const dt=hit?Math.max(0,t-impact):0,kick=hit?Math.exp(-dt*11):0;
 const ring=(row,i)=>{
  const q=row/4,a=i/10*PI*2+(row%2)*PI/10;
  const passage=hit?E(dt,0,.032)*(1-E(dt,.09,.22)):0;
  const rx=mix(23,11,q)*(1+kick*.22*q)+4.4*passage*q,ry=mix(4.4,2.1,q);
  const sway=hit?Math.sin(dt*45-q*2.1)*kick*q*5:0;
  return [770+Math.cos(a)*rx+sway,154+q*(30+kick*9)+Math.sin(a)*ry];
 };
 // Dark back strands, bright front strands. Closed at the top, open bottom.
 for(const side of [0,1])for(let row=0;row<4;row++)for(let i=0;i<10;i++){
  const a=i/10*PI*2;
  if((Math.sin(a)>=0?1:0)!==side)continue;
  const offset=row%2?1:0;
  const p=ring(row,i),p1=ring(row+1,(i+offset+10)%10),p2=ring(row+1,(i+offset+9)%10);
  line([p,p1],side?'#fff9e7e0':'#ece5d289',side?1.35:1.0);
  line([p,p2],side?'#fff9e7d6':'#d9d6c882',side?1.25:.95);
 }
 arc(770,153,25,7,0,PI,'#b3441f',5);arc(770,152,25,7,0,PI,'#ffa06a',1.35);
}
const POSE={
 ready:{lean:0,crouch:6,lr:[-13,-66,-23,-49],rr:[16,-65,30,-49],knees:[-12,-23,16,-24],feet:[-21,0,22,0]},
 low:{lean:.12,crouch:15,lr:[-21,-64,-30,-42],rr:[24,-60,31,-29],knees:[-19,-25,23,-24],feet:[-29,0,29,0]},
 runA:{lean:.16,crouch:4,lr:[-20,-72,-31,-90],rr:[22,-62,29,-43],knees:[-14,-24,31,-35],feet:[-38,-1,11,-18]},
 runB:{lean:.13,crouch:2,lr:[-21,-64,-28,-41],rr:[18,-82,30,-88],knees:[-4,-38,21,-21],feet:[-20,-22,30,0]},
 crossoverR:{lean:.11,crouch:18,lr:[-17,-70,-9,-60],rr:[28,-60,34,-27],knees:[-22,-26,24,-22],feet:[-34,0,28,0]},
 crossoverL:{lean:-.07,crouch:19,lr:[-25,-62,-29,-27],rr:[24,-66,13,-52],knees:[-22,-24,19,-24],feet:[-29,0,29,0]},
 catch:{lean:.04,crouch:10,lr:[3,-81,33,-66],rr:[21,-75,36,-65],knees:[-15,-23,16,-23],feet:[-22,0,25,0]},
 gather:{lean:0,crouch:16,lr:[-4,-75,18,-72],rr:[21,-70,22,-72],knees:[-16,-22,17,-23],feet:[-25,0,25,0]},
 set:{lean:-.025,crouch:7,lr:[-7,-93,16,-113],rr:[23,-88,20,-116],knees:[-9,-25,14,-26],feet:[-15,0,20,0]},
 release:{lean:-.045,crouch:0,lr:[-27,-108,-24,-128],rr:[20,-119,29,-148],knees:[-9,-27,12,-26],feet:[-13,-3,15,-1]},
 follow:{lean:-.04,crouch:0,lr:[-25,-85,-26,-64],rr:[21,-123,29,-144],knees:[-11,-27,12,-25],feet:[-14,0,20,0]},
 titleRelease:{lean:-.035,crouch:0,lr:[-25,-119,-21,-144],rr:[19,-120,20,-148],knees:[-8,-27,10,-27],feet:[-12,-2,13,-2]},
 titleFollow:{lean:-.035,crouch:0,lr:[-25,-119,-22,-146],rr:[19,-120,21,-146],knees:[-9,-26,11,-26],feet:[-13,0,15,0]},
 leftCatch:{lean:.04,crouch:10,lr:[-12,-77,8,-69],rr:[23,-76,24,-60],knees:[-15,-23,16,-23],feet:[-22,0,25,0]},
 leftGather:{lean:0,crouch:16,lr:[-11,-79,8,-77],rr:[23,-78,24,-67],knees:[-16,-22,17,-23],feet:[-25,0,25,0]},
 leftSet:{lean:-.025,crouch:7,lr:[-15,-96,11,-124],rr:[22,-102,25,-121],knees:[-9,-25,14,-26],feet:[-15,0,20,0]},
 leftRelease:{lean:-.035,crouch:0,lr:[-22,-105,-20,-123],rr:[26,-118,31,-146],knees:[-9,-27,12,-26],feet:[-13,-3,15,-1]},
 leftFollow:{lean:-.035,crouch:0,lr:[-27,-75,-27,-54],rr:[26,-118,31,-146],knees:[-11,-27,12,-25],feet:[-14,0,20,0]},
 leftLand:{lean:-.01,crouch:3,lr:[-27,-72,-27,-52],rr:[26,-118,31,-146],knees:[-12,-24,14,-24],feet:[-16,0,21,0]},
 finish:{lean:0,crouch:9,lr:[-25,-63,-34,-54],rr:[21,-74,35,-76],knees:[-13,-23,16,-23],feet:[-23,0,24,0]},
 dunkGather:{lean:.06,crouch:13,lr:[-32,-74,-45,-69],rr:[29,-87,36,-112],knees:[-17,-25,24,-28],feet:[-22,0,12,-5]},
 dunkReach:{lean:.025,crouch:0,lr:[-34,-83,-51,-66],rr:[31,-120,46,-145],knees:[-24,-36,20,-23],feet:[-35,-13,21,-4]},
 dunkHang:{lean:.035,crouch:0,lr:[-35,-74,-47,-57],rr:[34,-109,46,-132],knees:[-21,-35,26,-35],feet:[-30,-12,35,-20]},
 sideLoad:{lean:-.17,crouch:9,lr:[-19,-75,-33,-64],rr:[30,-69,48,-91],knees:[-18,-25,20,-23],feet:[-24,0,27,0]},
 sideSweep:{lean:.05,crouch:1,lr:[-22,-68,-36,-49],rr:[40,-90,59,-110],knees:[-15,-28,18,-28],feet:[-27,-3,21,0]},
 sideRelease:{lean:.08,crouch:0,lr:[-24,-68,-33,-49],rr:[39,-86,57,-108],knees:[-15,-27,17,-25],feet:[-23,-2,24,0]},
 sideFollow:{lean:.15,crouch:0,lr:[-21,-65,-30,-49],rr:[38,-91,48,-118],knees:[-12,-28,14,-26],feet:[-17,0,22,0]},
 celebrate:{lean:-.03,crouch:0,lr:[-30,-111,-45,-139],rr:[29,-113,47,-140],knees:[-12,-25,15,-26],feet:[-21,0,23,0]},
 shrug:{lean:0,crouch:3,lr:[-28,-74,-44,-81],rr:[29,-75,45,-82],knees:[-12,-23,15,-24],feet:[-21,0,22,0]}
};
function blend(a,b,t){const ret={};for(const k of Object.keys(a))ret[k]=Array.isArray(a[k])?a[k].map((x,i)=>mix(x,b[k][i],t)):mix(a[k],b[k],t);return ret}
function track(keys,t){
 for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){
  const j=i-1,a=POSE[keys[j][1]],b=POSE[keys[i][1]],prev=j>0?POSE[keys[j-1][1]]:a,next=i+1<keys.length?POSE[keys[i+1][1]]:b;
  const dt=keys[i][0]-keys[j][0],u=part(t,keys[j][0],keys[i][0]),dt0=j>0?keys[j][0]-keys[j-1][0]:dt,dt2=i+1<keys.length?keys[i+1][0]-keys[i][0]:dt;
  const slope=(x,y)=>x*y>0?2*x*y/(x+y):0;
  function hermite(v0,v1,v2,v3){const d=(v2-v1)/dt,m1=j>0?slope((v1-v0)/dt0,d):0,m2=i+1<keys.length?slope(d,(v3-v2)/dt2):0,u2=u*u,u3=u2*u;
   return clamp((2*u3-3*u2+1)*v1+(u3-2*u2+u)*dt*m1+(-2*u3+3*u2)*v2+(u3-u2)*dt*m2,Math.min(v1,v2),Math.max(v1,v2))
  }
  const result={};for(const k of Object.keys(a))result[k]=Array.isArray(a[k])?a[k].map((_,n)=>hermite(prev[k][n],a[k][n],b[k][n],next[k][n])):hermite(prev[k],a[k],b[k],next[k]);return result
 }
 return POSE[keys.at(-1)[1]]
}
const TIMELINES={
 10:{keys:[[0,'runA'],[.10,'runB'],[.20,'runA'],[.30,'dunkGather'],[.44,'dunkReach'],[.5,'dunkReach'],[.57,'dunkHang'],[.7,'finish'],[.85,'shrug'],[1,'shrug']],release:.50,sink:.54,start:492,end:718,ground:349,scale:1.08},
 30:{keys:[[0,'low'],[.10,'crossoverR'],[.22,'crossoverL'],[.32,'gather'],[.42,'set'],[.52,'release'],[.66,'follow'],[.78,'finish'],[1,'ready']],release:.52,sink:.75,start:490,end:550,ground:350,scale:1.20},
 60:{keys:[[0,'ready'],[.14,'leftCatch'],[.18,'leftGather'],[.24,'leftSet'],[.30,'leftRelease'],[.42,'leftFollow'],[.57,'leftLand'],[1,'leftLand']],release:.30,sink:.75,start:382,end:418,ground:350,scale:1.18},
 85:{keys:[[0,'runA'],[.10,'runB'],[.20,'runA'],[.31,'sideLoad'],[.38,'sideSweep'],[.40,'sideRelease'],[.54,'sideFollow'],[.65,'finish'],[.81,'ready'],[1,'celebrate']],release:1050/3150,sink:2170/3150,start:192,end:318,ground:365,scale:1.16},
 100:{keys:[[0,'ready'],[.10,'catch'],[.19,'gather'],[.28,'set'],[.35,'titleRelease'],[.51,'titleFollow'],[.66,'finish'],[.75,'celebrate'],[1,'celebrate']],release:.35,sink:.68,start:335,end:366,ground:350,scale:1.21}
};
// Drive, stop and landing poses use the same floor as the ball bounces.
// The horizontal positions below are world-space foot plants. Moving the
// pelvis does not drag a planted shoe across the varnish.
function footwork(tier,t,pose,x,scale){
 const snap=(lo,hi)=>E(t,lo,hi);
 const land=(beat,width)=>Math.max(0,sin(PI*part(t,beat,beat+width)));
 let lean=pose.lean,crouch=pose.crouch,feet=pose.feet.slice(),knees=pose.knees.slice();
 const plant=(a,b)=>[(a-x)/scale,0,(b-x)/scale,0];
 if(tier===10){
  const u=part(t,0,.125),v=part(t,.105,.26),w=part(t,.245,.37);
  const a=sin(PI*u),b=sin(PI*v),c=sin(PI*w);
  if(t<.26){
   feet=plant(472+80*smooth(u),519+86*smooth(v));
   feet[1]=-17*a;feet[3]=-20*b;
   knees=[-10+20*a,-23-13*a,12+19*b,-22-17*b];
   crouch=7-4*(a+b)+10*snap(.18,.255);
   lean=.16+.045*b;
  }else{
   const up=snap(.26,.431)*(1-snap(.54,.706)),bend=land(.71,.13);
   // Lead knee drives, the trailing foot folds back, both feet land.
   feet=[mix((552-603)/scale,-21,snap(.26,.33))-16*up,-19*up-4*c,
    mix((605-603)/scale,19,snap(.26,.35))+11*up,-32*up];
   knees=[-13-7*up,-24-4*up,16+21*up,-23-26*up];
   crouch=17*(1-snap(.26,.35))+15*bend+3*snap(.8,.94);
   lean=.17*(1-snap(.26,.42))+.052*bend;
  }
 }else if(tier===30){
  const plantStep=snap(.13,.255),jab=snap(0,.114),back=snap(.275,.414);
  feet=plant(462+52*plantStep+7*back,516+36*jab+33*snap(.245,.350)-18*back);
  feet[1]=-10*land(.13,.125);feet[3]=-8*land(0,.114)-5*land(.27,.09);
  const fade=snap(.36,.48)*(1-snap(.57,.715)),bend=land(.71,.135);
  feet[1]-=7*fade;feet[3]-=3*fade;
  knees=[-17+10*plantStep-10*back,-22-7*land(.13,.125),24-8*back+7*fade,-23-5*jab+3*back];
  lean=.115*(1-snap(.06,.23))+.075*land(.25,.13)-.068*fade+.095*bend;
  crouch=14+5*land(.05,.19)-14*snap(.32,.437)+12*bend+4*snap(.75,.92);
 }else{
  const lefty=tier===60,load=lefty?.18:.195,up=lefty?.295:.35,down=lefty?.49:.56;
  const lift=snap(load,up),landed=snap(down-.075,down);
  const tuck=lift*(1-landed),bend=land(down,.125);
  const step=snap(.008,load*.54),trail=snap(load*.46,load);
  const a=lefty?382:335,d=lefty?16:20;
  feet=plant(a-22+28*trail+d*lift,a+21+26*step+d*lift);
  feet[1]=-11*land(load*.46,load*.54)-7*tuck;
  feet[3]=-9*land(.008,load*.54)-2*tuck;
  knees=[-11+4*tuck,-24-7*land(load*.46,load*.54),14+4*tuck,-25-6*land(.008,load*.54)];
  crouch=(6+11*snap(.07,load))*(1-lift)+12*bend+3*snap(down+.08,down+.18);
  lean=.09*land(.03,load+.05)-(lefty?.022:.04)*tuck+.075*bend;
 }
 return {...pose,lean,crouch,feet,knees}
}

function playerFrame(tier,t){
 const c=TIMELINES[tier],basePose=track(c.keys,t),reflectShot=tier===30||tier===100,mirror=arr=>[-arr[0],arr[1],-arr[2],arr[3]],pose=reflectShot?{...basePose,lr:mirror(basePose.rr),rr:mirror(basePose.lr)}:basePose,move=tier===10?.65*E(t,0,.43)+.35*E(t,.375,.5):tier===85?E(t,0,.31):E(t,0,tier===30?.36:.23),x=!retro||tier===85?mix(c.start,c.end,move):
  tier===10?492+111*part(t,0,.26)+115*(1-(1-part(t,.26,.51))**1.18):
  tier===30?490+28*E(t,0,.105)+40*E(t,.105,.323)-15*E(t,.372,.69):
  c.start+27*E(t,.01,tier===60?.18:.195)+(tier===60?16:20)*E(t,tier===60?.19:.22,tier===60?.49:.56);
 let jump=0,jA=tier===10?.28:tier===85?.30:tier===30?.37:tier===60?.19:.22,jB=tier===10?.71:tier===85?.59:tier===30?.71:tier===60?.49:.56;
 if(t>jA&&t<jB)jump=(tier===10?40:tier===85?30:37)*sin(PI*part(t,jA,jB));
 if(tier===100&&t>.72)jump=14*Math.max(0,sin((t-.72)*PI*14));
 const ground=c.ground-(tier===10?12*move:0);
 return {x,ground,jump,pose:retro&&tier!==85?footwork(tier,t,pose,x,c.scale):pose,scale:c.scale,t,reflectShot,tier};
}
function rig(f){const a=f.pose,theta=a.lean,co=Math.cos(theta),si=Math.sin(theta),hipY=-48+a.crouch;
 const b=(x,y)=>[x*co-(y+48)*si,hipY+x*si+(y+48)*co];
 const world=(x,y)=>P(f.x+x*f.scale,f.ground-f.jump+y*f.scale);
 return {b,world,hipY,right:b(a.rr[2],a.rr[3]),left:b(a.lr[2],a.lr[3])};
}
function limb(pts,skin,width=9){line(pts,'#26231f',width+3);line(pts,skin,width);line(pts.slice(0,2),'#ffffff14',2)}
// A limb and its hand share one outline. Paint every outer shape first, then
// the skin, so the palm never erases the arm's cap or leaves an open seam.
function articulatedArm(shoulder,elbow,palm,skin,{width=9.5,finger=null,handSize=9,shade='#26231f'}={}){
 const upper=[shoulder,elbow],lower=[elbow,palm];
 const shapes=(outline)=>{
  const extra=outline?2.6:0,col=outline?shade:skin;
  line(upper,col,width+extra);line(lower,col,width*.83+extra);
  ellipse(palm[0],palm[1],(handSize+extra)/2,(handSize+extra)/2,col);
  if(finger)line([palm,...finger],col,3.6+extra);
 };
 shapes(true);shapes(false);
 // Subtle elbow/forearm highlights stay inside the silhouette.
 const mid=[mix(shoulder[0],elbow[0],.75),mix(shoulder[1],elbow[1],.75)];
 line([shoulder,mid],'#ffffff13',1.4);
}
// Reilly faces the viewer in his TUFTS jersey: the shooting arm attached to
// the viewer-right shoulder is his anatomical LEFT. Each hand is a wrist,
// palm, fingers and thumb, rather than a rounded cap or mirrored mitten.
function reillyArm(shoulder,elbow,wrist,skin,angle,guide=false){
 const upper=[shoulder,elbow],lower=[elbow,wrist],edge='#49382c';
 function handShape(outline){
  ctx.save();ctx.translate(wrist[0],wrist[1]);ctx.rotate(angle*PI/180);
  ctx.beginPath();ctx.moveTo(-3,-3.1);ctx.quadraticCurveTo(1,-3.6,4,-3.3);
  ctx.lineTo(8.5,-3.2);ctx.quadraticCurveTo(12.3,-3.1,12.5,-1.1);
  ctx.quadraticCurveTo(12.7,.4,10.7,1.5);ctx.lineTo(7.2,2.2);
  ctx.quadraticCurveTo(8,4.1,5.7,4.7);ctx.quadraticCurveTo(2.9,5.2,-.6,3.1);
  ctx.lineTo(-3,3.0);ctx.closePath();ctx.fillStyle=outline?edge:skin;ctx.fill();
  if(outline){ctx.strokeStyle=edge;ctx.lineWidth=2.4;ctx.lineJoin='round';ctx.stroke()}
  else{line([[8.1,-.8],[10.7,-.5]],'#a17356',.75);line([[2.2,2.4],[5.2,1.6]],'#b48263',.7)}
  ctx.restore();
 }
 line(upper,edge,12);line(lower,edge,10.1);handShape(true);
 line(upper,skin,9.5);line(lower,skin,7.7);handShape(false);
 line([[mix(shoulder[0],elbow[0],.2),mix(shoulder[1],elbow[1],.2)],[mix(shoulder[0],elbow[0],.78),mix(shoulder[1],elbow[1],.78)]],'#fff6df29',1.6);
}
// Fitted short-sleeve white compression shirt, attached to the upper-arm
// bone. Its closed silhouette and cuff follow every shooting pose.
function compressionSleeve(shoulder,elbow,width=9.5){
 const dx=elbow[0]-shoulder[0],dy=elbow[1]-shoulder[1],distance=Math.hypot(dx,dy);
 if(distance<.6)return;
 const length=Math.min(13,distance*.75),r=width*.56;
 ctx.save();ctx.translate(shoulder[0],shoulder[1]);ctx.rotate(Math.atan2(dy,dx));
 ctx.beginPath();ctx.moveTo(length,-r*.88);ctx.lineTo(0,-r);
 ctx.quadraticCurveTo(-r,-r,-r,0);ctx.quadraticCurveTo(-r,r,0,r);
 ctx.lineTo(length,r*.88);ctx.closePath();ctx.fillStyle='#fbfaf5';ctx.fill();
 ctx.strokeStyle='#344047';ctx.lineWidth=1.2;ctx.lineJoin='round';ctx.stroke();
 line([[length-1.3,-r*.76],[length-1.3,r*.76]],'#c7cdd0',.85);
 line([[.5,r*.65],[length-2.5,r*.54]],'#dfe4e5',1.05);
 ctx.restore();
}
function sneaker(x,y,color){poly([[x-5,y-6],[x+4,y-6],[x+7,y-1],[x+16,y+1],[x+17,y+5],[x-7,y+5]],color,'#222e27',1.2);line([[x-5,y+4],[x+16,y+4]],'#f8f3e4',2);line([[x+3,y-2],[x+7,y-1]],'#e4e5db',1)}
function athlete(p,f,opacity=1){
 const a=f.pose,{b,hipY}=rig(f),art=window.NescacrillionArt; if(!art)return;
 ctx.save();ctx.globalAlpha=opacity;
 // A broad ambient shadow plus tighter foot contact makes the planted
 // stance/jump read against the varnished floor.
 const shadowScale=1-Math.min(70,f.jump)/170;
 const sh=ctx.createRadialGradient(f.x+10,f.ground+6,2,f.x+10,f.ground+6,39*shadowScale);
 sh.addColorStop(0,'#392c2475');sh.addColorStop(1,'#392c2400');
 ellipse(f.x+10,f.ground+6,39*shadowScale,10,sh);
 for(const side of [0,2]){let px=f.x+a.feet[side]*f.scale,py=f.ground+3;
  ellipse(px+5,py,11.8*shadowScale,3.2,'#382b2440')}
 ctx.translate(f.x,f.ground-f.jump);ctx.scale(f.scale,f.scale);
 const legs=[-1,1].map(side=>{const i=side<0?0:2;return{hip:[side*9,hipY],knee:[a.knees[i],a.knees[i+1]],foot:[a.feet[i],a.feet[i+1]]}});
 const t=f.t??1,shootAngle=p.lefty?mix(mix(90,-75,E(t,0,.14)),31,E(t,.30,.36))*PI/180:undefined;
 const rightShot=(p.name==='VETTER'||p.name==='OKOROUGO')&&f.reflectShot,release=f.tier===100?.35:.52;
 const rightHandAngle=rightShot&&t>release-.12&&t<(f.tier===100?.81:.73)?mix(-80,42,E(t,release,release+.035))*PI/180:undefined;
 const guideAngle=p.lefty?mix(mix(99,-64,E(t,0,.14)),105,E(t,.30,.44))*PI/180:undefined;
 art.draw(ctx,p,{b,lean:a.lean,sprint:f.sprint,lift:E(t,0,.22)*(1-E(t,.69,.96)),legs,expression:t>(TIMELINES[f.tier]?.sink??.8)&&(p.name||f.hype)?'hype':'focus',phase:t,guideFront:!!p.lefty&&t<=.34,leftFront:rightShot,rightFar:rightShot,
  left:{shoulder:b(-17,-87),elbow:b(a.lr[0],a.lr[1]),wrist:b(a.lr[2],a.lr[3]),angle:rightShot?rightHandAngle:guideAngle},
  right:{shoulder:b(17,-87),elbow:b(a.rr[0],a.rr[1]),wrist:b(a.rr[2],a.rr[3]),angle:shootAngle}});
 ctx.restore();
}
function ball(x,y,spin,scale=1){if(retro)return retro.ball(ctx,x,y,spin,scale);ctx.save();ctx.translate(x,y);ctx.rotate(spin);ctx.scale(scale*BALL_RADIUS/10.6,scale*BALL_RADIUS/10.6);
 ellipse(0,0,10.6,10.6,'#ff963e');
 ctx.beginPath();ctx.moveTo(-8.8,5);ctx.quadraticCurveTo(0,8.4,8.8,-5);ctx.arc(0,0,10.3,-.5,2.63);ctx.closePath();ctx.fillStyle='#c95b24';ctx.fill();
 arc(0,0,10.6,10.6,0,PI*2,'#392b2a',1.8);line([[-10,0],[10,0]],'#512d24',1.45);
 arc(0,0,4.6,10,0,PI*2,'#512d24',1.35);arc(0,0,10,4.2,0,PI,'#512d24',1.1);
 arc(-1,-1,8.7,8.7,PI*1.10,PI*1.65,'#ffe0a6',1.3);ctx.restore();
}
// Hand identifiers in the rig are screen sides, not anatomical sides.
function hand(f,which='right',dx=0,dy=-3){if(retro&&window.CacArcadePlayers)return held(f);const rigged=rig(f),p=rigged[f.reflectShot?(which==='right'?'left':'right'):which];return rigged.world(p[0]+dx,p[1]+dy)}
function held(f){
 const r=rig(f),motion=window.CacArcadePlayers.pose(plays[f.tier].name,f.t,r.b);
 return r.world(...motion.ball)
}
function reillyHeldBall(f){if(retro&&window.CacArcadePlayers)return held(f);const r=rig(f),w=r.right;return r.world(w[0]+4.5,w[1]-13.5)}
function bez(a,b,c,d,u){const v=1-u;return P(v*v*v*a.x+3*v*v*u*b.x+3*v*u*u*c.x+u*u*u*d.x,v*v*v*a.y+3*v*v*u*b.y+3*v*u*u*c.y+u*u*u*d.y)}
// The three-pointer uses a monotone time warp: it slows gently across
// the apex without ever stopping, then accelerates into a steep swish.
const REILLY_WARP=.045,REILLY_END=P(752,20);
function reillyCurve(t){
 const c=TIMELINES[60],raw=part(t,c.release,c.sink);
 const u=raw+REILLY_WARP*Math.sin(2*PI*raw);
 const start=reillyHeldBall(playerFrame(60,c.release));
 return bez(start,P(mix(start.x,770,.38),-13),REILLY_END,HOOP,u);
}
function reillyDrop(t){
 const c=TIMELINES[60],dt=Math.max(0,t-c.sink);
 // Match the exact incoming tangent at the rim. The net gradually dampens
 // horizontal motion while the ball keeps descending without a speed reset.
 const k=(1+2*PI*REILLY_WARP)/(c.sink-c.release);
 const vx=3*(HOOP.x-REILLY_END.x)*k,vy=3*(HOOP.y-REILLY_END.y)*k;
 const g=730,floor=341-BALL_RADIUS,fall=(-vy+Math.sqrt(vy*vy+4*g*(floor-HOOP.y)))/(2*g);
 const x=HOOP.x+vx*.095*(1-Math.exp(-dt/.095));
 let y=HOOP.y+vy*dt+g*dt*dt;
 if(dt>fall){const u=dt-fall; y=floor-Math.max(0,310*u-4000*u*u)}
 return P(x,y);
}
function flight(tier,t){
 if(tier===60)return reillyCurve(t);
 const c=TIMELINES[tier],u=part(t,c.release,c.sink),start=hand(playerFrame(tier,c.release),'right',0,-5);
 if(tier===10)return bez(start,P(start.x,start.y+2),P(770,138),HOOP,u);
 const peak=tier===85?18:tier===100?31:70;
 return bez(start,P(mix(start.x,770,.34),peak),P(mix(start.x,770,.71),peak-12),HOOP,u);
}
function groundedBounce(a,b,u,floor){const mid=P(mix(a.x,b.x,.5),floor-BALL_RADIUS);return u<.5?P(mix(a.x,mid.x,u*2),mix(a.y,mid.y,Math.pow(u*2,1.5))):P(mix(mid.x,b.x,(u-.5)*2),mix(mid.y,b.y,1-Math.pow(1-(u-.5)*2,1.5)))}
function drop(tier,t){
 const c=TIMELINES[tier],dt=t-c.sink,prev=flight(tier,c.sink-.001),speedX=(HOOP.x-prev.x)/.001,speedY=(HOOP.y-prev.y)/.001,g=900,floor=341-BALL_RADIUS;
 const vy=Math.max(400,speedY),fall=(-vy+Math.sqrt(vy*vy+4*g*(floor-HOOP.y)))/(2*g);
 let y=HOOP.y+vy*dt+g*dt*dt;
 let x=HOOP.x+Math.min(29,speedX*.032)*(1-Math.exp(-dt/.032));
 if(dt>fall){
  const u=dt-fall,hop=tier===10?.198:.136;
  const z=Math.min(1,u/hop);
  y=floor-(tier===10?48:41)*4*z*(1-z);
  x-=u*129;
 }
 return P(x,y);
}
function positionBall(tier,t,f){
 const c=TIMELINES[tier];if(tier===60&&t>=c.sink)return reillyDrop(t);if(t>=c.sink)return drop(tier,t);
 if(t>=c.release)return flight(tier,t);
 const r=hand(f,'right');
 if(tier===30&&t<.32){const keys=[[0,'right'],[.105,'left'],[.22,'right'],[.32,'right']];for(let i=1;i<keys.length;i++){const [ta,ha]=keys[i-1],[tb,hb]=keys[i];if(t<=tb){const a=hand(playerFrame(tier,ta),ha),b=hand(playerFrame(tier,tb),hb);return groundedBounce(a,b,part(t,ta,tb),f.ground)}}}
 if(tier===60&&t<.14){const u=part(t,0,.14),start=playerFrame(60,0),end=reillyHeldBall(playerFrame(60,.14));return bez(P(start.x-195,start.ground-80),P(start.x-105,start.ground-125),P(end.x-18,end.y),end,u)}
 if(tier===60)return reillyHeldBall(f);
 if(tier===100&&t<.16){const u=part(t,0,.16),start=playerFrame(100,0),end=hand(playerFrame(tier,.16),'right');return bez(P(start.x-195,start.ground-80),P(start.x-110,start.ground-125),P(end.x-45,end.y),end,u)}
 if(tier===10&&t<.28){const a=t<.14?0:.14,b=a+.14;return groundedBounce(hand(playerFrame(tier,a)),hand(playerFrame(tier,b)),part(t,a,b),f.ground)}
 return r;
}
function trail(tier,t){
 const c=TIMELINES[tier];if(t<c.release||t>=c.sink||tier===10)return;
 const hot=tier===60,elite=tier===100;
 const length=elite?.131:hot?.114:.046,from=Math.max(c.release,t-length),samples=18,points=[];
 for(let i=0;i<=samples;i++)points.push(flight(tier,mix(from,t,i/samples)));
 const accent=elite?'#f4c661':hot?'#f7605d':'#68b5f5',core=elite?'#fff1b3':hot?'#ffe2ab':'#e6f5ff';
 // Taper at the tail, widen only just behind the live ball.
 const top=[],bottom=[];
 for(let i=0;i<points.length;i++){let p=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(samples,i+1)],dx=next.x-prev.x,dy=next.y-prev.y,d=Math.hypot(dx,dy)||1,w=(elite?10.5:hot?9.4:3.7)*Math.pow(i/samples,.9);
  top.push([p.x-dy/d*w,p.y+dx/d*w]);bottom.push([p.x+dy/d*w,p.y-dx/d*w]);
 }
 ctx.save();ctx.globalAlpha=elite?.72:hot?.68:.48;poly([...top,...bottom.reverse()],accent);ctx.globalAlpha=elite?.94:hot?.92:.72;
 line(points.map(p=>[p.x,p.y]),core,elite?2.3:hot?2:1.4);
 if(retro&&hot){
  // A red taper sheds short orange embers along the actual ball tangent.
  for(let i=1;i<15;i++){
   const a=points[i],b=points[i-1],j=Math.sin(i*15+Math.round(t*80));
   const offset=j*10*(1-i/19),sx=(a.x-b.x)*1.6;
   poly([[a.x,a.y+offset],[a.x-sx*2,a.y+offset*2],[a.x-2,a.y+offset+4]],i%2?'#ff8a3c':'#ffd066');
  }
 }
 if(retro&&elite){
  for(let i=0;i<11;i++){
   const a=points[i+2],x=a.x+sin(i*31)*4,y=a.y+sin(i*17+t*46)*14;
   const r=i%3+1;fill(x-r*2,y-r/2,r*4,r,'#ffefac');fill(x-r/2,y-r*2,r,r*4,'#fffbe0')
  }
 }
 // A handful of trailing ink stars, only on the two high-value jump shots.
 if(hot||elite)for(let i=0;i<4;i++){const q=flight(tier,mix(from,t,(i+1)/5)),d=points[Math.min(points.length-1,(i+1)*3)];let a=(i%2===0?1:-1),xx=q.x+a*(3+2*i),yy=q.y-a*(5+2*i);poly([[xx-2,yy],[xx,yy-2.8],[xx+2,yy],[xx,yy+2.8]],core)}
 ctx.restore()
}
function board(tier,hit){fill(291,7,318,69,'#0c201b');ctx.strokeStyle='#d6b87485';ctx.lineWidth=1.5;ctx.strokeRect(291,7,318,69);
 if(retro){
  fill(294,10,312,63,'#193749');fill(299,14,302,55,'#0b2635');
  fill(299,14,302,3,'#ddbb73');fill(299,66,302,3,'#8d754c');
  fill(301,21,5,5,'#e2b875');fill(594,21,5,5,'#e2b875');
  retro.label(viewportW/2,32,'NESCACRILLION',16,'#e8c782','center',282,1,800);retro.label(viewportW/2,58,'THE FIELDHOUSE',27,'#fff2d1','center',282,1,900);return
 }
 if(tier===100){text(307,26,'TRINITY',13,'#e9cc80','left',900);text(594,26,'NYU',13,'#e9cc80','right',900);text(450,55,hit?'CHAMPIONS!':'TITLE GAME',25,'#fff1c9','center',950)}
 else{text(450,26,'NESCACRILLION',12,'#e8c782','center',900);text(450,55,hit?'+'+tier+' POINTS':'THE FIELDHOUSE',24,hit&&COLORS[tier]?COLORS[tier][2]:'#fff2d1','center',930)}
}
// A hand-drawn impact mark, with meaningful differences between reward tiers.
function burst(x,y,t,color,tier=60){
 if(retro)return retro.burst(ctx,x,y,t,color,tier);
 const v=clamp(t),fade=1-v,boost=tier>=85?1.6:tier===60?1.2:tier===10?.64:.9;
 if(v>=1)return;
 ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);
 const accent=tier===10?'#b9c5c4':tier===30?'#67b8ff':tier===60?'#f26a67':tier===85?'#c5a1fa':'#f5c958';
 // Motion-led hand-drawn splash: modest for routine dunks, a blooming
 // two-tone crown at the rim for the rarest answers.
 const rays=tier===100?16:tier>=85?13:tier===60?11:6;
 for(let i=0;i<rays;i++){
  const a=i*PI*2/rays+.14,r=(18+v*35)*boost,len=(10+((i*7)%6))*boost*(1-.35*v),dx=Math.cos(a),dy=sin(a),nx=-dy,ny=dx,w=tier>=60?3.1:2;
  poly([[dx*r+nx*w,dy*r+ny*w],[dx*(r+len),dy*(r+len)],[dx*r-nx*w,dy*r-ny*w]],i%2===0?color:accent,'#493b3670',.65);
  if(tier>=60&&i%3===0){const xx=dx*(r+len+9),yy=dy*(r+len+9),z=tier>=85?4.2:2.7;poly([[xx-z,yy],[xx,yy-z*1.4],[xx+z,yy],[xx,yy+z*1.4]],color)}
 }
 if(v<.48&&tier>=30){ctx.globalAlpha=(1-v/.48)*.82;arc(0,0,18+v*60*boost,8+v*30*boost,0,PI*2,accent,tier>=85?4:2.6);arc(0,0,17+v*48*boost,7+v*24*boost,0,PI*2,color,1.5)}
 ctx.restore()
}
function actionAccents(f,tier,t,c){
 if(t>=c.sink)return;
 const a=E(t,0,.08)*(1-E(t,c.release,c.release+.12));
 if(a<=0)return;
 const run=tier===10||tier===30,wind=tier>=60;
 if(run){const dy=Math.max(0,f.jump);ctx.save();ctx.globalAlpha=.76*a;
  for(let i=0;i<3;i++){const yy=f.ground-5-i*4,xx=f.x-30-i*5;line([[xx-10-i*5,yy],[xx,yy]],'#fff5dc',2.5-i*.38)}
  if(dy>12){line([[f.x-8,f.ground-9],[f.x-16,f.ground-22]],'#fff2ce',1.7)}
  ctx.restore()
 }
 if(wind&&f.jump>7){ctx.save();ctx.globalAlpha=.58*a;for(let i=0;i<2;i++)line([[f.x-26-i*8,f.ground-15],[f.x-26-i*8,f.ground-28]],'#fff2ce',1.6);ctx.restore()}
}
const COLORS={10:['#acb1b8','#444e55','#e3e8ea'],30:['#4384ed','#204b8c','#d2e8ff'],60:['#e14c4e','#9a2732','#ffe0dc'],85:['#aa65e6','#60308d','#f0d6ff'],100:['#edc572','#685125','#fff0b4']};
const confettiColors=['#f8c45b','#fff0ae','#fff5dd','#315e87','#e39a42','#719ed0'];
function confetti(t,coach){
 const time=Math.max(0,t);
 for(let i=0;i<126;i++){
  const seed=(i*89+43)%991,cycle=i%3,life=time+(i%9)*.035;
  // Initial champagne-paper cannon from both ends, then gold and navy rain.
  const a=(i%2===0?1:-1),origin=a===1?24:viewportW-24;
  let x,y;
  if(cycle===0){const vx=(58+(seed%147))*a,vy=-(115+(i*47)%200);x=origin+vx*life;y=170+vy*life+175*life*life}
  else{x=(i*97+83)%viewportW+sin(i+life*4)*20;y=-80-(i*43)%200+life*(160+(i%7)*32)}
  if(y>H+12||x<-10||x>viewportW+10)continue;
  if(coach&&Math.abs(x-coach.x)<23&&Math.abs(y-coach.y)<24)continue;
  ctx.save();ctx.translate(x,y);ctx.rotate(i*.83+life*(2.5+i%3));ctx.globalAlpha=.91;
  const ww=3.4+i%4,hh=6+i%4;
  if(i%6===0)poly([[0,-hh/2],[ww/2,0],[0,hh/2],[-ww/2,0]],confettiColors[i%confettiColors.length]);
  else fill(-ww/2,-hh/2,ww,hh,confettiColors[i%confettiColors.length]);
  ctx.restore()
 }
}
function banner(tier,t,c){let visible=E(t,c.sink,c.sink+.08);const col=COLORS[tier],w=tier===100?484:tier===85?284:260,x=450-w/2,y=96+12*(1-visible);ctx.save();ctx.globalAlpha=visible;fill(x,y,w,47,col[1]);ctx.strokeStyle=col[0];ctx.lineWidth=2;ctx.strokeRect(x,y,w,47);text(450,y+31,rewardNames[tier],tier===100?25:22,col[2],'center',950);ctx.restore()}
// Referee gestures use two fixed-length bones per arm. The shoulder, elbow
// and wrist rotate together instead of interpolating independently stretched
// endpoints. All angles are in degrees in the local, screen-facing rig.
function refArm(shoulder,upperAngle,foreAngle){
 const vec=(p,angle,len)=>[p[0]+Math.cos(angle*PI/180)*len,p[1]+sin(angle*PI/180)*len];
 const elbow=vec(shoulder,upperAngle,22),wrist=vec(elbow,foreAngle,22);
 return {shoulder,elbow,wrist,palm:vec(wrist,foreAngle,2.5),tip:vec(wrist,foreAngle,10)};
}
function referee(t){
 const x=mix(530,470,E(t,0,.25)),y=350,skin='#d5ad88',dark='#24302c';
 const whistle=E(t,.04,.18)*(1-E(t,.28,.40)),raise=E(t,.28,.40)*(1-E(t,.59,.73));
 const point=E(t,.61,.79),tap=raise*Math.max(0,Math.sin((t-.40)*PI*14))*(t>.40&&t<.60?1:0);
 const stride=sin(t/.25*PI*2)*10*(1-E(t,.16,.25))*(t<.25?1:0),bob=2*Math.abs(stride)/10;
 ellipse(x,y+4,29,6,'#4a302c55');ctx.save();ctx.translate(x,y-bob);ctx.scale(1.28,1.28);
 // Pixel referee uses the same two-bone gestures as the cel-ink fallback.
 if(retro?.drawAthlete){
  const l=refArm([-17,-86],mix(112,178,point),mix(86,182,point)),r=refArm([17,-86],mix(mix(69,-7,whistle),-49+tap*4,raise),mix(mix(110,215,whistle),218+tap*10,raise));
  const decorate=(a,point=false)=>({...a,angle:Math.atan2(a.wrist[1]-a.elbow[1],a.wrist[0]-a.elbow[0]),point,open:false});
  retro.drawAthlete(ctx,{name:'REFEREE',skin,hair:'#473128',color:'#f4f1e4',trim:'#292d3c',school:'',number:''},{legs:[-1,1].map(side=>({hip:[side*9,-51],knee:[side*14-side*stride*.55,-25],foot:[side*16-side*stride,0]})),left:decorate(l,point>.75),right:decorate(r)});
  if(whistle>.65){fill(11,-107,7,5,'#292d3c');fill(13,-106,4,2,'#f3efdb');for(let i=0;i<2;i++){fill(24+i*7,-113-i*5,5,3,'#fff1d2')}}
  if(raise>.7&&tap>.45)for(let i=0;i<2;i++)fill(16+i*6,-134-i*5,4,4,'#fff1d2');
  ctx.restore();return;
 }
 // Trousers and shoes overlap cleanly at the ankles; a planted stance at the call.
 for(const side of [-1,1]){
  const foot=[side*16+side*-stride,0],knee=[side*14+side*-stride*.55,-25];
  limb([[side*9,-51],knee,foot],side<0?'#1d2928':'#283632',14);
  ctx.save();ctx.translate(foot[0],foot[1]);if(side<0)ctx.scale(-1,1);sneaker(0,0,'#222923');ctx.restore();
 }
 // The non-whistle arm swings outward and extends in the direction of possession.
 const l=refArm([-17,-86],mix(112,178,point),mix(86,182,point));
 // Bring the near hand to the whistle, then to the side of the head for two
 // compact taps. The elbow stays on the correct side throughout.
 const r=refArm([17,-86],mix(mix(69,-7,whistle),-49+tap*4,raise),mix(mix(110,215,whistle),218+tap*10,raise));
 const directionFinger=point>.01?[[mix(l.palm[0],l.tip[0]-4,point),mix(l.palm[1],l.tip[1],point)]]:null;
 articulatedArm(l.shoulder,l.elbow,l.palm,skin,{width:10.5,handSize:9.4,finger:directionFinger});
 // Neck and shirt, with sleeve cuffs and clipped stripes. No exposed arm
 // starts at the outside edge of the shirt.
 const shirt=[[-18,-91],[-8,-97],[8,-97],[18,-91],[20,-83],[18,-66],[20,-52],[-20,-52],[-18,-66],[-20,-83]];
 line([[0,-100],[0,-90]],skin,10);
 const shirtG=ctx.createLinearGradient(-20,-89,20,-53);shirtG.addColorStop(0,'#fafbf8');shirtG.addColorStop(.52,'#e7eae3');shirtG.addColorStop(1,'#b6c1bd');poly(shirt,shirtG,'#202b29',1.6);
 ctx.save();ctx.beginPath();shirt.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.clip();
 for(let i=-18;i<=18;i+=9)fill(i-2.5,-98,5,47,'#202b27');
 ctx.restore();
 poly([[-9,-96],[0,-90],[9,-96],[6,-98],[0,-94],[-6,-98]],dark);
 line([[-20,-53],[20,-53]],dark,3);
 // Distinct head/neck silhouette and clean hairline.
 ctx.save();ctx.translate(0,-114);window.NescacrillionArt?.face(ctx,{skin,hair:'#473128',name:'REFEREE'},0);ctx.restore();
 // Whistle hand is in front of the head/body, but the sleeve caps the shoulder.
 articulatedArm(r.shoulder,r.elbow,r.palm,skin,{width:10.5,handSize:9.4});
 function cuff(arm){
  const end=[mix(arm.shoulder[0],arm.elbow[0],.36),mix(arm.shoulder[1],arm.elbow[1],.36)];
  line([arm.shoulder,end],dark,13);
  line([arm.shoulder,end],'#e9e9e3',10);
  const dx=end[0]-arm.shoulder[0],dy=end[1]-arm.shoulder[1],d=Math.hypot(dx,dy)||1;
  line([[end[0]-dy/d*5,end[1]+dx/d*5],[end[0]+dy/d*5,end[1]-dx/d*5]],dark,2.1);
 }
 cuff(l);cuff(r);
 if(whistle>.65){line([[10,-106],[15,-106]],'#2a322e',5.4);line([[10,-106],[15,-106]],'#c9d2cd',3);for(let i=0;i<3;i++)line([[19+i*5,-110-i*2],[24+i*6,-114-i*3]],'#fff6c9',1.8)}
 if(raise>.7&&tap>.45)for(let i=0;i<3;i++)line([[15+i*4,-132],[18+i*6,-139]],'#fff0bc',1.6);
 ctx.restore();
}
// Cosgrove only enters the live court after the clock drops below ten.
// The entrance and crowd surge share the same final-ten-second threshold.
const COACH_ENTRY=15;
const coachVisible=elapsed=>elapsed>COACH_ENTRY;
function coachPosition(elapsed,width=W,reduced=false){
 const left=W-width,walkIn=.6,span=180,leg=2.1;
 const tense=coachVisible(elapsed),sinceEntry=Math.max(0,elapsed-COACH_ENTRY);
 if(reduced)return{x:left+170,direction:1,step:0,tense};
 if(sinceEntry<walkIn)return{x:left-36+131*clamp(sinceEntry/walkIn),direction:1,step:sinceEntry*2.7,tense};
 const phase=(sinceEntry-walkIn)/leg,lap=Math.floor(phase),u=phase-lap,reverse=lap%2===1;
 return{x:left+95+span*(reverse?1-u:u),direction:reverse?-1:1,step:sinceEntry*2.7,tense};
}
// The far bench stays behind the shooter. Give the smile a beat before
// the fist goes up, then hold the pose for the end of the celebration.
function titleCoach(t,sink){
 const smile=E(t,sink+.01,sink+.081),pump=E(t,sink+.064,sink+.173);
 const nod=sin(PI*part(t,sink+.028,sink+.128));
 return {x:288+19*E(t,sink+.015,sink+.156),direction:1,step:0,smile,pump,nod,urgent:false}
}
function sidelineCoach(elapsed,reduced=false,reaction=null){
 const p=reaction||coachPosition(elapsed,viewportW,reduced);
 const s=reaction?sin(PI*part(p.smile,0,1))*.58:sin(p.step*PI*2),lift=Math.abs(s)*2;
 const ground=reaction?242:431,scale=reaction ? .956 : .89;
 // Pace on the near sideline or stand by the far bench.
 ellipse(p.x,ground+3,24,3.5,'#171c2a75');ctx.save();ctx.translate(p.x,ground-lift);ctx.scale(p.direction*scale,scale);
 const ink='#1b202b',suit='#343b49',light='#505866',dark='#222936',skin='#dca486',shade='#b8816a',gold='#e4bb60';
 const limb=(a,b,c,w,color)=>{line([a,b,c],ink,w+3);line([a,b,c],color,w)};
 // Far/near legs alternate planted and lifted animation frames.
 for(const side of [-1,1]){
  const stride=s*side,foot=[stride*13+side*5,-2-7*Math.max(0,stride)],knee=[stride*8+side*4,-27-Math.max(0,stride)*2];
  limb([side*6,-51],knee,foot,11,side<0?dark:suit);
  poly([[foot[0]-5,foot[1]-4],[foot[0]+4,foot[1]-4],[foot[0]+11,foot[1]],[foot[0]+11,foot[1]+3],[foot[0]-6,foot[1]+3]],'#1d2027',ink,1.5);
  line([[foot[0]-4,foot[1]+2],[foot[0]+10,foot[1]+2]],'#737078',1.5);
 }
 const armSwing=s*8;
 if(reaction){
  const a=p.pump,theta=mix(1.87,3.87,a),phi=mix(1.25,4.81,a);
  const elbow=[-13+24*Math.cos(theta),-83+24*sin(theta)];
  const fist=[elbow[0]+26*Math.cos(phi),elbow[1]+26*sin(phi)];
  limb([-13,-83],elbow,fist,11,suit);
  line([elbow,fist],light,3);
  line([fist,[fist[0]-4*Math.cos(phi),fist[1]-4*sin(phi)]],'#fff2db',9);
  const x=fist[0]+5*Math.cos(phi),y=fist[1]+5*sin(phi);
  fill(x-6,y-5,12,10,ink);fill(x-5,y-6,9,12,ink);
  fill(x-5,y-4,10,8,shade);fill(x-4,y-5,8,7,skin);
  for(let i=0;i<3;i++)fill(x-4+3*i,y-4,2,3,'#ffd3ad');
  fill(x+1,y,5,2,skin);
 }else{
 limb([-13,-83],[-17-armSwing*.5,-66],[-12-armSwing,-51],10,dark);
 poly([[-16-armSwing,-53],[-8-armSwing,-53],[-7-armSwing,-47],[-12-armSwing,-44],[-17-armSwing,-48]],skin,ink,1);
 }
 // Dark charcoal suit, white collar, gold tie, and angular lapels.
 poly([[-15,-92],[-6,-96],[6,-96],[15,-90],[19,-73],[15,-49],[5,-44],[-3,-50],[-13,-46],[-18,-50],[-17,-72]],suit,ink,2);
 poly([[-8,-93],[7,-94],[10,-71],[3,-55],[-4,-56],[-10,-74]],'#f2eee2',ink,1);
 poly([[-4,-92],[3,-92],[6,-87],[3,-84],[6,-62],[1,-57],[-2,-63],[0,-84],[-4,-87]],gold,'#9c793e',1);
 poly([[-14,-91],[-6,-94],[-3,-87],[-8,-82],[-3,-72],[-9,-56],[-15,-49]],light);
 poly([[10,-94],[16,-88],[9,-80],[13,-74],[6,-68],[5,-55],[14,-48],[17,-72]],dark);
 line([[-6,-90],[-9,-85],[-3,-76]],'#717984',1.5);
 fill(-12,-54,8,2,light);fill(10,-55,5,2,light);fill(4,-68,2,2,'#c8c4b7');
 // The gold tie and close-cropped profile stay visible at sideline scale.
 poly([[-7,-95],[-6,-101],[6,-101],[8,-95],[4,-91],[-2,-91]],skin,ink,1.4);
 if((reaction||p.tense)&&retro){
  retro.coachReaction(ctx,p.smile||0,p.nod||0,p.tense);
 }else if(!retro?.drawPortrait?.(ctx,'COACH',0,-96,.83)){
 poly([[-11,-111],[-9,-120],[-3,-124],[6,-123],[12,-118],[13,-111],[12,-106],[15,-103],[12,-100],[10,-95],[5,-93],[-1,-95],[-6,-99],[-8,-104],[-11,-104],[-13,-108]],skin,ink,1.8);
 poly([[-10,-112],[-8,-119],[-3,-122],[3,-122],[1,-117],[-4,-110],[-5,-104],[-1,-98],[5,-95],[-1,-96],[-7,-100],[-9,-105]],shade);
 line([[-6,-120],[3,-122],[8,-120]],'#f6d5b4',2);
 fill(-3,-111,8,1.5,'#a77e69');fill(3,-108,5,2,'#725b53');fill(6,-107,2,2,'#201f29');fill(7,-101,4,1.5,'#976858');fill(4,-96,5,1.4,'#bc8a74');
 }
 const A=[13,-85],upper=1.34-armSwing*.028,fore=1.73-armSwing*.018;
 const elbow=[A[0]+18*Math.cos(upper),A[1]+18*sin(upper)];
 const wrist=[elbow[0]+25*Math.cos(fore),elbow[1]+25*sin(fore)];
 limb(A,elbow,wrist,10,suit);line([elbow,wrist],light,2.4);
 const palm=[wrist[0]+4*Math.cos(fore),wrist[1]+4*sin(fore)];
 line([wrist,palm],'#fff3d6',8);
 line([palm,[palm[0]+5*Math.cos(fore),palm[1]+5*sin(fore)]],ink,10);
 line([palm,[palm[0]+5*Math.cos(fore),palm[1]+5*sin(fore)]],skin,8);
 if(p.tense)foreheadMark(elapsed-COACH_ENTRY,reduced);
 ctx.restore();
}
// Four inward bends, anchored to the temple in both walking directions.
// One brief pop, then hold the sign above the brows until the shot starts.
function foreheadMark(age,reduced){
 const u=reduced?1.23:1.23+.29*(1-E(age,.065,.28));
 ctx.save();ctx.translate(-7,-124);ctx.scale(u,u);
 for(const x of [-1,1])for(const y of [-1,1]){
  ctx.save();ctx.scale(x,y);
  const bend=[[2.5,8],[2.5,7],[2.5,6],[3,5],[3,4],[4,4],[4,3],[5,3],[6,2.5],[7,2.5],[8,2.5]];
  for(const [i,j] of bend)fill(i-1.5,j-1.5,3.5,3.5,'#790d22');
  for(const [i,j] of bend)fill(i-.7,j-.7,2,2,'#ff192b');
  fill(3.5,3.5,1.5,1.5,'#ff6750');
  ctx.restore();
 }
 ctx.restore();
}
// Tie light, floor energy and the rim response to the physical events.
// These passes sit behind players and never obscure the entry/result text.
function momentum(tier,t,c,tail){
 if(!retro||!c||t>=1&&tail>1.4)return;
 const fade=1-E(tail,.1,1.4),build=E(t,c.release-.09,c.release+.025),hit=E(t,c.sink-.01,c.sink+.04);
 const color=COLORS[tier][0],charge=build*(1-hit);
 ctx.save();
 if(tier>=60&&charge){
  ctx.globalAlpha=charge*(tier===100?.47:.29);
  fill(0,0,W,H,'#080826');
  // Moving bands of light rake down from the two banks above the stands.
  ctx.globalAlpha=charge*.13;
  const beamX=tier===85?423:tier===100?374:425;
  poly([[288,0],[326,0],[beamX+106,360],[beamX-97,360]],'#ffedc4');
  ellipse(beamX,360,101,16,'#fff2bf');
  ctx.globalAlpha=charge*.89;
  for(let x=0;x<900;x+=30)fill(x,204,22,3,color);
 }
 if(hit&&tier>=60){
  const q=part(t,c.sink,c.sink+.21);
  for(const side of [-1,1]){
   const top=side<0?185:805,base=top-side*(110+180*q);
   ctx.globalAlpha=(tier>=85?.18:.08)*hit*fade;
   poly([[top,0],[top+30,0],[base+70,365],[base-60,365]],color);
   ellipse(base,365,65,10,color)
  }
 }
 if(tier===30||tier===10){
  const times=tier===30?[.0525,.1625,.27]:[.07,.21];
  for(const impact of times){
   const q=(t-impact)/.095;if(q<0||q>=1)continue;
   const f=playerFrame(tier,impact),x=positionBall(tier,impact,f).x;
   ctx.globalAlpha=(1-q)*.95;
   arc(x,f.ground,8+35*q,3+7*q,0,PI*2,tier===30?'#67dcff':'#fff7d6',2);
   for(const side of [-1,1])for(let i=0;i<3;i++){
    const dx=side*(9+q*(23+8*i)),y=f.ground-5-11*q*(3-i);
    fill(x+dx,y,3+i,3,i?'#fff6dd':color)
   }
  }
 }
 ctx.restore()
}
function rimKick(tier,t,c){
 const q=(t-c.sink)/.135;
 if(q<0||q>=1||!retro)return;
 ctx.save();
 const a=1-q,focus=tier===10,dx=15+(focus?47:65)*Math.sqrt(q);
 ctx.globalAlpha=.93*a;
 if(focus){
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=770+dx*side,y=155+(i-1)*q*33;
   poly([[x,y],[x+side*28*a,y+15*a*(i-1)],[x+side*8*a,y+6*a]],'#ffeac0')
  }
 }else if(tier===30){
  for(let j=0;j<2;j++)arc(770,154+q*(42+j*16),12+dx*.44,5+q*6,0,2*PI,j?'#91e7ff':'#4384ed',3-j)
 }else{
  arc(770,153,dx,dx,0,2*PI,COLORS[tier][0],3*a+1);
  for(let j=0;j<9;j++){
   const angle=j*2*PI/9+q*.2;
   const point=(r,offset)=>[770+Math.cos(angle+offset)*r,153+sin(angle+offset)*r];
   poly([point(dx-8,-.065),point(dx+23*a,0),point(dx-8,.065)],'#fff8d2');
  }
 }
 ctx.restore()
}

// Clear the baseline at a run. Phase comes from distance, so the feet
// and the opposite arm accelerate together after the shot drops.
function nyuExit(frame,t,sink){
 const u=part(t,sink,.981),turn=E(u,0,.135);
 const distance=376*u*u*(2-u);
 const phase=distance*Math.PI/78,drive=sin(phase),lift=Math.cos(phase);
 const step={...frame.pose,lean:.20,crouch:5,
  feet:[-8-31*drive,-26*Math.max(0,-lift),8+31*drive,-26*Math.max(0,lift)],
  knees:[-2-16*drive,-22+9*Math.min(0,-lift-drive),13+16*drive,-22+9*Math.min(0,lift+drive)]};
 return {...frame,x:frame.x+distance,ground:frame.ground-32*E(u,0,.66),
  jump:frame.jump+turn*6*drive*drive,scale:frame.scale-.052*turn,
  sprint:{turn,drive},pose:blend(frame.pose,step,turn)}
}
function drawWorld(tier=0,t=0,idle=false,tail=0){
 t=clamp(t);const c=TIMELINES[tier],hit=c&&t>=c.sink,energy=hit?(tier===100?1:tier===85?.92:tier===60?.56:tier===30?.34:.20)*E(t,c.sink,c.sink+.09):tier===85?.29*E(t,c.release,c.sink):0;
 if(!courtCached){const original=ctx;ctx=courtCache.getContext('2d');ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);court(0,0);ctx=original;courtCached=true}ctx.imageSmoothingEnabled=!retro;ctx.drawImage(courtCache,0,0,W,H);const tailLength=Math.max(.1,((REACTION_END_MS[tier]||0)-(plays[tier]?.duration||0))/1000);
 const energyFade=1-.93*E(tail,Math.max(0,tailLength-1.4),tailLength);
 if(energy*energyFade>.09)fieldhouseCrowd(t+tail*.65,energy*energyFade,false,tier);
 if(retro&&c&&hit)retro.courtLights(ctx,tier,t,c.sink,tail)
 if(idle){if(crowdPressure>0)fieldhouseCrowd(crowdPhase,crowdPressure,true);if(clockActive&&coachVisible(crowdPhase))sidelineCoach(crowdPhase,reducedMotion());if(viewportW!==W){ctx.save();ctx.translate((W-viewportW)/2,0);board(0,false);ctx.restore()}else board(0,false);net(0,false,0);return}
 if(!tier){net(t,false,0);referee(t);return}
 momentum(tier,t,c,tail);
 if(tier===85&&window.NescacrillionPoulton?.drawAction){
  // The buzzer's red backboard perimeter lights immediately after release.
  // It stays illuminated until the rim result; never strobe the arena.
  const hornStart=c.release+.045/plays[85].duration*1000,hornEnd=hornStart+1340/plays[85].duration;
  if(t>=hornStart&&t<hornEnd+.02){
   const a=E(t,hornStart,hornStart+.01)*(1-E(t,hornEnd-.025,hornEnd+.02));
   ctx.save();ctx.globalAlpha=a;ctx.shadowColor='#ff493e';ctx.shadowBlur=9;
   line([[780,96],[811,85],[811,157],[780,169],[780,96]],'#ff4e44',3);
   ctx.shadowBlur=0;line([[780,96],[811,85],[811,157],[780,169],[780,96]],'#ffc1ae',.8);ctx.restore();
  }
  window.NescacrillionPoulton.drawAction(ctx,t*window.NescacrillionPoulton.duration);net(t,hit,c.sink);rimKick(tier,t,c);if(hit){burst(770,153,part(t,c.sink,c.sink+.18),'#edccff',85)}return}
 let f=playerFrame(tier,t),p=plays[tier],b=positionBall(tier,t,f);
 if(tier===100)sidelineCoach(0,false,titleCoach(t,c.sink));
 // Keep the closeout in the far lane. The celebrating bench runs past
 // the defender on the near sideline, with a separate path for each man.
 if(tier===30||tier===100){
  const champ=tier===100;
  const d={name:'',sprite:champ?'NYU':'BLUE',portrait:'DEFENDER_DARK',number:champ?'31':'4',school:champ?'NYU':'',tights:false,shoe:'#f7f2e8',color:champ?'#e9e5ed':'#2852a0',trim:champ?'#64399b':'#eec74d',ink:champ?'#64399b':'#eec74d',skin:'#88583c',hair:'#251f1c'};
  const retreat=champ?E(t,.48,.94):0,clock=champ?t:t-.105;
  const x=champ?553-26*E(t,.11,.39)+119*retreat:684-21*E(t,.21,.57)+21*E(t,.64,.82);
  const df={...f,t:clock,x,ground:champ?343-51*retreat:344,scale:1.04-.15*retreat,
    jump:(champ?40:28)*Math.max(0,sin(PI*part(t,champ?.24:.39,champ?.56:.69))),
    pose:track([[0,'low'],[.26,'ready'],[.38,'celebrate'],[.51,'celebrate'],[.61,'ready'],[.68,'runB'],[.75,'runA'],[.82,'runB'],[.94,'ready'],[1,'ready']],champ?clock:Math.min(clock,.61))};
  const defender=champ&&hit?nyuExit(df,t,c.sink):df;
  if(defender.x<W+86)athlete(d,defender);
  if(champ&&hit&&defender.x>705&&defender.x<W+86)retro?.glass(ctx)
 }
 if(tier===100&&hit){
  for(let i=0;i<3;i++){
   const q=part(t,c.sink+(i%2)*.018,.91+(i%2)*.035),e=smooth(q);
   const mate={name:'',sprite:['MATE12','MATE5','MATE21'][i],portrait:['TEAMMATE_TAN','TEAMMATE_LIGHT','TEAMMATE_DARK'][i],school:p.school,color:p.color,trim:p.trim,ink:p.ink,hair:'#302720',number:['12','5','21'][i],skin:['#c69a72','#d9ab89','#784d36'][i],shoe:['#edf0e9','#df853e','#355a7c'][i]};
   const x=mix([-53,-178,973][i],[263,149,519][i],e);
   const pose=track([[0,'runA'],[.16,'runB'],[.31,'runA'],[.46,'runB'],[.61,'runA'],[.76,'runB'],[.88,'ready'],[1,'celebrate']],q);
   const tf={...f,x,ground:[350,368,366][i],jump:8*Math.max(0,sin(q*PI*6))*sin(PI*q)+15*Math.max(0,sin((t-c.sink)*36+i))*E(q,.78,1),pose,scale:.99,hype:true};
   if(x>-110&&x<W+110)athlete(mate,tf)
  }
 }
 trail(tier,t);
 actionAccents(f,tier,t,c);athlete(p,f);
 if(b){if(tier===60&&t>=c.release&&t<c.sink){const raw=part(t,c.release,c.sink),intensity=Math.max(0,1-Math.abs(raw-.5)*4);if(intensity){const g=radial(b.x,b.y,27,'#fff0cb60','#ffffff00');fill(b.x-27,b.y-27,54,54,g)}}ball(b.x,b.y,tier===60?-t*PI*7:t*PI*(tier===85?13:9),1)}
 ctx.save();
 if(retro&&tier===10&&hit){
  const snap=(t-c.sink)*56;
  ctx.translate(0,Math.sin(snap)*Math.exp(-snap*.53)*8)
 }
 net(t,hit,c.sink);ctx.restore();
 rimKick(tier,t,c);
 if(hit){let v=part(t,c.sink,c.sink+.16);if(v<1)burst(770,153,v,tier===60?'#ffd5cf':tier>=85?'#fff0a6':'#fff2ca',tier);}
}
// Compose the shot once. Ease between a close gather, wide flight and
// celebration without re-centering or changing scale on every bounce.
function landShake(t,sink){
 const q=part(t,sink,sink+.112);return sin(2*PI*q)*(1-q)*6;
}
function camera(tier,t){
 if(!tier)return {z:1.2,x:480,y:232};
 const {release,sink}=TIMELINES[tier],phone=viewportW<W;
 const open=E(t,release-.125,release+.13),finish=E(t,sink+.015,sink+.235);
 const wing=tier===85,champ=tier===100,dunk=tier===10,mid=tier===30;
 const approach=wing?E(t,.045,690/3150+.02):0;
 const firstX=dunk?555+107*E(t,0,.43):wing?(phone?467:518):mid?558+42*E(t,.08,.35):champ?349+88*E(t,0,.19):393+72*E(t,0,.175);
 const firstY=wing?160+98*approach:mid?239:dunk?237:244;
 const wideX=dunk?671:mid?627:champ?557:wing?578:584;
 const wideZ=dunk?1.40:mid?1.28:wing?1.19:champ?1.13:1.10;
 const wideY=dunk?231:mid?224:wing?234:champ?211:205;
 const finalZ=champ?1:wing?1.23:dunk?1.36:1.25;
 const impact=retro&&dunk?landShake(t,sink):0;
 const z=mix(mix(dunk?1.39:wing?1.46:mid?1.47:1.51,wideZ,open),finalZ,finish);
 // The outside hand travels under the clock if the camera leads the
 // heave too early on a narrow screen. Pan only after the gather.
 const pan=wing&&phone?E(t,release-.026,release+.197):open;
 const x=mix(mix(firstX,wideX,pan),champ?(phone?467:445):dunk?640:mid?620:566,finish);
 const y=mix(mix(firstY,wideY,open),champ?220:wing?242:232,finish)+impact;
 const hx=viewportW/(2*z),hy=H/(2*z);
 return {z,x:clamp(x,hx,W-hx),y:clamp(y,hy,H-hy)}
}
const rewardNames=Object.fromEntries(Object.entries(plays).map(([tier,play])=>[tier,play.title.toUpperCase()]));
function rewardGlyph(tier,x,y,color){
 ctx.save();ctx.translate(x,y);
 if(tier===0){line([[-9,-9],[9,9]],color,4);line([[-9,9],[9,-9]],color,4)}
 else if(tier===10){arc(0,-2,15,4,0,PI*2,color,2.5);line([[-12,0],[-7,15],[7,15],[12,0]],color,1.9);line([[-7,4],[6,14]],color,1.3);line([[7,4],[-6,14]],color,1.3)}
 else if(tier===30){arc(0,-2,12,12,-PI*.25,PI*1.25,color,3);line([[-14,8],[0,8],[0,-6]],color,2);poly([[0,-12],[-5,-3],[5,-3]],color)}
 else if(tier===60){for(let i=0;i<3;i++){const xx=-13+i*13;poly([[xx-4,2],[xx,-9],[xx+4,2],[xx,12]],color)}}
 else if(tier===85){arc(0,0,15,15,PI*.1,PI*1.65,color,2.6);poly([[1,-21],[3,-12],[12,-14],[5,-9],[8,0],[-1,-7],[-10,-5],[-4,-13]],color)}
 else if(tier===100){poly([[-11,-11],[11,-11],[9,0],[5,6],[-5,6],[-9,0]],color);line([[-11,-8],[-19,-8],[-17,0],[-9,2]],color,2.5);line([[11,-8],[19,-8],[17,0],[9,2]],color,2.5);line([[0,6],[0,12]],color,3.2);line([[-10,15],[10,15]],color,3.2)}
 ctx.restore()
}
function scoreTicket(tier,t,sink,motion){
 const col=COLORS[tier]||['#d65c53','#572e29','#ffe1d8'];
 if(retro)return retro.ticket(ctx,viewportW,tier,rewardNames[tier],col,t,sink,motion);
 const q=part(t,sink,sink+.095),ease=motion?1-Math.pow(1-q,3):1,scale=motion?1+Math.sin(q*PI)*(tier>=85?.095:.045):1;
 const w=tier===100?532:tier===85?450:tier===0?390:tier===10?295:tier===30?335:350;
 const h=tier>=85?80:65;
 ctx.save();ctx.globalAlpha=ease;ctx.translate(viewportW/2,15+h/2-24*(1-ease));ctx.scale(scale,scale);
 // Shadow gives the ticket a physical arcade token feel.
 const shell=[[-w/2+4,-h/2],[w/2-13,-h/2],[w/2,h/2-13],[w/2-12,h/2],[-w/2+4,h/2],[-w/2-7,h/2-11],[-w/2-7,-h/2+11]];
 ctx.save();ctx.translate(3,5);poly(shell,'#081f25a8');ctx.restore();
 poly(shell,'#102e32',col[0],2.3);
 // Tier swatch contains the value; the rest is a clean readable play title.
 const bx=-w/2+8,valueW=tier===100?155:tier>=85?138:tier===0?92:102;
 poly([[bx,-h/2+3],[bx+valueW+8,-h/2+3],[bx+valueW-3,h/2-3],[bx,h/2-3],[bx-10,h/2-13],[bx-10,-h/2+11]],col[0]);
 const points=tier?'+'+tier:'0';
 text(bx+valueW/2-1, (tier>=85?16:13),points,tier>=85?48:38,'#10232a','center',900);
 const tx=bx+valueW+16,txWidth=w/2-(tier>=60?48:16)-tx;
 const title=rewardNames[tier];
 let titleSize=tier>=85?20:19;ctx.font='900 '+titleSize+'px system-ui, sans-serif';const measured=ctx.measureText(title).width;if(measured>txWidth)titleSize=Math.max(13,titleSize*txWidth/measured);
 text(tx+txWidth/2,6,title,titleSize,col[2],'center',900);
 if(tier>=85){line([[tx,-22],[w/2-19,-22]],col[0]+'90',1.4);line([[tx,22],[w/2-20,22]],col[0]+'90',1.2)}
 if(tier>=60)rewardGlyph(tier,w/2-22,-h/2+20,col[2]);
 // A single sweep over the upper frame trails the score's arrival.
 if(motion&&tier>=60&&q<1){const xx=mix(-w/2+11,w/2-20,q);line([[Math.max(-w/2+9,xx-23),-h/2+2],[Math.min(w/2-12,xx+23),-h/2+2]],'#fff6db',2.2)}
 ctx.restore()
}
function payoffEdges(tier,t,sink){
 if(tier<60||t<sink)return;
 const q=part(t,sink,sink+.14);if(q>=1)return;
 const c=COLORS[tier],fade=(1-q)*(tier>=85?.48:.24);
 ctx.save();ctx.globalAlpha=fade;
 // Speedlines frame the celebration but leave the ball and people visible.
 for(let i=0;i<(tier===100?15:8);i++){
  const edge=i%2===0?0:viewportW,dx=edge===0?1:-1,yy=(i*73+25)%H;
  const len=(tier===100?62:tier===85?48:30)*(1-q)+8,th=(i%3+1)*1.7;
  poly([[edge,yy-th],[edge+dx*len,yy+dx*(H/2-yy)*.07],[edge,yy+th]],c[0]);
 }
 ctx.restore()
}
function broadcast(tier,t,cam,motion=true,tail=0){
 const c=TIMELINES[tier],sink=c?.sink??.79,hit=t>=sink;
 if(!retro){const vignette=radial(viewportW/2,226,630,'#00000000','#071c2457');fill(0,0,viewportW,H,vignette)}
 fill(0,0,viewportW,6,'#10262b');fill(0,H-6,viewportW,6,'#10262b');
 if(!tier&&!hit){
  poly([[16,18],[165,18],[177,29],[177,78],[16,78]],'#212e32','#bc574e',2);
  if(retro){retro.label(29,40,'SHOT CLOCK',16,'#ffdfd4','left',132);retro.pixelLabel(29,68,'00.0',30,'#ff8271','left',132)}else{text(29,40,'SHOT CLOCK',11,'#ffdfd4','left',900);text(29,68,'00.0',30,'#ff8271','left',900)}
 }else if(tier===85&&!hit&&retro){
  retro.heaveClock(ctx,t,c.release)
 }else if(tier===100&&!hit){
  ctx.save();ctx.translate(viewportW-230,314);
  poly([[18,17],[212,17],[212,68],[18,68]],'#102e32','#e6bb68',1.6);
  if(retro){retro.label(viewportW-201,349,'TITLE GAME',15,'#f1cd7f','left',180);retro.label(viewportW-201,372,'TRINITY vs NYU',21,'#fff6de','left',180)}else{text(29,35,'TITLE GAME',11,'#f1cd7f','left',900);text(29,56,'TRINITY vs NYU',16,'#fff6de','left',900)}
  ctx.restore()
 }
 if(hit){
  const coach=tier===100?{x:(titleCoach(t,sink).x-cam.x)*cam.z+viewportW/2,y:(138-cam.y)*cam.z+H/2}:null;
  if(motion){if(retro)retro.payoff(ctx,viewportW,tier,t,sink,tail,coach);else payoffEdges(tier,t,sink);if(tier>=85&&!retro){const e=part(t,sink,sink+.23),a=(1-e)*.22,gx=(770-cam.x)*cam.z+viewportW/2,gy=(153-cam.y)*cam.z+220,glow=radial(gx,gy,165,'rgba(255,229,180,'+a+')','#00000000');fill(0,0,viewportW,H,glow)}}
  if(tier===100&&motion)confetti((t-sink)*3.4+tail*.7,coach);
  scoreTicket(tier,t,sink,motion)
 }
}
const nameplates={
 10:{name:'Babacar Pouye',accent:'#d07b95'},30:{name:'Jarrel Okorougo',accent:'#ead08a'},60:{name:'Dylan Reilly',accent:'#8dd4f7'},85:{name:'Max Poulton',accent:'#91baf0'},100:{name:'Henry Vetter',accent:'#ead08a'}
};
function present(tier,t,cam=null){
 if(!retro)return;
 display.setTransform(1,0,0,1,0,0);display.clearRect(0,0,canvas.width,canvas.height);
 display.imageSmoothingEnabled=false;display.drawImage(pixelScene,0,0,canvas.width,canvas.height);
 display.setTransform(canvas.width/viewportW,0,0,canvas.height/H,0,0);
 if(cam&&nameplates[tier]){
  const f=playerFrame(tier,t),focus=tier===85&&window.NescacrillionPoulton?.focus?window.NescacrillionPoulton.focus(t*3150):null;
  const x=((focus?.playerX??f.x)-cam.x)*cam.z+viewportW/2;
  const ground=((focus?.playerGround??f.ground)-cam.y)*cam.z+H/2;
  retro.nameplate(display,viewportW,x,ground,nameplates[tier].name,nameplates[tier].accent,plays[tier].number)
 }
 retro.flushHud(display)
}
function draw(tier=0,t=0,idle=false,reduced=false,tail=0){
 t=clamp(t);lastFrame={tier,t,idle,reduced,tail};retro?.beginHud();ctx.setTransform(ratio,0,0,ratio,0,0);
 ctx.clearRect(0,0,viewportW,H);fill(0,0,viewportW,H,'#132c22');
 if(idle){ctx.save();ctx.translate(viewportW-W,0);drawWorld(0,0,true);ctx.restore();present(0,0);return}
 let cam=reduced?{z:1,x:viewportW===W?450:tier===100?496:540,y:220}:camera(tier,t);
 ctx.save();ctx.translate(viewportW/2,H/2);ctx.scale(cam.z,cam.z);ctx.translate(-cam.x,-cam.y);drawWorld(tier,t,false,tail);ctx.restore();
 broadcast(tier,t,cam,!reduced,tail);present(tier,t,cam);
}
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
const motionControl=document.querySelector?.('.motion-toggle');
let motionChoice;
try{motionChoice=localStorage.getItem('cac-motion')}catch{}
function reducedMotion(){return motionChoice?motionChoice==='less':systemMotion.matches}
function showMotion(){
 const less=reducedMotion();
 document.documentElement?.classList?.toggle('less-motion',less);
 if(motionControl){
  motionControl.textContent=less?'Motion off':'Motion on';
  motionControl.setAttribute('aria-pressed',String(!less));
 }
 if(less&&crowdRaf){quietCrowd();draw(0,0,true,true)}
}
motionControl?.addEventListener('click',()=>{
 motionChoice=reducedMotion()?'full':'less';
 try{localStorage.setItem('cac-motion',motionChoice)}catch{}
 showMotion()
});
systemMotion.addEventListener?.('change',showMotion);
showMotion();
function quietCrowd(){
 if(crowdRaf)cancelAnimationFrame(crowdRaf);
 clockActive=false;crowdRaf=0;crowdPressure=0;crowdPhase=0;
}
function anticipate(remaining){
 if(remaining<=0||document.hidden){quietCrowd();return}
 const elapsed=clamp(25-remaining,0,25);
 crowdStart=performance.now()-elapsed*1000;
 const paint=phase=>{
  crowdPhase=phase;
  crowdPressure=coachVisible(phase)?.22+.75*clamp((phase-COACH_ENTRY)/10):0;
  draw(0,0,true,reducedMotion())
 };
 if(reducedMotion()){
  // A static coach and crowd cue appear only during the final ten seconds.
  const still=coachVisible(elapsed)?16:0;
  if(!clockActive||crowdPhase!==still){clockActive=true;paint(still)}
  return
 }
 if(crowdRaf)return;
 clockActive=true;crowdLast=performance.now();paint(elapsed);
 const animate=now=>{
  if(!clockActive||document.hidden){quietCrowd();return}
  if(now-crowdLast>=31){crowdLast=now;paint(clamp((now-crowdStart)/1000,0,25))}
  crowdRaf=requestAnimationFrame(animate)
 };
 crowdRaf=requestAnimationFrame(animate)
}
function stop(){quietCrowd();window.NescacrillionSound?.stop();if(raf)cancelAnimationFrame(raf);raf=0;serial++;if(pending){pending();pending=null}}
function play(tier,options={}){tier=Number(tier);if(!Object.hasOwn(plays,tier))return Promise.resolve();stop();last=tier;const id=++serial,start=performance.now(),duration=plays[tier].duration,reduced=reducedMotion();window.NescacrillionSound?.play(tier,duration,reduced);
 return new Promise(resolve=>{pending=resolve;let impacted=false,lastPaint=-Infinity;
  const finishAt=reduced?0:Math.max(duration,REACTION_END_MS[tier]||duration);
  function tick(now){
   if(id!==serial)return;
   const still=reduced||reducedMotion(),elapsed=now-start,t=still?1:clamp(elapsed/duration),tail=reduced?0:Math.max(0,(Math.min(elapsed,finishAt)-duration)/1000);
   // Only the crowd and confetti keep moving once the shot is complete.
   // Lower the redraw frequency for long post-shot celebrations on phones.
   if(still||t<1||elapsed>=finishAt||now-lastPaint>=45){draw(tier,t,false,still,tail);lastPaint=now}
   window.NescacrillionSound?.advance?.(t);
   if(!impacted&&t>=(TIMELINES[tier]?.sink??.79)){impacted=true;options.onImpact?.()}
   if(id!==serial)return;
   if(!still&&elapsed<finishAt)raf=requestAnimationFrame(tick);else{raf=0;pending=null;resolve()}
  }
  raf=requestAnimationFrame(tick)
 })
}
function resize(){
 const vw=matchMedia('(max-width:620px)').matches?720:W,displayRatio=Math.min(2,Math.max(retro ? .45 : 1,(window.devicePixelRatio||1)*((canvas.clientWidth||vw)/vw))),next=retro?pixelRatio:displayRatio,dw=Math.round(vw*displayRatio),dh=Math.ceil(H*displayRatio);
 if(Math.abs(next-ratio)<.05&&viewportW===vw&&canvas.width===dw&&canvas.height===dh&&pixelScene.width===Math.round(vw*next))return;
 viewportW=vw;ratio=next;canvas.width=dw;canvas.height=dh;
 if(retro){pixelScene.width=Math.round(vw*ratio);pixelScene.height=Math.ceil(H*ratio)}
 ctx.imageSmoothingEnabled=!retro;const f=lastFrame;draw(f.tier,f.t,f.idle,f.reduced,f.tail||0)
}
window.addEventListener('resize',resize,{passive:true});if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);
window.NescacrillionCourt={plays,play,reducedMotion,anticipate,quietCrowd,still(tier){stop();last=tier;draw(tier,1,false,true)},idle(){stop();draw(0,0,true)},replay(){return last===null?Promise.resolve():play(last)}};
resize();draw(0,0,true);
})();
