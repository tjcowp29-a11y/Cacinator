/* Shared 32–0-style medallion grid for the guessing and higher/lower modes. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const el=(tag,cls,copy)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(copy!=null)node.textContent=copy;return node;};
 const amount=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
 function card([icon,name,tone,description,value,goal]){
  const progress=Math.min(goal,amount(value)),earned=progress===goal;
  const article=el('article','trophy-card '+(earned?'unlocked':'locked'));
  article.dataset.tone=tone;
  article.setAttribute('aria-label',name+', '+(earned?'unlocked':'locked, '+progress+' of '+goal));
  const wrap=el('div','trophy-medal-wrap'),medal=el('div','trophy-medal');
  wrap.setAttribute('aria-hidden','true');medal.append(el('span','',icon));wrap.append(medal);
  const footer=el('div','trophy-card-progress'),bar=el('progress');
  bar.max=goal;bar.value=progress;bar.setAttribute('aria-label',name+' progress');
  footer.append(bar,el('span','',earned?'✓ Unlocked':progress+' / '+goal));
  article.append(wrap,el('h3','',name),el('p','',description),footer);
  return article;
 }
 function render(prefix,items,stats){
  const count=items.filter(([, , , ,value,goal])=>amount(value)>=goal).length;
  $(prefix+'TrophyCount').textContent=count+'/'+items.length;
  $(prefix+'TrophyNavCount').textContent=count+'/'+items.length;
  $(prefix+'Trophies').setAttribute('aria-label','Trophy case, '+count+' of '+items.length+' unlocked');
  const total=$(prefix+'TrophyProgress');total.max=items.length;total.value=count;
  stats.forEach((value,i)=>{$(prefix+'TrophyStat'+(i+1)).textContent=amount(value)});
  $(prefix+'TrophyList').replaceChildren(...items.map(card));
 }
 window.cacTrophyCase={render};
})();
