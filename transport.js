// WebSocket RFC 6455: mensagens de texto curtas, sem extensões.
const {createHash}=require('node:crypto')
const {isUtf8}=require('node:buffer')
function upgrade(req,socket,head,onMessage,onClose){
 const key=req.headers['sec-websocket-key']
 if(req.method!=='GET'||req.url!=='/socket'||req.headers.upgrade?.toLowerCase()!=='websocket'||
    req.headers['sec-websocket-version']!=='13'||!key||!/^[A-Za-z0-9+/]{22}==$/.test(key)||
    (req.headers.origin&&!['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin))){
  socket.destroy();return
 }
 const accept=createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
 socket.write(['HTTP/1.1 101 Switching Protocols','Upgrade: websocket','Connection: Upgrade','Sec-WebSocket-Accept: '+accept,'',''].join('\r\n'))
 socket.setNoDelay(true)
 socket.setTimeout(20000,()=>socket.destroy())
 let buf=Buffer.alloc(0),partial=null,budget=150,reset=Date.now()
 function send(data,op=1){
  if(socket.destroyed||socket.writableEnded)return
  const b=Buffer.from(data)
  if(b.length>65535||socket.writableLength>262144)return socket.destroy()
  const prefix=b.length<126?[128|op,b.length]:[128|op,126,b.length>>8,b.length&255]
  socket.write(Buffer.concat([Buffer.from(prefix),b]))
 }
 const peer={send,close:()=>socket.destroy(),pong:Date.now()}
 socket.on('error',()=>socket.destroy())
 socket.on('close',()=>onClose(peer))
 function receive(chunk){
  buf=Buffer.concat([buf,chunk])
  while(buf.length>=2){
   const op=buf[0]&15,fin=!!(buf[0]&128),size=buf[1]&127
   if((buf[0]&112)||!(buf[1]&128)||size===127||op>=8&&(!fin||size>125))return socket.destroy()
   const offset=size===126?4:2
   if(buf.length<offset)return
   const n=size===126?buf.readUInt16BE(2):size
   if(n>8192||size===126&&n<126)return socket.destroy()
   if(buf.length<offset+4+n)return
   if(Date.now()-reset>=1000){budget=150;reset=Date.now()}
   if(--budget<0)return socket.destroy()
   let body=buf.subarray(offset+4,offset+4+n)
   for(let i=0;i<n;i++)body[i]^=buf[offset+i%4]
   buf=buf.subarray(offset+4+n)
   if(op===8){send(body,8);socket.end();return}
   if(op===9){send(body,10);continue}
   if(op===10)continue
   if(op!==(partial?0:1))return socket.destroy()
   if(partial)body=Buffer.concat([partial,body])
   if(body.length>8192)return socket.destroy()
   partial=fin?null:body
   if(!fin)continue
   if(!isUtf8(body))return socket.destroy()
   let message
   try{message=JSON.parse(body.toString())}catch{return socket.destroy()}
   if(message&&typeof message.type==='string')onMessage(peer,message)
  }
 }
 socket.on('data',receive)
 if(head.length)receive(head)
 return peer
}
module.exports={upgrade}
