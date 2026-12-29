export default async({p,P,send,d})=>{
 const v=[];await p.exposeFunction('__t',t=>v.includes(t)||v.push(t));
 const vigiar=()=>p.evaluate(()=>setInterval(()=>{for(const e of document.querySelectorAll('#toast,[role=alert],.undo-notice,[class*=undo]')){if(e.getBoundingClientRect().width&&e.innerText.trim())window.__t(e.innerText.trim().replace(/\s+/g,' ').slice(0,200))}},100));
 const itens=()=>p.evaluate(async()=>{const r=await window.desk.studyReviewToday?.('calculo').catch?.(e=>String(e));return document.querySelector('.review-view, #references')?.innerText.replace(/\s+/g,' ').slice(0,350)});
 await p.evaluate(async()=>{for(const q of ['Questão UM','Questão DOIS','Questão TRES'])await window.desk.reviewSave({courseId:'calculo',mode:'add',item:{question:q,attempt:'tentei',trouble:'',at:Math.floor(Date.now()/1000)}})});
 const abrir=async()=>{await p.click('#review-tab');await p.waitForTimeout(1500)};
 await abrir();await vigiar();console.log('inicio',await itens());await p.screenshot({path:d+'/cad-0.png'});
 const falha=()=>{throw 'gravar_atomico: No space left on device (os error 28)'};
 const nota=async()=>{await p.locator('.review-reveal:visible').first().click();await p.waitForTimeout(500);console.log(' botoes',JSON.stringify(await p.locator('.review-grade:visible').allInnerTexts()));await p.locator('.review-grade:visible').last().click();await p.waitForTimeout(1500)};
 const orig=P.comandosExtras.casca_estudo_gravar;P.comandosExtras.casca_estudo_gravar=falha;P.comandosExtras.casca_cartao_gravar=falha;
 await nota();console.log('nota com falha',JSON.stringify(v.splice(0)),await itens());await p.screenshot({path:d+'/cad-1.png'});
 delete P.comandosExtras.casca_estudo_gravar;delete P.comandosExtras.casca_cartao_gravar;
 await p.reload({timeout:30000});await p.waitForTimeout(7000);await abrir();console.log('reaberto',await itens());await vigiar();
 await nota();console.log('nota boa',JSON.stringify(v.splice(0)),await itens());
 await p.reload({timeout:30000});await p.waitForTimeout(7000);await abrir();console.log('reaberto2',await itens());
}
