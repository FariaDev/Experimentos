export default async({p,P,send,d})=>{
 P.estado.resposta='Resp.';await send('alfa');
 for(const cmd of ['/conferir veja o passo 2']){
  await p.click('#prompt');await p.keyboard.press('Control+a');await p.keyboard.press('Delete');await p.keyboard.type(cmd);await p.waitForTimeout(1200);await p.keyboard.press('Escape');await p.click('#send');await p.waitForTimeout(6000);
  const campo=await p.evaluate(()=>document.querySelector('#composer-field').value);
  await p.evaluate(()=>window.__em('casca-save-flush',null));await p.waitForTimeout(3500);
  console.log(cmd,'campo=',JSON.stringify(campo),'salvo.draft=',JSON.stringify(JSON.parse(P.estado.salvo).draft));
  await p.reload({timeout:30000});await p.waitForTimeout(7000);console.log(' reaberto campo=',JSON.stringify(await p.evaluate(()=>document.querySelector('#composer-field').value)));
 }
}
