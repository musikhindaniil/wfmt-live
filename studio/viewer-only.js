function render(s){
 skin.dataset.skin=s.theme
 renderAccount(s)
 document.body.classList.toggle('watching',true)
 const link=el('studioLink')
 link.hidden=typeof localStudio==='function'||!['owner','editor'].includes(s.role)
 frame.hidden=false
 if(!roomLoaded){
  roomLoaded=true
  frame.srcdoc=viewerHTML.replace('const connected=false','const connected=true')
 }
 syncRoom()
}
