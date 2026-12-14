// @ts-check
/** Capturas B.9 no lado 1.5.3 (cópia isolada em casca-b9-prova/Summa153.app,
 *  ditto de /tmp/summa-nativo-base/Summa.app). Uso: node scripts/capturar-153-b9.mjs <claro|escuro> <cenario>
 * Cenários:
 * - novidades: curso aberto com releaseNotesSeen antigo → modal de novidades.
 * - menu: janela aberta; o script só fotografa (o menu é aberto por gestos
 *   reais de fora, pelo orquestrador da prova — ver RESULTADO-B9).
 * - janela: janela aberta com bounds guardados fora da fase (geometria).
 * - drop: curso aberto com leitor pronto para receber o PDF solto.
 *
 * Ambiente de prova (runtime isolado): config.json do curso sintético,
 * sessão nativa criada pelo próprio 1.5.3, desk.json com o tema semeado. */
import {spawn, execFile} from 'node:child_process';
import {existsSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {lancarAppIsolado, ambienteIsolado, argumentosElectronIsolados, criarBaseIsolada, exigirMateriaSintetica, conferirSementeSintetica} from './isolamento-captura.mjs';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_PORT = path.dirname(RAIZ);
const CASA = process.env.HOME || '';
const BASE = path.join(CASA, 'Library/Caches/summa-nativo/casca-b9-prova');
const APP = path.join(CASA, 'Library/Caches/summa-nativo/casca-b9-prova/Summa153.app');
const BINARIO = path.join(APP, 'Contents/MacOS/Electron');
const FAKE = process.env.SUMMA_NATIVO_FAKE_OPENCODE || path.join(RAIZ_PORT, 'testes-fakes', 'fake-opencode.mjs');

const tema = process.argv[2] === 'escuro' ? 'escuro' : 'claro';
const cenario = process.argv[3] || 'novidades';
if (!existsSync(BINARIO)) throw new Error(`cópia isolada 1.5.3 ausente: ${BINARIO} (ditto de /tmp/summa-nativo-base/Summa.app)`);
if (!existsSync(FAKE)) throw new Error(`fake OpenCode ausente: ${FAKE}`);

const RUNTIME = path.join(BASE, `runtime153-b9-${tema}-${cenario}`);
const iso = criarBaseIsolada('capturar-153-b9');
const HOME_ISO = path.join(BASE, `home153-b9-${tema}-${cenario}`);
const TMP_ISO = path.join(BASE, `tmp153-b9-${tema}-${cenario}`);
for (const dir of [RUNTIME, HOME_ISO, TMP_ISO]) {
  rmSync(dir, {recursive: true, force: true});
  mkdirSync(dir, {recursive: true});
}
const cursoId = 'curso-b9';
const cursoPasta = path.join(RUNTIME, 'curso-b9');
mkdirSync(cursoPasta, {recursive: true});

/** PDF mínimo válido de 1 página. */
function pdfMinimo() {
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length 44 >>\nstream\nBT /F1 24 Tf 72 720 Td (B9) Tj ET\nendstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const desloc = [];
  objetos.forEach((corpo, i) => {
    desloc.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${corpo}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const d of desloc) pdf += `${String(d).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}

const pdf = path.join(cursoPasta, 'sintetico-b9.pdf');
writeFileSync(pdf, pdfMinimo());
const solto = path.join(BASE, 'soltado-b9.pdf');
writeFileSync(solto, pdfMinimo());
writeFileSync(path.join(RUNTIME, 'config.json'), `${JSON.stringify({
  vaultPath: RUNTIME,
  courses: [{
    id: cursoId, name: 'Estudo (B.9)', path: cursoPasta, folder: cursoPasta, workspaceId: cursoId,
    live: {structure: [{id: 'leitura-1', label: 'Enunciado', type: 'pdf'}]},
  }],
  desk: {panels: {[cursoId]: [{label: 'Enunciado', document: 'sintetico-b9.pdf', page: 1}]}},
}, null, 2)}\n`);

const conversations = createRequire(path.join(APP, 'Contents/Resources/app/package.json'))('./src/agents/conversations.cjs');
const sessao = conversations.createNativeConversation({runtime: RUNTIME, courseId: cursoId, engine: 'opencode'});
const deskSeed = {
  courseId: cursoId, session: sessao,
  courseStates: {[cursoId]: {session: sessao, sessions: [{path: sessao}]}},
  theme: tema === 'escuro' ? 'dark' : 'light',
  uiLanguage: 'pt-BR',
  pdfs: [{path: pdf, page: 1}],
  // novidades: quem atualiza de uma versão anterior vê todas as notas.
  releaseNotesSeen: cenario === 'novidades' ? '1.4.0' : '1.5.3',
  ...(cenario === 'janela' ? {bounds: {x: 240, y: 120, width: 1300, height: 860}} : {}),
};
writeFileSync(path.join(RUNTIME, 'desk.json'), `${JSON.stringify(deskSeed, null, 2)}\n`);

/** @param {number} pid @returns {Promise<string>} */
function idDaJanela(pid) {
  return new Promise((resolve, reject) => {
    execFile('swift', [path.join(RAIZ, 'janela.swift'), String(pid)], (erro, saida) => {
      if (erro) return reject(erro);
      const wid = String(saida).trim().split(/\s+/)[0];
      if (!wid) return reject(new Error(`janela.swift não achou janela do pid ${pid}`));
      resolve(wid);
    });
  });
}

/**
 * @param {number} pid @param {string} destinoPng @returns {Promise<void>}
 */
function capturarJanela(pid, destinoPng) {
  return idDaJanela(pid).then((wid) => new Promise((resolve, reject) => {
    execFile('screencapture', ['-x', '-o', '-l', wid, destinoPng], (erro) => (erro ? reject(erro) : resolve()));
  }));
}

const porta = 19400 + Math.floor(Math.random() * 400);
const env = ambienteIsolado(iso, {
  LEARNING_DESK_RUNTIME: RUNTIME,
  LEARNING_DESK_OPENCODE: FAKE,
  LEARNING_DESK_OPENCODE_BASE: 'http://127.0.0.1:9',
  FAKE_OPENCODE_LOG: path.join(BASE, `fake153-b9-${tema}-${cenario}.log`),
});
delete env.ELECTRON_RUN_AS_NODE;

conferirSementeSintetica(RUNTIME, 'Estudo (B.9)');
const filho = lancarAppIsolado(iso, BINARIO, [
  `--remote-debugging-port=${porta}`,
  ...argumentosElectronIsolados(iso),
  '.',
], {cwd: path.join(APP, 'Contents/Resources/app'), env, stdio: ['ignore', 'pipe', 'pipe']});
const linhas = [];
filho.stdout.on('data', (d) => linhas.push(String(d)));
filho.stderr.on('data', (d) => linhas.push(String(d)));
const matar = () => { try { filho.kill('SIGKILL'); } catch { /* já morreu */ } };
process.on('exit', matar);

/** @param {number} ms @returns {Promise<void>} */
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function esperarJanela() {
  const limite = Date.now() + 60000;
  for (;;) {
    try {
      const wid = await idDaJanela(filho.pid);
      return wid;
    } catch {
      if (Date.now() > limite) throw new Error(`janela da 1.5.3 nunca apareceu (${cenario})`);
      await dormir(500);
    }
  }
}

const wid = await esperarJanela();
await dormir(6000);
await capturarJanela(filho.pid, path.join(BASE, `153-b9-${tema}-${cenario}.png`));
console.log(`foto(153): ${path.join(BASE, `153-b9-${tema}-${cenario}.png`)} janela=${wid}`);
console.log(linhas.join('').slice(-2000));
if (cenario === 'menu') {
  // Fica aberto para a fotografia do menu por gestos reais de fora.
  escreverSinal(path.join(BASE, 'menu-pronto-153.txt'), String(filho.pid));
  await dormir(120000);
} else if (cenario === 'drop') {
  escreverSinal(path.join(BASE, 'drop-pronto-153.txt'), String(filho.pid));
  await dormir(120000);
}
filho.kill('SIGKILL');
process.exit(0);

/** @param {string} destino @param {string} conteudo */
function escreverSinal(destino, conteudo) {
  writeFileSync(destino, conteudo);
}
