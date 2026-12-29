// Esc num menu ⋯ com o tutor respondendo: deve fechar só o menu. Sai 1 se parar a resposta.
import {abrir,fim,P} from './lib.mjs';
const p=await abrir({porta:1421});const S='/home/user/caca/a2/';
P.serve.state.stream={deltas:900,delayMs:60};
const inter=()=>P.serve.requests.filter(r=>/interrupt/.test(JSON.stringify(r))).length;
let ruim=0;
for(const [nome,abre] of [['estatisticas',async()=>{await p.click('.study-plan-trigger');await p.waitForTimeout(500);await p.click('#plan-tab-stats');await p.waitForTimeout(500);return p.locator('.plan-more')}],
  ['livros',async()=>{await p.click('#livros-tab');await p.waitForTimeout(900);return p.locator('.livros-do-livro').first()}]]){
  const b=await abre();await p.click('#prompt');await p.keyboard.type('stream longo');await p.click('#send');await p.waitForTimeout(1500);
  await b.focus();await p.keyboard.press('Enter');await p.waitForTimeout(400);const n=inter(),antes=await p.locator('#stop').isVisible();
  await p.keyboard.press('Escape');await p.waitForTimeout(900);
  const r={nome,respondendoAntes:antes,menuAberto:await p.locator('.row-menu:visible').count(),respondendoDepois:await p.locator('#stop').isVisible(),interrupts:inter()-n};
  console.log(JSON.stringify(r));if(r.interrupts)ruim=1;await p.screenshot({path:S+'p1-'+nome+'.png'});
  await p.keyboard.press('Escape');await p.waitForTimeout(500);
}
process.exitCode=ruim;await fim();
