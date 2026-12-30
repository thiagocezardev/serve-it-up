// A conexão controla apenas a partida online. Os modos locais continuam offline.
;(()=>{
 const faces=['🐱','🐸','🐻','🐰']
 const inviteCode=new URLSearchParams(location.search).get('sala')?.toUpperCase()
 const sessionKey='serve-it-up.session'
 const held=new Set()
 let socket,room,id,token,code,me,mode='home',retryUntil=0,retry,pingAt=0,latency=0
 let positions=[],received=0,shiftAt=0,heartbeat=0
 const text=(id,value)=>$(id).textContent=value
 function send(m){if(socket?.readyState===1)socket.send(JSON.stringify(m))}
 function invite(c){return location.origin+'/?sala='+encodeURIComponent(c)}
 function storeSession(){
  try{
   if(token)sessionStorage.setItem(sessionKey,JSON.stringify({token,code}))
   else sessionStorage.removeItem(sessionKey)
  }catch{}
 }
 function overlay(){
  dialog.classList.add('network');$('#lobby').hidden=false
  if(!dialog.open)dialog.showModal()
 }
 function entry(message=''){
  mode='entry';keys.clear();held.clear();overlay()
  $('#entry').hidden=false;$('#inside').hidden=true
  text('#roomTitle','Cozinha online')
  text('#roomMap','Seu mapa • '+selected().name+' • 2 a 4 chefs')
  text('#notice',message);text('#leave','Voltar')
  $('#roomCode').value=inviteCode||code||''
  const offline=location.protocol==='file:'
  $('#createRoom').disabled=$('#joinRoom').disabled=offline
  if(offline)text('#notice','Inicie o servidor com node server.js e abra http://localhost:8080 para jogar online.')
 }
 function leave(){
  clearTimeout(retry)
  send({type:'leave'})
  mode='home';token=room=me=code=null;storeSession()
  const previous=socket;socket=null;previous?.close()
  dialog.classList.remove('network');$('#lobby').hidden=true
  if(location.protocol!=='file:')history.replaceState(null,'',location.pathname)
  home()
 }
 function connect(message){
  const previous=socket
  const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/socket')
  socket=ws;previous?.close()
  text('#notice',token?'Reconectando…':'Conectando…')
  ws.onopen=()=>{if(socket===ws)send(message)}
  ws.onmessage=e=>{if(socket===ws)receive(JSON.parse(e.data))}
  ws.onclose=()=>{
   if(ws!==socket)return
   socket=null
   if(!token)return entry('Não foi possível conectar ao servidor.')
   mode='reconnect';held.clear();overlay()
   $('#inside').hidden=$('#entry').hidden=true
   text('#notice','Conexão perdida. Tentando voltar ao turno…')
   if(!retryUntil)retryUntil=Date.now()+30000
   if(Date.now()<retryUntil)retry=setTimeout(()=>connect({type:'resume',code,token}),1000)
   else{token=null;storeSession();entry('Reserva expirada. Entre novamente.')}
  }
 }
 function request(type){
  const name=$('#nickname').value.trim()
  if(!name)return text('#notice','Digite seu apelido.')
  const message={type,name,avatar:$('#avatar').selectedIndex}
  if(type==='create')message.map=selected()
  else message.code=$('#roomCode').value.trim().toUpperCase()
  connect(message)
 }
 function showRoom(){
  overlay();mode='room'
  $('#entry').hidden=true;$('#inside').hidden=false
  const mine=room.members.find(u=>u.id===id)
  text('#roomTitle','Sala '+code+' • '+room.members.length+'/4')
  text('#roomMap',room.map.name+' • '+(room.host===id?'Você é o anfitrião':'Cooperativo'))
  $('#invite').value=invite(code)
  $('#members').replaceChildren()
  room.members.forEach((u,i)=>{
   const el=document.createElement('div')
   el.style.borderColor=uniforms[i]
   el.textContent=faces[u.avatar]+' '+u.name+(u.id===id?' (você)':'')+(u.id===room.host?' ★':'')+' · '+(!u.connected?'desconectado':u.ready?'pronto':'aguardando')
   $('#members').append(el)
  })
  text('#ready',mine.ready?'Cancelar pronto':'Estou pronto')
  $('#startMatch').hidden=room.host!==id
  $('#startMatch').disabled=room.members.length<2||!room.members.every(u=>u.connected&&u.ready)
  text('#leave','Sair da sala')
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  text('#notice',room.phase==='end'?'Turno encerrado':local?'Este link funciona só neste computador. Para outros aparelhos, use o endereço de rede local do terminal e informe o código.':'Todos devem confirmar que estão prontos.')
 }
 function begin(){
  const w=createGame(room.map,room.members.length).world
  me=w.players[room.members.findIndex(a=>a.id===id)]
  positions=[];held.clear();mode='play'
  text('footer','WASD · mover　 Shift · correr　 Q · lançar　 E · interagir　 Espaço · trabalhar　 Esc · menu online')
  dialog.close()
 }
 function update(state){
  const w=me.world
  Object.assign(w,state.world)
  state.stations.forEach(([item,remaining],i)=>Object.assign(w.stations[i],{item,remaining}))
  state.held.forEach((held,i)=>w.gaps[i].held=held)
  const initial=!positions.length
  positions=state.players.map((data,i)=>{
   const p=w.players[i],member=room.members[i]
   const start=initial?data:p
   const pos={x:start.x,z:start.z,toX:data.x,toZ:data.z}
   Object.assign(p,data,{tag:faces[member.avatar]+' '+member.name+(member.connected?'':' …')})
   p.x=pos.x;p.z=pos.z
   return pos
  })
  received=performance.now()
 }
 function receive(m){
  if(m.type==='error'){
   if(mode==='reconnect'){token=null;storeSession();entry(m.message)}
   else text('#notice',m.message)
  }
  if(m.type==='welcome'){
   id=m.id;token=m.token;code=m.code;retryUntil=0;storeSession()
   history.replaceState(null,'','/?sala='+code)
  }
  if(m.type==='room'){
   room=m
   if(m.phase==='play'){
    if(mode!=='play')begin()
   }else showRoom()
  }
  if(m.type==='state'&&mode==='play')update(m)
  if(m.type==='end')text('#notice','Fim do turno • '+m.score+' pontos • '+m.served+' entregas • '+m.miss+' falhas')
  if(m.type==='pong')latency=Math.round(performance.now()-pingAt)
 }
 function input(action,dash=false){
  send({type:'input',x:held.has('KeyD')-held.has('KeyA'),y:held.has('KeyS')-held.has('KeyW'),
   work:held.has('Space'),run:held.has('ShiftLeft')||held.has('ShiftRight'),action,dash})
 }
 function blur(){
  held.clear();keys.clear()
  if(mode==='play')input()
 }
 function key(e,down){
  if(mode!=='play'||e.repeat)return
  if(down&&e.code==='Escape'){
   e.preventDefault()
   if(dialog.open){dialog.close();return}
   blur();overlay()
   $('#entry').hidden=$('#inside').hidden=true
   text('#roomTitle','Turno em andamento');text('#roomMap',room.map.name)
   text('#notice','O relógio continua. Pressione Esc para voltar ao jogo.')
   text('#leave','Sair da partida');return
  }
  if(dialog.open||![...bindings[0],'ShiftRight'].includes(e.code))return
  e.preventDefault()
  const shift=e.code.startsWith('Shift')
  if(down){held.add(e.code);if(shift)shiftAt=e.timeStamp}
  else if(!held.delete(e.code))return
  input(down?({KeyE:'use',Space:'work',KeyQ:'throw'})[e.code]:undefined,!down&&shift&&e.timeStamp-shiftAt<180)
 }
 function frame(now){
  if(mode!=='play'||!positions.length)return
  const k=Math.max(0,Math.min(1,(now-received)/50))
  positions.forEach((s,i)=>{
   const p=me.world.players[i]
   p.x=s.x+(s.toX-s.x)*k;p.z=s.z+(s.toZ-s.z)*k
  })
  if(now-heartbeat>500){input();heartbeat=now}
  draw(me,now/1000);hud(me)
  text('header span',room.map.name+' • '+latency+' ms')
 }
 network={get active(){return mode!=='home'},key,blur,frame}
 $('#online').onclick=()=>entry()
 $('#createRoom').onclick=()=>request('create')
 $('#joinRoom').onclick=()=>request('join')
 $('#leave').onclick=leave
 $('#ready').onclick=()=>send({type:'ready'})
 $('#startMatch').onclick=()=>send({type:'start'})
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(invite(code));text('#notice','Link copiado.')}
  catch{$('#invite').select();text('#notice','Pressione Ctrl+C para copiar.')}
 }
 setInterval(()=>{
  if(socket?.readyState===1){pingAt=performance.now();send({type:'ping'})}
 },3000)
 if(inviteCode){
  entry()
  let saved
  try{saved=JSON.parse(sessionStorage.getItem(sessionKey))}catch{}
  if(saved?.code===inviteCode&&saved.token){
   code=inviteCode;token=saved.token;mode='reconnect'
   connect({type:'resume',code,token})
  }
 }
})()
