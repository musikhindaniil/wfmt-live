function render(s){
 skin.dataset.skin=s.theme
 renderAccount(s)
 document.body.classList.toggle('watching',true)
 const link=el('studioLink')
 link.hidden=typeof localStudio==='function'||s.role!=='admin'
 frame.hidden=false
 if(!roomLoaded){
  roomLoaded=true
  frame.srcdoc=viewerHTML.replace('const connected=false','const connected=true')
 }
 syncRoom()
}
