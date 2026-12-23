// Exercise the generated demo, including click/submit handlers, with a small DOM fixture.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const html=fs.readFileSync(__dirname+'/../studio-demo.html','utf8')
const code=html.split('<script>')[1].split('</script>')[0]
const events={},saved=new Map()
function run(script=code,context={}){
 const nodes={}
 function el(id){
  if(id==="answer"&&!nodes.panel?.innerHTML.includes('id="answer"'))return null
  return nodes[id]??={id,dataset:{},children:[],value:'',innerHTML:'',hidden:['composer','quizTools'].includes(id),
   querySelector(){return null},querySelectorAll(){return []},replaceChildren(){this.children=[]},reset(){},setAttribute(){},removeAttribute(){},close(){this.open=false},showModal:id==='quizTools'?function(){this.open=true}:undefined,focus(){},
   insertAdjacentHTML(){const fields={};this.children.push({querySelector:key=>fields[key]??={}})}
  }
 }
 const document={body:{classList:{toggle(){}}},documentElement:el('html'),getElementById:el,activeElement:null,addEventListener:(k,f)=>events[k]=f}
 class FormData extends Map{
  constructor(){super([['title',el('question').value],['type',el('type').value]])}
  getAll(){return []}
 }
 vm.runInNewContext(script,{document,FormData,structuredClone,console,window:{addEventListener:(k,f)=>events[k]=f},setInterval(){},confirm:()=>true,addEventListener:(k,f)=>events[k]=f,
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},...context})
 return el
}
const tick=()=>new Promise(done=>setImmediate(done))
async function test(){
 let el=run()
 await tick()
 const compose=async(title,submitter)=>{
  assert.equal(el('newQuiz').hidden,false)
  el('newQuiz').onclick()
  assert.equal(el('composer').hidden,false)
  assert.equal(el('quizTools').open,true)
  assert.equal(el('library').hidden,false)
  el('question').value=title;el('type').value='text'
  if(submitter==='saveQuiz')assert.equal(el('startNow').hidden,true)
  events.submit({target:el('composer'),submitter:el(submitter),preventDefault(){}})
  await tick()
  assert.equal(el('error').textContent,'')
  assert.equal(el('composer').hidden,true)
  assert.equal(el('quizTools').open,false)
  assert.equal(el('newQuiz').hidden,false)
 }
 const act=async(action,args={})=>{
  const button={dataset:{action,args:JSON.stringify(args)},closest:()=>null}
  events.click({target:{closest:()=>button}})
  await tick()
  assert.equal(el('error').textContent,'')
 }
 el('quizTab').onclick()
 assert.equal(el('library').hidden,false)
 assert.equal(el('workspaceQuiz').hidden,true)
 el('newQuiz').onclick()
 el('question').value='Не сохранять'
 let canceled=false
 el('quizTools').oncancel({preventDefault(){canceled=true}})
 assert.equal(canceled,true)
 assert.equal(el('quizTools').open,false)
 assert.equal(el('library').hidden,false)
 // Missing correct choice is rejected in the dialog, before any save or launch.
 el('newQuiz').onclick()
 el('question').value='Без правильного ответа'
 el('type').value='choice'
 const before=saved.get('wfmt-sandbox-1')
 await events.submit({target:el('composer'),submitter:el('saveQuiz'),preventDefault(){}})
 assert.equal(el('correctError').textContent,'Выберите правильный ответ')
 assert.equal(el('correctError').hidden,false)
 assert.equal(el('quizTools').open,true)
 assert.equal(saved.get('wfmt-sandbox-1'),before)
 el('closeQuiz').onclick()
 await compose('Вопрос 1','startNow')
 assert.equal(el('workspaceQuiz').hidden,false)
 el('backQuizzes').onclick()
 assert.equal(el('library').hidden,false)
 assert.match(el('roundList').innerHTML,/Открыть квиз/)
 assert.match(el('draftList').innerHTML,/Изменить/)
 assert.equal(el('draftStatus').dataset.launch,'yes')
 assert.match(el('draftList').innerHTML,/Вопрос 1/)
 await compose('Вопрос 2','saveQuiz')
 await compose('Вопрос 3','saveQuiz')
 assert.equal(el('library').hidden,false)
 const savedDraft=JSON.parse(saved.get('wfmt-sandbox-1')).drafts.at(-1)
 await act('editDraft',{draftId:savedDraft.id,revision:savedDraft.revision})
 assert.equal(el('quizTools').open,true)
 assert.equal(el('question').value,'Вопрос 3')
 assert.equal(el('startNow').hidden,true)
 el('closeQuiz').onclick()
 assert.equal(el('quizTools').open,false)
 assert.equal(el('library').hidden,false)
 assert.match(el('draftList').innerHTML,/Новые · 3/)
 assert.match(el('panel').innerHTML,/data-action="launchDraft"[^>]*disabled/)
 el=run()
 await tick()
 assert.match(el('quizInfo').innerHTML,/Вопрос 1/)
 await act('stop')
 const [,d]=JSON.parse(saved.get('wfmt-sandbox-1')).drafts
 await act('selectDraft',{draftId:d.id})
 assert.match(el('panel').innerHTML,/data-action="launchDraft"/)
 assert.doesNotMatch(el('panel').innerHTML,/data-action="launchDraft"[^>]*disabled/)
 await act('launchDraft',{draftId:d.id,revision:d.revision})
 assert.match(el('quizInfo').innerHTML,/Вопрос 2/)
 await act('editRound',{round:2})
 assert.equal(el('quizTools').open,true)
 assert.equal(el('question').value,'Вопрос 2')
 el('cancelQuiz').onclick()
 assert.equal(el('quizTools').open,false)
 assert.match(el('quizInfo').innerHTML,/Квиз запущен/)
 assert.equal(el('draftStatus').textContent,'')
 const demo=JSON.parse(saved.get('wfmt-sandbox-1'))
 demo.rounds.at(-1).endsAt=Date.now()-1
 saved.set('wfmt-sandbox-1',JSON.stringify(demo))
 events.storage({key:'wfmt-sandbox-1'})
 await tick()
 assert.equal(el('draftStatus').textContent,'')
 assert.match(el('draftList').innerHTML,/Вопрос 3/)
 assert.equal(el('newQuiz').hidden,false)
 // A public launch is separate from going live, and keeps the rehearsed draft selected.
 assert.doesNotMatch(html,/id="quizMode"/)
 assert.match(el('player').innerHTML,/Сохранить источник.*data-action="mode".*Начать тестовый эфир/)
 await act('mode',{live:true})
 assert.match(el('player').innerHTML,/data-action="mode".*Завершить эфир/)
 assert.match(el('panel').innerHTML,/Вопрос 2/)
 assert.match(el('panel').innerHTML,/Запустить/)
 assert.doesNotMatch(el('panel').innerHTML,/Пробный запуск/)
 assert.equal(JSON.parse(saved.get('wfmt-sandbox-1')).rounds.length,2)
 await act('launchDraft',{draftId:d.id,revision:d.revision})
 const live=JSON.parse(saved.get('wfmt-sandbox-1'))
 assert.equal(live.rounds.at(-1).live,true)
 assert.equal(live.rounds.at(-1).title,'Вопрос 2')
 for(let i=live.users.length;i<200;i++)live.users.push({id:'test'+i,name:'Семён Тестов '+i,seen:i%2?0:Date.now()})
 saved.set('wfmt-sandbox-1',JSON.stringify(live))
 events.storage({key:'wfmt-sandbox-1'})
 await tick()
 el('audienceTab').onclick()
 assert.equal(el('audience').hidden,false)
 assert.equal(el('broadcast').hidden,true)
 assert.equal(el('peopleRange').textContent,'1–25 из 200')
 for(let i=0;i<7;i++)el('nextPeople').onclick()
 assert.equal(el('peopleRange').textContent,'176–200 из 200')
 assert.equal(el('nextPeople').disabled,true)
 el('personQuery').value='тестов семен'
 el('personQuery').oninput()
 el('presenceFilter').value='offline'
 el('presenceFilter').onchange()
 el('peopleOrder').value='desc'
 el('peopleOrder').onchange()
 assert.equal(el('peopleRange').textContent,'1–25 из 98')
 assert.match(el('people').innerHTML,/Тестов 199/)
 assert.doesNotMatch(el('people').innerHTML,/Тестов 198/)
 el('roleFilter').value='admin'
 el('roleFilter').onchange()
 assert.equal(el('peopleRange').textContent,'Нет совпадений')
 el('resetPeople').onclick()
 assert.equal(el('peopleRange').textContent,'1–25 из 200')
 el('actor').onchange({target:{value:'2'}})
 await tick()
 assert.equal(el('quizTools').hidden,true)
 assert.equal(el('draftList').children.length,0)
 for(const [profile,role] of [['admin','Администратор'],['viewer','Зритель']]){
  const user=run(code,{location:{search:'?demo='+profile},URLSearchParams})
  await tick()
  assert.equal(user('myRole').textContent,role)
  assert.equal(user('desk').hidden,role==='Зритель')
  assert.equal(user('studioLabel').hidden,role==='Зритель')
  assert.equal(user('roomFrame').hidden,role==='Администратор')
 }
 console.log('PASS demo event handlers: create during active round, reload, stop, launch and switch role')
}
module.exports={run,events,tick,saved}
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1})
