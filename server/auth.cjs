const {randomBytes,createHash}=require('node:crypto')
const token=()=>randomBytes(32).toString('base64url')
const hash=value=>createHash('sha256').update(value).digest('base64url')
const json=(data,status=200)=>Response.json(data,{status})
const cookie=(req,name)=>req.headers.get('cookie')?.split(/;\s*/).find(v=>v.startsWith(name+'='))?.slice(name.length+1)||''
function auth(db,env,origin,transport,clock){
 const {LARK_APP_ID:client_id,LARK_APP_SECRET:client_secret,LARK_TENANT_KEY:tenant}=env
 const enabled=!!(client_id&&client_secret&&tenant&&env.WFMT_OWNER_OPEN_ID)
 const secure=origin.startsWith('https:')
 const prefix=secure?'__Host-wfmt-':'wfmt-'
 const redirect_uri=origin+'/auth/lark/callback'
 const set=(name,value,seconds)=>prefix+name+'='+value+'; Max-Age='+seconds+'; Path=/; HttpOnly; SameSite=Lax'+(secure?'; Secure':'')
 const redirect=(location,...cookies)=>{
  const res=new Response(null,{status:303,headers:{location}})
  for(const c of cookies)res.headers.append('Set-Cookie',c)
  return res
 }
 db.exec(`CREATE TABLE IF NOT EXISTS logins (nonce TEXT PRIMARY KEY,browser TEXT,verifier TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY, profile TEXT, expires INTEGER);`)
 function session(req){
  if(!enabled)return null
  const key=hash(cookie(req,prefix+'sid'))
  const row=db.prepare('SELECT profile FROM sessions WHERE key=? AND expires>?').get(key,clock())
  return row?JSON.parse(row.profile):null
 }
 async function route(req,url){
  const path=url.pathname
  if(path==='/logout'){
   if(req.method!=='POST'||req.headers.get('origin')!==origin)return json({},403)
   db.prepare('DELETE FROM sessions WHERE key=?').run(hash(cookie(req,prefix+'sid')))
   return redirect('/',set('sid','',0))
  }
  if(req.method!=='GET')return json({},405)
  if(!enabled)return new Response('Вход через Lark ещё не настроен.',{status:503})
  if(path==='/auth/lark'){
   const nonce=(url.searchParams.get('studio')==='1'?'studio-':'')+token(),verifier=token(),browser=token()
   db.prepare('DELETE FROM logins WHERE expires<=?').run(clock())
   db.prepare('DELETE FROM sessions WHERE expires<=?').run(clock())
   db.prepare('INSERT INTO logins VALUES (?,?,?,?)').run(nonce,hash(browser),verifier,clock()+300000)
   const params=new URLSearchParams({client_id,redirect_uri,response_type:'code',state:nonce,code_challenge:hash(verifier),code_challenge_method:'S256'})
   return redirect('https://accounts.larksuite.com/open-apis/authen/v1/authorize?'+params,set('flow',browser,300))
  }
  if(path!=='/auth/lark/callback')return json({},404)
  const state=url.searchParams.get('state'),code=url.searchParams.get('code')
  const flow=db.prepare('DELETE FROM logins WHERE nonce=? AND browser=? AND expires>? RETURNING verifier')
   .get(state,hash(cookie(req,prefix+'flow')),clock())
  const fail=reason=>redirect('/?login='+reason,set('flow','',0))
  if(!flow)return new Response('Ссылка устарела. Начните вход снова.',{status:400})
  if(!code||url.searchParams.has('error'))return fail('cancelled')
  const lark=async(path,options)=>{
   const r=await transport('https://open.larksuite.com/open-apis/authen/'+path,{...options,redirect:'error',signal:AbortSignal.timeout(10000)})
   if(!r.ok)throw Error('Lark')
   const data=await r.json()
   if(data.code||data.error)throw Error('Lark')
   return data
  }
  try{
   const t=await lark('v2/oauth/token',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'authorization_code',client_id,client_secret,code,redirect_uri,code_verifier:flow.verifier})})
   if(!t.access_token)return fail('failed')
   const {data:u}=await lark('v1/user_info',{headers:{Authorization:'Bearer '+t.access_token}})
   if(!u||u.tenant_key!==tenant)return fail('tenant')
   if(typeof u.open_id!=='string'||!u.open_id||typeof u.name!=='string'||!u.name.trim())return fail('profile')
   const avatar=[u.avatar_thumb,u.avatar_url].find(v=>typeof v==='string'&&v.length<=2048&&v.startsWith('https://'))||''
   const fullName=typeof u.family_name==='string'&&typeof u.given_name==='string'&&u.family_name.trim()&&u.given_name.trim()
    ?u.family_name.trim()+' '+u.given_name.trim():u.name.trim()
   const firstName=typeof u.given_name==='string'?u.given_name.trim().slice(0,120):''
   const profile={id:u.open_id,firstName,name:u.name.trim().slice(0,120),fullName:fullName.slice(0,120),avatar}
   const sid=token()
   db.prepare('DELETE FROM sessions WHERE key=?').run(hash(cookie(req,prefix+'sid')))
   db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(sid),JSON.stringify(profile),clock()+8*3600000)
   return redirect(state.startsWith('studio-')?'/studio':'/',set('flow','',0),set('sid',sid,28800))
  }catch{return fail('failed')}
 }
 return {session,route,enabled}
}
module.exports=auth
