// @ts-check
/* Fatia notificacoes-instalador-win: o atalho que os instaladores Windows
   (NSIS/MSI) registram tem de carregar o AppUserModelID da fiel 1.5.3
   (WINDOWS_APP_ID em windows-shortcut.cjs:9), não o bundle identifier do
   porte — sem mudar o identifier (dados/updater). A prova viva roda no
   runner Windows (scripts/prova-instalador-windows.mjs); esta guarda
   reprova regressão de configuração/script em qualquer SO. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const RAIZ_TAURI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ_REPO = path.resolve(RAIZ_TAURI, '..', '..');
const SRC_TAURI = path.join(RAIZ_TAURI, 'src-tauri');
const AUMID_FIEL = 'br.com.fariadev.mesa-de-estudos';

const ler = (relativo) => fs.readFileSync(path.join(RAIZ_TAURI, relativo), 'utf8');
const lerSrc = (relativo) => fs.readFileSync(path.join(SRC_TAURI, relativo), 'utf8');
const lerConfig = () => JSON.parse(lerSrc('tauri.conf.json'));

test('identifier do bundle intacto; hook NSIS, fragmento WiX e recurso apontam para arquivos reais', () => {
  const config = lerConfig();
  assert.equal(config.identifier, 'dev.fariaexperiments.summa-nativo-tauri',
    `identifier recebido: ${JSON.stringify(config.identifier)}; esperado o mesmo de sempre`);
  const hooks = config.bundle?.windows?.nsis?.installerHooks;
  assert.ok(hooks && fs.existsSync(path.join(SRC_TAURI, hooks)),
    `bundle.windows.nsis.installerHooks recebido: ${JSON.stringify(hooks)}; esperado caminho existente em src-tauri`);
  const fragmento = config.bundle?.windows?.wix?.fragmentPaths?.[0];
  assert.ok(fragmento && fs.existsSync(path.join(SRC_TAURI, fragmento)),
    `bundle.windows.wix.fragmentPaths recebido: ${JSON.stringify(config.bundle?.windows?.wix?.fragmentPaths)}; esperado caminho existente em src-tauri`);
  assert.ok((config.bundle?.resources || []).includes('resources/definir-aumid-atalho.ps1'),
    `bundle.resources recebido: ${JSON.stringify(config.bundle?.resources)}; esperado incluir resources/definir-aumid-atalho.ps1`);
});

test('script do recurso grava o AUMID fiel via System.AppUserModel.ID', () => {
  const script = lerSrc('resources/definir-aumid-atalho.ps1');
  assert.ok(script.includes(`'${AUMID_FIEL}'`),
    'definir-aumid-atalho.ps1 tem de gravar o WINDOWS_APP_ID da fiel');
  assert.ok(script.includes('9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3'),
    'definir-aumid-atalho.ps1 tem de usar a chave System.AppUserModel.ID (fmtid 9F4C2855)');
});

test('hook NSIS e fragmento WiX chamam o script do recurso após criar os atalhos', () => {
  const config = lerConfig();
  const hooks = lerSrc(config.bundle.windows.nsis.installerHooks);
  assert.ok(hooks.includes('NSIS_HOOK_POSTINSTALL') && hooks.includes('definir-aumid-atalho.ps1'),
    'instalador-hooks.nsh tem de rodar definir-aumid-atalho.ps1 no NSIS_HOOK_POSTINSTALL');
  const fragmento = lerSrc(config.bundle.windows.wix.fragmentPaths[0]);
  assert.ok(fragmento.includes('DefinirAumidAtalhoSumma') && fragmento.includes('definir-aumid-atalho.ps1'),
    'atalho-aumid.wxs tem de agendar a CustomAction que roda definir-aumid-atalho.ps1');
});

test('prova do CI compara com o mesmo AUMID fiel e o workflow roda o passo no Windows', async () => {
  const {AUMID_FIEL: aumidDaProva} = await import('../scripts/prova-instalador-windows.mjs');
  assert.equal(aumidDaProva, AUMID_FIEL,
    `AUMID_FIEL da prova recebido: ${JSON.stringify(aumidDaProva)}; esperado ${AUMID_FIEL}`);
  const workflow = fs.readFileSync(
    path.join(RAIZ_REPO, '.github/workflows/summa-nativo-tauri-builds.yml'), 'utf8');
  assert.ok(workflow.includes('Prova instalador Windows (atalho/AUMID + notificação)'),
    'o workflow tem de ter o passo permanente de prova do instalador');
  assert.ok(workflow.includes('scripts/prova-instalador-windows.mjs'),
    'o passo de prova do instalador tem de rodar scripts/prova-instalador-windows.mjs');
});
