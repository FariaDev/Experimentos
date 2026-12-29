import {h} from './seed.mjs';
const P0=await h.b.newPage();
console.log(await P0.evaluate(()=>{const out={};for(const [nome,pg] of [['100p',100],['700p',700]]){const j=JSON.stringify({blocos:Array.from({length:pg*10},(_,i)=>({pagina:1+(i/10|0),passo:1+i%10,tipo:'texto',texto:'Funções contínuas admitem valores intermediários em qualquer intervalo fechado.',caixa:[56,80,480,30]}))});const b=btoa(unescape(encodeURIComponent(j)));const t=[];for(let k=0;k<7;k++){const a=performance.now();const bin=atob(b);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);JSON.parse(new TextDecoder().decode(u));t.push(performance.now()-a)}out[nome]={b64MB:+(b.length/1e6).toFixed(2),ms:+t.sort((a,b)=>a-b)[3].toFixed(1)}}return out}));
await h.fim();
