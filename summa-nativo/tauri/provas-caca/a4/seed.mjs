import {servir} from './srv.mjs';
export const h=await import('../h.mjs');export const {P}=h;await servir(+(process.env.PORTA||1474));
export const corpo=i=>`## Passo ${i}\n\nSeja $f_{${i}}(x)=\\frac{x^2-${i}}{x-1}$ definida em $\\mathbb{R}\\setminus\\{1\\}$. Então\n\n$$\\lim_{x\\to 1}\\int_0^x f_{${i}}(t)\\,dt=\\sum_{k=1}^{n}\\frac{(-1)^k}{k!}\\,\\alpha_k$$\n\n- primeiro caso $a^2+b^2=c^2$\n- segundo caso $\\sqrt{2}\\notin\\mathbb{Q}$\n\nUm parágrafo de texto corrido explicando a ideia com calma, para encher a linha e quebrar.\n\n\`\`\`python\nfor k in range(${i}):\n    print(k*k)\n\`\`\``;
export function conversa(id,n){const msgs=[];for(let i=0;i<n;i++)msgs.push(i%2?{role:'assistant',id:'m'+id+i,uuid:'m'+id+i,content:[{type:'text',text:corpo(i)}],contentIndexes:[0],timestamp:1798500000000+i*1000}:{role:'user',content:[{type:'text',text:`Pergunta ${i} sobre limites e $x_{${i}}$`}],uuid:'u'+id+i,timestamp:1798500000000+i*1000});
 return JSON.stringify({schemaVersion:1,engine:'opencode',id,nativeSessionId:'ses_'+id.slice(0,8),nativeEstablished:true,courseId:'calculo',started:1798500000000,preview:'Conversa '+id,delivery:{id:'d'+id,status:'settled'},nativeTurns:[],importedPrefixLength:0,messages:msgs})}
export function semear(sessoes=200,msgs=200){for(let s=0;s<sessoes;s++){const id=String(s).padStart(8,'0')+'-0000-4000-8000-000000000000';P.conversas.set(`opencode-${id}.json`,conversa(id,s?10:msgs))}
 P.estado.salvo=JSON.stringify({session:'/iso/conversations/opencode-00000000-0000-4000-8000-000000000000.json',pdfs:[],tabs:{order:[],active:'',beside:false},passivityNotice:true,theme:'auto'})}
export async function cdp(p){const c=await p.context().newCDPSession(p);await c.send('Performance.enable');
 const m=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
 const gc=async()=>{await c.send('HeapProfiler.collectGarbage');await c.send('HeapProfiler.collectGarbage');const r=await m();const d=await c.send('Memory.getDOMCounters');return{heap:+(r.JSHeapUsedSize/1e6).toFixed(1),nodes:d.nodes,ouv:d.jsEventListeners,docs:d.documents}};
 const delta=async f=>{const a=await m();await f();const b=await m();return Object.fromEntries(['LayoutCount','RecalcStyleCount','LayoutDuration','RecalcStyleDuration','ScriptDuration','TaskDuration'].map(k=>[k,+((b[k]-a[k])*(k.endsWith('Duration')?1000:1)).toFixed(0)]))};
 return{c,m,gc,delta}}
export const contar=(ini=0)=>{const o={};for(const [n,a] of P.chamadas.slice(ini)){const k=n;o[k]??=[0,0];o[k][0]++;o[k][1]+=JSON.stringify(a||{}).length}return o};
export const instalar=p=>p.evaluate(()=>{window.__lt=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__lt.push(Math.round(e.duration))}).observe({entryTypes:['longtask']})});
