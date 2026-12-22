// Isolated API burst, real SQLite file and synthetic Lark identities. No network requests.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
const {fixture}=require('./server-tools.cjs')
const count=200
async function benchmark(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wfmt-load-'))
 const db=path.join(dir,'load.sqlite')
 const f=fixture(db)
 try{
 const owner=f.client()
 await owner.login('owner')
 await owner.act('source',{url:'https://media.invalid/test.m3u8'})
 await owner.act('mode',{live:true})
 const users=Array.from({length:count},()=>f.client())
 for(const [i,c] of users.entries()){await c.login('viewer'+i);await c.api()}
 const batch=async(name,body)=>{
  const start=performance.now()
  const times=await Promise.all(users.map(async(c,i)=>{
    await c.api(body(i))
    return performance.now()-start
  }))
  times.sort((a,b)=>a-b)
  console.log(name,count,'p95',Math.round(times[Math.ceil(count*.95)-1]),'ms, total',Math.round(times.at(-1)),'ms')
 }
 await batch('Chat',i=>({action:'chat',room:'broadcast',text:'Тестовый комментарий '+i}))
 await batch('Reactions',i=>({action:'emoji',room:'broadcast',emoji:i%10}))
 const s=await owner.act('start',{type:'choice',options:['Да','Нет'],correct:[0],title:'Вопрос',duration:60})
 await batch('Answers',i=>({action:'answer',round:s.quiz.id,value:i%2?'Нет':'Да'}))
 await batch('Read',()=>undefined)
 f.restart()
 const final=await owner.act('stop')
 assert.equal(final.rounds.at(-1).answers.length,count)
 assert.equal(new Set(final.rounds.at(-1).answers.map(a=>a.id)).size,count)
 assert.equal(final.rounds.at(-1).answers.filter(a=>a.eligible).length,count/2)
 assert.equal(final.chat.length,100)
 assert.equal(final.online,count+1)
 console.log('PASS unique answers',count,'eligible',count/2,'latest chat',final.chat.length,'after reopening SQLite')
 }finally{f.close();fs.rmSync(dir,{recursive:true,force:true})}
}
benchmark().catch(e=>{console.error(e);process.exitCode=1})
