import {semear,abrir,fim,ae,P} from './semente.mjs';
const S='/home/user/caca/a2/';
await semear(3);
const p=await abrir({porta:1421});
const d='#chat-library-dialog';
await p.click('#session-title');await p.click('#conv-library');await p.waitForTimeout(1200);
// renomeia a sessao atual
await p.locator(d+' .chat-library-row',{hasText:'semente'}).locator('[aria-label="Título e assunto"]').click();await p.fill('#chat-library-edit-title','NOME NOVO DADO');await p.fill('#chat-library-edit-topic','Limites');
await p.locator(d+' #chat-library-editor button',{hasText:'Salvar'}).click();await p.waitForTimeout(1000);
console.log('biblioteca',await p.locator(d+' .chat-library-resume strong, '+d+' .chat-library-resume').allInnerTexts());
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const ler=async r=>console.log(r,'| topo:',await p.locator('#session-title').innerText(),'| lateral:',await p.locator('#side-sessions [data-path]').first().innerText());
await ler('depois');
await p.click('#session-title');await p.waitForTimeout(600);console.log('menu:',await p.locator('#conv-list .conv-title').allInnerTexts());await p.screenshot({path:S+'renomeada.png'});
await p.keyboard.press('Escape');
await p.click('#palette-field');await p.waitForTimeout(500);await p.locator('.palette-input').fill('NOME NOVO');await p.waitForTimeout(1500);console.log('paleta:',(await p.locator('#command-palette').innerText()).slice(0,300));await p.keyboard.press('Escape');
await fim();
