export * from './lib.mjs';
import {abrir,dizer,P} from './lib.mjs';
export async function semear(n){
 let p=await abrir({porta:1421});await dizer(p,'pergunta semente',2000);await p.close();
 const [nome,txt]=[...P.conversas].find(([k])=>k.endsWith('.json'));
 const novas=[];
 for(let i=1;i<n;i++){const o=JSON.parse(txt);const id=`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`;o.id=id;o.nativeSessionId='ses_'+i;o.started=o.started-i*3600000;const t=`conversa numero ${i} `+(i%7===0?'nome enorme '.repeat(20):i%5===0?'😀 <b>html</b>':'');o.preview=t;o.messages[0].content[0].text=t;P.conversas.set(`opencode-${id}.json`,JSON.stringify(o));novas.push({path:`/iso/conversations/opencode-${id}.json`,started:o.started,preview:t});}
 const e=JSON.parse(P.estado.salvo);const c=e.courseStates.calculo;c.sessions=[...(c.sessions||[]),...novas];P.estado.salvo=JSON.stringify(e);
}
