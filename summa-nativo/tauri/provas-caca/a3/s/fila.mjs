export default async({p,P,send,log,d})=>{
 P.estado.resposta='palavra '.repeat(200);P.serve.state.stream={deltas:80,delayMs:100};
 await send('um stream longo',1500);
 await send('mensagem na fila',500);await log('NA FILA');
 await p.screenshot({path:d+'/fila.png'});
 await p.evaluate(()=>window.__em('casca-save-flush',null));await p.waitForTimeout(3000);
 console.log('estado.salvo',P.estado.salvo.slice(0,0),JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(P.estado.salvo)).filter(([k,v])=>/draft|queue|fila|pend/i.test(k)))));
 console.log([...new Set(P.chamadas.map(c=>c[0]).filter(c=>/pending/.test(c)))]);
 await p.reload();await p.waitForTimeout(7000);await log('REABERTO');await p.screenshot({path:d+'/fila2.png'});
}
