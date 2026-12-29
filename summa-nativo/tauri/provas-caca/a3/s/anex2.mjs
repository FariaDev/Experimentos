import {ligar,colar,estado} from './_fake.mjs';
export default async({p,P,send,d})=>{
 ligar(P);const L=async l=>console.log(l,JSON.stringify(await estado(p)));
 const vistos=[];await p.exposeFunction('__t',t=>vistos.includes(t)||vistos.push(t));
 const vigiar=()=>p.evaluate(()=>setInterval(()=>{for(const e of document.querySelectorAll('[role=alert],[role=status],#toast,.toast,.work')){const r=e.getBoundingClientRect();if(r.width&&r.height&&e.innerText.trim())window.__t((e.id||e.className)+':'+e.innerText.trim().replace(/\s+/g,' ').slice(0,200))}},100));
 const posts=()=>P.serve.requests.filter(r=>r.method==='POST'&&/\/(prompt|message)$/.test(r.url)).length;
 P.estado.resposta='Resp.';await send('alfa');await vigiar();
 await p.click('#prompt');await p.keyboard.type('com foto');if(process.env.IMG!=='0')await colar(p);await p.waitForTimeout(800);
 P.serve.state.promptStatus=500;let n=posts();await p.keyboard.press('Enter');await p.waitForTimeout(5000);await L('A) recusa 500');console.log(' posts',posts()-n,'avisos',JSON.stringify(vistos.splice(0)));
 P.serve.state.promptStatus=200;
 n=posts();await p.click('#send');await p.waitForTimeout(6000);await L('B) reenvio com servidor bom');console.log(' posts',posts()-n,'avisos',JSON.stringify(vistos.splice(0)));await p.screenshot({path:d+'/reenvio.png'});
}
