// Standalone viewer fixture. Only the separate rehearsal file has studio controls.
const actor='b',keyName='wfmt-sandbox-1',game=createStudio('owner',themes)
const viewer=cast.find(u=>u.id===actor)
let memory=seed()
function localStudio(body){
 try{memory=JSON.parse(localStorage.getItem(keyName))||memory}catch{}
 if(body&&!['answer','chat','react','emoji'].includes(body.action))throw Error('Нет прав')
 const persist=memory.live&&Date.now()-(memory.users.find(x=>x.id===viewer.id)?.seen||0)>=15000
 memory=game.apply(memory,viewer,body||{action:'presence'})
 if(body||persist)try{localStorage.setItem(keyName,JSON.stringify(memory))}catch{}
 return {...game.view(memory,actor,Date.now(),false),fullName:'Волков Илья'}
}
addEventListener('storage',e=>{if(e.key===keyName){if(e.newValue===null)memory=seed();refreshRoom()}})
