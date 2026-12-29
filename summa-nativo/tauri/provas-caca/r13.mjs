import {abrir,fim,ae,abertos,P} from './lib.mjs';
const p=await abrir({porta:1421,w:800,h:600});const S='/home/user/caca/a2/';
const fora=()=>p.evaluate(()=>[...document.querySelectorAll('button,[role=menuitem],input,#prompt,.row-menu,[id$=-pop],.pdf-pop,#command-palette,dialog[open]')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>[e,e.getBoundingClientRect()]).filter(([e,r])=>r.width&&(r.right>innerWidth+1||r.bottom>innerHeight+1||r.left<-1||r.top<-1)).map(([e,r])=>(e.id||e.className)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round)).slice(0,6));
await p.screenshot({path:S+'s800.png'});console.log('base',await fora());
for(const s of ['#tabs-add','#session-title','#chat-more','#attach','#model-indicator','#context-line','.pdf-name','.pager','.marks','.more','#palette-field','.study-plan-trigger','#review-tab','#livros-tab','#settings-trigger','#new-tab']){
 const el=p.locator(s).first();if(!await el.isVisible()){console.log(s,'invisivel');continue}
 await el.click();await p.waitForTimeout(500);const f=await fora();if(f.length)console.log(s,f);await p.screenshot({path:S+'s800-'+s.replace(/\W/g,'')+'.png'});await p.keyboard.press('Escape');await p.waitForTimeout(300);}
// redimensionar com menu aberto
await p.setViewportSize({width:1280,height:800});await p.waitForTimeout(500);
await p.click('.study-plan-trigger');await p.waitForTimeout(300);
for(const s of ['#chat-more','#session-title','#model-indicator']){await p.click(s);await p.waitForTimeout(500);await p.setViewportSize({width:800,height:600});await p.waitForTimeout(600);console.log('resize',s,await abertos(p),await fora());await p.screenshot({path:S+'rz-'+s.slice(1)+'.png'});await p.keyboard.press('Escape');await p.setViewportSize({width:1280,height:800});await p.waitForTimeout(500);}
await fim();
