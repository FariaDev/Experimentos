// MCP por HTTP (Streamable HTTP, sem sessão): um processo só para todas as conversas
import http from 'node:http';
const tools=Array.from({length:17},(_,i)=>({name:'t'+i,description:'x',inputSchema:{type:'object',properties:{}}}));let n=0;
http.createServer((q,s)=>{if(q.method!=='POST'){s.statusCode=405;return s.end()}let b='';q.on('data',d=>b+=d).on('end',()=>{const m=JSON.parse(b);
 if(m.id===undefined){s.statusCode=202;return s.end()}
 const r=m.method==='initialize'?(n++,{protocolVersion:m.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'mesa',version:'1'}}):m.method==='tools/list'?{tools}:{};
 console.error(q.url,q.headers['x-conversa'],m.method);s.setHeader('content-type','application/json');s.end(JSON.stringify({jsonrpc:'2.0',id:m.id,result:r}))})}).listen(8599,'127.0.0.1');
