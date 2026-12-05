// Native Korean TTS. No external voice service.
let lastSpokenKey='';
function sayTimer(words,key){
 if(key===lastSpokenKey)return;
 if(!('speechSynthesis' in window))return;
 lastSpokenKey=key;
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(words));u.lang='ko-KR';u.rate=1.05;
 const v=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase()==='ko-kr');if(v)u.voice=v;
 if(typeof WorkoutMusic!=='undefined')WorkoutMusic.duck(true);
 u.onend=u.onerror=()=>{if(typeof WorkoutMusic!=='undefined')WorkoutMusic.duck(false)};
 speechSynthesis.speak(u);
 }catch(e){if(typeof WorkoutMusic!=='undefined')WorkoutMusic.duck(false)}
}
function timerAnnouncement(n,phase,session){
 if(n<=0)return;
 if((phase==='prep'||phase==='rest')&&n<=10)sayTimer(String(n),session+':'+phase+':'+n);
 else if(phase==='active'&&n<=10)sayTimer(String(n),session+':end:'+n);
 else if(phase==='active'&&n%20===0)sayTimer(n+'초 지났어요',session+':elapsed:'+n);
}
let timedLoop=null,measureLoop=null,audio=null;
function stopTimed(){clearInterval(timedLoop);clearInterval(measureLoop);timedLoop=measureLoop=null;try{speechSynthesis.cancel()}catch{};if(typeof WorkoutMusic!=='undefined')WorkoutMusic.duck(false)}
function sound(hz){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=hz;g.gain.value=.12;o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.18)}catch{}}
function fmt(n){return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`}
function countdown(limit,display,finish){clearInterval(timedLoop);let begin=Date.now()+10000,end=begin+limit*1000,last=null,finished=false,session='timer-'+Date.now();sound(440);function done(){if(finished)return;finished=true;clearInterval(timedLoop);timedLoop=null;let elapsed=Math.max(0,Math.min(limit,Math.floor((Date.now()-begin)/1000)));sound(330);sayTimer('완료!',session+':done');finish(elapsed)}function tick(){let now=Date.now(),prep=now<begin,n=Math.max(0,Math.ceil(((prep?begin:end)-now)/1000)),k=`${prep}:${n}`;display.textContent=(prep?'준비 ':'')+fmt(n);if(k!==last){timerAnnouncement(n,prep?'prep':'active',session);if(prep&&n<=3)sound(550);if(!prep&&(last===null||last.startsWith('true')))sound(880);last=k}if(now>=end)done()}timedLoop=setInterval(tick,100);tick();return done}
function setupMeasurement(i){let e=EX[i],limit=i===1?180:60,f=0;const value=$('measurevalue'),saveBtn=$('measuresave');value.disabled=saveBtn.disabled=true;$('measurestart').hidden=false;$('measurestop').hidden=true;$('measuretime').textContent=fmt(limit);$('measurepic').src=`frames/${e.id}/0.jpg`;measureLoop=setInterval(()=>{$('measurepic').src=`frames/${e.id}/${f=(f+1)%6}.jpg`},400/.7);$('measurestart').onclick=()=>{WorkoutMusic.resume();$('measurestart').hidden=true;$('measurestop').hidden=false;$('measurestop').onclick=countdown(limit,$('measuretime'),elapsed=>{WorkoutMusic.pause();$('measurestop').hidden=true;if(!elapsed){$('measurestart').hidden=false;return}value.disabled=saveBtn.disabled=false;if(i===1){value.value=elapsed;value.max=elapsed}else value.max=999;$('measuremsg').textContent='실제 수행량을 확인하고 저장하세요.'})}}
function hangData(){if(!s.hang||!Number.isInteger(s.hang.goal)||s.hang.goal<1||s.hang.goal>600||!Array.isArray(s.hang.logs))s.hang={goal:51,logs:[]};return s.hang}
function openHang(){WorkoutMusic.pause();let h=hangData();screen('hang');let refresh=()=>{$('hanggoal').value=fmt(h.goal);$('hangtime').textContent=fmt(h.goal)};refresh();for(let [id,d] of [['hangminus',-1],['hangplus',1]]){$(id).disabled=false;$(id).onclick=()=>{h.goal=Math.max(1,Math.min(600,h.goal+d));save();refresh()}}$('hangstart').hidden=false;$('hangstop').hidden=true;$('hangskip').hidden=false;$('hangskip').disabled=false;$('hangskip').textContent='건너뛰고 히나타장 입장';$('hangskip').onclick=enterHinata;$('hangstart').onclick=()=>{WorkoutMusic.resume();let goal=h.goal;$('hangstart').hidden=true;$('hangskip').hidden=true;$('hangminus').disabled=$('hangplus').disabled=true;$('hangstop').hidden=false;$('hangstop').onclick=countdown(goal,$('hangtime'),n=>{WorkoutMusic.pause();if(n>0){h.logs.push({date:day(),n,goal});if(n>=goal)h.goal=Math.min(600,goal+1);save()}$('hangstop').hidden=true;$('hangskip').hidden=false;$('hangtime').textContent=fmt(n);if(n===0){openHang();return}hangRecovery(n)})}}
function hangHistory(mode){let groups={};for(let l of hangData().logs){if(!/^\d{4}-\d{2}-\d{2}$/.test(l.date)||!Number.isFinite(l.n)||l.n<0||l.n>600)continue;let k=l.date;if(mode==='monthly')k=k.slice(0,7);if(mode==='weekly'){let d=new Date(k+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);k=d.toISOString().slice(0,10)}let g=groups[k]??={total:0,max:0};g.total+=l.n;g.max=Math.max(g.max,l.n)}let rows=Object.entries(groups).sort().slice(-30),max=Math.max(1,...rows.map(x=>x[1].total));$('hanghistory').innerHTML=rows.length?rows.map(([k,g])=>`<p>${k} · 합계 ${fmt(g.total)} · 최고 ${fmt(g.max)}</p><div style="background:#555;height:10px"><div style="background:#d8c6a1;height:10px;width:${100*g.total/max}%"></div></div>`).join(''):'아직 앱에서 측정한 기록이 없습니다.'}
$('hangrecordbtn').onclick=()=>{screen('hangrecords');hangHistory('daily')};for(let m of ['daily','weekly','monthly'])$('hang'+m).onclick=()=>hangHistory(m);

function hangRecovery(n){let end=Date.now()+60000,session='hang-rest-'+Date.now(),lastRest=-1;const b=$('hangskip');b.hidden=false;b.textContent='회복 후 히나타장 입장';b.disabled=true;function tick(){let left=Math.max(0,Math.ceil((end-Date.now())/1000));$('hangtime').textContent='휴식 '+fmt(left);if(left!==lastRest){lastRest=left;timerAnnouncement(left,'rest',session)}if(!left){clearInterval(timedLoop);timedLoop=null;b.disabled=false;b.textContent='히나타장 입장 · 오늘의 이야기';b.onclick=enterHinata;sound(880);sayTimer('휴식 끝!',session+':done')}}timedLoop=setInterval(tick,100);tick()}

function enterHinata(){s.hangReadyDate=day();save();preview()}
