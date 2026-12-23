let clockOffset=0,screen='room',ready=false,roomLoaded=false
const frame=el('roomFrame')
/*STUDIO_BEGIN*/
function navigate(to){
 screen=state?.users&&to==='studio'?'studio':'room'
 const watching=screen==='room'
 el('desk').hidden=watching
 frame.hidden=!watching
 el('navStudio').hidden=!state?.users||!watching
 el('navViewer').hidden=watching
 el('studioLabel').hidden=watching
 const mode=el('studioMode');mode.hidden=watching;mode.dataset.live=String(!!state?.live);mode.textContent=state?.live?(!state.source||state.source==='https://demo.invalid/'?'Тестовый эфир':'В эфире'):state?.lobbyOpen?'Зал ожидания открыт':'Не в эфире'
 el('demo').hidden=typeof localStudio!=='function'
 document.body.classList.toggle('watching',watching)
 const preview=el('player').querySelector('video')
 if(preview&&watching&&preview._source)releaseMedia(preview)
 if(preview&&!watching&&state.source)loadMedia(preview,state.source,false,msg=>{sourceError=msg;syncSource(state)})
 if(!watching)syncSource(state)
 if(watching){
  if(!roomLoaded){
   roomLoaded=true
   frame.srcdoc=viewerHTML.replace('const connected=false','const connected=true')
  }
 }
 renderStudioChat()
 syncRoom()
}
/*STUDIO_END*/
function syncRoom(ack,error){
 if(!ready||!state)return
 const {users,rounds,drafts,version,session,lobby,archive,...data}=state
 if(!data.live){data.source='';if(!data.lobbyOpen)data.cover=''}
 data.now=Date.now()+clockOffset
 data.dark=skin.dataset.theme==='dark'
 data.profileKey=typeof localStudio==='function'?actor:JSON.stringify([state.role,state.profile,state.avatar])
 frame.contentWindow.postMessage({kind:'room-state',data,ack,error,watching:screen==='room'},'*')
}
// Fullscreen on the host keeps touch coordinates inside the rotated iframe.
let phoneSession=null
function endPhone(){
 const session=phoneSession
 if(!session)return
 phoneSession=null
 document.body.classList.toggle('phonePlayer',false)
 if(session.locked)window.screen.orientation.unlock()
 if(document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{})
}
async function startPhone(){
 const session=phoneSession={locked:false}
 document.body.classList.toggle('phonePlayer',true)
 if(!document.fullscreenEnabled)return
 try{
  await document.documentElement.requestFullscreen()
  if(phoneSession!==session||!document.fullscreenElement)return
  const orientation=window.screen?.orientation
  if(!orientation?.lock)return
  await orientation.lock('landscape')
  if(phoneSession===session)session.locked=true
  else if(!phoneSession)orientation.unlock()
 }catch{} // Portrait CSS handles embedded browsers and unavailable orientation lock.
}
document.addEventListener('fullscreenchange',()=>{
 if(phoneSession&&!document.fullscreenElement){
  endPhone()
  document.body.classList.toggle('immersive',false)
  frame.contentWindow.postMessage({kind:'exit-phone'},'*')
 }
})
window.addEventListener('message',async e=>{
 if(e.data?.kind!=='room-action'||!state||!e.data.body)return
 const b=e.data.body
 /*STUDIO_BEGIN*/
 if(chatLoaded&&e.source===studioFrame.contentWindow)return studioMessage(b)
 /*STUDIO_END*/
 if(e.source!==frame.contentWindow)return
 if(b.action==='expanded'){
  const expanded=screen==='room'&&b.on===true
  document.body.classList.toggle('immersive',expanded)
  if(!expanded)endPhone()
  else if(b.phone&&!phoneSession)startPhone()
  return
 }
 if(b.action==='brightness'){if(b.dark!==(skin.dataset.theme==='dark'))toggleLight();return}
 if(b.action==='ready'){ready=true;syncRoom();return}
 if(!['answer','chat','react','emoji'].includes(b.action))return
 const ok=await update(b)
 syncRoom(b,ok?null:el('error').textContent||'Повторите отправку')
})
function tick(){
 const q=state?.rounds?.at(-1)
 const deadline=q?.open?q.endsAt:state?.quiz?.endsAt
 if(deadline==null)return
 const seconds=Math.max(0,Math.ceil((deadline-Date.now()-clockOffset)/1000))
 const clock=el('clock')
 if(clock)clock.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
 if(seconds===0&&!working)update()
}
setInterval(tick,250)
