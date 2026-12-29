export default async({p,P,log,d})=>{
 P.estado.resposta='Resposta um.';
 await p.click('#prompt');await p.keyboard.type('quanto é a derivada de x ao quadrado?');
 await p.waitForTimeout(1200); // pausa antes de enviar, como quem relê
 await p.keyboard.press('Enter');await p.waitForTimeout(6000);
 await log('DEPOIS DO ENVIO');
 console.log('salvo.draft antes de fechar =',JSON.stringify(JSON.parse(P.estado.salvo).draft));
 await p.evaluate(()=>window.__em('casca-save-flush',null));await p.waitForTimeout(4000);
 console.log('fechou?',P.chamadas.some(c=>c[0]==='casca_fechar_janela'),'salvo.draft depois de fechar =',JSON.stringify(JSON.parse(P.estado.salvo).draft));
 await p.reload();await p.waitForTimeout(7000);await log('REABERTO');await p.screenshot({path:d+'/rascunho-volta.png'});
}
