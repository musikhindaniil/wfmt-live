const skin=document.documentElement
let preferred='dark'
try{preferred=localStorage.getItem('wfmt-studio-mode')||preferred}catch{}
skin.dataset.theme=preferred
/*STUDIO_BEGIN*/
function setSkin(s){
 skin.dataset.skin=s.theme
 const box=el('appearance')
 box.hidden=!s.users
 if(!s.users){box.replaceChildren();el('look').close();return}
 if(box.dataset.selected===s.theme&&box.children.length)return
 box.dataset.selected=s.theme
 box.innerHTML='<h2>Оформление эфира</h2><div class="choices">'+themes.map(t=>'<button type="button" aria-pressed="'+(t.id===s.theme)+'" data-style="'+t.id+'"><span style="background:'+esc(t.swatch)+'">'+(t.id==='digest'?'✦　 ˚　✧':'Aa')+'</span>'+esc(t.name)+(t.id===s.theme?' ✓':'')+'</button>').join('')+'</div><p><small>Выберите тему, чтобы посмотреть её перед применением.</small></p>'
 for(const button of box.querySelectorAll('button'))button.onclick=()=>openLook(button.dataset.style)
}
let candidate,openingVersion
function openLook(id){
 if(!state.users)return
 candidate=id;openingVersion=state.version
 const t=themes.find(t=>t.id===id)
 el('lookTitle').textContent=t.name
 el('useStyle').disabled=id===state.theme
 el('useStyle').textContent=id===state.theme?'Уже применяется':typeof localStudio==='function'?'Применить в демо':'Применить для всех'
 el('previewStyle').value=id
 if(!el('look').open)el('look').showModal()
 el('sample').srcdoc=viewerHTML.replace('/*START_TEST*/',el('withQuiz').checked?"scenario('0')":"").replace('data-skin="standard"','data-skin="'+id+'"')
}
function enablePreview(){
 el('previewStyle').innerHTML=themes.map(t=>'<option value="'+t.id+'">'+esc(t.name)+'</option>').join('')
 el('withQuiz').onchange=()=>openLook(candidate)
 el('previewStyle').onchange=e=>openLook(e.target.value)
 el('dismissLook').onclick=()=>el('look').close()
 el('look').onclose=()=>el('sample').removeAttribute('srcdoc')
 el('useStyle').onclick=async()=>{
  if(!state.users||el('useStyle').disabled)return
  const ok=await runAction(el('useStyle'),{action:'theme',theme:candidate,version:openingVersion})
  if(ok)el('look').close()
  else if(state)openLook(candidate)
 }
}
/*STUDIO_END*/
function toggleLight(){
 skin.dataset.theme=skin.dataset.theme==='dark'?'light':'dark'
 try{localStorage.setItem('wfmt-studio-mode',skin.dataset.theme)}catch{}
 render(state)
}
/*STUDIO_BEGIN*/
enablePreview()
/*STUDIO_END*/
