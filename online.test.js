const assert=require('node:assert/strict')
const {once}=require('node:events')
const {createServer}=require('./server')
const {presets}=require('./maps')
const {setTimeout:wait}=require('node:timers/promises')
const server=createServer({turnSeconds:2}),clients=[]
let url
async function client(){
 const ws=new WebSocket(url+'/socket')
 const c={ws,messages:[],send:m=>ws.send(JSON.stringify(m)),async take(type,filter=()=>true){
  const deadline=Date.now()+3500
  for(;;){
   const i=c.messages.findIndex(m=>m.type===type&&filter(m))
   if(i>=0)return c.messages.splice(i,1)[0]
   if(Date.now()>deadline)throw Error('Tempo esgotado: '+type+' '+JSON.stringify(c.messages.filter(m=>m.type==='error')))
   await wait(10)
  }
 }}
 clients.push(c)
 ws.onmessage=e=>c.messages.push(JSON.parse(e.data))
 await once(ws,'open')
 return c
}
async function test(){
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const host='127.0.0.1:'+server.address().port
 url='ws://'+host
 const page=await (await fetch('http://'+host+'/?sala=ABCD')).text()
 for(const [,path] of page.matchAll(/src="([^"]+)"/g))assert.equal((await fetch('http://'+host+'/'+path)).status,200)
 assert.equal((await fetch('http://'+host+'/server.js')).status,404)
 const a=await client(),map=structuredClone(presets[1])
 map.name='Cozinha compartilhada'
 // Move a batata para junto do ponto de partida.
 const from=map.cells.indexOf('Batata'),to=map.cells.indexOf('Início')+13
 map.cells[from]='Piso';map.cells[to]='Batata'
 a.send({type:'create',map:{...map,cells:[]},name:'Ana'})
 await a.take('error')
 a.send({type:'create',map,name:'Ana'})
 const {code,id}=await a.take('welcome')
 assert.deepEqual((await a.take('room')).map,map)
 a.send({type:'start'});await a.take('error')
 const team=[a]
 for(const name of ['Beto','Cris','Dani']){
  const c=await client()
  c.send({type:'join',name,code})
  c.account=await c.take('welcome')
  team.push(c)
 }
 const extra=await client()
 extra.send({type:'join',name:'Eva',code});await extra.take('error')
 for(const c of team)c.send({type:'ready'})
 const r=await a.take('room',r=>r.members.length===4&&r.members.every(p=>p.ready))
 assert.equal(r.host,id)
 assert.ok(!JSON.stringify(r).includes('token'))
 team[1].send({type:'start'});await wait(80)
 assert.ok(!team[1].messages.some(m=>m.type==='state'))
 a.send({type:'start'})
 for(const c of team)assert.deepEqual((await c.take('room',r=>r.phase==='play')).map,map)
 const states=await Promise.all(team.map(c=>c.take('state')))
 for(const s of states){
  assert.equal(s.players.length,4);assert.equal(s.world.score,0)
  assert.deepEqual(s.world.orders.map(o=>o.id),states[0].world.orders.map(o=>o.id))
 }
 a.send({type:'input',action:'use',score:100000,x:999})
 for(const c of team){
  const s=await c.take('state',s=>s.players[0].hand?.id===0)
  assert.equal(s.world.score,0);assert.equal(s.players[0].x,-2)
 }
 const b=team[1]
 b.send({type:'input',x:1})
 await a.take('state',s=>s.players[1].x!==states[0].players[1].x)
 b.ws.close()
 await a.take('room',r=>r.phase==='play'&&!r.members[1].connected)
 extra.send({type:'resume',code,token:'invalid'});await extra.take('error')
 const returned=await client()
 returned.send({type:'resume',code,token:b.account.token})
 assert.equal((await returned.take('welcome')).id,b.account.id)
 assert.equal((await returned.take('state')).players[0].hand.id,0)
 a.send({type:'leave'})
 await returned.take('room',r=>r.host===b.account.id)
 const result=await returned.take('end')
 assert.deepEqual(result,await team[2].take('end'))
 for(const c of [returned,team[2],team[3]])c.send({type:'ready'})
 await returned.take('room',m=>m.phase==='lobby'&&m.members.length===3&&m.members.every(u=>u.ready))
 returned.send({type:'start'})
 await returned.take('room',m=>m.phase==='play'&&m.members.length===3)
 await returned.take('state',s=>s.players.length===3)
 console.log('Resultados e revanche com três chefs OK')
 console.log('HTTP, convite, mapa, 4 conexões WebSocket, limite, comandos, reconexão e novo anfitrião OK')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 clients.forEach(c=>c.ws.close());server.shutdown()
})
