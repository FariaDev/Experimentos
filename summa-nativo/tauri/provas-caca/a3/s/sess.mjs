import {ligar,colar,estado,bandeja} from './_fake.mjs';
export default async({p,P,send,d})=>{
 ligar(P);const L=async l=>console.log(l,JSON.stringify(await estado(p)));
 const abrirS=async t=>{await p.locator('#side-sessions [data-path]').filter({hasText:t}).first().click();await p.waitForTimeout(2500)};
 P.estado.resposta='Resp A.';await send('alfa pergunta');
 await p.click('#prompt');await p.keyboard.type('rascunho de A');await colar(p);await p.waitForTimeout(1000);await L('A com rascunho');
 await p.click('#side-new-session');await p.waitForTimeout(3000);await L('NOVA B');
 P.estado.resposta='Resp B.';await send('beta pergunta');await L('B enviada');
 await abrirS('alfa');await L('VOLTA A');
 await abrirS('beta');await L('VOLTA B');
 await p.click('#prompt');await p.keyboard.type('rascunho de B');await p.waitForTimeout(800);
 await abrirS('alfa');await L('A de novo');
 // trocar no meio da resposta
 P.serve.state.stream={deltas:60,delayMs:100};await p.click('#composer-field, #prompt');await p.keyboard.press('Control+a');await p.keyboard.type('stream longo em A');await p.keyboard.press('Enter');await p.waitForTimeout(1500);
 await p.locator('#side-sessions [data-path]').filter({hasText:'beta'}).first().click();await p.waitForTimeout(600);await p.screenshot({path:d+'/sess-meio.png'});await L('clicou B no meio');
 await p.click('#side-new-session');await p.waitForTimeout(600);await L('nova no meio');
 await p.waitForTimeout(9000);await L('fim stream');await p.screenshot({path:d+'/sess-fim.png'});await abrirS('beta');await L('B apos');
}
