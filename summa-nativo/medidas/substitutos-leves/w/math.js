const q=new URLSearchParams(location.search),e=q.get('m');const send=o=>fetch('/result',{method:'POST',body:JSON.stringify(o)});
const css=document.createElement('link');css.rel='stylesheet';css.href=e=='temml'?'/node_modules/temml/dist/Temml-Local.css':'/node_modules/katex/dist/katex.min.css';document.head.append(css);await new Promise(r=>css.onload=r);
const t0=performance.now();const L=(await import(e=='temml'?'/node_modules/temml/dist/temml.mjs':'/node_modules/katex/dist/katex.mjs')).default;const load=performance.now()-t0;
const F=['e^{i\\pi}+1=0','\\frac{a}{b}','\\int_0^1 x^2\\,dx=\\frac13','\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}','\\sum_{k=1}^{n}\\frac{1}{k^2}\\le\\sqrt{\\frac{\\pi^2}{6}}','\\lim_{x\\to 0}\\frac{\\sin x}{x}=1','\\nabla\\times\\vec F=\\left(\\frac{\\partial R}{\\partial y}-\\frac{\\partial Q}{\\partial z}\\right)\\hat\\imath'];
let t=performance.now(),h='';for(let i=0;i<1500;i++)h+='<div>'+L.renderToString(F[i%7]+'+'+i,{displayMode:true,throwOnError:false,...(e=='katexhtml'?{output:'html'}:{})})+'</div>';const str=performance.now()-t;
t=performance.now();const d=document.createElement('div');document.body.append(d);d.innerHTML=h;d.offsetHeight;const lay=performance.now()-t;
await send({m:e,load:+load.toFixed(0),parse:+str.toFixed(0),layout:+lay.toFixed(0),nodes:d.querySelectorAll('*').length,html:h.length,done:1});
