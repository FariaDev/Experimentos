export default async({p,P,send,log,d})=>{
 P.estado.resposta='Resposta um.';await send('primeira pergunta');await log('A');
 P.comandosExtras.casca_conversa_gravar=()=>{throw 'gravar_atomico: No space left on device (os error 28)'};
 P.comandosExtras.casca_conversa_turno_gravar=P.comandosExtras.casca_conversa_gravar;
 P.estado.resposta='Resposta dois.';await send('segunda pergunta sem disco');await log('B');
 await p.waitForTimeout(3000);await p.screenshot({path:d+'/grav.png'});console.log('conversas',JSON.stringify([...(await import('/home/user/Experimentos/summa-nativo/tauri/tests/apoio-tutor-ferramentas.mjs')).conversas].map(([k,v])=>[k.slice(-20),(JSON.parse(v).messages||[]).map(m=>m.text||m.content).join('|').slice(0,200),v.slice(0,300)])));delete P.comandosExtras.casca_conversa_gravar;delete P.comandosExtras.casca_conversa_turno_gravar;await p.reload();await p.waitForTimeout(7000);await log('REABERTO');await p.screenshot({path:d+'/grav2.png'});
}
