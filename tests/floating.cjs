const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const helpers=require('./dock.cjs')
const html=fs.readFileSync('preview/quiz-bottom.html','utf8')
const code=html.split('<script>')[1].split('</script>')[0]
for(const id of ['chatGrip','chatTop','chatBottom'])assert.ok(html.includes('id="'+id+'"'))
assert.match(html,/grid-area:1\/2;align-self:stretch;min-height:0;height:auto;contain:size/)
assert.match(html,/\.player \.flights\{inset:auto 0 0;height:25%/)
assert.doesNotMatch(html,/@keyframes rise/)
assert.doesNotMatch(html,/<\/h1><small>WFMT/)
assert.match(html,/\.composer form\{border:0;/)
const listeners={}
const ctx=vm.createContext({nodes:{},listeners,clearTimeout(){},console,assert})
const run=src=>vm.runInContext(src,ctx,{timeout:1500})
run(helpers+ `
document.addEventListener=(k,fn)=>listeners[k]=fn
document.documentElement.dataset.skin='digest'
document.fullscreenEnabled=true
document.documentElement.requestFullscreen=async()=>{document.fullscreenElement=document.documentElement}
document.exitFullscreen=async()=>{document.fullscreenElement=null;listeners.fullscreenchange()}
`+code+`
const panel=$('aside'),head=$('.tabs'),upper=$('#chatTop'),lower=$('#chatBottom')
const style={}
panel.style.setProperty=(k,v)=>style[k.slice(8)]=parseInt(v,10)
function ptr(n,x,y){
 return {pointerId:n,button:0,isPrimary:true,clientX:x,clientY:y,target:{closest:()=>null},preventDefault(){}}
}
function dragBy(node,x,y){
 node.setPointerCapture=n=>node.captured=n
 node.hasPointerCapture=n=>node.captured===n
 node.releasePointerCapture=n=>node.captured=null
 node.pointerdown(ptr(1,0,0))
 node.pointermove(ptr(1,x,y))
 node.pointerup(ptr(1,x,y))
 assert.equal(node.captured,null)
}
function inside(){
 assert.ok(style.left>=0&&style.top>=0)
 assert.ok(style.left+style.width<=innerWidth&&style.top+style.height<=innerHeight)
}
expand()
assert.equal(document.fullscreenElement,document.documentElement)
assert.equal(document.documentElement.dataset.floating,'on')
assert.equal(style.width,356)
assert.equal(style.left,1070)
assert.equal(style.top,14)
inside()
dragBy(head,-400,100)
assert.equal(style.left,670)
assert.equal(style.top,114)
$('#chatGrip').onclick({detail:1})
assert.equal(style.left,670)
const startingHeight=style.height
dragBy(lower,0,100)
assert.equal(style.height,startingHeight+100)
dragBy(upper,0,55)
assert.equal(style.top,169)
assert.equal(style.height,startingHeight+45)
dragBy(upper,0,3000)
assert.equal(style.height,222)
dragBy(head,-3000,-3000)
assert.equal(style.top,14)
assert.equal(style.left,14)
dragBy(lower,0,4000)
assert.equal(style.height,872)
inside()
dragBy(lower,0,-380)
dragBy(head,4000,4000)
assert.equal(style.left,1070)
assert.equal(style.top+style.height,886)
$('#chatGrip').keydown({key:'ArrowLeft',preventDefault(){}})
assert.equal(style.left,1060)
head.pointerdown(ptr(3,40,40))
head.pointercancel(ptr(3,40,40))
head.pointermove(ptr(3,140,40))
assert.equal(style.left,1060)
for(const [w,h] of [[390,844],[844,390],[320,220],[1024,768],[1440,900]]){
 innerWidth=w;innerHeight=h;window.resize();inside()
}
togglePanel()
assert.equal($('#reopen').hidden,false)
jumpToQuiz()
assert.equal($('#reopen').hidden,true)
assert.equal(document.documentElement.dataset.floating,'on')
assert.equal(composer.hidden,true)
choose(1);recordAnswer(choice)
assert.equal(composer.hidden,false)
assert.equal(document.documentElement.dataset.floating,'on')
draft='Останется после выхода'
document.exitFullscreen()
assert.equal(document.documentElement.dataset.floating,'off')
assert.equal(draft,'Останется после выхода')
document.fullscreenEnabled=false
togglePanel();expand()
assert.equal($('main').classList.contains('closed'),false)
assert.equal(document.documentElement.dataset.floating,'on')
const log=$('#feed')
log.clientHeight=100
log.getBoundingClientRect=()=>({height:100})
panel.getBoundingClientRect=()=>({height:222})
log.lastElementChild={classList:{contains:c=>c==='msg'},getBoundingClientRect:()=>({height:136})}
const getComputedStyle=()=>({paddingTop:'10px',paddingBottom:'10px'})
dragBy(lower,0,-2000)
assert.equal(style.height,278)
log.lastElementChild.getBoundingClientRect=()=>({height:1100})
window.resize()
assert.equal(style.height,innerHeight-28)
inside()
const selectNode=document.querySelector
document.querySelector=selector=>selector==='dialog[open]'?null:selectNode(selector)
onkeydown({key:'Escape'})
`)
run(`
assert.equal($('section').classList.contains('expanded'),false)
assert.equal($('main').classList.contains('closed'),true)
assert.equal(document.documentElement.dataset.floating,'off')
`)
console.log('PASS floating chat drag, top/bottom resize, clamping, keyboard, quiz, fullscreen exit, fallback and sizing constraints')
