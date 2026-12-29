export default async({p,P,send,log,d})=>{
 P.estado.resposta='Resposta um.';P.serve.state.failTurn='network';
 await p.click('#prompt');await p.keyboard.type('pergunta sem rede');await p.waitForTimeout(1000);await p.keyboard.press('Enter');await p.waitForTimeout(6000);
 await log('REDE');await p.screenshot({path:d+'/rede.png'});
 P.serve.state.failTurn='';P.serve.state.stream={deltas:100,delayMs:100};
 await send('outro stream longo',1500);await p.locator('button[aria-label^="Parar"]:visible').first().click();await p.waitForTimeout(2500);await log('PARADO');
 await send('depois de parar',5000);await log('SEGUE');
}
