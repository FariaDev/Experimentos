// @ts-check
/* B.11 par visual R3 backup/share — lado PORTE (Tauri): lança o binário
   do bundle (cópia na base isolada, nunca muta o bundle) com a sonda
   `backuppar` (shim-boot) clicando os botões REAIS do painel de backup
   byte-fiel, na ordem dos fluxos visíveis da R3: painel → criar backup
   → lista de versões → verificar → prévia de restauração → aplicar
   (confirmação nativa dirigida por gestos) → compartilhar → exportar
   matéria → importar (dois pickers nativos dirigidos por gestos) →
   prévia → confirmar. A sonda registra cada etapa pronta no desk.log
   e pausa 10 s; este roteiro fotografa a janela do app em cada etapa,
   nos dois temas, em 2382×1526 (bounds 1191×763 semeados).
   Isolamento obrigatório (scripts/isolamento-captura.mjs):
   SUMMA_NATIVO_CASCA_DIR/HOME/TMPDIR temporários, cofre sintético,
   destino de backup sintético dentro da base e guarda de matéria
   sintética na semente e no log da sonda antes de qualquer foto.
   Sem a costura SUMMA_NATIVO_CASCA_CONFIRMAR: a confirmação é a nativa
   real (casca_confirmar → diálogo do sistema).
   SUMMA_R3PAR_PARAR_APOS=previa|confirmar|picker1 para reconhecimento
   dos diálogos nativos (foto e encerra, sem clicar).
   Bundle: SUMMA_R3PAR_BUNDLE_APP ou o padrão do cache compartilhado.
   Saída: capturas-prova-b11r3par/tauri-{tema}-r3-{etapa}.png
   Uso: node scripts/provar-tauri-r3par.mjs [claro|escuro|ambos] */
import {execFile, spawn} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {apagarDiretorioTemporario, criarDiretorioTemporario} from './diretorio-temporario.mjs';
import {lancarAppIsolado, 
  ambienteIsolado, conferirSementeSintetica, criarBaseIsolada, exigirMateriaSintetica,
} from './isolamento-captura.mjs';
import {escreverSementeMesaLimpa} from './semente-estado-travado.mjs';

const execFileP = promisify(execFile);
const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SAIDA = path.join(RAIZ, 'capturas-prova-b11r3par');
const GESTOS = path.join(RAIZ, 'scripts/gestos.swift');
const JANELAS = path.join(RAIZ, 'scripts/janelas.swift');
const ATIVAR = path.join(RAIZ, 'scripts/ativar-app.swift');
const argTema = process.argv[2] || 'ambos';
const TEMAS = argTema === 'ambos' ? ['claro', 'escuro']
  : (argTema === 'claro' || argTema === 'escuro') ? [argTema] : [];
if (!TEMAS.length) {
  console.error(`tema=${JSON.stringify(argTema)}; esperado claro|escuro|ambos`);
  process.exit(2);
}
const BUNDLE_APP = process.env.SUMMA_R3PAR_BUNDLE_APP
  || path.join(homedir(), 'Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa.app');
const CURSO_ID = 'curso-b1';
const NOME_CURSO = 'Estudo (B.1)';
const NOME_MATERIAL = 'Aula-sintetica.pdf';
const FAKE = path.join(RAIZ, 'testes-fakes/fake-opencode.mjs');
const PARAR_APOS = process.env.SUMMA_R3PAR_PARAR_APOS || '';
/* Fração (dentro do retângulo do diálogo nativo) do botão de confirmação
   — calibrada na foto de reconhecimento confirmar-dialogo. */
const CONFIRMAR_FRACAO = {x: 0.8, y: 0.85};
const inicioSessao = (() => {
  const d = new Date();
  d.setHours(5, 57, 0, 0);
  return d.getTime();
})();
/** @param {number} ms @returns {string} `dd/MM, HH:mm` local */
function rotuloDe(ms) {
  const d = new Date(ms);
  const dois = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}, ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}
const ROTULO = rotuloDe(inicioSessao);

/** @param {number} ms @returns {Promise<void>} */
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Maior janela do pid (op `janela` do gestos.swift: id + retângulo).
 * @param {number} pid
 * @returns {Promise<{id: number, x: number, y: number, w: number, h: number}>}
 */
async function janelaDoPid(pid) {
  const {stdout} = await execFileP('/usr/bin/swift', [GESTOS, String(pid), 'janela'], {timeout: 30000});
  const [id, x, y, w, h] = stdout.trim().split(/\s+/).map(Number);
  return {id, x, y, w, h};
}

/**
 * Todas as janelas do pid (janelas.swift, maior→menor).
 * @param {number} pid
 * @returns {Promise<Array<{id: number, x: number, y: number, w: number, h: number}>>}
 */
async function janelasDoPid(pid) {
  const {stdout} = await execFileP('/usr/bin/swift', [JANELAS, String(pid)], {timeout: 30000});
  return stdout.trim().split('\n').filter(Boolean).map((linha) => {
    const [id, ret] = linha.trim().split(/\s+/);
    const [x, y, w, h] = (ret || '').split(',').map(Number);
    return {id: Number(id), x, y, w, h};
  });
}

/**
 * Dimensões em pixels de um PNG (sips).
 * @param {string} arquivo @returns {Promise<string>}
 */
async function dimensoesPng(arquivo) {
  const {stdout} = await execFileP('/usr/bin/sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', arquivo], {timeout: 15000});
  return stdout.trim().split('\n').slice(1).join(' ').trim();
}

/**
 * Fotografa a janela do app (maior janela do pid, screencapture -l).
 * @param {number} pid @param {string} destino
 */
async function fotoJanelaApp(pid, destino) {
  await execFileP('/usr/bin/swift', [ATIVAR, String(pid)], {timeout: 30000}).catch(() => null);
  await dormir(700);
  const janela = await janelaDoPid(pid);
  await execFileP('/usr/sbin/screencapture', ['-l', String(janela.id), '-o', '-x', destino], {timeout: 30000});
  console.log(`[foto] ${destino} :: ${await dimensoesPng(destino)}`);
}

/**
 * Fotografa uma janela específica do pid pelo id (diálogo nativo).
 * @param {number} pid @param {number} idJanela @param {string} destino
 */
async function fotoJanelaId(pid, idJanela, destino) {
  await execFileP('/usr/bin/swift', [ATIVAR, String(pid)], {timeout: 30000}).catch(() => null);
  await dormir(700);
  await execFileP('/usr/sbin/screencapture', ['-l', String(idJanela), '-o', '-x', destino], {timeout: 30000});
  console.log(`[foto] ${destino} :: ${await dimensoesPng(destino)}`);
}

/**
 * Gestos reais sobre o pid do app (clique/tecla/digitação).
 * @param {number} pid @param {...string} args gestos
 */
async function gestosPid(pid, ...args) {
  await execFileP('/usr/bin/swift', [GESTOS, String(pid), ...args], {timeout: 30000});
}

/** Bytes de um PDF mínimo sintético (1 página) para a pasta da matéria. */
function bytesPdfSintetico() {
  const objeto = (/** @type {number} */ n, /** @type {string} */ corpo) => `${n} 0 obj\n${corpo}\nendobj\n`;
  const paginas = objeto(3, '<< /Type /Pages /Kids [4 0 R] /Count 1 >>');
  const pagina = objeto(4, '<< /Type /Page /Parent 3 0 R /MediaBox [0 0 200 200] /Contents 5 0 R /Resources << /Font << /F1 6 0 R >> >> >>');
  const conteudo = 'BT /F1 12 Tf 20 180 Td (Sintetico B11 R3) Tj ET';
  const fluxo = objeto(5, `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);
  const fonte = objeto(6, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const catalogo = objeto(1, '<< /Type /Catalog /Pages 3 0 R >>');
  const corpos = `${objeto(2, '<< /Producer (sintetico-b11-r3par) >>')}${catalogo}${paginas}${pagina}${fluxo}${fonte}`;
  return Buffer.from(`%PDF-1.4\n${corpos}trailer\n<< /Size 7 /Root 1 0 R >>\n%%EOF\n`, 'utf8');
}

/**
 * Semeia a casca isolada do porte: config com o cofre sintético, estado
 * com o plano limpo (mesa limpa equivalente à fiel), sessão tutor
 * alinhada, destino de backup sintético e a matéria mínima.
 * @param {{base: string, runtimeDir: string}} iso
 * @param {string} areaDestino área temporária FORA da base (as guardas
 *   fiel/porte recusam destino dentro da raiz do app — base/ não serve)
 * @returns {{runtime: string, vault: string, pastaCurso: string, destino: string}}
 */
function semear(iso, areaDestino) {
  const runtime = iso.runtimeDir;
  const vault = path.join(iso.base, 'vault-sintetico');
  const pastaCurso = path.join(iso.base, 'curso-sintetico');
  const destino = path.join(areaDestino, 'backup-destino');
  mkdirSync(path.join(vault, 'Summa'), {recursive: true});
  mkdirSync(path.join(pastaCurso, 'material'), {recursive: true});
  mkdirSync(destino, {recursive: true});
  mkdirSync(path.join(runtime, 'estudo'), {recursive: true});
  writeFileSync(path.join(pastaCurso, NOME_MATERIAL), bytesPdfSintetico());
  writeFileSync(path.join(runtime, 'config.json'), JSON.stringify({
    vaultPath: vault, runtimePath: runtime, opencodePath: FAKE, uiLanguage: 'pt-BR',
    courses: [{id: CURSO_ID, name: NOME_CURSO, path: pastaCurso}],
  }, null, 1));
  const mesaLimpa = escreverSementeMesaLimpa(path.join(runtime, 'estudo'));
  writeFileSync(path.join(runtime, 'estado.json'), JSON.stringify({
    theme: 'light', uiLanguage: 'pt-BR', chatWidth: 390,
    /* Mesmos bounds do lado fiel (1191×763 lógicos → 2382×1526 px). */
    bounds: {x: 69, y: 49, width: 1191, height: 763},
    studyPlan: mesaLimpa.plano,
    releaseNotesSeen: '1.5.3',
  }));
  writeFileSync(path.join(runtime, 'estudo/tutor-sessoes.json'), JSON.stringify({
    counter: 2, current: 'ses_local_1',
    sessions: [{
      id: 'ses_local_1', path: 'tutor/ses_local_1',
      started: inicioSessao, label: ROTULO, preview: '', engine: 'opencode', origin: 'mesa', model: '',
    }],
  }));
  writeFileSync(path.join(runtime, 'mesa-backup.json'), `${JSON.stringify({destination: destino}, null, 1)}\n`);
  return {runtime, vault, pastaCurso, destino};
}

/**
 * Derruba o binário do porte pela árvore de processos (o filho sai junto).
 * @param {import('node:child_process').ChildProcessWithoutNullStreams | null} filho
 */
async function derrubarFilho(filho) {
  if (!filho?.pid) return;
  try {
    const {stdout} = await execFileP('/bin/ps', ['-o', 'pid=,ppid=', '-ax'], {timeout: 15000});
    const filhos = new Map();
    for (const linha of stdout.split('\n')) {
      const m = linha.trim().match(/^(\d+)\s+(\d+)$/);
      if (m) filhos.set(Number(m[2]), Number(m[1]));
    }
    const alvos = [filho.pid];
    let achou = true;
    while (achou) {
      achou = false;
      for (const [ppid, pid] of filhos) {
        if (alvos.includes(ppid) && !alvos.includes(pid)) { alvos.push(pid); achou = true; }
      }
    }
    for (const pid of alvos) { try { process.kill(pid, 'SIGKILL'); } catch { /* já morto */ } }
  } catch { /* ps falhou: mata o filho direto abaixo */ }
  try { filho.kill('SIGKILL'); } catch { /* já morto */ }
  await dormir(800);
}

/**
 * Espera a janela NOVA do pid (id fora do conjunto de antes — os diálogos
 * nativos do Tauri são janelas do mesmo processo).
 * @param {number} pid @param {Set<number>} idsAntes @param {number} [limiteMs]
 * @returns {Promise<{id: number, x: number, y: number, w: number, h: number} | null>}
 */
async function esperarJanelaNova(pid, idsAntes, limiteMs = 30000) {
  const fim = Date.now() + limiteMs;
  while (Date.now() < fim) {
    const janelas = await janelasDoPid(pid).catch(() => []);
    const nova = janelas.find((j) => !idsAntes.has(j.id)) || null;
    if (nova) return nova;
    await dormir(500);
  }
  return null;
}

/**
 * Dirige um picker nativo (NSOpenPanel) pelo caminho completo: ⌘⇧G abre
 * "Ir para a pasta", digita o caminho absoluto sintético e Return
 * navega/seleciona; o segundo Return aciona o botão padrão (Abrir).
 * @param {number} pid @param {string} caminhoAbsolutoSintetico
 */
async function dirigirPicker(pid, caminhoAbsolutoSintetico) {
  await gestosPid(pid, 'activate');
  await gestosPid(pid, 'cmdshift', '5');
  await dormir(800);
  await gestosPid(pid, 'type', caminhoAbsolutoSintetico);
  await dormir(400);
  await gestosPid(pid, 'key', 'return');
  await dormir(1000);
  await gestosPid(pid, 'key', 'return');
  await dormir(1000);
}

/**
 * Roda um tema: destino de backup fresco, porte isolado com a sonda
 * backuppar, foto em cada etapa pronta registrada no desk.log; nos
 * diálogos nativos, este roteiro fotografa e clica/dirige por gestos.
 * @param {string} bin @param {string} tema
 * @param {{base: string, runtimeDir: string}} iso
 * @param {{runtime: string, destino: string, importada: string}} paths
 * @returns {Promise<string>} caminho do pacote exportado neste tema
 */
async function fotografarTema(bin, tema, iso, paths) {
  rmSync(paths.destino, {recursive: true, force: true});
  mkdirSync(paths.destino, {recursive: true});
  writeFileSync(path.join(paths.runtime, 'mesa-backup.json'),
    `${JSON.stringify({destination: paths.destino}, null, 1)}\n`);
  const pastaImportada = paths.importada;
  rmSync(pastaImportada, {recursive: true, force: true});
  mkdirSync(pastaImportada, {recursive: true});
  const env = ambienteIsolado(iso, {
    SUMMA_NATIVO_CASCA: '1',
    SUMMA_NATIVO_CASCA_DIR: paths.runtime,
    SUMMA_NATIVO_LADO_PROVA: 'backuppar',
    SUMMA_NATIVO_TEMA: tema,
    SUMMA_NATIVO_TUTOR_FAKE: '1',
    SUMMA_NATIVO_FAKE_OPENCODE: FAKE,
    PATH: process.env.PATH || '/usr/bin:/bin:/usr/local/bin',
  });
  delete env.SUMMA_NATIVO_CASCA_CONFIRMAR;
  const filho = lancarAppIsolado(iso, bin, [], {env, stdio: ['ignore', 'pipe', 'pipe']});
  let log = '';
  filho.stdout.on('data', (/** @type {Buffer} */ c) => { log += String(c); });
  filho.stderr.on('data', (/** @type {Buffer} */ c) => { log += String(c); });
  const foto = (/** @type {string} */ etapa) => path.join(SAIDA, `tauri-${tema}-r3-${etapa}.png`);
  try {
    const textoLog = () => {
      const deskLog = path.join(paths.runtime, 'desk.log');
      return (existsSync(deskLog) ? readFileSync(deskLog, 'utf8') : '') + log;
    };
    const esperarNoLog = async (/** @type {string} */ trecho, /** @type {string} */ rotulo, /** @type {number} */ limiteMs = 240000) => {
      const fim = Date.now() + limiteMs;
      while (Date.now() < fim) {
        const texto = textoLog();
        if (texto.includes('sondaBackupPar erro=')) {
          const linha = texto.split('\n').filter((l) => l.includes('sondaBackupPar erro=')).pop() || '';
          throw new Error(`sonda backuppar falhou: ${linha.trim()}`);
        }
        if (texto.includes(trecho)) return texto;
        if (filho.exitCode !== null) break;
        await dormir(400);
      }
      const linhasSonda = textoLog().split('\n')
        .filter((l) => l.includes('sondaBackupPar')).join('\n').slice(-1500);
      throw new Error(`timeout esperando ${rotulo} (${JSON.stringify(trecho)}); sonda:\n${linhasSonda}\nstdout=${log.slice(-500)}`);
    };
    /* Guarda dura: a sonda só clica com a matéria sintética visível; o
       log dela é a prova lida antes de qualquer foto. */
    const textoGuarda = await esperarNoLog('guarda sintetica visivel=', 'guarda de matéria da sonda');
    try {
      exigirMateriaSintetica(textoGuarda, 'guarda sintetica visivel=sim');
    } catch (erroGuarda) {
      const linhasSonda = textoGuarda.split('\n')
        .filter((l) => l.includes('sondaBackupPar') || l.includes('sondaDispatch'))
        .join('\n').slice(-2000);
      throw new Error(`${erroGuarda instanceof Error ? erroGuarda.message : String(erroGuarda)}; linhas da sonda:\n${linhasSonda}`);
    }
    console.log(`[tauri-${tema}] guarda sintética OK (log da sonda)`);
    const pid = filho.pid;
    if (!pid) throw new Error('processo do porte sem pid para as fotos');
    const idsIniciais = new Set((await janelasDoPid(pid).catch(() => [])).map((j) => j.id));
    /**
     * @param {string} etapaSonda @param {string} etapaFoto
     */
    const fotografarEtapa = async (etapaSonda, etapaFoto) => {
      await esperarNoLog(`etapa ${etapaSonda} pronta`, `etapa ${etapaSonda}`);
      await fotoJanelaApp(pid, foto(etapaFoto));
    };
    await fotografarEtapa('painel', 'painel');
    await fotografarEtapa('criado', 'criado');
    await fotografarEtapa('restaurar', 'restaurar');
    await fotografarEtapa('verificado', 'verificar');
    await fotografarEtapa('previa', 'previa');
    if (PARAR_APOS === 'previa') { console.log('[scout] parando após a prévia'); return ''; }
    await esperarNoLog('confirmando restaurar', 'confirmação de restaurar');
    const dialogoConfirmar = await esperarJanelaNova(pid, idsIniciais);
    if (!dialogoConfirmar) throw new Error('diálogo nativo de confirmação não apareceu (30s)');
    console.log(`[tauri-${tema}] diálogo de confirmação: ${JSON.stringify(dialogoConfirmar)}`);
    await fotoJanelaId(pid, dialogoConfirmar.id, foto('confirmar-dialogo'));
    if (PARAR_APOS === 'confirmar') { console.log('[scout] parando no diálogo de confirmação'); return ''; }
    const janelaPrincipal = await janelaDoPid(pid);
    const pontoConfirmar = {
      x: Math.round(janelaPrincipal.x + CONFIRMAR_FRACAO_JANELA.x * janelaPrincipal.w),
      y: Math.round(janelaPrincipal.y + CONFIRMAR_FRACAO_JANELA.y * janelaPrincipal.h),
    };
    console.log(`[tauri-${tema}] clicando confirmar em ${JSON.stringify(pontoConfirmar)}`);
    await gestosPid(pid, 'clickabs', String(pontoConfirmar.x), String(pontoConfirmar.y));
    await fotografarEtapa('aplicado', 'aplicado');
    await fotografarEtapa('compartilhar', 'compartilhar');
    await fotografarEtapa('exportado', 'exportado');
    const pacote = readdirSync(paths.destino).find((n) => n.endsWith('.mesa-materia')) || '';
    console.log(`[tauri-${tema}] pacote exportado: ${pacote}`);
    if (!pacote) throw new Error(`nenhum .mesa-materia no destino ${paths.destino}`);
    await esperarNoLog('importar-clicando', 'pickers de importar');
    await dormir(1500);
    const pickerArquivo = await esperarJanelaNova(pid, idsIniciais, 10000);
    if (pickerArquivo) await fotoJanelaId(pid, pickerArquivo.id, foto('picker-arquivo')).catch(() => null);
    if (PARAR_APOS === 'picker1') { console.log('[scout] parando no picker de arquivo'); return pacote; }
    await dirigirPicker(pid, path.join(paths.destino, pacote));
    const idsDepoisArquivo = new Set((await janelasDoPid(pid).catch(() => [])).map((j) => j.id));
    const pickerPasta = await esperarJanelaNova(pid, idsDepoisArquivo, 10000);
    if (pickerPasta) await fotoJanelaId(pid, pickerPasta.id, foto('picker-pasta')).catch(() => null);
    await dirigirPicker(pid, pastaImportada);
    await fotografarEtapa('importar-previa', 'importar-previa');
    await fotografarEtapa('importado', 'importado');
    return pacote;
  } finally {
    await derrubarFilho(/** @type {import('node:child_process').ChildProcessWithoutNullStreams} */ (filho));
  }
}

async function principal() {
  const binOrigem = path.join(BUNDLE_APP, 'Contents/MacOS/summa-nativo-tauri');
  if (!existsSync(binOrigem)) {
    throw new Error(`bundle do porte ausente: ${binOrigem} esperado; recebido: sem o binário — build via scripts/build-macos-assinado.sh direto antes da captura`);
  }
  const iso = criarBaseIsolada('r3par');
  const areaDestino = criarDiretorioTemporario('summa-r3par-destino-');
  const paths = {...semear(iso, areaDestino), importada: path.join(areaDestino, 'importada-sintetica')};
  /* Guarda de semente antes do spawn: o config isolado é o sintético. */
  conferirSementeSintetica(paths.runtime, NOME_CURSO);
  const app = path.join(iso.base, 'bundle-meu.app');
  cpSync(BUNDLE_APP, app, {recursive: true});
  const bin = path.join(app, 'Contents/MacOS/summa-nativo-tauri');
  console.log(`[isolamento] base=${iso.base} casca=${paths.runtime} destino=${paths.destino} (temporários, apagados no fim)`);
  mkdirSync(SAIDA, {recursive: true});
  try {
    for (const tema of TEMAS) {
      const pacote = await fotografarTema(bin, tema, iso, paths);
      console.log(`[tauri-${tema}] pacote: ${pacote}`);
    }
  } finally {
    rmSync(iso.base, {recursive: true, force: true});
    apagarDiretorioTemporario(areaDestino);
    console.log('[isolamento] base, cópia do bundle e área de destino apagadas');
  }
}

principal().catch((erro) => {
  console.error(`ERRO provar-tauri-r3par: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exit(1);
});
