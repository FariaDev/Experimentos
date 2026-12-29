export default async({p,P,send,d})=>{
 const abrirP=async()=>{await p.click('.study-plan-trigger');await p.waitForTimeout(1500)};
 const texto=()=>p.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(e=>e.getBoundingClientRect().width&&e.id!=='composer-field').map(e=>e.value).join(' | '));
 const fechar=async()=>{await p.evaluate(()=>window.__em('casca-save-flush',null));await p.waitForTimeout(3500);await p.reload({timeout:30000});await p.waitForTimeout(7000);await abrirP()};
 await abrirP();
 await p.getByText('Nova tarefa',{exact:true}).click();await p.keyboard.type('ler cap 2');await p.keyboard.press('Enter');
 await p.locator('textarea:visible').last().click();await p.keyboard.type('observação digitada e fechada em seguida');
 await fechar();console.log('A',await texto());
 await p.getByText('Adicionar prova').click();await p.waitForTimeout(500);await p.screenshot({path:d+'/prova.png'});
 await p.locator('textarea:visible').last().click();await p.keyboard.press('End');await p.keyboard.type(' MAIS');
 await p.locator('#course-tabs button').filter({hasText:'Física'}).first().click();await p.waitForTimeout(3000);await p.locator('#course-tabs button').filter({hasText:'Cálculo'}).first().click();await p.waitForTimeout(3000);await abrirP();console.log('B troca',await texto());
}
