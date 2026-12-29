/* Restored directly from the original privately owned Cacinator Poulton Heave Preview
 * (source commit 51376c2). The new dribble keyframes precede the unchanged hook. */
(()=>{'use strict';
const W=900,H=430;let ctx,modern=false;
const config={jarrel:{title:'Jarrel Okorougo Mid-Range',tier:'Uncommon answer',points:30,team:'TRINITY',num:'22',name:'OKOROUGO',main:'#092d55',trim:'#f4ce43',dark:'#f9d362',skin:'#a56842',hair:'#272020',x:663,foot:391,scale:1.15,apex:[763,170],duration:2580,windup:1050,flight:760,call:'JARREL MIDDY!',ready:'Tween into the elbow pull-up.',finish:'Automatic from the mid-range.'},poulton:{title:'Max Poulton Heave',tier:'Very rare answer',points:85,team:'COLBY',num:'1',name:'POULTON',main:'#e2e5e9',trim:'#1d5ca2',dark:'#113d77',skin:'#ecc19c',hair:'#e6bc5e',x:577,foot:385,scale:1.15,apex:[735,113],duration:3150,windup:1050,flight:1120,call:'MAX POULTON HEAVE!',ready:'Sidewinder hook three from the right wing.',finish:'Sidewinder from deep!'},vetter:{title:'Henry Vetter Championship Three',tier:'NESCACrillion',points:100,team:'TRINITY',num:'3',name:'VETTER',main:'#092d55',trim:'#f4ce43',dark:'#f9d362',skin:'#e6b78e',hair:'#784c31',x:552,foot:344,scale:1.05,apex:[691,99],duration:4100,windup:450,flight:970,call:'NESCACRILLION!',ready:'Trinity down one. National title on the line.',finish:'Trinity wins the national championship!'},pouye:{title:'Babacar Pouye Dunk',tier:'Common answer',points:10,team:'BATES',num:'23',name:'POUYE',main:'#881d36',trim:'#fcf6ef',dark:'#fff4ec',skin:'#9e5d38',hair:'#231d1d',x:777,foot:350,scale:1.05,apex:[826,191],duration:1700,windup:550,flight:280,call:'POUYE SLAM!',ready:'Right at the rim.',finish:'Throws it down.'}};const mode='poulton';
const ease=v=>v*v*(3-2*v),lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
function ln(x1,y1,x2,y2,stroke,w=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
function shape(p,fill,stroke,width=1){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function text(x,y,v,size,color,weight=800,align='center'){ctx.textAlign=align;ctx.font=`${Math.min(900,weight)} ${size}px Inter,system-ui,sans-serif`;ctx.fillStyle=color;ctx.fillText(v,x,y)}
function ellipse(x,y,rx,ry,fill,stroke,w=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function limb(x1,y1,x2,y2,w1,w2,col,outline='#172734'){let dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;shape([[x1+nx*w1/2,y1+ny*w1/2],[x2+nx*w2/2,y2+ny*w2/2],[x2-nx*w2/2,y2-ny*w2/2],[x1-nx*w1/2,y1-ny*w1/2]],col,outline,.85);}
// Unified silhouette for the original hook animation: no seam at the elbow
// or disconnected hand caps. The original keyframes and release are unchanged.
function arm(a,b,c,skin,upper=8,fore=6.1,hand=5.8){
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(const outline of [true,false]){
  const d=outline?1.7:0,col=outline?'#172734':skin;
  ln(...a,...b,col,upper+d);ln(...b,...c,col,fore+d);
  circle(c[0],c[1],(hand+d)/2,col);
 }
 ctx.restore();
}
// White compression sleeve follows the original player's upper-arm bone.
function compressionSleeve(a,b,width=8){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<.5)return;
 const len=Math.min(9,d*.76),r=width*.55;
 ctx.save();ctx.translate(a[0],a[1]);ctx.rotate(Math.atan2(dy,dx));
 ctx.beginPath();ctx.moveTo(len,-r*.87);ctx.lineTo(0,-r);
 ctx.quadraticCurveTo(-r,-r,-r,0);ctx.quadraticCurveTo(-r,r,0,r);
 ctx.lineTo(len,r*.87);ctx.closePath();ctx.fillStyle='#fbfaf5';ctx.fill();
 ctx.strokeStyle='#344047';ctx.lineWidth=.8;ctx.lineJoin='round';ctx.stroke();
 ln(len-1,-r*.72,len-1,r*.72,'#cbd2d5',.65);
 ln(.7,r*.62,len-2,r*.53,'#e0e4e6',.65);
 ctx.restore();
}
function pose(c,ms){
  if(mode==='jarrel'){
    const dribble=clamp(ms/600,0,1),step=ease(dribble),gather=ease(clamp((ms-600)/450,0,1)),land=ease(clamp((ms-c.windup-60)/420,0,1)),up=gather*(1-land),hold=1-.65*land;
    const stride=ms<600?Math.sin(dribble*Math.PI*2)*6:0,lift=11*up;
    let ballX,ballY;
    if(ms<600){const f=dribble;ballX=lerp(20,-21,f);ballY=f<.5?lerp(-37,-6,ease(f*2)):lerp(-6,-37,ease((f-.5)*2));}
    else{ballX=lerp(-21,17,gather);ballY=lerp(-37,-78,gather);}
    return {x:c.x+31*step,y:c.foot-lift,foot:c.foot,scale:c.scale,w:gather,up,stride,rot:-.025*up,ball:[ballX,ballY],hand:[lerp(18,17,gather),lerp(-32,-78,gather)*hold-30*(1-hold)],elbow:[lerp(18,13,gather),lerp(-36,-59,gather)],leftHand:[lerp(-21,13,gather),lerp(-37,-73,gather)]};
  }
  if(mode==='poulton'){
    // The reference reel shows a running gather. Fixed frames: approach, plant, rise, hook, land.
    const run=clamp(ms/690,0,1),gather=ease(clamp((ms-600)/450,0,1)),land=ease(clamp((ms-c.windup-100)/430,0,1));
    const stride=ms<690?Math.sin(run*Math.PI*4)*9:0, lift=ms<690?Math.abs(Math.sin(run*Math.PI*4))*3:12*gather*(1-land);
    const hold=1-.70*land, sweep=Math.sin(gather*Math.PI/2),hx=23+21*sweep,hy=-34-36*gather;
    // Two controlled dribbles before the original running gather and sweeping sidearm hook.
    const bounce=ms>=0&&ms<600?Math.sin(Math.PI*((ms%300)/300)):0;
    const hand=[lerp(24,hx,hold)+bounce*2,lerp(-34,hy,hold)+bounce*6];
    const ball=ms<600?[hand[0]+bounce*2,lerp(hand[1],-5,bounce)]:hand;
    return {x:c.x+48*ease(run)+3*land,y:c.foot-lift,foot:c.foot,scale:c.scale,w:gather,up:gather*(1-land),stride,rot:.125*gather*(1-land)-.055*Math.sin(run*Math.PI*4)*Math.sin(run*Math.PI),ball,hand,elbow:[lerp(19,29,gather),lerp(-40,-55,gather)],leftHand:[lerp(3,-26,gather),lerp(-30,-39,gather)]};
  }
  const wind=ease(clamp(ms/c.windup,0,1)),land=ease(clamp((ms-c.windup)/440,0,1)),up=wind*(1-land),hold=1-.6*land;let shift=mode==='pouye'?25*wind:0;let lift=(mode==='pouye'?42:12)*up;
  let sx=lerp(15,18,wind),sy=lerp(-35,-78,wind);let hx=lerp(19,sx,hold),hy=lerp(-37,sy,hold);let elbowX=lerp(16,13,wind),elbowY=lerp(-37,-57,wind);return {x:c.x+shift,y:c.foot-lift,foot:c.foot,scale:c.scale,w:wind,up,stride:0,hand:[hx,hy],elbow:[elbowX,elbowY],leftHand:mode==='vetter'?[lerp(14,13,wind),lerp(-35,-73,wind)]:[-19-4*wind,-35-5*wind]}}
// Court compass: north is the right-hand basket, west is the far (upper)
// sideline and east the near (lower) sideline. Translate across the wing,
// perpendicular to the basket; preserve the original release position.
function hookBody(ms){
 const u=(a,b)=>ease(clamp((ms-a)/(b-a),0,1));
 const sweep=u(652,917)*(1-u(1070,1450));
 const chase=ms<690?Math.sin(ms/690*Math.PI*4)*Math.sin(ms/690*Math.PI):0;
 const settle=Math.sin(Math.PI*clamp((ms-1380)/345,0,1));
 const lean=.09*chase+.164*sweep+.079*settle;
 const bend=5*Math.abs(chase)+9*u(520,672)*(1-u(672,826))+12*settle;
 const co=Math.cos(lean),si=Math.sin(lean);
 const b=(x,y)=>[x*co-(y+72)*si,-72+bend+x*si+(y+72)*co];
 // Left foot plants. The right heel swings out beside the ball on the
 // windup, then trails the hips until the left foot catches the landing.
 const kick=u(632,945)*(1-u(958,1365)),tail=u(902,1090)*(1-u(1086,1384));
 const split=u(510,693)*(1-u(1210,1580));
 const rightKnee=[-12+7*chase-24*kick-4*tail,-22-12*Math.max(0,-chase)-18*kick-5*tail];
 const rightFoot=[-18-9*chase-42*kick-9*tail,-16*Math.max(0,-chase)-46*kick-4*tail];
 const leftKnee=[13+6*chase-5*split+4*settle,-23-8*Math.max(0,chase)+4*settle];
 const leftFoot=[18-9*chase-11*split,-14*Math.max(0,chase)];
 return {b,lean,legs:[
  {hip:b(-8,-72),knee:rightKnee,foot:rightFoot,roll:.22*Math.max(0,-chase)+1.23*kick+.27*tail},
  {hip:b(8,-72),knee:leftKnee,foot:leftFoot,roll:.68*sweep}
 ]}
}

function modernPlacement(c,ms){
 const p=pose(c,Math.max(0,ms)),approach=ease(clamp(ms/690,0,1)),land=ease(clamp((ms-c.windup-100)/430,0,1));
 const foot=lerp(244,365,approach);
 const jump=window.CacArcadePlayers?(ms<690?p.foot-p.y:21*Math.sin(Math.PI*clamp((ms-690)/690,0,1))):(p.foot-p.y);
 return {...p,x:421.6+5.1*land,y:foot-jump*1.75,foot,scale:p.scale*(modern&&window.CacArcadePlayers?1.40+.27*approach:1.67)};
}
function player(c,ms,drawIt=true){let p=modern?modernPlacement(c,ms):pose(c,Math.max(0,ms));let rot=p.rot||0;let b=p.ball||p.hand,ballPos=[p.x+(b[0]*Math.cos(rot)-b[1]*Math.sin(rot))*p.scale,p.y+(b[0]*Math.sin(rot)+b[1]*Math.cos(rot))*p.scale-5];
if(modern&&window.NescacrillionRetro&&window.CacArcadePlayers){
 const body=hookBody(ms),[x,y]=window.CacArcadePlayers.pose('POULTON',ms/3150,body.b).ball;
 const floor=p.foot-13.5,raw=p.y+y*p.scale/1.7;
 const dribble=ms<600?Math.pow(1-Math.abs(2*(ms%300)/300-1),6):0;
 ballPos=[p.x+x*p.scale/1.7,lerp(raw,floor,dribble)];
 if(drawIt){
  const cheer=ease(clamp((ms-c.windup-c.flight)/320,0,1)),bounce=cheer*4*Math.max(0,Math.sin(clamp((ms-c.windup-c.flight)/680,0,1)*Math.PI));
  ellipse(p.x+8,p.foot+3,32,6,'#3a2a2270');
  ctx.save();ctx.translate(p.x,p.y-bounce);ctx.scale(p.scale/1.7,p.scale/1.7);
  window.CacArcadePlayers.draw(ctx,{name:'POULTON'},{...body,phase:ms/3150,lift:Math.max(0,p.w-cheer),expression:cheer?'hype':'focus'});
  ctx.restore()
 }
 return ballPos;
}
if(!drawIt)return ballPos;
if(modern&&window.NescacrillionArt){
 const k=1.70,V=a=>[a[0]*k,a[1]*k],split=9.7+3.8*p.w,lx=-split+p.stride*.34,rx=split-p.stride*.34;
 const running=ms<690?Math.sin(Math.PI*clamp(ms/690,0,1)) : 0;
 const cycle=Math.PI*4*clamp(ms/690,0,1),stride=Math.sin(cycle)*running;
 // Alternating foreground/rear foot plants, rather than sliding a shooting pose.
 // Keep the lifted foot below the shorts hem through the entire stride.
 // A small alternating lift reads as a run without burying either sneaker.
 const hook=Math.sin(Math.PI*clamp((ms-690)/805,0,1));
 const depth=stride*8,leftFoot=-2-11*Math.max(0,-stride)-6*hook,rightFoot=-2-11*Math.max(0,stride)-12*hook;
 // The original hook and ball path are untouched; the make earns a distinct fist pump.
 const react=ease(clamp((ms-c.windup-c.flight)/320,0,1)),bounce=react*4*Math.max(0,Math.sin(clamp((ms-c.windup-c.flight)/680,0,1)*Math.PI));
 const leftElbow=[lerp(-19-3*stride,-19,react),lerp(-40-4*stride,-65,react)],leftWrist=[lerp(-25+stride*4,-22,react),lerp(-28-7*p.w-5*stride,-81,react)];
 const lk=-12+depth*.55-3*Math.max(0,-stride),rk=-12-depth*.55-3*Math.max(0,stride)-7*hook;
 const playerSpec={name:'POULTON',school:c.team,number:c.num,color:c.main,trim:c.trim,ink:c.dark,skin:c.skin,hair:c.hair};
 ellipse(p.x+8,p.foot+3,32,6,'#3a2a2270');ctx.save();ctx.translate(p.x,p.y-bounce);ctx.scale(p.scale/k,p.scale/k);ctx.rotate(rot-.055*react);
 window.NescacrillionArt.draw(ctx,playerSpec,{phase:ms/3150,lean:0,lift:Math.max(0,p.w-react),expression:ms>c.windup+c.flight?'hype':'focus',legs:[{hip:V([-5,-26]),knee:V([lx,lk]),foot:V([lx-2,leftFoot])},{hip:V([6,-26]),knee:V([rx+7*hook,rk]),foot:V([rx+2,rightFoot])}],
  left:{shoulder:V([-9,-51]),elbow:V(leftElbow),wrist:V(leftWrist),open:react<.75},
  right:{shoulder:V([9,-50]),elbow:V(p.elbow),wrist:V(p.hand),angle:lerp(1.22,-.9,p.w)+1.36*ease(clamp((ms-1050)/110,0,1))+.90*ease(clamp((ms-1190)/430,0,1))}});
 ctx.restore();return ballPos
}
// Original two-dimensional arcade player. The sprite is the same scale as the rim and court.
ellipse(p.x,p.foot+1,15,4,'#281d1950');ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.scale,p.scale);ctx.rotate(rot);ctx.lineJoin='round';
let legSplit=7+5*p.w,leftX=-legSplit+p.stride,rightX=legSplit-p.stride,leftKnee=-12-Math.max(0,p.stride)*.38,rightKnee=-12-Math.max(0,-p.stride)*.38;limb(-5,-26,leftX,leftKnee,9,7,c.skin);limb(leftX,leftKnee,leftX-2,-3,7,5,c.skin);limb(6,-26,rightX,rightKnee,9,7,c.skin);limb(rightX,rightKnee,rightX+2,-2,7,5,c.skin);
// The highlight's contrasting mint and orange shoes distinguish Poulton's sprite.
// NXXT Gen I Promise: bright aqua/orange uppers, contrasting laces,
 // dark midsole, pale yellow accent and pink heel check.
function promiseShoe(x,aqua){
 const upper=aqua?'#09a8cb':'#f96419',lace=aqua?'#ff6725':'#00a8c0';
 shape([[x-6,-9],[x-1,-10],[x+3,-6],[x+6,-3],[x+12,-2],[x+14,0],[x+13,3],[x-7,3],[x-7,-6]],upper,'#16262c',.75);
 shape([[x-7,1],[x+4,1],[x+13,0],[x+13,3],[x+2,4],[x-7,3]],'#172528');
 ln(x-7,3,x+7,3.5,'#eadea0',1.1);ln(x-6,4,x+13,4,upper,.9);
 ln(x-3,-7,x+2,-5,lace,1.5);ln(x,-5,x+5,-3.5,lace,1.4);
 shape([[x-5,-5],[x-1,-2],[x+5,-4],[x+2,-1],[x-3,0]],'#17252b');
 shape([[x-5,-3],[x-2,-1],[x+1,-2],[x-1,0],[x-5,0]],'#ee3ba5');
 ln(x-5,-9,x-2,-9,'#ef52a5',1.1);
}
promiseShoe(leftX-1,true);promiseShoe(rightX+1,false);
// Draw the rear arm before shorts and shirt so a tucked hand is occluded by the uniform.
arm([-9,-51],[-16,-42],p.leftHand,c.skin,8,5.8,5.7);
if(mode==='poulton')compressionSleeve([-9,-51],[-16,-42]);
// Tapered athletic shorts and contrasting stripe.
shape([[-12,-30],[12,-30],[16,-15],[4,-13],[0,-20],[-5,-13],[-16,-15]],c.main,'#102438',1.1);ln(-13,-28,-16,-15,c.trim,2);ln(13,-28,16,-15,c.trim,2);
// Body and non-shooting arm; see the actual team jersey and number on the front.

if(mode==='poulton')shape([[-6,-55],[-3,-57],[3,-57],[6,-55],[4,-49],[-4,-49]],'#fbfaf5','#c6ced0',.5);
let shade=ctx.createLinearGradient(-12,-54,14,-29);shade.addColorStop(0,c.main);shade.addColorStop(.75,c.main);shade.addColorStop(1,mode==='poulton'?'#a9b6c6':c.trim);shape([[-10,-53],[-4,-55],[-2,-51],[3,-51],[5,-55],[11,-53],[13,-38],[10,-29],[-10,-29],[-13,-38]],shade,'#12263c',1.2);
ln(-11,-51,-13,-39,c.trim,2.2);ln(11,-51,13,-39,c.trim,2.2);ln(-4,-54,0,-51,c.trim,1.6);ln(0,-51,4,-54,c.trim,1.6);text(0,-43,c.team,4.8,c.dark,950);text(0,-31.5,c.num,12.5,c.dark,950);
// Layered head and hair, side-facing arcade portrait rather than a stick figure.
limb(0,-54,1,-59,5,5,c.skin);shape([[-6,-62],[-7,-68],[-3,-74],[3,-75],[8,-71],[10,-65],[7,-60],[2,-58],[-4,-59]],c.skin,'#27313a',.9);shape([[-7,-66],[-8,-71],[-5,-76],[1,-77],[7,-75],[10,-70],[6,-68],[5,-72],[2,-70],[-2,-73],[-5,-68]],c.hair,'#253137',.6);if(mode==='poulton'){ln(-5,-75,0,-75,'#ffe2a0',1.4);ln(1,-75,6,-73,'#f7d078',1.2)}circle(6,-66,.7,'#473029');
// Thick, filled arm segments in deliberately authored hook, jump-shot or dunk poses.
arm([9,-50],p.elbow,p.hand,c.skin,8,6.2,6.2);if(mode==='poulton')compressionSleeve([9,-50],p.elbow);ctx.restore();if(!modern)text(p.x,p.foot+13,c.name,9,'#fff7e7',900);return ballPos}
function basketball(x,y,rot,alpha=1,r=11){if(modern&&window.NescacrillionRetro){ctx.save();ctx.globalAlpha=alpha;window.NescacrillionRetro.ball(ctx,x,y,rot,r/window.NescacrillionRetro.ballRadius);ctx.restore();return}ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(rot);
 circle(0,0,r,'#ff963e');ctx.beginPath();ctx.moveTo(-r*.8,r*.5);ctx.quadraticCurveTo(0,r*.8,r*.85,-r*.45);ctx.arc(0,0,r,-.5,2.63);ctx.closePath();ctx.fillStyle='#c95b24';ctx.fill();
 ctx.strokeStyle='#392b2a';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#512d24';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(0,0,r*.42,r,0,0,Math.PI*2);ctx.stroke();ln(-r,0,r,0,'#512d24',1.4);ctx.beginPath();ctx.ellipse(0,0,r,r*.42,0,0,Math.PI);ctx.stroke();ctx.restore()}
function defensiveLane(ms,helper=false){
 const approach=ease(clamp(ms/690,0,1));
 return helper?lerp(255,305,approach):lerp(264,352,approach)
}
function contest(ms){let jump=ms<0?0:11*Math.sin(Math.PI*clamp((ms-640)/680,0,1));const ground=modern?defensiveLane(ms):378;let x=modern?605-14*ease(clamp(ms/938,0,1))+33*ease(clamp((ms-1270)/800,0,1)):713,y=ground-jump*(modern?1.66:1);
if(modern&&window.NescacrillionRetro&&window.CacArcadePlayers){
  const approach=ease(clamp(ms/690,0,1)),close=ease(clamp(ms/995,0,1)),back=ease(clamp((ms-1200)/830,0,1));
  // Stagger the second closeout in depth and time. The release clears both.
  for(const helper of [true,false]){
   const clock=ms-(helper?74:0),groundY=defensiveLane(ms,helper);
   const spring=Math.sin(Math.PI*clamp((clock-702)/655,0,1));
   const step=ms<690?Math.sin(ms/690*Math.PI*4)*Math.sin(ms/690*Math.PI)*8:0;
   const xx=helper?688-76*close+58*back:614-78*close+36*back;
   const sc=(helper?.79:.93)+.15*approach;
   ellipse(xx,groundY+1,25,5,'#342a2250');
   ctx.save();ctx.translate(xx,groundY-(helper?20:31)*spring);ctx.scale(sc,sc);
   const legs=[-1,1].map(side=>({hip:[side*9,-44],knee:[side*15,-22-side*step],foot:[side*21,-3-Math.max(0,side*step)-3*spring]}));
   window.CacArcadePlayers.draw(ctx,{sprite:helper?'NAVY10':'NAVY',role:'defender'},{phase:clock/3150,legs,lean:0,lift:spring});
   ctx.restore()
  }
  return
 }
 if(modern&&window.NescacrillionArt){
 const k=1.7,V=a=>[a[0]*k,a[1]*k];
 const step=ms<690?Math.sin(ms/690*Math.PI*4)*Math.sin(ms/690*Math.PI)*8:0;
 const phase=clamp((ms-630)/680,0,1),reach=Math.sin(Math.PI*phase),letdown=ease(clamp((ms-2170)/350,0,1));
 const defender={name:'',sprite:'NAVY',portrait:'DEFENDER_LIGHT',school:'TRINITY',number:'3',skin:'#d9a583',hair:'#573b2b',color:'#0b2b4f',trim:'#e9c15c',ink:'#f2cc65',shoe:'#efefeb'};
 ellipse(x,ground+2,26,6,'#342a2250');ctx.save();ctx.translate(x,y);const sc=(1.55+.26*ease(clamp(ms/690,0,1)))/k;ctx.scale(sc,sc);
 window.NescacrillionArt.draw(ctx,defender,{phase:ms/3150,lean:0,legs:[{hip:V([-5,-26]),knee:V([-9,-12+step*.5]),foot:V([-11,-3+step])},{hip:V([5,-26]),knee:V([9,-12-step*.5]),foot:V([13,-3-step])}],
 left:{shoulder:V([-10,-49]),elbow:V([lerp(-18,-15,letdown),lerp(-52-4*reach,-36,letdown)]),wrist:V([lerp(-25,-20,letdown),lerp(-67-4*reach,-24,letdown)])},right:{shoulder:V([9,-49]),elbow:V([19,-42]),wrist:V([25,-35])}});
 ctx.restore();return
}ellipse(x,ground+1,modern?22:12,modern?5:3,'#281d193d');ctx.save();ctx.translate(x,y);ctx.scale(modern?1.81:1.04,modern?1.81:1.04);let skin='#ddb291';limb(-5,-26,-9,-12,8,6,skin);limb(-9,-12,-11,-3,6,4.5,skin);limb(5,-26,9,-12,8,6,skin);limb(9,-12,13,-3,6,4.5,skin);shape([[-15,-4],[-8,-4],[-2,0],[-1,3],[-15,3]],'#f3f1ec','#142834',.8);shape([[10,-4],[16,-4],[22,0],[23,3],[9,3]],'#f3f1ec','#142834',.8);shape([[-12,-30],[12,-30],[15,-14],[2,-13],[0,-20],[-3,-13],[-15,-14]],'#0b2b4f','#172734',.8);arm([-10,-49],[-18,-52],[-25,-67],skin,7.4,5.4,5.4);arm([9,-49],[19,-42],[25,-35],skin,7.4,5.4,5.4);shape([[-11,-52],[-4,-54],[0,-50],[4,-54],[11,-52],[13,-38],[10,-29],[-10,-29],[-13,-38]],'#0b2b4f','#d9b550',1);text(0,-42,'TRINITY',4.7,'#f2cc65',900);text(0,-31,'3',12,'#f2cc65',950);ellipse(0,-65,8,8.2,skin,'#26313a',.8);shape([[-8,-65],[-8,-72],[-2,-75],[6,-73],[8,-69],[4,-68],[1,-71],[-5,-68]],'#573b2b','#26313a',.6);circle(-4,-65,.75,'#473029');ln(-5,-61,-2,-61,'#694932',.65);ctx.restore()}
function pathPoint(c,t){t=clamp(t,0,1);let release=player(c,c.windup,false);if(mode==='pouye'){let f=ease(t);return [lerp(release[0],831,f),lerp(release[1],213,f)]}let u=1-t;return [u*u*release[0]+2*u*t*c.apex[0]+t*t*831,u*u*release[1]+2*u*t*c.apex[1]+t*t*213]}
function draw(ms){ctx.setTransform(ctx.canvas.width/W,0,0,ctx.canvas.height/H,0,0);ctx.clearRect(0,0,W,H);const c=config[mode];const end=c.windup+c.flight,t=ms<0?0:clamp((ms-c.windup)/c.flight,0,1),after=ms>=end;
// Arena: restrained dark seating, layered strip lighting, bright hardwood.
const wall=ctx.createLinearGradient(0,0,0,295);wall.addColorStop(0,'#101e2a');wall.addColorStop(.75,'#25383c');wall.addColorStop(1,'#131e24');rect(0,0,W,H,wall);for(let i=0;i<7;i++){const y=71+i*22;rect(0,y,W,4,'#0d1b24');rect(0,y+4,W,1,'#7d8d8625');for(let j=0;j<32;j++){let x=13+j*28+(i%2)*8;let col=['#3c5255','#536560','#64756a','#8c8875','#35464b'][((i*29+j*13)%5)];circle(x,y-7,3,col);rect(x-2.5,y-3,5,6,col)}}
for(let i=0;i<5;i++){let x=90+i*180;let gl=ctx.createLinearGradient(x,17,x,258);gl.addColorStop(0,'#f7e3a31c');gl.addColorStop(1,'#f7e3a300');shape([[x-8,15],[x+8,15],[x+80,260],[x-80,260]],gl);rect(x-24,10,48,5,'#b9c7c5');rect(x-17,15,34,3,'#fff2cd')}
rect(0,233,W,28,'#163238');ln(0,233,W,233,'#718680',2);ln(0,260,W,260,'#2d493e',2);text(450,251,'N E S C A C   •   H O O P S',12,'#9cac9e',900);
let wood=ctx.createLinearGradient(0,261,0,H);wood.addColorStop(0,'#c1955d');wood.addColorStop(1,'#e3b97b');rect(0,261,W,169,wood);for(let j=0;j<8;j++){let y=261+j*23;ln(0,y,W,y,'#805b3770',.8);for(let i=0;i<16;i++){let x=i*59+(j%2)*29;if((i+j)%4===0)rect(x,y,59,23,'#6a3c1910');ln(x,y,x+((x-450)*.04),y+23,'#8f683f80',.7)}}
// Court boundary, center circle and three-point line sit in the same ground plane.
ctx.strokeStyle='#f8ecd3';ctx.lineWidth=2.3;ctx.strokeRect(21,270,858,149);ln(450,270,450,419,'#f8ecd3',2.5);ellipse(450,345,55,28,null,'#f8ecd3',2.1);ellipse(450,345,38,19,null,'#f8ecd340',1);ctx.strokeStyle='#f8ecd3a0';ctx.lineWidth=1.8;ctx.strokeRect(705,293,174,104);ctx.strokeRect(21,293,174,104);ctx.beginPath();ctx.ellipse(705,345,48,52,0,Math.PI/2,Math.PI*1.5);ctx.stroke();ctx.beginPath();ctx.ellipse(195,345,48,52,0,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.beginPath();ctx.ellipse(831,345,210,71,0,Math.PI*.5,Math.PI*1.5);ctx.stroke();ln(831,274,879,274,"#f8ecd3a0",1.8);ln(831,416,879,416,"#f8ecd3a0",1.8);ctx.beginPath();ctx.ellipse(69,345,210,71,0,-Math.PI*.5,Math.PI*.5);ctx.stroke();ln(21,274,69,274,"#f8ecd3a0",1.8);ln(21,416,69,416,"#f8ecd3a0",1.8);
// Player animation pose and ball release are fixed keyframes; not a physics simulation.
if(mode==='poulton')contest(ms);const heldBall=player(c,ms);
// Basket and net. Board and court are fixed, and the ball follows authored keyframes.
function hoopBack(bounce){rect(887,151,7,194,'#6e8586');rect(861,151,33,5,'#c2cdc9');rect(856,149,6,67,'#bfd3db');ctx.strokeStyle='#f6f7e9';ctx.strokeRect(856,149,6,67);rect(857,176,4,17,'#fdf6e8');rect(850,210,13,4,'#b55a2c');for(let i=0;i<7;i++){let a=814+i*5.7;ln(a,213,822+i*3+bounce,240,'#f5eee0',1.1);ln(a,213,840-i*3+bounce,240,'#f5eee0',1)}ellipse(831+bounce,240,9,2,null,'#f3ead8',1.3)}
// Mirror the same baseline-aligned basket at the opposite end of the court.
ctx.save();ctx.translate(900,0);ctx.scale(-1,1);hoopBack(0);ellipse(831,213,19,4,null,'#f48632',3.3);ctx.restore();
const bounce=after&&ms<end+440?Math.sin((ms-end)/440*Math.PI*3)*(1-(ms-end)/440)*5:0;hoopBack(bounce);
let ball=heldBall;if(ms>=c.windup&&!after){ball=pathPoint(c,t);for(let n=5;n>=1;n--){let prev=pathPoint(c,Math.max(0,t-n*.018));basketball(prev[0],prev[1],t*12,.16*(1-n/6),8-n*.5)}}else if(after){let f=clamp((ms-end)/360,0,1);ball=[831+8*f,213+65*ease(f)];}basketball(ball[0],ball[1],Math.max(0,ms)*.007,1,8.7);ellipse(831,213,19,4,null,'#f48632',3.3);

// Championship scoreboard: the go-ahead three makes it 62–60, the final is 64–60.
if(mode==='vetter'){rect(327,13,246,54,'#08141b');ctx.strokeStyle='#c1a464';ctx.lineWidth=1;ctx.strokeRect(327,13,246,54);text(347,28,'TRINITY',10,'#f3cf72',900,'left');text(553,28,'NYU',10,'#b59ada',900,'right');text(374,51,after?(ms>end+800?'64':'62'):'59',25,'#f9e6ad',950);text(526,51,'60',25,'#f6f4ef',950);text(450,47,after?(ms>end+800?'FINAL':'LEAD'):'2ND',11,'#d0d7d0',900)}else{rect(401,16,98,50,'#08141b');ctx.strokeStyle='#698078';ctx.lineWidth=1;ctx.strokeRect(401,16,98,50);let countdown=mode==='poulton'?(ms<0?'0.6':ms<c.windup*.6?'0.6':ms<c.windup?'0.3':'0.0'):mode==='jarrel'?'2PT':'DUNK';text(450,43,countdown,22,mode==='poulton'?'#ff7561':'#eacc88',950);text(450,58,after?'GOOD':mode==='poulton'?'HOOK THREE':mode==='jarrel'?'MID-RANGE':'REWARD',10,'#d1d7cb',800);}
if(after){let intensity=mode==='vetter'?145:mode==='poulton'?30:mode==='jarrel'?16:10;let p=clamp((ms-end)/1600,0,1);for(let i=0;i<intensity;i++){let angle=i*2.399,dist=24+90*p;let isChamp=mode==='vetter';let x=isChamp?((i*113)%900+Math.sin(i+p*5)*32):831+Math.cos(angle)*dist;let y=isChamp?((i*37)%250-85)+p*(160+(i%6)*40):210+Math.sin(angle)*dist*.65;ctx.save();ctx.translate(x,y);ctx.rotate(i*.73+p*7);ctx.globalAlpha=isChamp? .94:Math.max(0,1-p);rect(-2,-3,isChamp?5:3,isChamp?10:6,['#f7d271','#ffedb7','#2670bb','#f9f7ef'][i%4]);ctx.restore()}}
}

// The original player and defender are placed directly on the modern fieldhouse floor.
function afterHook(dt,flight){
 const vy=2*(153-18)/(flight/1000),vx=2*(770-640)/(flight/1000);
 const fall=(Math.sqrt(vy*vy+2080*174.5)-vy)/1040,hop=clamp((dt-fall)/.42,0,1);
 const fy=dt<fall?153+vy*dt+520*dt*dt:327.5-42*4*hop*(1-hop);
 return [770+vx*.075*(1-Math.exp(-dt/.075))-28*hop,fy]
}
function modernAction(context,ms){ctx=context;modern=true;ctx.save();try{const c=config.poulton,end=c.windup+c.flight,hit=ms>=end,t=clamp((ms-c.windup)/c.flight,0,1);
 contest(ms);const hold=player(c,ms);let pos=hold;
 if(ms>=c.windup&&!hit){const release=player(c,c.windup,false),point=u=>{let v=1-u;return [v*v*release[0]+2*v*u*640+u*u*770,v*v*release[1]+2*v*u*18+u*u*153]};
  pos=point(t);const trailStart=Math.max(0,t-.115),a=point(trailStart),g=ctx.createLinearGradient(a[0],a[1],pos[0]+.001,pos[1]);
  g.addColorStop(0,'#b889ef00');g.addColorStop(.32,'#bc8bf08c');g.addColorStop(1,'#edc6ffdf');ctx.beginPath();ctx.moveTo(...a);
  for(let i=1;i<=14;i++)ctx.lineTo(...point(lerp(trailStart,t,i/14)));
  ctx.strokeStyle=g;ctx.lineWidth=6.4;ctx.lineCap='round';ctx.stroke();ctx.strokeStyle='#f8e7ffb5';ctx.lineWidth=1.6;ctx.stroke();
  for(const side of [-1,1]){
   ctx.beginPath();
   for(let i=0;i<=8;i++){
    const u=Math.max(0,t-.22*(1-i/8)),[x,y]=point(u);
    const flare=(i===0||i===8)?0:side*(4+((i*7+Math.floor(t*14))%9));
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y+flare);
   }
   ctx.lineWidth=side>0?2:3;ctx.strokeStyle=side>0?'#f0d7ff':'#b97eff';ctx.stroke()
  }
 }else if(hit)pos=afterHook((ms-end)/1000,c.flight);
 basketball(pos[0],pos[1],ms*.007,1,13.5);
 }finally{modern=false;ctx.restore()}}
function modernFocus(ms){
 modern=true;
 try{const c=config.poulton,held=player(c,ms,false),release=player(c,c.windup,false),u=clamp((ms-c.windup)/c.flight,0,1),v=1-u;
 const p=modernPlacement(c,ms),end=c.windup+c.flight;
 const [ballX,ballY]=ms<c.windup?held:ms>=end?afterHook((ms-end)/1000,c.flight):
  [v*v*release[0]+2*v*u*640+u*u*770,v*v*release[1]+2*v*u*18+u*u*153];
 return {playerX:p.x,playerGround:p.foot,playerY:p.y,defenderGround:defensiveLane(ms),helpGround:defensiveLane(ms,true),ballX,ballY};
 }finally{modern=false}
}
window.NescacrillionPoulton={duration:3150,sink:2170/3150,focus:modernFocus,drawAction:modernAction,draw(context,ms){ctx=context;ctx.save();try{draw(ms)}finally{ctx.restore()}}};
})();
