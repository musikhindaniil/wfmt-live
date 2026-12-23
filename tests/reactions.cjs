const assert=require('assert'),html=require('fs').readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8'),js=html.split('<script>')[1].split('</script>')[0],nodes={}
function mock(){const set=new Set();return {classList:{contains:k=>set.has(k),remove:k=>set.delete(k),add:k=>set.add(k),toggle(k,on=!set.has(k)){on?set.add(k):set.delete(k);return on}},showModal(){this.open=true},close(){this.open=false},focus(){},children:[],append(el){this.children.push(el);el.remove=()=>this.children=this.children.filter(o=>o!==el)},style:{setProperty(){}},addEventListener(k,v){this[k]=v},scrollIntoView(){},setAttribute(k,v){this[k]=v}}}
const innerWidth=1440,matchMedia=()=>({matches:false,addEventListener(){}}),document={documentElement:{dataset:{}},createElement:mock,querySelector:s=>nodes[s]??=mock(),querySelectorAll:()=>[],addEventListener(){}},window={addEventListener(){},scrollTo(){}},location={protocol:'file:'},setInterval=()=>{},setTimeout=()=>{}
assert(!html.includes('id="quiz"'));assert(html.includes('id="invite" role="status" hidden'))
const FormData=class{get(){return '12'}}
eval(js+`
assert.equal(nodes.main.className,'side');narrow.matches=true;layout(-1);assert.equal(nodes.main.className,'below')
setTheme(true);assert.equal(document.documentElement.dataset.theme,'dark');setTheme(false);assert.equal(document.documentElement.dataset.theme,'light')
expand();assert(nodes['#playerSlot'].children.includes(nodes['#reactionDock']));expand();assert(nodes['#playerSlot'].children.includes(nodes['#reactionDock']))
for(let j=0;j<10;j++){toggleEmoji(1,j);assert(chips(1,0).includes(reactions[j][0]))}
for(let j=0;j<10;j++)toggleEmoji(1,j);assert.equal(chips(1,0),'')
audience();assert(nodes.dialog.innerHTML.includes('1060'));dismiss()
assert.equal(q,-1);assert(!$('#sheet').open)
for(let i=0;i<3;i++){
 layout(i);theater();assert($('main').classList.contains('theater'));theater()
 scenario(String(i));assert(!$('#invite').hidden);assert(!$('#sheet').open);assert(!$('#questionBody').innerHTML)
 minimizeQuiz();joinQuiz();assert($('#sheet').open);assert($('#questionBody').innerHTML.includes(questions[i]))
 if(!logged){auth();login(true)}
 assert($('#questionBody').innerHTML.includes(['type="radio"','type="text"','type="number"'][i]))
 closeQuiz();assert(!$('#invite').hidden);joinQuiz()
 submitAnswer({preventDefault(){}});assert($('#questionBody').innerHTML.includes('Ответ принят'));closeQuiz();assert($('#invite').hidden)
 scenario('off');assert.equal(q,-1)
}
scenario('stop');assert($('#composer').innerHTML.includes('приостановил'));scenario('1');scenario('open');assert(!$('#invite').hidden);scenario('off');assert($('#invite').hidden)
console.log('passed')
`)
const meta=html.split('<div class="status row">')[1].split('<div class="center"')[0]
assert(!html.includes('id="stats"'));assert(meta.includes('1 248'));assert(meta.includes('LIVE'));assert(!html.includes('<div class="meta">'));assert(!html.includes('id="react"'))
const layer=nodes['.flights'],menu=nodes['#emojis'],trigger=nodes['#reactionTrigger']
assert.equal(menu.children.length,10)
assert.equal(nodes.main.className,'below')
for(let btn of [...menu.children,menu.children[0]]){
 nodes['#palette'].hidden=true
 trigger.onclick({detail:1,pointerType:'touch'})
 assert(!nodes['#palette'].hidden)
 btn.onclick()
 assert(nodes['#palette'].hidden)
 assert.equal(layer.children.at(-1).textContent,btn.textContent)
}
assert.equal(layer.children.length,11)
layer.children.forEach(n=>n.animationend())
assert.equal(layer.children.length,0)
console.log('below, touch, repeat, cleanup OK')
