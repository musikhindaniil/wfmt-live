let hlsLoader
function releaseMedia(video){
 video._generation=(video._generation||0)+1
 video._source=''
 video._hls?.destroy()
 video._hls=null
 video.pause()
 video.removeAttribute('src')
 video.load()
}
function loadMedia(video,src,autoplay,report){
 if(video._source===src)return
 releaseMedia(video)
 const current=()=>video._generation===generation&&video._source===src
 const generation=video._generation
 video._source=src
 const start=()=>{if(autoplay&&current())video.play().catch(()=>report('Нажмите «Воспроизвести» для начала просмотра'))}
 if(!/\.m3u8(?:[?#]|$)/i.test(src)||video.canPlayType('application/vnd.apple.mpegurl')){
  video.src=src
  start()
  return
 }
 if(!hlsLoader)hlsLoader=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='/assets/hls.min.js'
  script.onload=()=>window.Hls?.isSupported()?resolve(window.Hls):reject()
  script.onerror=reject
  document.head.appendChild(script)
 })
 hlsLoader.then(Hls=>{
  if(!current())return
  const hls=video._hls=new Hls({enableWorker:false})
  hls.on(Hls.Events.ERROR,(_,event)=>{
   if(current()&&event.fatal){report('Поток недоступен. Проверьте адрес и доступ к HLS.');releaseMedia(video)}
  })
  hls.on(Hls.Events.MANIFEST_PARSED,start)
  hls.loadSource(src)
  hls.attachMedia(video)
 }).catch(()=>{hlsLoader=null;if(!current())return;releaseMedia(video);report('HLS недоступен. Проверьте установку hls.js на сервере.')})
}
