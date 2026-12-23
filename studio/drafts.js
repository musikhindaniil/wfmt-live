// The composer stays mounted while polling updates answers and round controls.
const composer=el('composer'), quizDialog=el('quizTools'), draftList=el('draftList')
composer.onchange=e=>{if(e.target.name==='correct'&&e.target.checked)clearCorrectError()}
const quizTypes={choice:'Выбор варианта',number:'Число',text:'Текст'}
let editing=null,copying=false
function closeComposer(){
 if(quizDialog.open)quizDialog.close()
 quizDialog.hidden=true
 el('quizError').textContent=''
 clearCorrectError()
 composer.hidden=true
 composer.reset()
 el('opts').replaceChildren()
 editing=null
 copying=false
 el('newQuiz').hidden=false
 el('newQuiz').setAttribute('aria-expanded','false')
}
function openComposer(draft=null,copy=false){
 if(!state?.drafts||!composer.hidden)return
 editing=copy?null:draft
 copying=copy
 el('newQuiz').setAttribute('aria-expanded','true')
 composer.hidden=false
 quizDialog.hidden=false
 el('quizError').textContent=''
 el('error').textContent=''
 el('draftStatus').textContent=''
 el('question').value=draft?.title||''
 el('duration').value=draft?.duration??60
 el('type').value=draft?.type||'choice'
 el('referenceAnswer').value=draft?.type!=='choice'?(draft?.correct?.[0]||''):''
 buildChoices(Math.max(2,draft?.options.length||0))
 if(draft)draft.options.forEach((v,i)=>{
   const row=el('opts').children[i]
   row.querySelector('[name=opt]').value=v
   row.querySelector('[name=correct]').checked=draft.correct.includes(v)
 })
 renderDrafts(state);renderWorkspace(state)
 quizDialog.showModal()
 el('question').focus()
}
function renderDrafts(s){
 if(!s.drafts){
  closeComposer()
  updateBlock('draftList','')
  el('draftStatus').textContent=''
  return
 }
 const open=!!s.rounds.at(-1)?.open
 const status=el('draftStatus')
 if(!open && status.dataset.launch==='yes'){
  status.textContent=''
  delete status.dataset.launch
 }
 el('quizHint').textContent=open?'Идёт приём ответов. Можно сохранить следующие вопросы. Для запуска закройте текущий раунд.':
   s.live?'Сохраните вопросы заранее. Нажмите «Запустить» у нужного квиза, когда придёт время.':'Подготовьте квизы для эфира. Пробный запуск виден только в студии и сохраняет квиз в списке.'
 el('startNow').hidden=open||!!editing||copying
 el('saveQuiz').textContent=editing?'Сохранить изменения':copying?'Сохранить как новый квиз':'Сохранить квиз'
 el('saveQuiz').className='primary'
 el('startNow').className=''
 el('startNow').textContent='Запустить'
 const items=s.drafts.map(d=>{
  const ref={draftId:d.id,revision:d.revision}
  return '<article class="quizLine"><div><strong>'+esc(d.title)+'</strong><small>'+quizTypes[d.type]+' · '+d.duration+' с</small></div><div class="row">'+
   quizIconButton('eye','Просмотр','selectDraft',{draftId:d.id})+quizIconButton('edit','Изменить','editDraft',ref,!composer.hidden)+
   btn('Запустить','launchDraft',ref,'primary',open||editing?.id===d.id)+'</div></article>'
 })
 const html=items.length?'<h3>Новые · '+items.length+'</h3>'+items.join(''):''
 el('firstQuiz').hidden=!!items.length||!!s.rounds.length
 updateBlock('draftList',html)
 draftList.hidden=!items.length
}
el('newQuiz').onclick=()=>openComposer()
function cancelComposer(){
 closeComposer()
 if(state){renderDrafts(state);renderWorkspace(state)}
}
el('cancelQuiz').onclick=el('closeQuiz').onclick=cancelComposer
quizDialog.oncancel=e=>{e.preventDefault();cancelComposer()}
function draftAction(action,args){
 if(action==='editRound'){
  const round=state.rounds.find(q=>q.id===args.round)
  if(round){const draft=state.drafts.find(d=>d.id===round.draftId);openComposer(draft||round,!draft)}
  return true
 }
 if(action==='editDraft'){
  const draft=state.drafts.find(d=>d.id===args.draftId)
  if(draft)openComposer(draft)
  return true
 }
 return false
}
function afterQuizAction(b,s){
 if(b.action==='saveDraft'&&!b.rehearse)selectQuiz('draft',b.draftId??s.drafts.at(-1).id)
 if(['start','launchDraft'].includes(b.action)||b.rehearse)selectQuiz('round',s.rounds.at(-1).id)
 if(['removeDraft','removeRound'].includes(b.action)){selectQuiz(null,null);quizDetail=false}
 if(['start','launchDraft'].includes(b.action)||b.rehearse){
  quizDetail=true
  if(!s.live&&(b.rehearse||b.action==='launchDraft'))showLobby=false
 }
 if(b.action==='mode')quizDetail=false

 if(['saveDraft','start'].includes(b.action))closeComposer()
 if(['mark','pick','draw'].includes(b.action)){
  const q=s.rounds.find(r=>r.id===b.round),a=q?.answers.find(a=>a.id===b.target)
  answerFeedback={round:b.round,text:b.action==='draw'?'Победители выбраны':(a?.name||'Участник')+' · '+(b.action==='pick'?'Победитель выбран':b.eligible?'Ответ засчитан':'Ответ отклонён')}
 }
 const feedback={saveDraft:'Квиз сохранён. Его можно запустить сейчас или позже.',removeDraft:'Квиз удалён',removeRound:'Квиз удалён',start:'',launchDraft:'',stop:'Приём ответов закрыт'}
 el('draftStatus').dataset.launch=b.rehearse||['start','launchDraft'].includes(b.action)?'yes':'no'
 el('draftStatus').textContent=b.rehearse?'':feedback[b.action]||''
}
