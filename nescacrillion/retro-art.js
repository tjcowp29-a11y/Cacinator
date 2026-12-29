/* Cacinator sideline artwork. Render on a shared pixel grid;
   actual bitmap glyphs, individual hand-drawn head/shoe tiles, discrete crowd
   sprites and a tier-specific arcade score tile. The existing motion rig drives
   the sprites, so the release and audio timing are never regenerated. */
(()=>{
'use strict';
const WIN=typeof window!=='undefined'?window:{};
const active=!/(?:\?|&)art=ink(?:&|$)/.test(WIN.location?.search||'');
if(!active)return;
document.documentElement?.classList?.add('retro');
const glyphs=WIN.NescacrillionPixelGlyphs||{},INK='#142830',PI=Math.PI;
const rect=(ctx,x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
const poly=(ctx,pts,c,edge=null,w=3)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.lineJoin='miter';ctx.stroke()}};
const ln=(ctx,pts,c,w=3)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='square';ctx.lineJoin='miter';ctx.stroke()};
const arc=(ctx,x,y,rx,ry,a,b,c,w=3)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,a,b);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()};
function tone(c,t){const h=/^#[0-9a-f]{6}$/i.test(c)?c:'#b68c69',n=parseInt(h.slice(1),16),g=t>=0?255:0,u=Math.abs(t);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>Math.round(v+(g-v)*u).toString(16).padStart(2,'0')).join('')}
function sprite(ctx,rows,palette,x,y,u=3){
 for(let j=0;j<rows.length;j++){const row=rows[j];let i=0;while(i<row.length){const k=row[i],start=i;while(i<row.length&&row[i]===k)i++;if(palette[k])rect(ctx,x+start*u,y+j*u,(i-start)*u,u,palette[k])}}
}
function text(ctx,x,y,value,size,color,align='left',maxWidth=Infinity){
 const s=String(value).toUpperCase(),unit=Math.max(.65,Math.min(size/7,maxWidth/Math.max(1,s.length*6-1))),width=Math.max(0,(s.length*6-1)*unit);
 let start=align==='center'?x-width/2:align==='right'?x-width:x,top=ctx.textBaseline==='middle'?y-3.5*unit:y-7*unit;
 for(let k=0;k<s.length;k++)sprite(ctx,glyphs[s[k]]||glyphs['?']||[],{'1':color},start+k*6*unit,top,unit)
}
// The sprites remain on the 1/3-resolution pixel framebuffer, while
// important words are typeset over it at the display's native resolution.
const hudLabels=[];
function beginHud(){hudLabels.length=0}
function label(x,y,value,size,color,align='left',maxWidth=Infinity,alpha=1,weight=800){
 hudLabels.push({x,y,value,size,color,align,maxWidth,alpha,weight})
}
function pixelLabel(x,y,value,size,color,align='left',maxWidth=Infinity,alpha=1){
 hudLabels.push({x,y,value,size,color,align,maxWidth,alpha,pixel:true})
}
function readText(ctx,x,y,value,size,color,align='left',maxWidth=Infinity,weight=800){
 const font=(n)=>'bold '+n+'px Arial, "Liberation Sans", sans-serif';ctx.font=font(size);
 const measured=ctx.measureText(value).width;
 if(Number.isFinite(maxWidth)&&measured>maxWidth)ctx.font=font(size*maxWidth/measured);
 ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;
 // Manual font fitting avoids browser-dependent horizontal/vertical maxWidth
 // distortion on the native canvas font path.
 ctx.fillText(value,x,y)
}
function flushHud(ctx){
 ctx.save();
 for(const l of hudLabels){ctx.globalAlpha=l.alpha;
  if(l.pixel){ctx.textBaseline='alphabetic';text(ctx,l.x,l.y,l.value,l.size,l.color,l.align,l.maxWidth)}else readText(ctx,l.x,l.y,l.value,l.size,l.color,l.align,l.maxWidth,l.weight)
 }
 ctx.restore();
}
function nameplate(ctx,viewport,x,ground,name,accent,number){
 if(!name)return;
 const mobile=viewport<900,size=mobile?27:22,h=mobile?41:36;
 ctx.save();ctx.font='bold '+size+'px Arial, "Liberation Sans", sans-serif';
 const badge=number?(mobile?40:38):0,w=Math.min(mobile?330:285,Math.max(110,Math.ceil((ctx.measureText(name).width+28+badge)/3)*3));
 // Bounds are in screen space, so the badge stays on the floor during a jump,
 // does not scale erratically with the camera, and cannot clip off the edges.
 const bx=Math.max(9,Math.min(viewport-w-9,Math.round((x-w/2)/3)*3));
 const y=Math.max(86,Math.min(440-h-9,Math.round((ground+13)/3)*3));
 const notch=Math.max(bx+10,Math.min(bx+w-10,x));
 rect(ctx,bx+3,y+3,w,h,'#14202777');
 rect(ctx,bx,y,w,h,'#102a39');rect(ctx,bx,y,w,3,accent);rect(ctx,bx,y+3,3,h-3,accent);rect(ctx,bx+3,y+h-3,w-6,3,'#203d4c');rect(ctx,bx+w-5,y+3,2,3,accent);
 if(number){rect(ctx,bx+6,y+6,30,h-12,accent);readText(ctx,bx+21,y+h/2+7,number,mobile?21:19,'#102a39','center',26,800)}
 poly(ctx,[[notch-5,y],[notch,y-5],[notch+5,y]],accent);
 readText(ctx,bx+badge+(w-badge)/2+1,y+h/2+size*.34,name,size,'#fff6e2','center',w-badge-13,800);
 ctx.restore();
}
// Head tiles (13 columns x 15 rows). Pixel highlights and silhouette are
// player-specific, not one recolored template. The shooting hand is still
// the same side of the rig; only the artwork changes.
const heads={
 REILLY:[
  '...######....','..#hhHHHH#...','.#hHHHHHHH#..','#HHHHHHHHHH#.','#HHHhhHHHHHH#','#HHHHssHHHHH#',
  '#HssHssssHs##','#dssssssssss#','#dssEsssEsss#','#dssssssssss#','.##dssmsssss#','..#dsssssss#.','...#ssssss#..','....######...','.............'
 ],
 VETTER:[
  '.....##......','...##HH##....','..#HHhHHH##..','.#hHHHHHhHH#.','.#HHhHHHHHH#.','..#HssHHssH#.',
  '..#dsssssss#.','..#dsEssEss#.','..#dsssssss#.','...#dssmsss#.','...#dsssss#..','....#ssss#...','.....####....','.............','.............'
 ],
 OKOROUGO:[
  '.............','...#######...','..#HHHHHHH#..','.#HHhhhhHHH#.','.#HHHHHHHHH#.','.#dssssssss#.',
  '##dssssssss#.', '#ddssEssEss#.', '#ddssssssss#.', '.#ddssmssss#.','..#ddsssss#..','..#dsssss#...','...######....','.............','.............'
 ],
 POULTON:[
  '...#######...','..#hhhhhHH#..','.#hhhHHhHHH#.','.#HHhhhHHHH#.','.#HHHHHssss#.','.#HssHsssss#.',
  '##dssssssss#.','#ddssEssEss#.','#ddssssssss#.','.#ddssmssss#.','..#ddsssss#..','...#sssss#...','....#####....','.............','.............'
 ],
 POUYE:[
  '..##.##.##...','.#HH#HH#HH#..','.#HhHHhHHhH#.','#HHHHHHHHHHH#','#HHHHHhhHHHH#','#HddddsssssH#',
  '#dssssssssss#','#dssEsssEsss#','#dssssssssss#','#ddsssmsssss#','.##ddssssss#.','..#dssssss#..','...#sssss#...','....#####....','.............'
 ],
 REFEREE:[
  '.............','...#######...','..#HHHHHHH#..','.#HHHHHHHHH#.','.#HhhhhHHHH#.','.#Hssssssss#.',
  '##dssssssss#.','#ddssEssEss#.','#ddssssssss#.','.#ddssmssss#.','..#ddsssss#..','...#sssss#...','....#####....','.............','.............'
 ]
};
const generic=heads.REFEREE;
function face(ctx,p,angle=0,expression='focus'){
 const rows=heads[p.name]||generic,hair=p.hair||'#382c2b',skin=p.skin||'#d8ae82';
 const palette={'#':INK,H:hair,h:tone(hair,.37),s:skin,d:tone(skin,-.30),E:'#17242b',m:expression==='hype'?'#fff0ce':'#49332d'};
 ctx.save();ctx.rotate(angle*.25);const u=2.85,wide=p.name==='REILLY'?1.10:p.name==='VETTER'?.91:p.name==='POUYE'?1.07:1;
 ctx.scale(wide,p.name==='VETTER'?1.11:1);sprite(ctx,rows,palette,-13*u/2,-23,u);
 if(expression==='hype'){rect(ctx,1.3,3.8,5.7,2.85,'#3b2a29');rect(ctx,1.3,3.8,5.7,1.3,'#fff0ce')}
 ctx.restore()
}
// Separate pixel sneaker patterns, paired with the individual colorways.
const shoeTiles={
 REILLY:['..#####....','.#aaaaa#...','.#bbbbba##.','#aaaaaaabb#','###########','.sssssssss.'],
 VETTER:['..####.....','.#aaaa##...','.#aawwab##.','#aawwwaaab#','###########','.sssssssss.'],
 OKOROUGO:['..#####....','.#aaabb#...','.#aabbaa##.','#abbbbaaab#','###########','.sssssssss.'],
 POULTON:['..#####....','.#aabwa#...','.#aaaaab##.','#aapbbbaaa#','###########','.sssssssss.'],
 POUYE:['..#####....','.#aaaaw#...','.#abbbaa##.','#aapaaaaab#','###########','.sssssssss.']
};
function shoe(ctx,x,y,p,side=1,far=false){
 const n=p.name,mp=n==='POULTON',base=mp?(side<0?'#16c4d4':'#f9772f'):n==='REILLY'?'#ff832b':n==='VETTER'?'#25476d':n==='OKOROUGO'?'#278bb5':n==='POUYE'?'#fff2d9':p.shoe||'#e9ead4';
 let acc=mp?(side<0?'#fb782e':'#20b9d4'):n==='REILLY'?'#e04e20':n==='VETTER'?'#f5f0db':n==='OKOROUGO'?'#83def0':'#485f66';
 const palette={'#':INK,a:far?tone(base,-.13):base,b:acc,w:n==='VETTER'?'#f4e9d9':tone(acc,.52),p:mp?'#f34ea5':'#98394b',s:mp?'#ebce79':n==='POUYE'?'#263b44':n==='REILLY'?'#8b4127':'#f5ead8'};
 sprite(ctx,shoeTiles[n]||shoeTiles.POUYE,palette,x-9,y-12,2.75);
}
// Only the sideline crew uses this adapter. On-court players share
// the same pixel palette with their necks, hands and legs.
function crew(key){
 const cell=WIN.CacPlayerCells?.[key];if(!cell)return;
 const [H,b,h]=cell.hair;
 return {...cell,height:cell.rows.length,center:.5,palette:{'#':'#201e2d',H,h,b,D:'#201e2d',a:'#cb8c6d',l:'#bd6c58',m:'#703b3b',1:'#803e37',2:'#b57054',3:'#e2a37c',4:'#f7c497',5:'#ffe0bd',w:'#fff5d6',e:'#17192a'}}
}
// Championship sideline close-up. Keep the same skull and jaw while
// lifting the cheek, lower eyelid and corners of the mouth together.
const cosgrove=[
 '.......#########',
 '.....##345555554##',
 '....#3344555555443#',
 '...#334445555544443#',
 '..#h3344444444444443#',
 '..#h2333444444444443#',
 '.#hH2333333334443333#',
 '.#hH23344444444444443#',
 '.#HH23333333344433333#',
 '.#HH23322111134321113#',
 '.#HH23233332234332332#',
 '.#H123333wwe334433we3#',
 '#34122333443334433343#',
 '#23122333444334444443#',
 '#341223333333344455443#',
 '.#2122333333322112233#',
 '..##12223333333333333#',
 '....#1223333333333333#',
 '....#122233321111123#',
 '.....#12223333333333#',
 '.....#12222333444433#',
 '......#122222333333#',
 '.......##122222222#',
 '.........#########'
];
function coachReaction(ctx,smile,nod,tense=false){
 const rows=cosgrove.slice(),p=crew('COACH');
 if(tense){
  rows[7]='.#hH23344222222444443#';
  rows[8]='.#HH23333444444443333#';
  rows[9]='.#HH23221122334332113#';
  rows[10]='.#HH23233321134212332#';
  rows[17]='....#1223333211112333#';
  rows[18]='....#122233213333123#';
 }
 if(smile>.16){
  rows[12]='#34122322333234432333#';
  rows[16]='..##12223323333333323#';
  rows[17]='....#1223321333333123#';
  rows[18]='....#122233211111123#';
 }
 if(smile>.5){
  rows[11]='.#H123332wee334433we3#';
  rows[13]='#23122334444334434443#';
  rows[16]='..##12233233333333323#';
  rows[17]='....#1223211111111123#';
  rows[18]='....#122331wwwwwww13#';
  rows[19]='.....#12223111111133#';
  rows[20]='.....#12222334444433#';
 }
 sprite(ctx,rows,{...p.palette,H:'#8d7773',h:'#cebbb0',w:'#fffceb'},-12,-123+2*nod,1.14);
}
function drawPortrait(ctx,key,x,chin,size=1){
 const p=crew(key);if(!p)return false;
 const cell=1.34*size;
 sprite(ctx,p.rows,p.palette,x-p.width*.5*cell,chin-p.chin*cell,cell);
 return true
}
const athleteCanvases=new Map();
function drawAthlete(ctx,p,r){
 const u=1.5,W=144,H=164,ox=-108,oy=-225,buf=new Uint16Array(W*H),colors=[''],ids=new Map();
 const key=p.portrait?'':p.name||'',portraitKey=p.portrait||key,skin=({POULTON:'#d9a075',VETTER:'#d6aa82',OKOROUGO:'#996344',POUYE:'#754b36',REILLY:'#dfb091',REFEREE:'#d8a681'})[key]||p.skin||'#b2825b',hair=p.hair||'#352820',base=p.color||'#ece6d8',trim=p.trim||'#20334b',ink=p.ink||trim;
 const outline='#2b252b',shade=tone(skin,-.32),highlight=tone(skin,.24);
 // Individually drafted character silhouettes, not full-body palette swaps.
 // Torso, waist, legs, arms, shorts, and neck each get separate proportions;
 // only the wrist and foot endpoints stay fixed to preserve ball contact.
 const physiques={
  REILLY:{shoulder:1.18,waist:1.04,shorts:1.08,hem:-3,arm:1.08,leg:1.04,neck:1.11,sock:.34},
  VETTER:{shoulder:1.03,waist:.91,shorts:.98,hem:-5,arm:.92,leg:.96,neck:1.00,sock:.47},
  OKOROUGO:{shoulder:1.10,waist:.90,shorts:.98,hem:1,arm:.97,leg:.97,neck:1.01,sock:.28},
  POULTON:{shoulder:1.08,waist:.98,shorts:1.02,hem:0,arm:.98,leg:1.01,neck:1.04,sock:.32},
  POUYE:{shoulder:1.24,waist:1.04,shorts:1.10,hem:1,arm:1.16,leg:1.16,neck:1.16,sock:.42}
 };
 const shape=physiques[key]||({DEFENDER_LIGHT:{shoulder:1.08,waist:.96,shorts:1.03,hem:0,arm:1.01,leg:1.00,neck:1.02,sock:.4},DEFENDER_DARK:{shoulder:1.13,waist:.98,shorts:1.05,hem:0,arm:1.04,leg:1.04,neck:1.06,sock:.4},TEAMMATE_DARK:{shoulder:1.15,waist:.97,shorts:1.04,hem:0,arm:1.06,leg:1.04,neck:1.06,sock:.38},TEAMMATE_TAN:{shoulder:1.04,waist:.93,shorts:.98,hem:-2,arm:.96,leg:.98,neck:.98,sock:.4},TEAMMATE_LIGHT:{shoulder:1.07,waist:.99,shorts:1.03,hem:-1,arm:1.04,leg:1.04,neck:1.02,sock:.4}})[portraitKey]||{shoulder:1.03,waist:1,shorts:1,hem:0,arm:1,leg:1,neck:1,sock:.4};
 const referee=key==='REFEREE',compression=referee||['REILLY','OKOROUGO','POULTON'].includes(key),b=r.b||((x,y)=>[x,y]),mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const B=(x,y)=>{
  const t=Math.max(0,Math.min(1,(-y-55)/32)),width=y>=-55?shape.shorts:shape.waist+(shape.shoulder-shape.waist)*t;
  return b(x*width,y+(y>=-55?shape.hem*Math.max(0,(y+55)/29):0));
 };
 const id=c=>{if(!ids.has(c)){ids.set(c,colors.length);colors.push(c)}return ids.get(c)};
 const put=(x,y,c)=>{if(x>=0&&x<W&&y>=0&&y<H)buf[y*W+x]=c};
 function region(minX,minY,maxX,maxY,c,inside){
  const k=id(c),l=Math.max(0,Math.floor((minX-ox)/u)),rr=Math.min(W-1,Math.ceil((maxX-ox)/u)),t=Math.max(0,Math.floor((minY-oy)/u)),bb=Math.min(H-1,Math.ceil((maxY-oy)/u));
  for(let y=t;y<=bb;y++)for(let x=l;x<=rr;x++)if(inside(ox+(x+.5)*u,oy+(y+.5)*u))put(x,y,k);
 }
 function pg(points,c){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  region(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),c,(x,y)=>{
   let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside;
  });
 }
 function tube(a,b,ra,rb,c){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy||1,m=Math.max(ra,rb);
  region(Math.min(a[0],b[0])-m,Math.min(a[1],b[1])-m,Math.max(a[0],b[0])+m,Math.max(a[1],b[1])+m,c,(x,y)=>{
   const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/d)),rad=ra+(rb-ra)*t;
   return (x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2<=rad*rad;
  });
 }
 function edged(points,c,edge=outline){pg(points,c);for(let i=0;i<points.length;i++)tube(points[i],points[(i+1)%points.length],1.5,1.5,edge)}
 function tile(rows,pal,x,y,cell=1){
  const sx=Math.round((x-ox)/u),sy=Math.round((y-oy)/u);
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
   const c=pal[rows[j][i]];if(c){const k=id(c);for(let dy=0;dy<cell;dy++)for(let dx=0;dx<cell;dx++)put(sx+i*cell+dx,sy+j*cell+dy,k)}
  }
 }
 // The same upper-left lighting as the portrait art, in a discrete color
 // ramp. Evaluate the two tapered muscles as one continuous silhouette;
 // the nearest surface owns each cell, so elbow/knee borders never double.
 function limb(a,e,w,r0,r1,r2,c,far=false){
  const mid=far?tone(c,-.11):c,levels=[-.40,-.22,0,.16,.30].map(v=>id(tone(mid,v))),edge=id(outline);
  const segments=[[a,e,r0,r1,1.13],[e,w,r1,r2,1.16]].map(([v,z,rv,rz,bulge])=>{
   const dx=z[0]-v[0],dy=z[1]-v[1],length=Math.hypot(dx,dy)||1;
   return {v,z,rv,rz,bulge,dx,dy,length,len2:length*length,nx:-dy/length,ny:dx/length};
  });
  const margin=Math.max(r0,r1,r2)*1.2+2,mnx=Math.min(a[0],e[0],w[0])-margin,mxx=Math.max(a[0],e[0],w[0])+margin,mny=Math.min(a[1],e[1],w[1])-margin,mxy=Math.max(a[1],e[1],w[1])+margin;
  const loX=Math.max(0,Math.floor((mnx-ox)/u)),hiX=Math.min(W-1,Math.ceil((mxx-ox)/u)),loY=Math.max(0,Math.floor((mny-oy)/u)),hiY=Math.min(H-1,Math.ceil((mxy-oy)/u));
  for(let iy=loY;iy<=hiY;iy++)for(let ix=loX;ix<=hiX;ix++){
   const x=ox+(ix+.5)*u,y=oy+(iy+.5)*u;
   let best=Infinity,light=0;
   for(const v of segments){
    const t=Math.max(0,Math.min(1,((x-v.v[0])*v.dx+(y-v.v[1])*v.dy)/v.len2));
    const cx=v.v[0]+t*v.dx,cy=v.v[1]+t*v.dy,rx=x-cx,ry=y-cy;
    const swell=4*t*(1-t),radius=(v.rv+(v.rz-v.rv)*t)*(1+(v.bulge-1)*swell);
    const d2=rx*rx+ry*ry;
    // A rounded, lit cross-section; near the joint the overlapping muscle
    // with the deepest surface wins instead of leaving a black seam.
    const distance=Math.sqrt(d2)-radius;
    if(distance<best){
     best=distance;
     const side=Math.max(-1,Math.min(1,(rx*v.nx+ry*v.ny)/radius)),z=Math.sqrt(Math.max(0,1-side*side));
     const lit=side*(-.79*v.nx-.63*v.ny)+z*.30+.09*swell;
     const crease=.05*t*t*t*t;
     light=lit-crease;
    }
   }
   if(best>.95)continue;
   if(best>-.19)put(ix,iy,edge);
   else{const shade=Math.max(0,Math.min(levels.length-1,Math.round(2+light*2.9)));put(ix,iy,levels[shade])}
  }
 }
 // The jersey and shorts use curved bands of textile shading on the same
 // raster grid. Keep the hand-drawn seam/fold marks on top.
 function fabric(points,c){
  edged(points,c);
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const baseId=id(c),palette=[-.28,-.14,0,.13,.24].map(v=>id(tone(c,v)));
  for(let iy=Math.max(0,Math.ceil((minY-oy)/u));iy<Math.min(H,Math.floor((maxY-oy)/u));iy++){
   const y=oy+(iy+.5)*u,cross=[];
   for(let k=0,j=points.length-1;k<points.length;j=k++){
    let a=points[j],b=points[k];if((a[1]>y)!==(b[1]>y))cross.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
   }
   cross.sort((a,b)=>a-b);
   for(let j=0;j+1<cross.length;j+=2){
    const left=cross[j],right=cross[j+1],width=right-left;if(width<3)continue;
    for(let ix=Math.max(0,Math.ceil((left+1.1-ox)/u));ix<Math.min(W,Math.floor((right-1.1-ox)/u));ix++){
     const x=ox+(ix+.5)*u;if(buf[iy*W+ix]!==baseId)continue;
     const t=(x-left)/width,vertical=(y-minY)/(maxY-minY||1),wrap=Math.sqrt(Math.max(0,1-((t-.41)*1.8)**2));
     const reflect=2.0+1.7*wrap-1.6*t-.4*vertical;
     put(ix,iy,palette[Math.max(0,Math.min(palette.length-1,Math.round(reflect)))]);
    }
   }
  }
 }
 function sneakers(leg,i){
  const f=leg.foot,x=f[0],y=f[1],P=(dx,dy)=>[x+dx*(key==='POULTON'?.86:1),y+dy];
  if(referee){edged([P(-8,4),P(-8,-9),P(-2,-11),P(4,-8),P(8,-3),P(17,-2),P(20,1),P(18,5)],'#293442');tube(P(-7,5),P(17,5),1.6,1.4,'#d0d1cc');return}
  const mp=key==='POULTON',c=mp?(i===0?'#14c8e1':'#ff732b'):key==='REILLY'?'#ff842d':key==='VETTER'?'#254879':key==='OKOROUGO'?'#258ac3':key==='POUYE'?'#f6f1df':p.shoe||'#e9e3ce';
  const acc=mp?(i===0?'#f98532':'#19c7dc'):key==='REILLY'?'#bd4524':key==='VETTER'?'#f4efdf':key==='OKOROUGO'?'#b6def0':'#434754',col=mp?c:i===0?tone(c,-.12):c;
  const high=key==='VETTER'||key==='OKOROUGO'?12:key==='REILLY'?7:10;
  edged([P(-8,3),P(-8,-high+3),P(-5,-high),P(2,-high),P(5,-high+4),P(10,-4),P(17,-3),P(21,0),P(21,4),P(17,6),P(-7,6)],col);
  pg([P(-7,-high+3),P(-3,-high+2),P(3,-high+4),P(8,-4),P(17,-3),P(18,-1),P(5,-1),P(-3,-3)],tone(col,.3));
  pg([P(-7,-3),P(-2,-4),P(5,0),P(12,-2),P(16,-1),P(9,2),P(-4,2)],mp?'#27303b':acc);
  if(mp){pg([P(-6,-2),P(-2,0),P(2,-1),P(0,1),P(-5,1)],'#f44799');tube(P(-7,3),P(17,3),1.2,1.1,'#2a303a');pg([P(10,-4),P(17,-3),P(20,0),P(13,0)],c)}
  if(key==='POUYE')pg([P(-7,-4),P(-3,-5),P(1,-1),P(-4,0)],'#ae394a');
  tube(P(-7,4),P(18,4),1.7,1.6,mp?'#f3da88':key==='REILLY'?'#743322':key==='POUYE'?'#243b48':'#f4f0df');
  for(let n=0;n<3;n++)tube(P(0+n*3,-high+3+n*1.5),P((mp?2:3)+n*3,-high+4+n*1.5),mp?.6:.75,mp?acc:'#f1eadb');
 }
 for(let i=0;i<2;i++){
  const l=r.legs[i],far=i===0,c=referee?'#303547':p.tights?'#e3e6ed':skin;
  limb(l.hip,l.knee,l.foot,9.2*shape.leg,referee?7.2:6.25*shape.leg,referee?5.7:4.1*shape.leg,c,far);
  if(referee){sneakers(l,i);continue}
  const sock=mix(l.foot,l.knee,shape.sock),end=[l.foot[0],l.foot[1]-1];
  tube(sock,end,4.9,4.3,outline);tube(sock,end,3.75,3.4,far?'#bdc6d1':'#f8f3e8');tube(mix(sock,end,.25),mix(sock,end,.8),1.2,1.2,'#e8e9e2');
  if(p.tights||key==='VETTER'||key==='REILLY'){let s=mix(sock,end,.26);pg([[s[0]-4,s[1]-2],[s[0]+4,s[1]-2],[s[0]+4,s[1]+1],[s[0]-4,s[1]+1]],trim)}
  if(key==='POUYE'){const s=mix(l.hip,l.knee,i===0?.85:.65);tube([s[0]-4.5,s[1]],[s[0]+4.5,s[1]],1.6,1.6,'#eee1c7')}
 }
 // Paint both shoes after the leg layer; the foreground shin must not obscure
 // the aqua shoe during the crossing stride. Stable limb indices own colors.
 if(!referee)for(let i=0;i<2;i++)sneakers(r.legs[i],i);
 function arm(a,far){
  const center=b(0,-87),A=[center[0]+(a.shoulder[0]-center[0])*shape.shoulder,a.shoulder[1]],E=a.elbow,J=a.wrist;
  limb(A,E,J,8.3*shape.arm,5.7*shape.arm,4.2*shape.arm,skin,far);
  const angle=a.angle??Math.atan2(J[1]-E[1],J[0]-E[0]),dx=Math.cos(angle),dy=Math.sin(angle),end=[J[0]+dx*(a.open===false?6:9),J[1]+dy*(a.open===false?6:9)];
  const H=(d,n)=>[J[0]+dx*d-dy*n,J[1]+dy*d+dx*n],handColor=far?tone(skin,-.16):skin;
  edged([H(-2,-3.8),H(5,-4.4),H(a.open===false?8:11,-2.6),H(a.open===false?7:11,1.8),H(7,4.6),H(-2,3.5)],handColor);
  pg([H(0,1.2),H(8,1.5),H(7,4),H(0,3)],tone(handColor,-.23));
  if(a.point){tube(H(7,-1.6),H(15,-1.6),2,1.3,outline);tube(H(7,-1.6),H(15,-1.6),1.1,.75,skin)}
  else if(a.open!==false){tube(H(3,-2.8),H(9,-2.4),.7,.7,highlight);tube(H(8,-.7),H(10,-.7),.65,.65,shade);tube(H(7,1.6),H(10,1.1),.65,.65,shade)}
  if(compression){const k=mix(A,E,Math.min(.58,14/(Math.hypot(E[0]-A[0],E[1]-A[1])||1)));tube(A,k,9.0*shape.arm,7.0*shape.arm,outline);tube(A,k,7.5*shape.arm,5.5*shape.arm,far?'#bcc8d3':'#fff7e8');tube(mix(A,k,.4),k,2.0,1.2,far?'#aab4c0':'#d1d9df')}
 }
 if(!r.leftFront&&!(key==='REILLY'&&r.guideFront))arm(r.left,true);
 if(r.rightFar)arm(r.right,true);
 // Big, highly readable uniform blocks. Color panels, shorts and a contrasting
 // jersey number occupy actual raster cells rather than a scaled font.
 if(!referee){
 const shorts=[[-17,-55],[17,-55],[20,-43],[22,-29],[17,-26],[6,-28],[0,-38],[-5,-28],[-17,-26],[-22,-30],[-21,-42]].map(a=>B(...a));
 fabric(shorts,base);
 pg([B(-19,-52),B(-12,-52),B(-11,-34),B(-20,-31)],tone(base,-.27));
 pg([B(14,-52),B(18,-52),B(21,-32),B(12,-32)],tone(base,-.18));
 tube(B(-19,-50),B(-20,-31),1.7,1.6,trim);tube(B(18,-50),B(20,-31),1.7,1.6,trim);
 tube(B(-17,-54),B(17,-54),2,2,outline);
 pg([B(-11,-50),B(-7,-43),B(-8,-34),B(-12,-31),B(-10,-41)],tone(base,-.17));
 pg([B(3,-50),B(7,-43),B(11,-31),B(7,-33)],tone(base,-.22));
 pg([B(-17,-47),B(-15,-32),B(-8,-29),B(-14,-35)],tone(base,.22));
 pg([B(14,-46),B(17,-32),B(11,-30),B(14,-36)],tone(base,.18));
 tube(B(-19,-29),B(-7,-28),1.15,1.15,trim);tube(B(7,-28),B(19,-29),1.15,1.15,trim);
 }else {edged([B(-16,-55),B(16,-55),B(15,-46),B(-15,-46)],'#303547');}
 if(compression)edged([B(-11,-96),B(11,-96),B(15,-87),B(-15,-87)],'#fff7e8');
 const torso=[[-21,-87],[-18,-92],[-12,-96],[-8,-96],[-4,-90],[4,-90],[9,-96],[15,-94],[21,-88],[20,-81],[16,-71],[17,-55],[11,-52],[-13,-53],[-17,-55],[-16,-71],[-20,-80]].map(a=>B(...a));
 fabric(torso,base);
 pg([B(-19,-87),B(-13,-90),B(-11,-70),B(-13,-56),B(-18,-56),B(-16,-70)],tone(base,-.25));
 pg([B(14,-91),B(19,-87),B(16,-70),B(18,-56),B(12,-56),B(11,-71)],tone(base,-.16));
 pg([B(-15,-89),B(-10,-90),B(-7,-80),B(-12,-72),B(-13,-57),B(-16,-58),B(-14,-73)],tone(base,.18));
 pg([B(8,-88),B(15,-87),B(14,-78),B(11,-71),B(13,-56),B(9,-58),B(8,-72)],tone(base,-.12));
 pg([B(-9,-55),B(-3,-57),B(4,-56),B(10,-58),B(13,-54),B(1,-53)],tone(base,-.3));
 tube(B(-18,-87),B(-15,-70),1.5,1.5,trim);tube(B(-15,-70),B(-17,-55),1.5,1.5,trim);
 tube(B(18,-87),B(15,-70),1.5,1.5,trim);tube(B(15,-70),B(17,-55),1.5,1.5,trim);
 tube(B(-10,-94),B(-4,-89),1.5,1.5,trim);tube(B(-4,-89),B(4,-89),1.5,1.5,trim);tube(B(4,-89),B(10,-94),1.5,1.5,trim);
 if(key==='OKOROUGO')tube(B(12,-86),B(13,-58),1.2,1.2,'#d4b76d');
 if(referee)for(const x of [-12,-4,4,12])pg([B(x-2,-88),B(x+2,-88),B(x+2,-56),B(x-2,-56)],'#292d3c');
 const tags={TUFTS:'TUFT',TRINITY:'TRIN',COLBY:'COLBY',BATES:'BATES',NYU:'NYU'},miniLetters={A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['111','100','100','100','111'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],I:['111','010','010','010','111'],L:['100','100','100','100','111'],N:['101','111','111','111','101'],O:['111','101','101','101','111'],R:['110','101','110','101','101'],S:['111','100','111','001','111'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],Y:['101','101','010','010','010']};
 const tag=tags[p.school];if(tag&&p.number){const at=B(0,-86);for(let i=0;i<tag.length;i++)tile(miniLetters[tag[i]]||miniLetters.I,{'1':ink},at[0]-(tag.length*4-1)*u/2+i*4*u,at[1])}
 if(p.number){const number=String(p.number),mini={'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','111']};const pos=B(0,-75);
  for(let i=0;i<number.length;i++)tile(mini[number[i]]||mini[0],{'1':ink},pos[0]-(number.length*4-1)*u+i*8*u,pos[1],2);
 }
 // Reference-sampled athlete heads preserve independent facial geometries.
 // All sprites share the same low-resolution rendering and animated neck.
 limb(b(0,-95),b(0,-100),b(0,-105),6.2*shape.neck,5.65*shape.neck,4.75*shape.neck,skin,false);
 const h=b(0,-114.7);
 const custom=crew(portraitKey);
 if(custom){
  // Align the artwork to the animated chin, not a static screen position.
  const tilt=Math.max(-.12,Math.min(.12,(r.lean||0)*.45)),size=({REILLY:.88,POULTON:.85,OKOROUGO:.86,VETTER:.82,POUYE:.86})[key]||.86;
  const rows=r.expression==='hype'&&custom.celebrate?custom.celebrate:custom.rows;
  const x0=h[0],y0=h[1]+14,cs=Math.cos(tilt),sn=Math.sin(tilt);
  const ix0=Math.round((x0-ox)/u),iy0=Math.round((y0-oy)/u);
  const mx=Math.ceil(custom.width*size)+7,my=Math.ceil(custom.height*size)+7;
  for(let dy=-my;dy<=Math.ceil((custom.height-custom.chin)*size)+7;dy++)for(let dx=-mx;dx<=mx;dx++){
   const x=Math.floor((dx*cs+dy*sn)/size+custom.width*custom.center),y=Math.floor((-dx*sn+dy*cs)/size+custom.chin);
   if(y<0||y>=custom.height||x<0||x>=custom.width)continue;
   const color=custom.palette[rows[y][x]];if(color)put(ix0+dx,iy0+dy,id(color));
  }
 }
 if(r.leftFront||(key==='REILLY'&&r.guideFront))arm(r.left,false);
 if(!r.rightFar)arm(r.right,false);
 const surfaceKey=p.sprite||[portraitKey,p.school,p.number].join(':');
 if(!athleteCanvases.has(surfaceKey)){const surface=document.createElement('canvas');surface.width=W;surface.height=H;athleteCanvases.set(surfaceKey,surface)}
 const athleteCanvas=athleteCanvases.get(surfaceKey),src=athleteCanvas.getContext('2d');src.clearRect(0,0,W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;){const c=buf[y*W+x],a=x;while(x<W&&buf[y*W+x]===c)x++;if(c){src.fillStyle=colors[c];src.fillRect(a,y,x-a,1)}}
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(athleteCanvas,ox,oy,W*u,H*u);ctx.restore();
}
// Original pixel tiles with deliberately asymmetric hair, team colors, and
// different silhouettes. Faces are not photo textures or antialiased filters.
const fanBodies=[
 ['..hhhh..','.hssssh.','..sees..','..ssss..','.tttttt.','tttttttt','ttddddtt','dddddddd'],
 ['...hhh..','..hhhhh.','..sssss.','..sese..','.tttttt.','tttttttt','tttttttt','dddddddd'],
 ['..cccc..','.cccccc.','..sssss.','..sees..','.tttttt.','tttttttt','ttlltttt','dddddddd'],
 ['..h.hh..','.hhhhhh.','..sssss.','..sese..','.tttttt.','tttttttt','ttttlltt','dddddddd'],
 ['..hhhh..','..ssss..','..sees..','..ssss..','.tttttt.','tttttttt','llttttll','dddddddd']
].map(rows=>rows.map(r=>r.replace(/ /g,'')));
// Sideline elevation.  Hoops, players and bleachers all share the same
// floor depth. Cache each section separately so chants never repaint glass.
function arena(ctx){
 const box=(...a)=>rect(ctx,...a);
 box(0,0,900,230,'#10162c');
 for(let i=0;i<10;i++)box(0,22+i*9,900,9,['#131932','#151c37','#18213d','#1c2745','#212e4e','#253456','#293b60','#2c3e65','#314366','#364872'][i]);
 for(let x=-56;x<960;x+=126){
  ln(ctx,[[x,0],[x+63,34],[x+126,0]],'#060d21',5);
  ln(ctx,[[x,4],[x+63,39],[x+126,4]],'#324064',2);
  box(x+59,0,7,38,'#0d132c');
  box(x+56,38,14,62,'#131e38');
  box(x+54,42,3,60,'#405272');
  for(let i=0;i<2;i++){
   let bx=x+14+i*72;
   const c=['#71334c','#234e65','#434783','#7b5632','#414161'][Math.floor((bx+150)/82)%5];
   poly(ctx,[[bx,36],[bx+26,36],[bx+26,79],[bx+13,70],[bx,79]],c,'#131932',3);
   box(bx+1,39,24,2,'#f2ce865e');box(bx+6,59,14,2,'#ecd3a86e');box(bx+8,63,10,1,'#ecd3a86e');
   text(ctx,bx+13,55,'C',10,'#d8c89a9c','center');
  }
 }
 box(0,28,900,7,'#080e24');box(0,35,900,2,'#617492');
 for(let x=-30;x<950;x+=160){
  poly(ctx,[[x,27],[x+66,27],[x+138,208],[x-80,208]],'#91bcff10');
  box(x-5,11,76,18,'#0a1126');box(x,13,66,13,'#4c6a98');
  for(let i=0;i<5;i++){box(x+i*14,15,11,9,'#b4ecfa');box(x+i*14,15,11,5,'#fffcdf')}
  box(x-6,26,78,2,'#7499c3')
 }
 for(let i=0;i<4;i++){
  const y=92+i*29;box(0,y,900,29,'#161e37');box(0,y,900,3,'#475878');box(0,y+5,900,6,'#202d4c')
 }
 for(let x of [119,408,697])for(let j=0;j<11;j++){
  box(x-j,84+j*11,17+2*j,11,'#151d38');
  box(x-j,84+j*11,17+2*j,3,'#405070');
  if(j%2===1)box(x-j+2,88+j*11,4,2,'#d0ad69')
 }
 box(0,204,900,27,'#0e2139');box(0,204,900,3,'#388992');box(0,209,900,2,'#214c64');
 for(let x=0;x<900;x+=150){
  box(x,208,2,22,'#081425');
  for(const k of [9,125])for(let j=0;j<3;j++)ln(ctx,[[x+k+j*5,224],[x+k+j*5+4,215]],'#278787',2);
  text(ctx,x+75,224,x%300?'CAC':'NESCAC',11,x%300?'#ffd181':'#8bd2dc','center',82);
 }
 box(0,230,900,6,'#0e1630');
}
const fans=new Map();
function fanRow(ctx,level,frame){
 const id=level*12+frame;
 let strip=fans.get(id);
 if(!strip){
  strip=document.createElement('canvas');strip.width=450;strip.height=64;
  const c=strip.getContext('2d'),b=(...a)=>rect(c,...a);
  const shirts=['#357681','#904758','#af9155','#466ca1','#796597','#b7bfc8','#495177','#3874a6','#55637e'];
  const skins=['#bf8865','#d7a47a','#804a3d','#b6785a','#8c6055'];
  for(let j=0;j<4;j++){
   const count=[43,38,34,29][j],w=450/count;
   for(let i=0;i<count;i++){
    const h=((i*43+j*71+33)**2+47*i)%587;
    const x=Math.round((i+.5)*w+(j%2?2:0));if([64,208,353].some(z=>Math.abs(z-x)<7+j))continue;
    const up=level>0&&h%10<level*2,phase=frame*PI/6-i*.48+j;
    const y=11+j*13+(h%3)-(up?3+Math.round(2*Math.sin(phase)):0);
    const s=skins[h%5],u=shirts[h%9],k=j>1?1:0;
    if(up)for(const side of [-1,1]){
     const dx=side*(6+Math.round(2*Math.sin(phase+side)));
     for(let z=0;z<6;z++)b(x+Math.round(side*4+(dx-side*4)*z/5)-1,y+7-z*2,2,3,z<2?u:s);
     b(x+dx-1,y-5,3,3,s)
    }
    b(x-3,y,6,7,'#121529');b(x-2,y+1,5,5,s);b(x-2,y,5,1,h%6?'#181b31':'#e2b061');
    if(h%4===0)b(x-3,y-1,7,2,u);
    if(j>0){b(x-1,y+2,1,1,'#3d2d41');b(x+2,y+2,1,1,'#3d2d41')}
    if(up)b(x,y+4,2,1,'#fff1db');
    b(x-4-k,y+6,9+k*2,9,u);b(x-5-k,y+7,11+k*2,5,u);
    b(x-4-k,y+7,2,7,'#14183266');b(x-1,y+6,3,1,s);
    b(x-1,y+9,3,1,'#ffffff59');b(x-1,y+10,1,2,'#ffffff40');
   }
  }
  for(let j=0;j<4;j++)b(0,j*13+7,450,13,['#12193599','#12193588','#1219356b','#12193542'][j]);
  fans.set(id,strip)
 }
 ctx.drawImage(strip,0,76,900,128)
}
function crowd(ctx,t,energy=0,pulse=false,tier=0){
 const level=Math.min(5,Math.ceil(energy*5));
 const frame=level?Math.floor(t*(pulse?17:34))%12:0;
 ctx.save();ctx.imageSmoothingEnabled=false;
 // Restore the empty risers before painting each animated strip.
 if(stands)ctx.drawImage(stands,0,0,900,236);
 fanRow(ctx,level,frame);
 rect(ctx,0,76,900,128,level>=3?'#0b13272e':'#0b132750');
 if(level>1){
  const c=pulse?'#fa634d':tier===100?'#ffce69':tier===85?'#c390fc':tier===60?'#ff7163':'#66cfff';
  for(let x=0;x<900;x+=18)rect(ctx,x,204,15,3,c);
  for(let i=0;i<level*2;i++){
   const x=(i*137+47)%809,y=105+(i*47)%85;
   if(level>=4&&(i*5+frame)%12===0){rect(ctx,x-4,y,10,2,'#ddefff');rect(ctx,x,y-4,2,10,'#edfaff')}
  }
 }
 glass(ctx);ctx.restore()
}
let stands;
function glass(ctx){
 // One padded, cantilevered support behind the baseline.
 poly(ctx,[[807,362],[839,338],[900,338],[900,366],[848,376]],'#09182c6b');
 poly(ctx,[[826,348],[848,335],[899,340],[899,362],[838,365]],'#0d1731','#09132a',3);
 poly(ctx,[[846,350],[846,228],[800,156],[801,127],[876,192],[889,340]],'#213b53','#0b142b',5);
 ln(ctx,[[850,261],[850,222],[807,151]],'#517990',6);
 ln(ctx,[[807,134],[870,191],[880,319]],'#7597a3',4);
 poly(ctx,[[840,220],[878,213],[887,346],[839,354]],'#175262','#0e2039',3);
 poly(ctx,[[840,220],[851,224],[851,352],[839,354]],'#267886');
 ln(ctx,[[842,223],[876,217]],'#5aa7ab',3);
 for(let i=0;i<3;i++)text(ctx,864,268+i*19,'CAC'[i],14,'#d6f4ee','center');
 const a=[[780,96],[811,85],[811,157],[780,169],[780,96]];
 poly(ctx,a,'#517791ae','#121f3c',6);
 ln(ctx,a,'#eff9f7',3);
 ln(ctx,[[784,126],[806,119],[806,145],[784,152],[784,126]],'#e2f7ff',2);
 poly(ctx,[[782,103],[806,94],[782,120]],'#d2e8ff5e');
 ln(ctx,[[780,168],[811,156]],'#0d4863',6);ln(ctx,[[788,153],[799,149]],'#d64b1c',6);
}
function court(ctx,t,energy=0){
 if(!stands){
  stands=document.createElement('canvas');stands.width=1350;stands.height=354;
  const c=stands.getContext('2d');c.scale(1.5,1.5);arena(c)
 }
 // Long maple boards recede with distance from the near sideline.
 const maple=['#d4914d','#e1a15e','#e2a460','#e8ad68','#f0b979','#f2bd7b','#f5c584','#f8cd90','#efb976','#ebb06b','#e3a460','#dc9652','#cb8449','#bf7844','#b57343'];
 let y=236;
 for(let j=0;y<440;j++){
  const h=7+j*1.5;
  rect(ctx,0,y,900,h+1,maple[Math.min(j,14)]);
  let x=-j*53%180;
  for(let i=0;x<900;i++){
   const wide=114+(j*27+i*33)%72+j*4;
   rect(ctx,x,y,wide,h,(j+i)%2?'#fffccd0d':'#81322609');
   rect(ctx,x,y,1,h,'#8b4a292b');rect(ctx,x+4,y+h*.36,wide*.63,1,'#fffad623');
   rect(ctx,x+wide*.48,y+h*.78,wide*.39,1,'#8a442314');x+=wide;
  }
  rect(ctx,0,y,900,1,'#99593535');y+=h
 }
 const paint='#186974',edge='#ffedbd';
 for(let x=28;x<900;x+=137){
  poly(ctx,[[x,236],[x+35,236],[x+67,435],[x-10,435]],'#fff4bf13');
  for(let j=0;j<21;j++)rect(ctx,x+j*17%15,250+j*8,9+j*7%22,1.7,'#fff7d332')
 }
 const lane=[[576,286],[802,286],[827,385],[602,385]];
 poly(ctx,lane,paint,edge,2.6);poly(ctx,[[580,288],[801,288],[811,331],[590,331]],'#0d344a40');
 for(let i=0;i<9;i++)rect(ctx,602,293+i*10,200,2,'#99f3ed0b');
 arc(ctx,590,335,68,49,PI/2,PI*1.5,edge,2.5);
 arc(ctx,770,335,58,29,PI/2,PI*1.5,'#fff3d7',2.4);
 for(let yy of [306,364])ln(ctx,[[770,yy],[yy===306?806:821,yy]],edge,2);
 ctx.save();ctx.translate(758,335);ctx.rotate(PI/2);ctx.scale(.83,1.3);text(ctx,0,6,'CAC',14,'#abe9d9','center');ctx.restore();
 for(const x of [618,662,715,770]){
  rect(ctx,x,280,4,6,edge);rect(ctx,x+26,385,5,7,edge)
 }
 // College three-point arc and corner lines share one smooth tangent.
 ctx.beginPath();ctx.moveTo(798,254);ctx.lineTo(683,254);
 ctx.bezierCurveTo(290,254,338,406,736,406);ctx.lineTo(834,406);
 ctx.strokeStyle=edge;ctx.lineWidth=3;ctx.stroke();
 ln(ctx,[[0,246],[792,246],[839,418],[0,418]],edge,3);
 ln(ctx,[[123,246],[72,418]],edge,3);arc(ctx,95,332,110,46,0,PI*2,edge,3);
 rect(ctx,0,420,900,20,'#102942');rect(ctx,0,422,900,3,'#38828a');
 crowd(ctx,t,energy)
}
function courtLights(ctx,tier,t,sink,tail){
 if(tier<30||t<sink)return;
 const q=Math.max(0,Math.min(1,(t-sink)*4)),decay=Math.max(0,1-tail/2.2);
 const c=tier===100?'#ffd482':tier===85?'#c694ff':tier===60?'#ef6f68':'#79baff';
 if(decay<=0)return;
 ctx.save();ctx.globalAlpha=(tier>=85?.82:.45)*Math.min(1,q+.2)*decay;
 // Short banks of LEDs along the scorer's rail; color lights deepen with rarity.
 for(let x=18;x<900;x+=27){if(tier<85&&Math.floor(x/27)%2)continue;rect(ctx,x,204,18,3,c)}
 if(tier>=85){for(let x=20;x<810;x+=36){rect(ctx,x,426,22,3,c)}}
 ctx.restore()
}
function burst(ctx,x,y,t,color,tier){
 if(t>=1)return;const v=Math.max(0,t),grid=3,q=n=>Math.round(n/grid)*grid;
 const c=tier===10?'#a6adba':tier===30?'#5db4ff':tier===60?'#ff6a6a':tier===85?'#b182ff':'#ffce64';
 ctx.save();ctx.globalAlpha=1-v;
 // Four distinctly different screen-space effects, not recolored confetti.
 if(tier===10){for(let i=0;i<5;i++)rect(ctx,q(x+(i-2)*10),q(y+10+v*33+i%2*5),4,5,c)}
 else if(tier===30){for(let i=0;i<8;i++){const a=i*PI/4,xx=q(x+Math.cos(a)*(14+v*48)),yy=q(y+Math.sin(a)*(12+v*45));rect(ctx,xx-3,yy-3,6,6,c);rect(ctx,xx,yy,3,3,color)}}
 else if(tier===60){for(let i=0;i<8;i++){const a=i*PI/4,xx=q(x+Math.cos(a)*(18+v*77)),yy=q(y+Math.sin(a)*(19+v*68));sprite(ctx,['..x..','.xxx.','xxoxx','.xxx.','..x..'],{x:c,o:'#fff4d5'},xx-7.5,yy-7.5,3)}}
 else if(tier===85){
  const rad=q(22+v*85);
  for(let i=0;i<8;i++){const a=i*PI/4,xx=q(x+Math.cos(a)*rad),yy=q(y+Math.sin(a)*rad);sprite(ctx,['..xx.','.xx..','xxxx.','..xx.','.xx..'],{x:i%2?c:'#fff4ed'},xx-6,yy-6,3)}
 }else for(let i=0;i<14;i++){const a=i*PI/7,xx=q(x+Math.cos(a)*(24+v*100)),yy=q(y+Math.sin(a)*(18+v*80));sprite(ctx,['..x..','..x..','xxxxx','..x..','..x..'],{x:i%2?c:'#fff9c8'},xx-6,yy-6,3)}
 ctx.restore()
}
// Score rewards use the same chunky bitmap geometry as the court. The larger
// two awards get a dedicated marquee, while common answers stay understated.
// A distinct, original reward icon for each premium arcade scoring tier.
const rewardIcons={
 60:['...x...','..xxx..','.xxxxx.','...x...','...x...','..x.x..','..x.x..'],
 85:['....xx.','...xx..','..xx...','.xxxxx.','...xx..','..xx...','.xx....'],
 100:['.xxxxx.','xxxxxxx','x.xxx.x','x.xxx.x','.xxxxx.','..xxx..','...x...','..xxx..','.xxxxx.']
};
function ticket(ctx,viewport,tier,title,color,t,sink,motion){
 const q=Math.max(0,Math.min(1,(t-sink)/.09)),f=motion?1-Math.pow(1-q,3):1;
 const w=tier===100?580:tier===85?538:tier===60?418:tier===0?420:tier===10?318:398,h=tier===100?91:tier===85?84:tier===60?70:66;
 const x=Math.round((viewport-w)/5)*2.5,y=Math.round((12-24*(1-f))/2.5)*2.5,sw=tier>=85?144:106;
 const c=color[0],lite=color[2],icon=tier>=60?rewardIcons[tier]:null,iconSpace=icon?46:0;
 ctx.save();ctx.globalAlpha=f;
 // Metal-edged prize marquee with stepped corners, beveled frame and
 // a solid color score slab — no glow haze or blurred typography.
 rect(ctx,x+6,y+6,w,h,'#081d2aaa');rect(ctx,x+5,y,w-10,h,INK);rect(ctx,x,y+5,w,h-10,INK);
 rect(ctx,x+5,y+2.5,w-10,h-5,c);rect(ctx,x+2.5,y+5,w-5,h-10,c);
 rect(ctx,x+7.5,y+7.5,w-15,h-15,tier>=85?'#252344':'#20283d');rect(ctx,x+7.5,y+7.5,sw,h-15,c);
 rect(ctx,x+10,y+10,sw-5,3,tone(c,.36));rect(ctx,x+10,y+h-13,sw-5,3,tone(c,-.24));
 rect(ctx,x+sw+8,y+10,3,h-20,lite);rect(ctx,x+w-13,y+9,4,4,lite);
 if(tier>=85){rect(ctx,x+sw+19,y+10,22,3,c);rect(ctx,x+w-38,y+h-13,24,3,c)}
 const value=tier?'+'+tier:'0',titleX=x+sw+15+(w-sw-30-iconSpace)/2;
 pixelLabel(x+7.5+sw/2,y+h/2+14,value,tier>=85?36:30,'#130f22','center',sw-12,f);
 if(tier>=85){
  label(titleX,y+33,title,27,lite,'center',w-sw-36-iconSpace,f,900);
  label(titleX,y+61,tier===85?'BUZZER BEATER':'CHAMPIONSHIP THREE',19,lite,'center',w-sw-36-iconSpace,f,750);
  sprite(ctx,icon,{x:lite},x+w-42,y+(h-icon.length*4)/2,4);
 }else {label(titleX,y+h/2+7,title,23,lite,'center',w-sw-36-iconSpace,f,900);if(icon)sprite(ctx,icon,{x:lite},x+w-37,y+(h-icon.length*3)/2,3)}
 if(motion&&tier>=60&&q<1){
  const sweep=x+9+(w-18)*q;rect(ctx,Math.max(x+9,sweep-48),y+2.5,Math.min(48,sweep-x-9),3,'#fff6d9')
 }
 ctx.restore()
}
function heaveClock(ctx,t,release){
 // This is the highlight's fictional game clock, not the trivia timer.
 // Count in tenths and hold exactly zero while the horn sounds.
 const rem=Math.max(0,(release-t)*3.85),clock=rem===0?'00.0':('0'+rem.toFixed(1)).slice(-4);
 const x=15,y=12,red=rem===0,edge=red?'#ff6b5d':'#deb86b';
 rect(ctx,x+6,y+6,147,66,'#081d26b5');rect(ctx,x,y+3,147,60,'#10282c');rect(ctx,x+3,y,141,66,'#10282c');
 rect(ctx,x+6,y+6,135,3,edge);rect(ctx,x+6,y+57,135,3,edge);
 rect(ctx,x+6,y+9,3,48,edge);rect(ctx,x+138,y+9,3,48,edge);
 label(x+73.5,y+22,'GAME CLOCK',15,'#f5e2b7','center',129,1,800);
 pixelLabel(x+73.5,y+53,clock,27,red?'#ff8776':'#ffcf73','center',123);
}
function payoff(ctx,viewport,tier,t,sink,tail,coach){
 if(tier<30||t<sink)return;
 const q=Math.min(1,Math.max(0,(t-sink)/.21)),fade=Math.max(0,1-tail/2.7),color=tier===100?'#ffcb59':tier===85?'#bd8dff':tier===60?'#ff7971':'#72baff';
 const snap=n=>Math.round(n/3)*3;
 ctx.save();
 if(q<1){ctx.globalAlpha=1-q;
  // Readable, asymmetrical cabinet motifs; the central play is untouched.
  for(const side of [-1,1]){
   const edge=side<0?0:viewport,dx=-side;
   if(tier===30){for(let i=0;i<3;i++){const y=190+i*23;rect(ctx,edge+(dx<0?-18:0),y,18,5,color);rect(ctx,edge+dx*15-3,y+5,6,5,color)}}
   if(tier===60){for(let i=0;i<3;i++){const len=28+i*16+(1-q)*12,y=160+i*35;poly(ctx,[[edge,y],[edge+dx*len,y-18],[edge+dx*(len-12),y],[edge,y+18]],color)}}
   if(tier===85){const xx=edge+dx*25;poly(ctx,[[edge,105],[xx,105],[edge+dx*8,166],[edge+dx*51,166],[edge+dx*4,247],[edge+dx*13,190],[edge,190]],color);poly(ctx,[[edge,113],[edge+dx*13,113],[edge+dx*2,173],[edge+dx*29,173],[edge,219]],'#fff2fa')}
   if(tier===100){for(let i=0;i<4;i++){const y=92+i*77,ln=20+i%2*28+(1-q)*24;if(coach&&Math.abs(edge-coach.x)<ln+22&&Math.abs(y+14-coach.y)<39)continue;poly(ctx,[[edge,y],[edge+dx*ln,y+19],[edge,y+29]],color)}}
  }
 }
 if(tier>=85&&fade>0){ctx.globalAlpha=.85*fade;const n=tier===100?34:14;
  for(let i=0;i<n;i++){const x=snap(9+((i*137+19)%(viewport-18))),y=snap(89+((i*33+tail*(25+i%4*11))%65));if(coach&&Math.abs(x-coach.x)<23&&Math.abs(y-coach.y)<24)continue;if(tier===85){rect(ctx,x,y,12,3,color);rect(ctx,x+9,y-3,6,3,'#fff4f4')}else sprite(ctx,['..x..','..x..','xxxxx','..x..','..x..'],{x:i%2?color:'#fff4c4'},x,y,2.5)}
 }
 ctx.restore()
}
// A 15x15 original pixel sphere, with consistently lit highlights and
// 24 pre-authored seam positions. The ball rotates without rotating its light.
const BALL_RADIUS=13.5,ballPalette={'#':'#39262d',s:'#663029',d:'#ad4b23',m:'#d76a26',o:'#ef8e36',h:'#ffae52',l:'#ffce83'};
const ballFrames=Array.from({length:24},(_,i)=>{
 const angle=i*PI/12,c=Math.cos(angle),s=Math.sin(angle);
 return Array.from({length:15},(_,row)=>Array.from({length:15},(_,col)=>{
  const x=(col-7)/7.5,y=(row-7)/7.5,r=Math.hypot(x,y);
  if(r>.985)return '.';
  if(r>.85)return '#';
  const u=x*c+y*s,v=-x*s+y*c;
  // Cross seam and curved meridian, preserved against a stationary highlight.
  if(Math.abs(v)<.075||Math.abs(u-.39*(1-v*v))<.075||Math.abs(u+.55*(1-v*v))<.055)return 's';
  const z=Math.sqrt(Math.max(0,1-r*r)),light=-x*.49-y*.49+z*.48;
  return light>.77?'l':light>.48?'h':light>.17?'o':light>-.15?'m':'d';
 }).join(''))
});
function ball(ctx,x,y,spin,scale=1){
 const i=((Math.round(spin/(PI/12))%24)+24)%24;
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 sprite(ctx,ballFrames[i],ballPalette,-BALL_RADIUS,-BALL_RADIUS,2*BALL_RADIUS/15);ctx.restore()
}
WIN.NescacrillionRetro={active:true,scale:1.5,text,face,shoe,glass,coachReaction,drawPortrait,drawAthlete,crowd,court,burst,ticket,ball,ballRadius:BALL_RADIUS,heaveClock,payoff,courtLights,beginHud,label,pixelLabel,flushHud,nameplate};
})();
