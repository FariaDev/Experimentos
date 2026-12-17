// @ts-check
/* Comparadores multi-dump (phonepar, sonda de fonte e acessmac) no
   contrato do estado travado: cada par tem metadado
   {estado, hashDeclarado, hashFiel, hashPorte, valido}; hash divergente
   falha nomeando os dois hashes sem gerar saída; par válido passa e o
   relatório imprime o hash. Fixtures mínimas em pasta temporária, sem app. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SCRIPTS = path.join(RAIZ, 'scripts');
const HASH = 'a'.repeat(64);
const HASH_RUIM = 'b'.repeat(64);

function comBase(usar) {
  const base = mkdtempSync(path.join(tmpdir(), 'comparador-multidump-'));
  try {
    return usar(base);
  } finally {
    rmSync(base, {recursive: true, force: true});
  }
}

function gravarJson(caminho, valor) {
  mkdirSync(path.dirname(caminho), {recursive: true});
  writeFileSync(caminho, `${JSON.stringify(valor, null, 2)}\n`);
}

function gravarMetadado(caminho, {estado = 'mesa-limpa', hashDeclarado = HASH, hashFiel = HASH, hashPorte = HASH, valido = true} = {}) {
  gravarJson(caminho, {estado, hashDeclarado, hashFiel, hashPorte, valido});
}

function rodar(script, args) {
  const r = spawnSync(process.execPath, [path.join(SCRIPTS, script), ...args], {encoding: 'utf8'});
  return {status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? ''};
}

function despejoPhone() {
  return {
    locale: 'pt-BR',
    linhas: [{caminho: 'body', tag: 'div', texto: 'ok', attrs: {id: 'phone-pop'}, rect: [0, 0, 10, 10], estilo: {}}],
  };
}

function prepararPhone(dir, {hashPorteClaroPopover = HASH, validoClaroPopover = true} = {}) {
  for (const tema of ['claro', 'escuro']) {
    for (const estado of ['popover', 'pagina']) {
      gravarJson(path.join(dir, `fiel-${tema}-${estado}.json`), despejoPhone());
      gravarJson(path.join(dir, `porte-${tema}-${estado}.json`), despejoPhone());
      const chave = `${tema}-${estado}`;
      const ruim = chave === 'claro-popover';
      gravarMetadado(path.join(dir, `estado-${chave}.json`), ruim
        ? {hashPorte: hashPorteClaroPopover, valido: validoClaroPopover}
        : {});
    }
  }
}

function medicaoFonte() {
  const computados = {display: 'inline'};
  const caixa = [0, 0, 10, 10];
  return {
    locale: 'pt-BR', texto: 'Ou digite no navegador do celular:',
    fontes: {
      status: 'loaded', consulta: '400 11px "IBM Plex Sans"', check: true,
      efetiva: {family: 'IBM Plex Sans', weight: '400', style: 'normal', status: 'loaded', src: 'url(a)'},
      facesPlexSans: [{family: 'IBM Plex Sans', weight: '400', style: 'normal', status: 'loaded', src: 'url(a)'}],
    },
    span: {computados, caixa, caixaArredondada: caixa, rects: [caixa], rectsArredondados: [caixa]},
    pai: {computados, caixa, caixaArredondada: caixa},
  };
}

function prepararSonda(dir, {hashPorteEscuro = HASH, validoEscuro = true} = {}) {
  for (const tema of ['claro', 'escuro']) {
    gravarJson(path.join(dir, `fiel-${tema}.json`), medicaoFonte());
    gravarJson(path.join(dir, `porte-${tema}.json`), medicaoFonte());
    gravarMetadado(path.join(dir, `estado-${tema}.json`), tema === 'escuro'
      ? {hashPorte: hashPorteEscuro, valido: validoEscuro}
      : {});
  }
}

function abasAcess() {
  const axTabs = Array.from({length: 34}, () => ({papel: 'AXButton', domId: 'x', titulo: '', descricao: ''}));
  const focosDom = Array.from({length: 34}, () => ({tag: 'button', id: 'x'}));
  return {axTabs, focosDom};
}

function prepararAcess(base) {
  const dirFiel = path.join(base, 'fiel-claro');
  const dirPorte = path.join(base, 'porte-claro');
  for (const dir of [dirFiel, dirPorte]) {
    gravarJson(path.join(dir, 'resumo.json'), {popups: []});
    gravarJson(path.join(dir, 'tabs-principal.json'), abasAcess());
    gravarJson(path.join(dir, 'tabs-modal.json'), abasAcess());
  }
  return {dirFiel, dirPorte};
}

test('comparar-phonepar: par válido passa e os relatórios imprimem o hash', () => {
  comBase((base) => {
    prepararPhone(base);
    const r = rodar('comparar-phonepar.mjs', [base]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes(`hashEstado=${HASH}`));
    for (const tema of ['claro', 'escuro']) {
      for (const estado of ['popover', 'pagina']) {
        const relatorio = readFileSync(path.join(base, `${tema}-${estado}-estrutural.txt`), 'utf8');
        assert.match(relatorio, /^estado: mesa-limpa$/m);
        assert.ok(relatorio.includes(`hashEstado: ${HASH}`), `${tema}-${estado} imprime hashEstado`);
        assert.ok(relatorio.includes(`hashFiel: ${HASH}`));
        assert.ok(relatorio.includes(`hashPorte: ${HASH}`));
      }
    }
    const resumo = JSON.parse(readFileSync(path.join(base, 'resumo.json'), 'utf8'));
    assert.equal(resumo.pares.length, 4);
    assert.equal(resumo.pares[0].estadoTravado.hashEstado, HASH);
  });
});

test('comparar-phonepar: hash diferente FALHA nomeando os dois hashes sem gerar saída', () => {
  comBase((base) => {
    prepararPhone(base, {hashPorteClaroPopover: HASH_RUIM, validoClaroPopover: false});
    const r = rodar('comparar-phonepar.mjs', [base]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /ERRO_ESTADO_TRAVADO/);
    assert.ok(r.stderr.includes(HASH), 'stderr nomeia o hash declarado');
    assert.ok(r.stderr.includes(HASH_RUIM), 'stderr nomeia o hash divergente');
    assert.equal(r.stdout, '');
    for (const nome of [
      'resumo.json', 'claro-popover-estrutural.txt', 'claro-pagina-estrutural.txt',
      'escuro-popover-estrutural.txt', 'escuro-pagina-estrutural.txt',
    ]) {
      assert.equal(existsSync(path.join(base, nome)), false, `${nome} não pode ser gerado`);
    }
  });
});

test('comparar-phone-sonda-fonte: par válido passa e a comparação imprime o hash', () => {
  comBase((base) => {
    prepararSonda(base);
    const r = rodar('comparar-phone-sonda-fonte.mjs', [base]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes(`hashEstado: ${HASH}`));
    const texto = readFileSync(path.join(base, 'comparacao.txt'), 'utf8');
    assert.ok(texto.includes(`hashEstado: ${HASH}`), 'comparação imprime o hash do estado');
    assert.ok(texto.includes('== claro =='));
    assert.ok(texto.includes('== escuro =='));
  });
});

test('comparar-phone-sonda-fonte: hash diferente FALHA nomeando os dois hashes sem gerar saída', () => {
  comBase((base) => {
    prepararSonda(base, {hashPorteEscuro: HASH_RUIM, validoEscuro: false});
    const r = rodar('comparar-phone-sonda-fonte.mjs', [base]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /ERRO_ESTADO_TRAVADO/);
    assert.ok(r.stderr.includes(HASH), 'stderr nomeia o hash declarado');
    assert.ok(r.stderr.includes(HASH_RUIM), 'stderr nomeia o hash divergente');
    assert.equal(r.stdout, '');
    assert.equal(existsSync(path.join(base, 'comparacao.txt')), false);
  });
});

test('comparar-acessmac: par válido passa e imprime o hash', () => {
  comBase((base) => {
    const {dirFiel, dirPorte} = prepararAcess(base);
    const estado = path.join(base, 'estado-claro.json');
    gravarMetadado(estado);
    const r = rodar('comparar-acessmac.mjs', [dirFiel, dirPorte, '--estado', estado]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes(`hashEstado: ${HASH}`), 'relatório imprime o hash do estado');
    assert.ok(r.stdout.includes(`hashFiel: ${HASH}`));
    assert.ok(r.stdout.includes(`hashPorte: ${HASH}`));
    assert.match(r.stdout, /RESULTADO: DOM\/ARIA equivalente/);
  });
});

test('comparar-acessmac: hash diferente FALHA nomeando os dois hashes sem gerar saída', () => {
  comBase((base) => {
    const {dirFiel, dirPorte} = prepararAcess(base);
    const estado = path.join(base, 'estado-claro.json');
    gravarMetadado(estado, {hashPorte: HASH_RUIM, valido: false});
    const antes = [readdirSync(dirFiel).sort(), readdirSync(dirPorte).sort()];
    const r = rodar('comparar-acessmac.mjs', [dirFiel, dirPorte, '--estado', estado]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /ERRO_ESTADO_TRAVADO/);
    assert.ok(r.stderr.includes(HASH), 'stderr nomeia o hash declarado');
    assert.ok(r.stderr.includes(HASH_RUIM), 'stderr nomeia o hash divergente');
    assert.equal(r.stdout, '');
    assert.deepEqual([readdirSync(dirFiel).sort(), readdirSync(dirPorte).sort()], antes);
  });
});

test('comparar-acessmac: sem metadado recusa nomeando o formato esperado', () => {
  comBase((base) => {
    const {dirFiel, dirPorte} = prepararAcess(base);
    const r = rodar('comparar-acessmac.mjs', [dirFiel, dirPorte]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /ERRO_ESTADO_TRAVADO/);
    assert.match(r.stderr, /hashDeclarado/);
    assert.equal(r.stdout, '');
  });
});
