import {abrir,dizer,fim,P} from '../h.mjs';
for(const [w,h] of [[1366,690],[880,800]]){const p=await abrir({w,h});
const st=()=>p.evaluate(()=>JSON.stringify({sidebar:document.querySelector('#sidebar').hasAttribute('data-lifted-pop'),pops:['#attach-pop','#calculator','#context-dock','#model-pop'].map(s=>{const e=document.querySelector(s);const r=e?.getBoundingClientRect();return e&&[s,e.hidden,e.className,e.dataset.lifted||'',e.getClientRects().length,r.width|0,r.height|0,getComputedStyle(e).visibility]}).filter(x=>x&&x[3])}));
console.log(w,h,'antes',await st());await p.click('#attach');await p.waitForTimeout(500);console.log(' aberto',await st());await p.keyboard.press('Escape');await p.waitForTimeout(800);console.log(' fechado',await st());
await p.click('#chat-collapse',{timeout:1200}).then(()=>console.log(' clicou')).catch(()=>console.log(' NAO clica'));await p.close()}
await fim();
