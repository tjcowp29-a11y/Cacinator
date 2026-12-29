/* Cacinator's featured athletes. Each pose is painted onto its own native
   pixel grid. The arm poses and held ball use a shared clock for continuity with
   the authored ball and audio cues. The player has no stroked-line skeleton. */
(()=>{
'use strict';
const roster={
 REILLY:{shoulder:22,waist:17.5,quad:10,arm:8.2,short:20,sleeve:1,ink:'#173c69',stripe:'#6db6e6',skin:['#733f38','#a9624a','#d48b68','#efb188','#ffcf9e','#ffe4ba']},
 POULTON:{shoulder:20,waist:16.2,quad:9.4,arm:7.8,short:22,sleeve:1,ink:'#123775',stripe:'#2549ac',skin:['#713b32','#9d5842','#cc8360','#eaa37c','#fbc499','#ffe0b4']},
 OKOROUGO:{shoulder:21.5,waist:15.5,quad:9.5,arm:8.5,short:23,sleeve:1,ink:'#101e39',stripe:'#1f3862',skin:['#291a23','#4e2c2b','#714033','#91523e','#b16e54','#df9769']},
 VETTER:{shoulder:19.8,waist:15.6,quad:9.4,arm:7.7,short:18.5,ink:'#101c36',stripe:'#1e344f',skin:['#683937','#99553d','#c47b54','#eaa275','#ffca90','#ffe2ab']},
 POUYE:{shoulder:23,waist:18.4,quad:11.4,arm:9.6,short:21,ink:'#fff0de',stripe:'#fff2dd',skin:['#281a25','#40252a','#643526','#8b4b34','#ac6441','#d99560']}
};
const navy=['#090f22','#101c38','#112651','#153675','#254285','#3459a7'],blue=['#0d1650','#0e2482','#10399b','#1458c8','#2673ea','#5993fe'],nyu=['#644b86','#9b7db4','#c4a9d7','#dcc8e7','#ede0ff','#fbf2ff'];
for(const [key,base,stripe,bottom] of [
 ['NAVY10','POULTON','#d9b97b',navy],['NAVY','VETTER','#d9b97b',navy],['BLUE','OKOROUGO','#ffd23a',blue],['NYU','OKOROUGO','#58316a',nyu],
 ['MATE12','VETTER','#17264e'],['MATE5','POULTON','#17264e'],['MATE21','OKOROUGO','#17264e']
])roster[key]={...roster[base],sleeve:0,arm:7.7,shoulder:19.6,short:22,waist:16.1,stripe,bottom};
// Natural proportions for a three-quarter view, just under six heads tall for featured players.
for(const p of Object.values(roster)){
 p.shoulder*=.745;p.waist*=.83;p.quad*=.91;p.arm*=.74;p.short+=1;
}
const W=218,H=234,X=105,Y=210,edge='#171928';
const whites=['#252344','#574979','#9488b2','#d2c8e7','#fff8f8','#ffffff'];
const wine=['#340f24','#57132b','#751732','#941e3a','#b72c49','#da5268'];
// A canvas is a mutable drawImage source. In particular, mobile browsers may
// defer compositing it. Never repaint a defender's canvas with the shooter
// (or the other defender) while the frame is still being presented.
const surfaces=new Map(),colors=[''],code=new Map(),rgba=[0];
let buf;
function surface(key){
 if(!surfaces.has(key)){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const out=canvas.getContext('2d'),frame=out.createImageData?.(W,H);
  surfaces.set(key,{canvas,out,frame,bitmap:frame?.data&&new Uint32Array(frame.data.buffer),buf:new Uint16Array(W*H)});
 }
 return surfaces.get(key);
}
const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
const id=c=>{
 if(!code.has(c)){
  code.set(c,colors.length);colors.push(c);
  const n=parseInt(c.slice(1),16);
  rgba.push(little?0xff000000|((n&255)<<16)|(n&65280)|(n>>>16):(n<<8)|255);
 }
 return code.get(c)
};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function shape(c,...pts){
 const k=id(c),n=pts.length;let top=H,bot=0;
 for(const a of pts){top=Math.min(top,a[1]+Y);bot=Math.max(bot,a[1]+Y)}
 for(let y=Math.max(0,Math.ceil(top-.5));y<Math.min(H,bot-.5);y++){
  let row=[],sy=y-Y+.5;
  for(let i=0,j=n-1;i<n;j=i++){
   const a=pts[i],b=pts[j];if((a[1]>sy)!=(b[1]>sy))row.push(X+a[0]+(sy-a[1])*(b[0]-a[0])/(b[1]-a[1]));
  }
  row.sort((a,b)=>a-b);
  for(let j=1;j<row.length;j+=2){
   const x0=Math.max(0,Math.ceil(row[j-1]-.5)),x1=Math.min(W,Math.ceil(row[j]-.5));
   if(x1>x0)buf.fill(k,y*W+x0,y*W+x1);
  }
 }
}
const brush=map=>(c,...v)=>{const points=[];for(let i=0;i<v.length;i+=2)points.push(map(v[i],v[i+1]));shape(c,...points)};
function axis(a,b,flip=1){
 let dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
 return (t,s)=>[a[0]+dx*t+dy/len*s*flip,a[1]+dy*t-dx/len*s*flip];
}
function joint(pt,rx,ry,c){
 const [x,y]=pt;shape(c,[x-rx,y-ry*.36],[x-rx*.55,y-ry],[x+rx*.45,y-ry],[x+rx,y-ry*.52],[x+rx,y+ry*.54],[x+rx*.45,y+ry],[x-rx*.55,y+ry],[x-rx,y+ry*.48])
}
// Four anatomically different contours, described as distance along limb,
// inside silhouette, outside silhouette. They swell and narrow independently.
const models={
 thigh:[[.35,-.95,.91],[.43,-.96,.93],[.68,-.82,.82],[.92,-.58,.65],[1.10,-.5,.47]],
 shin:[[-.09,-.59,.63],[.11,-.63,.64],[.33,-.68,.72],[.52,-.63,.66],[.79,-.42,.46],[1.04,-.38,.38]],
 upper:[[-.15,-.59,.46],[-.07,-.96,.88],[.15,-1.08,1.03],[.36,-.95,.99],[.58,-.94,1.03],[.82,-.67,.72],[1.09,-.56,.61]],
 fore:[[-.09,-.64,.59],[.14,-.81,.84],[.33,-.78,.82],[.68,-.52,.61],[.92,-.43,.47],[1.08,-.49,.44]]
};
function muscle(a,b,w,type,pal,back=false){
 const map=axis(a,b),C=brush((t,s)=>map(t,s*w)),path=models[type];
 function panel(c,d){const p=path.map(([t,s])=>map(t,w*s-d)),q=path.map(([t,,s])=>map(t,w*s+d));shape(c,...p,...q.reverse())}
 panel(edge,1.5);panel(pal[back?2:3],0);
 const core=back?1:2;
 shape(pal[core],...path.map(([t,,s])=>map(t,w*s)),...path.map(([t,,s])=>map(t,w*(s-.28))).reverse());
 if(type==='shin'){
  C(pal[back?3:4],.12,-.50,.28,-.56,.56,-.39,.82,-.21,.48,-.21,.34,-.29);
  C(pal[core],.20,.20,.34,.57,.64,.39,.88,.24,.58,.21,.37,.34);
  C(pal[core+1],.14,-.49,.14,.26,.24,.03,.29,-.28);
 }else if(type==='thigh'){
  C(pal[back?3:4],.38,-.74,.55,-.75,.88,-.39,.66,-.4,.45,-.59);
  C(pal[core],.42,.51,.51,.71,.8,.58,.97,.11,.84,.30);
 }else if(type==='upper'){
  C(pal[back?3:4],-.02,-.61,.10,-.83,.28,-.67,.47,-.31,.26,-.46,.12,-.37);
  C(pal[back?3:4],.38,-.53,.6,-.7,.76,-.33,.59,-.24);
  C(pal[core],.24,.56,.49,.40,.7,.39,.58,.78,.36,.69);
 }else{
  C(pal[back?3:4],.02,-.37,.14,-.58,.39,-.5,.88,-.19,.47,-.18,.28,-.28);
  C(pal[core],.14,.3,.26,.52,.55,.35,.43,.13);
 }
}
function band(a,b,w,v,pal,trim){
 const C=brush(axis(a,b));
 C(edge,-.08,-w-1,-.08,w+1,1.06,v+1,1.06,-v-1);
 C(pal[4],0,-w,0,w,1,v,1,-v);
 C(pal[2],0,w*.3,0,w,1,v,1,v*.32);
 C(pal[5],.08,-w*.83,.08,-w*.42,.8,-v*.43,.93,-v*.8);
 if(trim){C(trim,.10,-w,.10,w,.23,w-.15,.23,-w+.15);C(trim,.32,-w+.25,.32,w-.25,.38,w-.4,.38,-w+.4)}
}
const kicks={
 POULTON:[['#062752','#0063a2','#038bd1','#08b9f7','#47edff','#ff6d1b'],['#59172e','#b93216','#ec490d','#ff6d12','#ffab36','#03c9ff']],
 REILLY:[['#62232b','#ab321a','#dc491a','#ff7219','#ffad38','#ffda60']],
 VETTER:[['#111c35','#223158','#2a416e','#f1f1ee','#ffffff','#182948']],
 OKOROUGO:[['#092440','#0b305a','#115088','#237abb','#52bfe7','#a1e8ff']],
 POUYE:[['#1f2334','#696579','#b5b8c7','#eeeade','#fff9ed','#4e5166']]
};
function sneaker(k,i,f,angle){
 const [x,y]=f,cs=Math.cos(angle),sn=Math.sin(angle),C=brush((a,b)=>[x+(a*cs-b*sn)*.77,y+(a*sn+b*cs)*.8]);
 const shoe=kicks[k]||(k==='MATE21'?kicks.VETTER:k==='MATE5'?kicks.REILLY:kicks.POUYE),pal=shoe[k==='POULTON'?1-i:i]||shoe[0],max=k==='POULTON',red=k==='REILLY',vet=k==='VETTER',height=red?9:max?12:13;
 C(edge,-9,4,-9,-height+3,-6,-height+1,0,-height+3,3,-height,6,-height,9,-7,14,-5,21,-3,23,0,22,5,16,7,-6,7);
 C(pal[3],-7,2,-7,-height+4,-4,-height+4,1,-height+5,5,-height+2,9,-5,18,-3,21,-1,21,3,9,4,-5,4);
 C(pal[2],-7,-height+5,-3,-height+4,1,-5,4,2,-7,3);
 C(pal[4],-5,-height+4,0,-height+4,4,-height+2,4,-height+1,-3,-height+3);
 C(pal[4],7,-5,17,-3,20,-1,12,-1);
 C(max?'#14243b':red?'#bb3816':vet?'#172950':'#192a40',-6,-6,-2,-3,4,-2,14,-4,7,0,-1,1,-5,-1);
 if(max){C('#fe4394',-7,-4,-1,-1,4,-2,0,0,-6,0);C('#ffed96',-7,2,3,2,1,4,-7,4)}
 if(k==='POUYE')C('#c84243',-6,-6,-2,-5,-1,-3,-6,-4);
 C(max?'#202133':red?'#99311a':k==='POUYE'?'#202431':'#eeeee5',-7,3,10,3,21,1,21,4,15,5,-6,5);
 if(max)C(pal[3],-6,4,9,4,21,2,19,5,12,6,-5,6);
 for(let j=0;j<3;j++){let a=2+j*2.65,b=-height+3+j*(height-6)/3;C(pal[5],a,b,a+3,b+1,a+1.5,b+2.5,a-1,b+1)}
}
// Legs and cloth share the very same endpoints. Build the waist in torso
// space and make each hem normal to its own thigh, including a lifted knee.
function fitLeg(p,r,l,i){
 const sign=i?1:-1,body=r.b||((x,y)=>[x,y]);
 const hip=body(sign*p.waist*.55,-72),knee=[l.knee[0],l.knee[1]-15];
 const toLeg=axis(hip,knee,sign);
 const length=Math.hypot(knee[0]-hip[0],knee[1]-hip[1]);
 const cut=Math.max(.49,Math.min(.69,(p.short-3)/Math.max(27,length)));
 const half=p.quad+2.2;
 // Sleeve coordinates run from inner to outer edge. Anchor all four
 // corners before adding pleats so the lining cannot slip off a leg.
 const cloth=(s,t)=>{
  const top=body(sign*(s*(p.waist*.5+2)+p.waist*.46),-77);
  return mix(top,toLeg(cut,s*half),t)
 };
 return {hip,knee,foot:l.foot,roll:l.roll,cloth,cut,toLeg}
}
function drawLeg(p,k,l,i){
 const {hip:a,knee:b,foot:f}=l,q=p.quad,m=k==='OKOROUGO',back=!i,pal=m?whites:p.skin;
 muscle(a,b,q,'thigh',pal,back);
 muscle(b,f,q,'shin',pal,back);joint(b,q*.56,q*.58,pal[back?2:3]);joint([b[0]-1.5,b[1]-1],q*.29,q*.2,pal[back?3:4]);
 if(k==='POUYE'&&i===1)band(mix(b,f,.01),mix(b,f,.12),q*.65,q*.65,whites);
 const high=k==='VETTER'?.46:k==='POUYE'?.38:.34;
 band(mix(f,b,high),f,5.3,4.5,whites,k==='VETTER'||m?p.stripe:null);
 const roll=l.roll??Math.min(.49,Math.max(0,(-f[1]-2)*.039));
 sneaker(k,i,f,roll);
}
function trunks(p,k,r,legs){
 const b=r.b||((x,y)=>[x,y]),pal=p.bottom||(k==='POUYE'?wine:whites),w=p.waist;
 const waist=brush(b);
 waist(edge,-w-1,-78,w+1,-78,w+1,-66,0,-60,-w-1,-66);
 waist(pal[2],-w,-76,w,-76,w,-67,0,-62,-w,-67);
 for(const [i,leg] of legs.entries()){
  const C=brush(leg.cloth);
  if(k==='REILLY'){
   C(edge,-.84,.86,.87,.88,.8,1.22,-.72,1.22);
   C(whites[4],-.76,.89,.81,.89,.74,1.17,-.67,1.17);
   C(whites[3],-.73,1.09,.74,1.09,.74,1.16,-.68,1.16);
  }
  if(k==='POUYE'&&!i)C('#f5eae2',-.84,.87,.88,.89,.85,1.13,-.79,1.14);
  C(edge,-1.03,-.03,1.04,-.03,1.09,.5,1.08,1.03,.06,1.08,-1.09,1.02,-1.04,.50);
  C(pal[3],-.99,.02,.93,.02,.96,.48,.97,.96,0,1,-.97,.95,-.94,.47);
  C(pal[i?4:3],-.55,.11,.68,.08,.82,.52,.72,.87,-.29,.95,-.58,.63);
  C(pal[2],-.94,.29,-.57,.42,-.04,.86,-.41,.72,-.64,.94,-.93,.90);
  C(pal[1],-.96,.52,-.41,.91,-.87,.95);
  C(pal[2],-.49,.15,.61,.10,.42,.27,.02,.24,.37,.55);
  C(pal[i?5:4],.2,.27,.44,.32,.56,.77,.20,.63);
  if(k==='POULTON'){
   C(p.stripe,.74,.02,.88,.02,.93,.97,.74,.96);
   for(let n=0;n<3;n++)C(p.stripe,.87,.38+n*.16,.09,.73+n*.11,.84,.56+n*.16);
  }else if(k==='REILLY'){
   // Tufts split hem with navy piping and a light blue inset.
   C(edge,-.95,.76,.09,.83,.81,.54,.93,.94,.08,1,-.94,.94);
   C(p.stripe,-.95,.81,.11,.89,.83,.63,.91,.88,.08,.96,-.94,.9);
   C(edge,.08,.43,.26,.31,.54,.34,.6,.44,.72,.41,.64,.55,.48,.49,.4,.6,.34,.54,.18,.57);
  }else{
   C(p.stripe,k==='VETTER'?.47:.64,.02,.86,.02,.94,.96,k==='VETTER'?.48:.70,.95);
   if(k!=='VETTER')C(p.stripe,-.93,.84,.08,.91,.92,.84,.93,.94,.08,1,-.94,.94);
  }
 }
 waist(edge,-w-1,-80,w+1,-80,w+1,-73,6,-72,-w-1,-73);
 waist(k==='REILLY'||k==='POULTON'||k==='VETTER'?pal[3]:p.stripe,-w,-79,w,-79,w,-75,4,-74,-w,-75);
 waist(pal[4],-3,-78,2,-78,3,-76,-3,-76);
}
// Wrist choreography. Draw each contact in the player's own coordinate
// space, then interpolate the two joint angles on their shortest arcs.
// [beat, elbow.x, elbow.y, wrist.x, wrist.y, finger angle, ball offset X/Y]
const reach={
 POULTON:[
 // Basket is to camera right. In this front three-quarter view Poulton's
 // anatomical right is screen left. Keep the ball on his outside hip until
 // the last stride, carry wide, then roll the wrist across the crown.
 [[0,-28,-94,-45,-78,144,-8,11],[150,-23,-90,-32,-66,106,-4,12],
 [300,-30,-94,-49,-79,151,-7,11],[450,-25,-92,-32,-68,103,-4,12],
 [600,-30,-94,-48,-80,146,-6,11],[685,-33,-96,-44,-80,126,-9,7],
 [753,-35,-98,-54,-87,166,-10,-6],[852,-39,-104,-64,-107,222,-4,-12],
 [918,-41,-112,-63,-126,245,1,-13],[983,-34,-130,-49,-150,275,4,-12],
 [1050,-18,-139,-14,-164,304,8,-11],[1116,-16,-139,-4,-162,352],
 [1187,-16,-139,-3,-162,375],[1300,-16,-138,-4,-160,381],
 [1425,-21,-116,-17,-140,303],[1580,-27,-94,-39,-76,466],[1790,-25,-90,-31,-68,460],
 [2170,-26,-91,-30,-69,455],[2350,-37,-119,-30,-140,291],[2470,-28,-134,-27,-159,275],
 [2660,-37,-119,-32,-141,266],[2820,-31,-131,-32,-155,270],[3150,-32,-129,-33,-153,268]],
 [[0,28,-92,13,-104,-163],[150,33,-95,47,-80,47],[300,26,-93,9,-105,-156],
 [450,34,-100,46,-82,55],[600,23,-91,3,-98,-144],[690,18,-92,-5,-88,-199],
 [780,31,-95,47,-87,8],[880,39,-106,63,-107,-14],[978,41,-114,66,-120,-11],
 [1050,40,-108,65,-105,16],[1140,38,-104,62,-101,12],[1300,37,-101,53,-84,42],
 [1540,32,-92,44,-71,58],[1840,25,-89,31,-68,64],[2170,21,-90,31,-67,74],
 [2490,28,-92,23,-71,96],[3150,22,-90,29,-66,83]]
 ],
 REILLY:[
 [[0,-24,-90,-4,-95,-5],[.12,-18,-88,0,-101,-25],[.14,-13,-90,3,-98,-20],[.18,-11,-88,4,-91,-14],
 [.22,-9,-90,8,-108,-49],[.25,-5,-104,10,-123,-69],[.28,-5,-118,12,-137,-54],
 [.30,-11,-118,4,-135,-57],[.36,-21,-106,-19,-125,-65],[.46,-27,-93,-30,-74,108],[.56,-27,-90,-24,-66,78],[1,-24,-89,-24,-65,87]],
 [[0,28,-91,12,-99,-153],[.14,27,-91,26,-109,-145,-10,6],[.18,30,-89,26,-99,-131,-10,4],
 [.22,35,-98,29,-116,-106,-6,-8],[.25,38,-108,30,-132,-101,-3,-12],
 [.28,35,-130,31,-150,-83,2,-12],[.3,27,-137,37,-160,-44,8,-11],
 [.327,27,-137,38,-160,18],[.38,27,-137,38,-160,34],[.5,27,-137,38,-160,26],
 [.78,27,-137,38,-160,35],[1,27,-137,38,-160,31]]
 ],
 OKOROUGO:[
 [[0,-27,-91,-41,-75,145,-7,12],[.052,-23,-90,-21,-66,54,6,12],[.105,-21,-89,-5,-75,-1,9,11],
 [.16,-23,-90,-23,-65,110,-4,13],[.22,-31,-93,-45,-77,137,-7,11],[.27,-29,-91,-20,-68,43,6,12],
 [.32,-11,-89,3,-99,-22,13,-3],[.38,-6,-92,12,-106,-32,12,-5],[.415,0,-99,16,-119,-74,9,-9],
 [.46,9,-113,16,-138,-82,6,-12],[.49,4,-129,13,-151,-62,7,-11],[.52,-2,-135,15,-154,-38,10,-9],
 [.56,-1,-134,17,-152,29],[.652,-1,-134,17,-152,38],[.708,3,-113,21,-131,44],[.79,-17,-88,7,-83,16],[.88,-28,-91,-33,-67,98],[1,-23,-90,-24,-67,89]],
 [[0,32,-95,43,-77,27],[.052,29,-93,32,-72,70],[.105,25,-90,43,-78,40],[.16,33,-96,34,-73,96],
 [.22,32,-97,44,-81,9],[.27,28,-91,23,-71,119],[.32,32,-93,28,-109,-126],[.38,36,-99,35,-115,-108],
 [.415,40,-104,36,-128,-114],[.46,41,-118,36,-141,-116],[.52,34,-130,36,-153,-113],
 [.573,37,-122,41,-141,-85],[.685,35,-98,45,-80,42],[.79,27,-91,27,-66,91],[1,21,-90,25,-66,78]]
 ],
 VETTER:[
 [[0,-23,-90,-6,-86,14,12,4],[.13,-19,-91,-13,-107,-42,13,-2],[.16,-16,-91,-3,-102,-26,13,-3],
 [.197,-10,-91,5,-94,-28,13,-3],[.236,-6,-91,13,-104,-33,10,-6],
 [.27,4,-103,17,-123,-71,7,-11],[.302,8,-119,17,-141,-71,7,-11],[.33,2,-131,16,-151,-57,9,-10],
 [.35,-1,-134,18,-151,-45,10,-9],[.383,-1,-134,19,-150,24],[.551,-1,-134,19,-150,32],
 [.59,4,-120,23,-129,44],[.639,-10,-91,9,-81,18],[.68,-22,-91,-27,-69,111],
 [.726,-36,-99,-27,-118,-67],[.79,-35,-128,-44,-149,-118],[.88,-38,-126,-49,-145,-110],[1,-33,-130,-41,-152,-96]],
 [[0,28,-93,10,-85,161],[.13,25,-92,9,-109,-155],[.16,32,-98,22,-111,-124],[.197,30,-93,28,-110,-117],
 [.236,34,-98,34,-114,-102],[.27,39,-108,35,-132,-110],[.302,39,-122,35,-145,-104],
 [.35,34,-132,40,-153,-105],[.43,37,-128,49,-148,-72],[.535,34,-113,40,-130,-58],
 [.637,30,-93,42,-74,37],[.68,23,-90,27,-68,78],[.74,39,-110,53,-123,-43],[.79,35,-129,43,-152,-62],
 [.89,37,-125,48,-147,-64],[1,33,-131,40,-154,-70]]
 ],
 POUYE:[
 [[0,-30,-94,-14,-107,-14],[.07,-31,-94,-29,-72,93],[.14,-37,-100,-54,-91,151],[.21,-32,-94,-21,-75,40],
 [.28,-19,-91,4,-92,-33],[.316,-7,-95,15,-103,-24],[.39,-36,-101,-50,-85,146],
 [.48,-38,-111,-60,-104,172],[.56,-36,-102,-53,-93,145],[.67,-31,-95,-40,-74,102],
 [.74,-29,-92,-19,-72,56],[.86,-32,-95,-40,-101,-130],[1,-24,-92,-29,-68,104]],
 [[0,31,-93,47,-78,45,7,12],[.07,24,-90,30,-66,78,4,13],[.14,31,-93,48,-78,34,7,12],[.21,26,-90,32,-66,81,4,13],
 [.28,36,-99,38,-118,-105,-7,-10],[.316,40,-108,38,-126,-93,-6,-12],
 [.37,42,-114,44,-139,-80,1,-13],[.43,34,-131,33,-155,-100,2,-12],
 [.48,29,-134,37,-158,-37,8,-9],[.50,31,-134,41,-154,6,8,-6],
 [.54,37,-127,46,-143,69],[.568,37,-128,45,-144,78],[.61,39,-115,57,-122,39],
 [.70,29,-92,41,-73,53],[.76,33,-96,51,-87,18],[.87,30,-93,45,-102,-35],[1,25,-90,29,-66,74]]
 ]
};
function jointKeys(k,track,sign){
 const origin=roster[k].shoulder*sign,angles=[];
 let last;
 for(const [t,ex,ey,x,y,h,bx=0,by=0] of track){
  const a=[t,Math.atan2(ey+113,ex-origin),Math.atan2(y-ey,x-ex),h*Math.PI/180,
   Math.min(27,Math.max(14.1,Math.hypot(ex-origin,ey+113))),Math.min(26,Math.max(16.1,Math.hypot(x-ex,y-ey))),bx,by];
  if(last)for(let i=1;i<=3;i++)a[i]+=Math.round((last[i]-a[i])/(2*Math.PI))*2*Math.PI;
  angles.push(a);last=a
 }
 return angles;
}
for(const [k,pair] of Object.entries(reach)){
 reach[k]=pair.map((track,i)=>jointKeys(k,track,i?1:-1));
}
function stageArm(k,sign,t,b){
 const [,u,f,h,upper,fore,bx,by]=sample(reach[k][sign>0?1:0],t);
 const x=roster[k].shoulder*sign,y=-113,ex=x+upper*Math.cos(u),ey=y+upper*Math.sin(u);
 const wx=ex+fore*Math.cos(f),wy=ey+fore*Math.sin(f),wrist=b(wx,wy),end=b(wx+Math.cos(h),wy+Math.sin(h));
 return {base:b(x,y),elbow:b(ex,ey),wrist,angle:Math.atan2(end[1]-wrist[1],end[0]-wrist[0]),
  fist:k==='VETTER'&&t>.70||k==='POULTON'&&sign<0&&t>2230,ball:b(wx+bx,wy+by)}
}
const contest=[[0,42,8,0],[.18,32,-19,-13],[.34,-48,-71,-74],[.49,-54,-67,-64],[.72,63,31,34],[.82,76,68,74]];
const trailSide=[[0,61,32,19],[.27,62,46,52],[.4,68,57,70],[.66,75,52,59],[1,77,71,74]];
const weakSide=[[0,43,26,21],[.34,26,-8,-12],[.49,34,3,11],[.74,74,59,67]];
const cheer=[[.68,80,18,12],[.78,65,-33,-32],[.9,-41,-56,-48],[1,-51,-67,-60]];
function sample(seq,t){
 let i=0;while(i+1<seq.length&&t>seq[i+1][0])i++;
 const a=seq[i],b=seq[i+1];if(!b||t<=a[0])return a;
 const d=b[0]-a[0],u=(t-a[0])/d,v=1-u;
 const slope=(p,q)=>p*q>0?2*p*q/(p+q):0;
 const p=seq[i-1],q=seq[i+2];
 return a.map((x,n)=>{
  const y=b[n]??x,s=(y-x)/d;
  const m=p?slope((x-p[n])/(a[0]-p[0]),s):0,h=q?slope(s,(q[n]-y)/(q[0]-b[0])):0;
  return x+(y-x)*u*u*(1+2*v)+d*v*u*(m*v-h*u)
 })
}
function pose(k,t=0,b=(x,y)=>[x,y]){
 const p=roster[k],ms=k==='POULTON',clock=ms?t*3150:t;
 const tracks=k.startsWith('MATE')?[cheer,cheer]:[contest,k==='NAVY'?trailSide:weakSide];
 function side(sign,seq){
  if(reach[k])return stageArm(k,sign,clock,b);
  const [,u,f,h,dx=0,dy=0]=sample(seq,clock),rad=Math.PI/180;
  const x=p.shoulder*sign,y=-113;
  const depth=.74,fore=.66;
  const ex=x+sign*27*Math.cos(u*rad)*depth,ey=y+27*Math.sin(u*rad);
  const wx=ex+sign*26*Math.cos(f*rad)*fore,wy=ey+26*Math.sin(f*rad);
  const wrist=b(wx,wy),tip=b(wx+sign*Math.cos(h*rad),wy+Math.sin(h*rad));
  return {base:b(x,y),elbow:b(ex,ey),wrist,angle:Math.atan2(tip[1]-wrist[1],tip[0]-wrist[0]),
   fist:false,ball:b(wx+sign*dx,wy+dy)}
 }
 const left=side(-1,tracks[0]),right=side(1,tracks[1]);
 const ball=(ms||k==='VETTER'||(k==='OKOROUGO'&&Math.abs(t-.105)>.05)?left:right).ball;
 if(ms&&clock<600){
  const u=Math.max(0,clock%300)/300;
  ball[1]+=(-14-ball[1])*Math.pow(1-Math.abs(2*u-1),1.65);
 }
 return {left,right,ball}
}
// A continuous tapered silhouette, with the cuff and wrist painted along
// the same axes as the upper arm and forearm.
function arm(p,a,tape=false){
 const {base,elbow:e,wrist:j,angle}=a,w=p.arm,S=p.skin;
 const distal=[j[0]+Math.cos(angle)*8,j[1]+Math.sin(angle)*8];
 const local=axis(j,distal),finger=brush((t,w)=>local(t*.87,w*.76));
 joint(e,w*.68+1.3,w*.68+1.3,edge);joint(base,w+1,w+1,edge);
 muscle(base,e,w,'upper',S);muscle(e,j,w,'fore',S);
 joint(e,w*.63,w*.63,S[3]);joint([e[0]-1,e[1]-1],w*.34,w*.21,S[4]);
 if(p.sleeve){
  const end=mix(base,e,.48);
  band(base,end,w+.35,w-.6,whites);
  joint(base,w-.1,w-.1,whites[4]);
  const C=brush(axis(base,end));
  C(whites[3],-.3,w*.55,.03,w*.87,.74,w*.7,.52,w*.24,.04,w*.24);
  C(whites[1],.83,-w+.6,.83,w-.6,.92,w-.6,.92,-w+.6);
 }else{
  joint(base,w-.4,w-.4,S[3]);joint([base[0]-1,base[1]-3],w*.61,w*.32,S[4])
 }
 if(a.fist){
  joint(distal,6,6,edge);joint(distal,4.6,4.6,S[3]);
  finger(edge,-.2,-4,.75,-6,1,4,.36,6,-.2,4);
  finger(S[3],-.2,-3,.7,-4,.94,3,.3,4,-.15,3);
  finger(S[4],.38,1,.7,-1,1.19,-1,1.22,2,.68,3);
  finger(S[1],.79,-4,.9,-5,.9,0,.77,-1);
 }else{
  finger(edge,-.22,-4,.1,-5,.53,-5.5,1.29,-4.6,1.45,-2.4,1.38,1.2,.94,3,.52,4.1,.44,7,.25,8,.08,7,0,4,-.2,3.8);
  finger(S[3],-.21,-3,.18,-4.2,.61,-4.1,1.23,-3.6,1.31,-2.1,1.25,.4,.55,2.7,.37,2.9,.32,6.3,.2,6.3,.1,3,-.19,2.9);
  finger(S[2],.25,-4,.63,-4.2,1.2,-3.5,1.26,-2.4,.45,-2.1,.1,-1.8);
  finger(S[1],.74,-1.6,1.39,-2.1,1.34,-1,.7,-.6);
  finger(S[4],.06,1,.42,.4,1.23,-.5,1.12,.94,.38,2.5);
 }
 joint(j,2.55,2.55,S[3]);
 if(tape){
  const C=brush(axis(e,j));
  C(edge,.60,-4.6,.61,4.6,.93,4.1,.93,-4.1);
  C('#fff9ee',.67,-4.4,.68,4.4,.86,4,.86,-4);
 }
}
// The jersey bends with the torso. Letters and numerals are placed on
// whole pixels so they stay readable through the gather and release.
const kits={
 POULTON:['COLBY','1'],VETTER:['TRINITY','3'],OKOROUGO:['TRINITY','22'],REILLY:['TUFTS','3'],POUYE:['BATES','23'],
 NAVY10:['TRINITY','10'],NAVY:['TRINITY','3'],NYU:['NYU','31'],BLUE:['','4'],MATE12:['TRINITY','12'],MATE5:['TRINITY','5'],MATE21:['TRINITY','21']
};
const glyph={
 A:'25755',B:'65656',C:'34443',E:'74647',F:'74644',I:'72227',L:'44447',N:'57775',O:'25552',R:'65655',S:'34216',T:'72222',U:'55552',Y:'55222',
 0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717'
};
function lettering(x,y,label,unit,color,arch=false){
 const origin=Math.round(x-(label.length*4-1)*unit/2),top=Math.round(y),c=id(color);
 for(let i=0;i<label.length;i++){
  const digit=glyph[label[i]],drop=arch?Math.round(2*((i-3)/3)**2):0;
  for(let row=0;row<5;row++)for(let col=0;col<3;col++){
   if(!(digit[row] & (4>>col)))continue;
   const j=(top+drop+row*unit+Y)*W+X+origin+(i*4+col)*unit;
   for(let v=0;v<unit;v++)buf.fill(c,j+v*W,j+v*W+unit)
  }
 }
}
function jersey(k,r){
 const p=roster[k],b=r.b||((x,y)=>[x,y]),s=p.shoulder,w=p.waist;
 const cloth=p.bottom||(k==='POUYE'?wine:whites),[school,number]=kits[k];
 const ink=k.startsWith('NAVY')||k==='BLUE'?'#fff1bc':k==='NYU'?'#592f7a':p.ink;
 const C=brush(b),S=p.skin;
 // Collarbone, compression tee, side seams and hem.
 C(edge,-6,-129,6,-129,7,-122,13,-118,5,-106,-9,-109,-10,-120,-6,-123);
 C(S[2],-5,-128,5,-128,6,-121,10,-118,3,-109,-8,-117,-5,-122);
 C(S[3],0,-126,5,-126,6,-120,8,-117,4,-114,1,-119);
 C(S[1],-5,-128,6,-128,5,-123,0,-120,-5,-122);
 C(edge,-s-1,-113,-s+2,-119,-7,-123,1,-116,6,-116,9,-122,s,-119,s+3,-111,s+3,-101,s,-87,w+2,-81,w+1,-75,-w-2,-75,-w-2,-82,-w,-91,-s-2,-100);
 C(cloth[3],-s,-111,-s+3,-118,-7,-121,1,-114,6,-114,10,-120,s-1,-117,s+1,-111,s+1,-100,s-2,-88,w,-81,w,-77,-w,-77,-w,-82,-w+2,-91,-s,-100);
 C(cloth[4],-s+6,-117,-7,-120,2,-113,7,-114,11,-119,s-3,-117,s,-106,s-1,-96,w-1,-86,4,-81,-8,-83,-6,-92,-11,-99);
 C(cloth[2],-s,-113,-s+4,-116,-s+7,-101,-w+6,-94,-w+5,-86,-w+10,-80,-w+1,-82,-w+3,-93);
 C(cloth[5],-7,-112,1,-110,6,-111,-2,-109,-6,-109);
 C(cloth[2],-w+1,-85,-1,-81,8,-81,-4,-78,-w+1,-80);
 C(cloth[5],0,-84,w-1,-88,w-2,-86,6,-83);
 C(p.stripe,-s+2,-118,-s+4,-119,-s+7,-104,-w+5,-94,-w+3,-87,-w+5,-78,-w+2,-78,-w+1,-87,-w+3,-94,-s+5,-104);
 C(p.stripe,s-4,-119,s-2,-118,s,-106,s+1,-101,s-1,-101);
 C(p.stripe,-8,-122,-4,-118,1,-116,6,-116,10,-121,12,-120,8,-114,5,-112,0,-112,-5,-115,-10,-120);
 if(k==='VETTER'||k==='OKOROUGO'){
  C('#4097cc',8,-114,10,-116,13,-115,13,-112,10,-111,8,-112);
  C('#245042',8,-110,13,-110,13,-109,8,-109);
 }
 const [tx,ty]=b(1,-108),[nx,ny]=b(2,-99);
 lettering(tx,ty,school,1,ink,k==='VETTER'||k==='OKOROUGO');
 if(k==='POULTON'){
  C(ink,0,-98,3,-100,4,-100,4,-84,1,-84,1,-96,-1,-96);
  C(ink,-9,-113,-6,-112,-3,-114,-6,-111,-8,-111);
  C(edge,w-6,-81,w,-81,w,-78,w-6,-78);
 }else{
  if(k==='REILLY'){
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])lettering(nx+dx,ny+dy,number,3,ink);
  }
  lettering(nx,ny,number,3,k==='REILLY'?p.stripe:ink);
 }
}
function profile(k,r){
 const p=roster[k],cell=window.CacPlayerCells[k],S=p.skin;
 const {width,chin,hair,rows}=cell;
 const palette={'#':edge,'1':S[0],'2':S[1],'3':S[3],'4':S[4],'5':S[5],a:S[2],D:edge,H:hair[0],b:hair[1],h:hair[2],l:k==='OKOROUGO'||k==='POUYE'?'#b3695c':'#c07061',w:'#fff7db',e:edge,m:r.expression==='hype'?'#ffefd8':S[0]};
 const b=r.b||((x,y)=>[x,y]),[x,y]=b(2,-121);
 const dir=r.sprint?.turn>.35?1:k.startsWith('NAVY')||k==='NYU'||k==='BLUE'?-1:1;
 const look=r.lift??0,top=Y+Math.round(y)-chin;
 for(let j=0;j<rows.length;j++){
  const row=rows[j],sx=X+Math.round(x+dir*(1+look*2));
  for(let i=0;i<row.length;i++){
   const symbol=row[i];if(symbol==='.')continue;
   const dx=i-Math.floor(width/2);
   const dy=Math.round(look*(dx+4)*.15);
   const c=symbol==='H'&&j<5&&!cell.featured?hair[1]:palette[symbol];
   buf[(top+j-dy)*W+sx+dir*dx]=id(c)
  }
 }
 if(k==='OKOROUGO'){
  for(let i=0;i<3;i++){
   const a=b(-8+i*3,-131),z=b(-9+3*i-(i%2)*2-2*look,-114-i%3*2);
   const C=brush(axis(a,z));C(edge,0,-2,0,2,.65,2,1.02,1,1,-2);
   C(hair[0],.06,-1,.12,1,.89,1,.95,0,.6,-1);C(hair[1],.26,-1,.23,.45,.56,.4,.61,-1)
  }
 }
}
const secondarySprite=spec=>({DEFENDER_LIGHT:'NAVY',DEFENDER_DARK:spec.school==='NYU'?'NYU':'BLUE',TEAMMATE_TAN:'MATE12',TEAMMATE_LIGHT:'MATE5',TEAMMATE_DARK:'MATE21'})[spec.portrait];
function spriteKey(spec){
 // Role identity wins over a copied offensive name. Unknown explicit keys
 // fall through to the fallback renderer, never to the offensive player.
 return spec.sprite||secondarySprite(spec)||spec.name;
}
function draw(ctx,spec,r){
 const k=spriteKey(spec),p=roster[k];if(!p)return false;
 const {canvas,out,frame,bitmap,buf:ownBuffer}=surface(k);
 buf=ownBuffer;buf.fill(0);
 const legs=r.legs.map((leg,i)=>fitLeg(p,r,leg,i));
 legs.forEach((leg,i)=>drawLeg(p,k,leg,i));
 trunks(p,k,r,legs);
 const arms=pose(k,r.phase,r.b);
 if(k==='NYU'&&r.sprint){
  const {turn,drive}=r.sprint;
  for(const sign of [-1,1]){
   const a=sign>0?arms.right:arms.left;
   const swing=drive*sign,u=1.7+swing*.96,v=.05+swing*.92;
   const ex=sign*p.shoulder+24*Math.cos(u),ey=-113+24*Math.sin(u);
   const wx=ex+22*Math.cos(v),wy=ey+22*Math.sin(v);
   a.elbow=mix(a.elbow,r.b(ex,ey),turn);a.wrist=mix(a.wrist,r.b(wx,wy),turn);
   a.angle+=(v+r.lean-a.angle)*turn;
   a.fist=turn>.5;
  }
 }
 jersey(k,r);
 // Featured players face the right basket. Their anatomical right arm
 // (screen left) is nearest the camera, including Reilly's guide hand.
 // Keep this depth order through the entire arc to avoid a mid-shot pop.
 arm(p,arms.right);
 if(reach[k])profile(k,r);
 arm(p,arms.left,k==='VETTER');
 if(!reach[k])profile(k,r);
 if(bitmap){
  for(let i=0;i<buf.length;i++)bitmap[i]=rgba[buf[i]];
  out.putImageData(frame,0,0);
 }else{
 out.clearRect(0,0,W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;){
  const start=x,n=buf[y*W+x];x++;while(x<W&&buf[y*W+x]===n)x++;
  if(n){out.fillStyle=colors[n];out.fillRect(start,y,x-start,1)}
 }
 }
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(canvas,-X,-Y);ctx.restore();return true;
}
window.CacArcadePlayers={draw,pose};
})();
