const cast=[{id:'owner',name:'Алексей Волков',fullName:'Волков Алексей'},{id:'a',name:'Анна Соколова'},{id:'b',name:'Илья Волков'},{id:'c',name:'Ольга Орлова'}]
function seed(){
 let s=game.initial()
 s.source='https://demo.invalid/'
 s.title='Новогодний дайджест'
 for(const u of cast.filter(Boolean))s=game.apply(s,u,{action:'presence'})
 s=game.apply(s,cast[0],{action:'role',version:0,target:'a',role:'admin'})
 return s
}
