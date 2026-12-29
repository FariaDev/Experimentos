import {abrir,fim} from './lib.mjs';
const p=await abrir({porta:1421});
const r=()=>p.evaluate(()=>{const t=document.querySelector('.study-plan-trigger');return JSON.stringify({texto:t.textContent.trim(),title:t.title,tip:t.dataset.tip,lang:document.documentElement.lang})});
console.log('antes',await r());await p.click('.study-plan-trigger');await p.waitForTimeout(600);await p.mouse.move(640,400);await p.waitForTimeout(500);console.log('apos usar',await r());
await p.click('#settings-trigger');await p.waitForTimeout(700);await p.locator('#ui-language button',{hasText:'English'}).click();await p.waitForTimeout(1500);
console.log('depois',await r());
await p.locator('.study-plan-trigger').hover();await p.waitForTimeout(1200);console.log('balao',await p.evaluate(()=>[...document.querySelectorAll('[role=tooltip],.tooltip,#tooltip,[class*=tooltip],[class*=balao]')].filter(e=>e.getClientRects().length).map(e=>e.textContent)));await p.screenshot({path:'/home/user/caca/a2/p4-plano.png'});console.log('hover',await r());
await fim();
