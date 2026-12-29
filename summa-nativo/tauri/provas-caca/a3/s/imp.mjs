import fs from 'node:fs';
export default async({p,P,send,d})=>{
 const v=[];await p.exposeFunction('__t',t=>v.includes(t)||v.push(t));
 const vigiar=()=>p.evaluate(()=>setInterval(()=>{for(const e of document.querySelectorAll('#toast,[role=alert],[role=status],[class*=falha],[class*=erro]')){if(e.getBoundingClientRect().width&&e.innerText.trim())window.__t(e.innerText.trim().replace(/\s+/g,' ').slice(0,200))}},100));
 const estante=()=>p.evaluate(()=>[...document.querySelectorAll('.livros-do-livro')].length+' livros; '+(document.querySelector('.livros-estante, [class*=estante]')?.innerText||'').replace(/\s+/g,' ').slice(0,250));
 const imp=async()=>{const i=p.locator('input[placeholder*="arXiv"]');await p.waitForFunction(()=>!document.querySelector('#livros-arxiv-link')?.disabled,null,{timeout:30000}).catch(async()=>{console.log('preso');await p.screenshot({path:d+'/preso.png'})});await i.fill('1706.03762');await i.press('Enter');await p.waitForTimeout(6000);const c=p.getByRole('button',{name:'Confirmar seções'});if(await c.count()){console.log(' confirma');await c.click();await p.waitForTimeout(3000)}};
 const loja=new Map();
 P.comandosExtras.casca_livro_ler=a=>loja.get(a.id+'/'+a.nome)??null;P.comandosExtras.casca_livro_gravar=a=>{loja.set(a.id+'/'+a.nome,a.base64);return null};P.comandosExtras.casca_livros_listar=()=>[...new Set([...loja.keys()].map(k=>k.split('/')[0]))];
 await p.click('#livros-tab');await p.waitForTimeout(2000);await vigiar();
 P.comandosExtras.casca_arxiv_baixar=()=>{throw 'casca_arxiv_baixar: o arXiv não respondeu; tente de novo.'};
 await imp();console.log('arxiv falha',JSON.stringify(v.splice(0)));await p.screenshot({path:d+'/imp-0.png'});
 P.comandosExtras.casca_arxiv_baixar=()=>({pdfBase64:fs.readFileSync('/tmp/f/aula.pdf').toString('base64'),titulo:'Artigo inventado'});
 const orig=P.comandosExtras.casca_livro_gravar;const feito=[];let falhar='capa.png';
 P.comandosExtras.casca_livro_gravar=a=>{if(a.nome===falhar)throw 'gravar_atomico: No space left on device (os error 28)';feito.push(a.nome);return orig(a)};
 await imp();console.log('falha na capa',JSON.stringify(v.splice(0)),feito.splice(0),await estante());await p.screenshot({path:d+'/imp-1.png'});
 falhar='';await imp();console.log('de novo',JSON.stringify(v.splice(0)),feito.splice(0),await estante());
 await imp();console.log('mesmo PDF 2x',JSON.stringify(v.splice(0)),feito.splice(0),await estante());await p.screenshot({path:d+'/imp-2.png'});
}
