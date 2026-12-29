(()=>{const vai=()=>{const M=document.querySelector('#messages .message');if(!M||document.querySelectorAll('#messages .message').length<20)return setTimeout(vai,500);
setTimeout(()=>{try{
const q=s=>document.querySelector(s);const all=[];const walk=l=>{for(const r of l.cssRules){if(r.selectorText&&r.selectorText.includes(':has('))all.push(r);else if(r.cssRules)walk(r)}};for(const s of document.styleSheets){try{walk(s)}catch{}}
const um=()=>{const t=[];for(let i=0;i<15;i++){const a=performance.now();for(let k=0;k<5;k++){const s=document.createElement('span');s.textContent='a';[...document.querySelectorAll('#messages .message')].at(-1).append(s);document.body.offsetHeight;s.remove();document.body.offsetHeight}t.push((performance.now()-a)/5)}return +t.sort((a,b)=>a-b)[7].toFixed(2)};
const tres=all.filter(r=>/livros-shelf|exam-round/.test(r.selectorText)&&/^#(stage|chat|composer)/.test(r.selectorText.trim()));
const old=new Map(all.map(r=>[r,r.selectorText]));const off=l=>l.forEach(r=>r.selectorText='x-nada'),on=l=>l.forEach(r=>r.selectorText=old.get(r));
const o={ua:navigator.userAgent.slice(-30),msgs:document.querySelectorAll('#messages .message').length,nos:document.querySelectorAll('*').length,regras:all.length,tres:tres.map(r=>old.get(r))};
um();o.tudo=um();off(tres);o.semTres=um();off(all);o.semNenhum=um();on(all);o.tudo2=um();
const d=n=>{const a=performance.now();for(let i=0;i<500;i++)n();return +((performance.now()-a)/500).toFixed(4)};o.dialogQS=d(()=>q('dialog[open]'));o.dialogTag=d(()=>document.getElementsByTagName('dialog').length);
window.__medida=o;document.title='R'+JSON.stringify(o)}catch(e){document.title='R'+e.stack}},2500)};vai()})();
