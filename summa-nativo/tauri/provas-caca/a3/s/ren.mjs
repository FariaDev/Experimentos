export default async({p,P,send,d})=>{
 P.estado.resposta='Resp.';await send('alfa');
 const lib=async()=>{await p.click('#session-title');await p.waitForTimeout(500);await p.click('#conv-library');await p.waitForTimeout(1000)};
 const nomes=()=>p.evaluate(()=>({lib:[...document.querySelectorAll('.chat-library-row')].map(e=>e.innerText.split('\n')[0]),lado:[...document.querySelectorAll('#side-sessions [data-path]')].map(e=>e.innerText),topo:document.querySelector('#session-title').innerText}));
 await lib();await p.locator('.chat-library-row-actions button').nth(1).click();await p.fill('#chat-library-edit-title','Meu nome novo');await p.locator('#chat-library-editor button.primary').click();await p.waitForTimeout(1500);console.log('salvo',JSON.stringify(await nomes()),await p.evaluate(()=>document.querySelector('#toast')?.innerText));
 await p.keyboard.press('Escape');await p.waitForTimeout(2000);console.log('fechou',JSON.stringify(await nomes()));
 await send('outra');console.log('nova msg',JSON.stringify(await nomes()));
 await p.reload({timeout:30000});await p.waitForTimeout(7000);console.log('reaberto',JSON.stringify(await nomes()));
 await p.click('#session-title');await p.waitForTimeout(800);console.log('popover',JSON.stringify(await p.$$eval('#conv-list .conv-title',x=>x.map(e=>e.textContent))));await p.keyboard.press('Escape');await lib();console.log('lib',JSON.stringify((await nomes()).lib));await p.screenshot({path:d+'/ren.png'});
}
