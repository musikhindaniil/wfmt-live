const cast=[{id:'owner',name:'Владелец',fullName:'Волков Алексей'},{id:'a',name:'Анна Соколова'},{id:'b',name:'Илья Волков'},{id:'c',name:'Ольга Орлова'}]
function seed(){
 let s=game.initial()
 s.source='https://demo.invalid/'
 for(const u of cast.filter(Boolean))s=game.apply(s,u,{action:'presence'})
 s=game.apply(s,cast[0],{action:'role',version:0,target:'a',role:'editor'})
 return s
}
