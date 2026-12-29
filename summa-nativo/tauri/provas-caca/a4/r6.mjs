import {h,P,semear,cdp,instalar} from './seed.mjs';
semear(200,20);
P.comandosExtras.casca_legado_ler=a=>P.conversas.get(a.relativo.split('/').pop())??null;
const p=await h.abrir({porta:1474,plat:process.env.PL||'linux'});const x=await cdp(p);await instalar(p);await p.waitForTimeout(2000);
const abre=async()=>{await p.evaluate(()=>__lt.splice(0));const c=P.chamadas.length;const a=Date.now();await p.click('#session-title');await p.waitForFunction(()=>document.querySelectorAll('#conversations-pop button').length>5,null,{timeout:15000,polling:20}).catch(()=>{});const ms=Date.now()-a;await p.waitForTimeout(800);const n=await p.evaluate(()=>document.querySelectorAll('#conversations-pop button').length);const inv={};for(const [k] of P.chamadas.slice(c))if(k!=='registrar_log')inv[k]=(inv[k]||0)+1;console.log('menu ms',ms,'botoes',n,'longas',JSON.stringify(await p.evaluate(()=>__lt.splice(0))),JSON.stringify(inv))};
const V=process.env.VAR||'atual';
await p.evaluate(V=>{if(V==='atual')return;const w=l=>{for(let i=l.cssRules.length-1;i>=0;i--){const r=l.cssRules[i];const s=r.selectorText;if(s&&(V==='semhas'?s.includes(':has('):/#(stage|composer|chat):has\((> )?#(livros-shelf|exam-round)/.test(s)))l.deleteRule(i);else if(r.cssRules?.length)w(r)}};for(const s of document.styleSheets)w(s)},V);console.log(V);
// divisor
const b=await p.locator('#divider').boundingBox();if(b){await p.mouse.move(b.x+b.width/2,b.y+200);await p.mouse.down();await p.evaluate(()=>__lt.splice(0));const d=await x.delta(async()=>{for(let i=0;i<60;i++){await p.mouse.move(b.x+(i<30?-i*6:-(60-i)*6),b.y+200);await p.waitForTimeout(16)}});await p.mouse.up();console.log('divisor 60 passos',JSON.stringify(d),'longas',JSON.stringify(await p.evaluate(()=>__lt)))}
await h.fim();
