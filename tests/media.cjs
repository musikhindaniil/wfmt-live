const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const src='https://example.invalid/stream.m3u8?token=1'
async function check(){
 const scripts=[],reports=[],instances=[]
 class Hls{
  static isSupported(){return true}
  static Events={ERROR:'error',MANIFEST_PARSED:'parsed'}
  constructor(){instances.push(this)}
  on(name,cb){this[name]=cb}
  destroy(){this.destroyed=true}
  loadSource(url){this.url=url}
  attachMedia(v){this.video=v}
 }
 const ctx={window:{Hls},document:{createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}}}
 vm.runInNewContext(fs.readFileSync('studio/media.js','utf8'),ctx)
 const video={plays:0,pause(){},play(){this.plays++;return Promise.resolve()},load(){},removeAttribute(){delete this.src},canPlayType:()=>true}
 const play=(url,auto=true)=>ctx.loadMedia(video,url,auto,msg=>reports.push(msg))
 play(src)
 assert.equal(video.src,src)
 assert.equal(video.plays,1)
 play(src)
 assert.equal(video.plays,1)
 video.canPlayType=()=>false
 play('https://example.invalid/stream.mp4',false)
 assert.equal(video.plays,1)
 assert.equal(scripts.length,0)
 play(src)
 assert.equal(scripts[0].src,'/assets/hls.min.js')
 scripts[0].onerror()
 await tick()
 assert.match(reports.pop(),/недоступен/)
 play(src)
 ctx.releaseMedia(video)
 play(src)
 scripts[1].onload()
 await tick()
 assert.equal(instances.length,1)
 const hls=instances[0]
 assert.equal(hls.url,src)
 assert.equal(hls.video,video)
 hls.parsed()
 assert.equal(video.plays,2)
 hls.error(null,{fatal:true})
 assert(hls.destroyed)
 assert.match(reports.pop(),/Поток недоступен/)
 play('https://example.invalid/next.mp4')
 hls.error(null,{fatal:true})
 assert.equal(reports.length,0)
 assert.match(video.src,/next.mp4/)
 console.log('PASS simulated media selection, autoplay, retry, stale events, HLS cleanup and recovery')
}
check().catch(e=>{console.error(e);process.exitCode=1})
