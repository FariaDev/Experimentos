import {abrir,fim,ae} from './lib.mjs';
const p=await abrir({porta:1421});
const trap=async nome=>{let fora=new Set();for(const k of ['Tab','Shift+Tab'])for(let i=0;i<20;i++){await p.keyboard.press(k);const r=await p.evaluate(()=>{const d=document.querySelector('dialog[open]');return d&&(d.contains(document.activeElement)?null:document.activeElement.tagName+'#'+document.activeElement.id)});if(r)fora.add(r)}console.log(nome,'fora do diálogo:',[...fora]);await p.keyboard.press('Escape');await p.waitForTimeout(400);console.log(' depois do Esc',await ae(p))};
await p.click('#new-tab');await p.waitForTimeout(700);await trap('nova-materia');
await p.click('#session-title');await p.click('#conv-library');await p.waitForTimeout(900);await trap('sessoes');
await fim();
