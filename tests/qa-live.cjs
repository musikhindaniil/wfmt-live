// Run from workspace root with node wfmt/tests/qa-live.cjs. Unit tests only.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8')
const code=html.split('<script>')[1].split('</script>')[0]
const helpers=`function mock(){const set=new Set();return {classList:{contains:k=>set.has(k),remove:k=>set.delete(k),add:k=>set.add(k),toggle(k,on=!set.has(k)){on?set.add(k):set.delete(k);return on}},showModal(){this.open=true},close(){this.open=false},focus(){},children:[],append(el){this.children.push(el);el.remove=()=>this.children=this.children.filter(o=>o!==el)},style:{setProperty(){}},addEventListener(k,v){this[k]=v},scrollIntoView(){},setAttribute(k,v){this[k]=v}}}
const innerWidth=1440,matchMedia=()=>({matches:false,addEventListener(){}}),document={documentElement:{dataset:{}},createElement:mock,querySelector:s=>nodes[s]??=mock(),querySelectorAll:()=>[],addEventListener(){}},window={addEventListener(){},scrollTo(){}},location={protocol:'file:'},setInterval=()=>{},setTimeout=()=>{}
`
let count=0,failed=0
function test(title,body){
 try{
 vm.runInNewContext(helpers+`
 let answer='',saved={},event={preventDefault(){}}
 const FormData=class{get(){return answer}},localStorage={setItem(k,v){saved[k]=v},getItem(k){return saved[k]}}
 `+code+'\n'+body,{assert,nodes:{},clearTimeout(){},console},{timeout:1500})
 count++;console.log('PASS',title)
 }catch(e){failed++;console.log('FAIL',title,e.message)}
}
test('guest cannot post',"draft='hi';send(event);assert.equal(messages.length,6)")
test('whitespace',"login(true);draft='  ';send(event);assert.equal(messages.length,6)")
test('500 characters',"login(true);draft='я'.repeat(500);send(event);assert.equal(messages.at(-1)[1].length,500)")
test('escape and trim',"login(true);draft='  <b>& 🔥  ';send(event);assert.ok($('#feed').innerHTML.includes('&lt;b&gt;&amp; 🔥'));assert.equal(draft,'')")
test('double send',"login(true);draft='hi';send(event);send(event);assert.equal(messages.length,7)")
test('pause and resume',"login(true);draft='hi';scenario('stop');send(event);assert.equal(messages.length,6);scenario('open');send(event);assert.equal(messages.length,7)")
test('logout clears draft',"login(true);draft='private';login(false);login(true);assert.equal($('#message').value,'')")
test('restore chat',"togglePanel();assert.equal($('#reopen').hidden,false);togglePanel();assert.equal($('#reopen').hidden,true)")
test('reaction counter undo',"toggleEmoji(0,0);assert.ok(chips(0,6).includes('❤️ 7'));toggleEmoji(0,0);assert.ok(chips(0,6).includes('❤️ 6'))")
test('theme persistence write',"setTheme(true);assert.equal(saved['wfmt-theme'],'dark')")
test('player labels',"playing=false;muted=false;player();assert.equal($('#play').title,'Продолжить');assert.equal($('#sound').title,'Выключить звук')")
test('guest quiz prompt',"scenario('0');joinQuiz();assert.ok($('#questionBody').innerHTML.includes('Войти через Lark'));assert.ok(!$('#questionBody').innerHTML.includes('name=\"answer\"'))")
test('cancel and return',"scenario('1');joinQuiz();$('#sheet').oncancel(event);assert.equal($('#invite').hidden,false);joinQuiz();assert.ok($('#sheet').open)")
test('stop during question',"scenario('1');joinQuiz();scenario('off');assert.equal($('#sheet').open,false);assert.ok($('#invite').hidden);assert.equal($('#questionBody').innerHTML,'')")
test('blank answer',"login(true);scenario('1');joinQuiz();answer='   ';submitAnswer(event);assert.ok(!answers[1]);assert.equal($('#toast').textContent,'Введите ответ')")
test('zero answer',"login(true);scenario('2');joinQuiz();answer='0';submitAnswer(event);assert.ok($('#questionBody').innerHTML.includes('Ответ принят'))")
test('hide answered invitation',"login(true);scenario('1');joinQuiz();answer='Да';submitAnswer(event);closeQuiz();assert.ok($('#invite').hidden)")
test('repeat round',"login(true);scenario('1');joinQuiz();answer='Да';submitAnswer(event);scenario('off');scenario('1');joinQuiz();assert.ok(!answers[1]);assert.ok($('#questionBody').innerHTML.includes('Ваш ответ'))")
test('chat while quiz open',"login(true);scenario('2');joinQuiz();scenario('stop');assert.ok($('#sheet').open);assert.equal(q,2)")
test('switch question',"scenario('1');joinQuiz();scenario('2');assert.ok(!$('#sheet').open);assert.ok(!$('#invite').hidden);assert.equal(q,2)")
console.log({passed:count,failed});process.exitCode=Number(failed>0)
