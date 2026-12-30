const assert=require('node:assert/strict')
const {createGame,recipes}=require('./game')
for(const [id,r] of recipes.entries()){
 const g=createGame()
 g.orders=[{id,left:75}]
 function visit(name){
 const s=g.stations.find(s=>s.name===name)
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
 const x=s.x-dx,z=s.z-dz
 if(Math.abs(x)>6||Math.abs(z)>6||g.stations.some(t=>t.x===x&&t.z===z))continue
 Object.assign(g,{x,z,dx,dz})
 assert.equal(g.near(),s);return
 }
 throw Error(name)
 }
 visit(r.raw);g.use();assert.equal(g.hand.id,id)
 assert.equal(g.pickup.progress,0)
 g.tick(.19);assert.equal(g.pickup.progress,.5)
 g.tick(.19);assert.equal(g.pickup,null)
 visit('Bancada');g.use();assert.ok(!g.hand);g.use()
 assert.equal(g.pickup.progress,0);assert.equal(g.hand.id,id)
 visit(r.last);g.use(true);assert.ok(!g.job)
 for(const name of [r.first,r.last]){
 visit(name)
 const s=g.near()
 if(s.duration){
  g.use();assert.ok(!g.hand&&!g.job)
  g.use();assert.ok(!g.hand)
  visit(r.raw);g.use()
  visit(r.first);g.use(true);g.tick(1.3,0,0,false,true)
  assert.equal(g.hand.stage,1)
  visit(name);g.use();assert.ok(g.hand)
  g.tick(s.duration-1.3)
  assert.equal(s.item.stage,2)
  g.use();assert.equal(g.hand.stage,1)
  visit('Bancada');g.use()
  visit(name);g.use();assert.ok(!s.item)
 }else{
  g.use(true);assert.ok(g.job)
  g.tick(.5,0,0,false,true)
  g.tick(3);assert.ok(!g.job);assert.equal(g.hand.work,.5)
  g.use(true);assert.equal(g.job.elapsed,.5)
  for(let i=0;i<130;i++)g.tick(1/60,0,0,false,true)
 }
 }
 assert.equal(g.hand.stage,2)
 visit('Entrega');g.use();assert.equal(g.served,0);assert.ok(g.hand)
 if(id===1){visit('Prato');g.use();assert.equal(g.hand.stage,2)}
 for(const step of r.steps.slice(2)){visit(step);g.use()}
 const dish=g.hand.vessel
 visit('Entrega');g.use(id%2===0);assert.equal(g.served,1);assert.ok(g.score>100)
 assert.ok(!g.job&&!g.hand);assert.ok(!g.msg.includes('undefined'))
 if(dish){
  assert.equal(g.world.clean[dish],2)
  g.tick(5);assert.equal(g.world.dirty.length,0)
  g.tick(1.1);assert.equal(g.world.dirty.length,1)
  visit('Retorno');g.use();assert.equal(g.hand.dirty,dish)
  visit('Pia');g.use(true);g.tick(1,0,0,false,true);g.tick(1)
  assert.equal(g.hand.work,1);assert.equal(g.world.clean[dish],2)
  g.use(true);g.tick(1.6,0,0,false,true)
  assert.equal(g.world.clean[dish],3);assert.ok(!g.hand)
 }else assert.equal(g.world.returns.length,0)
 console.log(r.name,'OK')
}
const g=createGame()
g.z=0
for(let i=0;i<60;i++)g.tick(1/60,1,0,i===0)
assert.ok(g.x<.22)
for(let i=0;i<180;i++)g.tick(1)
assert.equal(g.time,0);assert.equal(g.miss,6)
const vm=require('node:vm'),fs=require('node:fs')
const ctx=new Proxy({measureText:()=>({width:32})},{get:(o,k)=>o[k]||(()=>{})})
const elements={}
function select(k){return elements[k]??={getContext:()=>ctx,showModal(){this.open=true},close(){this.open=false}}}
const env=vm.createContext({document:{querySelector:select,createElement:select},performance:{now:()=>0},requestAnimationFrame:f=>env.frameFn=f})
for(const f of ['maps','game','render','ui'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),env)
select('#primary').onclick()
env.onkeydown({code:'Escape'});assert.equal(select('#primary').textContent,'Continuar')
select('#primary').onclick()
vm.runInContext('game.time=.05',env);env.frameFn(100)
assert.equal(select('h1').textContent,'Fim do turno')
select('#primary').onclick();assert.equal(vm.runInContext('game.time',env),180)
console.log('Colisão, expiração e interface simulada OK')
const views=new Set()
env.points=[]
ctx.lineTo=(x,y)=>env.points.push([x,y])
for(const key of ['W','WD','D','DS','S','SA','A','AW']){
 for(const letter of key)env.onkeydown({code:'Key'+letter})
 env.frameFn(116)
 for(const letter of key)env.onkeyup({code:'Key'+letter})
 const pose=()=>{
  env.points=[]
  vm.runInContext('chef({...game,x:0,z:0},0)',env)
  return JSON.stringify(env.points)
 }
 const moving=pose()
 views.add(moving)
 vm.runInContext('game.tick(.016)',env)
 assert.equal(pose(),moving)
}
assert.equal(views.size,8)
console.log('Oito orientações distintas mantidas em repouso OK')
ctx.save=ctx.restore=()=>{}
const names=new Set()
for(const [id,r] of recipes.entries()){
 for(const stage of [0,1,2]){
  env.item={id,stage}
  const result=vm.runInContext('food(item)',env)
  names.add(result.name)
  assert.equal(result.icon,stage===2?r.product:r.icon)
  vm.runInContext('game.hand=item;game.pickup={x:-4,z:-1,progress:.5};draw(game,1);hud(game)',env)
  assert.ok(select('aside').textContent.includes(result.name))
 }
}
assert.equal(names.size,18)
console.log('Coleta e identificação dos 18 estados OK')
function press(code){
 env.onkeydown({code,preventDefault(){}})
 env.onkeyup({code})
 vm.runInContext('hud(game);draw(game,1)',env)
 assert.ok(!select('aside').textContent.includes('undefined'))
}
for(const code of ['Space','KeyE']){
 vm.runInContext(`game=createGame()
 Object.assign(game,{x:3,z:-1,hand:{id:4,stage:1},orders:[{id:4,left:60}]})`,env)
 press('KeyE')
 assert.match(select('aside').textContent,/Automático/)
 vm.runInContext('game.tick(8)',env)
 press('KeyE')
 vm.runInContext('Object.assign(game,{x:-5,z:4})',env)
 press('KeyE')
 vm.runInContext('Object.assign(game,{x:3,z:2})',env)
 press(code)
 vm.runInContext('game.tick(3);hud(game);draw(game,4)',env)
 assert.equal(vm.runInContext('game.served',env),1)
 assert.equal(vm.runInContext('game.score',env),152)
 assert.ok(!select('aside').textContent.includes('undefined'))
}
console.log('Forno e entrega com Espaço ou E pela interface simulada OK')
for(const code of ['ShiftLeft','ShiftRight']){
 vm.runInContext('game=createGame()',env)
 env.onkeydown({code:'KeyS'})
 env.onkeydown({code,key:'Shift',timeStamp:0})
 for(let i=1;i<=3;i++)env.frameFn(116+i*100)
 assert.ok(Math.abs(vm.runInContext('Math.hypot(game.x,game.z-1)',env)-1.92)<1e-6)
 env.onkeyup({code,key:'Shift',timeStamp:300})
 env.frameFn(516)
 assert.equal(vm.runInContext('game.running',env),false)
 env.onkeydown({code,key:'Shift',timeStamp:410})
 env.onkeyup({code,key:'Shift',timeStamp:480})
 env.frameFn(616)
 assert.ok(vm.runInContext('game.cool>0',env))
 env.onkeyup({code:'KeyS'})
 lastReset()
}
function lastReset(){vm.runInContext('last=116',env)}
const runner=createGame()
runner.z=0
for(let i=0;i<30;i++)runner.tick(.1,1,0,false,false,true)
assert.ok(runner.x<=.21)
console.log('Corrida, caminhada, impulso e colisão OK')
function widget(){
 return {style:{},children:[],append(b){this.children.push(b)},add(b){this.append(b)},
 replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}}
}
env.document.createElement=widget
env.Option=class {constructor(text,value){Object.assign(this,{text,value})}}
env.localStorage={getItem(){return null},setItem(k,v){this[k]=v}}
for(const selector of ['#maps','#palette','#board'])Object.assign(select(selector),widget())
select('dialog').classList={add(){},remove(){},contains(){return false}}
select('#team').value='1'
vm.runInContext(fs.readFileSync('studio.js','utf8'),env)
assert.equal(select('#maps').children.length,4)
select('#maps').value='1'
select('#team').value='4'
select('#team').onchange()
select('#edit').onclick()
assert.equal(select('#board').children.length,169)
select('#empty').onclick()
assert.equal(select('#save').disabled,true)
select('#undo').onclick()
select('#board').children[41].onclick()
assert.equal(select('#save').disabled,true)
select('#undo').onclick()
select('#board').children[21].onclick()
select('#title').value='Teste'
select('#period').value='12'
select('#save').onclick()
assert.equal(select('#maps').children.length,5)
assert.equal(JSON.parse(env.localStorage['serve-it-up.maps.v1'])[0].period,12)
select('#primary').onclick()
env.onkeydown({code:'ArrowRight'})
env.frameFn(100)
assert.equal(vm.runInContext('game.world.players[1].walk',env),true)
assert.equal(vm.runInContext('game.world.map.name',env),'Teste')
console.log('Edição, salvamento e partida local em interface simulada OK')




vm.runInContext('Object.assign(game,{x:-2,z:1,dx:1,dz:0,hand:{id:2,stage:0}})',env)
press('KeyQ')
assert.equal(vm.runInContext('game.world.flights.length',env),1)
vm.runInContext('game.tick(.5);draw(game,2);hud(game)',env)
assert.equal(vm.runInContext('game.world.flights.length',env),0)
vm.runInContext("game.hand={dirty:'Copo'};draw(game,3);hud(game)",env)
assert.match(select('aside').textContent,/Pia/)
