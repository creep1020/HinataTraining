/* HinataTraining v44: seated warmup, speech ducking and safe pause */
const Warmup=(()=>{
 const steps=[
 ['바르게 앉아 호흡하기',30,'양반다리로 앉아 손바닥을 편안하게 놓고 천천히 숨을 들이쉬고 내쉬어요.'],
 ['목 좌우 기울이기',40,'어깨를 내린 채 고개를 좌우로 천천히 기울여요. 억지로 당기지 마세요.'],
 ['어깨·가슴 열기',40,'양팔을 옆으로 천천히 벌려 가슴을 펴고 다시 내려요.'],
 ['앉아서 몸통 좌우 회전',40,'허리를 세우고 몸통을 좌우로 천천히 돌려요.'],
 ['앉아서 햄스트링 늘리기',50,'두 다리를 앞으로 뻗고 상체를 편안한 범위에서 숙였다가 돌아와요.'],
 ['나비 자세로 고관절 풀기',40,'발바닥을 맞대고 앉아 상체를 천천히 숙여요. 무릎을 억지로 누르지 마세요.'],
 ['무릎 앉아 전신 이완하기',60,'무릎을 꿇고 앉아 두 팔을 앞으로 뻗으며 상체를 숙였다가 돌아와요.']
 ];
 const el=id=>document.getElementById(id);
 let step=0,remaining=steps[0][1],running=false,timer=null,deadline=0,spoken=-1,token=0,speechTimer=null,utterance=null;
 function visible(){return !el('warmup').hidden}
 function restoreMusic(){clearTimeout(speechTimer);speechTimer=null;utterance=null;if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();if(typeof WarmupMusic!=='undefined')WarmupMusic.duck(false)}
 function pause(){
  // A finished last step must never be left at 0 seconds.
  if(step===steps.length-1&&remaining<=0){finish();return}
  restoreMusic();
  if(running)remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  running=false;clearInterval(timer);timer=null;
  if(typeof WarmupMusic!=='undefined')WarmupMusic.pause();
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
  if(typeof WarmupMusic!=='undefined')WarmupMusic.duck(true);
  const done=()=>{if(utterance!==u||token!==id)return;utterance=null;clearTimeout(speechTimer);speechTimer=null;if(typeof WarmupMusic!=='undefined')WarmupMusic.duck(false)};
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
  if(now===0){if(step===steps.length-1){finish();return}else advance();}
 }
 function start(){
  if(step===steps.length-1&&remaining<=0){finish();return}
  if(running){pause();return}
  if(!visible())return;
  if(remaining<=0)remaining=steps[step][1];
  running=true;spoken=-1;deadline=Date.now()+remaining*1000;
  if(typeof WarmupMusic!=='undefined')WarmupMusic.play();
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
  try{localStorage.setItem('hinata.warmup.skippedDate',new Date().toLocaleDateString('sv-SE'))}catch{}
  running=false;clearInterval(timer);timer=null;remaining=0;deadline=0;
  restoreMusic();if(typeof WarmupMusic!=='undefined')WarmupMusic.stop();token++;
  try{render();screen('home')}catch(e){console.error('스트레칭 종료 화면 오류',e);document.querySelectorAll('.screen').forEach(x=>x.hidden=x.id!=='home');try{render()}catch(err){console.error(err)}}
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
  pause();if(typeof WarmupMusic!=='undefined')WarmupMusic.stop();step=0;remaining=steps[0][1];token++;spoken=-1;
  screen('warmup');draw();
 }
 el('warmup-start').addEventListener('click',start);
 el('warmup-skip').addEventListener('click',skipToday);
 el('warmup-home').addEventListener('click',skipToday);
 // A completed last step must never strand the user at 0 seconds.
 document.addEventListener('click',e=>{if(!visible()||step!==steps.length-1||remaining>0)return;const b=e.target.closest?.('button');if(b&&['warmup-home','warmup-start','warmup-skip'].includes(b.id)){e.preventDefault();finish()}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause();else if(!document.hidden&&visible()&&step===steps.length-1&&remaining===0)finish()});
 return {open,pause,startup,finish};
})();
Warmup.startup();
