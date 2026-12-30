const terrain=['Piso','Início','Mar','Lava','Ponte A','Ponte B','Via']
const supplies=['Batata','Carne','Limão','Abacaxi','Chocolate','Morango']
const required=[...supplies,'Corte','Chapa','Fritadeira','Prensa','Gelo','Batedeira','Forno','Entrega','Lixo','Bancada','Prato','Copo','Fôrma','Palito','Pia','Retorno']
const tiles=[...terrain,...required]
const indexAt=(x,z)=>13*(z+6)+x+6
const pointAt=i=>({x:i%13-6,z:Math.floor(i/13)-6})
const bridge=t=>t==='Ponte A'||t==='Ponte B'
const solid=t=>t==='Mar'||t==='Lava'||required.includes(t)
function makeMap(name,kind,period){
 const cells=Array(81).fill('Piso')
 const put=(x,z,t)=>cells[9*(z+4)+x+4]=t
 ;[[-4,-3],[-4,-1],[-4,1],[-4,3],[1,-4],[3,-4],[-3,-4],[-1,-4],[-2,-4],[-3,4],[-1,4],[4,-3],[4,-1],[4,2],[3,4]].forEach(([x,z],i)=>put(x,z,required[i]))
 for(const x of [-1,1])for(const z of [-1,0])put(x,z,'Bancada')
 put(0,1,'Início')
 if(kind){
  put(0,1,'Piso');put(-2,1,'Início')
  for(let v=-4;v<=4;v++){
   if(kind===1)put(0,v,v===-2?'Ponte A':v===2?'Ponte B':'Mar')
   if(kind===2)put(0,v,'Via')
   if(kind===3)put(v,0,Math.abs(v)===2?'Ponte A':!v?'Ponte B':'Lava')
  }
  if(kind===2){
   for(const x of [-1,1]){
    put(x,-1,'Piso');put(2*x,-2,'Bancada')
   }
   put(4,2,'Prensa');put(-3,4,'Entrega')
   put(-4,1,'Morango');put(3,-4,'Limão')
  }
  if(kind===3){put(-1,-1,'Piso');put(1,-1,'Piso');put(-2,2,'Bancada');put(2,-2,'Bancada')}
 }
 return expandMap({name,period,cells},kind)
}
function expandMap(m,kind=-1){
 if(!Array.isArray(m?.cells)||m.cells.length!==81)return m
 const cells=Array(169).fill('Piso')
 for(let i=0;i<81;i++){
  const x=i%9-4,z=Math.floor(i/9)-4
  cells[indexAt(x,z)]=m.cells[i]
  if(m.cells[i]==='Via')for(const edge of [-6,-5,5,6])cells[indexAt(x,edge)]='Via'
 }
 if(kind===-1){
  // Preserve barreiras completas nas bordas de mapas antigos.
  const divider=line=>line.every(t=>t==='Lava'||t==='Mar'||bridge(t))
  for(let k=-4;k<=4;k++){
   const column=Array.from({length:9},(_,i)=>cells[indexAt(k,i-4)])
   const row=Array.from({length:9},(_,i)=>cells[indexAt(i-4,k)])
   for(const v of [-6,-5,5,6]){
    if(divider(column))cells[indexAt(k,v)]=column.includes('Lava')?'Lava':'Mar'
    if(divider(row))cells[indexAt(v,k)]=row.includes('Lava')?'Lava':'Mar'
   }
  }
 }
 if(kind>0)for(const v of [-6,-5,5,6]){
  if(kind===1)cells[indexAt(0,v)]='Mar'
  if(kind===3)cells[indexAt(v,0)]='Lava'
 }
 const spots=[[-6,4],[6,-4],[-3,6],[3,-6],[-6,-4],[6,4]]
 const additions=required.slice(-6)
 for(const [i,t] of additions.entries()){
  const pos=indexAt(...spots[i])
  const choices=[pos,...cells.map((_,j)=>j).filter(j=>Math.max(Math.abs(pointAt(j).x),Math.abs(pointAt(j).z))===6)]
  const target=choices.find(j=>cells[j]==='Piso'&&adjacent(j).some(k=>cells[k]==='Piso'))
  cells[target]=t
 }
 return {name:m.name,period:m.period,cells}
}
const presets=[makeMap('Café Aurora',0,10),makeMap('Dois a bordo',1,10),makeMap('Avenida Neon',2,6),makeMap('Caldeira',3,8)]
function adjacent(i){
 const {x,z}=pointAt(i)
 return [x>-6&&i-1,x<6&&i+1,z>-6&&i-13,z<6&&i+13].filter(Number.isInteger)
}
function reachableTiles(a){
 // A troca de fase só é permitida sobre uma superfície permanente.
 const seen=new Set([a.indexOf('Início')])
 for(const key of seen){
  const i=key%169,phase=key>=169?1:0
  if(!bridge(a[i]))seen.add(i+169*(1-phase))
  for(const j of adjacent(i))if(!solid(a[j])&&a[j]!==['Ponte B','Ponte A'][phase])seen.add(j+169*phase)
 }
 return new Set(Array.from(seen,key=>key%169))
}
function validateMap(m){
 if(!m||typeof m.name!=='string'||!m.name.trim()||m.name.length>36||!Number.isInteger(m.period)||m.period<4||m.period>30||!Array.isArray(m.cells)||m.cells.length!==169||m.cells.some(t=>!tiles.includes(t)))return 'Confira nome, grade e ciclo de 4 a 30 segundos.'
 const a=m.cells
 if(a.filter(t=>t==='Início').length!==1)return 'Marque um único início.'
 const missing=required.filter(t=>!a.includes(t))
 if(missing.length)return 'Falta colocar '+missing.join(', ')
 for(let x=-6;x<=6;x++){
  const n=a.filter((t,i)=>t==='Via'&&pointAt(i).x===x).length
  if(n&&n!==13)return 'A via deve ocupar uma coluna inteira.'
 }
 const visited=reachableTiles(a)
 const reachable=i=>visited.has(i)
 const blocked=a.findIndex((t,i)=>required.includes(t)&&!adjacent(i).some(reachable))
 if(blocked>=0)return 'Sem acesso a '+a[blocked]+' na linha '+(1+Math.floor(blocked/13))
 if(a.filter((t,i)=>reachable(i)&&['Piso','Início'].includes(t)).length<4)return 'Reserve espaço para quatro chefs.'
 return ''
}
function buildWorld(map,count){
 const error=validateMap(map)
 if(error)throw Error(error)
 const world={map,landing:[...reachableTiles(map.cells)].filter(i=>['Piso','Início'].includes(map.cells[i])).map(pointAt),phase:0,clock:0,players:[],stations:[],gaps:[],cars:[],spawns:[]}
 world.split=map.cells.includes('Lava')&&map.cells.some(bridge)
 world.untilChange=()=>world.period*(world.split&&!world.isolated ? .75 : 1)-world.clock%world.period
 for(const i of reachableTiles(map.cells)){
  const t=map.cells[i]
  if(t==='Início'||t==='Piso')world.spawns.push(pointAt(i))
 }
 map.cells.forEach((name,i)=>{
  const p=pointAt(i),id=supplies.indexOf(name)
  if(required.includes(name))world.stations.push({...p,name,id:id<0?undefined:id})
  if(bridge(name)||name==='Mar'||name==='Lava')world.gaps.push({...p,name})
  if(name==='Via'&&p.z===-6)world.cars.push({x:p.x,z:-8,dir:p.x%2?-1:1})
 })
 world.period=map.period/(1+.08*(count-1))
 world.open=s=>bridge(s.name)&&(s.held||(!world.isolated&&s.name===(world.phase?'Ponte B':'Ponte A')))
 world.advance=dt=>{
  world.clock+=dt
  world.isolated=world.split&&world.clock%world.period>=.75*world.period
  world.phase=Math.floor(world.clock/world.period)%2
  for(const s of world.gaps)if(bridge(s.name))s.held=world.players.some(p=>Math.abs(p.x-s.x)<.8&&Math.abs(p.z-s.z)<.8)
  for(const car of world.cars){
   car.z=car.dir*(16*(world.clock%world.period)/world.period-8)
   for(const p of world.players)if(!p.stun&&Math.abs(p.x-car.x)<.64&&Math.abs(p.z-car.z)<.88){
    p.stun=.65;p.job=null;p.walk=false;p.say('Trânsito! • atraso')
   }
  }
 }
 return world
}
if(typeof module!=='undefined')module.exports={buildWorld,presets,validateMap,expandMap}
