import {ligar,colar,estado,bandeja} from './_fake.mjs';
export default async({p,P,send,d})=>{
 ligar(P);const L=async l=>console.log(l,JSON.stringify(await estado(p)));
 const curso=async t=>{await p.locator('#course-tabs button').filter({hasText:t}).first().click();await p.waitForTimeout(3500)};
 P.estado.resposta='Resp.';await send('alfa');
 await p.click('#prompt');await p.keyboard.type('com foto');await colar(p);await p.waitForTimeout(800);
 P.serve.state.promptStatus=500;await p.keyboard.press('Enter');await p.waitForTimeout(4000);await L('envio recusado');await p.screenshot({path:d+'/recusa.png'});
 P.serve.state.promptStatus=200;
 await curso('Física');await L('Física');await curso('Cálculo');await L('volta Cálculo');
 await p.reload();await p.waitForTimeout(7000);await L('REABERTO');
 // renomear
 await p.click('#session-title');await p.waitForTimeout(500);await p.click('#conv-library');await p.waitForTimeout(800);
 await p.locator('.chat-library-row-actions button[aria-label*="Renomear"], .chat-library-row-actions button:nth-child(2)').first().click();await p.fill('#chat-library-edit-title','Meu nome novo');await p.locator('#chat-library-editor button.primary').click();await p.waitForTimeout(1500);await p.keyboard.press('Escape');await p.waitForTimeout(1500);await L('renomeada');await p.screenshot({path:d+'/ren.png'});await p.click('#session-title');await p.waitForTimeout(700);console.log('popover',JSON.stringify(await p.$$eval('#conv-list .conv-title',x=>x.map(e=>e.textContent))));await p.keyboard.press('Escape');
 await send('outra pergunta');await L('apos nova msg');console.log('serve.state',P.serve.state.promptStatus);await p.screenshot({path:d+'/apos.png'});
 await p.reload();await p.waitForTimeout(7000);await L('reaberta');
}
