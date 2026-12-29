import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const R=path.resolve(import.meta.dirname),T={'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.html':'text/html','.css':'text/css'};
http.createServer((q,s)=>{if(q.method==='POST'){q.resume();q.on('end',()=>s.end());return}
let p=path.join(R,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!p.startsWith(R)||!fs.existsSync(p)){s.statusCode=404;return s.end()}
s.setHeader('content-type',T[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(s)}).listen(8471,'127.0.0.1');
