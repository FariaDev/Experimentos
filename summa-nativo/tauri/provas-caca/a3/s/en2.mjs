import {op} from '../../h.mjs';
export default async({p,P,send,d})=>{
 await p.evaluate(()=>document.querySelector('#ui-language [data-value=en]')?.click());await p.waitForTimeout(800);
 const v=[];await p.exposeFunction('__t',t=>v.includes(t)||v.push(t));
 await p.evaluate(()=>setInterval(()=>{for(const e of document.querySelectorAll('#toast,.livros-falha,.livros-estante [role=alert],.livros-estante [role=status],#livros-view [role=alert]')){if(e.getBoundingClientRect().width&&e.innerText.trim())window.__t((e.id||e.className)+': '+e.innerText.trim().replace(/\s+/g,' '))}},100));
 await send('old one');await p.click('#side-new-session');await p.waitForTimeout(3000);await send('new one');
 const {conversas}=await import('/home/user/Experimentos/summa-nativo/tauri/tests/apoio-tutor-ferramentas.mjs');
 for(const [k,t] of conversas)if(t.includes('old one'))conversas.delete(k);
 v.splice(0);await p.locator('#side-sessions [data-path]').filter({hasText:'old one'}).click();await p.waitForTimeout(2500);console.log('sessao sumida',JSON.stringify(v.splice(0)));await p.screenshot({path:d+'/en-sessao.png'});
 P.comandosExtras.casca_arxiv_baixar=()=>{throw 'casca_arxiv_baixar: o arXiv não respondeu; tente de novo.'};
 await p.click('#livros-tab');await p.waitForTimeout(2000);await p.screenshot({path:d+'/estante.png'});
}
