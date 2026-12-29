import {init} from '/node_modules/@embedpdf/pdfium/dist/index.browser.js';
let P,m,doc,ptr;
const calls={
 async open(buf){ if(!P){const wasmBinary=await (await fetch('/node_modules/@embedpdf/pdfium/dist/pdfium.wasm')).arrayBuffer();P=await init({wasmBinary});m=P.pdfium;P.PDFiumExt_Init();}
  const u=new Uint8Array(buf);ptr=m.wasmExports.malloc(u.length);m.HEAPU8.set(u,ptr);doc=P.FPDF_LoadMemDocument(ptr,u.length,'');return {n:P.FPDF_GetPageCount(doc),err:doc?0:P.FPDF_GetLastError()};},
 render(i,w){const pg=P.FPDF_LoadPage(doc,i);const W=P.FPDF_GetPageWidthF(pg),H=P.FPDF_GetPageHeightF(pg);const h=Math.ceil(w*H/W);
  const b=P.FPDFBitmap_Create(w,h,0);P.FPDFBitmap_FillRect(b,0,0,w,h,0xFFFFFFFF);P.FPDF_RenderPageBitmap(b,pg,0,0,w,h,0,0x10|0x01);
  const p=P.FPDFBitmap_GetBuffer(b),s=P.FPDFBitmap_GetStride(b);const out=new Uint8ClampedArray(m.HEAPU8.buffer,p,s*h).slice();P.FPDFBitmap_Destroy(b);P.FPDF_ClosePage(pg);
  return {w,h,out:out.buffer};},
 text(i){const pg=P.FPDF_LoadPage(doc,i),t=P.FPDFText_LoadPage(pg),n=P.FPDFText_CountChars(t);const q=m.wasmExports.malloc((n+1)*2);P.FPDFText_GetText(t,0,n,q);const s=m.UTF16ToString(q);m.wasmExports.free(q);P.FPDFText_ClosePage(t);P.FPDF_ClosePage(pg);return s;},
 heap(){return m.HEAPU8.length}
};
onmessage=async({data:[id,f,...a]})=>{try{const r=await calls[f](...a);postMessage([id,r],r?.out?[r.out]:[])}catch(e){postMessage([id,null,String(e&&e.stack||e)])}};
