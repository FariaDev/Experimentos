export default async({p,P,send,log,d})=>{
 P.estado.resposta='Resposta um.';await send('primeira');
 const f=()=>{throw 'gravar_atomico: No space left on device (os error 28)'};
 for(const k of ['casca_conversa_gravar','casca_conversa_turno_gravar','casca_gravar_estado','casca_estudo_gravar'])P.comandosExtras[k]=f;
 const vistos=new Set();
 await p.exposeFunction('__t',t=>vistos.add(t));
 await p.evaluate(()=>setInterval(()=>{for(const e of document.querySelectorAll('[role=alert],[role=status],.toast,#toast')){const r=e.getBoundingClientRect();if(r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'&&e.innerText.trim())window.__t(e.id+':'+e.innerText.trim().slice(0,200))}},200));
 for(const q of ['segunda','terceira','quarta'])await send(q);
 console.log('avisos vistos:',JSON.stringify([...vistos]));
 await p.screenshot({path:d+'/cheio.png'});
}
