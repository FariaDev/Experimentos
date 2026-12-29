// abre o app Linux de verdade, isolado. uso: DISPLAY=:77 node nativo.mjs virgem|semeado claro|escuro pt|en segundos
import {spawnSync} from 'node:child_process';import path from 'node:path';
const T='/home/user/Experimentos/summa-nativo/tauri';
const {criarBaseIsolada,ambienteIsolado,lancarAppIsolado,encerrarCapturaIsolada,conferirSementeSintetica}=await import(T+'/scripts/isolamento-captura.mjs');
const [,,modo='virgem',tema='claro',lang='pt',seg='600',base='']=process.argv;
const iso=criarBaseIsolada('caca');
const env={LANG:lang==='pt'?'pt_BR.UTF-8':'en_US.UTF-8',LC_ALL:'C.UTF-8',LANGUAGE:lang==='pt'?'pt_BR':'en_US',SUMMA_NATIVO_CASCA:'1',SUMMA_NATIVO_CASCA_DIR:iso.runtimeDir,SUMMA_NATIVO_TEMA:tema,SUMMA_NATIVO_DEBUG:'1'};
if(modo==='semeado'){const {semearAbrirRedesenho}=await import(T+'/scripts/semente-estado-travado.mjs');const {TELAS}=await import(T+'/scripts/par-telas/index.mjs');
 const m=semearAbrirRedesenho(iso,TELAS['tutor-sessao'],tema,lang);conferirSementeSintetica(iso.runtimeDir,m);const {conversaLonga}=await import(T+'/scripts/medicao/conversa-longa.mjs');conversaLonga(iso.runtimeDir,+(process.env.TROCAS||6));
 env.SUMMA_NATIVO_TUTOR_FAKE='1';env.SUMMA_NATIVO_FAKE_OPENCODE=T+'/testes-fakes/fake-opencode.mjs';env.SUMMA_NATIVO_CASCA_SEM_ABRIR='1'}
if(process.env.ROT){env.SUMMA_NATIVO_MEDIR_ROTEIRO=process.env.ROT;env.SUMMA_NATIVO_MEDIR_SAIDA=process.env.OUT}
const app=lancarAppIsolado(iso,T+'/src-tauri/target/debug/'+(process.env.BIN||'summa-nativo'),[],{env:ambienteIsolado(iso,env),stdio:['ignore','inherit','inherit']});
console.log('pid',app.pid,iso.base);
app.on('exit',c=>{console.log('saiu',c);process.exit()});
setTimeout(async()=>{app.kill();await encerrarCapturaIsolada(iso);process.exit()},+seg*1000);
process.on('SIGTERM',async()=>{app.kill();await encerrarCapturaIsolada(iso);process.exit()});
