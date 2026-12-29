import {abrir,fim,P} from './h.mjs';
P.estado.resposta='Resposta '.repeat(30);
for(const plat of ['linux','darwin']){const p=await abrir({porta:1421,plat});
await p.evaluate(()=>{window.__r=[];const t0=performance.now();let a='';setInterval(()=>{const w=document.querySelector('#messages .turn-wait'),x=document.querySelector('#activity');const v=JSON.stringify({w:!!w,u:document.querySelectorAll('#messages .message.user,#messages .user').length,box:document.querySelector('#prompt').value,act:x&&!x.hidden?x.innerText:'',q:x?.hasAttribute('data-quiet'),h:x?.getBoundingClientRect().height,cs:x&&getComputedStyle(x).clipPath});if(v!==a){a=v;__r.push(Math.round(performance.now()-t0)+' '+v)}},10)});
await p.click('#prompt');await p.keyboard.type('oi oi');await p.evaluate(()=>__r.length=0);await p.keyboard.press('Enter');await p.waitForTimeout(4500);console.log(plat,(await p.evaluate(()=>__r)).join('\n'));await p.close()}
await fim();
