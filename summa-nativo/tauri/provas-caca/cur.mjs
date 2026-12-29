import {abrir,fim} from '../h.mjs';import {MED,SEED} from './lib.mjs';
const p=await abrir({dark:false});
for(const [i,c] of [[0,'Cálculo'],[1,'Física'],[2,'Álgebra']]){
await p.locator('header button',{hasText:c}).first().click();await p.waitForTimeout(800);
await p.evaluate(SEED,6);await p.evaluate(i=>{const f=window.desk.libraryChats;window.desk.libraryChats=async()=>(await f()).map((x,j)=>({...x,current:j===i}))},i);
await p.click('#session-title');await p.click('#conv-library');await p.waitForTimeout(700);
console.log(c,await p.evaluate(()=>{const e=[...document.querySelectorAll('dialog[open] span')].find(e=>e.textContent==='Sessão atual');return e&&[e.className,e.parentElement.className,getComputedStyle(e).color,getComputedStyle(e).fontWeight]}),await p.evaluate(MED));
await p.screenshot({path:`a1/cur-${i}.png`});await p.keyboard.press('Escape');await p.waitForTimeout(400)}
await fim();
