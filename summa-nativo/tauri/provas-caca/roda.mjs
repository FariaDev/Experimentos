import {abrir,fim} from '../h.mjs';
const p=await abrir({w:1024,h:640,dark:false});await p.click('#settings-trigger');await p.waitForTimeout(600);
const s=()=>p.evaluate(()=>[document.querySelector('#settings-tabs').scrollLeft,[...document.querySelectorAll('#settings-tabs button')].filter(b=>b.getBoundingClientRect().left>=document.querySelector('#settings-tabs').getBoundingClientRect().right).map(b=>b.textContent.trim())]);
console.log('antes',JSON.stringify(await s()));await p.locator('#settings-tab-materias').hover();await p.mouse.wheel(0,600);await p.waitForTimeout(500);console.log('depois da roda',JSON.stringify(await s()));
await p.screenshot({path:'a1/nav-roda.png'});await fim();
