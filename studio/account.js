const account=el('account'),profileButton=el('profileButton'),profileMenu=el('profileMenu')
let accountKey='',peopleKey='',signedOut=false,stream=null,onlineStream=false,pendingRefresh=false
function menu(open){
 profileMenu.hidden=!open
 profileButton.setAttribute('aria-expanded',String(open))
}
profileButton.onclick=()=>menu(profileMenu.hidden)
document.addEventListener('pointerdown',e=>{if(!account.contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!profileMenu.hidden){menu(false);profileButton.focus()}
})
document.addEventListener('focusin',e=>{if(!account.contains(e.target))menu(false)})
window.addEventListener('blur',()=>{if(document.activeElement===frame)menu(false)})
el('lightSwitch').onclick=toggleLight
function renderAccount(s){
 signedOut=false
 el('loginScreen').hidden=true
 el('siteNav').hidden=false
 const key=JSON.stringify([s.firstName,s.fullName,s.profile,s.avatar,s.role])
 const dark=skin.dataset.theme==='dark'
 el('lightSwitch').title=dark?'Включить светлую тему':'Включить тёмную тему'
 el('lightSwitch').setAttribute('aria-label',el('lightSwitch').title)
 if(accountKey===key)return
 menu(false)
 accountKey=key
 el('fullName').textContent=s.fullName||s.profile
 el('myRole').textContent=roles[s.role]
 el('profileInitial').textContent=Array.from((s.firstName||s.profile||'').trim())[0]?.toLocaleUpperCase('ru')||''
 const image=el('userPhoto')
 image.hidden=!s.avatar
 image.onerror=()=>{image.hidden=true}
 if(s.avatar)image.src=s.avatar
 else image.removeAttribute('src')
 profileButton.title='Мой профиль'
}
function signInOnly(enabled){
 signedOut=true
 stream?.close();stream=null;onlineStream=false
 menu(false)
 if(state){
  state=null;accountKey=peopleKey='';screenKey=null;screen='room'
  ready=roomLoaded=false
  frame.removeAttribute('srcdoc')
  for(const id of ['fullName','myRole','profileInitial'])el(id).replaceChildren()
  /*STUDIO_BEGIN*/
  clearStudioChat()
  const media=el('player').querySelector('video')
  if(media)releaseMedia(media)
  for(const id of ['panel','roundList','winnerRows','liveRound','people','player','draftList','roleStatus'])el(id).replaceChildren()
  el('winnerQuery').value=''
  resetAudience()
  if(el('historyRows')){el('historyRows').replaceChildren();closeHistory()}
  renderCover(null)
  closeComposer();el('look').close();el('verify').close()
  /*STUDIO_END*/
  el('userPhoto').removeAttribute('src')
 }
 /*STUDIO_BEGIN*/
 el('desk').hidden=true
 /*STUDIO_END*/
 frame.hidden=el('siteNav').hidden=true
 document.body.classList.toggle('watching',false)
 document.body.classList.toggle('immersive',false)
 el('loginScreen').hidden=false
 el('loginLink').hidden=!enabled
 el('loginHint').textContent=enabled?'Войдите с корпоративным аккаунтом, чтобы подключиться к трансляции.':'Вход через Lark пока не настроен. Обратитесь к организатору.'
}
/*STUDIO_BEGIN*/
const personControls=['personQuery','presenceFilter','roleFilter','peopleOrder']
const pageSize=25
let peoplePage=0
function resetAudience(){
 for(const id of personControls)el(id).value=''
 peoplePage=0
 peopleKey=''
}
function changePeoplePage(n){
 peoplePage=n
 renderPeople(state)
}
el('personQuery').oninput=()=>changePeoplePage(0)
for(const id of personControls.slice(1))el(id).onchange=()=>changePeoplePage(0)
el('resetPeople').onclick=()=>{resetAudience();renderPeople(state)}
el('prevPeople').onclick=()=>changePeoplePage(peoplePage-1)
el('nextPeople').onclick=()=>changePeoplePage(peoplePage+1)
const normalizeName=value=>value.trim().toLocaleLowerCase('ru').replaceAll('ё','е')
function renderPeople(s){
 const list=el('people')
 if(!s?.users){
  resetAudience()
  list.replaceChildren()
  for(const id of ['roleStatus','peopleRange','audienceTotal'])el(id).textContent=''
  return
 }
 const controls=personControls.map(id=>el(id).value)
 const key=JSON.stringify([s.role,controls,peoplePage,s.users.map(u=>[u.id,u.name,u.avatar,u.role,u.roleLocked,u.online])])
 if(key===peopleKey)return
 peopleKey=key
 const [term,presence,role,order]=controls
 const words=normalizeName(term).split(/\s+/)
 const rank={admin:0,member:1}
 const matching=s.users.filter(u=>(!presence||u.online===(presence==='online'))&&(!role||u.role===role)&&words.every(word=>normalizeName(u.name).includes(word)))
 matching.sort((a,b)=>{
  const priority=order==='role'?rank[a.role]-rank[b.role]:!order?Number(b.online)-Number(a.online):0
  return priority||a.name.localeCompare(b.name,'ru',{numeric:true})*(order==='desc'?-1:1)
 })
 peoplePage=Math.max(0,Math.min(peoplePage,Math.ceil(matching.length/pageSize)-1))
 const start=peoplePage*pageSize
 el('audienceTotal').textContent='В сети '+s.users.filter(u=>u.online).length+' · Всего '+s.users.length
 el('peopleRange').textContent=matching.length?(start+1)+'–'+Math.min(start+pageSize,matching.length)+' из '+matching.length:'Нет совпадений'
 el('prevPeople').disabled=!peoplePage
 el('nextPeople').disabled=start+pageSize>=matching.length
 for(const id of ['prevPeople','nextPeople'])el(id).hidden=matching.length<=pageSize
 el('resetPeople').disabled=!controls.some(Boolean)
 const admin=s.role==='admin'
 const rows=matching.slice(start,start+pageSize).map(u=>{
  const select=admin&&!u.roleLocked?
   '<span class="selectWrap"><select aria-label="Роль · '+esc(u.name)+'" data-user="'+esc(u.id)+'">'+
    ['member','admin'].map(r=>'<option value="'+r+'" '+(r===u.role?'selected':'')+'>'+roles[r]+'</option>').join('')+'</select><!--CHEVRON--></span>':
   '<small>'+roles[u.role]+'</small>'
  return '<article class="row">'+portrait(u)+'<strong>'+esc(u.name)+'<br><small>'+(u.online?'● В сети':'Не в сети')+'</small></strong>'+select+'</article>'
 })
 list.innerHTML=rows.join('')||'<p>Попробуйте другое имя или сбросьте фильтры.</p>'
}
el('people').onchange=async e=>{
 const input=e.target,target=input.dataset.user
 const user=state?.users?.find(u=>u.id===target)
 if(!user||state.role!=='admin'||user.roleLocked||user.role===input.value)return
 const role=input.value
 input.disabled=true
 const status=el('roleStatus')
 status.textContent='Сохраняем роль…'
 const ok=await update({action:'role',target,role,version:state.version})
 if(!ok){await update();if(state){peopleKey='';renderPeople(state)}}
 if(state?.role==='admin')status.textContent=ok?user.name+' · '+roles[role]:'Роль не изменена. '+el('error').textContent
}
/*STUDIO_END*/
function refreshRoom(){
 if(signedOut)return
 if(working){pendingRefresh=true;return}
 update()
}
function connectLive(){
 if(stream||typeof EventSource==='undefined'||typeof localStudio==='function'||signedOut)return
 const channel=stream=new EventSource('/api/events')
 let scheduled=false
 channel.onmessage=()=>{
  if(channel!==stream)return
  onlineStream=true
  if(scheduled)return
  scheduled=true
  setTimeout(()=>{scheduled=false;if(stream===channel)refreshRoom()},65)
 }
 channel.onerror=()=>{
  if(stream!==channel)return
  onlineStream=false
  if(channel.readyState===2){channel.close();stream=null}
  refreshRoom()
 }
}
