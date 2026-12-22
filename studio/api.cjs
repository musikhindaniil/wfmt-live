// Legacy adapter for /api/studio and /api/room. resolveSession must verify the corporate Lark session.
const createStudio=require('./core.js')
module.exports=function handler(db,owner,resolveSession,origin){
  const engine=createStudio(owner)
  return async request=>{
    const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
    if(!['GET','POST'].includes(request.method))return reply({},405)
    const path=new URL(request.url).pathname
    if(!['/api/room','/api/studio'].includes(path))return reply({},404)
    const studio=path==='/api/studio'
    const post=request.method==='POST'
    if(post&&(request.headers.get('origin')!==origin||request.headers.get('content-type')!=='application/json'))return reply({},403)
    const user=await resolveSession(request)
    if(!user?.id)return reply({},401)
    let body
    if(post){
      try{body=await request.json();if(!body?.action)throw Error()}catch{return reply({},400)}
    }
    for(let i=0;i<8;i++){
      const row=await db.prepare('SELECT rev, data FROM studio_control WHERE id=1').first()
      let state=row.data?JSON.parse(row.data):engine.initial()
      if(studio&&!engine.manager(state,user.id))return reply({studioDenied:true},403)
      if(post){
        if(!studio&&!['presence','answer','chat','react','emoji'].includes(body.action))return reply({},403)
        try{state=engine.apply(state,user,body)}catch(e){return reply({error:e.message},e.message==='Нет прав'?403:409)}
        const r=await db.prepare('UPDATE studio_control SET rev=rev+1,data=? WHERE id=1 AND rev=?').bind(JSON.stringify(state),row.rev).run()
        if(!r.meta.changes)continue
      }
      return reply(engine.view(state,user.id,Date.now(),studio))
    }
    return reply({error:'Повторите запрос'},409)
  }
}
