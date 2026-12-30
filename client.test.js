// Executa os scripts reais em duas páginas simuladas, com sockets reais.
const vm=require('node:vm')
const fs=require('node:fs')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const {setTimeout:wait}=require('node:timers/promises')
const server=require('./server').createServer()
const sockets=[]
async function until(condition){
 const stop=Date.now()+3500
 while(!condition()){
  if(Date.now()>stop)throw Error(String(condition))
  await wait(20)
 }
}
function page(url){
 const dom=new Map()
 const context=new Proxy({measureText:()=>({width:32})},{get:(o,k)=>o[k]||(()=>{})})
 function element(){
  const classes=new Set()
  return {classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},
   value:'',style:{},children:[],selectedIndex:0,append(v){this.children.push(v)},add(v){this.append(v)},
   setAttribute(k,v){this[k]=v},replaceChildren(){this.children=[]},showModal(){this.open=true},close(){this.open=false},
   getContext(){return context}}
 }
 function $(s){if(!dom.has(s))dom.set(s,element());return dom.get(s)}
 $('#team').value=1
 const storage=new Map()
 const env=vm.createContext({performance,URLSearchParams,location:new URL(url),history:{replaceState(){}},
  setInterval(){},setTimeout,clearTimeout,sessionStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)},
  document:{querySelector:$,createElement:element},Option:class{},requestAnimationFrame:f=>env.step=f,
  WebSocket:class extends WebSocket{constructor(url){super(url);sockets.push(this)}}})
 for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/src="([^"]+)"/g)){
  vm.runInContext(fs.readFileSync(file,'utf8'),env,{filename:file})
 }
 return {$,env,frame(){env.step(performance.now())}}
}
async function test(){
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const root='http://127.0.0.1:'+server.address().port+'/'
 const a=page(root)
 a.$('#online').onclick()
 a.$('#nickname').value='Chef A'
 a.$('#createRoom').onclick()
 await until(()=>a.$('#invite').value)
 const b=page(a.$('#invite').value)
 assert.equal(b.$('#roomCode').value.length,8)
 b.$('#nickname').value='Chef B';b.$('#joinRoom').onclick()
 await until(()=>b.$('#members').children.length===2)
 a.$('#ready').onclick();b.$('#ready').onclick()
 await until(()=>a.$('#startMatch').disabled===false)
 a.$('#startMatch').onclick()
 await until(()=>!a.$('dialog').open&&!b.$('dialog').open)
 await wait(150)
 a.frame();b.frame()
 assert.match(b.$('header span').textContent,/ms/)
 assert.equal(a.$('section').innerHTML,b.$('section').innerHTML)
 b.env.onkeydown({code:'KeyW',preventDefault(){}})
 await wait(120);b.frame();a.frame()
 b.env.onkeyup({code:'KeyW',preventDefault(){}})
 sockets[1].close()
 await until(()=>sockets.length===3&&!b.$('dialog').open)
 await wait(100);b.frame()
 b.$('#leave').onclick()
 a.$('#leave').onclick()
 assert.equal(a.$('#setup').hidden,false)
 console.log('Fluxo de convite entre dois clientes, HUD, reconexão e volta ao menu OK')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 sockets.forEach(s=>s.close());server.shutdown()
})
