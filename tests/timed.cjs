const assert=require('node:assert/strict'),game=require('../studio/core.js')('host')
const host={id:'host',name:'Host'},viewer={id:'a',name:'A'},other={id:'b',name:'B'}
let state=game.initial(),now=120000
const run=(user,action,fields={})=>state=game.apply(state,user,{action,version:state.version,...fields},now)
run(host,'source',{url:'https://test.invalid/movie.mp4'})
run(host,'mode',{live:true})
const question={type:'choice',title:'test',options:['A','B'],correct:[1]}
for(const duration of [0,-1,4,3601,10.1,'x'])assert.throws(()=>run(host,'saveDraft',{...question,duration}))
run(host,'saveDraft',{...question,duration:5})
const d=state.drafts[0]
now+=30000
run(host,'launchDraft',{draftId:d.id,revision:d.revision})
const until=now+5000
assert.equal(game.view(state,viewer.id,now).quiz.endsAt,until)
const chat={text:'Привет!',room:'broadcast'}
assert.throws(()=>run(viewer,'chat',chat),/Сначала/)
now=until-1
assert.equal(game.view(state,other.id,now).quiz.endsAt,until)
run(viewer,'answer',{round:1,value:'B'})
run(viewer,'chat',chat)
assert.throws(()=>run(other,'chat',chat))
const msg=game.view(state,other.id,now).chat[0]
assert.equal(msg.text,chat.text)
run(other,'react',{message:msg.id,room:chat.room,emoji:1})
assert.equal(game.view(state,viewer.id,now).chat[0].counts[1],1)
now=until
assert.equal(game.view(state,viewer.id,now).quiz,null)
assert.equal(game.view(state,host.id,now).rounds[0].open,false)
assert.throws(()=>run(other,'answer',{round:1,value:'A'}),/закрыт/)
run(other,'chat',chat)
run(host,'draw',{round:1})
assert.equal(state.rounds[0].history[0].id,'a')
run(host,'start',{type:'text',title:'Next'})
assert.equal(state.rounds[1].endsAt,now+60000)
assert.throws(()=>run(viewer,'chat',chat))
run(host,'stop',{round:2})
run(viewer,'chat',chat)
run(host,'mode',{live:false})
assert.equal(game.view(state,viewer.id,now).chat.length,0)
console.log('PASS duration limits / shared deadline / lock / automatic end / results / isolated chat')
