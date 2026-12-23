// Runs inside the viewer. Only the parent page talks to the studio API.
const post=b=>parent.postMessage({kind:'room-action',body:b},'*')
let room,roomKey,profileKey,lastFlight=0,mediaKey
function attachRoom(){
 document.documentElement.dataset.embedded='true'
 document.body.hidden=true
 document.title='WFMT Live'
 const themeToggle=$('#theme')
 themeToggle.onclick=()=>{setTheme(!dark);post({action:'brightness',dark})}
 $('header').hidden=true
 const video=document.createElement('video');video.id='roomVideo';video.hidden=true;video.playsInline=true;video.muted=true
 $('.player').prepend(video)
 const volume=document.createElement('input')
 Object.assign(volume,{id:'volume',type:'range',min:'0',max:'100',value:'0'})
 volume.setAttribute('aria-label','Громкость')
 $('#sound').after(volume)
 volume.oninput=()=>{
  const v=Number(volume.value)
  if(v>0)video.volume=v/100
  muted=video.muted=!v
  player()
 }
 const previewPlayer=player
 player=function(){
  if(!room)return
  if(!video.hidden){
   $('#play').innerHTML=icon(video.paused?'play':'pause')
   $('#play').title=video.paused?'Воспроизвести':'Пауза'
   $('#sound').innerHTML=icon(video.muted?'mute':'sound')
   $('#sound').title=video.muted?'Включить звук':'Выключить звук'
   return
  }
  previewPlayer()
  if(room.cover&&!room.live&&!room.ended&&(!room.source||room.source==='https://demo.invalid/')){$('#screen').textContent='';return}
  if(room.live&&(!room.source||room.source==='https://demo.invalid/'))$('#screen').textContent='Тестовый эфир · без видеопотока'
  else if(!room.source)$('#screen').textContent=room.ended?'Эфир завершён. Спасибо за участие!':room.lobbyOpen===false?'Зал ожидания ещё не открыт.':'Ожидаем начала эфира. Видео появится здесь автоматически.'
  else if(playing&&document.documentElement.dataset.skin!=='digest')$('#screen').textContent='WFMT Live · Тестовый экран'
 }
 $('#play').onclick=()=>{
  if(video.hidden){playing=!playing;player();return}
  if(!video._source&&room.source){loadMedia(video,room.source,true,notify);return}
  if(video.paused)video.play().catch(()=>notify('Не удалось воспроизвести видео'))
  else video.pause()
 }
 $('#sound').onclick=()=>{muted=video.muted=!video.muted;volume.value=muted?0:Math.round(video.volume*100);player()}
 video.onplay=video.onpause=player
 video.ontimeupdate=()=>{$('#timer').textContent=new Date(1000*video.currentTime).toISOString().slice(11,19)}
 video.onerror=()=>{if(video.hasAttribute('src'))notify('Видеопоток недоступен')}
 const feed=$('#feed')
 feed.setAttribute('role','log')
 feed.setAttribute('aria-label','Чат трансляции')
 const showNewest=()=>{feed.scrollTop=feed.scrollHeight}
 // Reopening the panel or showing a quiz changes the available log height.
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(showNewest).observe(feed)
 function setPosting(on){
  posting=on
  const button=$('#composer button')
  if(button)button.setAttribute('aria-busy',String(on))
  syncSendButton()
 }
 send=e=>{
  e.preventDefault()
  if(!logged||!draft.trim()||blocked()||posting)return
  setPosting(true);post({action:'chat',room:room.room,text:draft})
 }
 toggleEmoji=(i,j)=>{
  hidePicker()
  if(!logged)return auth()
  if(room.chat[i])post({action:'react',room:room.room,message:room.chat[i].id,emoji:j})
 }
 chips=i=>reactions.map(([symbol,label],j)=>{
  const m=room.chat[i],n=m?.counts[j]
  return n?'<button aria-pressed="'+m.mine[j]+'" class="'+(m.mine[j]?'picked':'')+'" onclick="toggleEmoji('+i+','+j+')" aria-label="'+label+' · '+n+'">'+symbol+' '+n+'</button>':''
 }).join('')
 window.addEventListener('message',e=>{
  if(e.source!==parent)return
  if(e.data?.kind==='exit-phone')return floatingChat.exit()
  if(e.data?.kind!=='room-state')return
  const {data:s,error,ack}=e.data
  if(error){
   if(ack.action==='answer'&&ack.round===roundId){phase='asking';renderDock()}
   if(ack.action==='chat')setPosting(false)
   notify(error);return
  }
  const lastMessage=room?.chat.at(-1)?.id
  const changed=profileKey!==s.profileKey||roomKey!==s.room
  const refresh=changed||JSON.stringify(room?.chat)!==JSON.stringify(s.chat)
  const changePause=paused!==!!s.chatPaused
  paused=!!s.chatPaused
  room=s;skew=s.now-Date.now()
  if(changed){
   endRound();draft='';posting=false;hidePicker();dismiss()
   profileKey=s.profileKey;roomKey=s.room;logged=s.role!=='guest'
   lastFlight=s.flights.at(-1)?.id||0
   $('#profile').textContent=''
   $('#toast').hidden=true
   renderChat()
  }
  if(changePause&&!changed)renderChat()
  if(dark!==s.dark)setTheme(s.dark)
  document.body.hidden=false
  document.documentElement.dataset.skin=s.theme
  $('h1').textContent=s.title||'WFMT Live'
  const count=$('.count'),total=s.online
  count.hidden=!s.live;count.innerHTML=icon('eye')+total.toLocaleString('ru-RU');count.setAttribute('aria-label','Сейчас смотрят · '+total)
  const cover=!s.live&&!s.ended&&(!s.source||s.source==='https://demo.invalid/')?s.cover||'':''
  const nextMedia=JSON.stringify([s.source,s.live,s.ended,s.lobbyOpen,s.theme,s.room,e.data.watching,cover])
  if(nextMedia!==mediaKey){
   mediaKey=nextMedia
   const real=s.source&&s.source!=='https://demo.invalid/'
   const playerNode=$('.player')
   if(cover||playerNode.dataset?.cover==='true'){
    playerNode.dataset.cover=String(!!cover)
    playerNode.style.backgroundImage=cover?'url("'+cover+'")':''
   }
   $('.badge').setAttribute('data-live',String(s.live));$('.badge').textContent=s.live?'LIVE':s.source?'Репетиция':s.ended?'Эфир завершён':s.lobbyOpen===false?'Скоро':'Ожидание'
   $('#screen').hidden=!!real;video.hidden=!real
   if(real&&e.data.watching){
    playing=false;loadMedia(video,s.source,true,notify)
   }else{
    if(video._source)releaseMedia(video)
    playing=!real&&!!s.source;sec=0;$('#timer').textContent='00:00:00'
   }
   $('#play').disabled=$('#sound').disabled=!s.source
   player()
  }
  if(refresh||changePause){
   const bottom=feed.scrollHeight-feed.clientHeight-feed.scrollTop<40
   messages.length=0;chosen.clear();hidePicker()
   s.chat.forEach((m,i)=>{
    messages.push([m.name,m.text,new Date(m.time).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'}),0])
    chosen.set(i,new Set(m.mine.flatMap((v,k)=>v?[k]:[])))
   })
   chat()
   if(!s.chat.length)feed.innerHTML='<div class="emptyChat">'+icon('chat')+'<b>Начните разговор</b><span>Здесь появятся сообщения зрителей</span></div>'
   document.querySelectorAll('.msg .avatar').forEach((node,i)=>{
    const src=s.chat[i]?.avatar
    if(!src)return
    const photo=document.createElement('img')
    const initial=node.textContent
    photo.onerror=()=>{node.textContent=initial}
    photo.alt='';photo.referrerPolicy='no-referrer';photo.src=src
    node.replaceChildren(photo)
   })
   if(bottom||changed||lastMessage!==s.chat.at(-1)?.id)showNewest()
  }
  if(ack?.action==='chat'){
   showNewest()
   setPosting(false)
   if(draft===ack.text){draft='';if($('#message'))$('#message').value=''}
   syncSendButton()
  }
  const incoming=s.flights.filter(f=>f.id>lastFlight)
  const spacing=Math.min(85,800/Math.max(1,incoming.length-1))
  incoming.forEach((f,i)=>{
   lastFlight=f.id
   if(e.data.watching)fly(reactions[f.emoji][0],Math.round(i*spacing))
  })
  const a=s.quiz
  if(!a){if(blocked()){endRound();notify('Приём ответов завершён')}}
  else if(a.answer!=null){
   if(phase==='sending'&&roundId===a.id)accepted()
   else if(blocked())endRound()
  }else if(a.id!==roundId){
   const n=['choice','text','number'].indexOf(a.type)
   questions[n]=a.title;optionsList.splice(0,optionsList.length,...a.options)
   scenario(String(n),a.endsAt,a.id)
  }
 })
 post({action:'ready'})
}
