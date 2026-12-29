import {abrir,fim,ae,abertos,P} from './lib.mjs';
const S='/home/user/caca/a2/';
const p=await abrir({porta:1421});
await p.click('.study-plan-trigger');await p.waitForTimeout(500);
for(const t of ['um','dois','tres']){await p.locator('[data-action=add]').click();await p.keyboard.type(t);}
const l=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('.study-plan-text')].map(e=>e.value)));
console.log('tarefas',await l());
const x=p.locator('[data-action=remove]').first();await p.locator('.study-plan-row').first().hover();await p.waitForTimeout(400);const b=await x.boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(500);console.log('apos duplo clique no X',await l());
await p.locator('[data-action=exam-add]').dblclick();await p.waitForTimeout(600);console.log('prova dbl: forms',await p.locator('#plan-plan form, .study-exam-form').count(),await ae(p));
// Livre
await p.locator('#course-tabs button',{hasText:'Livre'}).click();await p.waitForTimeout(1500);await p.screenshot({path:S+'livre.png'});
console.log(await p.evaluate(()=>[...document.querySelectorAll('[aria-haspopup],.free-empty-open,[id^=free] button')].filter(e=>e.getClientRects().length).map(e=>e.id||e.className+':'+e.getAttribute('aria-label'))));
await p.click('.ggb-tab');await p.waitForTimeout(1500);await p.screenshot({path:S+'ggb.png'});
console.log('ggb botoes',await p.evaluate(()=>[...document.querySelectorAll('[id^=ggb] button, [class*=ggb] button')].filter(e=>e.getClientRects().length).map(e=>(e.id||e.className)+':'+(e.getAttribute('aria-label')||e.textContent.trim()))));
await fim();
