// Selection stays local. Every moderator command includes the displayed round ID.
const blockCache=new WeakMap()
let lastEnded,quizDetail=false,parked=false,page='air',selection=null,answerFilter='all',answerQuery='',lastMode,displayedRound
const modeName=q=>q.live?'Эфир':'Репетиция'
const winnersOf=s=>s.rounds.flatMap(q=>q.history.map(w=>({q,w}))).sort((a,b)=>b.w.time-a.w.time)
function selectQuiz(kind,id){
 selection=kind?{kind,id}:null
 answerFilter='all';answerQuery=''
}
function switchPage(next){
 page=next
 renderWorkspace(state)
 tick()
}
el('airTab').onclick=()=>switchPage('air')
el('audienceTab').onclick=()=>switchPage('audience')
function quizList(){
 if(!state?.users)return
 quizDetail=false
 parked=!composer.hidden
 el('draftStatus').textContent=''
 switchPage('quiz')
 el('quizColumn').scrollIntoView?.({block:'start'})
}
el('backQuizzes').onclick=quizList
el('quizTab').onclick=quizList
el('winnerTab').onclick=()=>switchPage('winners')
el('winnerScope').onchange=el('winnerQuery').oninput=()=>renderWinners(state)
function workspaceAction(action,args){
 if(action==='showBroadcast'){
  switchPage('air')
  el('player').scrollIntoView({block:'start'})
  return true
 }
 if(!['selectRound','selectDraft','filterAnswers'].includes(action))return false
 if(action==='filterAnswers'){
  answerFilter=args.filter
  renderAnswers(displayedRound)
 }else{
  quizDetail=true
  parked=!composer.hidden
  el('draftStatus').textContent=''
  selectQuiz(args.round?'round':'draft',args.round??args.draftId)
  switchPage('quiz')
  const target=el('workspaceQuiz')
  if(target.getBoundingClientRect?.().top>280||target.getBoundingClientRect?.().top<65)target.scrollIntoView({block:'start'})
 }
 return true
}
function updateBlock(id,html){
 const node=el(id)
 if(blockCache.get(node)===html&&(node.innerHTML||!html))return
 node.innerHTML=html
 blockCache.set(node,html)
}
function isCurrent(s,q){
 return q.live===s.live&&s.rounds.indexOf(q)>s.rounds.findLastIndex(r=>r.archived)
}
function renderWorkspace(s){
 if(!s?.users){
  for(const id of ['panel','roundList','liveRound','winnerRows'])updateBlock(id,'')
  quizDetail=false;selectQuiz(null,null);page='air';displayedRound=null
  return
 }
 const last=s.rounds.at(-1),open=last?.open
 if(lastMode!==s.live||lastEnded!==s.ended){
  lastMode=s.live
  lastEnded=s.ended
  el('winnerScope').value=s.ended?'last':'current'
  el('winnerQuery').value=''
  if(selection?.kind!=='draft'){
   const previous=selection?.kind==='round'?s.rounds.find(r=>r.id===selection.id):last
   if(s.live&&!previous?.live&&previous?.draftId)selectQuiz('draft',previous.draftId)
   else selectQuiz(null,null)
  }
 }
 const draft=selection?.kind==='draft'?s.drafts.find(d=>d.id===selection.id):null
 const round=draft?null:(selection?.kind==='round'&&s.rounds.find(q=>q.id===selection.id))||(last?.archived&&s.drafts.length?null:last)
 const chosenDraft=draft||(!round?s.drafts[0]:null)
 displayedRound=round
 el('desk').dataset.page=page
 el('audience').hidden=page!=='audience'
 el('broadcast').hidden=page!=='air'
 el('quizColumn').hidden=page!=='quiz'
 el('allWinners').hidden=page!=='winners'
 for(const [id,key] of [['airTab','air'],['audienceTab','audience'],['quizTab','quiz'],['winnerTab','winners']])el(id).setAttribute('aria-pressed',String(page===key))
 updateBlock('quizMode',s.live?
  '<strong>В эфире · все зрители</strong><small>'+(open?'Идёт приём ответов. Следующий вопрос можно запустить после закрытия текущего.':'«Запустить для всех» покажет вопрос в чате зрителей после подтверждения.')+'</small>':
  '<strong>Репетиция · только для команды</strong><small>'+(open?'Закройте приём тестовых ответов перед выходом в эфир.':!s.source?'Сначала сохраните ссылку на видео во вкладке «Эфир».':'Во вкладке «Эфир» нажмите «Выйти в эфир». Затем вернитесь сюда и выберите «Запустить для всех».')+'</small>'+
  btn('К настройкам эфира','showBroadcast'))
 const shown=s.rounds.find(r=>r.announced&&isCurrent(s,r))
 updateBlock('liveRound',open?
  '<b id="clock" role="timer"></b>'+btn('№'+last.id+' · Ответов '+last.answers.length,'selectRound',{round:last.id})+btn('Закрыть приём ответов','stop',{round:last.id},'primary'):
  shown?btn('Объявлен победитель · '+esc(s.winner),'selectRound',{round:shown.id}):
  '')
 const rounds=s.rounds.slice().reverse()
 updateBlock('roundList',rounds.length?'<h3>История запусков · '+rounds.length+'</h3>'+rounds.map(q=>{
  const status=q.open?'Приём ответов':!isCurrent(s,q)?'Архив':q.answers.some(a=>a.eligible===null)?'На проверке':'Завершён'
  return '<article class="quizLine"><div><strong>'+esc(q.title)+'</strong><small>№'+q.id+' · '+modeName(q)+' · '+status+' · Ответов '+q.answers.length+' · Победителей '+q.history.length+'</small></div>'+
   btn(q.open?'Открыть квиз':'Результаты','selectRound',{round:q.id},q.open?'primary':'')+'</article>'
 }).join(''):'')
 el('library').hidden=quizDetail
 el('workspaceQuiz').hidden=!quizDetail
 const writing=!composer.hidden&&!parked
 el('newQuiz').hidden=writing
 el('newQuiz').textContent=parked?'Вернуться к редактированию':'+ Создать квиз'
 el('newQuiz').setAttribute('aria-expanded',String(writing))
 el('quizTools').hidden=!writing
 el('editorHeading').textContent=editing?'Изменить квиз':'Новый квиз'
 el('panel').hidden=writing
 if(chosenDraft){
  const d=chosenDraft,ref={draftId:d.id,revision:d.revision}
  updateBlock('panel','<section><small>Готов к запуску · '+quizTypes[d.type]+' · '+d.duration+' с</small><h2>'+esc(d.title)+'</h2>'+
   d.options.map((v,i)=>'<p class="optionPreview">'+(i+1)+'. '+esc(v)+(d.correct.includes(v)?' <span class="tag yes">Верный</span>':'')+'</p>').join('')+
   '<p><small>'+(open?'Дождитесь завершения текущего вопроса.':s.live?'Вопрос появится в чате у зрителей.':'Пробный запуск видит только команда. Квиз останется в списке.')+'</small></p><div class="row">'+
   btn(s.live?'Запустить для всех':'Пробный запуск','launchDraft',ref,'primary',!!open||editing?.id===d.id)+btn('Изменить','editDraft',ref,'',parked)+btn('Удалить','removeDraft',ref,'',editing?.id===d.id)+'</div></section>')
 }else if(round)renderRound(s,round)
 else updateBlock('panel','<section><h2>Первый квиз</h2><p>Создайте вопросы заранее и запускайте их по одному. После каждого раунда здесь появятся ответы и победители.</p></section>')
 renderWinners(s)
}
function renderRound(s,q){
 const won=new Set(q.history.map(w=>w.id))
 const pool=q.answers.filter(a=>a.eligible&&!won.has(a.id))
 const active=isCurrent(s,q),waiting=q.answers.filter(a=>a.eligible===null).length
 const key=String(q.id),count=el('drawCount')
 const amount=count?.dataset.round===key?Math.max(1,Math.min(pool.length,Number(count.value)||1)):1
 const title='<small>№'+q.id+' · '+modeName(q)+' · '+(q.open?'Приём ответов':active?'Завершён':'Архив')+'</small><h2>'+esc(q.title)+'</h2>'
 const draw=active&&!q.open&&pool.length?'<div class="row drawTools"><label>Победителей <input type="number" required id="drawCount" data-round="'+key+'" value="'+amount+'" min="1" max="'+pool.length+'"></label>'+
 btn(q.history.length?'Выбрать ещё':'Случайный розыгрыш','draw',{round:q.id},'primary')+'</div>':''
 const hint=q.open?(q.live?'Ответы появятся здесь. Таймер закроет приём автоматически.':'Ответьте в чате «Команда». Зрители не видят пробный квиз.'):!active?'Раунд из прошедшего эфира доступен для просмотра.':
  waiting?'Проверьте ответы перед розыгрышем. Участвуют только зачтённые ответы.':!q.answers.length?'Никто не ответил.':!pool.length?'Нет участников для розыгрыша.':'Каждый участник может выиграть один раз в этом раунде.'
 updateBlock('panel','<section data-round="'+key+'"><div id="quizInfo"></div><div id="prizes"></div>'+
 '<div class="row answersTitle"><h3>Участники</h3><input type="search" id="answerQuery" placeholder="Имя или ответ" aria-label="Поиск по участникам" ></div>'+
 '<div id="answerFilters" class="row"></div><div id="answerRows"></div></section>')
 updateBlock('quizInfo',title+'<div class="stats"><span>Ответов '+q.answers.length+'</span><span>В розыгрыше '+pool.length+'</span><span>Победителей '+q.history.length+'</span></div>'+
 (q.correct?.length?'<p>Верный ответ · '+q.correct.map(esc).join(', ')+'</p>':'')+'<small>'+hint+'</small>'+draw)
 updateBlock('prizes',q.history.length?'<h3>Победители</h3><small>'+(q.live?'Показывайте имена зрителям по одному кнопкой «Объявить зрителям».':'Результаты репетиции доступны только команде.')+'</small>'+q.history.map(w=>prizeRow(s,q,w,false)).join(''):'')
 if(el('answerQuery').value!==answerQuery)el('answerQuery').value=answerQuery
 el('answerQuery').oninput=e=>{answerQuery=e.target.value;renderAnswers(displayedRound)}
 renderAnswers(q)
}
function renderAnswers(q){
 const won=new Set(q.history.map(w=>w.id))
 const group=a=>won.has(a.id)?'won':a.eligible===null?'pending':a.eligible?'pool':'out'
 const filters={all:'Все',pending:'На проверке',pool:'Зачтены',out:'Отклонены',won:'Победители'}
 const entries=q.answers.filter(a=>(answerFilter==='all'||group(a)===answerFilter)&&(a.name+' '+a.value).toLowerCase().includes(answerQuery.trim().toLowerCase()))
 updateBlock('answerFilters',Object.entries(filters).map(([key,label])=>'<button data-action="filterAnswers" data-args="'+esc(JSON.stringify({filter:key}))+'" aria-pressed="'+(key===answerFilter)+'">'+label+' · '+(key==='all'?q.answers.length:q.answers.filter(a=>group(a)===key).length)+'</button>').join(''))
 updateBlock('answerRows',entries.map(a=>{
  const ref={round:q.id,target:a.id},status=group(a)
  const buttons=!q.open&&isCurrent(state,q)&&status!=='won'?
   btn(a.eligible?'Исключить':'Засчитать','mark',{...ref,eligible:!a.eligible})+(a.eligible?btn('Выбрать победителем','pick',ref):a.eligible===null?btn('Отклонить','mark',{...ref,eligible:false}):''):''
  return '<article><div class="row">'+portrait(a)+'<b>'+esc(a.name)+'</b><span class="tag '+(status==='out'?'no':a.eligible?'yes':'')+'">'+({won:'Победитель',pending:'На проверке',pool:'Зачтён',out:'Отклонён'})[status]+'</span></div><p>'+esc(a.value)+'</p><div class="row">'+buttons+'</div></article>'
 }).join('')||'<p><small>'+(q.answers.length?'Нет совпадений':'Пока нет ответов')+'</small></p>')
}
function prizeRow(s,q,w,summary){
 const showing=q.announced&&(q.announcedId??q.history.at(-1).id)===w.id
 const action=isCurrent(s,q)?btn(showing?'Скрыть имя':q.live?'Объявить зрителям':'Показать в студии','announce',{round:q.id,target:w.id,show:!showing},showing?'primary':'',!!s.rounds.at(-1)?.open):''
 return '<article class="row prize"><div><b>'+esc(w.name)+'</b><br><small>'+(summary?'№'+q.id+' · '+esc(q.title)+' · '+modeName(q)+' · ':'')+(w.method==='pick'?'Вручную':'Случайно')+' · '+new Date(w.time).toLocaleString('ru')+'</small></div>'+action+(summary?btn('К ответам','selectRound',{round:q.id}):'')+'</article>'
}
function renderWinners(s){
 const mode=el('winnerScope').value,term=el('winnerQuery').value.trim().toLowerCase()
 const list=winnersOf(s).filter(({q,w})=>(mode==='current'?isCurrent(s,q):mode==='last'?q.live&&q.session===s.session:mode==='all'||q.live===(mode==='live'))&&(q.title+' '+w.name).toLowerCase().includes(term))
 updateBlock('winnerRows','<p><small>Побед · '+list.length+'　 Участников · '+new Set(list.map(x=>x.w.id)).size+'</small></p>'+ (list.map(({q,w})=>prizeRow(s,q,w,true)).join('')||'<p>Нет победителей по выбранным условиям.</p>'))
}
