// Compiled server UI, API and SQLite together. DOM, Lark and playback are simulated.
const assert=require('node:assert/strict')
const {fixture}=require('./server-tools.cjs')
const {run,events,tick}=require('./drafts-ui.cjs')
async function check(){
 const f=fixture()
 try{
 const host=f.client(),editor=f.client()
 await host.login('owner')
 await editor.login('editor')
 await editor.api()
 await host.act('role',{target:'editor',role:'editor'})
 await host.act('source',{url:'https://example.invalid/live.mp4'})
 const script=(await (await editor.send('/studio')).text()).split('<script>')[1].split('</script>')[0]
 const api={},packets=[],redirects=[]
 const el=run(script+'\nObject.assign(api,{navigate,update})',{
  location:{pathname:'/studio',search:'',replace:p=>redirects.push(p)},URLSearchParams,AbortSignal,api,
  fetch:(path,options)=>editor.send(path,options.body?JSON.parse(options.body):undefined)
 })
 const video={pause(){},removeAttribute(){delete this.src},load(){},play(){throw Error('studio autoplay')}}
 el('player').querySelector=selector=>selector==='video'?video:null
 await tick()
 assert.equal(el('error').textContent||'','')
 assert.equal(el('desk').hidden,false)
 assert.equal(video.src,'https://example.invalid/live.mp4')
 api.navigate('room')
 assert.equal(video.src,undefined)
 const frame=el('roomFrame')
 frame.contentWindow={postMessage:m=>packets.push(m)}
 const send=body=>events.message({source:frame.contentWindow,data:{kind:'room-action',body}})
 await send({action:'ready'})
 assert.equal(packets.at(-1).watching,true)
 assert.equal(packets.at(-1).data.users,undefined)
 await Promise.all([api.update(),...Array.from({length:8},(_,emoji)=>send({action:'emoji',room:'rehearsal',emoji}))])
 assert.deepEqual((await host.api()).flights.map(x=>x.emoji),[0,1,2,3,4,5,6,7])
 assert.equal(packets.filter(x=>x.ack?.action==='emoji'&&!x.error).length,8)
 api.navigate('studio')
 assert.equal(video.src,'https://example.invalid/live.mp4')
 await host.act('role',{target:'editor',role:'member'})
 await api.update()
 assert.equal(el('desk').hidden,true)
 assert.equal(el('siteNav').hidden,true)
 assert.equal(video.src,undefined)
 assert.deepEqual(redirects,['/'])
 assert.equal((await editor.api()).source,'')
 assert.equal((await editor.api()).role,'member')
 console.log('PASS compiled server page with API: studio entry, media release, queued reactions, permission revocation')
 }finally{f.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
