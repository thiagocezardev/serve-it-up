const libraryKey='serve-it-up.maps.v1'
let custom=[]
try{
 const data=JSON.parse(localStorage.getItem(libraryKey)||'[]')
 if(Array.isArray(data))custom=data.map(m=>expandMap(m)).filter(m=>!validateMap(m))
}catch{}
const mapSelect=$('#maps'),teamSelect=$('#team'),board=$('#board')
const available=()=>[...presets,...custom]
const selected=()=>available()[+mapSelect.value]||presets[0]
const help=[
 'P1 • WASD / E / Espaço / Shift esquerdo / Q',
 'P2 • Setas / Enter / ponto (.) / Shift direito / vírgula',
 'P3 • IJKL / O / U / P / Y',
 'P4 • Num 8456 / 9 / 7 / + / 0'
]
function populate(i){
 mapSelect.replaceChildren()
 available().forEach((m,j)=>mapSelect.add(new Option(m.name,j)))
 mapSelect.value=String(i)
}
function preview(){
 const m=selected(),n=+teamSelect.value
 game=createGame(m,n)
 const w=game.world
 const mechanic=w.split?'Fenda • pontes recolhidas nos últimos '+(w.period/4).toFixed(1)+' s de cada ciclo. ':w.gaps.some(s=>bridge(s.name))?'Passagens A e B alternam a cada '+w.period.toFixed(1)+' s. ':''
 $('#summary').textContent=mechanic+(w.cars.length?'Desvie dos carros para evitar atrasos. ':'')+w.limit+' s por pedido • Forno '+(8*w.factor).toFixed(1)+' s'
 $('#controls').textContent=help.slice(0,n).join(' · ')
 $('footer').textContent=n===1?'WASD · mover　 Shift · correr ou toque para impulso　 Q · arremessar　 E · interagir　 Segure Espaço · preparo manual　 Esc · pausa':help.slice(0,n).join('　|　')+'　Esc · pausa'
 $('dialog b').textContent=m.name+' ✦ '+(n===1?'Solo':n+' chefs locais')
 draw(game,0);hud(game)
}
function configureMenu(restart){
 $('#setup').hidden=$('#edit').hidden=true
 $('#exit').hidden=false
 $('#exit').textContent=restart?'Trocar mapa':'Encerrar turno e trocar mapa'
}
function home(){
 menu('Serve It Up!','<b>3 minutos</b> para servir. Pegue e entregue com E.<br>Segure Espaço para trabalhar ou use E para ligar e retirar.<br>Monte com E. Leve a louça do Retorno à Pia e segure a tecla de trabalho.<br>Controles por chef • mover / interagir / trabalhar / correr / lançar','Jogar')
 $('#setup').hidden=$('#edit').hidden=false
 $('#exit').hidden=true
 preview()
}
mapSelect.onchange=teamSelect.onchange=preview
$('#exit').onclick=home
let draft,historyStack=[],brush='Bancada'
const icons=['·','★','≈','♨','A','B','⇅','🥔','🥩','🍋','🍍','🍫','🍓','🔪','Chapa','Frit.','Prensa','Gelo','Bater','Forno','✓','🗑','▣','🍽','🥛','🧁','╱','🚰','↩']
function paint(){
 board.replaceChildren()
 draft.cells.forEach((tile,i)=>{
  const b=document.createElement('button')
  b.textContent=icons[tiles.indexOf(tile)]
  b.title=tile+' • '+(i%13+1)+', '+(1+Math.floor(i/13))
  b.setAttribute('aria-label',b.title)
  b.style.background=({Mar:'#54c2ec',Lava:'#ff7352',Via:'#a3a4b9',Início:'#a2f794',Entrega:'#56e4ab','Ponte A':'#ffc13d','Ponte B':'#ff9cc3',Bancada:'#d09b72'})[tile]|| (tile==='Piso'?'#ffe8be':'#f7c884')
  b.onclick=()=>place(i,brush)
  b.oncontextmenu=e=>{e.preventDefault();place(i,'Piso')}
  board.append(b)
 })
 $('#undo').disabled=!historyStack.length
 checkDraft()
}
function checkDraft(){
 draft.name=$('#title').value.trim()
 draft.period=Number($('#period').value)
 const issue=validateMap(draft)
 $('#status').textContent=issue||'Mapa válido • Clique direito apaga. Via ocupa a coluna. A e B alternam. Com lava, as pontes fecham por ¼ do ciclo.'
 $('#save').disabled=$('#export').disabled=!!issue
 return !issue
}
function remember(){
 historyStack.push(draft.cells.slice())
 if(historyStack.length>100)historyStack.shift()
}
function place(i,t){
 remember()
 const a=draft.cells
 if(t==='Início'&&a.includes(t))a[a.indexOf(t)]='Piso'
 if(t==='Via'||a[i]==='Via')for(let j=i%13;j<169;j+=13)a[j]=t==='Via'?t:'Piso'
 a[i]=t
 paint()
}
function loadDraft(m){
 draft={name:m.name,period:m.period,cells:m.cells.slice()}
 $('#title').value=m.name;$('#period').value=m.period
 historyStack=[]
 paint()
}
tiles.forEach((t,i)=>{
 const b=document.createElement('button')
 b.className='link'
 b.textContent=icons[i]+' '+t
 b.setAttribute('aria-pressed',t===brush)
 b.onclick=()=>{
  brush=t
  for(const button of $('#palette').children)button.setAttribute('aria-pressed',button===b)
 }
 $('#palette').append(b)
})
$('#edit').onclick=()=>{
 dialog.classList.add('editing');$('#editor').hidden=false
 const m=selected()
 loadDraft({...m,name:presets.includes(m)?m.name+' • remix':m.name})
}
$('#undo').onclick=()=>{if(historyStack.length){draft.cells=historyStack.pop();paint()}}
$('#empty').onclick=()=>{remember();draft.cells.fill('Piso');paint()}
$('#period').oninput=$('#title').oninput=checkDraft
function closeEditor(){
 $('#editor').hidden=true;dialog.classList.remove('editing');preview()
}
$('#back').onclick=closeEditor
$('#save').onclick=()=>{
 if(!checkDraft())return
 const m=JSON.parse(JSON.stringify(draft))
 const i=custom.findIndex(a=>a.name===m.name)
 if(presets.some(a=>a.name===m.name))return $('#status').textContent='Escolha um nome diferente dos mapas originais.'
 if(i>=0&&!confirm('Substituir o mapa salvo “'+m.name+'”?'))return
 if(i>=0)custom[i]=m
 else custom.push(m)
 populate(presets.length+custom.indexOf(m))
 closeEditor()
 try{localStorage.setItem(libraryKey,JSON.stringify(custom))}
 catch{$('#summary').textContent='Salvo só nesta sessão. Exporte o JSON para guardar o mapa.'}
}
$('#export').onclick=()=>{
 if(!checkDraft())return
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}))
 link.download=draft.name+'.json';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
$('#import').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 try{
  if(f.size>50000)throw Error()
  const m=expandMap(JSON.parse(await f.text())),issue=validateMap(m)
  if(issue)$('#status').textContent=issue
  else loadDraft(m)
 }catch{$('#status').textContent='Arquivo inválido. Use JSON de até 50 kB.'}
 e.target.value=''
}
populate(0)
home()
