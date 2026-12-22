const fs=require('node:fs'),path=require('node:path')
const {DatabaseSync}=require('node:sqlite')
const createStudio=require('../studio/core.js')
const auth=require('./auth.cjs')
const root=path.resolve(__dirname,'..')
const read=file=>fs.readFileSync(path.join(root,file),'utf8')
function createApp({env=process.env,dbPath=':memory:',transport=fetch,clock=Date.now}={}){
 const origin=env.PUBLIC_ORIGIN||'http://127.0.0.1:8080'
 const url=new URL(origin)
 if(url.origin!==origin||!(url.protocol==='https:'||['127.0.0.1','localhost'].includes(url.hostname)&&url.protocol==='http:'))throw Error('Проверьте PUBLIC_ORIGIN')
 const studioHTML=read('studio/server.html'),viewerHTML=read('studio/viewer.html')
 const db=new DatabaseSync(dbPath)
 db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;'+read('studio/schema.sql'))
 const login=auth(db,env,origin,transport,clock)
 const game=createStudio(env.WFMT_OWNER_OPEN_ID||'unconfigured')
 const load=db.prepare('SELECT rev,data FROM studio_control WHERE id=1')
 const rev=db.prepare('SELECT rev FROM studio_control WHERE id=1')
 const save=db.prepare('UPDATE studio_control SET rev=rev+1,data=? WHERE id=1 AND rev=?')
 let state,version=-1
 const events=require('./events.cjs')()
 const limits=new Map()
 function limited(key,max){
  const now=clock()
  if(limits.size>5000)for(const [k,v] of limits)if(v.until<=now)limits.delete(k)
  let bucket=limits.get(key)
  if(!bucket||bucket.until<=now){bucket={until:now+10000,n:0};limits.set(key,bucket)}
  return ++bucket.n>max
 }
 function refreshState(){
  // No awaits between checking the revision and persisting a change.
  if(rev.get().rev!==version){
   const row=load.get()
   state=row.data?JSON.parse(row.data):game.initial()
   version=row.rev
  }
 }
 function room(req,studio,body){
  const user=login.session(req),now=clock()
  const api=(data,status=200)=>Response.json(data,{status})
  if(!user)return api({error:'Войдите через Lark',loginEnabled:login.enabled},401)
  if(body&&limited(user.id,90))return api({error:'Слишком часто. Подождите несколько секунд.'},429)
  refreshState()
  if(studio&&!game.manager(state,user.id))return api({error:'Нет доступа в студию',studioDenied:true},403)
  if(!studio&&body&&!['chat','answer','react','emoji'].includes(body.action))return api({error:'Нет прав'},403)
  let joined=false
  if(!body){
   const known=state.users.find(u=>u.id===user.id)
   joined=!known||now-known.seen>=45000
   if(!known||now-known.seen>=15000||known.name!==user.name||known.avatar!==user.avatar)body={action:'presence'}
  }
  if(body){
   let updated
   try{
    updated=game.apply(state,user,body,now)
   }catch(e){return api({error:e.message},e.message==='Нет прав'?403:409)}
   if(!save.run(JSON.stringify(updated),version).changes)return api({error:'Изменения не сохранены. Повторите действие.'},409)
   state=updated;version++
   if(joined||body.action!=='presence')events.changed()
  }
  const result=game.view(state,user.id,now,studio)
  result.avatar=user.avatar||''
  result.firstName=user.firstName||user.name.split(' ')[0]
  result.fullName=user.fullName||user.name
  result.loginEnabled=login.enabled
  return api(result)
 }
 async function route(req){
  const u=new URL(req.url),p=u.pathname
  if(u.origin!==origin)return Response.json({},{status:400})
  if(p==='/healthz')return Response.json({ok:!!rev.get(),larkConfigured:login.enabled,hls:fs.existsSync(path.join(root,'node_modules/hls.js/dist/hls.min.js'))})
  if(p==='/auth/lark'||p==='/auth/lark/callback'||p==='/logout'){
   const response=await login.route(req,u)
   if(p==='/logout'&&response.status===303)events.logout()
   return response
  }
  if(p==='/api/events'){
   if(req.method!=='GET')return Response.json({},{status:405})
   if(!login.session(req))return Response.json({},{status:401})
   return events.subscribe(()=>!!login.session(req))
  }
  if(p==='/api/studio'||p==='/api/room'){
   const studio=p==='/api/studio'
   if(req.method==='GET')return room(req,studio)
   if(req.method!=='POST')return Response.json({},{status:405})
   if(req.headers.get('origin')!==origin||req.headers.get('content-type')?.split(';')[0]!=='application/json')return Response.json({},{status:403})
   let b
   try{b=await req.json()}catch{return Response.json({},{status:400})}
   if(typeof b?.action!=='string')return Response.json({},{status:400})
   return room(req,studio,b)
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return Response.json({},{status:405})
  if(p==='/assets/hls.min.js'&&fs.existsSync(path.join(root,'node_modules/hls.js/dist/hls.min.js'))){
   return new Response(read('node_modules/hls.js/dist/hls.min.js'),{headers:{'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'}})
  }
  if(p==='/'||p==='/studio'){
   if(p==='/studio'){
    const user=login.session(req)
    refreshState()
    if(!user||!game.manager(state,user.id)){
     return new Response(null,{status:303,headers:{Location:user?'/':'/?studio=1'}})
    }
   }
   return new Response(p==='/studio'?studioHTML:viewerHTML,{headers:{'Content-Type':'text/html; charset=utf-8'}})
  }
  return new Response('Страница не найдена',{status:404})
 }
 return {origin,close(){events.close();db.close()},async handle(req){
  const r=await route(req)
  r.headers.set('Cache-Control','no-store')
  r.headers.set('X-Content-Type-Options','nosniff')
  r.headers.set('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
  r.headers.set('Referrer-Policy','same-origin')
  return r
 }}
}
module.exports=createApp
