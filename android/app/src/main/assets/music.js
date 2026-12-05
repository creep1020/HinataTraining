/* HinataTraining v37 — restart selected song at 0:00 on each app launch; resume within session. */
/* Local MP3 playlist, persisted in IndexedDB; no network or streaming. */
const WorkoutMusic=(()=>{
 const dbName='hinata.music.v1',store='tracks',prefKey='hinata.music.preferences';
 let db=null,player=new Audio(),url=null,tracks=[],selected='',enabled=true,position=0,playing=false;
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
 function pause(){playing=false;if(!player.paused)player.pause();position=player.currentTime||position;save()}
 async function resume(){if(!enabled||!selected)return;playing=true;try{if(!player.src)await loadTrack();await player.play()}catch(e){playing=false;console.warn('음악 자동 재생 제한 또는 오디오 오류',e)}}
 function duck(active){player.volume=active?.17:.55}
 function draw(){const sel=document.getElementById('music-track'),toggle=document.getElementById('music-enabled'),status=document.getElementById('music-status');if(!sel)return;sel.replaceChildren();if(!tracks.length){sel.add(new Option('추가된 음악 없음',''))}else tracks.forEach(t=>sel.add(new Option(t.name,t.id)));sel.value=selected;toggle.checked=enabled;status.textContent=tracks.length?`${tracks.length}곡 저장 · 운동 중에만 재생`:'휴대폰에서 MP3를 추가해 주세요.'}
 async function init(){const input=document.getElementById('music-add'),sel=document.getElementById('music-track'),toggle=document.getElementById('music-enabled'),remove=document.getElementById('music-remove');if(!input)return;input.addEventListener('change',async()=>{try{await add(input.files)}catch(e){alert('음악 저장에 실패했습니다. 저장 공간을 확인해 주세요.')}input.value=''});sel.addEventListener('change',async()=>{pause();selected=sel.value;position=0;await loadTrack();save()});toggle.addEventListener('change',()=>{enabled=toggle.checked;if(!enabled)pause();save()});remove.addEventListener('click',async()=>{if(!selected)return;if(!confirm('선택한 음악을 앱에서 삭제할까요?'))return;pause();await del(selected);selected='';position=0;await refresh()});try{await refresh()}catch(e){document.getElementById('music-status').textContent='이 기기에서 음악 저장소를 열 수 없습니다.'}}
 player.addEventListener('timeupdate',()=>{if(Math.floor(player.currentTime)%5===0){position=player.currentTime;save()}});
 player.addEventListener('ended',()=>{position=0;let i=tracks.findIndex(t=>t.id===selected);selected=tracks[(i+1)%tracks.length]?.id||'';loadTrack().then(()=>{save();if(playing)resume()})});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 return {init,pause,resume,duck};
})();
document.addEventListener('DOMContentLoaded',()=>WorkoutMusic.init());
