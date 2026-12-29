export default async({p,P,send,d})=>{
 const vistos=[];await p.exposeFunction('__t',t=>vistos.includes(t)||vistos.push(t));
 const vigiar=()=>p.evaluate(()=>setInterval(()=>{for(const e of document.querySelectorAll('#toast,.toast,[role=alert],.work')){const r=e.getBoundingClientRect();if(r.width&&r.height&&e.innerText.trim())window.__t(e.innerText.trim().replace(/\s+/g,' ').slice(0,200))}},100));
 const falas=()=>p.evaluate(()=>[...document.querySelectorAll('#messages .message')].map(e=>e.innerText.replace(/\s+/g,' ').slice(0,50)));
 P.estado.resposta='Resp um.';await send('antiga');await p.click('#side-new-session');await p.waitForTimeout(3000);
 const f=()=>{throw 'gravar_atomico: Permission denied (os error 13)'};
 P.comandosExtras.casca_conversa_gravar=f;P.comandosExtras.casca_conversa_turno_gravar=f;await vigiar();
 P.estado.resposta='Resp dois.';await send('nova um');await send('nova dois');
 console.log('falas',JSON.stringify(await falas()),'\navisos',JSON.stringify(vistos));await p.screenshot({path:d+'/conv.png'});
 delete P.comandosExtras.casca_conversa_gravar;delete P.comandosExtras.casca_conversa_turno_gravar;
 await p.reload({timeout:30000});await p.waitForTimeout(8000);console.log('reaberto',JSON.stringify(await falas()),JSON.stringify(await p.$$eval('#side-sessions [data-path]',x=>x.map(e=>e.innerText.trim()))));
}
