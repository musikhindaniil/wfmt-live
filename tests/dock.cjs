// Run from workspace root with node wfmt/tests/qa-live.cjs. Unit tests only.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync(require('node:path').join(__dirname,'../preview/quiz-bottom.html'),'utf8')
const code=html.split('<script>')[1].split('</script>')[0]
const helpers=`function mock(){const set=new Set();return {classList:{contains:k=>set.has(k),remove:k=>set.delete(k),add:k=>set.add(k),toggle(k,on=!set.has(k)){on?set.add(k):set.delete(k);return on}},showModal(){this.open=true},close(){this.open=false},focus(){},children:[],querySelectorAll:()=>[],querySelector:()=>mock(),prepend(){},after(){},hasAttribute:()=>false,append(el){this.children.push(el);el.remove=()=>this.children=this.children.filter(o=>o!==el)},style:{setProperty(){}},addEventListener(k,v){this[k]=v},scrollIntoView(){},setAttribute(k,v){this[k]=v}}}
let innerWidth=1440,innerHeight=900;const matchMedia=()=>({matches:false,addEventListener(){}}),document={body:{},documentElement:{dataset:{}},createElement:mock,querySelector:s=>nodes[s]??=mock(),querySelectorAll:()=>[],addEventListener(){}},window={addEventListener(k,fn){this[k]=fn},scrollTo(){}},location={protocol:'file:'},setInterval=()=>{},setTimeout=(fn,ms)=>{if(ms===2300)expireNotice=fn};let expireNotice
`
assert.ok(html.includes('id="quizJump"'))
module.exports=helpers
if(require.main===module)vm.runInNewContext(helpers+`
const event={preventDefault(){}}
document.documentElement.dataset.skin='digest'
`+code+`
assert.equal(composer.hidden,true)
assert.equal(dock.hidden,false)
assert.equal($('#quizJump').hidden,false)
narrow.matches=true;layout(-1)
assert.equal($('main').className,'below')
expand()
assert.ok($('section').classList.contains('expanded'))
jumpToQuiz()
assert.ok($('section').classList.contains('expanded'))
expand()
assert.equal(composer.hidden,true)
assert.ok(dock.innerHTML.includes('12 городов'))
draft='черновик'
send(event)
assert.equal(messages.length,6)
assert.equal(draft,'черновик')
choose(1)
assert.equal(composer.hidden,true)
assert.equal(choice,'12 городов')
assert.ok(!answers[0])
send(event)
assert.equal(messages.length,6)
assert.equal(draft,'черновик')
recordAnswer(choice)
assert.equal(answers[0],'12 городов')
assert.equal(composer.hidden,false)
assert.equal(dock.hidden,true)
assert.equal($('#quizJump').hidden,true)
assert.ok($('#toast').textContent.includes('Ответ принят'))
expireNotice()
assert.equal($('#toast').hidden,true)
send(event)
assert.equal(messages.length,7)
draft='мой текст'
scenario('0')
choose(0)
assert.equal(composer.hidden,true)
deadline=Date.now()-1
drawClock()
assert.equal(composer.hidden,false)
assert.equal(draft,'мой текст')
assert.equal(dock.hidden,true)
scenario('0')
scenario('off')
assert.equal(composer.hidden,false)
assert.equal(draft,'мой текст')
console.log('PASS chat blocked through selection / draft / transient receipt / timeout / early stop')
`,{assert,nodes:{},clearTimeout(){},console},{timeout:1500})
