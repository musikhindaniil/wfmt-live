const fs=require('node:fs')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const themes=require('./themes.json')
let stars='<svg xmlns="http://www.w3.org/2000/svg" width="760" height="488">'
for(let i=0;i<63;i++){
 const x=(i*257+32)%757,y=(i*i*17+i*43+24)%479
 stars+=i%7?'<circle fill="white" opacity="'+(.23+i%6*.13)+'" cx="'+x+'" cy="'+y+'" r="'+(.7+i%4*.45)+'"/>':'<path transform="translate('+x+' '+y+') scale('+(.4+i%5*.15)+')" fill="white" d="M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10"/>'
}
const pageStars=stars.replace(/opacity="[\d.]+"/g,'opacity=".10"').replace(/<path /g,'<path opacity=".10" ')
const starImage=s=> 'url("data:image/svg+xml;base64,'+Buffer.from(s+'</svg>').toString('base64')+'")'
const css=':root{--stars:'+starImage(stars)+';--page-stars:'+starImage(pageStars)+'}\n'+themes.filter(t=>t.id!=='standard').map(t=>read(t.id+'.css')).join('\n')
const media=read('media.js')
const icons=read('icons.css')+read('controls.css')
const chevron='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
const viewer=read('../dist/index.html').replace('<html lang="ru">','<html lang="ru" data-skin="standard">')
 .replace(/@keyframes rise\{[\s\S]*?\n\}/,'')
 .replace('animation:rise var(--flight-duration) ease-out both','')
 .replace("if(location.protocol!=='file:')history.replaceState","if(false)history.replaceState")
 .replace("const $=s=>", "const connected=false;let fly,posting=false;const $=s=>")
 .replace(/<button class="count" onclick="audience\(\)"[^>]*>(.*?)<\/button>/,'<span class="count row" aria-label="Сейчас смотрят">$1</span>')
 .replace(/function auth\(\)\{.*\n/,"function auth(){}\n")
 .replace(/function profile\(\)\{.*\n/,"function profile(){$('#profile').innerHTML='<span class=\"avatar\">А</span>'}\n")
 .replace(/function audience\(\)\{.*\n/,'')
 .replace(" function sendEmoji(emoji){"," fly=sendEmoji;function sendEmoji(emoji,delay=0){")
 .replace("item.style.left=(59+Math.random()*25)", "item.style.left=(82+Math.random()*14)")
 .replace("  item.className='flight'", "  item.className='flight';item.style.setProperty('--delay',delay+'ms')")
 .replace(/function expand\(\)\{[\s\S]*?\n\}\nfunction positionDock/,'function positionDock')
 .replace('<aside><div class="tabs">','<aside><div class="tabs"><button type="button" id="chatGrip" aria-label="Переместить чат стрелками. Нажать для сброса" title="Перетащите за шапку или используйте стрелки. Нажмите для сброса"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v1m6-1v1M9 11.5v1m6-1v1M9 18v1m6-1v1"/></svg></button>')
 .replace('</aside></main>','<button type="button" id="chatBottom" class="heightGrip" aria-label="Высота чата, нижний край" title="Потяните нижний край или используйте стрелки вверх и вниз"></button></aside></main>')
 .replace("function togglePanel(){$('#reopen').hidden=!$('main').classList.toggle('closed')}", "function togglePanel(){hidePicker();$('#reopen').hidden=!$('main').classList.toggle('closed');if($('#reopen').hidden)floatingChat.resize()}")
 .replace("function layout(n){automatic=", "function layout(n){const keepClosed=$('section').classList.contains('expanded')&&$('main').classList.contains('closed');automatic=")
 .replace("$('#reopen').hidden=true;document.querySelectorAll", "if(keepClosed)$('main').classList.add('closed');$('#reopen').hidden=!keepClosed;document.querySelectorAll")
 .replace("   sendEmoji(emoji)", "   if(connected)post({action:'emoji',room:room.room,emoji:reactions.findIndex(r=>r[0]===emoji)});else sendEmoji(emoji)")
 .replace("n.split(' ').map(x=>x[0]).join('')","esc(Array.from(n.trim())[0]?.toLocaleUpperCase('ru')||'')")
 .replace("<b>'+n+'</b>","<b>'+esc(n)+'</b>")
 .replace("от '+n+'","от '+esc(n).replaceAll('\"','&quot;')+'")
 .replace('</div></div></div>\n<div class="center" id="screen">','</div></div><button type="button" id="quizJump" onclick="jumpToQuiz()" hidden>К квизу</button></div>\n<div class="center" id="screen">')
 .replace('<div class="composer"','<div id="quizDock" aria-live="polite" hidden></div><div class="composer"')
 .replace('oninput="draft=this.value"', 'oninput="draft=this.value;syncSendButton()"')
 .replace("if($('#message'))$('#message').value=draft}", "if($('#message'))$('#message').value=draft;syncSendButton()}")
 .replace("draft='';$('#message').value='';chat();", "draft='';$('#message').value='';syncSendButton();chat();")
 .replace('if(paused||!logged||!draft.trim())','if(blocked()||paused||!logged||!draft.trim())')
 .replace(/function login\(v\)\{.*\n/,'')
 .replace(/const questions=[\s\S]*?\nlayout\(\(/,()=>`const questions=['Сколько городов участвовало в нашей конференции?','Какую тему обсудим в следующий раз?','Сколько было участников?']
 const optionsList=['8 городов','12 городов','16 городов']
 ${read('dock.js')}
 ${read('floating.js')}
layout((`)
 .replace('</style>',()=>css+read('dock.css')+read('floating.css')+read('player-meta.css')+icons+'\nfooter,.version{display:none!important}@media(max-width:470px){.account .outline{font-size:12px;padding:6px}.logo span{display:none}}body{padding-bottom:0}#invite{bottom:20px}</style>')
 .replace(/<\/h1><small>WFMT[^<]*<\/small>/,'</h1>')
 .replace('Общая встреча команды','Новогодний дайджест')
 .replace('.composer form{border:1px solid var(--edge);border-radius:12px;padding:6px 7px 6px 13px;', '.composer form{border:0;padding:0 0 0 5px;')
 .replace('<small class="version">v5</small>','')

 .replace('</script>',()=>`
logged=true;profile();renderChat();setTheme(true)
const originalPlayer=player
player=function(){
 originalPlayer()
 if(playing&&document.documentElement.dataset.skin==='digest'){
 $('#screen').innerHTML='<div class="agenda"><b>Сегодня<br>разберём</b><span>Показатели ASO</span><span>Метрики продукта</span><span>Главные релизы за осень</span><span>Новости маркетинга</span></div>'
 }
}
player()
${media}
${read('room.js')}
if(connected)attachRoom()
/*START_TEST*/
if(!connected){
 const previewLog=$('#feed')
 const showLastPreview=()=>{previewLog.scrollTop=previewLog.scrollHeight}
 showLastPreview()
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(showLastPreview).observe(previewLog)
}
</script>`)
// Exclude management markup and event handlers entirely from the audience page.
function compile(local,studio){
 const sections=source=>studio?source.replace(/<!--STUDIO_(BEGIN|END)-->|\/\*STUDIO_(BEGIN|END)\*\//g,''):
  source.replace(/<!--STUDIO_BEGIN-->[\s\S]*?<!--STUDIO_END-->|\/\*STUDIO_BEGIN\*\/[\s\S]*?\/\*STUDIO_END\*\//g,'')
 return sections(read('page.html'))
 .replace('/*ENDPOINT*/',studio?'/api/studio':'/api/room')
 .replace('<!--VIEWER_LINK-->',studio?'':'<a id="studioLink" href="/studio" hidden>Студия</a>')
 .replace('/*STYLES*/',()=>css+read('appearance.css')+read('host.css')+(studio?read('studio-chat.css')+read('workspace.css')+read('history.css')+read('cover.css'):'')+icons+(studio?read('spacing.css')+read('broadcast.css'):''))
 .replace('/*CATALOG*/',()=>('const themes='+JSON.stringify(themes)+';const viewerHTML='+JSON.stringify(viewer).replaceAll('<','\\u003c')+';'))
 .replace('/*LOCAL*/',()=>local?read('core.js')+'\n'+read('demo-seed.js')+'\n'+read(studio?'sandbox.js':'viewer-demo.js'):'')
 .replace('/*HOST*/',()=>(studio?media+'\n':'')+sections(read('host.js')))
 .replace('/*ACCOUNT*/',()=>sections(read('account.js')))
 .replace('/*WORKSPACE*/',()=>studio?read('workspace.js')+'\n'+read('report.js')+'\n'+read('history.js')+'\n'+read('cover.js')+'\n'+read('broadcast.js'):'')
 .replace('/*DRAFTS*/',()=>studio?read('drafts.js'):'')
 .replace('/*APPEARANCE*/',()=>sections(read('appearance.js')))
 .replace('/*STUDIO_CHAT*/',()=>studio?read('studio-chat.js'):'')
 .replace('/*VIEWER_ONLY*/',()=>studio?'':read('viewer-only.js'))
 .replaceAll('<!--CHEVRON-->',chevron)
 .replace(/[ \t]+$/gm,'')
}
const demo=compile(true,true),html=compile(true,false),desk=compile(false,true),room=compile(false,false)
for(const page of [viewer,html,demo,desk,room])new Function(page.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('../studio-demo.html',demo)
fs.writeFileSync('../WFMT-Live.html',html)
fs.writeFileSync('../preview/quiz-bottom.html',viewer.replace('data-skin="standard"','data-skin="digest"').replace('/*START_TEST*/',"scenario('0')"))
if(process.argv.includes('--server')){
 fs.writeFileSync('server.html',desk)
 fs.writeFileSync('viewer.html',room)
}
