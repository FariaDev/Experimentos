(()=>{const w=ms=>new Promise(o=>setTimeout(o,ms));const vai=async()=>{while(document.querySelectorAll('#messages .message').length<100)await w(500);await w(2500);
const b=document.querySelector('#messages');const o={max:b.scrollHeight};
const corre=async()=>{b.scrollTop=b.scrollHeight;await w(800);const f=[];let last=performance.now(),on=true;const r=t=>{const n=performance.now();f.push(n-last);last=n;if(on)requestAnimationFrame(r)};requestAnimationFrame(r);
for(let i=0;i<60;i++){b.dispatchEvent(new WheelEvent('wheel',{deltaY:-120,bubbles:true}));b.scrollTop-=120;await new Promise(requestAnimationFrame)}on=false;f.sort((a,b)=>a-b);return {n:f.length,soma:Math.round(f.reduce((a,b)=>a+b,0)),p50:+f[f.length>>1].toFixed(1),p95:+f[Math.floor(f.length*.95)].toFixed(1),max:+f.at(-1).toFixed(1)}};
o.mat=0;const mo=new MutationObserver(l=>{for(const m of l)if(m.target.classList.contains('shim-msg-materializada'))o.mat++});mo.observe(b,{subtree:true,attributes:true,attributeFilter:['class']});
await corre();o.atual=[await corre(),await corre()];
const add=DOMTokenList.prototype.add;DOMTokenList.prototype.add=function(...a){return add.apply(this,a.filter(x=>x!=='shim-msg-materializada'))};const tg=DOMTokenList.prototype.toggle;DOMTokenList.prototype.toggle=function(c,...r){return c==='shim-msg-materializada'?false:tg.call(this,c,...r)};document.querySelectorAll('.shim-msg-materializada').forEach(e=>e.classList.remove('shim-msg-materializada'));
o.sem=[await corre(),await corre()];window.__medida=o};vai()})();
