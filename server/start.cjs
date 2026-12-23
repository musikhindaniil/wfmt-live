const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {Readable}=require('node:stream')
const {pipeline}=require('node:stream/promises')
const createApp=require('./app.cjs')
function listener(app){
 return async(req,res)=>{
  try{
   if(!req.url.startsWith('/')||req.url.startsWith('//')){res.writeHead(400).end();return}
   const chunks=[]
   let length=0
   for await(const piece of req){
    length+=piece.length
    if(length>(req.url==='/api/studio'?131072:32768)){res.writeHead(413,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Файл слишком большой'}));return}
    chunks.push(piece)
   }
   const body=['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)
   const request=new Request(app.origin+req.url,{method:req.method,headers:req.headers,body})
   const out=await app.handle(request)
   for(const [name,value] of out.headers)if(name!=='set-cookie')res.setHeader(name,value)
   const cookies=out.headers.getSetCookie()
   if(cookies.length)res.setHeader('Set-Cookie',cookies)
   res.writeHead(out.status)
   if(out.headers.get('content-type')?.startsWith('text/event-stream')){
    await pipeline(Readable.fromWeb(out.body),res)
    return
   }
   res.end(req.method==='HEAD'?undefined:Buffer.from(await out.arrayBuffer()))
  }catch{if(res.headersSent||res.destroyed){res.destroy();return}res.writeHead(500,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Ошибка сервера'}))}
 }
}
module.exports=listener
if(require.main===module){
 process.umask(0o077)
 const dir=path.resolve(__dirname,'../data')
 fs.mkdirSync(dir,{recursive:true})
 const app=createApp({dbPath:path.join(dir,'live.sqlite')})
 const server=http.createServer(listener(app))
 server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('WFMT Live',app.origin))
 for(const sig of ['SIGTERM','SIGINT'])process.once(sig,()=>{server.close(()=>app.close());server.closeAllConnections()})
}
