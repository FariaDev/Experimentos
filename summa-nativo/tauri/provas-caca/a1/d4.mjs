import {abrir,dizer,fim,P} from '../h.mjs';
for(const [w,h] of [[1280,800],[1024,640],[1920,1080]]){
const p=await abrir({w,h,lang:'en-US',dark:true});await dizer(p,'oi',1500);
await p.evaluate(async()=>{const m=await import('/casca-real/src/toast-queue.mjs');m.toast('Could not copy. Select the text and press Ctrl+C.')});await p.waitForTimeout(500);
console.log(w,await p.evaluate(()=>{const t=document.querySelector('#toast .toast-item')||document.querySelector('#toast');const r=t.getBoundingClientRect();return JSON.stringify([r.x|0,r.y|0,r.width|0,r.height|0,[...document.querySelectorAll('#composer,#send,#attach,#chat-head')].map(e=>{const c=e.getBoundingClientRect();return [e.id,c.x|0,c.y|0,c.width|0,c.height|0]})])}));await p.screenshot({path:`a1/z-t${w}.png`});
await p.locator('header button',{hasText:'Notebook'}).first().click();await p.waitForTimeout(600);await p.close()}
for(const [w,h] of [[1280,800],[1920,1080]]){const p=await abrir({w,h,lang:'pt-BR',dark:false});
await p.evaluate(async()=>{await window.desk.reviewSave({courseId:'calculo',mode:'add',item:{question:'Q?',attempt:'a',trouble:'b',errorKind:'concept',at:Date.now()/1000|0}})});await p.locator('header button',{hasText:'Caderno'}).first().click();await p.waitForTimeout(800);
console.log(w,'caderno',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('.notebook-segment,.review-pdf-notes,button')].filter(e=>e.getClientRects().length&&(e.matches('.notebook-segment,.review-pdf-notes')||/Treinar para a prova/.test(e.textContent))).map(e=>{const r=e.getBoundingClientRect();return [e.className,r.x|0,r.y|0,r.width|0,r.height|0,getComputedStyle(e).borderRadius]}))));await p.screenshot({path:`a1/z-cad-${w}.png`});await p.close()}
await fim();
