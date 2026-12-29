export const bandeja=new Map();
export function ligar(P){
 const v=s=>{if(!bandeja.has(s))bandeja.set(s,{items:[],attachments:[],pdfs:[],notebooks:[],held:false});return bandeja.get(s)};
 P.comandosExtras.casca_pending_ler=a=>({...v(a.sessao),live:false});
 P.comandosExtras.casca_fila_gravar=a=>{Object.assign(v(a.sessao),{items:a.items,held:a.held});return {...v(a.sessao)}};
 P.comandosExtras.casca_tray_gravar=a=>{Object.assign(v(a.sessao),{attachments:a.images,pdfs:a.pdfs,notebooks:a.notebooks});return {...v(a.sessao)}};
}
export const colar=(p)=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=40;c.height=30;c.getContext('2d').fillRect(0,0,20,20);const b=await new Promise(r=>c.toBlob(r,'image/png'));const dt=new DataTransfer();dt.items.add(new File([b],'foto.png',{type:'image/png'}));const alvo=document.querySelector('#prompt .cm-content')||document.querySelector('#prompt');alvo.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))});
export const estado=p=>p.evaluate(()=>({campo:document.querySelector('#composer-field')?.value??'?',anexos:document.querySelectorAll('#attachments > *, .attachment').length,falas:[...document.querySelectorAll('#messages .message')].map(e=>e.innerText.replace(/\s+/g,' ').slice(0,60)),titulo:document.querySelector('#session-title')?.innerText,lista:[...document.querySelectorAll('#side-sessions [data-path]')].map(e=>e.innerText.trim().slice(0,30))}));
