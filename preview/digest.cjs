const sharp=require('sharp'),fs=require('fs')
function draw(mode,closed=false){
let s='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="612" viewBox="0 0 1080 612"><defs><linearGradient id="g" x2="1" y2=".6"><stop stop-color="#17162d"/><stop offset="1" stop-color="#463581"/></linearGradient><linearGradient id="r"><stop stop-color="#8671ff"/><stop offset=".55" stop-color="#ebcfff"/><stop offset="1" stop-color="#a6baff"/></linearGradient><clipPath id="clip"><rect x="20" y="82" width="708" height="400" rx="15"/></clipPath></defs>'
s=s.replace('</defs>','<radialGradient id="sky" cx="42%" cy="96%" r="98%"><stop stop-color="#ca97ff"/><stop offset=".45" stop-color="#7142de"/><stop offset="1" stop-color="#13114c"/></radialGradient><radialGradient id="stage" cx="3%" cy="105%" r="110%"><stop stop-color="#8540ef"/><stop offset=".64" stop-color="#161077"/><stop offset="1" stop-color="#0e083c"/></radialGradient><radialGradient id="glass" r="70%"><stop stop-color="#050943"/><stop offset=".74" stop-color="#0b0c52"/><stop offset="1" stop-color="#342785"/></radialGradient></defs>')
const white='#ffffff',muted='#c9c9fa',line='#6662bc',bg='url(#glass)',soft='#161856',accent='#d4baff'
const add=v=>s+=v
const rect=(x,y,w,h,c,r=10,b='none')=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${b}"/>`)
const text=(x,y,t,n=15,c=white,b=400,a='start')=>add(`<text font-family="Arial,sans-serif" font-size="${n}" font-weight="${b}" fill="${c}" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`)
const dot=(x,y,r,c)=>add(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`)
const path=(d,c=white,w=1.7)=>add(`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
const start=k=>add('<g data-act="'+k+'">'),end=()=>add('</g>')
rect(0,0,1080,612,'url(#sky)',0);
function stars(x,y,w,h,n){
for(let i=0;i<n;i++){
let a=x+(i*157)%w,b=y+(41*i*i+111*i)%h
if(i%6)dot(a,b,i%3*.48+.66,i%2?'#cec6ff80':'#fff')
else add('<path fill="#fff" transform="translate('+a+' '+b+') scale('+(.35+i%5*.14)+')" d="M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10"/>')
}}
stars(6,3,1068,602,135)
path('M0 61H1080',line,1)
path('M23 28v8m5 -15v21m5 -25v29m5 -24v19m5 -14v9',white,3);text(55,39,'WFMT',21,white,700);text(126,39,'Live',21,muted)
dot(901,31,6,white);for(let i=0;i<8;i++){let x=Math.cos(i*.7854),y=Math.sin(i*.7854);path('M'+(901+x*10)+' '+(31+y*10)+'l'+x*3+' '+y*3)}
dot(948,31,16,'#51446b');text(948,36,'АС',12,white,700,'middle');text(974,36,'Алексей',15,white,600)
rect(20,82,708,400,'url(#stage)',22,'#c69aff')
add('<g clip-path="url(#clip)">')
stars(358,105,360,302,57)
path('M84 137V422','#8154ee99',3)
text(109,194,'Сегодня',46,white,600);text(109,241,'разберём',46,white,600)
;['Показатели ASO','Метрики продукта','Главные релизы за осень','Новости маркетинга'].forEach((v,i)=>{dot(84,278+i*32,6,'#ce93ff');text(109,284+i*32,v,19)})
rect(20,417,708,65,'#101022b0',0);end()
rect(39,100,96,28,'#13131bc9',7);dot(53,114,4,'#ff6677');text(64,119,'В эфире',14,white,700)
path('M46 442v15m7 -15v15',white,3);path('M77 446h5l6 -5v17l-6 -5h-5zM93 444q5 6 0 11');text(111,454,'00:18:42',14)
path('M643 442h25v15h-25zM690 446v-5h6m6 0h6v5m0 6v6h-6m-6 0h-6v-6')
rect(20,496,708,93,bg,18);text(40,535,'Новогодний дайджест',25,white,700);text(40,565,'WFMT   ·   25 декабря 2026',15,muted)
add('<g transform="translate(-10,16)">');path('M591 515q12 -16 24 0q-12 16 -24 0Z',muted);dot(603,515,3,muted);text(624,520,'1 248',15,white,600);path('M706 525l-9 -10c-6 -9 5 -14 9 -7c5 -7 16 -2 10 7z',muted)
end();rect(746,82,314,508,bg,15,line)
const chat=(y,count)=>{
const ms=[['АС','Алина Соколова','Всем привет!'],['ИВ','Илья Волков','Звук отличный!'],['МО','Мария Орлова','Привет из Казани!'],['НЛ','Никита Лебедев','А запись встречи будет?'],['ЕК','Елена Ким','Спасибо за дайджест!'],['АП','Антон Петров','Вижу вопрос!']]
ms.slice(6-count).forEach(([i,n,t],k)=>{let z=y+k*62;dot(777,z,15,['#433e62','#2a4c50','#53404c'][k%3]);text(777,z+4,i,11,white,700,'middle');text(801,z,n,14,white,700);text(1039,z,'12:0'+(k+1),12,muted,400,'end');text(801,z+21,t,14,'#d7d8df')})
}
text(765,114,'Чат',17,white,700)
path('M747 133h312',line,1);path('M1029 102l11 11m-11 0l11 -11',muted)
chat(164,3)
rect(747,332,312,257,bg,16,line)
text(765,361,'Квиз',16,accent,700)
path('M1026 348l12 12m-12 0l12 -12',muted)
text(765,390,'Сколько городов участвовало',17,white,700)
text(765,412,'в нашей конференции?',17,white,700)
;['8 городов','12 городов','16 городов'].forEach((v,i)=>{
let y=428+i*50
rect(763,y,280,41,'#121459',10,'#5755a4')
dot(784,y+20,7,accent);dot(784,y+20,5.5,'#121459')
text(804,y+26,v,16)
})
return s+'</svg>'
}
sharp(Buffer.from(draw(0)),{density:120}).png().toFile('digest.png').then(()=>sharp('digest.png').resize(760).toFile('../../work/digest-check.png'))
