const canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
const project=(x,z,y=0)=>[Math.round(660+46*(x-z)),Math.round(412+23*(x+z)-54*y)]
function poly(points,color){
 c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fill()
}
function tint(hex,f){return 'rgb('+[1,3,5].map(i=>Math.floor(parseInt(hex.slice(i,i+2),16)*f)).join(',')+')'}
function box(x,z,y,w,d,h,color,dx=0,dz=1){
 const layer=a=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
  project(x+(dz*w*u+dx*d*v)/2,z+(dz*d*v-dx*w*u)/2,a))
 const b=layer(y),t=layer(y+h)
 for(const i of [dz>dx?1:3,dx+dz>0?2:0]){
  const j=(i+1)%4
  poly([b[i],b[j],t[j],t[i]],tint(color,i%2?.62:.82))
 }
 poly(t,color)
}
function label(x,y,str,bg='#252036',fg='#fff5db'){
 c.font='bold 16px Trebuchet MS, sans-serif';c.textAlign='center'
 const w=Math.ceil(c.measureText(str).width)+14
 c.fillStyle=bg;c.beginPath();c.roundRect(x-w/2,y-13,w,19,5);c.fill()
 c.fillStyle=fg;c.fillText(str,x,y+1)
}
const floor=document.createElement('canvas')
floor.width=1320;floor.height=780
let cachedMap
const uniforms=['#2789ad','#db527e','#6db345','#b174e9']
function scenery(w){
 const a=w.map.cells,sea=a.includes('Mar'),hot=a.includes('Lava'),city=a.includes('Via')
 c.clearRect(0,0,1320,780)
 const palette=sea?['#d18a51','#eda964']:hot?['#9785aa','#b39fc7']:city?['#87bfc4','#acd3cf']:['#ffd899','#ffe6b9']
 if(sea){
  box(0,0,-.65,14,14,.16,'#2484aa')
  for(let k=-6;k<=6;k++){
   box(k,6.76,-.47,.56,.05,.02,'#86e4eb')
   box(-6.77,k,-.46,.06,.55,.02,'#9eddff')
  }
 }
 for(let sum=-12;sum<=12;sum++)for(let i=-6;i<=6;i++){
  const j=sum-i
  if(Math.abs(j)>6)continue
  const tile=a[indexAt(i,j)]
  if(tile==='Mar'||tile==='Lava'||bridge(tile)){
   box(i,j,-.55,1,1,.15,hot?'#fd4e24':'#19799f')
   continue
  }
  const road=tile==='Via'
  box(i,j,-.43,1,1,.39,sea?'#a75235':hot?'#59435f':'#995863')
  box(i,j,-.05,.99,.99,.05,road?'#454664':palette[Math.abs(sum)%2])
  if(road){
   box(i,j,.01,.055,.46,.01,'#ffe7a8')
   for(const d of [-1,1])box(i+d*.45,j,.01,.055,1,.01,'#fc998b')
  }
  if(sea)for(const d of [-1,1])box(i,j+d*.29,.005,.97,.018,.005,'#b87246')
  if((i===-6||j===-6)&&!road){
   const x=i===-6?1:0
   box(i-.5*x,j-.5*(1-x),0,x?.12:1,x?1:.12,.45,sea?'#954b32':hot?'#563b64':'#72b8af')
   box(i-.5*x,j-.5*(1-x),.45,x?.17:1,x?1:.17,.09,'#ffe2ac')
  }
 }
 if(sea)for(const [x,z] of [[-3,6.6],[6.6,-3]]){
  box(x,z,-.3,.14,.14,2.55,'#704137')
  for(let j=0;j<6;j++)box(x+.09*j,z,.85+j*.2,1.15-j*.18,.08,.21,j%2?'#fff6d1':'#f132054')
 }
 const buffer=floor.getContext('2d')
 buffer.clearRect(0,0,1320,780);buffer.drawImage(canvas,0,0)
 cachedMap=w.map
}
function terrainFrame(w){
 if(cachedMap!==w.map)scenery(w)
 c.clearRect(0,0,1320,780);c.drawImage(floor,0,0)
 const hot=w.map.cells.includes('Lava'),left=w.untilChange()
 for(const s of w.gaps){
  const {x,z}=s
  if(w.open(s)){
   box(x,z,-.2,1,1,.2,'#87523c')
   for(let i=-2;i<=2;i++)box(x+i*.19,z,.01,.17,.94,.04,left<2?'#ff8055':'#ffdb74')
  }else{
   for(let i=-1;i<=1;i++)box(x+i*.29,z+.19*Math.sin(w.clock*3+i+x+z),-.34,.19,.07,.04,hot?'#ffd945':'#81dfef')
   if(bridge(s.name))label(...project(x,z,-.21),s.name.slice(-1))
  }
 }
 for(const car of w.cars){
  const {x,z,dir}=car
  if(Math.abs(z)>7)continue
  for(const u of [-1,1])for(const v of [-1,1])box(x+u*.32,z+v*.39,.01,.17,.27,.27,'#28253e')
  box(x,z,.19,.8,1.4,.34,'#fe5455')
  box(x,z-dir*.08,.53,.68,.77,.29,'#4a6689')
  box(x,z-dir*.08,.82,.73,.79,.07,'#ff7363')
  for(const u of [-1,1])box(x+u*.24,z+.69*dir,.32,.18,.07,.12,'#fffac9')
 }
}
function station(s,g,near,time){
 const {x,z,name:n}=s,r=recipes[s.id],active=near===s,target=g.world.players.some(p=>p.hand&&next(p.hand)===n)
 const b=(y,w,d,h,k,u=0,v=0)=>box(x+u,z+v,y,w,d,h,k)
 const color=n==='Entrega'?'#54de99':n==='Bancada'?'#bb8066':n==='Lixo'?'#8992a4':z===4||x===-4&&z>0?'#37c9cd':x>0?'#fa8fab':'#ff8253'
 b(0,.94,.94,.61,color);b(.12,.96,.96,.06,'#653d50')
 b(.61,1,1,.12,active?'#ffed3e':target?'#7aff92':'#fff1cd')
 if(r){
 b(.73,.83,.83,.14,'#b77947')
 for(let i of [-1,1])for(let j of [-1,1]){
 b(.87,.31,.31,.25,r.color,i*.18,j*.18)
 b(1.12,.13,.13,.07,s.id>1&&s.id!==4?'#63b952':'#ffe4a3',i*.18,j*.18)}
 }else if(n==='Bancada'){if(s.item)foodIcon(s.item,...project(x,z,1.04),29)}
 else if(n==='Pia'){
  b(.73,.84,.78,.12,'#738cac');b(.85,.67,.58,.03,'#64dafa')
  b(.85,.09,.08,.41,'#c7eaff',0,-.34);b(1.22,.09,.4,.08,'#c7eaff',0,-.19)
 }else if(['Prato','Copo','Palito','Fôrma','Retorno'].includes(n)){
  const stock=n==='Retorno'?g.world.dirty.length:g.world.clean[n]??1
  for(let i=0;i<stock;i++)b(.74+i*.075,.52,.52,.07,n==='Retorno'?'#ad704e':'#eaf7ff')
  const icon={Prato:'🍽',Copo:'🥛',Palito:'🥢',Fôrma:'🧁',Retorno:'🧽'}[n]
  c.save();c.font='28px "Segoe UI Emoji"';c.textAlign='center'
  c.fillText(icon,...project(x,z,1.09));c.restore()
 }
 else if(n==='Corte'){b(.73,.77,.55,.08,'#eda557');b(.81,.5,.06,.17,'#acbfd2');b(.94,.28,.08,.09,'#392639',.32)}
 else if(n==='Entrega'){b(.73,.7,.7,.06,'#30986f');b(.79,.36,.36,.21,'#ffbd26');b(1,.12,.12,.1,'#874632')}
 else if(n==='Lixo'){b(.73,.76,.76,.04,'#302944')}
 else if(['Prensa','Batedeira'].includes(n)){
 b(.73,.6,.6,.12,color);b(.85,.46,.46,.28,'#d5f5f2');b(.84,.17,.48,.65,color,-.28);b(1.4,.73,.5,.14,color);b(1.13,.12,.12,.27,'#5b6376')
 }else if(n==='Gelo'){for(let i=-1;i<=1;i++)b(.73,.29,.36,.25,'#94e9ff',i*.29,i*.15)}
 else{b(.73,.84,.84,.1,'#40394a')
 if(n==='Forno'){b(.83,.83,.83,.51,'#96acbc');b(.88,.62,.04,.34,'#542e40',0,.42);b(.93,.45,.05,.16,'#ff8147',0,.44)}
 else for(let i=-2;i<=2;i++)b(.83,.1,.67,.06,n==='Chapa'?'#eb7154':'#ffbf39',i*.15)}
 if(target)b(1.8+.09*Math.sin(time*6),.2,.2,.2,'#55ff87')
}
function food(h){
 if(h.dirty)return {icon:'🧽',name:h.dirty+' sujo'}
 const r=recipes[h.id]
 const prepared=['Batata cortada','Carne cortada','Limão espremido','Abacaxi espremido','Massa de brownie','Massa de morango']
 const done=next(h)==='Entrega'
 const name=h.stage<2?[r.raw,prepared[h.id]][h.stage]:r.name+(done?' ✓':h.id===1&&h.stage===3?' + palito':'')
 return {icon:h.stage>=2?r.product:r.icon,name}
}
function foodIcon(h,x,y,size){
 c.save()
 c.textAlign='center';c.textBaseline='middle'
 c.font=Math.round(size)+'px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'
 c.fillStyle='#302339'
 c.fillText(food(h).icon,Math.round(x),Math.round(y))
 c.restore()
}
function carry(g,t){
 const p=g.pickup?.progress??1
 const ease=p*p*(3-2*p)
 const bob=g.walk?2*Math.sin(t*(g.running?24:16)):0
 const [tx,ty]=project(g.x+.53*g.dx,g.z+.53*g.dz,.86)
 const [sx,sy]=g.pickup?project(g.pickup.x,g.pickup.z,1.12):[tx,ty]
 const x=sx+(tx-sx)*ease,y=sy+(ty-sy)*ease-67*Math.sin(p*Math.PI)+bob
 if(p<1||g.dx+g.dz>=0)foodIcon(g.hand,x,y,27+10*Math.sin(p*Math.PI))
 // A identificação fica acima do chapéu mesmo de costas para a câmera.
 const [cx,cy]=project(g.x,g.z,2.1)
 const item=food(g.hand)
 const top=Math.max(18,cy)
 label(cx,top,'      '+item.name,'#fff1cb','#39223b')
 foodIcon(g.hand,cx-c.measureText(item.name).width/2-10,top-4,18)
 return top
}
function chef(g,t){
 const {x,z,dx,dz}=g
 // u segue a lateral do chef e v aponta para a frente.
 const b=(y,w,d,h,k,u=0,v=0)=>box(x+dz*u+dx*v,z-dx*u+dz*v,y,w,d,h,k,dx,dz)
 const front=dx+dz,side=dz-dx
 const reach=g.hand?1+.35*Math.sin((g.pickup?.progress??1)*Math.PI):0
 const arms=i=>{
  const lift=.4+.1*reach+(g.job?.1*Math.sin(t*26):0)
  b(lift,.17,.23+.2*reach,.25,'#fff5df',i*.32,.05+.14*reach)
  if(reach)b(lift,.16,.16,.17,'#ffb374',i*.28,.42*reach)
 }
 let a=g.walk?(g.running?.16:.09)*Math.sin(t*(g.running?24:16)):0
 box(x,z,.01,.68,.62,.01,'#ce986e')
 for(let i of [-1,1])b(.04,.21,.24,.19,'#402a41',i*.15,i*a)
 for(const i of [-1,1])if(i*side<0)arms(i)
 b(.22,.47,.4,.43,uniforms[g.number]);b(.54,.51,.45,.11,'#ff5244')
 if(front>0)b(.24,.31,.03,.29,'#fff5df',0,.21)
 for(const i of [-1,1])if(i*side>=0)arms(i)
 b(.66,.58,.56,.5,'#ffb374')
 if(front<0)b(.73,.58,.06,.37,'#583346',0,-.27)
 for(const i of [-1,1]){
  if(front>0)b(.88,.065,.04,.105,'#302339',i*.14,.29)
  if(i*side>0)b(.76,.04,.23,.33,'#583346',i*.29,-.17)
 }
 if(front>=0)b(.81,.11,.1,.09,'#ef8756',0,.31)
 b(1.08,.63,.62,.11,'#583346')
 b(1.17,.62,.6,.2,'#fff4db');b(1.35,.79,.76,.23,'#ffffff');b(1.57,.44,.47,.09,'#fffdf5')
 if(g.hand&&front>=0)b(.53,.65,.42,.06,'#fff1cb',0,.53)
}
function draw(g,t){
 terrainFrame(g.world)
 const team=g.world.players
 const near=g.near()
 for(const p of team){
  const target=p.aim()
  if(target){
   const {x,z,bench}=target
   box(x,z,bench?.75:.02,.8,.8,.035,uniforms[p.number])
   label(...project(x,z,bench?1.35:.27),['Q',',','Y','0'][p.number]+' ↗',uniforms[p.number])
  }
 }
 for(let s of [...g.stations,...team.filter(p=>!p.absent)].sort((a,b)=>a.x+a.z-b.x-b.z))team.includes(s)?chef(s,t):station(s,g,near,t)
 for(let s of g.stations){
 if(s.name==='Bancada'&&!s.item&&s!==near)continue
 const [x,y]=project(s.x,s.z,.35)
 const running=s.duration&&s.item
 const stock=s.name==='Retorno'?g.world.dirty.length:g.world.clean[s.name]
 const caption=stock!=null?s.name+' ×'+stock:running?s.name+(s.remaining?' • '+Math.ceil(s.remaining)+'s':' • Pronto'):s.item?food(s.item).name:s.name
 label(x,y,caption,s===near?'#ffdf55':running&&!s.remaining?'#12674b':'#29243bed',s===near?'#28233a':'#fff6db')
 if(running){
  c.fillStyle='#292339';c.fillRect(x-32,y+7,64,8)
  c.fillStyle=s.remaining?'#ffb549':'#70ffb9'
  c.fillRect(x-30,y+9,60*(1-s.remaining/s.duration),4)
  foodIcon(s.item,x,y-34,24)
 }
 }
 for(const d of g.world.drops){
  foodIcon(d.item,...project(d.x,d.z,.39),32)
  label(...project(d.x,d.z,-.12),food(d.item).name)
 }
 for(const f of g.world.flights){
  const u=(g.world.clock-f.start)/(f.end-f.start)
  foodIcon(f.item,...project(f.x0+(f.x-f.x0)*u,f.z0+(f.z-f.z0)*u,1+2.3*Math.sin(Math.PI*u)),36)
 }
 for(const p of team)if(!p.absent)playerInfo(p,t)
}
function playerInfo(g,t){
 const [x,base]=project(g.x,g.z,2.24)
 if(g.world.players.length>1)label(x+31,base+36,g.tag||'P'+(g.number+1),uniforms[g.number])
 const y=g.hand?carry(g,t)-25:base
 if(g.job){c.fillStyle='#292339';c.fillRect(x-32,y,64,9);c.fillStyle='#70ffb9';c.fillRect(x-30,y+2,60*g.job.elapsed/g.job.duration,5)}
 else if(g.flash>0)label(x,y,g.msg)
}
