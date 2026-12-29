import {abrir,fim,ae} from './lib.mjs';
const p=await abrir({porta:1421});const S='/home/user/caca/a2/';
const dbl=async loc=>{await loc.scrollIntoViewIfNeeded();const b=await loc.boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(800)};
// provas
await p.click('.study-plan-trigger');await p.waitForTimeout(500);
for(const [n,d] of [['P1','2027-01-10'],['P2','2027-01-20'],['P3','2027-01-30']]){await p.locator('[data-action=exam-add]').click();await p.waitForTimeout(300);await p.keyboard.type(n);await p.locator('#plan-plan input[type=date]').last().fill(d);await p.keyboard.press('Enter');await p.waitForTimeout(400)}
const ex=()=>p.evaluate(()=>[...document.querySelectorAll('[data-action*=exam]')].map(e=>e.dataset.action+':'+(e.textContent.trim()||e.getAttribute('aria-label')||e.value)));
console.log('provas',await ex());await p.screenshot({path:S+'provas.png'});
const x=p.locator('[data-action=exam-delete]').first();await x.hover();await dbl(x);console.log('apos dbl apagar prova',await ex(),await p.locator('dialog[open]').count(),await p.locator('.toast:visible,[class*=undo]:visible').allInnerTexts());
await p.locator('.tab-open',{hasText:'Aula'}).click();await p.waitForTimeout(700);
// marcas
await p.waitForTimeout(100);await p.waitForTimeout(700);
const m=p.locator('.marks:visible').first();await m.click();await p.waitForTimeout(400);await p.locator('.pdf-pop button.mark:visible').click();await p.waitForTimeout(500);if(!await p.locator('.pdf-pop:visible').count()){await m.click();await p.waitForTimeout(400)}
console.log('marcas pop',await p.locator('.pdf-pop:visible button').evaluateAll(b=>b.map(x=>x.className+':'+(x.getAttribute('aria-label')||x.textContent))));
await fim();
