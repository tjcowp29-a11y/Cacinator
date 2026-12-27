// Eastern midnight. Pages left open across tipoff unlock without a reload.
(()=>{
 const link=document.querySelector('.game-mode-control .rillion-link');
 if(!link)return;
 const tip=Date.parse('2026-12-27T00:00:00-05:00');
 function reveal(){
  const remaining=tip-Date.now();
  if(remaining>0){setTimeout(reveal,Math.min(remaining,86400000));return}
  link.hidden=false;
  if(Date.now()>=tip+7*86400000)link.querySelector('.rillion-new').hidden=true;
 }
 reveal();
 window.addEventListener('pageshow',()=>{if(Date.now()>=tip)reveal()});
})();
