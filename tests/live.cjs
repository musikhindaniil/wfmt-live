const assert=require('node:assert/strict')
const {fixture}=require('./server-tools.cjs')
const {Readable,Writable}=require('node:stream')
const {run,tick}=require('./drafts-ui.cjs')
async function test(){
 const f=fixture()
 const host=f.client(),viewer=f.client(),other=f.client()
 const wait=setTimeout(()=>{throw Error('No live update')},4000)
 try{
  assert.equal((await other.send('/api/events')).status,401)
  for(const [client,id] of [[host,'owner'],[viewer,'viewer'],[other,'other']]){
   await client.login(id)
   await client.api()
  }
  const output=[],headers={}
  const req=Object.assign(Readable.from([]),{method:'GET',url:'/api/events',headers:{cookie:[...viewer.jar].map(x=>x.join('=')).join('; ')}})
  const res=Object.assign(new Writable({write(chunk,enc,done){output.push(chunk.toString());done()}}),{
   setHeader(name,value){headers[name]=value},
   writeHead(status){assert.equal(status,200);this.headersSent=true}
  })
  const flushed=f.dispatch(req,res)
  await tick()
  assert.match(headers['content-type'],/text\/event-stream/)
  assert.equal(output[0],'data: refresh\n\n')
  const reader=(await viewer.send('/api/events')).body.getReader()
  async function refresh(){
   const msg=await reader.read()
   assert.equal(new TextDecoder().decode(msg.value),'data: refresh\n\n')
  }
  await refresh()
  const script=(await (await host.send('/studio')).text()).split('<script>')[1].split('</script>')[0]
  const tools={},timers=[]
  let push
  class EventSource{
   constructor(path){assert.equal(path,'/api/events');push=this}
   close(){this.closed=true}
  }
  const el=run(script+'\nObject.assign(tools,{get:()=>state})',{
   location:{pathname:'/studio',search:''},URLSearchParams,AbortSignal,tools,EventSource,
   setTimeout:fn=>timers.push(fn),
   fetch:(path,opts)=>host.send(path,opts.body?JSON.parse(opts.body):undefined)
  })
  await tick()
  assert.equal(el('desk').hidden,false)
  assert.equal(el('userPhoto').hidden,false)
  assert.equal(el('userPhoto').src,'https://example.invalid/a.png')
  assert.match(el('people').innerHTML,/data-user="viewer"/)
  assert.doesNotMatch(el('people').innerHTML,/data-user="owner"/)
  async function select(role){
   await el('people').onchange({target:{dataset:{user:'viewer'},value:role}})
   await refresh()
   assert.equal((await viewer.api()).role,role)
   assert.match(el('roleStatus').textContent,role==='admin'?/Администратор/:/Зритель/)
  }
  await select('admin')
  await viewer.act('source',{url:'https://example.invalid/movie.mp4'})
  await refresh()
  const draft=(await viewer.act('saveDraft',{type:'text',title:'Первый',duration:30})).drafts[0]
  await refresh()
  const ref={draftId:draft.id,revision:draft.revision}
  const rehearsal=await viewer.act('launchDraft',ref)
  assert.equal(rehearsal.drafts.length,1)
  assert.equal((await other.api()).quiz,null)
  await viewer.act('stop')
  await viewer.act('mode',{live:true})
  assert.equal((await other.api()).quiz,null)
  const live=await viewer.act('launchDraft',ref)
  assert.equal(live.drafts.length,0)
  assert.equal((await other.api()).quiz.title,'Первый')
  await viewer.act('stop')
  await refresh()
  push.onmessage();push.onmessage()
  assert.equal(timers.length,1)
  timers.shift()()
  await tick()
  await select('member')
  await viewer.act('start',{title:'Запрещено',type:'text'},403)
  await other.api({action:'chat',room:'broadcast',text:'Проверка доставки'})
  await refresh()
  push.onmessage()
  timers.shift()()
  await tick()
  assert.equal(tools.get().chat.at(-1).text,'Проверка доставки')
  await viewer.send('/logout',{})
  assert.equal((await reader.read()).done,true)
  await flushed
  assert.ok(output.length>=5)
  assert.ok(output.every(chunk=>chunk==='data: refresh\n\n'))
  await host.send('/logout',{})
  push.onerror()
  await tick()
  assert.equal(el('loginScreen').hidden,false)
  assert.equal(el('desk').hidden,true)
  assert.equal(el('roomFrame').hidden,true)
  assert.equal(tools.get(),null)
  assert.equal(push.closed,true)
  console.log('PASS signed-in SSE, role selector, draft retained in rehearsal, launch on cue, live chat refresh, sign-out cleanup')
 }finally{clearTimeout(wait);f.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
