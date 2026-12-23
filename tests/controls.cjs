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
  add(read('studio/host.css'),':root[data-skin=standard]'+mode)
  add(rules,':root[data-skin=standard]'+mode+' body.studio')
 }
 for(const [fg,bg,min=4.5] of [
  ['ink','paper'],['muted','paper'],['ink','soft'],['ink','hover'],['ink','pressed-bg'],['inverse','action'],
  ['inverse','action-hover'],['inverse','action-down'],['muted','soft'],
  ['inactive-ink','inactive-bg'],['focus-ring','paper',3],['focus-ring','soft',3]
 ]){
  const a=luminance(tokens[fg]),b=luminance(tokens[bg])
  assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=min,[theme,skin,fg,bg].join(' '))
 }
}
// The transparent headers and archive metadata sit on the actual page, not --paper.
const contrast=(fg,bg)=>{const a=luminance(fg),b=luminance(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
const assertContrast=(fg,bg,min=4.5)=>assert.ok(contrast(fg,bg)>=min,`${fg} on ${bg}: ${contrast(fg,bg).toFixed(2)}`)
const blendWhite=(hex,alpha)=>'#'+hex.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*(1-alpha)+255*alpha).toString(16).padStart(2,'0')).join('')
for(const [fg,muted,bg] of [['#17191c','#474b52','#f5f6f8'],['#f4f4f7','#bfc0cb','#141518']]){
 assertContrast(fg,bg);assertContrast(muted,bg)
}
const gradientColors=(css,key)=>Array.from(css.matchAll(new RegExp('--'+key+':([^;\\n]+)','g')),m=>[...m[1].matchAll(/#[a-f0-9]{6}/gi)].map(c=>c[0]))
const sky=gradientColors(digest,'sky');assert.equal(sky.length,2)
for(const bg of sky[0]){for(const surface of [bg,blendWhite(bg,.10)]){assertContrast('#ffffff',surface);assertContrast('#ece7ff',surface)}}
for(const bg of sky[1]){assertContrast('#17154b',bg);assertContrast('#514d83',bg)}
for(const bg of gradientColors(rules,'avatar-bg')[0])assertContrast('#fff',bg)
const shared=palette(rules,':root');assertContrast(shared['live-badge-ink'],shared['live-badge-bg'])
for(const mode of ['dark','light']){
 const host=palette(read('studio/host.css'),':root[data-skin=standard][data-theme='+mode+']')
 for(const token of ['paper','ink','muted','line','edge','soft','hover','action','inverse','player'])assert.ok(host[token],mode+' missing '+token)
}
assert.ok(rules.includes('#chatChannels button[aria-pressed=false]:hover{color:var(--ink);background:var(--hover)}'))
console.log('PASS shared button styles and contrast of four studio palettes')
