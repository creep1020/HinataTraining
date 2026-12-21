const ORDER=[0,9,2,1,3,5,4,7,6,8];
const GROUP=['lower','core','push','lower','core','cardio','core','push','push','cardio'];
function initGrowth(){if(s.growth)return;let old=Math.max(0,Math.min(9,Number.isInteger(s.level)?s.level:0));s.growth={opened:[...new Set([...ORDER.slice(0,old+1),...Array.from({length:old+1},(_,i)=>i)])],profiles:{},since:s.logs.length,gateWins:0,gateDate:day()};if(s.graduated)s.growth.opened=ORDER.slice();save()}
// Independent 18-session cycle; conservative progression, not official Just 6 Weeks tables.
const BASE=[.42,.45,.40,.40,.38,.50,.38,.35,.32,.30];
const PROGRESSION=[1,1.02,1.04,1.06,1.08,1.10,1.12,1.14,1.16,1.18,1.20,1.22,1.24,1.26,1.28,1.30,1.32,1.34];
function dose(i,p,maintenance=false){let step=Math.max(0,Math.min(17,p.step)),ratio=BASE[i]*PROGRESSION[step]*p.scale;return Array.from({length:maintenance?2:3},(_,j)=>Math.max(1,Math.min(999,Math.floor(p.max*ratio*[1,1.05,.9][j]*(maintenance?.85:1)))))}
function advanceProfile(p,hit,factor,focus){if(!hit){p.scale=Math.max(.5,p.scale*.9);return false}if(factor!==1)return false;p.step=Math.min(18,p.step+1);return true}
function forecastWeek(today,logs,g){
 const copy=JSON.parse(JSON.stringify(g));
 return weekSlots(today,logs,Object.values(copy.profiles).map(p=>p.last)).map(slot=>{
 if(slot.status!=='훈련 또는 측정 가능')return slot;
 const i=copy.opened.find(i=>!copy.profiles[i]||copy.profiles[i].step>=18);
 if(i!==undefined)return {...slot,detail:[i],kind:'측정 우선',conditional:true};
 const plan=selectTraining(copy,0);for(const j of plan.selected){copy.profiles[j].last=slot.date;if(j===plan.focus)copy.profiles[j].lastFocus=slot.date;}
 return {...slot,detail:plan.selected,kind:'예상 훈련',conditional:true};
 });
}
function compatible(i,j){if(GROUP[i]===GROUP[j])return false;if(i===9||j===9)return ![0,2,3,5,7,8].includes(i===9?j:i);return true}
function storeMeasurement(i,n){if(!allowed()||!s.growth.opened.includes(i)||!Number.isInteger(n)||n<1||n>999)return false;let p=s.growth.profiles[i];if(p&&p.step<18)return false;s.growth.profiles[i]={max:n,step:0,scale:1,history:[...(p?.history||[]),{date:day(),max:n}],last:day(),lastFocus:p?.lastFocus||null};s.logs.push({date:day(),ok:true,measurement:i,measurementValue:n,sets:[]});save();return true}
function measure(i){let e=EX[i],p=s.growth.profiles[i];$('measuretitle').textContent=e.name+' · '+(p?'재측정':'최초 측정');$('measurepic').src=e.poster;$('measuretip').textContent=e.tip+(e.id==='lunge'?' 런지는 약한 쪽 기준입니다.':'');$('measureunit').textContent=e.unit;$('measurevalue').value='';$('measuremsg').textContent='';$('practice').hidden=true;$('practice').onclick=()=>{if(savePractice(i)){render();screen('home')}else $('measuremsg').textContent='휴식 후 연습하세요.'};$('measuresave').onclick=()=>{let raw=$('measurevalue').value;if(raw===''){ $('measuremsg').textContent='측정값을 입력하세요.';return }let n=Number(raw);if(n===0){$('measuremsg').textContent='보조 동작: '+ASSIST[i]+' · 통증 없이 가볍게 1~2세트 연습하세요.';$('practice').hidden=false;return}if(!storeMeasurement(i,n)){$('measuremsg').textContent='회복 조건과 실제 측정값(1~999)을 확인하세요. 0회라면 무리하지 말고 보조 동작으로 연습하세요.';return}render();screen('home');alert('측정 저장 완료. 최소 하루 휴식 후 훈련하세요.')};screen('measurement');setupMeasurement(i)}
function gate(){let g=s.growth, next=ORDER.find(i=>!g.opened.includes(i));if(next===undefined)return;let elapsed=(new Date(day())-new Date(g.gateDate))/86400000;let minimum=g.opened.length===1?7:14;if(elapsed>=minimum&&g.gateWins>=3&&(g.profiles[g.opened.at(-1)]?.step>=3||g.profiles[g.opened.at(-1)]?.history.length>1)){g.opened.push(next);g.gateDate=day();g.gateWins=0;s.level=Math.min(9,g.opened.length-1);s.graduated=g.opened.length===10;}}

// Oldest visit first; maximize compatible slots, then prioritize the new gate on ties.
function selectTraining(g,count){
 // One unlocked, measured, non-completed exercise per available body region.
 // Stable daily shuffle, with variety across sessions and newest gate priority.
 const ready=g.opened.filter(i=>g.profiles[i]&&g.profiles[i].step<18);
 const newest=g.opened.at(-1);
 if(!ready.length)return {focus:undefined,selected:[]};
 const groups=['lower','push','core','cardio'];
 const seed=String(day())+'|'+String(count);
 function rank(i){
  let h=2166136261;for(const c of seed+'|'+i){h=Math.imul(h^c.charCodeAt(0),16777619)}
  return h>>>0;
 }
 const chosen=[];
 for(const group of groups){
  const candidates=ready.filter(i=>GROUP[i]===group);
  if(!candidates.length)continue;
  // Until the newest gate has 3 successful focused sessions, keep it in rotation.
  if(candidates.includes(newest)&&g.gateWins<3){chosen.push(newest);continue}
  candidates.sort((a,b)=>rank(a)-rank(b));
  chosen.push(candidates[0]);
 }
 // Put the newest gate first when selected; otherwise rotate the focus.
 const focus=chosen.includes(newest)?newest:chosen[count%chosen.length];
 return {focus,selected:[focus,...chosen.filter(i=>i!==focus)]};
}

function validGrowth(g){return !!g&&Array.isArray(g.opened)&&g.opened.length>0&&g.opened.length<=10&&new Set(g.opened).size===g.opened.length&&g.opened.every(i=>Number.isInteger(i)&&i>=0&&i<10)&&g.profiles&&typeof g.profiles==='object'&&Object.entries(g.profiles).every(([i,p])=>g.opened.includes(Number(i))&&p&&Number.isInteger(p.max)&&p.max>=1&&p.max<=999&&Number.isInteger(p.step)&&p.step>=0&&p.step<=18&&Number.isFinite(p.scale)&&p.scale>=.5&&p.scale<=1&&Array.isArray(p.history))&&Number.isInteger(g.gateWins)&&g.gateWins>=0&&typeof g.gateDate==='string'&&Number.isFinite(Date.parse(g.gateDate))&&Object.values(g.profiles).every(p=>p.history.every(h=>h&&Number.isInteger(h.max)&&h.max>=1&&h.max<=999&&Number.isFinite(Date.parse(h.date)))&&(!p.last||Number.isFinite(Date.parse(p.last)))&&(!p.lastFocus||Number.isFinite(Date.parse(p.lastFocus))))}

function returnFactor(g,gap,count){const initial=count?(gap>=30?.5:gap>=14?.6:gap>=7?.75:1):1;return Math.min(initial,Number.isFinite(g.recovery)?Math.max(.5,Math.min(1,g.recovery)):1)}
function validLogs(logs){return Array.isArray(logs)&&logs.every(l=>l&&typeof l.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(l.date)&&Number.isFinite(Date.parse(l.date))&&Array.isArray(l.sets)&&l.sets.every(x=>x&&Number.isInteger(x.i)&&x.i>=0&&x.i<10&&Number.isInteger(x.n)&&x.n>=0&&x.n<=999&&Number.isInteger(x.target)&&x.target>=1&&x.target<=999))}

// Calendar forecast: actual completed dates and available recovery slots, not guaranteed exercises.
function weekSlots(today,logs,lastDates=[]){const d=new Date(today+'T00:00:00Z'), monday=new Date(d);monday.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);let used=logs.filter(l=>l.date>=monday.toISOString().slice(0,10)&&l.date<=today).length;let last=[...logs.map(l=>l.date),...lastDates.filter(Boolean)].sort().at(-1)||'';return Array.from({length:7},(_,i)=>{let x=new Date(monday);x.setUTCDate(x.getUTCDate()+i);let date=x.toISOString().slice(0,10),hit=logs.find(l=>l.date===date);let status=hit?(hit.measurement!==undefined?'체력 측정':hit.partial?'부분 기록':'완료'):date<today?'지난 일정':'휴식';if(!hit&&date>=today&&used<3&&(!last||(Date.parse(date)-Date.parse(last))/86400000>=2)){status='훈련 또는 측정 가능';used++;last=date}return {date,status}})}
const ASSIST=['의자에 앉았다 일어나기','무릎을 대고 짧게 버티기','벽 푸시업','벽을 잡고 짧은 런지','무릎을 굽혀 다리 들기','줄 없이 제자리 걷기','작은 범위로 상체 들기','벽 푸시업으로 기초 연습','발을 바닥에 둔 보조 딥스','점프 없이 벽에 손을 대고 스텝 버피'];
function savePractice(i){if(!allowed()||!s.growth.opened.includes(i))return false;let g=s.growth;g.practice??={};g.practice[i]=[...(g.practice[i]||[]),day()];s.logs.push({date:day(),ok:false,partial:true,practice:i,sets:[]});save();return true}
function validDraft(d){return !!d&&typeof d.date==='string'&&d.run&&Array.isArray(d.run.queue)&&d.run.queue.length>0&&d.run.queue.length<=9&&d.run.queue.every(i=>Number.isInteger(i)&&i>=0&&i<10)&&Array.isArray(d.run.amounts)&&d.run.amounts.length===d.run.queue.length&&d.run.amounts.every(n=>Number.isInteger(n)&&n>=1&&n<=999)&&Number.isInteger(d.run.pos)&&d.run.pos>=0&&d.run.pos<d.run.queue.length&&Array.isArray(d.run.sets)&&d.run.sets.length===d.run.pos+(d.rest?1:0)&&validLogs([{date:d.date,sets:d.run.sets}])&&d.run.sets.every((x,j)=>x.i===d.run.queue[j]&&x.target===d.run.amounts[j])&&(!d.rest||d.run.pos<d.run.queue.length-1)&&Number.isFinite(d.run.factor)&&d.run.factor>=.5&&d.run.factor<=1&&d.run.queue.includes(d.run.focus)&&(!d.rest||Number.isFinite(d.until))}
function persistDraft(rest=false){if(!run)return;s.draft={date:day(),run:JSON.parse(JSON.stringify(run)),rest,until:rest?until:0};save()}
function expireDraft(){let d=s.draft;if(!d)return;if(validDraft(d)&&d.date===day())return;if(validDraft(d)&&d.run.sets.length){s.logs.push({date:d.date,ok:false,partial:true,sets:d.run.sets});s.logs.sort((a,b)=>a.date.localeCompare(b.date));for(let i of new Set(d.run.sets.map(x=>x.i)))if(s.growth.profiles[i])s.growth.profiles[i].last=d.date}delete s.draft;save()}
function resumeDraft(){expireDraft();if(!s.draft){render();return}let d=s.draft;run=d.run;if(d.rest){until=d.until;if(until<=Date.now()){next();return}RestAlert.schedule(until);$('skip').hidden=false;$('restpic').src=EX[run.queue[run.pos]].poster;$('nextset').textContent='다음: '+EX[run.queue[run.pos+1]].name;screen('restscreen');clock=setInterval(tick,250);tick()}else{screen('work');show()}}
