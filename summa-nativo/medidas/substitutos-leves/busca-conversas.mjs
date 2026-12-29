import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const T='../../tauri/tests/ajuda-busca-corpus-fiel.mjs';
const {montarFixtureBusca,subirCascaBusca}=await import(T);
const N=+process.argv[2],M=40;const fx=montarFixtureBusca();
const w='limite derivada integral função vetor matriz energia massa campo força onda série teorema prova exemplo valor ponto curva área volume'.split(' ');
const frase=n=>Array.from({length:n},()=>w[Math.random()*w.length|0]).join(' ');
for(let i=0;i<N;i++){const id=crypto.randomUUID();const messages=[];for(let k=0;k<M;k++)messages.push({role:'user',content:[{type:'text',text:frase(20)}]},{role:'assistant',content:[{type:'text',text:frase(130)+(k==39&&i%25==0?' zimbrado':'')}]});
fs.writeFileSync(path.join(fx.runtime,'conversations',`opencode-${id}.json`),JSON.stringify({schemaVersion:1,engine:'opencode',id,nativeSessionId:null,nativeEstablished:false,courseId:i%2?'calculo':'fisica',started:1700000003000+i,preview:'c'+i,messages}));}
const c=await subirCascaBusca(fx,'medida'+N);await c.desk.init();
for(const q of ['zimbrado','zimbrado','zimbrado','integral','naoexiste']){const t=performance.now();const r=await c.desk.studySearch({query:q,limit:20});console.log(N,q,(performance.now()-t).toFixed(0)+'ms','hits',r.hits.length,'trunc',r.truncated,JSON.stringify(r.index))}
console.log('rss',(process.memoryUsage().rss/1e6)|0);fx.limpar();process.exit(0)
