const R='/home/user/Experimentos/summa-nativo/tauri';
const {criarMetodosLivros}=await import(R+'/casca-real/livros-shim.mjs');
const {ajudantes,nucleos}=await import(R+'/casca-real/nucleos-casca.mjs');
const id='a'.repeat(64),disco=new Map(),b64=v=>Buffer.from(JSON.stringify(v)).toString('base64');
const T='texto '.repeat(40);
disco.set('indice.json',b64({titulo:'Livro',paginas:3,capitulos:1,paginasRespostas:[],semTexto:[],secoes:[{titulo:'1 Pilhas',pagina:1,nivel:1}],blocos:[{pagina:1,passo:1,tipo:'texto',texto:T,caixa:[0,0,1,1]}]}));
let falhar='';const caderno=[];
const invoke=async(c,a)=>{if(c==='casca_livro_ler')return disco.get(a.nome)??null;if(c==='casca_livro_gravar'){if(a.nome===falhar)throw 'gravar_atomico: No space left on device';disco.set(a.nome,a.base64);return null}return null};
const novo=()=>criarMetodosLivros({invoke,nucleos,ajudantes,idiomaUi:()=>'pt-BR',coletarTutor:async()=>JSON.stringify({question:'2+2?',options:[{label:'3'},{label:'4'}],correctAnswer:'4'}),salvarReview:async x=>caderno.push(x.item.question),revisaoAtual:async()=>null}).metodos;
let m=novo();
const prova=await m.livrosProvaAbrir(id,1);console.log('perguntas',prova.perguntas?.length??JSON.stringify(prova));
const n=prova.perguntas.length;
for(let i=0;i<n;i++){ if(i===n-1)falhar='provas-capitulos.json';
 try{console.log(i,JSON.stringify(await m.livrosProvaConcluir(id,1,i,2)))}catch(e){console.log(i,'ERRO',String(e))}}
falhar='';
console.log('tentar de novo a última:',JSON.stringify(await m.livrosProvaConcluir(id,1,n-1,2)));
const re=await m.livrosProvaAbrir(id,1);console.log('reabrir prova: respondidas',JSON.stringify(re.respondidas),'certas',re.certas,'de',re.perguntas.length);
console.log('resultado no disco:',disco.get('provas-capitulos.json')??'NADA');
