// 운동별 기록 관리: 기존 데이터 형식을 보존하며 개별 기록만 수정합니다.
(function(){
 const button=document.getElementById('exercise-edit-btn');
 const select=document.getElementById('edit-exercise');
 const list=document.getElementById('edit-exercise-list');
 const back=document.getElementById('exercise-edit-back');
 if(!button||!select||!list)return;
 function node(tag,txt,parent=list){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;parent.appendChild(el);return el}
 function snapshot(){const backupKey=key+'.beforeRecordEdit';try{localStorage.setItem(backupKey,JSON.stringify(s));return true}catch(e){alert('백업 저장에 실패했습니다. 기록을 수정하지 않았습니다.');return false}}
 function persist(){try{save();return true}catch(e){alert('저장 공간 문제로 저장하지 못했습니다.');return false}}
 function records(i){
  if(i==='hang')return (s.hang?.logs||[]).map((v,j)=>({kind:'hang',j,date:v.date,value:v.n,target:v.goal}));
  const index=Number(i),result=[];
  (s.logs||[]).forEach((log,li)=>{
   (log.sets||[]).forEach((set,si)=>{if(set.i===index)result.push({kind:'set',li,si,date:log.date,value:set.n,target:set.target})});
   if(log.measurement===index){const p=s.growth?.profiles?.[index],hist=(p?.history||[]).filter(x=>x.date===log.date);result.push({kind:'measure',li,date:log.date,value:hist.length?hist[hist.length-1].max:p?.max??0})}
  });return result;
 }
 function refresh(){
  const i=select.value;list.replaceChildren();let rs=records(i).reverse();
  node('p',`${rs.length}개 기록 · ${i==='hang'?'매달리기':EX[Number(i)].name}`);
  if(!rs.length){node('p','저장된 기록이 없습니다.');return}
  rs.forEach(r=>{
   const box=node('div');box.style.cssText='border:1px solid #555;border-radius:10px;padding:12px;margin:10px 0;display:grid;gap:8px';
   const heading=node('strong',`${r.date} · ${r.kind==='measure'?'최대 측정':r.kind==='hang'?'매달리기':'운동 세트'}`,box);
   const label=node('label',r.kind==='hang'||Number(i)===1?'시간(초)':'수행 횟수',box);
   const input=node('input',undefined,box);input.type='number';input.min='0';input.max=r.kind==='hang'?'600':'999';input.step='1';input.inputMode='numeric';input.value=r.value;
   const actions=node('div',undefined,box);actions.style.cssText='display:flex;gap:8px';
   const update=node('button','수정 저장',actions),del=node('button','삭제',actions);
   update.style.flex='1';del.style.flex='1';
   update.onclick=()=>{
    const n=Number(input.value),max=r.kind==='hang'?600:999;
    if(input.value.trim()===''||!Number.isInteger(n)||n<0||n>max){alert(`0~${max} 사이 정수를 입력하세요.`);return}
    if(!confirm(`${r.date} 기록을 ${n}${r.kind==='hang'||Number(i)===1?'초':'회'}로 수정할까요?`))return;
    if(!snapshot())return;
    if(r.kind==='hang')s.hang.logs[r.j].n=n;
    else if(r.kind==='set'){
      const log=s.logs[r.li];log.sets[r.si].n=n;log.ok=log.sets.every(x=>x.n>=x.target);
    }else{
      const p=s.growth?.profiles?.[Number(i)];
      if(p){let h=(p.history||[]).filter(x=>x.date===r.date);if(h.length)h[h.length-1].max=n;else (p.history??=[]).push({date:r.date,max:n});p.max=(p.history||[]).at(-1)?.max??n;}
    }
    if(persist())refresh();
   };
   del.onclick=()=>{
    if(!confirm(`${r.date} 기록을 삭제할까요? 이 작업은 현재 기록에서 삭제되며, 수정 전 백업은 보관됩니다.`))return;
    if(!snapshot())return;
    if(r.kind==='hang')s.hang.logs.splice(r.j,1);
    else if(r.kind==='set'){
      const log=s.logs[r.li];log.sets.splice(r.si,1);log.ok=log.sets.every(x=>x.n>=x.target);
      if(!log.sets.length&&!('measurement' in log))s.logs.splice(r.li,1);
    }else{
      const log=s.logs[r.li];const p=s.growth?.profiles?.[Number(i)];
      if(p){const ix=(p.history||[]).findLastIndex(x=>x.date===r.date);if(ix>=0)p.history.splice(ix,1);if(p.history.length)p.max=p.history.at(-1).max;}
      s.logs.splice(r.li,1);
    }
    if(persist())refresh();
   };
  });
  node('p','참고: 과거 세트 기록 수정은 당시 성장 단계나 훈련 계획을 소급 변경하지 않습니다.');
 }
 button.onclick=()=>{
  if(typeof run!=='undefined'&&run||s.draft){alert('진행 중인 운동을 완료하거나 이어하기를 정리한 뒤 기록을 수정하세요.');return}
  select.replaceChildren();
  EX.forEach((e,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=e.name;select.append(o)});
  const h=document.createElement('option');h.value='hang';h.textContent='매달리기';select.append(h);
  select.value='0';refresh();screen('exercise-editor');
 };
 select.onchange=refresh;
 back.onclick=()=>screen('settings');
})();
