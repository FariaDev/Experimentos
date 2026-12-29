import {abrir,fim} from '../h.mjs';
const src=(await import('node:fs')).readFileSync('/home/user/caca/a1/ab.mjs','utf8');const pinta=src.slice(src.indexOf('await p.evaluate(async()=>{const m=await import(\'/casca-real/src/setup/setup-screens'),src.indexOf('for(const x of'));
const setup=new Function('p','return (async()=>{'+pinta+'})()');
for(const [w,h] of [[720,650],[1280,650]]){const p=await abrir({w,h});for(let i=0;i<4;i++){await p.keyboard.press('Escape');await p.waitForTimeout(250)}
await p.evaluate(async()=>{const m=await import('/casca-real/src/setup/first-run.mjs');await m.enterFirstRun({needsSetup:true,courses:[]},{})});await setup(p);
for(const s of ['course','folder','tutor','ready']){await p.evaluate(s=>window.__pinta(s),s);await p.waitForTimeout(900);
const m=()=>p.evaluate(()=>{const bs=[...document.querySelectorAll('#setup button, [id^=setup] button, #first-run button')].filter(b=>b.getClientRects().length&&/^(Continuar|Voltar|Criar a matéria|Seguir sem tutor|Estudar sem matéria)$/.test(b.innerText.trim()));let sc=null;for(let e=bs[0]?.parentElement;e;e=e.parentElement){if(e.scrollHeight>e.clientHeight+1){const c=getComputedStyle(e);sc=[e.id||e.className||e.tagName,e.clientHeight,e.scrollHeight,c.overflowY];break}}return JSON.stringify({bs:bs.map(b=>{const r=b.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [b.innerText.trim(),r.top|0,r.bottom|0,!!hit&&(b===hit||b.contains(hit))]}),sc,vh:innerHeight})});
console.log(w,h,s,await m());await p.mouse.move(200,300);await p.mouse.wheel(0,600);await p.waitForTimeout(500);console.log('   roda',await m());await p.screenshot({path:`a1/r4/ab5-${w}-${s}.png`})}
await p.close()}
await fim();
