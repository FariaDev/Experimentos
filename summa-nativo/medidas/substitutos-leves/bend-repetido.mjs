import fs from 'fs';import path from 'path';import crypto from 'crypto';import * as acorn from 'acorn';import * as walk from 'acorn-walk';
const S='/home/user/Experimentos/summa-nativo/tauri/casca-real/src/generated/',O=process.argv[2];fs.mkdirSync(O,{recursive:true});
const files=fs.readdirSync(S).filter(f=>f.endsWith('.core.js'));const M={};
for(const f of files){const src=fs.readFileSync(S+f,'utf8'),ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'module'});const D={},rest=[];
 for(const n of ast.body){let nm=null;if(n.type==='FunctionDeclaration')nm=n.id.name;else if(n.type==='VariableDeclaration'&&n.declarations.length===1&&/Function|Arrow/.test(n.declarations[0].init?.type||''))nm=n.declarations[0].id.name;if(nm)D[nm]={n,t:src.slice(n.start,n.end)};else rest.push(n)}
 const top=new Set(Object.keys(D));for(const n of rest)if(n.type==='VariableDeclaration')for(const d of n.declarations)top.add(d.id.name);
 for(const k in D){const r=new Set();walk.full(D[k].n,x=>{if(x.type==='Identifier'&&x.name!==k&&top.has(x.name))r.add(x.name)});D[k].r=[...r]}
 M[f]={src,ast,D,rest,top}}
let H={};for(const f of files)for(const k in M[f].D)H[f+k]=M[f].D[k].t;
for(let i=0;i<40;i++){const N={};for(const f of files)for(const k in M[f].D){const d=M[f].D[k];N[f+k]=crypto.createHash('md5').update(d.t+d.r.map(x=>x+':'+(M[f].D[x]?H[f+x]:'LOCAL'+f)).join()).digest('hex')}H=N}
const cnt={};for(const f of files)for(const k in M[f].D)(cnt[H[f+k]]??=[]).push([f,k]);
const shared=new Map();let id=0;for(const h in cnt)if(cnt[h].length>1)shared.set(h,'b'+id++);
const map={};let common='';for(const [h,nm] of shared){const[f,k]=cnt[h][0];map[h]=nm}
const ren=(f,node,src)=>{const e=[];walk.full(node,x=>{if(x.type==='Identifier'&&M[f].D[x.name]&&shared.has(H[f+x.name]))e.push([x.start,x.end,map[H[f+x.name]]])});walk.simple(node,{Function(x){if(x.id&&M[f].D[x.id.name]&&shared.has(H[f+x.id.name]))e.push([x.id.start,x.id.end,map[H[f+x.id.name]]])},VariableDeclarator(x){if(x.id.type==='Identifier'&&M[f].D[x.id.name]&&shared.has(H[f+x.id.name]))e.push([x.id.start,x.id.end,map[H[f+x.id.name]]])}});let s=src.slice(node.start,node.end),seen=new Set();e.sort((a,b)=>b[0]-a[0]);for(const[a,b,n]of e){if(seen.has(a))continue;seen.add(a);s=s.slice(0,a-node.start)+n+s.slice(b-node.start)}return s};
for(const[h,nm]of shared){const[f,k]=cnt[h][0];common+='export '+ren(f,M[f].D[k].n,M[f].src)+'\n'}
fs.writeFileSync(O+'/bend-comum.js',common);let tot=common.length;
for(const f of files){const m=M[f];const use=new Set();let out='';for(const n of m.ast.body){const nm=n.id?.name||n.declarations?.[0]?.id?.name;if(nm&&m.D[nm]&&shared.has(H[f+nm])){continue}out+=ren(f,n,m.src)+'\n'}
 for(const x of out.matchAll(/\bb\d+\b/g))use.add(x[0]);out=`import {${[...use].join(',')}} from './bend-comum.js';\n`+out;tot+=out.length;fs.writeFileSync(O+'/'+f,out)}
console.log('fonte antes',files.reduce((a,f)=>a+M[f].src.length,0),'depois',tot,'compartilhadas',shared.size,'comum',common.length);
