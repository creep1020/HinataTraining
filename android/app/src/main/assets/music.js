/* HinataTraining v37 — restart selected song at 0:00 on each app launch; resume within session. */
/* Local MP3 playlist, persisted in IndexedDB; no network or streaming. */
const WorkoutMusic=(()=>{
 const dbName='hinata.music.v1',store='tracks',prefKey='hinata.music.preferences';
 let db=null,player=new Audio(),url=null,tracks=[],selected='',enabled=true,position=0,playing=false,sessionActive=false,wasPlayingBeforeHidden=false;
 player.preload='auto';player.volume=.55;
 try{const p=JSON.parse(localStorage.getItem(prefKey)||'{}');selected=p.selected||'';enabled=p.enabled!==false;position=0}catch{}
 function save(){try{localStorage.setItem(prefKey,JSON.stringify({selected,enabled}))}catch{}}
 function openDB(){return new Promise((resolve,reject)=>{if(db)return resolve(db);const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>r.result.createObjectStore(store,{keyPath:'id'});r.onsuccess=()=>{db=r.result;resolve(db)};r.onerror=()=>reject(r.error)})}
 async function all(){let d=await openDB();return new Promise((resolve,reject)=>{let r=d.transaction(store).objectStore(store).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
 async function put(obj){let d=await openDB();return new Promise((resolve,reject)=>{let r=d.transaction(store,'readwrite').objectStore(store).put(obj);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
 async function del(id){let d=await openDB();return new Promise((resolve,reject)=>{let r=d.transaction(store,'readwrite').objectStore(store).delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
 async function loadTrack(){player.pause();if(url){URL.revokeObjectURL(url);url=null}if(!selected)return;let track=tracks.find(t=>t.id===selected);if(!track)return;url=URL.createObjectURL(track.blob);player.src=url;player.load();player.onloadedmetadata=()=>{if(Number.isFinite(player.duration)&&position<player.duration)player.currentTime=position;else position=0}}
 async function refresh(){tracks=await all();if(!tracks.some(t=>t.id===selected)){selected=tracks[0]?.id||'';position=0}await loadTrack();draw();save()}
 async function add(files){const list=[...files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|ogg|wav)$/i.test(f.name));for(let f of list){await put({id:String(Date.now())+'-'+Math.random().toString(36).slice(2),name:f.name,blob:f,lastModified:f.lastModified})}await refresh();if(files.length&&!list.length)alert('MP3, M4A, OGG 또는 WAV 파일을 선택해 주세요.')}
 function pause(){playing=false;sessionActive=false;wasPlayingBeforeHidden=false;if(!player.paused)player.pause();position=player.currentTime||position;save()}
 async function resume(){if(!enabled||!selected)return;sessionActive=true;playing=true;try{if(!player.src)await loadTrack();await player.play()}catch(e){playing=false;console.warn('음악 자동 재생 제한 또는 오디오 오류',e)}}
 function duck(active){player.volume=active?.17:.55}
 function draw(){const sel=document.getElementById('music-track'),toggle=document.getElementById('music-enabled'),status=document.getElementById('music-status');if(!sel)return;sel.replaceChildren();if(!tracks.length){sel.add(new Option('추가된 음악 없음',''))}else tracks.forEach(t=>sel.add(new Option(t.name,t.id)));sel.value=selected;toggle.checked=enabled;status.textContent=tracks.length?`${tracks.length}곡 저장 · 운동 중에만 재생`:'휴대폰에서 MP3를 추가해 주세요.'}
 async function init(){const input=document.getElementById('music-add'),sel=document.getElementById('music-track'),toggle=document.getElementById('music-enabled'),remove=document.getElementById('music-remove');if(!input)return;input.addEventListener('change',async()=>{try{await add(input.files)}catch(e){alert('음악 저장에 실패했습니다. 저장 공간을 확인해 주세요.')}input.value=''});sel.addEventListener('change',async()=>{pause();selected=sel.value;position=0;await loadTrack();save()});toggle.addEventListener('change',()=>{enabled=toggle.checked;if(!enabled)pause();save()});remove.addEventListener('click',async()=>{if(!selected)return;if(!confirm('선택한 음악을 앱에서 삭제할까요?'))return;pause();await del(selected);selected='';position=0;await refresh()});try{await refresh()}catch(e){document.getElementById('music-status').textContent='이 기기에서 음악 저장소를 열 수 없습니다.'}}
 player.addEventListener('timeupdate',()=>{if(Math.floor(player.currentTime)%5===0){position=player.currentTime;save()}});
 player.addEventListener('ended',()=>{position=0;let i=tracks.findIndex(t=>t.id===selected);selected=tracks[(i+1)%tracks.length]?.id||'';loadTrack().then(()=>{save();if(playing)resume()})});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){wasPlayingBeforeHidden=sessionActive&&playing;position=player.currentTime||position;player.pause()}else if(wasPlayingBeforeHidden&&sessionActive){wasPlayingBeforeHidden=false;resume()}});window.addEventListener('focus',()=>{if(sessionActive&&playing&&player.paused)resume()});
 return {init,pause,resume,duck};
})();
document.addEventListener('DOMContentLoaded',()=>WorkoutMusic.init());


/* Dedicated warmup MP3, stored separately from workout playlist. */
const WarmupMusic=(()=>{
 const dbName='hinata.warmup.music.v1',store='audio',key='selected';
 const player=new Audio();player.loop=true;player.volume=.55;player.preload='auto';
 let objectUrl=null,loaded=false,enabled=true,active=false;
 function open(){return new Promise((resolve,reject)=>{const q=indexedDB.open(dbName,1);q.onupgradeneeded=()=>q.result.createObjectStore(store);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
 async function transact(mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(store,mode),q=fn(tx.objectStore(store));q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}finally{db.close()}}
 async function load(){const obj=await transact('readonly',s=>s.get(key));if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;player.pause();player.removeAttribute('src');player.load();loaded=!!obj;if(obj){objectUrl=URL.createObjectURL(obj.blob);player.src=objectUrl;player.load()}return obj}
 function status(name){const el=document.getElementById('warmup-music-status');if(el)el.textContent=name?'선택된 음악: '+name:'선택된 스트레칭 음악 없음'}
 async function init(){const input=document.getElementById('warmup-music-add'),remove=document.getElementById('warmup-music-remove'),toggle=document.getElementById('warmup-music-enabled');if(!input)return;
  try{enabled=localStorage.getItem('hinata.warmup.music.enabled')!=='false';toggle.checked=enabled;const obj=await load();status(obj?.name)}catch(e){status('');console.warn('스트레칭 음악 로딩 실패',e)}
  input.addEventListener('change',async()=>{const f=input.files?.[0];input.value='';if(!f)return;if(!(/\.(mp3)$/i.test(f.name)||f.type==='audio/mpeg')){alert('MP3 파일을 선택해 주세요.');return}try{stop();await transact('readwrite',s=>s.put({blob:f,name:f.name},key));await load();status(f.name)}catch(e){alert('스트레칭 음악을 저장하지 못했습니다. 저장 공간을 확인해 주세요.')}});
  remove.addEventListener('click',async()=>{if(!confirm('스트레칭 전용 음악을 삭제할까요?'))return;stop();await transact('readwrite',s=>s.delete(key));await load();status('')});
  toggle.addEventListener('change',()=>{enabled=toggle.checked;localStorage.setItem('hinata.warmup.music.enabled',String(enabled));if(!enabled)stop()});
 }
 async function play(){if(!enabled)return;active=true;try{if(!loaded){const obj=await load();status(obj?.name)}if(!loaded)return;if(player.ended)player.currentTime=0;await player.play()}catch(e){console.warn('스트레칭 음악 재생 실패',e)}}
 function pause(){active=false;player.pause()}
 function stop(){active=false;player.pause();try{player.currentTime=0}catch{}}
 function duck(on){player.volume=on?.17:.55}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 document.addEventListener('DOMContentLoaded',init);
 return {play,pause,stop,duck};
})();
