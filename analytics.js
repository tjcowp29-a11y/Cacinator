/* Cacinator first-party game instrumentation with optional GA4 measurement. */
(()=>{
 'use strict';
 const ID='G-2SHXM5D7S1',KEY='cacinator-analytics-preference-v1';
 const events=new Set(['draft_start','player_pick','draft_complete','national_championship','conference_championship','perfect_season','daily_challenge_complete','lineup_player','leaderboard_submission','share_result','share_to_x']);
 const allowedParams=new Set(['game_mode','player_name','school','season','draft_position','wins','losses','team_ovr','conference_champion','national_champion','ball_knowledge_picks']);
 let preference='unset',initialized=false;
 try{const stored=localStorage.getItem(KEY);if(stored==='allow'||stored==='decline')preference=stored}catch{}
 window['ga-disable-'+ID]=preference!=='allow';
 const pageLocation=location.origin+location.pathname;
 function referrer(){
  try{return document.referrer?new URL(document.referrer).origin:''}catch{return ''}
 }
 const adDenied={ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
 function activate(){
  window['ga-disable-'+ID]=false;
  if(initialized){window.gtag('consent','update',{...adDenied,analytics_storage:'granted'});return}
  initialized=true;
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){window.dataLayer.push(arguments)};
  window.gtag('consent','default',{...adDenied,analytics_storage:'denied'});
  window.gtag('consent','update',{...adDenied,analytics_storage:'granted'});
  window.gtag('js',new Date());
  window.gtag('config',ID,{
   send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
   cookie_prefix:'cacinator',cookie_path:location.pathname.replace(/[^/]*$/,'')||'/',
   page_location:pageLocation,page_referrer:referrer()
  });
  window.gtag('event','page_view',{send_to:ID,page_location:pageLocation,page_referrer:referrer()});
  const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+ID;document.head.appendChild(script);
 }
 function choose(next){
  preference=next;
  try{localStorage.setItem(KEY,next)}catch{}
  if(next==='allow')activate();
  else{
   window['ga-disable-'+ID]=true;
   if(initialized)window.gtag('consent','update',{...adDenied,analytics_storage:'denied'});
  }
  document.getElementById('analyticsNotice').hidden=true;
 }
 function track(event,params={}){
  if(preference!=='allow'||!initialized||!events.has(event))return false;
  const safe={send_to:ID,page_location:pageLocation};
  for(const [key,value] of Object.entries(params)){
   if(!allowedParams.has(key))continue;
   if(typeof value==='string')safe[key]=value.slice(0,100);
   else if(typeof value==='number'&&Number.isFinite(value))safe[key]=value;
  }
  try{window.gtag('event',event,safe);return true}catch{return false}
 }
 window.cacAnalytics={track};
 function attach(){
  const notice=document.getElementById('analyticsNotice');
  if(!notice)return;
  document.getElementById('analyticsSettings')?.addEventListener('click',()=>{notice.hidden=false;document.getElementById('analyticsAllow')?.focus()});
  document.getElementById('analyticsAllow')?.addEventListener('click',()=>choose('allow'));
  document.getElementById('analyticsDecline')?.addEventListener('click',()=>choose('decline'));
  notice.hidden=preference!=='unset';
 }
 if(preference==='allow')activate();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();
