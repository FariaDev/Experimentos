import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {
  ambienteIsolado, argumentosElectronIsolados, conferirSementeSintetica,
  criarBaseIsolada, lancarAppIsolado,
} from '../../../summa-nativo/tauri/scripts/isolamento-captura.mjs';

const [lado, tema, binario, base, modo] = process.argv.slice(2);
if (process.platform !== 'win32' || !['fiel', 'porte'].includes(lado)
  || !['claro', 'escuro'].includes(tema) || !path.isAbsolute(binario ?? '')
  || !path.isAbsolute(base ?? '') || !['novo', 'reabrir'].includes(modo)) {
  throw new Error('Uso: node lancar.mjs <fiel|porte> <claro|escuro> <exe absoluto> <base absoluta isolada> <novo|reabrir>');
}
const iso = criarBaseIsolada(`r4-10-${lado}-${tema}`, base);
const runtime = iso.runtimeDir;
const marcador = 'Curso sintético R4-10';
const courseId = 'curso-r4-10';
const curso = path.join(runtime, courseId);
const bounds = {x: 80, y: 80, width: 1100, height: 700};
const estado = {
  courseId, activeCourseId: courseId, bounds, theme: tema === 'escuro' ? 'dark' : 'light',
  uiLanguage: 'pt-BR', releaseNotesSeen: '1.5.3', passivityNotice: true, chatWidth: 390,
};
if (modo === 'novo') {
  const gravar = (nome, dados) => writeFileSync(path.join(runtime, `${nome}.json`), JSON.stringify(dados), {flag: 'wx'});
  mkdirSync(curso);
  gravar('config', {
    vaultPath: runtime, runtimePath: runtime, opencodePath: '',
    courses: [{id: courseId, name: marcador, path: curso, color: '#4a4a4a'}],
  });
  gravar('desk', estado);
  gravar('estado', estado);
  gravar('janela-limites', bounds);
}
conferirSementeSintetica(runtime, marcador);
const ambienteBase = Object.fromEntries(Object.entries(process.env).filter(
  ([nome]) => !/^(LEARNING_DESK_|SUMMA_|WEBVIEW2_|DESK_TEST$)/i.test(nome),
));
const env = ambienteIsolado(iso, {
  LEARNING_DESK_RUNTIME: runtime,
  LEARNING_DESK_OPENCODE: '',
  LEARNING_DESK_OPENCODE_SHELL: '',
  LEARNING_DESK_LOCALE: 'pt-BR',
  SUMMA_NO_REDIRECT: '1',
  SUMMA_NATIVO_CASCA: '1',
  SUMMA_NATIVO_TUTOR_FAKE: '0',
  WEBVIEW2_USER_DATA_FOLDER: iso.userDataDir,
  WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9374',
}, {ambienteBase});
const args = lado === 'fiel' ? [
  ...argumentosElectronIsolados(iso), '--remote-debugging-port=9373',
  '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',
  '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion',
] : [];
const filho = lancarAppIsolado(iso, binario, args, {
  cwd: path.dirname(binario), env, stdio: 'inherit', exigirUserDataDir: lado === 'fiel',
});
console.log(JSON.stringify({pid: filho.pid, lado, tema, runtime, marcador}));
filho.on('error', (erro) => { console.error(erro); process.exitCode = 1; });
filho.on('exit', (codigo) => { process.exitCode = codigo ?? 1; });
