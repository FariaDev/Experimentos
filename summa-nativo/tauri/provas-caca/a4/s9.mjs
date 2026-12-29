import {h,P,semear,cdp,corpo,instalar} from './seed.mjs';
semear(200,200);
const p=await h.abrir({porta:1441});const x=await cdp(p);await p.waitForTimeout(1000);
const all=await p.evaluate(()=>{const o=[];const walk=l=>{for(const r of l.cssRules){if(r.selectorText&&r.selectorText.includes(':has('))o.push(r.selectorText);else if(r.cssRules)walk(r)}};for(const s of document.styleSheets)walk(s);return o});
import('node:fs').then(f=>f.writeFileSync('has.txt',all.join('\n')));
await p.click('#prompt');await p.keyboard.type('x');await p.waitForTimeout(3000);
// custo de repintar: insere e tira um nó dentro da última mensagem, do composer e do chat
const med=()=>p.evaluate(()=>{const um=(alvo)=>{const t=[];for(let i=0;i<15;i++){const a=performance.now();const s=document.createElement('span');s.textContent='a';alvo().append(s);document.body.offsetHeight;s.remove();document.body.offsetHeight;t.push(performance.now()-a)}return +t.sort((a,b)=>a-b)[7].toFixed(1)};return{msg:um(()=>[...document.querySelectorAll('#messages .message')].at(-1)),composer:um(()=>document.querySelector('#composer')),chat:um(()=>document.querySelector('#chat'))}});
console.log('com tudo',all.length,await med());
const drop=(ini,fim)=>p.evaluate(([ini,fim])=>{let k=0;window.__rm=[];const walk=l=>{for(let i=0;i<l.cssRules.length;i++){const r=l.cssRules[i];if(r.selectorText&&r.selectorText.includes(':has(')){if(k>=ini&&k<fim){__rm.push([l,i,r.selectorText]);r.__s=r.selectorText;r.selectorText='x-nada';}k++}else if(r.cssRules)walk(r)}};for(const s of document.styleSheets)walk(s)},[ini,fim]);
const rest=()=>p.evaluate(()=>{for(const [l,i,s] of __rm)l.cssRules[i].selectorText=s});
await drop(0,999);console.log('sem has',await med());await rest();
// uma regra por vez
const res=[];for(let i=0;i<all.length;i++){await drop(0,999);await p.evaluate(i=>{const [l,j,s]=__rm[i];l.cssRules[j].selectorText=s},i);const m=await med();res.push([m.msg+m.composer+m.chat,m,all[i]]);await rest()}
console.log(res.sort((a,b)=>b[0]-a[0]).slice(0,10).map(r=>JSON.stringify(r[1])+' '+r[2]));
await h.fim();
