// @ts-check
/* Frente de seleção/Citar/⌘⇧N/Salvar/reabrir (B.11 seleção e tinta):
   seed travado sem B.7 (mesa-limpa + PDF outline + pdf-notes vazio), tema e
   instante coerentes, os sete tempos/fotos do par nos dois temas (28) e os
   validadores de cada estado usados pelos roteiros b11sel. Não abre app. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

import {gerarPdfComOutline} from '../scripts/gerar-pdf-outline-b11f15.mjs';
import {INSTANTE_CONGELADO_MS, conferirEstadoTravado, montarEstadoTravado} from '../scripts/semente-estado-travado.mjs';

const RAIZ_TAURI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SCRIPTS = path.join(RAIZ_TAURI, 'scripts');
const INSTANTE = INSTANTE_CONGELADO_MS;
const OBSERVACAO = 'rever o teorema desta pagina';
const ORIGEM = '(livro-outline.pdf, p. 1)';
const CARTAO = `Observação p. 1 livro-outline.pdf Capitulo 1 Fundamentos - pagina fisica 1 ${OBSERVACAO} Editar Remover`;

let apoio = null;
async function carregarApoio() {
  apoio ??= await import('../scripts/par-telas/selecao-apoio.mjs');
  return apoio;
}

function comBase(usar) {
  const base = mkdtempSync(path.join(tmpdir(), 'selecao-recaptura-'));
  try {
    return usar(base);
  } finally {
    rmSync(base, {recursive: true, force: true});
  }
}

function montarSelecao(m, {base, lado, tema = 'claro', instanteMs = INSTANTE}) {
  const raiz = path.join(base, lado);
  const pdfPath = m.caminhoPdfSelecao({lado, raiz});
  mkdirSync(path.dirname(pdfPath), {recursive: true});
  writeFileSync(pdfPath, gerarPdfComOutline());
  const opcoes = m.opcoesEstadoSelecao({lado, raiz, tema, instanteMs, opencodePath: '/sintetico/fake-opencode.mjs'});
  const montado = montarEstadoTravado('mesa-limpa', opcoes);
  return {...montado, opcoes, pdfPath};
}

function arquivoJson(raiz, rel) {
  return JSON.parse(readFileSync(path.join(raiz, ...rel.split('/')), 'utf8'));
}

function gravarJson(raiz, rel, valor) {
  writeFileSync(path.join(raiz, ...rel.split('/')), `${JSON.stringify(valor, null, 2)}\n`);
}

test('seed: mesa-limpa sem B.7 dá o mesmo hash nos dois lados, valida e muda com o instante', async () => {
  const m = await carregarApoio();
  comBase((base) => {
    for (const tema of ['claro', 'escuro']) {
      const fiel = montarSelecao(m, {base: path.join(base, `f-${tema}`), lado: 'fiel', tema});
      const porte = montarSelecao(m, {base: path.join(base, `p-${tema}`), lado: 'porte', tema});
      assert.match(fiel.hash, /^[0-9a-f]{64}$/, 'hash sha256 do seed');
      assert.equal(fiel.hash, porte.hash, `${tema}: hash fiel x porte`);
      for (const lado of [fiel, porte]) {
        const conferido = conferirEstadoTravado({nome: 'mesa-limpa', lado: lado.lado, raiz: lado.raiz, hashDeclarado: lado.hash});
        assert.equal(conferido.ok, true, `${lado.lado}: confere (${conferido.divergencias.join('; ')})`);
        const info = m.validarEstadoSelecao({
          lado: lado.lado, raiz: lado.raiz, tema, instanteMs: INSTANTE, pdfText: gerarPdfComOutline().toString('latin1'),
        });
        assert.equal(info.revisoesVencendo, 0, `${lado.lado}: nenhuma revisão vencendo (sem "Caderno 1")`);
        assert.equal(info.tarefas, 1, `${lado.lado}: uma tarefa marcada sem texto (sem "Plano · agora")`);
      }
      const rawFiel = arquivoJson(fiel.raiz, 'desk.json');
      const rawPorte = arquivoJson(porte.raiz, 'estado.json');
      assert.equal(rawFiel.theme, tema === 'escuro' ? 'dark' : 'light');
      assert.equal(rawPorte.theme, tema === 'escuro' ? 'dark' : 'light');
      assert.deepEqual(rawFiel.bounds, m.LIMITES_SELECAO);
      assert.deepEqual(arquivoJson(porte.raiz, 'janela-limites.json'), m.LIMITES_SELECAO);
    }
    const a = montarSelecao(m, {base: path.join(base, 'inst-a'), lado: 'fiel'});
    const b = montarSelecao(m, {base: path.join(base, 'inst-b'), lado: 'fiel', instanteMs: INSTANTE + 24 * 60 * 60 * 1000});
    assert.notEqual(a.hash, b.hash, 'instante diferente muda o seed');
  });
});

test('seed: semente com Plano · agora/Caderno 1/Simulado B.7, tema ou instante errado é recusada', async () => {
  const m = await carregarApoio();
  const pdfText = gerarPdfComOutline().toString('latin1');
  const casos = [
    ['tarefa não marcada com texto (Plano · agora)', (raiz) => {
      const desk = arquivoJson(raiz, 'desk.json');
      desk.studyPlan.tasks[0] = {id: 't-1', text: 'Revisar limites', done: false, pdf: '', page: 0};
      gravarJson(raiz, 'desk.json', desk);
    }, /Plano · agora/],
    ['prova Simulado B.7', (raiz) => {
      const desk = arquivoJson(raiz, 'desk.json');
      desk.studyPlan.exams.push({id: 'prova-b7-1', date: '2026-12-17', name: 'Simulado sintético B.7'});
      gravarJson(raiz, 'desk.json', desk);
    }, /Simulado/],
    ['revisão vencendo hoje (Caderno 1)', (raiz) => {
      const agenda = arquivoJson(raiz, 'review-schedule.json');
      agenda.courses['curso-b1'].items[0].due = 20801;
      gravarJson(raiz, 'review-schedule.json', agenda);
    }, /vencendo|Caderno 1/],
    ['sessão com instante real', (raiz) => {
      const desk = arquivoJson(raiz, 'desk.json');
      const conv = JSON.parse(readFileSync(desk.session, 'utf8'));
      conv.started = INSTANTE + 5000;
      writeFileSync(desk.session, `${JSON.stringify(conv, null, 2)}\n`);
    }, /started/],
    ['tema trocado', () => {}, /theme/],
  ];
  for (const [nome, mutar, esperado] of casos) {
    comBase((base) => {
      const montado = montarSelecao(m, {base, lado: 'fiel', tema: nome === 'tema trocado' ? 'claro' : 'claro'});
      mutar(montado.raiz);
      const temaValidado = nome === 'tema trocado' ? 'escuro' : 'claro';
      assert.throws(
        () => m.validarEstadoSelecao({lado: 'fiel', raiz: montado.raiz, tema: temaValidado, instanteMs: INSTANTE, pdfText}),
        (erro) => {
          assert.match(erro.message, /recebido/);
          assert.match(erro.message, /esperado/);
          assert.match(erro.message, esperado);
          return true;
        },
        nome,
      );
    });
  }
});

test('validadores: os sete estados passam nas formas fiel e porte e recusam despejo vazio/errado', async () => {
  const m = await carregarApoio();
  const rect = {x: 300, y: 200, w: 120, h: 30};
  const antesFiel = {
    canvas: true, zoom: '100%', linha: {x: 150, y: 90, w: 300, h: 20}, selecao: '', botao: null,
    dialogoAberto: false, planoAgora: '', cadernoTemItens: false, cadernoContagem: '0', simuladoNoPlano: false,
  };
  const antesPorte = {innerW: 1191, innerH: 763, linha: {x: 150, y: 90, w: 300, h: 20}, enviar: rect, zoom: '100%'};
  const selecao = {botao: {x: 320, y: 120, w: 48, h: 24}, selecao: 'Capitulo 1 Fundamentos - pagina fisica 1', draft: ''};
  const citar = {draft: '> Capitulo 1 Fundamentos - pagina fisica 1\n>\n> (livro-outline.pdf, p. 1)\n\n', enviar: rect, bolhas: []};
  const enviadoFiel = {bolhas: ['Capitulo 1 Fundamentos - pagina fisica 1 (livro-outline.pdf, p. 1)']};
  const enviadoPorte = {bolha: '> Capitulo 1 Fundamentos - pagina fisica 1 > (livro-outline.pdf, p. 1)'};
  const dialogoFiel = {
    dialogoAberto: true, dialogoQuote: 'Capitulo 1 Fundamentos - pagina fisica 1',
    notaRect: rect, salvarRect: {x: 520, y: 320, w: 90, h: 30}, usarRect: null, itens: [],
  };
  const dialogoPorte = {
    quote: 'Capitulo 1 Fundamentos - pagina fisica 1', nota: rect, salvar: {x: 520, y: 320, w: 90, h: 30}, usar: null, itens: [],
  };
  const salva = {itens: [CARTAO]};
  const reaberta = {dialogoAberto: true, itens: [CARTAO]};

  const passar = [
    ['antes fiel', m.validarSelecaoAntes, antesFiel],
    ['antes porte', m.validarSelecaoAntes, antesPorte],
    ['selecao', m.validarSelecao, selecao],
    ['citar', m.validarCitar, citar],
    ['enviado fiel', m.validarEnviado, enviadoFiel],
    ['enviado porte', m.validarEnviado, enviadoPorte],
    ['dialogo fiel', m.validarDialogoNotas, dialogoFiel],
    ['dialogo porte', m.validarDialogoNotas, dialogoPorte],
    ['salva fiel', m.validarTintaSalva, salva],
    ['salva porte', m.validarTintaSalva, {itens: [CARTAO]}],
    ['reaberta fiel', m.validarTintaReaberta, reaberta],
    ['reaberta porte', m.validarTintaReaberta, {itens: [CARTAO]}],
  ];
  for (const [nome, validar, estado] of passar) {
    assert.doesNotThrow(() => validar(estado, {lado: 'fiel', tema: 'claro'}), nome);
  }

  const recusar = [
    ['antes sem linha', m.validarSelecaoAntes, {}, /linha/],
    ['antes com Plano · agora', m.validarSelecaoAntes, {...antesFiel, planoAgora: '· agora: Revisar limites'}, /Plano · agora/],
    ['antes com Caderno 1', m.validarSelecaoAntes, {...antesFiel, cadernoTemItens: true, cadernoContagem: '1'}, /Caderno 1/],
    ['antes com Simulado', m.validarSelecaoAntes, {...antesFiel, simuladoNoPlano: true}, /Simulado/],
    ['seleção sem botão', m.validarSelecao, {...selecao, botao: null}, /Citar/],
    ['seleção sem Fundamentos', m.validarSelecao, {...selecao, selecao: 'outro trecho'}, /Fundamentos/],
    ['citar sem origem', m.validarCitar, {...citar, draft: '> Capitulo 1 Fundamentos\n\n'}, /livro-outline\.pdf/],
    ['citar sem bloco >', m.validarCitar, {...citar, draft: 'Capitulo 1 Fundamentos (livro-outline.pdf, p. 1)'}, /> /],
    ['enviado sem bolha', m.validarEnviado, {bolhas: []}, /Fundamentos/],
    ['enviado sem origem', m.validarEnviado, {bolha: 'Capitulo 1 Fundamentos'}, /livro-outline\.pdf/],
    ['diálogo sem quote', m.validarDialogoNotas, {...dialogoPorte, quote: ''}, /Fundamentos/],
    ['diálogo sem Salvar', m.validarDialogoNotas, {...dialogoPorte, salvar: null}, /Salvar/],
    ['diálogo já com a observação', m.validarDialogoNotas, {...dialogoPorte, itens: [CARTAO]}, /observação/],
    ['salva sem a observação', m.validarTintaSalva, {itens: ['Observação p. 1 livro-outline.pdf']}, /observacao|Observação|observação/],
    ['salva sem página', m.validarTintaSalva, {itens: [CARTAO.replace('p. 1', 'p. ?')]}, /p\. 1/],
    ['reaberta vazia', m.validarTintaReaberta, {dialogoAberto: false, itens: []}, /anotações|observação/],
    ['reaberta sem material', m.validarTintaReaberta, {itens: [CARTAO.replace('livro-outline.pdf', 'outro.pdf')]}, /livro-outline\.pdf/],
  ];
  for (const [nome, validar, estado, esperado] of recusar) {
    assert.throws(
      () => validar(estado, {lado: 'fiel', tema: 'claro'}),
      (erro) => {
        assert.match(erro.message, /recebido/, nome);
        assert.match(erro.message, /esperado/, nome);
        assert.match(erro.message, esperado, nome);
        return true;
      },
      nome,
    );
  }
});

test('fotos: sete tempos × dois lados × dois temas = 28 nomes presentes em capturas-prova-b11sel', async () => {
  const m = await carregarApoio();
  assert.deepEqual([...m.ESTADOS_SELECAO], ['antes', 'selecao', 'citar', 'enviado', 'tinta-dialogo', 'tinta-salva', 'tinta-reaberta']);
  const todas = [];
  for (const tema of ['claro', 'escuro']) {
    for (const lado of ['fiel', 'porte']) {
      const nomes = m.fotosSelecao(lado, tema);
      assert.equal(nomes.length, 7, `${lado} ${tema}: sete fotos`);
      assert.ok(nomes[0].startsWith(`${lado === 'fiel' ? '153' : 'tauri'}-${tema}-`), `${lado} ${tema}: prefixo`);
      todas.push(...nomes);
    }
  }
  assert.equal(todas.length, 28, '28 fotos no total');
  assert.equal(new Set(todas).size, 28, 'nomes únicos');
  for (const nome of todas) {
    assert.equal(existsSync(path.join(RAIZ_TAURI, 'capturas-prova-b11sel', nome)), true, `foto presente no repo: ${nome}`);
  }
  assert.equal(m.nomeFotoSelecao('fiel', 'claro', 'citar'), '153-claro-citar.png');
  assert.equal(m.nomeFotoSelecao('porte', 'escuro', 'tinta-reaberta'), 'tauri-escuro-tinta-reaberta.png');
});

test('relógio: log congelado passa; inativo/ausente/instante errado falham citando prova-relogio', async () => {
  const m = await carregarApoio();
  const linhaLogJson = `{"ts":1,"level":"info","area":"casca","msg":"SUMMA_CASCA REAL desk.relogioProva \\"congelado=${INSTANTE}\\""}`;
  const linhaLogTexto = `SUMMA_CASCA REAL desk.relogioProva "congelado=${INSTANTE}"`;
  for (const log of [linhaLogJson, linhaLogTexto]) {
    const r = m.validarRelogioProvaCongelado(log, INSTANTE, {lado: 'porte'});
    assert.equal(r.ok, true);
    assert.equal(r.congelado, String(INSTANTE));
  }
  for (const [nome, log, esperado] of [
    ['inativo', 'SUMMA_CASCA REAL desk.relogioProva "congelado=inativo"', /inativo|prova-relogio/],
    ['ausente', 'SUMMA_CASCA REAL desk.estrutura "fim"', /prova-relogio/],
    ['instante errado', `SUMMA_CASCA REAL desk.relogioProva "congelado=${INSTANTE + 1}"`, new RegExp(String(INSTANTE))],
  ]) {
    assert.throws(
      () => m.validarRelogioProvaCongelado(log, INSTANTE, {lado: 'porte'}),
      (erro) => {
        assert.match(erro.message, /recebido/);
        assert.match(erro.message, /esperado/);
        assert.match(erro.message, /prova-relogio/);
        assert.match(erro.message, esperado);
        return true;
      },
      nome,
    );
  }
  const alvo = {Date};
  m.congelarRelogioEm(INSTANTE, alvo);
  assert.equal(alvo.Date.now(), INSTANTE);
  assert.equal(new alvo.Date().getTime(), INSTANTE);
  assert.equal(new alvo.Date(1234).getTime(), 1234);
  assert.equal(alvo.Date(), new Date(INSTANTE).toString());
  assert.ok(new alvo.Date() instanceof Date, 'instanceof Date segue real');
  const resultado = vm.runInContext(m.expressaoCongelarRelogio(INSTANTE), vm.createContext({}));
  assert.equal(resultado.now, INSTANTE);
  assert.equal(resultado.newDate, INSTANTE);
});

test('roteiros b11sel: seed pelo módulo, relógio congelado e validadores; sonda leitor-sel reutilizada', async () => {
  const fiel = readFileSync(path.join(SCRIPTS, 'capturar-153-b11sel.mjs'), 'utf8');
  const porte = readFileSync(path.join(SCRIPTS, 'provar-tauri-b11sel.mjs'), 'utf8');
  for (const [nome, fonte] of [['fiel', fiel], ['porte', porte]]) {
    assert.ok(fonte.includes("'./par-telas/selecao-apoio.mjs'"), `${nome}: importa o apoio de seleção`);
    assert.ok(fonte.includes('opcoesEstadoSelecao'), `${nome}: seed montada por opcoesEstadoSelecao`);
    assert.ok(fonte.includes('validarEstadoSelecao'), `${nome}: seed validada sem B.7`);
    for (const validador of ['validarSelecaoAntes', 'validarSelecao', 'validarCitar', 'validarEnviado', 'validarDialogoNotas', 'validarTintaSalva', 'validarTintaReaberta']) {
      assert.ok(fonte.includes(validador), `${nome}: usa ${validador}`);
    }
    const linhas = fonte.split('\n');
    if (linhas.at(-1) === '') linhas.pop();
    assert.ok(linhas.length < 500, `${nome}: ${linhas.length} linhas; esperado menos de 500`);
  }
  assert.ok(fiel.includes('congelarMainFiel(portaInspector, INSTANTE_MS)'), 'fiel: congela o main no instante do seed');
  assert.ok(fiel.includes('--inspect='), 'fiel: inspector para congelar o main');
  assert.ok(fiel.includes('expressaoCongelarRelogio(INSTANTE_MS)'), 'fiel: congela Date no renderer');
  assert.ok(porte.includes("SUMMA_NATIVO_RELOGIO_PROVA: String(INSTANTE_MS)"), 'porte: relógio congelado da prova no env');
  assert.ok(porte.includes('validarRelogioProvaCongelado'), 'porte: prova que o relógio congelou (feature prova-relogio)');
  assert.ok(porte.includes("SUMMA_NATIVO_LADO_PROVA: 'leitor-sel'"), 'porte: reusa a sonda leitor-sel existente');
});

test('modo seco: b11sel monta o mesmo hash fiel×porte nos dois temas', async () => {
  const m = await carregarApoio();
  for (const tema of ['claro', 'escuro']) {
    const rodar = (script) => spawnSync(process.execPath, [path.join(SCRIPTS, script), tema, '--seco'], {
      encoding: 'utf8', env: {...process.env, SUMMA_INSTANTE_ESTADO_MS: String(INSTANTE)},
    });
    const hf = rodar('capturar-153-b11sel.mjs');
    assert.equal(hf.status, 0, `fiel ${tema}: ${hf.stderr}`);
    const hp = rodar('provar-tauri-b11sel.mjs');
    assert.equal(hp.status, 0, `porte ${tema}: ${hp.stderr}`);
    const hashFiel = /SECO .* hash=([0-9a-f]{64}) divergente_recusado=true/.exec(hf.stdout)?.[1];
    const hashPorte = /SECO .* hash=([0-9a-f]{64}) divergente_recusado=true/.exec(hp.stdout)?.[1];
    assert.ok(hashFiel, `fiel ${tema}: hash no modo seco`);
    assert.equal(hashFiel, hashPorte, `${tema}: hash fiel x porte`);
  }
  comBase((base) => {
    const fiel = montarSelecao(m, {base: path.join(base, 'f'), lado: 'fiel'});
    const porte = montarSelecao(m, {base: path.join(base, 'p'), lado: 'porte'});
    assert.equal(fiel.hash, porte.hash, 'seed com o PDF real dá o mesmo hash nos dois lados');
  });
});
