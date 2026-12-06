/* HinataTraining v44: seated warmup, speech ducking and safe pause */
const Warmup=(()=>{
 const steps=[
 ['바르게 앉아 호흡하기',30,'편하게 앉아 허리를 길게 세우고 자연스럽게 호흡해요.'],
 ['목·어깨 부드럽게 풀기',40,'고개를 천천히 좌우로 기울이고 어깨를 가볍게 움직여요.'],
 ['앉아서 옆구리 늘리기',40,'한 손을 바닥에 짚고 반대쪽 팔을 위로 뻗어 좌우로 움직여요.'],
 ['앉아서 몸통 좌우 회전',40,'허리를 세운 채 가슴부터 천천히 좌우로 회전해요.'],
 ['나비 자세',50,'발바닥을 맞대고 허리를 편 채 상체를 편안한 범위에서 천천히 숙였다 돌아와요. 무릎을 억지로 누르지 마세요.'],
 ['앉아서 고양이·소 자세',40,'숨을 들이마시며 가슴을 열고 내쉬며 등을 둥글게 말아요.'],
 ['앉아서 팔 뻗고 어깨 풀기',60,'팔을 앞으로 뻗고 위로 올린 뒤 양옆으로 벌려 천천히 내리세요. 통증이 없는 범위에서 움직여요.']
 ];
 const el=id=>document.getElementById(id);
 let step=0,remaining=steps[0][1],running=false,timer=null,deadline=0,spoken=-1,token=0,speechTimer=null,utterance=null;
 function visible(){return !el('warmup').hidden}
 function restoreMusic(){clearTimeout(speechTimer);speechTimer=null;utterance=null;if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();if(typeof WorkoutMusic!=='undefined')WorkoutMusic.duck(false)}
 function pause(){
  restoreMusic();
  if(running)remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  running=false;clearInterval(timer);timer=null;
  if(typeof WorkoutMusic!=='undefined')WorkoutMusic.pause();
  draw();
 }
 function draw(){
  const [name,,tip]=steps[step];
  el('warmup-name').textContent=name;
  el('warmup-tip').textContent=tip;
  el('warmup-art').src='warmup/'+(step+1)+'.gif';
  el('warmup-art').alt=name+' 자세 안내 그림';
  el('warmup-time').textContent=remaining+'초';
  el('warmup-progress').textContent=(step+1)+' / '+steps.length+' 동작 · 전체 남은 시간 '+(steps.slice(step+1).reduce((n,x)=>n+x[1],remaining))+'초';
  el('warmup-start').textContent=running?'일시정지':'시작 / 계속';
 }
 function announce(text){
  // Own the warmup voice lifecycle: restore music only after actual speech ends.
  restoreMusic();
  if(typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined')return;
  const u=new SpeechSynthesisUtterance(String(text));utterance=u;u.lang='ko-KR';u.rate=.9;
  const id=token;
  if(typeof WorkoutMusic!=='undefined')WorkoutMusic.duck(true);
  const done=()=>{if(utterance!==u||token!==id)return;utterance=null;clearTimeout(speechTimer);speechTimer=null;if(typeof WorkoutMusic!=='undefined')WorkoutMusic.duck(false)};
  u.onend=done;u.onerror=done;
  speechTimer=setTimeout(done,12000); // failsafe if Android does not send an end event
  try{speechSynthesis.speak(u)}catch{done()}
 }
 function tick(){
  if(!running||!visible()){pause();return}
  const now=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  if(now!==remaining){remaining=now;el('warmup-time').textContent=now+'초';el('warmup-progress').textContent=(step+1)+' / '+steps.length+' 동작 · 전체 남은 시간 '+(steps.slice(step+1).reduce((n,x)=>n+x[1],now))+'초';
   if(now>0&&now<=10&&now!==spoken){spoken=now;announce(String(now))}
  }
  if(now===0)advance();
 }
 function start(){
  if(running){pause();return}
  if(!visible())return;
  if(remaining<=0)remaining=steps[step][1];
  running=true;spoken=-1;deadline=Date.now()+remaining*1000;
  if(typeof WorkoutMusic!=='undefined')WorkoutMusic.resume();
  announce(steps[step][0]);
  timer=setInterval(tick,200);draw();
 }
 function advance(){
  clearInterval(timer);timer=null;running=false;restoreMusic();
  step++;
  if(step>=steps.length){finish();return}
  remaining=steps[step][1];spoken=-1;draw();start();
 }
 function finish(){
  pause();token++;
  render();screen('home');
 }
 function skipToday(){
  try{localStorage.setItem('hinata.warmup.skippedDate',new Date().toLocaleDateString('sv-SE'))}catch{}
  finish();
 }
 function startup(){
  let skipped=false;
  try{skipped=localStorage.getItem('hinata.warmup.skippedDate')===new Date().toLocaleDateString('sv-SE')}catch{}
  if(!skipped)open();
 }
 function open(){
  pause();step=0;remaining=steps[0][1];token++;spoken=-1;
  screen('warmup');draw();
 }
 el('warmup-start').addEventListener('click',start);
 el('warmup-skip').addEventListener('click',skipToday);
 el('warmup-home').addEventListener('click',skipToday);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()});
 return {open,pause,startup};
})();
Warmup.startup();
