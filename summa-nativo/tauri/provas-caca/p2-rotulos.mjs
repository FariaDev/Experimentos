import {abrir,fim} from './lib.mjs';
const p=await abrir({porta:1421});
const r=()=>p.evaluate(()=>[...document.querySelectorAll('#summa-caption-controls button')].map(b=>b.getAttribute('aria-label')+'/'+b.title).join(' | ')+'  lang='+document.documentElement.lang);
console.log('antes ',await r());
await p.click('#settings-trigger');await p.waitForTimeout(700);await p.locator('#ui-language button',{hasText:'English'}).click();await p.waitForTimeout(1500);
console.log('depois',await r());
await p.screenshot({path:'/home/user/caca/a2/p2-rotulos.png'});
await fim();
