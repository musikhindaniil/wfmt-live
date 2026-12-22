function syncSendButton(){
 const button=$('#composer button')
 if(button&&$('#message'))button.disabled=!draft.trim()||(connected&&posting)
}
// The chat input stays mounted for drafts, but is inaccessible until a successful answer or round end.
let phase='idle',choice='',typed='',restoreFocus=false,roundId=null,deadline=null,skew=0
const dock=$('#quizDock'),composer=$('#composer')
function blocked(){return phase!=='idle'}
function jumpToQuiz(){
 if(!blocked())return
 if($('main').classList.contains('closed'))togglePanel()
 if(!$('section').classList.contains('expanded'))dock.scrollIntoView({block:'nearest'})
 dock.querySelector('input,.answerRow')?.focus({preventScroll:true})
}
function drawClock(){
 if(!blocked()||deadline==null)return
 const seconds=Math.max(0,Math.ceil((deadline-Date.now()-skew)/1000))
 if(!seconds){endRound();notify('Время на ответ истекло');return}
 const timer=$('#remaining')
 const text=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
 if(timer&&timer.textContent!==text){
  timer.textContent=text
  $('#quizJump').textContent='К квизу · '+text
 }
}
setInterval(drawClock,250)
function renderDock(){
 const feed=$('#feed'),atEnd=feed.scrollTop+feed.clientHeight>=feed.scrollHeight-5
 composer.hidden=blocked()
 dock.hidden=!blocked()
 $('#quizJump').hidden=!blocked()
 let content=''
 if(blocked()){
  content='<div class="row spread"><strong>Квиз</strong><b id="remaining" role="timer"></b></div><h2>'+esc(questions[q])+'</h2>'
  content+='<small>'+(q===0?'Выберите один вариант':q===2?'Введите число':'Напишите ответ')+'. Чат вернётся после отправки или окончания квиза.</small>'
  if(q===0)content+=optionsList.map((v,i)=>'<button type="button" class="answerRow" '+(phase==='sending'?'disabled ':'')+'aria-pressed="'+(choice===v)+'" onclick="choose('+i+')"><span></span>'+esc(v)+'</button>').join('')
  content+='<form onsubmit="event.preventDefault();recordAnswer(q===0?choice:typed)">'+
    (q===0?'':'<input required name="response" maxlength="250" aria-label="Ваш ответ" placeholder="Ваш ответ" '+(q===2?'inputmode="decimal"':'')+'>')+
    '<button id="replyQuiz" class="primary" aria-busy="'+(phase==='sending')+'" '+(phase==='sending'||!(q===0?choice:typed.trim())?'disabled':'')+'>'+(phase==='sending'?'Отправляем…':'Отправить ответ')+'</button></form>'
 }
 dock.innerHTML=content
 if(blocked()&&q>0){
  const input=dock.querySelector('input')
  input.value=typed;input.disabled=phase==='sending';input.oninput=()=>{typed=input.value;$('#replyQuiz').disabled=!typed.trim()}
 }
 if(atEnd)feed.scrollTop=feed.scrollHeight
 if(!blocked()&&restoreFocus&&$('#message')&&!paused){$('#message').focus({preventScroll:true});restoreFocus=false}
 drawClock()
}
function endRound(){
 phase='idle';choice=typed='';q=-1;roundId=deadline=null;renderDock()
}
function choose(i){
 if(phase!=='asking'||!logged||q!==0||!optionsList[i])return
 choice=optionsList[i]
 dock.querySelectorAll('.answerRow').forEach((button,j)=>button.setAttribute('aria-pressed',i===j))
 $('#replyQuiz').disabled=false
}
function accepted(){
 endRound()
 notify('✓ Ответ принят')
}
function recordAnswer(value){
 if(!logged||q<0||phase!=='asking')return
 if(deadline!=null&&Date.now()+skew>=deadline)return endRound()
 if(!value.trim())return notify('Введите ответ')
 if(q===2&&!/^-?\d+([.,]\d+)?$/.test(value.trim()))return notify('Введите число')
 if(connected){
  phase='sending';renderDock()
  post({action:'answer',round:roundId,value:value.trim()})
 }else{
  answers[q]=value.trim();accepted()
 }
}
function scenario(s,until=Date.now()+60000,id='example'){
 if(['open','stop'].includes(s)){paused=s==='stop';renderChat();renderDock();return}
 if(s==='off')return endRound()
 q=Number(s);roundId=id;deadline=until
 choice=typed=''
 delete answers[q]
 if($('main').classList.contains('closed'))togglePanel()
 restoreFocus=document.activeElement===$('#message')
 phase='asking';renderDock()
}
function login(v){
 dismiss();logged=v;draft='';profile();renderChat()
 if(!v)endRound()
}
