import {abrir,fim,P} from './h.mjs';
P.estado.resposta='Resposta '.repeat(30);P.serve.state.delay=1;
const p=await abrir({porta:1421});
await p.evaluate(()=>new MutationObserver(()=>{const x=document.querySelector('#activity');if(x&&x.hasAttribute('data-quiet')&&!window.__h&&x.innerText){window.__h=x.outerHTML+' | '+[...x.children].map(c=>{const s=getComputedStyle(c);return [c.className,s.position,s.width,s.clipPath,s.display].join()}).join(' ; ')}}).observe(document.body,{subtree:true,childList:true,attributes:true}));
await p.click('#prompt');await p.keyboard.type('oi oi');await p.keyboard.press('Enter');
await p.waitForSelector('.turn-wait');await p.waitForTimeout(80);await p.screenshot({path:'nat/pc.png',clip:{x:850,y:560,width:430,height:240}});
console.log(await p.evaluate(()=>window.__h));await fim();
