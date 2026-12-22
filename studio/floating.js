// The whole document enters fullscreen so the video, chat and popovers stay together.
const floatingChat=(()=>{
 const panel=$('aside'),head=$('.tabs'),grip=$('#chatGrip')
 const upper=$('#chatTop'),lower=$('#chatBottom')
 const active=()=>$('section').classList.contains('expanded')
 let phone=false
 let drag=null,position=null,wasClosed=false,moved=false
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
 const log=$('#feed')
 function minimumHeight(){
  const last=log.lastElementChild
  if(!active()||!last?.classList.contains('msg')||!log.clientHeight)return 222
  const css=getComputedStyle(log)
  const padding=parseFloat(css.paddingTop)+parseFloat(css.paddingBottom)
  const chrome=panel.getBoundingClientRect().height-log.getBoundingClientRect().height
  return Math.max(222,Math.ceil(chrome+last.getBoundingClientRect().height+padding))
 }
 function bounds(){
  const viewport=window.visualViewport
  const width=viewport?.width||innerWidth,height=viewport?.height||innerHeight
  const margin=width<600||height<440?6:14
  const left=(viewport?.offsetLeft||0)+margin,top=(viewport?.offsetTop||0)+margin
  const w=Math.min(width-2*margin,clamp(width*.78,272,356))
  const maxH=Math.max(1,height-2*margin)
  return {left,top,right:left+width-2*margin-w,bottom:top+maxH,w,maxH,minH:Math.min(minimumHeight(),maxH)}
 }
 function fit(){
  const b=bounds()
  const h=clamp(position?.height??Math.min(b.maxH-62,Math.max(380,b.maxH*.71),610),b.minH,b.maxH)
  return {x:b.left+(position?.x??1)*(b.right-b.left),y:b.top+(position?.y??0)*(b.maxH-h),h}
 }
 function paint(box=fit()){
  if(!active())return
  const b=bounds(),feed=$('#feed')
  const bottom=feed.scrollHeight-feed.clientHeight-feed.scrollTop<30
  for(const [key,n] of Object.entries({left:box.x,top:box.y,width:b.w,height:box.h}))
   panel.style.setProperty('--float-'+key,Math.round(n)+'px')
  if(bottom)feed.scrollTop=feed.scrollHeight
 }
 function change(start,mode,dx,dy){
  const b=bounds()
  let {x,y,h}=start
  if(mode==='move'){
   x=clamp(x+dx,b.left,b.right)
   y=clamp(y+dy,b.top,b.bottom-h)
  }else if(mode==='top'){
   const end=y+h
   y=clamp(y+dy,b.top,end-b.minH)
   h=end-y
  }else h=clamp(h+dy,b.minH,b.bottom-y)
  position={x:b.right===b.left?1:(x-b.left)/(b.right-b.left),y:b.maxH===h?0:(y-b.top)/(b.maxH-h),height:h}
  paint({x,y,h})
 }
 function stop(e){
  if(!drag||(e&&e.pointerId!==drag.id))return
  const {node,id}=drag
  drag=null
  panel.classList.remove('adjusting')
  if(node.hasPointerCapture?.(id))node.releasePointerCapture(id)
 }
 function attach(node,mode,keyTarget=node){
  node.addEventListener('pointerdown',e=>{
   if(!active()||drag||e.button!==0||e.isPrimary===false||e.target.closest('.icon'))return
   e.preventDefault()
   hidePicker()
   moved=false
   drag={node,id:e.pointerId,x:e.clientX,y:e.clientY,box:fit()}
   node.setPointerCapture(e.pointerId)
   panel.classList.add('adjusting')
  })
  node.addEventListener('pointermove',e=>{
   if(drag?.node!==node||drag.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!moved&&Math.abs(dx)+Math.abs(dy)<3)return
   moved=true
   change(drag.box,mode,dx,dy)
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(name,stop)
  keyTarget.addEventListener('keydown',e=>{
   if(!active())return
   const step=e.shiftKey?40:10
   const dx=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0
   const dy=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0
   if(!dy&&(!dx||mode!=='move'))return
   e.preventDefault()
   change(fit(),mode,dx,dy)
  })
 }
 attach(head,'move',grip)
 attach(upper,'top')
 attach(lower,'bottom')
 grip.onclick=e=>{if(e.detail&&moved)return;position=null;paint()}
 function set(on){
  if(on===active())return
  stop()
  hidePicker()
  const main=$('main')
  if(on)wasClosed=main.classList.contains('closed')
  $('section').classList.toggle('expanded',on)
  document.documentElement.dataset.floating=on?'on':'off'
  main.classList.toggle('closed',!on&&wasClosed)
  $('#reopen').hidden=on||!wasClosed
  positionDock()
  const button=$('#full')
  button.title=on?'Выйти из полноэкранного режима':'На весь экран'
  button.setAttribute('aria-label',button.title)
  button.setAttribute('aria-pressed',String(on))
  if(on)phone=connected&&matchMedia('(pointer: coarse), (hover: none) and (any-pointer: coarse)').matches
  if(connected)post({action:'expanded',on,phone})
  if(on)paint()
 }
 function toggle(){
  if(document.documentElement.dataset.chatOnly)return
  const on=!active()
  set(on)
  // Embedded browsers can decline fullscreen. The fixed layout remains usable.
  if(phone)return // The host rotates the entire frame, including the chat.
  if(on&&document.fullscreenEnabled){
   document.documentElement.requestFullscreen().catch(()=>{})
  }else if(!on&&document.fullscreenElement){
   document.exitFullscreen().catch(()=>{})
  }
 }
 document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement)set(false)
  else if(active())paint()
 })
 const resize=()=>{if(active()){stop();paint()}}
 window.addEventListener('resize',resize)
 window.visualViewport?.addEventListener('resize',resize)
 window.visualViewport?.addEventListener('scroll',resize)
 // Track wrapping, added reactions and the composer changing into a quiz.
 if(typeof ResizeObserver!=='undefined'&&typeof MutationObserver!=='undefined'){
  const sizes=new ResizeObserver(()=>{
   if(!active()||!log.clientHeight)return
   if(panel.offsetHeight<bounds().minH)paint()
   log.scrollTop=log.scrollHeight
  })
  const followLast=()=>{
   sizes.disconnect()
   sizes.observe(log)
   if(log.lastElementChild)sizes.observe(log.lastElementChild)
  }
  new MutationObserver(followLast).observe(log,{childList:true})
  followLast()
 }
 return {toggle,resize,exit:()=>set(false)}
})()
function expand(){floatingChat.toggle()}
