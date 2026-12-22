const sharp=require('sharp'),fs=require('fs')
function draw(mode,closed=false){
let s='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="612" viewBox="0 0 1080 612"><defs><linearGradient id="g" x2="1" y2=".6"><stop stop-color="#17162d"/><stop offset="1" stop-color="#463581"/></linearGradient><linearGradient id="r"><stop stop-color="#8671ff"/><stop offset=".55" stop-color="#ebcfff"/><stop offset="1" stop-color="#a6baff"/></linearGradient><clipPath id="clip"><rect x="20" y="82" width="708" height="400" rx="15"/></clipPath></defs>'
const white='#f6f6f8',muted='#adb0ba',line='#373941',bg='#151619',soft='#212228',accent='#c4b7ff'
const add=v=>s+=v
const rect=(x,y,w,h,c,r=10,b='none')=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${b}"/>`)
const text=(x,y,t,n=15,c=white,b=400,a='start')=>add(`<text font-family="Arial,sans-serif" font-size="${n}" font-weight="${b}" fill="${c}" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`)
const dot=(x,y,r,c)=>add(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`)
const path=(d,c=white,w=1.7)=>add(`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
const start=k=>add('<g data-act="'+k+'">'),end=()=>add('</g>')
rect(0,0,1080,612,bg,0);path('M0 61H1080',line,1)
path('M23 28v8m5 -15v21m5 -25v29m5 -24v19m5 -14v9',white,3);text(55,39,'WFMT',21,white,700);text(126,39,'Live',21,muted)
dot(901,31,6,white);for(let i=0;i<8;i++){let x=Math.cos(i*.7854),y=Math.sin(i*.7854);path('M'+(901+x*10)+' '+(31+y*10)+'l'+x*3+' '+y*3)}
dot(948,31,16,'#51446b');text(948,36,'АС',12,white,700,'middle');text(974,36,'Алексей',15,white,600)
rect(20,82,708,400,'url(#g)',15)
add('<g clip-path="url(#clip)">')
for(let j=0;j<52;j++)add(`<ellipse cx="${585+j*1.1}" cy="${258+j*.7}" rx="${105+j*1.2}" ry="${235-j*2}" transform="rotate(${j*2.4-38} ${585+j*1.1} ${258+j*.7})" fill="none" stroke="url(#r)" stroke-width="1.6" opacity=".78"/>`)
for(let i=0;i<22;i++){let x=390+i*137%340,y=110+i*79%290;path('M'+x+' '+(y-4)+'v8m-4 -4h8','#eee6ff',1.2)}
rect(20,417,708,65,'#101022b0',0);end()
rect(39,100,96,28,'#13131bc9',7);dot(53,114,4,'#ff6677');text(64,119,'В эфире',14,white,700)
text(60,198,'WFMT    /    ДЕКАБРЬ 2026',14,'#d0c5ff',700);text(57,262,'Итоги года',57,white,700);text(60,302,'Новогодний дайджест',23,'#dcd6ff')
path('M46 442v15m7 -15v15',white,3);path('M77 446h5l6 -5v17l-6 -5h-5zM93 444q5 6 0 11');text(111,454,'00:18:42',14)
path('M643 442h25v15h-25zM690 446v-5h6m6 0h6v5m0 6v6h-6m-6 0h-6v-6')
text(22,522,'Новогодний дайджест',25,white,700);text(22,550,'WFMT   ·   25 декабря 2026',15,muted)
path('M591 515q12 -16 24 0q-12 16 -24 0Z',muted);dot(603,515,3,muted);text(624,520,'1 248',15,white,600);path('M706 525l-9 -10c-6 -9 5 -14 9 -7c5 -7 16 -2 10 7z',muted)
rect(746,82,314,508,bg,15,line)
const chat=(y,count)=>{
const ms=[['АС','Алина Соколова','Всем привет!'],['ИВ','Илья Волков','Звук отличный!'],['МО','Мария Орлова','Привет из Казани!'],['НЛ','Никита Лебедев','А запись встречи будет?'],['ЕК','Елена Ким','Спасибо за дайджест!'],['АП','Антон Петров','Вижу вопрос!']]
ms.slice(6-count).forEach(([i,n,t],k)=>{let z=y+k*62;dot(777,z,15,['#433e62','#2a4c50','#53404c'][k%3]);text(777,z+4,i,11,white,700,'middle');text(801,z,n,14,white,700);text(1039,z,'12:0'+(k+1),12,muted,400,'end');text(801,z+21,t,14,'#d7d8df')})
rect(760,536,286,40,soft,10);text(774,561,'Написать сообщение…',14,muted);path('M1015 547l19 9 -19 9 4 -9zM1019 556h14',muted)
}
let tab=mode===1,modal=mode===2
start('hide');text(765,114,'Чат',17,tab&&!closed?muted:white,700);end()
if(tab){start('open');text(832,114,'Квиз',17,closed?accent:white,700);dot(883,108,4,accent);end();path(closed?'M763 132h35':'M832 132h56',accent,3)}
path('M747 133h312',line,1);if(!tab)path('M1029 102l11 11m-11 0l11 -11',muted)
if(modal||closed)chat(162,6)
if(closed&&!tab){start('open');rect(162,424,424,49,soft,12,'#69647c');text(180,454,'Ведущий запустил квиз',16,white,700);rect(439,431,138,35,white,8);text(508,454,'Участвовать',15,bg,700,'middle');end()}
if(!closed){
if(modal){rect(0,0,1080,612,'#05060a99',0);rect(319,106,442,400,bg,18,'#51505c')}
if(!tab&&!modal){rect(747,134,312,264,'#1d1e24',0);chat(427,2)}
let x=modal?344:764,y=modal?147:tab?166:161,w=modal?392:278
text(x,y,tab?'Вопрос ведущего':'Квиз',modal?18:15,accent,700)
start('hide');rect(x+w-27,y-20,30,28,'transparent',0);path(modal?'M719 135l12 12m0 -12l-12 12':tab?'M1024 154l12 12m0 -12l-12 12':'M1024 158l7 -7 7 7',muted);end()
let qy=y+(modal?43:tab?48:28)
text(x,qy,'Сколько городов участвовало',modal?22:tab?18:16,white,700)
text(x,qy+(modal?27:22),'в нашей конференции?',modal?22:tab?18:16,white,700)
let top=qy+(modal?49:tab?50:34),h=modal?46:tab?50:33,gap=modal?10:tab?11:6
;['8 городов','12 городов','16 городов'].forEach((t,i)=>{let a=top+i*(h+gap);start('opt'+i);rect(x,a,w,h,i===1?'#332f47':soft,9,i===1?accent:'#454752');dot(x+19,a+h/2,7,i===1?accent:muted);dot(x+19,a+h/2,5,soft);dot(x+19,a+h/2,3,i===1?accent:soft);text(x+37,a+h/2+5,t,modal?17:15);end()})
let by=top+3*(h+gap)+(modal?12:tab?18:2),bh=modal?45:tab?44:36
start('send');rect(x,by,w,bh,white,9);text(x+w/2,by+bh/2+5,'Отправить ответ',15,bg,700,'middle');end()
if(tab){start('hide');text(x+w/2,by+79,'Вернуться в чат',15,muted,400,'middle');end()}
}
return s+'</svg>'
}
const screens=[0,1,2].map(i=>[draw(i),draw(i,true)])
screens.forEach(([svg],i)=>sharp(Buffer.from(svg),{density:108}).png().toFile('quiz-'+(i+1)+'.png').then(()=>sharp('quiz-'+(i+1)+'.png').resize(540).toFile('../../work/s'+i+'.png')))
fs.writeFileSync('quiz-layouts.html',`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WFMT Live · Варианты квиза</title>
<style>body{margin:0;background:#0c0d10;color:white;font:15px system-ui}main{max-width:1210px;margin:auto;padding:20px}nav{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:16px}button{background:#22242b;color:#dedfe4;padding:11px 15px;border-radius:10px;font:inherit;border:0;cursor:pointer}button[aria-pressed=true]{background:#c4b7ff;color:#12131a}svg{width:100%;height:auto;display:block}section{border-radius:16px;overflow:auto;border:1px solid #373941}g[data-act]{cursor:pointer}g[data-act]:hover{opacity:.8}p{color:#bcbec6;line-height:1.55}button:last-child{margin-left:auto}@media(max-width:750px){main{padding:8px}svg{min-width:880px}button{font-size:13px;padding:8px}}</style>
<main><nav><button>1 · Над сообщениями</button><button>2 · Вкладка</button><button>3 · По центру</button><button>Сбросить ответ</button></nav><section></section><p aria-live="polite"></p></main>
<script>
const screens=${JSON.stringify(screens)},box=document.querySelector('section'),tabs=[...document.querySelectorAll('button')]
let mode=0,closed=false,option=1,sent=false
function paint(){
 tabs.slice(0,3).forEach((t,i)=>t.setAttribute('aria-pressed',mode===i))
 box.innerHTML=screens[mode][+closed]
 for(const g of box.querySelectorAll('[data-act]')){
 const k=g.dataset.act
 g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label',g.textContent||'Свернуть квиз')
 if(k.startsWith('opt')){
 const yes=+k.at(-1)===option,r=g.querySelector('rect'),dots=g.querySelectorAll('circle')
 r.setAttribute('fill',yes?'#332f47':'#212228');r.setAttribute('stroke',yes?'#c4b7ff':'#454752')
 dots[0].setAttribute('fill',yes?'#c4b7ff':'#adb0ba');dots[2].setAttribute('fill',yes?'#c4b7ff':'#212228')
 }
 if(sent&&k==='send'){g.querySelector('text').textContent='Ответ принят · '+['8','12','16'][option]+' городов';g.querySelector('rect').setAttribute('fill','#b6f0d3')}
 g.onclick=()=>{if(k==='hide')closed=true;if(k==='open')closed=false;if(!sent&&k.startsWith('opt'))option=+k.at(-1);if(k==='send')sent=true;paint()}
 g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();g.onclick()}}
 }
 box.scrollLeft=mode===2?(box.scrollWidth-box.clientWidth)/2:closed&&mode===0?0:box.scrollWidth
 document.querySelector('p').textContent=sent?'Ответ принят в демо. Сбросьте ответ, чтобы попробовать снова.':closed?'Откройте квиз снова, чтобы продолжить.':'Выберите ответ или сверните квиз. Это локальный макет, данные никуда не отправляются.'
}
tabs.forEach((t,i)=>t.onclick=()=>{if(i===3){sent=false;option=1}else mode=i;closed=false;paint()})
document.onkeydown=e=>{if(e.key==='Escape'){closed=true;paint()}};paint()
</script></html>`)
new Function(fs.readFileSync('quiz-layouts.html','utf8').split('<script>')[1].split('</script>')[0])
