const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const make=require('../server/app.cjs')
const origin='https://test.invalid'
const env={PUBLIC_ORIGIN:origin,LARK_APP_ID:'test',LARK_APP_SECRET:'test-only',LARK_TENANT_KEY:'tenant',WFMT_OWNER_OPEN_ID:'owner'}
function fixture(dbPath){
 let now=Date.now(),app
 const challenges=new Map()
 async function transport(url,opts){
  if(url.endsWith('/v2/oauth/token')){
   const data=JSON.parse(opts.body)
   assert.equal(data.client_id,env.LARK_APP_ID)
   assert.equal(data.client_secret,env.LARK_APP_SECRET)
   assert.equal(data.redirect_uri,origin+'/auth/lark/callback')
   assert.equal(createHash('sha256').update(data.code_verifier).digest('base64url'),challenges.get(data.code))
   if(data.code==='error')return Response.json({code:100})
   return Response.json({code:0,access_token:data.code})
  }
  assert.equal(url,'https://open.larksuite.com/open-apis/authen/v1/user_info')
  const id=opts.headers.Authorization.slice(7)
  return Response.json({code:0,data:{open_id:id,name:'Профиль '+id,avatar_url:'https://example.invalid/a.png',tenant_key:id==='external'?'other':'tenant'}})
 }
 function open(){app=make({env,transport,dbPath,clock:()=>now})}
 open()
 function client(){
  const jar=new Map()
  async function send(path,body,headers={},method=body?'POST':'GET'){
   const cookie=[...jar.entries()].map(([k,v])=>k+'='+v).join('; ')
   const res=await app.handle(new Request(origin+path,{method,body:body?JSON.stringify(body):undefined,headers:{origin,cookie,'content-type':'application/json',...headers}}))
   for(const c of res.headers.getSetCookie()){
    assert.match(c,/Secure/);assert.match(c,/HttpOnly/);assert.match(c,/SameSite=Lax/)
    const [k,v]=c.split(';')[0].split('=')
    if(v)jar.set(k,v);else jar.delete(k)
   }
   return res
  }
  async function api(body,status=200,path='/api/room'){
   const r=await send(path,body)
   const v=await r.json()
   assert.equal(r.status,status,JSON.stringify(v).slice(0,250))
   return v
  }
  async function begin(id,studio=false){
   const r=await send('/auth/lark'+(studio?'?studio=1':''))
   assert.equal(r.status,303)
   const u=new URL(r.headers.get('location'))
   assert.equal(u.origin,'https://accounts.larksuite.com')
   assert.equal(u.searchParams.get('code_challenge_method'),'S256')
   challenges.set(id,u.searchParams.get('code_challenge'))
   return '/auth/lark/callback?state='+u.searchParams.get('state')+'&code='+id
  }
  async function login(id){
   const path=await begin(id),r=await send(path)
   assert.equal(r.headers.get('location'),'/')
   return path
  }
  const studio=(body,status)=>api(body,status,'/api/studio')
  async function act(action,options={},status){
   const s=status===403?await api():await studio()
   return studio({action,version:s.version,round:s.quiz?.id||s.rounds?.at(-1)?.id,...options},status)
  }
  return {api,studio,send,begin,login,act,jar}
 }
 return {client,dispatch:(req,res)=>require('../server/start.cjs')(app)(req,res),advance:n=>now+=n,close:()=>app.close(),restart:()=>{app.close();open()}}
}
module.exports={fixture,env,origin}
