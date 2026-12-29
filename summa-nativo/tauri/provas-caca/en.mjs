import {abrir,fim,P} from './h.mjs';
const p=await abrir({porta:1421,lang:'en-US'});const v=[];await p.exposeFunction('__t',t=>v.includes(t)||v.push(t));
await p.evaluate(()=>setInterval(()=>{const e=document.querySelector('#toast');if(e?.innerText.trim())window.__t(e.innerText.trim())},80));
const s=async(t,ms)=>{await p.click('#prompt');await p.keyboard.type(t);await p.keyboard.press('Enter');await p.waitForTimeout(ms)};
await s('hi',4000);
await p.evaluate(()=>{const d=new DataTransfer();d.items.add(new File(['x'],'a.txt',{type:'text/plain'}));const b=document.querySelector('#composer-box');for(const t of ['dragenter','dragover','drop'])b.dispatchEvent(new DragEvent(t,{bubbles:true,cancelable:true,dataTransfer:d}))});await p.waitForTimeout(800);
console.log('soltar txt',JSON.stringify(v.splice(0)));
P.serve.state.promptStatus=500;await s('q',5000);P.serve.state.promptStatus=200;v.splice(0);await p.click('#send');await p.waitForTimeout(2500);console.log('lang',await p.evaluate(()=>document.documentElement.lang),JSON.stringify(v));await p.screenshot({path:'nat/en-incerto.png'});await fim();
