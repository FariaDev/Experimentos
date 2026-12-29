import {abrir,fim} from '../h.mjs';
for(const [w,h,lang] of [[1024,640,'pt-BR'],[1024,640,'en-US'],[1024,800,'en-US'],[1280,640,'en-US'],[1280,800,'en-US']]){
const p=await abrir({w,h,lang,dark:false});await p.click('#settings-trigger');await p.waitForTimeout(600);
console.log(w,h,lang,await p.evaluate(()=>{const t=document.querySelector('#settings-tab-aparencia').parentElement;const r=t.getBoundingClientRect();return JSON.stringify({cls:t.className||t.id,client:t.clientWidth,scroll:t.scrollWidth,sb:getComputedStyle(t).scrollbarWidth,ov:getComputedStyle(t).overflowX,wrap:getComputedStyle(t).flexWrap,fora:[...t.children].filter(c=>c.getBoundingClientRect().right>r.right+1).map(c=>c.textContent.trim())})}));
if(w==1024&&h==640)await p.screenshot({path:`a1/nav-${lang}.png`});await p.close()}
await fim();
