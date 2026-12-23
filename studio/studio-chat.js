// Reuse the viewer's chat and quiz composer without loading another video.
const studioFrame=el('chatFrame')
let chatReady=false,chatLoaded=false,showLobby=true,chatMode=null
function clearStudioChat(){
 chatReady=chatLoaded=false
 chatMode=null
 showLobby=true
 studioFrame.removeAttribute('srcdoc')
}
function currentChat(){
 return !state.live&&showLobby&&state.lobby?'lobby':state.room
}
function renderStudioChat(){
 if(!state?.users){if(chatLoaded)clearStudioChat();return}
 if(screen!=='studio')return
 if(!chatLoaded){
  chatLoaded=true
  studioFrame.srcdoc=viewerHTML.replace('const connected=false','const connected=true')
   .replace('<html lang="ru"','<html lang="ru" data-chat-only="true"')
 }
 if(chatMode!==state.live){showLobby=true;chatMode=state.live}
 const lobby=currentChat()==='lobby'
 el('chatChannels').hidden=state.live
 el('lobbyTab').setAttribute('aria-pressed',String(lobby))
 el('teamTab').setAttribute('aria-pressed',String(!lobby))
 el('teamTab').textContent=!state.live&&state.quiz?'Команда · квиз':'Команда'
 el('studioChatTitle').textContent=state.live?'Чат эфира':'Чат'
 el('chatDescription').textContent=state.live?'Сообщения видят все участники эфира.':lobby?(state.ended?'Чат зрителей после завершения эфира.':state.lobbyOpen?'Сообщения видят зрители, ожидающие эфир.':'Зал ожидания ещё не открыт.'):'Только для администраторов.'
 const paused=lobby?state.lobby.chatPaused:state.chatPaused
 el('pauseRoom').setAttribute('aria-pressed',String(!!paused))
 el('pauseRoom').textContent=paused?'Возобновить чат':'Пауза чата'
 sendStudioChat()
}
function sendStudioChat(ack,error){
 if(!state?.users||!chatReady||screen!=='studio')return
 const room=currentChat(),lobby=room==='lobby'
 const channel=lobby?state.lobby:state
 const {role,profile,theme,title,live,online}=state
 const data={role,profile,theme,title,live,online,room,chat:channel.chat,chatPaused:channel.chatPaused,
  source:'',flights:[],quiz:lobby?null:state.quiz,winner:null,now:Date.now()+clockOffset,
  dark:skin.dataset.theme==='dark',profileKey:JSON.stringify([role,profile])}
 studioFrame.contentWindow.postMessage({kind:'room-state',data,ack,error,watching:false},'*')
}
el('lobbyTab').onclick=()=>{showLobby=true;renderStudioChat()}
el('teamTab').onclick=()=>{showLobby=false;renderStudioChat()}
el('pauseRoom').onclick=()=>{
 if(!state?.users)return
 const room=currentChat()
 const channel=room==='lobby'?state.lobby:state
 runAction(el('pauseRoom'),{action:'pauseChat',room,paused:!channel.chatPaused,version:state.version})
}
async function studioMessage(b){
 if(!state?.users)return
 if(b.action==='ready'){chatReady=true;sendStudioChat();return}
 if(screen!=='studio'||!['answer','chat','react'].includes(b.action))return
 const room=currentChat()
 if(b.action==='answer'?room==='lobby'||b.round!==state.quiz?.id:b.room!==room)return
 const ok=await update(b)
 if(state?.users&&currentChat()===room)sendStudioChat(b,ok?null:el('error').textContent||'Повторите отправку')
}
