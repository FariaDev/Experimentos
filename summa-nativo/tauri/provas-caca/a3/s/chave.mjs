export default async({p,P,send,d})=>{
 P.estado.resposta='Resp.';await send('alfa');
 for(const st of [400,500]){P.serve.state.promptStatus=st;await p.click('#prompt');await p.keyboard.press('Control+a');await p.keyboard.type('pergunta '+st);await p.keyboard.press('Enter');
  await p.waitForFunction(()=>/opencode\.action|confirmar|recus/i.test(document.querySelector('#toast')?.innerText||document.body.innerText),null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(400);
  console.log(st,JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#toast,.toast')].map(e=>e.innerText))));await p.screenshot({path:d+'/chave-'+st+'.png'});await p.waitForTimeout(5000)}
}
