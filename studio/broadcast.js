// Studio-only preparation. Source readiness is tied to the current video element and URL.
let lobbyTitleKey,sourceError=''
function renderLobby(s){
 const panel=el('lobbyPanel')
 panel.hidden=!s.users
 if(panel.hidden){lobbyTitleKey=null;return}
 const key=JSON.stringify([s.title,s.live,s.role])
 if(key!==lobbyTitleKey){
  lobbyTitleKey=key
  el('lobbyTitle').innerHTML='<div class="broadcastHeading"><h2>Зал ожидания</h2><span id="lobbyStatus" class="broadcastStatus"></span></div>'+
   (s.live?'<p class="broadcastLiveTitle">'+esc(s.title)+'</p>':
   '<form id="title"><label>Название трансляции<input name="title" maxlength="32" required value="'+esc(s.title)+'"></label><div class="row"><button type="submit">Сохранить название</button></div></form>')
 }
 const status=el('lobbyStatus')
 status.textContent=s.live?'В эфире':s.lobbyOpen?'Открыт':'Закрыт'
 status.dataset.active=String(s.live||s.lobbyOpen)
 renderCover(s)
 const actions=el('lobbyActions')
 actions.innerHTML=s.live?'':(s.lobbyOpen?btn('Закрыть зал ожидания','closeLobby',{},''):btn('Открыть зал ожидания','openLobby',{},'primary',!s.cover))+'<small id="lobbyHint" role="status"></small>'
 const form=el('title')
 const sync=()=>{
  if(s.live)return
  const input=form?.querySelector('[name=title]')
  const dirty=input&&input.value.trim()!==s.title
  const open=actions.querySelector('[data-action=openLobby]')
  if(open)open.disabled=!!dirty||!s.cover
  el('lobbyHint').textContent=dirty?'Сохраните название.':!s.lobbyOpen&&!s.cover?'Добавьте обложку, чтобы открыть зал ожидания.':''
 }
 if(form)form.oninput=sync
 sync()
}
function renderSource(s){
 const key=JSON.stringify([s.source,s.live,s.role])
 if(key!==screenKey){
  screenKey=key
  sourceError=''
  const oldVideo=el('player').querySelector('video')
  if(oldVideo)releaseMedia(oldVideo)
  const real=s.source&&s.source!=='https://demo.invalid/'
  el('player').innerHTML=!s.users?'':'<div class="broadcastHeading"><h2>Видеопоток</h2><span class="broadcastStatus" data-active="'+s.live+'">'+(s.live?'В эфире':'Не в эфире')+'</span></div>'+
   (!s.live?'<form id="source"><label>Источник · HLS или MP4<input type="url" name="url" value="'+esc(real?s.source:'')+'" placeholder="https://…/stream.m3u8"></label><div class="row"><button type="submit">Сохранить источник и проверить</button></div></form>':'')+
   '<div class="studioVideoPreview">'+(real?'<video controls playsinline muted referrerpolicy="no-referrer"></video>':'<div class="screen">'+(s.live?'Тестовый экран · без видеопотока':'Предпросмотр видеопотока')+'</div>')+(!s.live?'<span class="privatePreview">Только в студии</span>':'')+'</div>'+
   (!s.live?'<small id="sourceStatus" role="status"></small>':'')+
   '<div class="row streamActions">'+btn(s.live?'Завершить эфир':real?'Выйти в эфир':'Начать тестовый эфир','mode',{live:!s.live,test:!real,requireLobby:!s.live},s.live?'live':'primary',!s.live)+'</div><small id="modeHint" role="status"></small>'
  const video=el('player').querySelector('video')
  if(video){
   for(const event of ['loadeddata','canplay','emptied','error','playing']){
    video.addEventListener(event,()=>{
     if(el('player').querySelector('video')!==video)return
     if(event==='error')sourceError='Видеопоток недоступен. Проверьте адрес.'
     else if(['canplay','playing'].includes(event))sourceError=''
     syncSource(state)
    })
   }
  }
 }
 const form=el('source')
 if(form)form.oninput=()=>syncSource(state)
 syncSource(s)
}
function syncSource(s){
 if(!s?.users||s.live)return
 const player=el('player')
 const toggle=player.querySelector('[data-action="mode"]')
 const input=el('source')?.querySelector('[name=url]')
 const real=!!s.source&&s.source!=='https://demo.invalid/'
 const dirty=!!input&&input.value.trim()!==(real?s.source:'')
 const video=player.querySelector('video')
 const ready=!!video&&video._source===s.source&&video.readyState>=2&&!video.error&&!sourceError
 const status=el('sourceStatus')
 if(status){
  status.textContent=dirty?'Сохраните источник, чтобы проверить его.':!real?'Без ссылки доступен тестовый эфир.':sourceError|| (ready?'Поток доступен. Проверьте изображение и звук.':'Проверяем доступность потока…')
  status.dataset.ready=String(ready&&!dirty)
 }
 const hint=el('modeHint')
 if(hint)hint.textContent=!s.lobbyOpen?'Сначала откройте зал ожидания.':s.rounds?.at(-1)?.open?'Закройте тестовый квиз перед выходом в эфир.':dirty?'Сохраните источник перед запуском.':real&&!ready?'Дождитесь готовности видеопотока.':''
 if(toggle)toggle.disabled=!s.lobbyOpen||!!s.rounds?.at(-1)?.open||dirty||(real&&!ready)
}
