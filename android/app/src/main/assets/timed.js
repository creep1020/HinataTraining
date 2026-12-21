let timedLoop=null,measureLoop=null,audio=null;
function stopTimed(){clearInterval(timedLoop);clearInterval(measureLoop);timedLoop=measureLoop=null}
function sound(hz){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=hz;g.gain.value=.12;o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.18)}catch{}}
function fmt(n){return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`}
function countdown(limit,display,finish){clearInterval(timedLoop);let begin=Date.now()+10000,end=begin+limit*1000,last=null,finished=false;sound(440);function done(){if(finished)return;finished=true;clearInterval(timedLoop);timedLoop=null;let elapsed=Math.max(0,Math.min(limit,Math.floor((Date.now()-begin)/1000)));sound(330);finish(elapsed)}function tick(){let now=Date.now(),prep=now<begin,n=Math.max(0,Math.ceil(((prep?begin:end)-now)/1000)),k=`${prep}:${n}`;display.textContent=(prep?'준비 ':'')+fmt(n);if(k!==last){if(prep&&n<=3)sound(550);if(!prep&&(last===null||last.startsWith('true')))sound(880);last=k}if(now>=end)done()}timedLoop=setInterval(tick,100);tick();return done}
function setupMeasurement(i){let e=EX[i],limit=i===1?180:60,f=0;const value=$('measurevalue'),saveBtn=$('measuresave');value.disabled=saveBtn.disabled=true;$('measurestart').hidden=false;$('measurestop').hidden=true;$('measuretime').textContent=fmt(limit);$('measurepic').src=["leg_raise","situp","bench_dip","dip","burpee","jump_rope"].includes(e.id)?e.poster:`frames/${e.id}/0.jpg`;if(!["leg_raise","situp","bench_dip","dip","burpee","jump_rope"].includes(e.id))measureLoop=setInterval(()=>{$('measurepic').src=`frames/${e.id}/${f=(f+1)%6}.jpg`},400/.7);$('measurestart').onclick=()=>{$('measurestart').hidden=true;$('measurestop').hidden=false;$('measurestop').onclick=countdown(limit,$('measuretime'),elapsed=>{$('measurestop').hidden=true;if(!elapsed){$('measurestart').hidden=false;return}value.disabled=saveBtn.disabled=false;if(i===1){value.value=elapsed;value.max=elapsed}else value.max=999;$('measuremsg').textContent='실제 수행량을 확인하고 저장하세요.'})}}
function hangData(){if(!s.hang||!Number.isInteger(s.hang.goal)||s.hang.goal<1||s.hang.goal>600||!Array.isArray(s.hang.logs))s.hang={goal:51,logs:[]};return s.hang}
function openHang(){WorkoutMusic.pause();let h=hangData();screen('hang');let refresh=()=>{$('hanggoal').value=fmt(h.goal);$('hangtime').textContent=fmt(h.goal)};refresh();for(let [id,d] of [['hangminus',-1],['hangplus',1]]){$(id).disabled=false;$(id).onclick=()=>{h.goal=Math.max(1,Math.min(600,h.goal+d));save();refresh()}}$('hangstart').hidden=false;$('hangstop').hidden=true;$('hangskip').hidden=false;$('hangskip').disabled=false;$('hangskip').textContent='오늘은 매달리기 건너뛰기';$('hangskip').onclick=enterHinata;$('hangstart').onclick=()=>{WorkoutMusic.resume();let goal=h.goal;$('hangstart').hidden=true;$('hangskip').hidden=true;$('hangminus').disabled=$('hangplus').disabled=true;$('hangstop').hidden=false;$('hangstop').onclick=countdown(goal,$('hangtime'),n=>{WorkoutMusic.pause();if(n>0){h.logs.push({date:day(),n,goal});if(n>=goal)h.goal=Math.min(600,goal+1);save()}$('hangstop').hidden=true;$('hangskip').hidden=false;$('hangtime').textContent=fmt(n);if(n===0){openHang();return}hangRecovery(n)})}}
let hangCalMonth=new Date();hangCalMonth.setDate(1);hangCalMonth.setHours(0,0,0,0);
function hangHistory(mode='monthly'){
 const root=$('hanghistory');root.replaceChildren();const logs=hangData().logs.filter(l=>/^\d{4}-\d{2}-\d{2}$/.test(l.date)&&Number.isFinite(l.n)&&l.n>=0&&l.n<=600);
 const make=(tag,txt,parent=root)=>{const e=document.createElement(tag);e.textContent=txt;parent.append(e);return e};
 const nav=make('div','');nav.className='calnav';
 const prev=make('button','‹',nav);make('strong',hangCalMonth.getFullYear()+'년 '+(hangCalMonth.getMonth()+1)+'월',nav);const next=make('button','›',nav);
 prev.onclick=()=>{hangCalMonth.setMonth(hangCalMonth.getMonth()-1);hangHistory()};next.onclick=()=>{hangCalMonth.setMonth(hangCalMonth.getMonth()+1);hangHistory()};
 const y=hangCalMonth.getFullYear(),m=hangCalMonth.getMonth(),prefix=y+'-'+String(m+1).padStart(2,'0')+'-';
 const monthLogs=logs.filter(l=>l.date.startsWith(prefix));const total=monthLogs.reduce((n,l)=>n+l.n,0);
 const summary=make('p',monthLogs.length+'회 측정 · 총 '+fmt(total)+' · 최고 '+fmt(Math.max(0,...monthLogs.map(l=>l.n)))+' · 목표 달성 '+monthLogs.filter(l=>Number.isFinite(l.goal)&&l.n>=l.goal).length+'회');
 summary.className='muted';
 const grid=make('div','');grid.className='calgrid hang-calgrid';
 for(const w of ['월','화','수','목','금','토','일'])make('small',w,grid);
 for(let i=0;i<(hangCalMonth.getDay()+6)%7;i++)make('span','',grid);
 for(let d=1;d<=new Date(y,m+1,0).getDate();d++){
  const date=prefix+String(d).padStart(2,'0'),items=monthLogs.filter(l=>l.date===date),btn=make('button',String(d),grid);
  if(date===day())btn.classList.add('today');
  if(items.length){btn.classList.add(items.some(l=>l.goal&&l.n>=l.goal)?'hit':'miss');make('small',fmt(items.reduce((n,l)=>n+l.n,0)),btn);make('small',items.length+'회',btn)}
  btn.onclick=()=>{const detail=$('hangdaydetail'),body=$('hangdetailbody');$('hangdetaildate').textContent=date;body.replaceChildren();
   const line=t=>{const p=document.createElement('p');p.textContent=t;body.append(p)};
   if(!items.length)line('매달리기 기록 없음');
   else{line('총 '+items.length+'회 · 합계 '+fmt(items.reduce((n,l)=>n+l.n,0))+' · 최고 '+fmt(Math.max(...items.map(l=>l.n))));
    items.forEach((l,i)=>line((i+1)+'회차 · 실제 '+fmt(l.n)+' · 목표 '+(Number.isFinite(l.goal)?fmt(l.goal):'기록 없음')+' · '+(Number.isFinite(l.goal)?(l.n>=l.goal?'목표 달성':'목표 미달'):'과거 기록')))}
   detail.hidden=false;
  };
 }
 make('p','날짜를 누르면 회차별 실제 시간, 목표 시간, 성공 여부를 볼 수 있어요.').className='muted';
}

$('hangrecordbtn').onclick=()=>{screen('hangrecords');hangHistory('monthly')};// Monthly calendar replaces the removed daily/weekly/monthly controls.
$('hangdetailclose').onclick=()=>$('hangdaydetail').hidden=true;

function hangRecovery(n){let end=Date.now()+60000;const b=$('hangskip');b.hidden=false;b.textContent='회복 후 히나타장으로';b.disabled=true;function tick(){let left=Math.max(0,Math.ceil((end-Date.now())/1000));$('hangtime').textContent='휴식 '+fmt(left);if(!left){clearInterval(timedLoop);timedLoop=null;b.disabled=false;b.textContent='히나타장으로 돌아가기';b.onclick=enterHinata;sound(880)}}timedLoop=setInterval(tick,100);tick()}

function enterHinata(){WorkoutMusic.pause();s.hangReadyDate=day();save();render();screen('home')}
