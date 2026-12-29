export default async({p,P,send,d})=>{
 const v=[];await p.exposeFunction('__t',t=>v.includes(t)||v.push(t));
 const vigiar=()=>p.evaluate(()=>setInterval(()=>{for(const e of document.querySelectorAll('#toast,[role=alert],.undo-notice,[class*=undo]')){if(e.getBoundingClientRect().width&&e.innerText.trim())window.__t(e.innerText.trim().replace(/\s+/g,' ').slice(0,200))}},100));
 const itens=()=>p.evaluate(async()=>{const r=await window.desk.studyReviewToday?.('calculo').catch?.(e=>String(e));return document.querySelector('.review-view, #references')?.innerText.replace(/\s+/g,' ').slice(0,350)});
 await p.evaluate(async()=>{for(const q of ['Questão UM','Questão DOIS','Questão TRES'])await window.desk.reviewSave({courseId:'calculo',mode:'add',item:{question:q,attempt:'tentei',trouble:'',at:Math.floor(Date.now()/1000)}})});
 const abrir=async()=>{await p.click('#review-tab');await p.waitForTimeout(1500)};
 await abrir();await vigiar();console.log('inicio',await itens());await p.screenshot({path:d+'/cad-0.png'});
 const falha=()=>{throw 'gravar_atomico: No space left on device (os error 28)'};
 p.on('dialog',x=>x.accept());
 const tirar=async l=>{await p.locator('.review-reveal:visible').count();await p.locator('.review-actions button, #references button').filter({hasText:'Remover'}).first().click({timeout:3000}).catch(async()=>{console.log('botoes',JSON.stringify(await p.locator('button').filter({hasText:'Remover'}).evaluateAll(x=>x.map(e=>e.className+' '+e.getBoundingClientRect().width))));await p.screenshot({path:d+'/cad-rm.png'})});await p.waitForTimeout(1500);console.log(l,JSON.stringify(v.splice(0)),(await itens()).slice(60,200))};
 P.comandosExtras.casca_estudo_gravar=falha;await tirar('remover com falha');delete P.comandosExtras.casca_estudo_gravar;
 await tirar('remover ok');await p.screenshot({path:d+'/cad-undo.png'});
 P.comandosExtras.casca_estudo_gravar=falha;await p.getByRole('button',{name:/Desfazer/}).first().click();await p.waitForTimeout(1200);console.log('desfazer com falha',JSON.stringify(v.splice(0)),await p.getByRole('button',{name:/Desfazer/}).count());delete P.comandosExtras.casca_estudo_gravar;
 if(await p.getByRole('button',{name:/Desfazer/}).count()){await p.getByRole('button',{name:/Desfazer/}).first().click();await p.waitForTimeout(1200);console.log('desfazer 2',JSON.stringify(v.splice(0)),(await itens()).slice(60,200))}
 await p.reload({timeout:30000});await p.waitForTimeout(7000);await abrir();console.log('reaberto',await itens());
}
