import {abrir,fim,P} from '../h.mjs';
const C=process.argv[2];const d='/home/user/caca/a3';
const p=await abrir({porta:1421,lang:process.env.L||'pt-BR'});
const ui=()=>p.evaluate(()=>({msgs:[...document.querySelectorAll('#messages > *, .message')].slice(-6).map(e=>e.className+' | '+e.innerText.slice(0,160).replace(/\n/g,' / ')),prompt:document.querySelector('#prompt').value??document.querySelector('#prompt').innerText,toasts:[...document.querySelectorAll('[role=alert],[role=status],.toast')].map(e=>e.innerText.trim()).filter(Boolean),send:document.querySelector('#send').getAttribute('aria-label'),dis:document.querySelector('#send').disabled,sess:document.querySelector('#session-title')?.innerText}));
const send=async(t,ms=4500)=>{await p.click('#prompt');await p.keyboard.type(t);await p.keyboard.press('Enter');await p.waitForTimeout(ms)};
const log=async l=>console.log(l,JSON.stringify(await ui()));
await (await import('./s/'+C+'.mjs')).default({p,P,send,log,ui,d});
await fim();
