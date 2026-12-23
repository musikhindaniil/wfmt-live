// Image files are cropped to 16:9 and compressed before persistence.
async function prepareCover(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Выберите изображение JPG, PNG или WebP')
 if(file.size>15*1024*1024)throw Error('Размер изображения не должен превышать 15 МБ')
 const url=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=url
  await img.decode()
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Не удалось открыть изображение')
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  let w=960
  const ratio=16/9,cropW=Math.min(img.naturalWidth,img.naturalHeight*ratio),cropH=cropW/ratio
  while(w>=480){
   canvas.width=w;canvas.height=w/ratio
   ctx.fillStyle='#141518';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(img,(img.naturalWidth-cropW)/2,(img.naturalHeight-cropH)/2,cropW,cropH,0,0,canvas.width,canvas.height)
   for(const quality of [.88,.76,.64,.52]){
    const result=canvas.toDataURL('image/jpeg',quality)
    if(result.length<=120000)return result
   }
   w-=160
  }
  throw Error('Не удалось уменьшить изображение. Выберите другой файл')
 }finally{URL.revokeObjectURL(url)}
}
function createTitleCover(title){
 const canvas=document.createElement('canvas')
 canvas.width=960;canvas.height=540
 const ctx=canvas.getContext('2d')
 const bg=ctx.createLinearGradient(0,540,960,0)
 bg.addColorStop(0,'#7450cd');bg.addColorStop(.5,'#292b75');bg.addColorStop(1,'#121436')
 ctx.fillStyle=bg;ctx.fillRect(0,0,960,540)
 ctx.fillStyle='#fff';ctx.font='600 24px system-ui';ctx.fillText('WFMT Live',40,54)
 let size=52;const name=title||'WFMT Live'
 do{ctx.font='700 '+size+'px system-ui';if(ctx.measureText(name).width<=850)break;size-=2}while(size>=24)
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,480,270,850)
 return canvas.toDataURL('image/jpeg',.88)
}
let coverKey=null
function renderCover(s){
 const node=el('coverPanel')
 if(!node)return
 node.hidden=!s?.users||s.live
 if(node.hidden){coverKey=null;node.replaceChildren();return}
 const key=JSON.stringify([s.cover||'',s.title])
 if(key===coverKey)return
 coverKey=key
 node.innerHTML='<div class="row coverHeading"><h3>Обложка экрана ожидания</h3><small>16:9</small></div><div class="coverPreview">'+(s.cover?'<img src="'+esc(s.cover)+'" alt="Обложка трансляции">':'<span>'+esc(s.title)+'</span>')+'</div><div class="row coverActions"><button type="button" id="generateCover">Создать из названия</button><label class="coverUpload"><input id="coverFile" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Загрузить обложку"><span>'+ (s.cover?'Заменить обложку':'Загрузить обложку')+'</span></label>'+(s.cover?'<button type="button" id="removeCover">Удалить</button>':'')+'</div><div id="coverFeedback" role="alert"></div>'
 const input=el('coverFile')
 input.onchange=async()=>{
  const file=input.files?.[0]
  if(!file)return
  input.disabled=true
  const feedback=el('coverFeedback')
  feedback.textContent='Подготавливаем изображение…'
  try{
   const image=await prepareCover(file)
   if(!state?.users||state.live||el('coverFile')!==input)return
   if(!await update({action:'cover',image,version:state.version}))feedback.textContent=el('error').textContent||'Не удалось сохранить обложку'
  }catch(e){feedback.textContent=e.message||'Не удалось открыть изображение'}
  finally{input.disabled=false;input.value=''}
 }
 const generate=el('generateCover')
 if(generate)generate.onclick=async()=>{
  const feedback=el('coverFeedback')
  try{
   const image=createTitleCover(el('title')?.querySelector('[name=title]')?.value.trim()||state.title)
   if(!await runAction(generate,{action:'cover',image,version:state.version}))feedback.textContent=el('error').textContent||'Не удалось сохранить обложку'
  }catch(e){feedback.textContent=e.message||'Не удалось создать обложку'}
 }
 const remove=el('removeCover')
 if(remove)remove.onclick=()=>runAction(remove,{action:'cover',image:'',version:state.version})
}
if(typeof module!=='undefined')module.exports={prepareCover,createTitleCover}
