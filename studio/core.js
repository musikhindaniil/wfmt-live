function createStudio(owner,themes=require('./themes.json')){
  const validTheme=id=>themes.some(t=>t.id===id)
  const currentTheme=s=>validTheme(s.theme)?s.theme:'standard'
  function check(ok,message='Нет прав'){if(!ok)throw Error(message)}
  check(typeof owner==='string' && owner.trim())
  const initial=()=>({theme:"standard",live:false,lobbyOpen:false,source:'',admins:[],users:[],drafts:[],rounds:[],archive:[],version:0})
  const admins=s=>s.admins??s.editors??[] // Migrate previously persisted editor grants.
  const role=(s,id)=>id===owner||admins(s).includes(id)?'admin':id?'member':'guest'
  const manager=(s,id)=>role(s,id)==='admin'
  const lobbyOpen=s=>!s.live&&(s.lobbyOpen??!s.ended)
  const current=s=>s.rounds.at(-1)
  const clean=(v,max=250)=>{check(typeof v==='string'&&v.trim()&&v.trim().length<=max,'Проверьте заполнение полей');return v.trim()}
  function question(b){
    check(['choice','text','number'].includes(b.type),'Неизвестный тип')
    let options=[],correct=[]
    if(b.type==='choice'){
      check(Array.isArray(b.options)&&b.options.length>=2&&b.options.length<=10,'Нужно 2–10 вариантов')
      options=b.options.map(v=>clean(v))
      check(new Set(options.map(v=>v.toLowerCase())).size===options.length,'Варианты должны отличаться')
      check(Array.isArray(b.correct),'Выберите правильный ответ')
      correct=options.filter((v,i)=>b.correct.includes(i))
      check(correct.length,'Выберите правильный ответ')
    }else if(typeof b.correctAnswer==='string'&&b.correctAnswer.trim()){
      correct=[clean(b.correctAnswer)]
    }
    const duration=b.duration===undefined?60:Number(b.duration)
    check(Number.isInteger(duration)&&duration>=5&&duration<=3600,'Укажите от 5 до 3600 секунд')
    return {title:clean(b.title),type:b.type,options,correct,duration}
  }
  function startRound(s,{id:draftId,title,type,options,correct,duration=60},now){
    for(const r of s.rounds)r.announced=false
    s.roundSeq=Math.max(s.roundSeq??0,s.rounds.at(-1)?.id??0)+1
    s.rounds.push({id:s.roundSeq,session:s.session,draftId,title,type,options,correct,duration,endsAt:now+duration*1000,open:true,live:s.live,answers:[],history:[],announced:false})
  }
  function expired(round,now){
    return round?.open&&round.endsAt!=null&&now>=round.endsAt
  }
  function roomKey(s,id){
    return s.live?'broadcast':manager(s,id)?'rehearsal':'lobby'
  }
  function messagesFor(s,id,room){
    return (s[room]??[]).map(m=>({
      id:m.id,name:m.name,avatar:m.avatar,text:m.text,time:m.time,
      counts:m.votes.map(v=>v.length),mine:m.votes.map(v=>v.includes(id))
    }))
  }
  function view(s,id,now=Date.now(),includeStudio=true){
    if(expired(current(s),now)){
      s={...s,rounds:[...s.rounds.slice(0,-1),{...current(s),open:false}]}
    }
    const room=roomKey(s,id)
    const online=s.users.filter(u=>now-u.seen<45000&&roomKey(s,u.id)===room)
    const chat=messagesFor(s,id,room)
    const admin=manager(s,id), q=current(s)
    const active=q&&q.live===s.live&&(s.live||admin)
    const mine=active&&q.answers.find(a=>a.id===id)
    return {now,room,chat,chatPaused:!!s.pauses?.[room],title:s.title||'WFMT Live',online:online.length,profile:s.users.find(u=>u.id===id)?.name,
      flights:(s.flights??[]).filter(f=>f.room===room&&now-f.time<5000),
      theme:currentTheme(s),role:role(s,id),version:s.version,live:s.live,ended:!!s.ended,lobbyOpen:lobbyOpen(s),source:s.live||admin?s.source:'',cover:admin&&includeStudio||lobbyOpen(s)?s.cover||'':'',
      ...(admin&&includeStudio?{
        ...(!s.live?{lobby:{chat:messagesFor(s,id,'lobby'),chatPaused:!!s.pauses?.lobby}}:{}),
        session:s.session,users:s.users.map(u=>({...u,role:role(s,u.id),roleLocked:u.id===owner,online:now-u.seen<45000})),rounds:s.rounds,drafts:s.drafts??[],archive:s.archive??[]}:{}),
      quiz:active&&q.open&&id?{id:q.id,endsAt:q.endsAt,title:q.title,type:q.type,options:q.options,answer:mine?.value}:null,
      winner:null}
  }
  // Presence is sampled, so viewing time is an estimate bounded by the heartbeat timeout.
  function recordPresence(s,visitor,now){
    const a=s.activeBroadcast
    if(!s.live||!a)return
    let v=a.viewers.find(v=>v.id===visitor.id)
    if(v){
      const gap=now-v.lastSeen
      if(gap>0&&gap<45000)v.watchMs+=gap
      v.lastSeen=Math.max(v.lastSeen,now);v.name=visitor.name
    }else a.viewers.push({id:visitor.id,name:visitor.name,firstSeen:now,lastSeen:now,watchMs:0})
    const online=s.users.filter(u=>now-u.seen<45000).length
    a.peak=Math.max(a.peak,online)
    const minute=Math.floor((now-a.startedAt)/60000)
    let sample=a.activity.at(-1)
    if(!sample||sample.minute!==minute)a.activity.push(sample={minute,online:0,messages:0,reactions:0,answers:0})
    sample.online=Math.max(sample.online,online)
    return sample
  }
  function recordingUrl(raw){
    const url=new URL(clean(raw,2000))
    check(url.protocol==='https:'&&!url.username&&!url.password&&/\.mp4$/i.test(url.pathname),'Нужна прямая HTTPS-ссылка на MP4')
    return url.href
  }
  function apply(state,user,b,now=Date.now()){
    const id=user?.id
    check(typeof id==='string'&&id.trim())
    const s=structuredClone(state)
    let q=current(s)
    if(expired(q,now))q.open=false
    const known=s.users.find(u=>u.id===id)
    const name=clean(user.name,120)
    const avatar=typeof user.avatar==='string'&&user.avatar.startsWith('https://')?user.avatar:''
    const visitor={id,name,avatar,seen:now}
    if(known)Object.assign(known,visitor)
    else s.users.push(visitor)
    const sample=recordPresence(s,visitor,now)
    if(b.action==='presence')return s
    if(['chat','react','emoji'].includes(b.action)){
      const room=!s.live&&manager(s,id)&&b.room==='lobby'&&b.action!=='emoji'?'lobby':roomKey(s,id)
      check(b.room===room,'Режим эфира изменился')
      const messages=s[room]??=[]
      if(b.action==='chat'){
        check(!s.pauses?.[room],'Чат приостановлен ведущим')
        check(!q?.open||q.live!==s.live||room==='lobby'||q.answers.some(a=>a.id===id),'Сначала отправьте ответ на квиз')
        s.serial=(s.serial||0)+1
        messages.push({id:s.serial,name,avatar,text:clean(b.text,500),time:now,votes:Array.from({length:10},()=>[])})
        if(sample&&room==='broadcast'){
          const m=messages.at(-1)
          s.activeBroadcast.chat.push({id:m.id,name,text:m.text,time:m.time})
          sample.messages++
        }
        if(messages.length>100)messages.shift()
      }else{
        check(Number.isInteger(b.emoji)&&b.emoji>=0&&b.emoji<10,'Неизвестная реакция')
        const flight=()=>{if(sample&&room==='broadcast')sample.reactions++;s.serial=(s.serial||0)+1;s.flights=[...(s.flights??[]).filter(f=>now-f.time<5000).slice(-249),{id:s.serial,emoji:b.emoji,time:now,room}]}
        if(b.action==='react'){
          const msg=messages.find(m=>m.id===b.message)
          check(msg,'Сообщение недоступно')
          const list=msg.votes[b.emoji],i=list.indexOf(id)
          if(i===-1){list.push(id);flight()}
          else list.splice(i,1)
        }else flight()
      }
      return s
    }
    if(b.action==='answer'){
      check(q?.open&&q.id===b.round&&q.live===s.live&&(s.live||manager(s,id)),'Приём ответов закрыт')
      const value=clean(b.value)
      if(q.type==='choice')check(q.options.includes(value),'Выберите вариант')
      if(q.type==='number')check(/^-?\d+([.,]\d+)?$/.test(value)&&Number.isFinite(Number(value.replace(',','.'))),'Введите число')
      const old=q.answers.find(a=>a.id===id)
      if(old?.value===value)return s
      const answer={id,name,avatar,value,time:now,eligible:q.type==='choice'?q.correct.includes(value):null}
      if(old)Object.assign(old,answer)
      else {q.answers.push(answer);if(sample)sample.answers++}
      return s
    }
    check(manager(s,id))
    check(b.version===s.version,'Данные изменились. Проверьте состояние и повторите действие')
    s.version++
    if(b.action==='pauseChat'){
      check(typeof b.paused==='boolean')
      s.pauses??={}
      const room=b.room??roomKey(s,id)
      check(room===roomKey(s,id)||(!s.live&&room==='lobby'),'Режим эфира изменился')
      s.pauses[room]=b.paused
    }else if(b.action==='theme'){
      check(validTheme(b.theme),'Неизвестное оформление')
      s.theme=b.theme
    }else if(b.action==='role'){
      check(b.target!==owner&&s.users.some(u=>u.id===b.target))
      check(['member','admin'].includes(b.role))
      s.admins=admins(s).filter(x=>x!==b.target)
      delete s.editors
      if(b.role==='admin')s.admins.push(b.target)
    }else if(b.action==='title'){
      check(!s.live,'Завершите эфир перед изменением названия')
      s.title=clean(b.title,32)
    }else if(b.action==='source'){
      check(!s.live,'Сначала вернитесь в репетицию')
      if(b.title!==undefined)s.title=clean(b.title,32)
      if(b.url==='')s.source=''
      else{
        const url=new URL(clean(b.url,2000))
        check(url.protocol==='https:'&&!url.username&&!url.password,'Нужна HTTPS-ссылка для воспроизведения')
        s.source=url.href
      }
    }else if(b.action==='cover'){
      check(!s.live,'Завершите эфир перед изменением превью')
      check(typeof b.image==='string'&&b.image.length<=120000&&(b.image===''||/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(b.image)),'Загрузите изображение JPEG размером до 90 КБ')
      s.cover=b.image
    }else if(b.action==='mode'){
      check(typeof b.live==='boolean'&&s.live!==b.live)
      if(b.live){
        check((s.source||b.test===true)&&!q?.open,'Укажите источник и закройте тестовый квиз')
        if(b.requireLobby)check(lobbyOpen(s),'Сначала откройте зал ожидания')
      }
      for(const r of s.rounds){r.open=false;r.announced=false;r.archived=true}
      if(b.live){
        s.session=s.version
        s.activeBroadcast={id:s.session,title:s.title||'WFMT Live',cover:s.cover||'',startedAt:now,peak:0,viewers:[],activity:[],chat:[],recording:''}
        try{s.activeBroadcast.recording=recordingUrl(s.source)}catch{}
        s.broadcast=[]
      }else if(s.activeBroadcast){
        const a=s.activeBroadcast
        a.endedAt=now
        a.rounds=s.rounds.filter(r=>r.live&&r.session===s.session).map(r=>({id:r.id,title:r.title,answers:r.answers,history:r.history}))
        ;(s.archive??=[]).unshift(a)
        delete s.activeBroadcast
      }
      s.ended=!b.live
      s.lobbyOpen=false
      s.live=b.live
      if(b.live){
        for(const u of s.users.filter(u=>now-u.seen<45000))recordPresence(s,u,now)
      }
    }else if(['deleteBroadcast','setRecording'].includes(b.action)){
      const i=(s.archive??[]).findIndex(a=>a.id===b.broadcastId)
      check(i>=0,'Трансляция не найдена')
      if(b.action==='deleteBroadcast')s.archive.splice(i,1)
      else s.archive[i].recording=b.url===''?'':recordingUrl(b.url)
    }else if(b.action==='openLobby'){
      check(!s.live&&!lobbyOpen(s),'Зал ожидания уже открыт')
      check(s.title?.trim()&&s.cover,'Сохраните название и обложку')
      s.ended=false
      s.lobbyOpen=true
    }else if(b.action==='closeLobby'){
      check(lobbyOpen(s),'Зал ожидания уже закрыт')
      s.lobbyOpen=false
    }else if(b.action==='prepare'){
      check(!s.live&&!lobbyOpen(s),'Эфир уже подготовлен')
      s.ended=false
      s.lobbyOpen=true
    }else if(b.action==='start'){
      check(!q?.open,'Сначала закройте предыдущий вопрос')
      startRound(s,question(b),now)
    }else if(b.action==='removeRound'){
      const index=s.rounds.findIndex(r=>r.id===b.round)
      check(index>=0,'Квиз уже удалён')
      s.roundSeq=Math.max(s.roundSeq??0,s.rounds.at(-1)?.id??0)
      s.rounds.splice(index,1)
    }else if(['saveDraft','removeDraft','launchDraft'].includes(b.action)){
      s.drafts??=[]
      if(b.action==='saveDraft'&&b.draftId==null){
        const saved={...question(b),id:s.version,revision:s.version}
        if(b.rehearse){
          check(!s.live&&!q?.open,'Для пробного запуска нужна свободная репетиция')
          startRound(s,saved,now)
        }
        s.drafts.push(saved)
        return s
      }
      const index=s.drafts.findIndex(d=>d.id===b.draftId)
      check(index>=0,'Этот черновик уже запущен или удалён')
      const draft=s.drafts[index]
      check(draft.revision===b.revision,'Черновик изменён. Откройте его заново')
      if(b.action==='saveDraft'){
        s.drafts[index]={...question(b),id:draft.id,revision:s.version}
      }else{
        if(b.action==='launchDraft'){
          check(!q?.open,'Сначала закройте приём ответов на текущий вопрос')
          startRound(s,draft,now)
          if(!s.live)return s
        }
        s.drafts.splice(index,1)
      }
    }else{
      if(b.action!=='stop')q=s.rounds.find(r=>r.id===b.round)
      const lastArchive=s.rounds.findLastIndex(r=>r.archived)
      check(q&&s.rounds.indexOf(q)>lastArchive&&b.round===q.id&&q.live===s.live,'Раунд завершён')
      if(b.action==='stop'){check(q.open);q.open=false;return s}
      check(!q.open,'Закройте приём ответов')
      const pool=q.answers.filter(a=>a.eligible&&!q.history.some(w=>w.id===a.id))
      if(b.action==='mark'){
        const a=q.answers.find(a=>a.id===b.target)
        check(a&&typeof b.eligible==='boolean'&&!q.history.some(w=>w.id===a.id))
        a.eligible=b.eligible
      }else if(['pick','draw'].includes(b.action)){
        check(pool.length,'Нет доступных участников')
        const count=b.action==='draw'?(b.count??1):1
        check(Number.isInteger(count)&&count>=1&&count<=pool.length,'Проверьте число победителей')
        for(let i=0;i<count;i++){
          let winner
          if(b.action==='pick')winner=pool.find(a=>a.id===b.target)
          else{
            const limit=2**32-(2**32%pool.length)
            let n
            do{n=crypto.getRandomValues(new Uint32Array(1))[0]}while(n>=limit)
            winner=pool[n%pool.length]
          }
          check(winner,'Участник недоступен')
          q.history.push({id:winner.id,name:winner.name,method:b.action,by:id,time:now})
          pool.splice(pool.indexOf(winner),1)
        }
        q.announced=false
      }else if(b.action==='announce'){
        throw Error('Публичное объявление победителей отключено')
      }else throw Error('Неизвестное действие')
    }
    return s
  }
  return {initial,apply,view,manager,role}
}
if(typeof module!=='undefined')module.exports=createStudio
