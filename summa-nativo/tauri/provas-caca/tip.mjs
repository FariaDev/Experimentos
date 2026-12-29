import {abrir,fim} from './h.mjs';
const p=await abrir({porta:1421});
for(const s of ['#chat-collapse','#side-toggle','#new-session','#chat-more','#send','#palette-field'])console.log(s,await p.evaluate(s=>{const e=document.querySelector(s);return e&&JSON.stringify(Object.fromEntries([...e.attributes].map(a=>[a.name,a.value.slice(0,70)])))},s));
await p.hover('#chat-collapse');await p.waitForTimeout(1500);console.log(await p.evaluate(()=>[...document.querySelectorAll('[class*=tip],[id*=tip]')].filter(e=>e.getClientRects().length).map(e=>e.outerHTML.slice(0,150))));
await fim();
