const assert=require('node:assert/strict')
const fs=require('node:fs')
const read=file=>fs.readFileSync(file,'utf8')
const rules=read('studio/controls.css')
for(const file of ['studio-demo.html','WFMT-Live.html','studio/server.html','studio/viewer.html','preview/quiz-bottom.html']){
 assert.ok(read(file).includes(rules),file+' is missing shared button states')
}
const palette=(css,selector)=>{
 const start=css.indexOf(selector+'{')
 assert.ok(start>=0,selector)
 return Object.fromEntries(Array.from(css.slice(start,css.indexOf('}',start)).matchAll(/--([\w-]+):\s*(#[\da-f]+|white)/gi),m=>[m[1],m[2]]))
}
function luminance(hex){
 let raw=hex==='white'?'fff':hex.slice(1)
 if(raw.length===3)raw=raw.replace(/./g,'$&$&')
 assert.equal(raw.length,6)
 return raw.match(/../g).reduce((sum,c,i)=>{
  const x=parseInt(c,16)/255
  return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
 },0)
}
const digest=read('studio/digest.css')
for(const theme of ['dark','light'])for(const skin of ['standard','digest']){
 const mode='[data-theme='+theme+']'
 const tokens={...palette(rules,':root')}
 const add=(css,selector)=>Object.assign(tokens,palette(css,selector))
 if(theme==='dark')add(rules,':root'+mode)
 if(skin==='digest'){
  add(digest,':root[data-skin=digest]')
  if(theme==='light')add(digest,':root[data-skin=digest]'+mode)
  add(rules,':root[data-skin=digest]'+mode)
 }else{
  if(theme==='dark')add(read('studio/host.css'),':root[data-skin=standard]'+mode)
  add(rules,':root[data-skin=standard]'+mode+' body.studio')
 }
 for(const [fg,bg,min=4.5] of [
  ['ink','soft'],['ink','hover'],['ink','pressed-bg'],['inverse','action'],
  ['inverse','action-hover'],['inverse','action-down'],['muted','soft'],
  ['inactive-ink','inactive-bg'],['focus-ring','paper',3],['focus-ring','soft',3]
 ]){
  const a=luminance(tokens[fg]),b=luminance(tokens[bg])
  assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=min,[theme,skin,fg,bg].join(' '))
 }
}
assert.ok(rules.includes('#chatChannels button[aria-pressed=false]:hover{color:var(--ink);background:var(--hover)}'))
console.log('PASS shared button styles and contrast of four studio palettes')
