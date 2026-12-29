import {ligar,estado,bandeja} from './_fake.mjs';
export default async({p,P,send,d})=>{
 ligar(P);const fila=()=>p.evaluate(()=>document.querySelector('#composer-box').innerText.replace(/\s+/g,' '));
 P.estado.resposta='Resp.';await send('alfa');
 P.serve.state.stream={deltas:100,delayMs:100};await send('stream longo',1200);await send('na fila um',100);await p.keyboard.type('na fila dois');await p.keyboard.press('Enter');
 console.log('fila',await fila());
 await p.evaluate(()=>window.__em('casca-save-flush',null));await p.waitForTimeout(800);await p.reload({timeout:30000});await p.waitForTimeout(9000);
 console.log('reaberto',await fila(),JSON.stringify((await estado(p)).falas.map(f=>f.slice(0,40))));
 console.log([...bandeja.values()].map(x=>x.items.map(i=>i.text).join('/')));await p.screenshot({path:d+'/fila3.png'});
 await p.waitForTimeout(12000);console.log('depois',await fila(),JSON.stringify((await estado(p)).falas.map(f=>f.slice(0,40))));
}
