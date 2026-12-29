export default async({p,P,send,d})=>{
 const r=()=>p.evaluate(async()=>(await window.desk.studyNotesRead({})).items.map(i=>i.quote||i.note||i.text||i.id));
 const chama=(f,a)=>p.evaluate(async([f,a])=>{try{return JSON.stringify(await window.desk[f](a)).slice(0,200)}catch(e){return 'ERRO '+e.message}},[f,a]);
 console.log('ler',JSON.stringify(await r()));
 const item={quote:'trecho marcado',note:'minha nota',path:'/iso/cursos/calculo/Lista.pdf',name:'Lista.pdf',page:1,ref:{path:'/iso/cursos/calculo/Lista.pdf',name:'Lista.pdf',page:1}};
 console.log('add',await chama('studyNotesSave',{mode:'add',item}));
 const lidos=await p.evaluate(async()=>(await window.desk.studyNotesRead({})).items);
 const rm=await p.evaluate(async i=>await window.desk.studyNotesSave({mode:'remove',item:i,id:i.id}),lidos[0]);console.log('removeu, itens',JSON.stringify(await r()));
 P.comandosExtras.casca_estudo_gravar=()=>{throw 'gravar_atomico: No space left on device'};
 console.log('desfazer com falha',await chama('studyNotesUndo',rm.undoToken));delete P.comandosExtras.casca_estudo_gravar;
 console.log('desfazer 2',await chama('studyNotesUndo',rm.undoToken));console.log('itens',JSON.stringify(await r()));
}
