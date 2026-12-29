// apoio: abre o app (antes=1420, depois=1421) com dados inventados
import {createRequire} from 'node:module';import fs from 'node:fs';
const {chromium}=createRequire('/')('playwright');
const P=await import('/home/user/Experimentos/summa-nativo/tauri/tests/apoio-tutor-ferramentas.mjs');
const L=globalThis.__TAURI__.event.listen,I=globalThis.__TAURI_INTERNALS__.invoke;
const pdf=fs.readFileSync('/tmp/f/aula.pdf').toString('base64');
P.comandosExtras.ler_pdf=()=>pdf;
P.comandosExtras.casca_barra_modo=()=>op.plat==='darwin'?'system':'overlay';P.comandosExtras.casca_barra_overlay=()=>({ok:true});
export const op={plat:'linux',w:1280,h:800,dark:false,lang:'pt-BR',porta:1421,esc:+(process.env.ESC||1)};
P.comandosExtras.casca_config=()=>({dir:'/iso',platform:op.plat,estadoJson:P.estado.salvo,pdf:null,medir:false,tutorFake:false,tutorReal:true,tutorBinario:'/fake/opencode',capturarDisponivel:true});
const j=v=>Buffer.from(JSON.stringify(v)).toString('base64');
const cx=y=>[56,y,480,30];
const TX='Este parágrafo inventado fala de funções contínuas, que admitem valores intermediários em qualquer intervalo fechado da reta.';
export const IDX=j({versao:(await import('/home/user/Experimentos/summa-nativo/tauri/casca-real/src/livros/indice-versao.mjs')).VERSAO_INDICE,titulo:'Cálculo inventado',paginas:3,capitulos:1,semTexto:[],paginasRespostas:[],secoes:[{titulo:'Um',pagina:1,nivel:1}],blocos:[{pagina:1,passo:1,tipo:'titulo',texto:'Limites',caixa:cx(80)},...[1,2,3,4].map(i=>({pagina:1,passo:i+1,tipo:'texto',texto:TX+' '+TX,caixa:cx(80+i*40)}))]});
export const livro=new Map([['livro.pdf',pdf],['indice.json',IDX],['capa.png',fs.readFileSync('/tmp/f/capa.png').toString('base64')],['leitura.json',j({pagina:1,leuAte:{pagina:1,passo:3},ativa:false,texto:true})]]);
P.comandosExtras.casca_livro_ler=a=>livro.get(a.nome)??null;P.comandosExtras.casca_livro_gravar=a=>{livro.set(a.nome,a.base64);return null};
export const b=await chromium.launch();
export {P};
export async function abrir(o={}){Object.assign(op,o);
 const p=await b.newPage({viewport:{width:op.w,height:op.h},colorScheme:op.dark?'dark':'light',locale:op.lang,deviceScaleFactor:op.esc});
 p.setDefaultTimeout(3000);
 p.on('pageerror',e=>console.log('ERR',e.message.slice(0,300)));
 if(process.env.V)p.on('console',m=>console.log('C',m.text().slice(0,300)));
 await p.exposeFunction('__inv',async(c,a)=>{try{return{v:(await I(c,a))??null}}catch(e){return{e:String(e?.message||e)}}});
 await p.exposeFunction('__lis',async c=>{await L(c,({payload})=>p.evaluate(([c,x])=>window.__em(c,x),[c,payload]).catch(()=>{}))});
 await p.addInitScript(()=>{const m=new Map();window.__em=(c,x)=>{for(const f of m.get(c)||[])f({payload:x})};
  window.__TAURI__={event:{listen:async(c,f)=>{if(!m.has(c)){m.set(c,new Set());window.__lis(c)}m.get(c).add(f);return()=>m.get(c).delete(f)}}};
  window.__TAURI_INTERNALS__={metadata:{currentWindow:{label:'main'},currentWebview:{label:'main'}},transformCallback:()=>1,invoke:async(c,a={})=>{const r=await window.__inv(c,JSON.parse(JSON.stringify(a)));if(r.e)throw Error(r.e);return r.v??undefined}}});
 await p.goto(`http://127.0.0.1:${op.porta}/casca.html`,{timeout:40000});await p.waitForFunction(()=>document.querySelector('#course-tabs button'),null,{timeout:15000}).catch(()=>console.log('sem lateral'));await p.waitForTimeout(op.inicio?500:1200);
 if(!op.inicio){await p.keyboard.press('Escape');await p.waitForTimeout(200);await p.getByRole('button',{name:/^(Entendi|Got it)$/}).click({timeout:2500}).catch(()=>{});}
 if(op.lang==='en-US')await p.evaluate(()=>document.querySelector('#ui-language [data-value=en]')?.click());
 await p.evaluate(()=>{const n=document.querySelector('#news');if(n?.open)n.querySelector('.n-principal,button')?.click()});await p.waitForTimeout(500);await p.waitForTimeout(1500);for(let i=0;i<8;i++){if(await p.evaluate(()=>!!document.querySelector('dialog[open]')))await p.keyboard.press('Escape');await p.waitForTimeout(250)}return p}
export async function dizer(p,t,ms=4500){await p.click('#prompt');await p.keyboard.type(t);await p.click('#send');await p.waitForTimeout(ms)}
export async function fim(){await b.close();P.encerrar();setTimeout(()=>process.exit(),200)}
