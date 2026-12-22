// Send only a refresh signal. The data is always fetched with current access rights.
module.exports=function events(){
 const clients=new Set()
 const encoder=new TextEncoder()
 const signal=encoder.encode('data: refresh\n\n')
 const heartbeat=encoder.encode(': ping\n\n')
 function subscribe(active){
  let peer
  const stream=new ReadableStream({
   start(controller){
    peer={controller,active}
    clients.add(peer)
    controller.enqueue(signal)
   },
   cancel(){clients.delete(peer)}
  })
  return new Response(stream,{headers:{
   'Content-Type':'text/event-stream; charset=utf-8',
   'X-Accel-Buffering':'no'
  }})
 }
 function disconnect(peer){
  clients.delete(peer)
  peer.controller.close()
 }
 function broadcast(chunk,verify=false){
  for(const peer of clients){
   if(verify&&!peer.active()){disconnect(peer);continue}
   if(peer.controller.desiredSize>0)peer.controller.enqueue(chunk)
  }
 }
 const timer=setInterval(()=>broadcast(heartbeat,true),15000)
 timer.unref()
 return {subscribe,changed:()=>broadcast(signal),logout:()=>broadcast(signal,true),
  close(){clearInterval(timer);for(const peer of clients)disconnect(peer)}}
}
