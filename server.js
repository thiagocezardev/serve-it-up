const http=require('node:http')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {networkInterfaces}=require('node:os')
const {randomBytes}=require('node:crypto')
const {upgrade}=require('./transport')
const {validateMap}=require('./maps')
const {createGame}=require('./game')

function snapshot(w){
 const {clock,phase,isolated,time,score,combo,served,miss,orders,clean,dirty,returns,drops,cars}=w
 return JSON.stringify({type:'state',world:{clock,phase,isolated,time,score,combo,served,miss,orders,clean,dirty,returns,drops,cars,
  flights:w.flights.map(({owner,bench,...f})=>f)},
  stations:w.stations.map(s=>[s.item,s.remaining]),held:w.gaps.map(s=>!!s.held),
  players:w.players.map(p=>({
   x:p.x,z:p.z,dx:p.dx,dz:p.dz,absent:!!p.absent,walk:!!p.walk,running:!!p.running,stun:p.stun,
   hand:p.hand||null,job:p.job||null,pickup:p.pickup||null,flash:p.flash,msg:p.msg||''
  }))})
}

function createServer({turnSeconds=180}={}){
 const rooms=new Map(),peers=new Set()
 const files=new Map(['index.html','maps.js','game.js','render.js','ui.js','studio.js','online.js'].map(f=>['/'+f,readFileSync(join(__dirname,f))]))
 const server=http.createServer((req,res)=>{
  const path=req.url.split('?')[0]
  if(path==='/health'){res.end('ok');return}
  const file=files.get(path==='/'?'/index.html':path)
  if(!file||req.method!=='GET'){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':(path.endsWith('.js')?'text/javascript':'text/html')+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(file)
 })
 const send=(peer,data)=>peer?.send(JSON.stringify(data))
 const fail=(peer,message)=>send(peer,{type:'error',message})
 function broadcast(r,data){
  const text=JSON.stringify(data)
  for(const u of r.members)u.peer?.send(text)
 }
 function info(r){
  broadcast(r,{type:'room',code:r.code,map:r.map,host:r.host?.id,phase:r.phase,
   members:r.members.map(u=>({id:u.id,name:u.name,avatar:u.avatar,ready:u.ready,connected:!!u.peer}))})
 }
 function connect(r,u,peer){
  u.peer=peer;peer.user=u;peer.room=r;u.keys={};u.last=Date.now()
  if(!r.host?.peer)r.host=u
  send(peer,{type:'welcome',code:r.code,id:u.id,token:u.token})
  info(r)
  if(r.phase==='play')peer.send(snapshot(r.world))
  if(r.phase==='end')send(peer,r.result)
 }
 function depart(peer,quit=false){
  const r=peer.room,u=peer.user
  if(!u||peer!==u.peer)return
  u.peer=null;peer.user=null;peer.room=null;u.keys={};u.ready=false
  u.until=quit?0:Date.now()+30000
  if(r.host===u)r.host=r.members.find(m=>m.peer)
  cleanup(r)
  if(rooms.has(r.code))info(r)
 }
 function cleanup(r){
  const expired=r.members.filter(u=>!u.peer&&Date.now()>=u.until&&!u.gone)
  if(!expired.length)return
  for(const u of expired){
   u.gone=true;u.token=null
   const p=r.world?.players[r.members.indexOf(u)]
   if(r.phase==='play'&&p){
    if(p.hand)r.world.drops.push({x:p.x,z:p.z,name:'Coletar',item:p.hand})
    p.hand=null;p.job=null;p.absent=true
   }
  }
  if(r.members.every(u=>u.gone)){rooms.delete(r.code);return}
  if(r.phase!=='play')r.members=r.members.filter(u=>!u.gone)
  info(r)
 }
 function handle(peer,m){
  const r=peer.room,u=peer.user
  peer.lastSeen=Date.now()
  if(m.type==='ping'){send(peer,{type:'pong'});return}
  if(!u){
   let room=rooms.get(m.code)
   if(m.type==='resume'){
    const old=room?.members.find(a=>a.token&&a.token===m.token)
    if(!old||(!old.peer&&Date.now()>old.until))return fail(peer,'A reserva expirou. Entre novamente.')
    old.peer?.close()
    return connect(room,old,peer)
   }
   if(!['create','join'].includes(m.type))return
   const name=typeof m.name==='string'?m.name.trim().slice(0,16):''
   if(!name)return fail(peer,'Informe seu apelido.')
   if(m.type==='create'){
    if(rooms.size>=64)return fail(peer,'Servidor cheio.')
    const issue=validateMap(m.map)
    if(issue)return fail(peer,issue)
    let code
    do{code=randomBytes(4).toString('hex').toUpperCase()}while(rooms.has(code))
    const {name,period,cells}=m.map
    room={code,map:{name,period,cells},members:[],phase:'lobby'}
    rooms.set(code,room)
   }
   if(!room)return fail(peer,'Sala não encontrada.')
   if(room.phase!=='lobby'||room.members.length>=4)return fail(peer,'Sala cheia ou partida em andamento.')
   const member={name,avatar:[0,1,2,3].includes(m.avatar)?m.avatar:0,id:randomBytes(8).toString('hex'),token:randomBytes(24).toString('hex'),ready:false}
   room.members.push(member)
   return connect(room,member,peer)
  }
  if(m.type==='leave')return depart(peer,true)
  if(m.type==='ready'&&r.phase!=='play'){
   if(r.phase==='end'){r.phase='lobby';r.world=null}
   u.ready=!u.ready;info(r);return
  }
  if(m.type==='start'&&r.phase==='lobby'&&r.host===u){
   if(r.members.length<2||!r.members.every(a=>a.ready&&a.peer))return fail(peer,'Aguarde pelo menos dois chefs e todos prontos.')
   r.world=createGame(r.map,r.members.length).world
   r.world.time=turnSeconds
   r.phase='play'
   for(const a of r.members){a.keys={};a.ready=false}
   info(r);return
  }
  if(m.type!=='input'||r.phase!=='play')return
  const p=r.world.players[r.members.indexOf(u)]
  const direction=v=>[-1,0,1].includes(v)?v:0
  u.keys={x:direction(m.x),y:direction(m.y),work:m.work===true,run:m.run===true,dash:u.keys.dash||m.dash===true}
  u.last=Date.now()
  if(!u.keys.work)p.job=null
  if(m.action==='use')p.use()
  if(m.action==='work'&&u.keys.work)p.use(true)
  if(m.action==='throw')p.throwItem()
 }
 server.on('upgrade',(req,s,head)=>{
  if(peers.size>=256){s.destroy();return}
  const peer=upgrade(req,s,head,handle,p=>{peers.delete(p);depart(p)})
  if(peer){peer.lastSeen=Date.now();peers.add(peer)}
 })
 let last=performance.now(),acc=0,tick=0
 const timer=setInterval(()=>{
  const now=performance.now()
  acc+=Math.min(.25,(now-last)/1000);last=now
  while(acc>=1/60){
   acc-=1/60;tick++
   if(tick%60===0)for(const p of peers)if(Date.now()-p.lastSeen>20000)p.close()
   for(const r of rooms.values()){
    if(tick%30===0)cleanup(r)
    if(r.phase!=='play')continue
    const w=r.world
    r.members.forEach((a,i)=>{
     if(Date.now()-a.last>1500)a.keys={}
     const k=a.keys,x=k.x||0,y=k.y||0
     w.players[i].tick(1/60,y+x,y-x,k.dash,k.work,k.run)
     k.dash=false
    })
    if(!w.time){
     r.phase='end';r.members=r.members.filter(a=>!a.gone)
     r.result={type:'end',score:w.score,served:w.served,miss:w.miss}
     info(r);broadcast(r,r.result)
    }else if(tick%3===0){
     const data=snapshot(w)
     for(const a of r.members)a.peer?.send(data)
    }
   }
  }
 },8)
 timer.unref()
 server.on('close',()=>clearInterval(timer))
 server.shutdown=()=>{for(const p of peers)p.close();server.close()}
 return server
}
if(require.main===module){
 const port=Number(process.env.PORT||8080)
 const host=process.env.HOST||'0.0.0.0'
 createServer().listen(port,host,()=>{
  console.log('Serve It Up! http://localhost:'+port)
  if(host==='0.0.0.0')for(const list of Object.values(networkInterfaces())){
   for(const a of list)if(a.family==='IPv4'&&!a.internal)console.log('Rede local: http://'+a.address+':'+port)
  }
 })
}
module.exports={createServer}
