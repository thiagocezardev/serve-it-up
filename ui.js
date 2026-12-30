const $=s=>document.querySelector(s),dialog=$('dialog'),keys=new Set()
let game=createGame(),last=performance.now(),dash=false,previous=''
const shiftHeld=()=>keys.has('ShiftLeft')||keys.has('ShiftRight')
let shiftStart=0
let network=null
const bindings=[
 ['KeyW','KeyA','KeyS','KeyD','KeyE','Space','ShiftLeft','KeyQ'],
 ['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Enter','Period','ShiftRight','Comma'],
 ['KeyI','KeyJ','KeyK','KeyL','KeyO','KeyU','KeyP','KeyY'],
 ['Numpad8','Numpad4','Numpad5','Numpad6','Numpad9','Numpad7','NumpadAdd','Numpad0']
]
function menu(title,text,action,restart=false){
 keys.clear();dash=false
 $('h1').textContent=title;$('p').innerHTML=text;$('#primary').textContent=action
 $('#primary').onclick=()=>{if(restart)game=createGame(game.world.map,game.world.players.length);dialog.close();last=performance.now()}
 if(typeof configureMenu==='function')configureMenu(restart)
 if(!dialog.open)dialog.showModal()
}
function pause(){menu('Em pausa','Cada pedido vale 100 pontos mais gorjeta.<br>Entregas em sequência rendem até 3×.<br>Erros e atrasos custam 30 pontos.','Continuar')}
dialog.oncancel=e=>e.preventDefault?.()
onkeydown=e=>{
 if(network?.active)return network.key(e,true)
 if(e.repeat)return
 if(dialog.open){if(!dialog.classList?.contains('editing')&&e.code==='Escape'&&$('#primary').textContent==='Continuar')dialog.close();return}
 if(e.key==='Shift'&&!shiftHeld())shiftStart=e.timeStamp
 keys.add(e.code)
 if(e.code==='Escape'){e.preventDefault?.();pause();return}
 for(const p of game.world.players){
  const row=bindings[p.number]
  if(row.includes(e.code))e.preventDefault?.()
  if(e.code===row[7])p.throwItem()
  if(e.code===row[4]||e.code===row[5])p.use(e.code===row[5])
 }
}
onkeyup=e=>{
 if(network?.active)return network.key(e,false)
 if(keys.delete(e.code)&&(game.world.players.length===1||e.code==='ShiftLeft')&&e.key==='Shift'&&!shiftHeld()&&e.timeStamp-shiftStart<180)dash=true
 for(const p of game.world.players)if(e.code===bindings[p.number][5])p.job=null
}
onblur=()=>{if(network?.active)network.blur();else if(!dialog.open)pause()}
function hud(g){
 let sec=Math.ceil(g.time)
 $('time').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 $('header div').textContent=g.score+' pts　×'+Math.max(1,Math.min(3,g.combo))
 const html=g.orders.map(o=>{
 const r=recipes[o.id]
 return '<article>'+r.product+' '+r.name+'　'+(o.left<15?'⚠ ':'')+Math.ceil(o.left)+'s<small>'+r.icon+' '+r.raw+' → '+r.steps.join(' → ')+'</small><i style="width:'+Math.ceil(o.left/g.world.limit*100)+'%;background:'+(o.left<15?'#ed5044':'#23b89b')+'"></i></article>'
 }).join('')
 if(html!==previous){$('section').innerHTML=html;previous=html}
 const h=g.hand,s=g.near()
 let hint='Escolha um pedido e pegue o ingrediente com E'
 if(g.job)hint='Segure Espaço • '+g.job.s.name
 else if(s?.duration&&s.item){
  const dish=recipes[s.item.id].name
  hint=dish+' • '+(s.remaining>0?'Automático • '+Math.ceil(s.remaining)+'s • Pode sair':h?'Libere as mãos':'E • Retirar')
 }else if(h){
  hint=food(h).icon+' '+food(h).name+(h.dirty?'':' • '+h.stage+'/'+recipes[h.id].steps.length)+' → '+next(h)
  if(s?.name===next(h))hint+=next(h)==='Entrega'?' [E • Servir]':!h.dirty&&h.stage>=2?' [E • Montar]':s.duration?' [E • Iniciar e sair]':' [Segure Espaço]'
 }else if(s?.name==='Retorno')hint=g.world.dirty.length?'E • Pegar louça suja → Pia':'Aguardando devolução'
 else if(s?.name==='Coletar')hint='E • '+food(s.item).name
 else if(s&&['Copo','Prato','Fôrma','Palito'].includes(s.name))hint='Traga o alimento para montar • '+s.name
 else if(s)hint=s.duration?s.name+' • Automático':s.name==='Entrega'?'Traga um pedido pronto':s.id!=null||s.name==='Bancada'||s.name==='Lixo'?'E • '+(s.item?food(s.item).name:s.name):s.name+' • Manual'
 const w=g.world
 const due=w.returns.length?' • próxima em '+Math.ceil(w.returns[0].due-w.clock)+'s':''
 $('#dishes').textContent='Pratos '+w.clean.Prato+' · Copos '+w.clean.Copo+' · Sujos '+w.dirty.length+due
 $('header span').textContent=w.map.name
 $('#event').textContent=w.gaps.some(s=>bridge(s.name))?(w.isolated?'Fenda aberta':w.gaps.some(s=>s.name===(w.phase?'Ponte B':'Ponte A'))?'Ponte '+(w.phase?'B':'A'):'Sem ponte')+' • '+Math.ceil(w.untilChange())+'s':w.cars.length?'Trânsito • '+Math.ceil(w.period-w.clock%w.period)+'s':''
 $('aside').textContent=w.players.length===1||network?.active?hint:w.players.map(p=>'P'+(p.number+1)+' '+(p.job?p.job.s.name:p.hand?food(p.hand).name+' → '+next(p.hand):p.near()?.name||'livre')).join('　|　')
}
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now
 if(network?.active)network.frame(now)
 else if(!dialog.open){
 const w=game.world
 for(const p of w.players){
  const [up,left,down,right,,work,run]=bindings[p.number]
  const x=keys.has(right)-keys.has(left),y=keys.has(down)-keys.has(up)
  p.tick(dt,y+x,y-x,!p.number&&dash,keys.has(work),w.players.length===1?shiftHeld():keys.has(run))
 }
 dash=false
 draw(game,now/1000);hud(game)
 if(!game.time)menu('Fim do turno',game.score+' pontos • '+game.served+' entregas • '+game.miss+' falhas<br><b>'+('★'.repeat([100,400,800].filter(v=>game.score>=v).length)||'Tente servir um pedido')+'</b>','Jogar novamente',true)
 }
 requestAnimationFrame(frame)
}
draw(game,0);hud(game)
menu('Serve It Up!','Você tem <b>3 minutos</b> para servir os pedidos.<br>Pegue com <b>E</b> e siga o marcador verde.<br>Segure <b>Espaço</b> nas estações manuais.<br>No forno, chapa e fritadeira, use <b>E</b> para iniciar.<br>Você pode sair. Volte e use <b>E</b> para retirar e servir.','Abrir o café')
requestAnimationFrame(frame)

