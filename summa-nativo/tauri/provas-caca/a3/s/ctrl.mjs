export default async({p,P,send,log})=>{
 P.estado.resposta='Resposta um.';await send('primeira pergunta');
 await send('segunda pergunta');await p.waitForTimeout(3000);
 const s=JSON.parse(P.estado.salvo);console.log('salvo.draft=',JSON.stringify(s.draft),JSON.stringify(s.courseStates?.calculo?.draft));
 await p.reload();await p.waitForTimeout(7000);await log('REABERTO');
}
