export default async({p,P,send,d})=>{
 P.estado.resposta='Resp.';await send('alfa');
 const abrir=async()=>{if(await p.locator('#sidechat-prompt:visible').count())return;await p.click('#chat-more');await p.getByText('Conversa à parte',{exact:true}).first().click();await p.waitForTimeout(2500)};
 const E=async l=>console.log(l,JSON.stringify(await p.evaluate(()=>({c:document.querySelector('#sidechat-prompt')?.value??null,t:(document.querySelector('#sidechat')?.innerText||'').replace(/\s+/g,' ').slice(0,300),toast:document.querySelector('#toast')?.innerText,main:document.querySelector('#composer-field').value}))));
 await abrir();await E('aberta');
 await p.click('#sidechat-prompt');await p.keyboard.type('pergunta lateral');await p.waitForTimeout(1000);await p.keyboard.press('Enter');await p.waitForTimeout(5000);await E('enviada');
 await p.reload({timeout:30000});await p.waitForTimeout(7000);await abrir();await E('reaberta');
 await p.click('#sidechat-prompt');await p.keyboard.press('Control+a');await p.keyboard.type('rascunho lateral');await p.waitForTimeout(1000);
 await p.reload({timeout:30000});await p.waitForTimeout(7000);await abrir();await E('rascunho reaberto');
 P.serve.state.promptStatus=400;await p.click('#sidechat-prompt');await p.keyboard.press('Control+a');await p.keyboard.type('vai falhar');await p.keyboard.press('Enter');await p.waitForTimeout(2500);await E('400');await p.screenshot({path:d+'/lat.png'});P.serve.state.promptStatus=200;
 P.serve.state.failTurn='network';await p.click('#sidechat-prompt');await p.keyboard.press('Control+a');await p.keyboard.type('sem rede');await p.keyboard.press('Enter');await p.waitForTimeout(5000);await E('rede');
}
