export default async({p,P,send,d})=>{
 const est=()=>p.evaluate(()=>document.querySelector('#livros-view, [class*=livros]').closest('section,div').innerText.replace(/\s+/g,' ').slice(0,200));
 await p.click('#livros-tab');await p.waitForTimeout(2000);
 await p.locator('.livros-do-livro').first().click();await p.getByRole('menuitem',{name:'Remover'}).click();await p.waitForTimeout(400);
 await p.locator('.livros-edicao .plan-pill').filter({hasText:'Remover'}).click();await p.waitForTimeout(1200);console.log('removido',await est());
 const o=P.comandosExtras.casca_livro_gravar;P.comandosExtras.casca_livro_gravar=()=>{throw 'gravar_atomico: No space left on device'};
 await p.getByRole('button',{name:'Desfazer'}).click();await p.waitForTimeout(1500);console.log('desfazer com falha',await est(),'| botoes Desfazer:',await p.getByRole('button',{name:'Desfazer'}).count());await p.screenshot({path:d+'/liv-desfazer.png'});
 P.comandosExtras.casca_livro_gravar=o;await p.click('#review-tab');await p.waitForTimeout(800);await p.click('#livros-tab');await p.waitForTimeout(1500);console.log('voltando',await est());
}
