/* Cacinator add-on. Reads only the completed result rendered by the existing game.
 * No change to selections, player ratings, simulation, storage, or page layout. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  // Public personalized card endpoint; the game itself stays on GitHub Pages.
  const SHARE_ORIGIN = 'https://cacinator.vercel.app/';
  const slots = ['G','G','F','F','C','6th'];
  const colors = {'Amherst':'#633399','Bates':'#881c36','Bowdoin':'#171717','Colby':'#004b91','Conn. College':'#004b76','Hamilton':'#0055a5','Middlebury':'#123e68','Trinity':'#004477','Tufts':'#417fa6','Wesleyan':'#b51232','Williams':'#542785'};
  const clean = (s, max=100) => String(s??'').trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,max);
  const readText = el => clean(el?.textContent, 140);
  const rating = s => /^\d{1,3}/.test(s||'') ? Math.min(100, Number(String(s).match(/^\d{1,3}/)[0])) : null;
  const normalize = d => {
    if (!d || d.v!==1 || !/^\d{1,2}[–-]\d{1,2}$/.test(d.record||'') || !Array.isArray(d.players) || d.players.length!==6) throw Error('Invalid lineup');
    const players=d.players.map((p,i)=>{
      if(!p||typeof p.name!=='string'||typeof p.team!=='string'||!p.name.trim()||!p.team.trim()||!/^\d{4}[–-]\d{2}$/.test(p.season||''))throw Error('Invalid pick');
      return {role:slots[i],name:clean(p.name,70),team:clean(p.team,40),season:p.season.replace('-','–'),ovr:Number.isInteger(p.ovr)&&p.ovr>=0&&p.ovr<=100?p.ovr:null,jersey:clean(p.jersey,4)};
    });
    return {v:1,record:d.record.replace('-','–'),national:clean(d.national,85),conference:clean(d.conference,85),ovr:Number.isInteger(d.ovr)&&d.ovr>=0&&d.ovr<=100?d.ovr:null,players};
  };
  function readCompleted() {
    if ((!$('resultScoreboard') || $('resultScoreboard').hidden) && (!$('resultsPanel') || $('resultsPanel').hidden)) throw Error('Finish your draft first.');
    const cards=[...document.querySelectorAll('#roster .lineup-slot.filled')];
    const summary=[...document.querySelectorAll('#summary > div')];
    const resultFor=keyword=>readText(summary.find(el=>readText(el.querySelector('span')).toLowerCase().includes(keyword))?.querySelector('strong'));
    return normalize({v:1,record:$('finalRecord')?.dataset?.record || readText($('finalRecord')),ovr:rating(readText($('teamOVR'))),national:resultFor('national'),conference:resultFor('nescac'),players:cards.map((el,i)=>{
      const parts=readText(el.querySelector('.slot-meta')).split('·').map(s=>s.trim());
      return {role:slots[i],name:readText(el.querySelector('.slot-name')),team:parts[0],season:parts[1],ovr:rating(readText(el.querySelector('.slot-ovr'))),jersey:readText(el.querySelector('.slot-initials'))};
    })});
  }
  function encode(d) {
    const bytes=new TextEncoder().encode(JSON.stringify(normalize(d)));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function decode(str) {
    if(!str||str.length>4096||!/^[A-Za-z0-9_-]+$/.test(str))throw Error('Invalid lineup link');
    const b64=str.replace(/-/g,'+').replace(/_/g,'/');
    const bytes=Uint8Array.from(atob(b64+'='.repeat((4-b64.length%4)%4)),c=>c.charCodeAt(0));
    return normalize(JSON.parse(new TextDecoder().decode(bytes)));
  }
  function linkFor(d) {
    if(SHARE_ORIGIN)return new URL('/s/'+encode(d),SHARE_ORIGIN).toString();
    const url=new URL(location.href);url.hash='lineup='+encode(d);url.search='';return url.toString();
  }
  const rootURL = () => {const u=new URL(location.href);u.hash='';u.search='';return u.toString()};
  // The share server provides crawler-readable metadata for the exact lineup.
  // Retain the original static preview fallback if the server is disabled.
  const twitterPage = d => {if(SHARE_ORIGIN)return linkFor(d);const u=new URL(rootURL());u.searchParams.set('share','parquet');return u.toString()};
  const championship = d => /^champion(s)?$/i.test(d.national)||/national champion/i.test(d.national);
  function finishLabel(d) {return championship(d)?'NATIONAL CHAMPIONS':d.national==='Did not qualify'?'MISSED THE NCAA TOURNAMENT':d.national==='Runner-up'?'NATIONAL RUNNER-UP':d.national.replace(/^Eliminated:\s*/i,' NCAA: ').trim().toUpperCase()||'SEASON COMPLETE';}
  function shareText(d) {
    return 'Cacinator | '+d.record+(d.ovr!==null?' · '+d.ovr+' OVR':'')+'\n'+finishLabel(d)+'\n\n'+d.players.map(p=>p.role+'  '+p.name+' · '+p.team+' '+p.season+(p.ovr!==null?' · '+p.ovr:'')).join('\n')+'\n\nDraft your own team: '+linkFor(d);
  }
  function drawCard(d) {
    d=normalize(d);
    const c=document.createElement('canvas');c.width=1200;c.height=630;c.className='cac-share-canvas';c.setAttribute('role','img');c.setAttribute('aria-label',shareText(d));
    const ctx=c.getContext('2d');
    const round=(x,y,w,h,r,fill,stroke)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}};
    const text=(s,x,y,size,weight,color,maxWidth)=>{ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.fillStyle=color;ctx.textBaseline='top';ctx.textAlign='left';let font=size;while(maxWidth&&ctx.measureText(s).width>maxWidth&&font>15){font--;ctx.font=weight+' '+font+'px Arial, sans-serif'}ctx.fillText(s,x,y,maxWidth||3000);};
    function ball(x,y,r){ctx.fillStyle='#f5a14a';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.save();ctx.clip();ctx.strokeStyle='#172331';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.moveTo(x-r*.72,y-r*.72);ctx.quadraticCurveTo(x+r*.1,y,x-r*.72,y+r*.72);ctx.moveTo(x+r*.72,y-r*.72);ctx.quadraticCurveTo(x-r*.1,y,x+r*.72,y+r*.72);ctx.stroke();ctx.restore();}
    // Alternating realistic court-board geometry matches the game’s parquet theme.
    ctx.fillStyle='#d9b37e';ctx.fillRect(0,0,1200,630);
    const tile=60;for(let y=0;y<630;y+=tile)for(let x=0;x<1200;x+=tile){
      const h=(x/tile+y/tile)%2===0;
      ctx.fillStyle=h?'#e5c493':'#d9b37e';ctx.fillRect(x,y,tile,tile);
      ctx.strokeStyle='#ae875b77';ctx.lineWidth=1;
      for(let p=12;p<tile;p+=12){ctx.beginPath();if(h){ctx.moveTo(x,y+p);ctx.lineTo(x+tile,y+p)}else{ctx.moveTo(x+p,y);ctx.lineTo(x+p,y+tile)}ctx.stroke()}
      ctx.strokeStyle='#a9835844';ctx.strokeRect(x+.5,y+.5,tile,tile);
    }
    ctx.fillStyle='#19241f';ctx.fillRect(0,0,1200,88);
    round(28,103,1144,105,14,'#19241f','#8e6c43');
    ball(62,44,23);text('CACINATOR',99,27,34,'900','#f4f7fa');text('NESCAC BASKETBALL',100,62,12,'700','#a4b4c5');
    text('32–0 CHALLENGE',945,34,20,'800','#f5a14a',210);
    const strip=Object.values(colors);strip.forEach((color,i)=>{ctx.fillStyle=color;ctx.fillRect(i*1200/strip.length,86,1200/strip.length+1,4)});
    text(d.record,47,106,90,'900','#fffaf0',390);
    text(finishLabel(d),438,123,27,'850',championship(d)?'#f5a14a':'#d5dfeb',540);
    text('NESCAC: '+(d.conference||'—'),439,162,20,'600','#a9b9ca',540);
    if(d.ovr!==null){round(1020,111,139,84,13,'#233344','#3b5268');text(String(d.ovr),1040,119,43,'900','#f5a14a',92);text('TEAM OVR',1040,168,14,'800','#cad5e1');}
    const startX=40,startY=222,tileW=364,tileH=153,gap=14;
    d.players.forEach((p,i)=>{
      const x=startX+(i%3)*(tileW+gap),y=startY+Math.floor(i/3)*(tileH+gap),teamColor=colors[p.team]||'#57718a';
      round(x,y,tileW,tileH,12,'#fffaf0','#bda17a');
      ctx.fillStyle=teamColor;ctx.fillRect(x+10,y+10,5,tileH-20);
      round(x+26,y+16,44,32,6,teamColor);text(p.role,x+34,y+23,18,'800','#ffffff',28);
      text(p.name,x+26,y+62,29,'850','#19241f',tileW-50);
      text(p.team+'  ·  '+p.season,x+26,y+103,19,'600','#544c3b',tileW-50);
      if(p.ovr!==null){text(String(p.ovr),x+tileW-86,y+15,31,'900','#19241f',53);text('OVR',x+tileW-41,y+33,11,'800','#544c3b',27);}
    });
    text('Six picks. One national championship.',40,576,20,'700','#19241f',600);
    text('PLAY CACINATOR',930,576,20,'850','#19241f',230);
    return c;
  }
  let dialog, current, canvas, pngFile;
  const button=(label,fn,kind='')=>{const b=document.createElement('button');b.type='button';b.className='cac-share-btn '+kind;b.textContent=label;b.addEventListener('click',fn);return b;};
  const textNode=(tag,value,cls)=>{const el=document.createElement(tag);el.textContent=value;if(cls)el.className=cls;return el;};
  function status(s){const el=$('cac-share-status');if(el)el.textContent=s;}
  async function copyText(s) {
    try{await navigator.clipboard.writeText(s);return true}catch{}
    const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;opacity:0;left:-9999px';dialog.appendChild(a);a.select();
    try{return document.execCommand('copy')}catch{return false}finally{a.remove()}
  }
  function download() {
    if(!canvas)return;const a=document.createElement('a');a.download='cacinator-'+current.record.replace('–','-')+'.png';a.href=canvas.toDataURL('image/png');a.click();status('Lineup image ready to save.');
  }
  function loadDialog() {
    if(dialog)return;
    const style=document.createElement('style');style.textContent=`
      #cac-share-dialog{box-sizing:border-box;background:#19241f;color:#fffaf0;border:1px solid #b99b61;border-radius:14px;width:min(700px,calc(100vw - 24px));max-width:700px;max-height:calc(100dvh - 24px);padding:20px;overflow:auto;box-shadow:0 20px 80px #0008;font:15px/1.4 system-ui,sans-serif}
      #cac-share-dialog::backdrop{background:#070b11b9}
      .cac-share-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
      .cac-share-head h2{font-size:21px;line-height:1.25;margin:0;color:#eef3f8}
      .cac-share-x{background:transparent!important;border:1px solid #405367!important;border-radius:7px!important;color:#d9e5ef!important;font-size:18px!important;padding:3px 10px!important;cursor:pointer!important}
      .cac-share-canvas{width:100%;height:auto;display:block;border-radius:8px;border:1px solid #344659}
      .cac-share-controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
      .cac-share-btn{background:#26374a!important;border:1px solid #40556d!important;color:#eef3f8!important;border-radius:8px!important;font:700 13px/1.2 system-ui,sans-serif!important;padding:11px 14px!important;cursor:pointer!important;flex:1;white-space:nowrap}
      .cac-share-btn.primary-share{background:#f7a34c!important;border-color:#f7a34c!important;color:#111924!important}
      .cac-share-btn:disabled{opacity:.45;cursor:default!important}
      .cac-share-btn:focus-visible,.cac-share-x:focus-visible{outline:2px solid #f7a34c;outline-offset:3px}
      #cac-share-status{font-size:12px;color:#bdcbd9;min-height:18px;margin:10px 0 0}
      .cac-share-note{font-size:12px;line-height:1.4;color:#a7b8c9;margin:12px 0 0}
      @media(max-width:480px){#cac-share-dialog{padding:13px}.cac-share-head h2{font-size:18px}.cac-share-btn{min-height:42px}}
    `;document.head.appendChild(style);
    dialog=document.createElement('dialog');dialog.id='cac-share-dialog';dialog.setAttribute('aria-labelledby','cac-share-title');
    document.body.appendChild(dialog);
  }
  function show(d, shared=false) {
    const date=shared?'':$('dailyResultLabel')?.dataset?.date||'';
    const sharePrefix=date?'Daily Cacinator ('+date+'): ':'My Cacinator lineup: ';
    loadDialog();current=normalize(d);pngFile=null;dialog.replaceChildren();canvas=drawCard(current);
    const head=document.createElement('div');head.className='cac-share-head';const title=textNode('h2',shared?'Shared lineup':'Share my lineup');title.id='cac-share-title';
    const close=button('×',()=>dialog.close(),'cac-share-x');close.setAttribute('aria-label','Close');head.append(title,close);
    const controls=document.createElement('div');controls.className='cac-share-controls';
    controls.append(button('Copy exact lineup link',async()=>status(await copyText(linkFor(current))?'Lineup link copied.':'Could not copy — use Share or Post on X.'),'primary-share'),
      button('Save image',download),button('Copy text',async()=>status(await copyText(shareText(current))?'Lineup copied.':'Could not copy lineup.')));
    if(window.ClipboardItem&&navigator.clipboard?.write)controls.append(button('Copy image',async()=>{try{if(!pngFile)throw Error('Image not ready');await navigator.clipboard.write([new ClipboardItem({'image/png':pngFile})]);status('Lineup image copied.')}catch{status('Image copying unavailable. Use Save image instead.')}}));
    controls.append(button('Post on X',()=>{const names=current.players.map(p=>p.name).join(', ');const intro=sharePrefix+current.record+(championship(current)?' 🏆 National champions!':'!');let draft=intro+'\n'+names+'\nCan you beat it?';if([...draft].length>250)draft=intro+' Can you beat it?';window.cacAnalytics?.track('share_to_x');const url='https://twitter.com/intent/tweet?text='+encodeURIComponent(draft)+'&url='+encodeURIComponent(twitterPage(current));window.open(url,'_blank','noopener,noreferrer');status(SHARE_ORIGIN?'X draft opened with your personalized lineup link.':'X draft opened. Attach the saved PNG for the exact lineup graphic.');}));
    if(navigator.share){const native=button('Share…',async()=>{try{const data={title:'My Cacinator lineup',text:sharePrefix+current.record+' — '+finishLabel(current),url:linkFor(current)};if(pngFile&&navigator.canShare?.({files:[pngFile]}))data.files=[pngFile];await navigator.share(data);status('Shared.')}catch(e){if(e.name!=='AbortError')status('Sharing unavailable. Use Copy link or Save image.');}});controls.prepend(native);}
    if(shared){controls.append(button('Play Cacinator',()=>{history.replaceState(null,'',rootURL());dialog.close();},'primary-share'))}
    const statusEl=textNode('p','','');statusEl.id='cac-share-status';statusEl.setAttribute('role','status');
    const note=textNode('p',SHARE_ORIGIN?'Your link includes a personalized preview of this lineup. You can also save the graphic as an image.':'Copy exact lineup link opens this lineup. Post on X uses a short game link for the website preview. Save or share the image to include your personalized lineup.','cac-share-note');
    dialog.append(head,canvas,controls,statusEl,note);
    const snapshot=canvas;canvas.toBlob(blob=>{if(blob&&canvas===snapshot)pngFile=new File([blob],'cacinator-'+current.record.replace('–','-')+'.png',{type:'image/png'})},'image/png');
    if(!dialog.open)dialog.showModal();
  }
  function fromURL(){if(!location.hash.startsWith('#lineup='))return;try{show(decode(location.hash.slice(8)),true)}catch(e){console.warn('Cacinator: invalid lineup link',e.message)}}
  function init() {
    const existing=$('shareRun');if(existing){existing.textContent='Share result';existing.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();try{show(readCompleted());window.cacAnalytics?.track('share_result',{game_mode:typeof isDaily==='function'&&isDaily()?'daily':'regular'})}catch(err){if(typeof notify==='function')notify(err.message);else console.warn(err.message)}},true)}
    window.addEventListener('hashchange',fromURL);fromURL();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
