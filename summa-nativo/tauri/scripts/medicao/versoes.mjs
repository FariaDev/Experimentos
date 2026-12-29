// @ts-check
/* Compara a memória da 1.5.3 publicada com a do instalador da 2.0.0 no Windows e
   no Linux, com material inventado e a mesma semente: a conta que o Monitor de
   Atividade mostra no Mac, somando todos os processos do app.

   node scripts/medicao/versoes.mjs --antes <executável 1.5.3> --agora <executável 2.0.0> --pdf <arquivo.pdf> [--rodadas 7] [--espera 30] [--janela 1280x800] [--foto pasta] [--env NOME=valor]

   Windows: conjunto de trabalho privado, a coluna Memória do Gerenciador de
   Tarefas. Linux: PSS, que divide o que é compartilhado entre os processos.
   Uma rodada de aquecimento por versão e cena fica fora; as versões se alternam. */
import {spawnSync} from 'node:child_process';
import {closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {ambienteIsolado, argumentosElectronIsolados, conferirSementeSintetica, criarBaseIsolada, lancarAppIsolado} from '../isolamento-captura.mjs';
import {semearAbrirRedesenho} from '../semente-estado-travado.mjs';
import {conversaLonga} from './conversa-longa.mjs';
import {TELAS} from '../par-telas/index.mjs';

const WINDOWS = process.platform === 'win32';
const esperar = (/** @type {number} */ ms) => new Promise((ok) => setTimeout(ok, ms));
const opcao = (/** @type {string} */ nome, padrao = '') => { const i = process.argv.indexOf(`--${nome}`); return i < 0 ? padrao : process.argv[i + 1] ?? ''; };
const ALVOS = /** @type {const} */ (['antes', 'agora']);
const CENAS = /** @type {const} */ (['sem-pdf', 'com-pdf']);
const exe = Object.fromEntries(ALVOS.map((alvo) => [alvo, path.resolve(opcao(alvo))]));
const pdf = path.resolve(opcao('pdf')), rodadas = Number(opcao('rodadas', '7')), espera = Number(opcao('espera', '30')), pastaFoto = opcao('foto');
const [nomeEnv, valorEnv] = opcao('env').split('=');
if (![...Object.values(exe), pdf].every((arquivo) => existsSync(arquivo)) || !(rodadas > 0) || process.platform === 'darwin') {
  console.error(`medicao/versoes: recebido ${JSON.stringify(process.argv.slice(2))} em ${process.platform}; esperado --antes, --agora e --pdf que existam, no Windows ou no Linux`);
  process.exit(2);
}

/** @typedef {{pid: number, pai: number, nome: string, mb: number, outra: number}} Processo */

/** @returns {Processo[]} todos os processos, com a memória em MB só dos `quais` */
function processosWindows() {
  const roteiro = `$m=@{}; Get-CimInstance Win32_PerfRawData_PerfProc_Process | ForEach-Object { $m[[int]$_.IDProcess]=$_ };
    Get-CimInstance Win32_Process | ForEach-Object { $p=$m[[int]$_.ProcessId]; if($p){ '{0}|{1}|{2}|{3}|{4}' -f $_.ProcessId,$_.ParentProcessId,$_.Name,$p.WorkingSetPrivate,$p.PrivateBytes } }`;
  const saida = spawnSync('powershell', ['-NoProfile', '-Command', roteiro], {encoding: 'utf8'}).stdout;
  return saida.split(/\r?\n/).filter(Boolean).map((linha) => {
    const [pid, pai, nome, privado, reservado] = linha.split('|');
    return {pid: Number(pid), pai: Number(pai), nome, mb: Number(privado) / 1e6, outra: Number(reservado) / 1e6};
  });
}
/** @returns {Processo[]} */
function processosLinux() {
  return spawnSync('ps', ['-eo', 'pid=,ppid=,comm='], {encoding: 'utf8'}).stdout.split('\n').flatMap((linha) => {
    const [, pid, pai, nome] = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(linha) || [];
    if (!pid) return [];
    let texto = '';
    try { texto = readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8'); } catch { /* de outro dono, ou já acabou */ }
    const kb = (/** @type {string} */ campo) => Number(new RegExp(`^${campo}:\\s+(\\d+)`, 'm').exec(texto)?.[1] || 0);
    /* `outra`: só o que o app escreveu (sem arquivos mapeados), o mais perto do `footprint` do Mac. */
    return [{pid: Number(pid), pai: Number(pai), nome, mb: (kb('Pss') + kb('SwapPss')) * 1024 / 1e6, outra: (kb('Pss_Anon') + kb('Pss_Shmem') + kb('SwapPss')) * 1024 / 1e6}];
  });
}
/** A raiz e todos os descendentes. @param {number} raiz @returns {Processo[]} */
function arvore(raiz) {
  const todos = WINDOWS ? processosWindows() : processosLinux(), nossos = new Set([raiz]);
  for (let antes = 0; antes !== nossos.size;) { antes = nossos.size; for (const p of todos) if (nossos.has(p.pai)) nossos.add(p.pid); }
  return todos.filter((p) => nossos.has(p.pid));
}

/** De que é feita a memória do maior processo do app: PSS em MB por origem, do maior para o menor. */
function origens(/** @type {Processo[]} */ lista) {
  const maior = [...lista].sort((a, b) => b.mb - a.mb)[0];
  if (WINDOWS || !maior) return '';
  /** @type {Map<string, number>} */
  const soma = new Map();
  let nome = '';
  for (const linha of readFileSync(`/proc/${maior.pid}/smaps`, 'utf8').split('\n')) {
    const trecho = /^[0-9a-f]+-[0-9a-f]+ \S+ \S+ \S+ \S+\s*(.*)$/.exec(linha), pss = /^Pss:\s+(\d+)/.exec(linha);
    if (trecho) nome = trecho[1] ? path.basename(trecho[1]).replace(/\d{4,}/g, 'N') : 'anônima';
    else if (pss) soma.set(nome, (soma.get(nome) || 0) + Number(pss[1]) * 1024 / 1e6);
  }
  return `${maior.nome}: ${[...soma].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([de, mb]) => `${de}=${Math.round(mb)}`).join(' ')}`;
}

function fotografar(/** @type {string} */ arquivo) {
  if (WINDOWS) {
    spawnSync('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; [System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size); $r=New-Object System.Drawing.Bitmap $i,800,([int](800*$b.Height/$b.Width)); $r.Save('${arquivo}',[System.Drawing.Imaging.ImageFormat]::Jpeg)`]);
  } else spawnSync('sh', ['-c', `import -window root -resize 800x -quality 55 '${arquivo}'`]);
}

/** @param {'antes'|'agora'} alvo @param {'sem-pdf'|'com-pdf'} cena @param {string} foto */
async function rodada(alvo, cena, foto) {
  const iso = criarBaseIsolada(`versoes-${alvo}`);
  for (const nome of ['roaming', 'local']) mkdirSync(path.join(iso.base, nome), {recursive: true});
  const materia = semearAbrirRedesenho(iso, /** @type {any} */ (TELAS)['tutor-sessao'], 'claro', 'pt');
  conferirSementeSintetica(iso.runtimeDir, materia);
  /* Conversa vazia: sem o OpenCode, só a 1.5.3 mostraria a conversa guardada. */
  conversaLonga(iso.runtimeDir, 0);
  const [width, height] = opcao('janela', '1280x800').split('x').map(Number), janela = {x: 0, y: 0, width, height};
  writeFileSync(path.join(iso.runtimeDir, 'janela-limites.json'), JSON.stringify(janela));
  const arquivo = path.join(iso.runtimeDir, 'estado.json'), estado = JSON.parse(readFileSync(arquivo, 'utf8'));
  const pasta = path.dirname(estado.pdfs[0].path);
  /* As duas abrem sozinhas os PDFs que acham na pasta da matéria: só fica o da cena. */
  for (const nome of readdirSync(pasta)) if (nome.endsWith('.pdf')) rmSync(path.join(pasta, nome));
  if (cena === 'com-pdf') copyFileSync(pdf, estado.pdfs[0].path);
  /* Na 1.5.3 o segundo leitor existe sempre: vai vazio e recolhido. */
  const folhas = (/** @type {any[]} */ lista) => (cena === 'sem-pdf' ? [] : alvo === 'antes' ? [lista[0], {...lista[1], path: '', minimized: true}] : lista.slice(0, 1));
  for (const curso of Object.values(estado.courseStates || {})) if (/** @type {any} */ (curso).pdfs) /** @type {any} */ (curso).pdfs = folhas(/** @type {any} */ (curso).pdfs);
  estado.pdfs = folhas(estado.pdfs);
  for (const nome of ['estado.json', 'desk.json']) writeFileSync(path.join(iso.runtimeDir, nome), JSON.stringify({...estado, bounds: janela, releaseNotesSeen: alvo === 'antes' ? '1.5.3' : '2.0.0'}));
  /* Sem OpenCode nas duas: ele é um programa à parte, igual para as duas. */
  const extra = {LANG: 'pt_BR.UTF-8', SUMMA_NATIVO_CASCA_DIR: iso.runtimeDir, SUMMA_NATIVO_DEBUG: '0', LEARNING_DESK_RUNTIME: iso.runtimeDir, LEARNING_DESK_OPENCODE: path.join(iso.base, 'sem-opencode'),
    ...(nomeEnv && alvo === 'agora' ? {[nomeEnv]: valorEnv} : {})};
  const registro = path.join(iso.base, 'saida.txt'), saida = openSync(registro, 'w');
  const app = /** @type {import('node:child_process').ChildProcess} */ (lancarAppIsolado(iso, exe[alvo], alvo === 'antes' ? [...argumentosElectronIsolados(iso), '--lang=pt-BR', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] : [], {env: ambienteIsolado(iso, extra), stdio: ['ignore', saida, saida]}));
  closeSync(saida);
  const pid = Number(app.pid);
  let lista = /** @type {Processo[]} */ ([]), meio = 0;
  try {
    await esperar(espera * 500);
    meio = arvore(pid).reduce((s, p) => s + p.mb, 0);
    await esperar(espera * 500);
    const vivo = app.exitCode === null && app.signalCode === null;
    if (!vivo) throw new Error(`${alvo} fechou sozinho (${app.exitCode ?? app.signalCode}):\n${readFileSync(registro, 'utf8').slice(-2000)}`);
    lista = arvore(pid);
    if (foto) { fotografar(foto); console.log(`ORIGENS ${alvo} ${cena} ${origens(lista)}`); }
  } finally {
    for (const p of [pid, ...lista.map((item) => item.pid)]) {
      if (WINDOWS) spawnSync('taskkill', ['/PID', String(p), '/T', '/F']);
      else try { process.kill(p, 'SIGKILL'); } catch { /* já saiu */ }
    }
    await esperar(1500);
    rmSync(iso.base, {recursive: true, force: true, maxRetries: 10, retryDelay: 500});
  }
  const soma = (/** @type {'mb'|'outra'} */ campo) => Math.round(lista.reduce((s, p) => s + p[campo], 0) * 10) / 10;
  return {alvo, cena, mb: soma('mb'), outra: soma('outra'), meio: Math.round(meio * 10) / 10, processos: lista.map((p) => `${p.nome}:${Math.round(p.mb)}`).join(' ')};
}

/** Quartis por interpolação linear, como em `medidas/METODO.md`. @param {number[]} lista @param {number} f */
function quartil(lista, f) {
  const l = [...lista].sort((a, b) => a - b), i = (l.length - 1) * f, baixo = Math.floor(i);
  return Math.round((l[baixo] + ((l[baixo + 1] ?? l[baixo]) - l[baixo]) * (i - baixo)) * 10) / 10;
}

/** @type {Awaited<ReturnType<typeof rodada>>[]} */
const validas = [];
if (pastaFoto) mkdirSync(pastaFoto, {recursive: true});
for (let i = 0; i <= rodadas; i++) {
  for (const cena of CENAS) {
    for (const alvo of i % 2 ? [...ALVOS].reverse() : ALVOS) {
      const r = await rodada(alvo, cena, pastaFoto && i === 0 ? path.resolve(pastaFoto, `${alvo}-${cena}.jpg`) : '');
      console.log(JSON.stringify({rodada: i, ...r}));
      if (i && r.mb > 0) validas.push(r);
    }
  }
}
for (const cena of CENAS) for (const alvo of ALVOS) {
  const dela = validas.filter((r) => r.alvo === alvo && r.cena === cena), l = dela.map((r) => r.mb), o = dela.map((r) => r.outra);
  console.log(`RESUMO ${process.platform} ${cena} ${alvo} n=${l.length} mediana=${quartil(l, .5)} min=${quartil(l, 0)} p25=${quartil(l, .25)} p75=${quartil(l, .75)} max=${quartil(l, 1)} outra=${quartil(o, .5)}`);
}
