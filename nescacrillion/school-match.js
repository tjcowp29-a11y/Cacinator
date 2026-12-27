/* Institution suffixes are presentation, not trivia. Preserve location,
   distinguishing words (State, Tech, etc.), and detect ambiguous root names. */
(function(root){
 'use strict';
 const suffix=/^(?:college|col|university|univ|academy|acad|school|schools|high|hs|secondary|prep|preparatory|institute|inst)$/;
 const tokens=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]+/g)||[];
 function base(s){
  const words=tokens(s);
  if(words.length>1&&words[0]==='the')words.shift();
  while(words.length>1&&suffix.test(words.at(-1)))words.pop();
  return words.join('');
 }
 function index(answers){
  const map=new Map();
  for(const a of answers)for(const form of [a.name,...(a.aliases||[])]){
   const key=base(form);if(key.length<3)continue;
   if(!map.has(key))map.set(key,new Set());
   map.get(key).add(a.name);
  }
  return map;
 }
 function find(map,raw){
  const key=base(raw),matches=map.get(key);
  return matches?.size===1?{name:[...matches][0]}:matches?.size>1?{ambiguous:true}:{};
 }
 const api={base,index,find};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NescacrillionSchools=api;
})(typeof window!=='undefined'?window:{});
