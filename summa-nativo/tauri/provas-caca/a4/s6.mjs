import {h,P,semear,cdp} from './seed.mjs';
semear(200,+(process.env.M??200));
const p=await h.abrir({porta:1441});const x=await cdp(p);await p.waitForTimeout(1500);
await p.click('#prompt');await p.keyboard.type('x');await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>{const med=f=>{const t=[];for(let k=0;k<5;k++){const a=performance.now();for(let i=0;i<50;i++)f();t.push((performance.now()-a)/50)}return +t.sort((a,b)=>a-b)[2].toFixed(3)};
return{nos:document.getElementsByTagName('*').length,qs:med(()=>document.querySelector('dialog[open]')),alt:med(()=>{const l=document.getElementsByTagName('dialog');for(let i=0;i<l.length;i++)if(l[i].open)return l[i];return null})}}));
const run=async nome=>{const r=[];for(let i=0;i<3;i++){const d=await x.delta(async()=>{await p.keyboard.type('b'.repeat(60),{delay:20});await p.waitForTimeout(400)});r.push(d.ScriptDuration)}console.log(nome,'ScriptDuration/60 teclas',r.sort((a,b)=>a-b))};
await p.evaluate(()=>{const o=Document.prototype.querySelector;window.__n=0;window.__o=o;Document.prototype.querySelector=function(s){if(s==='dialog[open]')__n++;return o.call(this,s)}});
await run('atual');console.log('chamadas de dialog[open] por tecla',(await p.evaluate(()=>__n))/180);
await p.evaluate(()=>{Document.prototype.querySelector=function(s){if(s==='dialog[open]'){const l=this.getElementsByTagName('dialog');for(let i=0;i<l.length;i++)if(l[i].open)return l[i];return null}return __o.call(this,s)}});
await run('alternativa');
// tecla fora do campo (ex.: rolagem por teclado)
await h.fim();
