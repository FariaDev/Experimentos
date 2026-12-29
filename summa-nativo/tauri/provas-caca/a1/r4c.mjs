import {abrir,dizer,fim,P} from '../h.mjs';
for(const [w,h] of [[1366,690],[1280,650],[1366,760]]){const p=await abrir({w,h});
const st=()=>p.evaluate(()=>{const b=document.querySelector('#chat-collapse'),r=b.getBoundingClientRect(),s=document.querySelector('#chat-strip');const hit=document.elementFromPoint(r.x+16,r.y+16);const c=s&&getComputedStyle(s),sr=s?.getBoundingClientRect();return JSON.stringify({hit:hit.id||hit.tagName,strip:s&&{hidden:s.hidden,disp:c.display,bg:c.backgroundColor,pos:c.position,z:c.zIndex,rect:[sr.x|0,sr.y|0,sr.width|0,sr.height|0],pai:s.parentElement.id,txt:s.innerText.slice(0,40),cls:s.className},body:document.body.className})});
const shot=n=>p.screenshot({path:`a1/r4/strip-${w}x${h}-${n}.png`,clip:{x:w-460,y:0,width:460,height:90}});
console.log(w,h,'antes',await st());await shot('a');
await dizer(p,'oi',1500);console.log(' apos enviar',await st());
await p.click('#attach');await p.waitForTimeout(400);await p.keyboard.press('Escape');await p.waitForTimeout(500);console.log(' apos menu',await st());await shot('b');
await p.click('#chat-collapse',{timeout:1500}).then(async()=>{console.log(' clicou; recolhido=',await p.evaluate(()=>document.body.classList.contains('chat-collapsed')))}).catch(e=>console.log(' clique falhou',e.message.split('\n').filter(l=>/intercepts/.test(l))[0]));await p.close()}
await fim();
