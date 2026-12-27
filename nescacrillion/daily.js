(function(root){'use strict';
const CURRENT_TIER_VERSION=3;
const ZONE='America/New_York';
const formatter=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
const readable=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,weekday:'long',month:'long',day:'numeric',year:'numeric'});
const SCHEDULE={
  "2026-12-27": [
    "week-soph-guard",
    "variety-5",
    "week-maine",
    "week-opp-2023-played",
    "variety-6",
    "week-losing-conf",
    "week-rebounds"
  ],
  "2026-12-28": [
    "week-ny",
    "week-team-dylan",
    "week-hometown-name",
    "week-opp-beat",
    "week-tall-guard",
    "week-former",
    "week-assists"
  ],
  "2026-12-29": [
    "week-academy",
    "week-team-ricardo",
    "week-west-midwest",
    "week-opp-multiple",
    "new-short",
    "week-littlethree",
    "week-minutes"
  ],
  "2026-12-30": [
    "week-senior",
    "variety-7",
    "week-hometown-shared",
    "week-opp-elite",
    "new-front",
    "week-jersey-mid",
    "week-ft"
  ],
  "2026-12-31": [
    "new-public",
    "new-first",
    "new-opponents",
    "new-region",
    "new-teammates",
    "new-return",
    "new-jersey"
  ],
  "2027-01-01": [
    "variety-2",
    "week-ne",
    "week-team-hank",
    "variety-3",
    "week-win20",
    "week-jersey-high",
    "variety-1"
  ],
  "2027-01-02": [
    "week-shared-school",
    "week-team-scott",
    "variety-4",
    "week-opp-2022-win",
    "week-weight",
    "new-tall",
    "week-points"
  ]
};
function dayKey(time=Date.now()){const p=Object.fromEntries(formatter.formatToParts(new Date(time)).map(p=>[p.type,p.value]));return p.year+'-'+p.month+'-'+p.day}
function displayDay(key){const [y,m,d]=key.split('-').map(Number);return readable.format(new Date(Date.UTC(y,m-1,d,17)))}
function questionIds(key){return [...(SCHEDULE[key]||[])]}
function hasDay(key){return questionIds(key).length===7}
function nextDayKey(key){const [y,m,d]=key.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+1)).toISOString().slice(0,10)}
function nextMidnight(time=Date.now()){const today=dayKey(time);let lo=Math.floor(time),hi=lo+36*3600000;while(hi-lo>1){let mid=Math.floor((lo+hi)/2);if(dayKey(mid)===today)lo=mid;else hi=mid}return hi}
function countdown(ms){const seconds=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;return [h,m,s].map(n=>String(n).padStart(2,'0')).join(':')}
const api={ZONE,CURRENT_TIER_VERSION,scheduledDays:()=>Object.keys(SCHEDULE).sort(),dayKey,displayDay,questionIds,hasDay,nextDayKey,nextMidnight,countdown};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NescacrillionDaily=api;
})(typeof window!=='undefined'?window:{});
