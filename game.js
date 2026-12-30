const recipes=[
 ['Fritas','🥔','Batata','Corte','Fritadeira','🍟','#ffba47'],
 ['Espetinho','🥩','Carne','Corte','Chapa','🍢','#ef7858'],
 ['Limonada','🍋','Limão','Prensa','Gelo','🍹','#e0dc49'],
 ['Suco tropical','🍍','Abacaxi','Prensa','Gelo','🧃','#ffa943'],
 ['Brownie','🍫','Chocolate','Batedeira','Forno','🍫','#ac6246'],
 ['Bolinho','🍓','Morango','Batedeira','Forno','🧁','#fc6880']
].map(([name,icon,raw,first,last,product,color])=>({name,icon,raw,first,last,product,color}))
const assembly=[['Prato'],['Palito','Prato'],['Copo'],['Copo'],['Prato'],['Fôrma']]
recipes.forEach((r,i)=>r.steps=[r.first,r.last,...assembly[i]])
function next(h){return h.dirty?'Pia':recipes[h.id].steps[h.stage]??'Entrega'}
function createGame(map,count=1){
 const maps=typeof module==='undefined'?{buildWorld,presets,expandMap}:require('./maps')
 if(!Number.isInteger(count)||count<1||count>4)throw Error('Equipe inválida')
 const world=maps.buildWorld(maps.expandMap(map||maps.presets[0]),count)
 const stations=world.stations
 world.clean={Prato:3,Copo:3}
 world.returns=[]
 world.dirty=[]
 world.flights=[]
 world.drops=[]
 function returnDish(h){
  if(h.vessel)world.returns.push({dirty:h.vessel,due:world.clock+6})
 }
 function logistics(){
  while(world.returns.length&&world.returns[0].due<=world.clock)world.dirty.push(world.returns.shift())
  for(const f of [...world.flights]){
   if(world.clock<f.end)continue
   world.flights.splice(world.flights.indexOf(f),1)
   const catcher=world.players.find(p=>!p.absent&&p!==f.owner&&!p.hand&&!p.stun&&Math.hypot(p.x-f.x,p.z-f.z)<.85)
   if(catcher){catcher.hand=f.item;catcher.say('Recebi!')}
   else if(f.bench&&!f.bench.item)f.bench.item=f.item
   else world.drops.push({name:'Coletar',x:f.x,z:f.z,item:f.item})
  }
 }
 const factor=1/(1+.15*(count-1))
 world.limit=Math.round(75/(1+.48*(count-1)))
 world.factor=factor
 const automatic={Forno:8,Fritadeira:5,Chapa:6}
 const machines=stations.filter(s=>automatic[s.name])
 for(const s of machines)s.duration=automatic[s.name]*factor
 Object.assign(world,{orders:[],time:180,score:0,combo:0,served:0,miss:0})
 for(let i=0;i<count;i++)world.players.push(player(i))
 return world.players[0]
 function player(number){
 const g={...world.spawns[number],number,world,dx:0,dz:1,stations,cool:0,flash:0,stun:0}
 for(const key of ['orders','time','score','combo','served','miss']){
  Object.defineProperty(g,key,{get:()=>world[key],set:value=>world[key]=value})
 }
 function order(){
 const ids=recipes.map((_,i)=>i).filter(i=>!g.orders.some(o=>o.id===i))
 g.orders.push({id:ids[Math.floor(Math.random()*ids.length)],left:world.limit})
 }
 if(!number)for(let i=0;i<3;i++)order()
 g.aim=()=>{
  if(!g.hand||g.hand.dirty||g.hand.stage>2||g.hand.vessel)return
  const targets=[]
  for(const p of [...world.landing,...stations.filter(s=>s.name==='Bancada'&&!s.item)]){
   const x=p.x-g.x,z=p.z-g.z,d=x*g.dx+z*g.dz,side=Math.abs(x*g.dz-z*g.dx)
   if(d<.9||d>6.1||side>.74)continue
   if([...world.drops,...world.flights].some(f=>f.x===p.x&&f.z===p.z))continue
   const buddy=world.players.some(q=>!q.absent&&q!==g&&!q.hand&&Math.hypot(q.x-p.x,q.z-p.z)<.85)
   targets.push({x:p.x,z:p.z,bench:p.name?p:null,rank:(buddy?20:0)+d-side*2})
  }
  return targets.sort((a,b)=>b.rank-a.rank)[0]
 }
 g.throwItem=()=>{
  if(g.time<=0||g.job||g.stun)return
  const target=g.aim()
  if(!target)return g.say('Sem alvo livre ou item incompatível')
  world.flights.push({...target,owner:g,item:g.hand,start:world.clock,end:world.clock+.48,x0:g.x,z0:g.z})
  g.hand=null;g.pickup=null
 }
 g.near=()=>[...(!g.hand?world.drops:[]),...stations].filter(s=>Math.hypot(s.x-g.x,s.z-g.z)<1.46).sort((a,b)=>rank(a)-rank(b))[0]
 function rank(s){return (s.name==='Coletar'?-3:0)+Math.hypot(s.x-g.x,s.z-g.z)-.28*((s.x-g.x)*g.dx+(s.z-g.z)*g.dz)}
 g.move=(x,z)=>{
 for(const axis of ['x','z']){
 const v=g[axis]+(axis==='x'?x:z)
 const other=g[axis==='x'?'z':'x']
 if(Math.abs(v)<=6.15&&!world.gaps.some(s=>!world.open(s)&&Math.abs(s[axis]-v)<.79&&Math.abs(s[axis==='x'?'z':'x']-other)<.79)&&!stations.some(s=>Math.abs(s[axis]-v)<.79&&Math.abs(s[axis==='x'?'z':'x']-g[axis==='x'?'z':'x'])<.79))g[axis]=v
 }}
 g.say=(msg)=>{g.msg=msg;g.flash=1.4}
 function pick(s,item){
  g.hand=item
  g.pickup={x:s.x,z:s.z,progress:0}
  g.flash=0
 }
 g.use=(process=false)=>{
 if(g.time<=0||g.job||g.stun)return
 const s=g.near(),h=g.hand
 if(!s)return g.say('Chegue perto de uma estação')
 if(s.name==='Coletar'){
  pick(s,s.item);world.drops.splice(world.drops.indexOf(s),1);return
 }
 if(s.name==='Retorno'){
  if(h)return g.say('Libere as mãos')
  if(!world.dirty.length)return g.say('Sem louça suja')
  pick(s,world.dirty.shift());return
 }
 if(['Prato','Copo','Palito','Fôrma'].includes(s.name)){
  if(!h||next(h)!==s.name)return g.say(h?'Falta • '+next(h):'Traga o alimento')
  if(s.name in world.clean){
   if(!world.clean[s.name])return g.say('Sem louça limpa • Retorno → Pia')
   world.clean[s.name]--;h.vessel=s.name
  }
  h.stage++;g.say('Agora • '+next(h));return
 }
 if(s.duration){
  if(s.item){
   if(s.remaining>0)return g.say('Aguarde • '+Math.ceil(s.remaining)+'s')
   if(h)return g.say('Libere as mãos para retirar')
   pick(s,s.item);s.item=null;return
  }
  if(!h||next(h)!==s.name)return g.say(h?'Próxima parada • '+next(h):'Equipamento vazio')
  s.item=h;s.remaining=s.duration;g.hand=null;g.pickup=null
  return g.say('Pode sair • '+s.name+' em uso')
 }
 if(process&&s.name!=='Entrega'){
 if(!h||next(h)!==s.name)return g.say(h?'Próxima parada • '+next(h):'Pegue um ingrediente com E')
 if(world.players.some(p=>p.job?.s===s))return g.say('Estação ocupada')
 g.walk=g.running=false
 g.job={s,elapsed:h.work||0,duration:(h.dirty?2.5:h.stage?2:1.2)*factor};return
 }
 if(s.name==='Bancada'){if(h&&s.item)return g.say('Bancada ocupada')
 if(world.flights.some(f=>f.bench===s))return g.say('Item a caminho')
 if(s.item)pick(s,s.item);else g.hand=null
 s.item=h;return}
 if(s.id!=null){if(!h)pick(s,{id:s.id,stage:0});else g.say('Mãos ocupadas');return}
 if(!h)return g.say('Pegue um ingrediente com E')
 if(h.dirty)return g.say('Segure a tecla de preparo na pia')
 if(s.name==='Lixo'){returnDish(h);g.hand=null;return}
 if(s.name==='Entrega'){
 const i=g.orders.findIndex(o=>o.id===h.id)
 if(next(h)!=='Entrega')return g.say('Falta • '+next(h))
 returnDish(h)
 if(i<0){penalty('Pedido incorreto');g.hand=null;return}
 const points=100*Math.min(3,++g.combo)+Math.ceil(g.orders[i].left)
 g.score+=points;g.served++;g.orders.splice(i,1);order();g.hand=null;g.say('Servido! +'+points);return
 }
 g.say('Use Espaço • '+next(h))
 }
 function penalty(msg){g.combo=0;g.score-=30;g.miss++;g.say(msg+' −30')}
 g.tick=(dt,x=0,z=0,dash=false,working=false,run=false)=>{
 if(g.time<=0)return
 if(!number){world.advance(dt);logistics();g.time=Math.max(0,g.time-dt)}
 g.flash-=dt;g.cool=Math.max(0,g.cool-dt)
 if(!number)for(const o of [...g.orders])if((o.left-=dt)<=0){g.orders.splice(g.orders.indexOf(o),1);penalty('Tempo esgotado');order()}
 if(g.pickup){
  g.pickup.progress+=dt/.38
  if(!g.hand||g.pickup.progress>=1)g.pickup=null
 }
 if(!number)for(const s of machines){
  if(!s.item||s.remaining<=0)continue
  s.remaining=Math.max(0,s.remaining-dt)
  if(!s.remaining){s.item.stage=2;g.say(s.name+' • retire com E')}
 }
 if(g.stun){g.stun=Math.max(0,g.stun-dt);return}
 if(g.job&&!working)g.job=null
 if(g.job){
  g.hand.work=g.job.elapsed+=dt
  if(g.job.elapsed>=g.job.duration){
   if(g.hand.dirty){
    const type=g.hand.dirty
    world.clean[type]++;g.hand=null;g.job=null;g.say(type+' limpo!');return
   }
   g.hand.stage++;delete g.hand.work;g.job=null;g.say('Pronto! → '+next(g.hand))
  }
  return
 }
 let len=Math.hypot(x,z)
 if(len){g.dx=x/len;g.dz=z/len;if(dash&&!g.cool)g.cool=1.6}
 g.walk=!!len||g.cool>1.45
 g.running=g.walk&&(run||g.cool>1.45)
 if(g.walk){let d=dt*(g.cool>1.45?10:g.running?6.4:3.9)
 while(d>0){g.move(g.dx*Math.min(.1,d),g.dz*Math.min(.1,d));d-=.1}}
 }
 return g
 }
}

if(typeof module!=='undefined')module.exports={recipes,createGame,next}

