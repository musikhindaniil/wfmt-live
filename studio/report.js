// Minimal Open XML workbook with uncompressed ZIP entries (no external dependency).
function broadcastReport(a){
 const date=t=>new Date(t).toISOString()
 const sheets=[
 ['Зрители',[['Имя','Первый вход (UTC)','Последняя активность (UTC)','Просмотр, сек.'],...a.viewers.map(v=>[v.name,date(v.firstSeen),date(v.lastSeen),Math.round(v.watchMs/1000)])]],
 ['Активность',[['Показатель','Значение'],['Название',a.title],['Начало (UTC)',date(a.startedAt)],['Конец (UTC)',date(a.endedAt)],['Пик зрителей',a.peak],['Минута эфира','Пик онлайн','Сообщений','Реакций','Ответивших на квизы'],...a.activity.map(v=>[v.minute,v.online,v.messages,v.reactions,v.answers]),['Квиз','Участник','Ответ','Время (UTC)','Статус'],...(a.rounds??[]).flatMap(q=>q.answers.map(v=>[q.title,v.name,v.value,date(v.time),q.history.some(w=>w.id===v.id)?'Победитель':v.eligible===true?'Зачтён':v.eligible===false?'Отклонён':'На проверке']))]],
 ['Чат',[['Автор','Время (UTC)','Сообщение'],...a.chat.map(m=>[m.name,date(m.time),m.text])]]
 ]
 const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const header='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships'
 const entries={
 '[Content_Types].xml':header+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
 '_rels/.rels':header+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':header+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+sheets.map(([name],i)=>'<sheet name="'+xml(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
 'xl/_rels/workbook.xml.rels':header+'<Relationships xmlns="'+pkg+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'
 }
 sheets.forEach(([,rows],i)=>{entries['xl/worksheets/sheet'+(i+1)+'.xml']=header+'<worksheet xmlns="'+ns+'"><sheetData>'+rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((v,k)=>{const ref=String.fromCharCode(65+k)+(j+1);return typeof v==='number'?'<c r="'+ref+'"><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v??'')+'</t></is></c>'}).join('')+'</row>').join('')+'</sheetData></worksheet>'})
 const enc=new TextEncoder(),parts=[],directory=[]
 let offset=0,length=0
 function crc(data){let c=0xffffffff;for(const b of data){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
 for(const [name,value] of Object.entries(entries)){
   const n=enc.encode(name),d=enc.encode(value),c=crc(d),h=new Uint8Array(30+n.length),v=new DataView(h.buffer)
   v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,c,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true);h.set(n,30)
   const z=new Uint8Array(46+n.length),w=new DataView(z.buffer)
   w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint32(16,c,true);w.setUint32(20,d.length,true);w.setUint32(24,d.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);z.set(n,46)
   parts.push(h,d);directory.push(z);offset+=h.length+d.length;length+=z.length
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,directory.length,true);e.setUint16(10,directory.length,true);e.setUint32(12,length,true);e.setUint32(16,offset,true)
 return new Blob([...parts,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
if(typeof module!=='undefined')module.exports={broadcastReport}
