const assert=require('node:assert/strict')
const {createGame}=require('./game')
const {presets,validateMap}=require('./maps')
for(const map of presets){
 let prev=Infinity
 for(let n=1;n<=4;n++){
  const g=createGame(map,n),w=g.world
  assert.equal(w.players.length,n)
  assert.equal(new Set(w.players.map(p=>p.x+','+p.z)).size,n)
  const oven=g.stations.find(s=>s.name==='Forno')
  assert.ok(w.limit<prev&&oven.duration===8*w.factor)
  prev=w.limit
  oven.item={id:4,stage:1};oven.remaining=oven.duration
  for(const p of w.players)p.tick(1)
  assert.equal(oven.remaining,oven.duration-1)
  assert.equal(g.orders[0].left,w.limit-1)
  assert.equal(g.time,179)
  for(const p of w.players){
   assert.equal(p.time,179)
   assert.equal(p.orders,g.orders)
   assert.equal(p.stations,g.stations)
  }
  for(let i=0;i<1790;i++)for(const p of w.players)p.tick(.1)
  assert.ok(g.time<.001)
 }
 console.log(map.name,'OK')
}
const ship=createGame(presets[1])
const bridge=ship.world.gaps.find(s=>s.name==='Ponte A')
Object.assign(ship,{x:0,z:-2})
ship.tick(10)
assert.ok(ship.world.open(bridge))
for(let i=0;i<20;i++)ship.tick(.02,1,0)
assert.ok(!ship.world.open(bridge))
for(let i=0;i<20;i++)ship.tick(.02,-1,0)
assert.ok(ship.x>=.79)
const lava=createGame(presets[3])
lava.tick(6.1)
assert.ok(lava.world.gaps.every(s=>!lava.world.open(s)))
lava.tick(2)
assert.ok(lava.world.gaps.some(s=>lava.world.open(s)))
const street=createGame(presets[2])
Object.assign(street,{x:0,z:0})
for(let i=0;i<29;i++)street.tick(.1)
assert.ok(street.stun>0)
const bad=structuredClone(presets[1])
bad.cells=bad.cells.map(t=>t.startsWith('Ponte')?'Mar':t)
assert.match(validateMap(bad),/Sem acesso/)
const a=createGame(undefined,2),b=a.world.players[1]
Object.assign(a,{x:-3,z:-3,dx:0,dz:-1,hand:{id:0,stage:0}})
Object.assign(b,{x:-3,z:-3,dx:0,dz:-1,hand:{id:1,stage:0}})
a.use(true);b.use(true)
assert.ok(a.job&&!b.job)
assert.equal(a.job.duration,1.2*a.world.factor)
b.orders=[{id:1,left:30}]
Object.assign(b,{x:3,z:2,hand:{id:1,stage:2}})
b.use()
assert.equal(a.score,0)
Object.assign(b,{x:3,z:-5});b.use()
Object.assign(b,{x:-5,z:4});b.use()
Object.assign(b,{x:3,z:2});b.use()
assert.equal(a.score,130)
assert.equal(a.served,1)
console.log('Pontes, trânsito, bloqueios, tempos e cooperação OK')

const {expandMap}=require('./maps')
for(const original of presets){
const old={...original,cells:original.cells.filter((_,i)=>Math.abs(i%13-6)<=4&&Math.abs(Math.floor(i/13)-6)<=4)}
assert.equal(old.cells.length,81)
assert.equal(validateMap(expandMap(old)),'')
assert.deepEqual(expandMap(old).cells,original.cells)
}
for(const map of presets){
 const actor=createGame(map,2),other=actor.world.players[1]
 const item={id:2,stage:1}
 Object.assign(actor,{x:-2,z:1,dx:1,dz:0,hand:item})
 Object.assign(other,{x:2,z:1})
 actor.throwItem();actor.throwItem()
 assert.equal(actor.world.flights.length,1)
 assert.equal(actor.hand,null)
 actor.tick(.2);assert.ok(!other.hand)
 actor.tick(.3);assert.equal(other.hand,item)
 other.hand={dirty:'Copo'};other.throwItem()
 assert.equal(other.hand.dirty,'Copo')
}
const solo=createGame(presets[3])
Object.assign(solo,{x:3,z:-2,dx:0,dz:1,hand:{id:0,stage:0}})
solo.tick(6.1)
solo.throwItem();solo.tick(.5)
const drop=solo.world.drops[0]
assert.ok(drop.z>0)
Object.assign(solo,{x:drop.x,z:drop.z})
solo.use()
assert.equal(solo.hand.id,0)
assert.equal(solo.world.drops.length,0)
const bench=createGame()
Object.assign(bench,{x:-5,z:0,dx:1,dz:0,hand:{id:0,stage:1}})
bench.throwItem();bench.tick(.5)
assert.equal(bench.stations.find(s=>s.x===1&&s.z===0).item.stage,1)
console.log('Migração, captura, coleta além da fenda e lançamento na bancada OK')

for(const [id,vessel,x,z] of [[0,'Prato',-5,4],[2,'Copo',5,-4]]){
 const g=createGame()
 for(let i=0;i<3;i++){
  g.orders=[{id,left:75}]
  Object.assign(g,{x,z,hand:{id,stage:2}})
  g.use();assert.equal(g.hand.vessel,vessel)
  g.throwItem();assert.equal(g.world.flights.length,0)
  Object.assign(g,{x:3,z:2});g.use()
 }
 assert.equal(g.world.clean[vessel],0)
 Object.assign(g,{x,z,hand:{id,stage:2}})
 g.use();assert.equal(g.hand.stage,2)
 Object.assign(g,{x:-2,z:0});g.use()
 g.tick(6);assert.equal(g.world.dirty.length,3)
 Object.assign(g,{x:5,z:4});g.use()
 Object.assign(g,{x:-5,z:-4});g.use(true);g.tick(2.5,0,0,false,true)
 assert.equal(g.world.clean[vessel],1)
 Object.assign(g,{x:-2,z:0});g.use()
 Object.assign(g,{x,z});g.use()
 assert.equal(g.hand.vessel,vessel)
 assert.equal(g.world.dirty.length,2)
 assert.equal(g.world.clean[vessel],0)
}
console.log('Estoque esgotado, retorno e reutilização de pratos e copos OK')
