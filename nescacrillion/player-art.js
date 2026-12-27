/* NESCACrillion court cartoons — bold cel-shaded, hand-drawn arcade athletes.
 * Silhouette, hair, team kit and sneakers identify each player. The animation
 * coordinate system stays intact so the ball meets the shooting hand. */
(()=>{'use strict';
const INK='#182c32',PI=Math.PI,lerp=(a,b,t)=>a+(b-a)*t,pt=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const hex=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#a58366';
function tone(c,t){c=hex(c);const n=parseInt(c.slice(1),16),goal=t>0?255:0,amt=Math.abs(t);return '#'+[n>>16,(n>>8)&255,n&255].map(x=>Math.round(lerp(x,goal,amt)).toString(16).padStart(2,'0')).join('')}
function el(ctx,x,y,rx,ry,color,stroke=null,w=.85){ctx.beginPath();ctx.ellipse(x,y,Math.max(.05,rx),Math.max(.05,ry),0,0,PI*2);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function path(ctx,points,color,edge=null,width=.8){ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}}
function line(ctx,points,color,w=.8){ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()}
function gradient(ctx,a,b,c){const g=ctx.createLinearGradient(...a,...b);g.addColorStop(0,tone(c,.24));g.addColorStop(.40,c);g.addColorStop(1,tone(c,-.29));return g}
function capsule(ctx,a,b,ra,rb,fill){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
 path(ctx,[[a[0]+nx*ra,a[1]+ny*ra],[b[0]+nx*rb,b[1]+ny*rb],[b[0]-nx*rb,b[1]-ny*rb],[a[0]-nx*ra,a[1]-ny*ra]],fill);
 el(ctx,a[0],a[1],ra,ra,fill);el(ctx,b[0],b[1],rb,rb,fill);
}
function boneShade(ctx,a,b,ra,rb,c){return c}
function jointedLimb(ctx,a,b,c,skin,radii,far=false){
 const [r0,r1,r2]=radii,col=far?tone(skin,-.11):skin,edge=window.NescacrillionRetro?2.3:1.55;
 capsule(ctx,a,b,r0+edge,r1+edge,INK);capsule(ctx,b,c,r1+edge,r2+edge,INK);
 capsule(ctx,a,b,r0,r1,col);capsule(ctx,b,c,r1,r2,col);
 // One bold, uninterrupted cel-shadow on the lower plane. No anatomy gradients.
 for(const [u,v,ru,rv] of [[a,b,r0,r1],[b,c,r1,r2]]){
  const dx=v[0]-u[0],dy=v[1]-u[1],d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
  path(ctx,[[u[0]+nx*ru*.72,u[1]+ny*ru*.72],[v[0]+nx*rv*.72,v[1]+ny*rv*.72],[v[0]+nx*rv*.98,v[1]+ny*rv*.98],[u[0]+nx*ru*.98,u[1]+ny*ru*.98]],tone(col,-.22));
  if(window.NescacrillionRetro){
   const a=pt(u,v,.13),b=pt(u,v,.72);
   line(ctx,[[a[0]-nx*ru*.73,a[1]-ny*ru*.73],[b[0]-nx*rv*.57,b[1]-ny*rv*.57]],tone(col,.24),1.55)
  }
 }
}
function hand(ctx,wrist,angle,skin,open=true,small=1){
 ctx.save();ctx.translate(...wrist);ctx.rotate(angle);ctx.scale(small,small);
 ctx.beginPath();ctx.moveTo(-3.5,-3.4);ctx.quadraticCurveTo(.1,-4.7,4,-4);
 if(open){ctx.quadraticCurveTo(11.5,-5.1,12.6,-2.0);ctx.quadraticCurveTo(13.5,.8,9.1,1.7);ctx.quadraticCurveTo(10.2,5.4,6.1,5.5);ctx.quadraticCurveTo(1.4,5.5,-3.5,3.3)}
 else {ctx.quadraticCurveTo(10,-4.6,10,.7);ctx.quadraticCurveTo(9.1,6,3.8,5);ctx.lineTo(-3.5,3.3)}
 ctx.closePath();ctx.fillStyle=skin;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=1.6;ctx.stroke();
 line(ctx,[[5.7,-.9],[9.2,-1.2]],tone(skin,-.30),.8);
 ctx.restore();
}
function arm(ctx,a,b,c,p,opts={}){
 const {far=false,angle=null,open=true,compression=false,scale=1}=opts,col=far?tone(p.skin,-.08):p.skin;
 jointedLimb(ctx,a,b,c,p.skin,[6.25*scale,4.8*scale,3.7*scale],far);
 hand(ctx,c,angle??Math.atan2(c[1]-b[1],c[0]-b[0]),col,open,.81*scale);
 if(compression){
  const distance=Math.hypot(b[0]-a[0],b[1]-a[1]),u=distance?Math.min(.62,13/distance):0,end=pt(a,b,u);
  const shell=far?'#c8d0d1':'#f4f7f7';
  capsule(ctx,a,end,7.4*scale,5.8*scale,INK);capsule(ctx,a,end,5.9*scale,4.45*scale,shell);
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
  line(ctx,[[end[0]-dy/d*4.2*scale,end[1]+dx/d*4.2*scale],[end[0]+dy/d*4.2*scale,end[1]-dx/d*4.2*scale]],'#bcc8ce',.8);
 }
}
// Individual shoes: distinct toe shape, collar height, panel and outsole.
// A shoe is not just a recolored generic sprite.
function shoe(ctx,x,y,p,side=1,far=false){
 if(window.NescacrillionRetro)return window.NescacrillionRetro.shoe(ctx,x,y,p,side,far);
 const n=p.name,mp=n==='POULTON',re=n==='REILLY',ve=n==='VETTER',ja=n==='OKOROUGO',po=n==='POUYE';
 const base=mp?(side<0?'#06b5d5':'#ff732a'):re?'#ff751b':ve?'#204268':ja?'#1685af':po?'#f8f8ee':p.shoe||p.trim||'#f4eee5';
 const body=far?tone(base,-.14):base,sole=mp?'#202b32':re?'#623021':ve?'#f4f4eb':ja?'#f0f4e9':po?'#26313a':'#ebeadc';
 const accent=mp?(side<0?'#ff732a':'#06b5d5'):re?'#ffe1a7':ve?'#dbe8f0':ja?'#b5f0f5':po?'#aa373c':tone(base,.5);
 ctx.save();ctx.translate(x,y);ctx.lineJoin='round';ctx.scale(re?1.05:ja?1.02:ve?.99:1,1);
 const outline=(points,fill)=>curved(ctx,(x,y)=>[x,y],points,fill,INK,1.7);
 if(ve){ // navy/white higher collar, a swept white heel panel and contrasting outsole.
  outline([[-8,5],[-8,-7],[-7,-12,-3,-12],[3,-11],[6,-4],[12,-2,17,-2],[21,0,19,5],[17,6],[-8,5]],body);
  path(ctx,[[-7,-8],[-3,-9],[-1,-3],[4,1],[-4,2],[-7,0]],'#f4f0e5');
  path(ctx,[[2,-5],[7,-3],[16,-2],[11,1],[5,1]],'#f4f0e5');
  line(ctx,[[-6,-11],[-2,-12],[1,-10]],'#a8bfcc',1.3);
 }else if(ja){ // bright blue sculpted mid-top, diagonal side panel and chunky white sole.
  outline([[-8,5],[-8,-5],[-6,-11,-1,-10],[4,-9],[8,-4],[13,-4,17,-1],[21,1,19,5],[16,6],[-8,5]],body);
  path(ctx,[[-6,-3],[-1,-5],[5,-3],[13,-2],[8,1],[-3,2]],'#27638c');
  line(ctx,[[-6,-1],[0,-2],[5,0],[11,-1]],'#91d9e9',1.65);
 }else if(re){ // low orange sneaker with a smooth pointed toe and dark outsole.
  outline([[-9,4],[-8,-5],[-5,-7,-1,-7],[4,-6],[8,-3],[17,-2,20,1],[21,4,17,5],[-9,4]],body);
  path(ctx,[[-7,-4],[-2,-3],[6,-2],[14,-1],[4,1],[-5,1]],'#c3481b');
  line(ctx,[[-7,-4],[-3,-2],[3,-2],[8,-.4]],'#ffbc49',1.35);
 }else if(po){ // white chunky runner with a dark and red accent, as in the Bates photo.
  outline([[-8,5],[-8,-6],[-6,-10,-2,-10],[4,-9],[8,-4],[14,-3,18,-1],[21,2,18,5],[-8,5]],body);
  path(ctx,[[-7,-4],[-2,-4],[4,0],[11,-1],[8,2],[-5,2]],'#283f4a');
  path(ctx,[[-6,-5],[-2,-4],[0,-2],[-4,-1]],'#b34b55');
 }else{ // Poulton's mismatched NXXT-inspired silhouettes.
  outline([[-8,5],[-8,-4],[-7,-10,-2,-10],[3,-9],[8,-4],[18,-3,19,1],[21,4,17.8,6],[-8,5]],body);
  path(ctx,[[-5.7,-3.2],[-1.6,-.1],[9,-2.8],[3.5,1.3],[-1,2.1],[-5.7,.3]],mp?'#192a36':tone(base,-.3));
  if(mp)path(ctx,[[-5,-2.3],[-2.6,-.1],[3.3,-.8],[0,1.3],[-5,1.1]],'#ff4eab');
 }
 path(ctx,[[-8.1,3],[19,2.8],[19,5.7],[14.8,7],[-7.5,6.7]],sole,INK,1.1);
 line(ctx,[[-6.5,5.4],[12.8,5.3],[17.5,4.4]],mp?'#fff1a7':tone(sole,-.14),.85);
 const y0=re?-5.5:ve?-8:-7.2;
 for(let i=0;i<3;i++)line(ctx,[[-.8+i*2.1,y0+i*.9],[3.0+i*2.1,y0+1.4+i*.9]],accent,1.35);
 line(ctx,[[11,-1.7],[15,-.7],[17,.8]],tone(base,.62),1.25);
 ctx.restore()
}
function face(ctx,p,angle=0,expression='focus'){
 if(window.NescacrillionRetro)return window.NescacrillionRetro.face(ctx,p,angle,expression);
 const skin=p.skin,hair=p.hair||'#352a24',key=p.name||'',po=key==='POUYE',ja=key==='OKOROUGO',mp=key==='POULTON',re=key==='REILLY',ve=key==='VETTER',ref=key==='REFEREE';
 ctx.save();ctx.rotate(angle*.38);ctx.scale(po?1.19:re?1.22:ve?.96:ja?1.01:mp?1.05:1.08,ve?1.14:re?1.02:ja?1.12:1.08);
 const shadow=tone(skin,-.22),hype=expression==='hype';
 // Custom head silhouettes. Henry is long and angular; Dylan is broad and round.
 el(ctx,-11.8,-.8,3.3,4.6,skin,INK,1.5);
 ctx.beginPath();
 if(ve){
  ctx.moveTo(-10.8,-8);ctx.quadraticCurveTo(-11,-17,0,-17);ctx.quadraticCurveTo(12,-17,11.7,-6);
  ctx.lineTo(12.2,-.5);ctx.quadraticCurveTo(15.5,2,11.5,4.3);ctx.quadraticCurveTo(9,12.6,2.1,15);ctx.quadraticCurveTo(-8.5,14,-11.1,5.0);ctx.quadraticCurveTo(-12,-1,-10.8,-8);
 }else if(re){
  ctx.moveTo(-12.3,-8);ctx.quadraticCurveTo(-13,-16,0,-17);ctx.quadraticCurveTo(12.7,-17,13,-5);
  ctx.lineTo(13.1,-.5);ctx.quadraticCurveTo(15.5,2,12.5,4);ctx.quadraticCurveTo(12.7,11.8,3.0,13.6);ctx.quadraticCurveTo(-11.4,13.9,-12.8,5);ctx.quadraticCurveTo(-14,-1,-12.3,-8);
 }else{
  ctx.moveTo(-11.8,-8);ctx.quadraticCurveTo(-11.8,-17,0,-17);ctx.quadraticCurveTo(12.2,-17,12.5,-6);
  ctx.lineTo(12.6,-.5);ctx.quadraticCurveTo(15.3,2,12.2,4.1);ctx.quadraticCurveTo(11.4,14.2,1,14.5);ctx.quadraticCurveTo(-11.7,13.7,-12.4,5.0);ctx.quadraticCurveTo(-13.5,-1,-11.8,-8)
 }
 ctx.closePath();ctx.fillStyle=skin;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=1.7;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-10,-5);ctx.quadraticCurveTo(-7.8,-.5,-8.5,4);ctx.quadraticCurveTo(-7,10.7,1,12.8);ctx.quadraticCurveTo(-9.6,12,-10.3,5);ctx.closePath();ctx.fillStyle=shadow;ctx.fill();
 line(ctx,[[-12.2,-1.5],[-11.1,.3]],shadow,1);
 // Distinct brow silhouettes, small dark eyes and one ink gesture for mouth.
 let browY=re?-4.0:ve?-5.8:-5.0;
 line(ctx,[[-4.8,browY+.2],[-1.1,browY-(po?1.5:.75)],[1.4,browY+(po?.7:0)]],INK,re?1.8:1.5);
 line(ctx,[[5.6,browY-.3],[8.6,browY-.05],[10.4,browY+.85]],INK,1.45);
 el(ctx,-.9,-1.4,ve?1.4:1.75,re?1.8:ve?2.75:2.35,INK);
 el(ctx,8.7,-.9,ve?1.25:1.45,re?1.6:ve?2.35:2.1,INK);
 el(ctx,-.4,-2.2,.5,.56,'#fbf1db');el(ctx,9,-1.6,.4,.49,'#fbf1db');
 line(ctx,[[6.8,2.1],[8.1,3.1],[6.6,3.6]],shadow,1.0);
 if(hype){
  ctx.beginPath();ctx.moveTo(1,6.2);ctx.quadraticCurveTo(5.5,7.7,10,5.7);ctx.quadraticCurveTo(6.5,13,1,6.2);ctx.closePath();ctx.fillStyle=INK;ctx.fill();
  ctx.beginPath();ctx.moveTo(2.5,7);ctx.quadraticCurveTo(6,8.3,8.5,6.6);ctx.quadraticCurveTo(6,9.8,2.5,7);ctx.fillStyle='#fff4e3';ctx.fill()
 }else{
  ctx.beginPath();ctx.moveTo(re?.3:1.1,7.2);ctx.quadraticCurveTo(5,mp?9:6.8,9.2,6.6);ctx.strokeStyle=INK;ctx.lineWidth=1.45;ctx.stroke()
 }
 // Bespoke hair shapes: thick fringe, curls, swept blond, twists, close crop.
 ctx.beginPath();
 if(re){
  ctx.moveTo(-13,-3);ctx.quadraticCurveTo(-15.2,-8,-14,-14);ctx.quadraticCurveTo(-11,-22,-3,-21);ctx.quadraticCurveTo(6,-23,11,-18);
  ctx.quadraticCurveTo(16,-17,14,-10);ctx.quadraticCurveTo(10,-8,8,-11);ctx.quadraticCurveTo(6,-7,1,-10);ctx.quadraticCurveTo(-2,-6,-5,-9);ctx.quadraticCurveTo(-7,-4,-10,-6);
 }else if(mp){
  ctx.moveTo(-12.5,-4);ctx.quadraticCurveTo(-15,-15,-10,-18);ctx.quadraticCurveTo(-4,-23,0,-21);ctx.quadraticCurveTo(8,-22,13,-15);ctx.quadraticCurveTo(16,-10,10,-8);ctx.quadraticCurveTo(4,-9,1,-13);ctx.quadraticCurveTo(-4,-8,-9,-6);
 }else if(po){
  ctx.moveTo(-12,-5);ctx.quadraticCurveTo(-15,-12,-11,-16);ctx.quadraticCurveTo(-12,-22,-7,-20);ctx.quadraticCurveTo(-6,-24,-2.8,-21);ctx.quadraticCurveTo(0,-25,3.5,-21);ctx.quadraticCurveTo(7,-24,9,-20);ctx.quadraticCurveTo(14,-20,12,-15);ctx.quadraticCurveTo(16,-12,11.6,-8);ctx.quadraticCurveTo(2,-13,-8,-8);
 }else if(ja||ref){
  ctx.moveTo(-12,-4.7);ctx.quadraticCurveTo(-16,-18,-3,-19);ctx.quadraticCurveTo(9,-20,13,-9.2);ctx.quadraticCurveTo(4,-13,-6,-10);ctx.lineTo(-9,-5.5);
 }else if(ve){
  ctx.moveTo(-12,-5);ctx.quadraticCurveTo(-16,-10,-12,-15);ctx.quadraticCurveTo(-16,-20,-9,-21);ctx.quadraticCurveTo(-8,-26,-3.2,-23);ctx.quadraticCurveTo(0,-29,5,-24);ctx.quadraticCurveTo(11,-26,11,-21);ctx.quadraticCurveTo(17,-21,14,-15);ctx.quadraticCurveTo(16,-10,10.9,-8.7);ctx.quadraticCurveTo(7,-13,4,-12);ctx.quadraticCurveTo(-2,-16,-6,-10);ctx.quadraticCurveTo(-8,-5,-10,-6);
 }else{
  ctx.moveTo(-12,-5);ctx.quadraticCurveTo(-15,-16,-7,-18);ctx.quadraticCurveTo(5,-22,11,-16);ctx.quadraticCurveTo(15,-11,12,-8);ctx.quadraticCurveTo(3,-13,-8,-8)
 }
 ctx.closePath();ctx.fillStyle=hair;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=1.5;ctx.stroke();
 const hl=tone(hair,mp?.46:.23);
 if(mp){path(ctx,[[-9,-16],[-5,-19],[1,-19],[7,-16],[10,-13],[3,-15],[-1,-17],[-6,-14]],hl)}
 else if(re){path(ctx,[[-10,-15],[-6,-19],[2,-20],[8,-18],[10,-15],[4,-16],[-2,-17],[-7,-14]],hl);line(ctx,[[-6,-12],[-4,-14],[-2,-12]],hl,.8)}
 else if(ve){for(const [x,y] of [[-9,-19],[-3,-22],[4,-23],[10,-18]]){ctx.beginPath();ctx.moveTo(x-2,y+1);ctx.quadraticCurveTo(x,y-3,x+2.7,y-.2);ctx.strokeStyle=hl;ctx.lineWidth=1.7;ctx.stroke()}}
 else if(po){for(let i=0;i<4;i++)el(ctx,-8+i*5,-17.4+(i%2)*-1.5,1.5,1.6,hl)}
 else{line(ctx,[[-8,-15],[-3,-17],[3,-17],[6.5,-15.6]],hl,1.3)}
 ctx.restore()
}
function curved(ctx,b,points,fill,stroke=null,width=.9){
 ctx.beginPath();ctx.moveTo(...b(...points[0]));
 for(let i=1;i<points.length;i++){const a=points[i];if(a.length===2)ctx.lineTo(...b(...a));else if(a.length===4)ctx.quadraticCurveTo(...b(a[0],a[1]),...b(a[2],a[3]));else ctx.bezierCurveTo(...b(a[0],a[1]),...b(a[2],a[3]),...b(a[4],a[5]))}
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function kit(ctx,p,b,lean,compression,build=1){
 const base=p.color,trim=p.trim,ink=p.ink||trim,f=build;
 const B=(x,y)=>b(x*f,y),bodyGrad=base,shortGrad=base;
 curved(ctx,B,[[-18,-55],[17,-55],[21,-39,21,-28],[13,-26,6,-28],[1,-39],[-2,-39],[-5,-28],[-14,-26,-21,-29],[-20,-40,-18,-55]],shortGrad,INK,1.8);
 line(ctx,[B(-17,-52),B(17,-52)],INK,1.4);
 line(ctx,[B(-17,-49),B(-19,-31),B(-9,-29)],trim,2.0);line(ctx,[B(17,-49),B(18,-31),B(9,-29)],trim,2.0);
 line(ctx,[B(-9,-46),B(-11,-36),B(-10,-33)],tone(base,-.24),.85);line(ctx,[B(8,-44),B(11,-36),B(9,-32)],tone(base,.22),.75);
 if(compression)curved(ctx,B,[[-12,-91],[-7,-98],[7,-98],[12,-91],[8,-85],[-8,-85]],'#f8f7ee',INK,1.2);
 // Fitted shoulders, inset armholes, V-neck, two cloth panels, and hem fold.
 curved(ctx,B,[[-19.5,-88],[-17,-92,-10,-95],[-4.5,-88],[4.5,-88],[10,-95],[17,-92,19.5,-88],[17.8,-77,15.7,-68],[16.5,-60,18.2,-53],[-2,-49,-18.2,-53],[-16.3,-62,-15.7,-68],[-17.8,-77,-19.5,-88]],bodyGrad,INK,1.9);
 // Body shadow panels and fabric highlights follow the leaning torso.
 curved(ctx,B,[[-19,-88],[-17,-74,-14.7,-67],[-16,-60,-16.7,-55],[-12.5,-57],[-12,-69,-14,-79],[-16,-86]],tone(base,-.22));
 curved(ctx,B,[[17,-88],[15.7,-73,14.2,-67],[15,-58,16.8,-55],[12.6,-56],[11.6,-68,13.1,-78],[15.0,-87]],tone(base,-.15));
 line(ctx,[B(-19,-87),B(-17,-74),B(-15.7,-68),B(-17.4,-54)],trim,2.2);line(ctx,[B(19,-87),B(17,-74),B(15.7,-68),B(17.4,-54)],trim,2.2);
 line(ctx,[B(-10,-94),B(-4.5,-88),B(4.5,-88),B(10,-94)],trim,2.1);
 if(p.name==='REILLY'){curved(ctx,B,[[-19,-87],[-16,-77,-14.9,-68],[-16,-55],[-12.8,-56],[-13.0,-70],[-16,-85]],'#63b6e5');line(ctx,[B(15.8,-84),B(13.0,-68),B(14.6,-56)],'#63b6e5',2.4)}
 if(p.name==='OKOROUGO'){line(ctx,[B(-16.3,-86),B(-14.4,-70),B(-15.3,-55)],'#c0a368',.8);line(ctx,[B(16.3,-86),B(14.4,-70),B(15.3,-55)],'#c0a368',.8)}
 line(ctx,[B(-9,-55),B(-5,-56),B(1,-55),B(10,-56)],tone(base,-.26),.7);
 line(ctx,[B(-11,-59),B(-9,-63)],tone(base,.23),.65);line(ctx,[B(12,-59),B(10,-64)],tone(base,-.20),.6);
 // Mesh and embroidered team wordmark: readable at phone size, not fake text.
 if(window.NescacrillionRetro){
  // Pixel-scale jersey hem and seam highlights remain inside cloth edges.
  line(ctx,[B(-13,-54),B(13,-52)],tone(base,-.23),2);
  line(ctx,[B(-13,-86),B(-10,-90)],tone(trim,.32),1.8);
  line(ctx,[B(8,-91),B(13,-87)],tone(trim,.32),1.8);
 }
 const a=B(0,-77);ctx.save();ctx.translate(...a);ctx.rotate(lean||0);
 if(window.NescacrillionRetro){const retro=window.NescacrillionRetro,tag=({TRINITY:'TRI',COLBY:'COL',TUFTS:'TUF',BATES:'BAT',NYU:'NYU'})[p.school]||p.school?.slice(0,3)||'';if(tag)retro.text(ctx,0,-2,tag,11,ink,'center',32*f);if(p.number)retro.text(ctx,0,19,p.number,21,ink,'center',32*f);ctx.restore();return}
 ctx.textAlign='center';ctx.font='900 '+(p.school.length>6?7.1:8.2)+'px system-ui,sans-serif';
 ctx.lineJoin='round';ctx.strokeStyle=tone(base,-.18);ctx.lineWidth=.5;
 if(p.school){ctx.strokeText(p.school,0,0);ctx.fillStyle=ink;ctx.fillText(p.school,0,0)}
 if(p.number){ctx.font='900 21px system-ui,sans-serif';ctx.strokeStyle=p.name==='REILLY'?'#142c3e':tone(base,-.27);ctx.lineWidth=1;ctx.strokeText(p.number,0,18);ctx.fillStyle=ink;ctx.fillText(p.number,0,18)}
 ctx.restore();
}
function draw(ctx,p,r){
 if(window.NescacrillionRetro && window.CacArcadePlayers?.draw(ctx,p,r))return;
 if(window.NescacrillionRetro?.drawAthlete)return window.NescacrillionRetro.drawAthlete(ctx,p,r);
 const b=r.b||((x,y)=>[x,y]),skin=p.skin,compression=['REILLY','OKOROUGO','POULTON'].includes(p.name),build=p.name==='POUYE'?1.17:p.name==='OKOROUGO'?1.035:p.name==='POULTON'?.93:p.name==='REILLY'?1.07:p.name==='VETTER'?.93:1;
 const L=r.left,R=r.right,legs=r.legs;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 // Far leg first, then near leg. Socks/tights and toe-box stay planted.
 for(let i=0;i<2;i++){
  const leg=legs[i],far=i===0,face=p.tights?'#e8edf0':skin;
  jointedLimb(ctx,leg.hip,leg.knee,leg.foot,face,[7.5*build,5.4*build,3.7],far);
  const ankle=[leg.foot[0],leg.foot[1]-1.8],sock=pt(leg.foot,leg.knee,.30);
  capsule(ctx,sock,ankle,4.2,3.9,p.tights?'#f2f5f4':p.name==='REILLY'?'#f1f1ed':'#f4f3ec');
  if(p.tights||p.name==='REILLY'||p.name==='VETTER'){for(let j=0;j<2;j++){let q=pt(sock,ankle,.18+j*.22);line(ctx,[[q[0]-3.6,q[1]],[q[0]+3.6,q[1]]],p.trim,1.25)}}
  if(p.name==='POUYE'){
   if(i===0){let q=pt(leg.hip,leg.knee,.84);const d=[leg.knee[0]-leg.hip[0],leg.knee[1]-leg.hip[1]],n=Math.hypot(...d)||1;line(ctx,[[q[0]-d[1]/n*5,q[1]+d[0]/n*5],[q[0]+d[1]/n*5,q[1]-d[0]/n*5]],'#efe4cf',1.8)}
   else {let q=pt(leg.hip,leg.knee,.73);const d=[leg.knee[0]-leg.hip[0],leg.knee[1]-leg.hip[1]],n=Math.hypot(...d)||1;line(ctx,[[q[0]-d[1]/n*5.5,q[1]+d[0]/n*5.5],[q[0]+d[1]/n*5.5,q[1]-d[0]/n*5.5]],'#e9e8e4',2.8)}
  }
  shoe(ctx,leg.foot[0],leg.foot[1],p,i===0?-1:1,far);
 }
 // Far guide arm behind jersey; near hand in front. Reilly's left hand
 // is screen-right, so the left-handed shot never swaps hands.
 if(!r.leftFront&&!(p.name==='REILLY'&&r.guideFront))arm(ctx,L.shoulder,L.elbow,L.wrist,p,{far:true,angle:L.angle,open:L.open??true,compression,scale:build});
 if(r.rightFar)arm(ctx,R.shoulder,R.elbow,R.wrist,p,{far:true,angle:R.angle,open:R.open??true,compression,scale:build});
 kit(ctx,p,b,r.lean||0,compression,build);
 const neckTop=b(0,-102),neckBase=b(0,-93);
 capsule(ctx,neckBase,neckTop,6.5*build,5.8*build,INK);
 capsule(ctx,neckBase,neckTop,5.4*build,4.8*build,boneShade(ctx,neckBase,neckTop,5.4,4.8,skin));
 ctx.save();ctx.translate(...b(0,-114.7));face(ctx,p,r.lean||0,r.expression||'focus');ctx.restore();
 // During Reilly's catch the guide hand must be visible over the jersey.
 if(r.leftFront||(p.name==='REILLY'&&r.guideFront))arm(ctx,L.shoulder,L.elbow,L.wrist,p,{far:false,angle:L.angle,open:true,compression,scale:build});
 if(!r.rightFar)arm(ctx,R.shoulder,R.elbow,R.wrist,p,{angle:R.angle,open:R.open??true,compression,scale:build});
 ctx.restore();
}
window.NescacrillionArt={draw,arm,jointedLimb,face,shoe};
})();
