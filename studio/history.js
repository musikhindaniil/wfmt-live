let historySelected=null
function historyDuration(ms){
 const n=Math.max(0,Math.floor(ms/1000)),p=x=>String(x).padStart(2,'0')
 return p(Math.floor(n/3600))+':'+p(Math.floor(n/60)%60)+':'+p(n%60)
}
const historyEye='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>'
function historyButton(action,label,disabled=false){return '<button type="button" data-history-action="'+action+'"'+(disabled?' disabled title="Запись ещё не добавлена"':'')+'>'+label+'</button>'}
function renderHistory(s){
 const list=s.archive??[]
 updateBlock('historyRows',list.length?list.map((a,i)=>'<article class="historyCard" data-broadcast="'+a.id+'"><button class="historyCover cover'+(i%3)+'" type="button" data-history-action="view" aria-label="Посмотреть '+esc(a.title)+'">'+(a.cover?'<img class="historyCoverImage" src="'+esc(a.cover)+'" alt="">':'<span class="historyBrand">▥ WFMT <span>Live</span></span><span class="historyCoverTitle">'+esc(a.title)+'</span>')+'<span class="historyDuration">'+historyDuration(a.endedAt-a.startedAt)+'</span></button><div class="historyCardBody"><div class="historyCardText"><h2>'+esc(a.title)+'</h2><div class="historyMeta">'+historyEye+'<span>'+a.peak+' в пике</span><span>·</span><time>'+new Date(a.startedAt).toLocaleDateString('ru-RU')+'</time></div></div><details class="historyActions"><summary aria-label="Действия" title="Действия">⋯</summary><div class="historyMenu">'+historyButton('view','Посмотреть')+historyButton('download','Скачать MP4',!a.recording)+historyButton('report','Выгрузить отчёт')+historyButton('delete','Удалить')+'</div></details></div></article>').join(''):'<div class="historyEmpty"><h2>Пока нет проведённых трансляций</h2><p>Завершите эфир, чтобы здесь появились запись и статистика.</p></div>')
}
function closeHistory(){
 const d=el('historyDialog')
 if(!d)return
 if(d.open)d.close()
 el('historyDetail').replaceChildren()
 historySelected=null
}
function openHistory(a){
 closeHistory()
 historySelected=a.id
 el('historyTitle').textContent=a.title
 el('historyDetail').innerHTML='<p class="historySummary">'+new Date(a.startedAt).toLocaleString('ru-RU')+' · '+historyDuration(a.endedAt-a.startedAt)+' · '+a.peak+' зрителей в пике</p>'+(a.recording?'<video controls playsinline preload="metadata" src="'+esc(a.recording)+'"></video>':'<div class="historyEmpty"><h2>Запись недоступна</h2><p>Добавьте прямую ссылку на готовый MP4, если запись велась отдельно.</p></div>')+'<form id="recordingForm"><label>Ссылка на запись MP4<input name="recording" type="url" placeholder="https://…/recording.mp4" value="'+esc(a.recording||'')+'"></label><button class="primary" type="submit">Сохранить ссылку</button></form><div class="row historyDetailActions">'+historyButton('download','Скачать MP4',!a.recording)+historyButton('report','Выгрузить отчёт')+'</div>'
 el('historyDialog').showModal()
}
function historyDownload(blob,name){
 const link=document.createElement('a'),url=URL.createObjectURL(blob)
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function historyFilename(a,ext){return (a.title.replace(/[\\/:*?"<>|]/g,'-')||'WFMT Live')+'-'+a.id+'.'+ext}
if(el('historyClose'))el('historyClose').onclick=closeHistory
if(el('historyDialog'))el('historyDialog').onclose=()=>{if(!el('historyDialog').open){el('historyDetail').replaceChildren();historySelected=null}}
async function historyAction(button){
 if(!button||!state?.users)return
 const id=Number(button.closest('[data-broadcast]')?.dataset.broadcast??historySelected)
 const a=(state.archive??[]).find(a=>a.id===id)
 if(!a)return
 button.closest('details')?.removeAttribute('open')
 switch(button.dataset.historyAction){
 case 'view':openHistory(a);break
 case 'report':historyDownload(broadcastReport(a),historyFilename(a,'xlsx'));break
 case 'download':
  if(!a.recording)return
  // Cross-origin servers control Content-Disposition and CORS. Do not buffer large recordings.
  {const link=document.createElement('a');link.href=a.recording;link.download=historyFilename(a,'mp4');link.target='_blank';link.rel='noopener noreferrer';link.click()}
  break
 case 'delete':
  if(await verifyAction('Удалить «'+a.title+'» из истории вместе с отчётом?','Удалить')){
   await runAction(button,{action:'deleteBroadcast',broadcastId:a.id,version:state.version})
  }break
 }
}
async function historySubmit(e){
 if(e.target.id!=='recordingForm')return
 e.preventDefault()
 const id=historySelected,url=e.target.elements.recording.value.trim()
 if(await runAction(e.submitter,{action:'setRecording',broadcastId:id,url,version:state.version})){
  const a=state.archive.find(a=>a.id===id)
  if(a)openHistory(a)
 }
}
