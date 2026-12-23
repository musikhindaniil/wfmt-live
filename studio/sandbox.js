const game=createStudio('owner',themes),keyName='wfmt-sandbox-1'
// Demo links select a seeded profile only. Stored permissions still apply.
const demoProfile=typeof location==='undefined'?'':new URLSearchParams(location.search).get('demo')
let actor=['admin','editor'].includes(demoProfile)?1:demoProfile==='viewer'?2:0
const demo=document.getElementById('demo')
demo.removeAttribute('style');demo.hidden=false
demo.innerHTML='<small>Демо</small><label>Профиль <span class="selectWrap"><select id="actor">'+cast.map((u,i)=>'<option value="'+i+'">'+u.name+'</option>').join('')+'</select><!--CHEVRON--></span></label><button id="blank">Сбросить</button>'
document.getElementById('actor').value=String(actor)
let memory=seed()
function localStudio(b){
 try{memory=JSON.parse(localStorage.getItem(keyName))||memory}catch{}
 const u=cast[actor]
 memory.title??="Новогодний дайджест"
 if(b){
 memory=game.apply(memory,u,b)
 try{localStorage.setItem(keyName,JSON.stringify(memory))}catch{demo.querySelector('small').textContent='Локальная репетиция · сохранение недоступно'}
 }
 if(u&&!b){
 const persist=memory.live&&Date.now()-(memory.users.find(x=>x.id===u.id)?.seen||0)>=15000
 memory=game.apply(memory,u,{action:'presence'})
 if(persist)try{localStorage.setItem(keyName,JSON.stringify(memory))}catch{}
 }
 const v=game.view(memory,u?.id)
 const options=el('actor').options
 if(options)cast.forEach((person,i)=>{
  const label=person.name+' · '+roles[game.role(memory,person.id)]
  if(options[i].textContent!==label)options[i].textContent=label
 })
 v.firstName=u.fullName?.split(' ').at(-1)||u.name.split(' ')[0]
 v.fullName=u.fullName||u.name.split(' ').reverse().join(' ')
 v.title=memory.title||'Новогодний дайджест'
 return v
}
document.getElementById('actor').onchange=e=>{
 screen="room";closeComposer();el('draftStatus').textContent='';actor=Number(e.target.value);state=null;screenKey=null;el('panel').replaceChildren();el('error').textContent='';update()
}
document.getElementById('blank').onclick=async()=>{
 if(await verifyAction('Удалить только локальные тестовые раунды и настройки?')){
 try{localStorage.removeItem(keyName)}catch{}
 location.reload()
 }
}
addEventListener('storage',e=>{if(e.key===keyName){if(e.newValue===null)memory=seed();refreshRoom()}})
