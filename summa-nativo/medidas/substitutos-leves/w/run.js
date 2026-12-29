const q=new URLSearchParams(location.search),eng=q.get('e'),file=q.get('f'),N=+q.get('n')||40,W=+q.get('w')||1600,shot=q.has('shot');
const now=()=>performance.now(),med=a=>{a=[...a].sort((x,y)=>x-y);return +a[a.length>>1].toFixed(1)},p95=a=>{a=[...a].sort((x,y)=>x-y);return +a[Math.floor(a.length*.95)].toFixed(1)};
const send=o=>{if(o.done)window.__r=JSON.stringify(o);return fetch("/result",{method:"POST",body:JSON.stringify(o)}).catch(()=>{})};
const settle=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
try{
const bytes=await (await fetch('/'+file)).arrayBuffer();
const c=document.createElement('canvas');document.body.append(c);const ctx=c.getContext('2d',{alpha:false,willReadFrequently:!q.has('gpu')});
const t0=now();let n,render,text,heap=()=>0;
if(eng==='pdfjs'){
 const lib=await import('/node_modules/pdfjs-dist/build/pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc='/node_modules/pdfjs-dist/build/pdf.worker.min.mjs';
 const B=location.origin+'/node_modules/pdfjs-dist/';const doc=await lib.getDocument({data:bytes,cMapUrl:B+'cmaps/',cMapPacked:true,standardFontDataUrl:B+'standard_fonts/',wasmUrl:B+'wasm/'}).promise;n=doc.numPages;
 render=async i=>{const p=await doc.getPage(i+1),b=p.getViewport({scale:1}),v=p.getViewport({scale:W/b.width});c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);await p.render({canvasContext:ctx,viewport:v}).promise;ctx.getImageData(0,0,1,1)};
 text=async i=>(await (await doc.getPage(i+1)).getTextContent()).items.map(x=>x.str+(x.hasEOL?'\n':'')).join('');
}else{
 const w=new Worker('pdfium-worker.js',{type:'module'});let id=0;const wait={};w.onmessage=({data:[i,r,e]})=>{const[a,b]=wait[i];delete wait[i];e?b(new Error(e)):a(r)};w.onerror=e=>send({err:e.message});
 const call=(...a)=>new Promise((r,j)=>{wait[++id]=[r,j];w.postMessage([id,...a],a[1] instanceof ArrayBuffer?[a[1]]:[])});
 n=(await call('open',bytes)).n;
 render=async i=>{const r=await call('render',i,W);c.width=r.w;c.height=r.h;ctx.putImageData(new ImageData(new Uint8ClampedArray(r.out),r.w,r.h),0,0)};
 text=i=>call('text',i);heap=()=>call('heap');
}
const open=now()-t0;await render(0);const first=now()-t0;
const pages=[];for(let k=0;k<N;k++)pages.push(Math.floor((k+.5)*n/N));
const R=[],T=[];let chars=0;
for(const i of pages){let t=now();await render(i);R.push(now()-t);await settle()}
let t=now();for(const i of pages){t=now();chars+=(await text(i)).length;T.push(now()-t)}
if(shot){await render(+q.get('shot'));await send({png:c.toDataURL('image/png'),name:eng+'-'+file+'-'+q.get('shot')})}
await send({eng,file,n,open:+open.toFixed(0),first:+first.toFixed(0),render_med:med(R),render_p95:p95(R),text_med:med(T),chars,heapMB:Math.round(await heap()/1e6),done:1});
}catch(e){send({err:String(e&&e.stack||e),done:1})}
