// B.11 D2/D3: gerar o PDF do material (janela escondida do porte no lugar
// do printToPDF fiel) e a transação de promoção/cópia para curso nos
// equivalentes do porte. As fakes nomeiam o disco que os comandos Rust
// fazem de verdade (tests em promocao.rs/promocao_diario.rs/livre.rs);
// aqui mora a orquestração JS: ordem das fases, rollback e recuperação.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

import {criarSessoesLivres} from '../casca-real/livre-metodos.mjs';
import {criarMateriaisLivres} from '../casca-real/livre-materiais.mjs';

function relogioFalso() {
  let segundo = 0;
  return () => new Date(Date.UTC(2026, 0, 1, 12, 0, segundo++)).toISOString();
}

function registroBruto(id, patch = {}) {
  return {
    version: 2, id, title: 'Sessão livre', draft: '', nativePath: `tutor/ses_local_${id}`,
    materials: [], promotion: null, rev: 1,
    createdAt: '2026-01-01T12:00:00.000Z', updatedAt: '2026-01-01T12:00:00.000Z',
    ...patch,
  };
}

const shaDe = (bytes) => createHash('sha256').update(bytes).digest('hex');
const b64De = (texto) => Buffer.from(texto, 'utf8').toString('base64');
const PDF_AULA = '%PDF-1.7 aula de óptica sintética';
const MD_AULA = '# Óptica geométrica\n\nConteúdo sintético da aula de física usado para gerar o PDF.';

test('D2 Linux: página de impressão mantém as linhas correntes sem o número fictício', () => {
  const ler = (relativo) => readFileSync(new URL(relativo, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const rust = ler('../src-tauri/src/material_pdf.rs');
  const html = ler('../material-print.html');
  assert.match(rust, /#\[cfg\(target_os = "linux"\)\]\s+let script = .*dataset\.margensNoFluxo/);
  assert.match(html, /@media print\s*\{\s*\[data-margens-no-fluxo\] \.pdf-doc \.pdf-run-head,\s*\[data-margens-no-fluxo\] \.pdf-doc :is\(\[data-model="lista"\], \[data-model="formulario"\]\) \.pdf-run-foot\s*\{\s*display: flex/);
  assert.match(html, /\[data-margens-no-fluxo\] \.pdf-doc \.pdf-run-foot \.pdf-run-r\s*\{\s*display: none/);
  /* Fatia pdf-escala: a escala da fonte impressa no Linux (degrau de
     22 px da entrelinha, ver RESULTADO-PDF-ESCALA.md) e o grupo
     título+bloco seguinte; o comportamento (quebra, título sozinho,
     escala) é provado no PDF de verdade pelo medidor no CI. */
  assert.match(html, /\[data-margens-no-fluxo\] \.pdf-doc\s*\{\s*font-size: 10\.64pt\s*\}/);
  /* Fatia pdf-linux-titulos: títulos h1-h3 com o inverso da escala
     impressa medida no Linux (×1,068) sobre os tamanhos do
     template; o comportamento (caixas em pt) é provado pelo
     medidor no CI nos 3 SOs. */
  assert.match(html, /\[data-margens-no-fluxo\] \.pdf-doc h1\s*\{\s*font-size: 18\.72pt\s*\}/);
  assert.match(html, /\[data-margens-no-fluxo\] \.pdf-doc h2\s*\{\s*font-size: 13\.43pt\s*\}/);
  assert.match(html, /\[data-margens-no-fluxo\] \.pdf-doc h3\s*\{\s*font-size: 11\.7pt\s*\}/);
  assert.match(html, /\[data-margens-no-fluxo\] \.pdf-keep\s*\{\s*break-inside: avoid/);
  const imprimir = ler('../casca-real/material-print.mjs');
  assert.match(imprimir, /'margensNoFluxo' in document\.documentElement\.dataset/);
  assert.match(imprimir, /grupo\.className = 'pdf-keep'/);
});

/** O disco falso dos dois fluxos: config/desk isolados, diário, palco/pasta. */
function discoFalsoD2D3() {
  const disco = {
    config: {courses: [{id: 'curso-existente', name: 'Curso existente', path: '/cursos/existente'}]},
    desk: {
      courseId: 'mesa-free', activeCourseId: 'mesa-free', activeSession: 'tutor/ses_local_s1',
      courseStates: {'mesa-free': {}}, pdfs: [],
    },
    diario: null,
    palcos: new Map(),
    pastas: new Map(),
    arquivosLoja: new Map(),
    arquivosCurso: new Map(),
    ordem: [],
    adotado: null,
    modeloLembrado: null,
    rascunhoLimpo: null,
    logs: /** @type {Array<{area: string, level: string, msg: string}>} */ ([]),
  };
  const clonar = (valor) => JSON.parse(JSON.stringify(valor));
  const deps = {
    escolherPdf: async () => '/origem/Aula 1.pdf',
    lerBytesPdf: async () => new TextEncoder().encode(PDF_AULA),
    codificarB64: (bytes) => Buffer.from(bytes).toString('base64'),
    gravarMaterial: async ({sessaoId, nome, base64}) => {
      const caminho = `/casca-d2d3/free/${sessaoId}/materials/${nome}`;
      if (disco.arquivosLoja.has(caminho)) {
        throw new Error(`casca_free_material_gravar: material já existe: ${nome}; esperado nome livre.`);
      }
      const bytes = Buffer.from(base64, 'base64');
      disco.arquivosLoja.set(caminho, bytes);
      return {path: caminho, bytes: bytes.length};
    },
    apagarMaterial: async (caminho) => disco.arquivosLoja.delete(caminho),
    gravarMaterialCurso: async ({dirCurso, nome, base64}) => {
      const caminho = `${dirCurso}/Materiais da Mesa/${nome}`;
      if (disco.arquivosCurso.has(caminho)) {
        throw new Error(`casca_curso_material_gravar: material já existe: ${nome}; esperado nome livre.`);
      }
      const bytes = Buffer.from(base64, 'base64');
      disco.arquivosCurso.set(caminho, bytes);
      return {nome, caminho, bytes: bytes.length, sha256: shaDe(bytes)};
    },
    apagarMaterialCurso: async ({caminho}) => disco.arquivosCurso.delete(caminho),
    copiarMaterialCurso: async ({nomeOrigem, dirCurso}) => {
      const origem = disco.arquivosLoja.get(`/casca-d2d3/free/s1/materials/${nomeOrigem}`);
      assert.ok(origem, `origem ${nomeOrigem} na loja falsa`);
      const stem = nomeOrigem.replace(/\.pdf$/i, '');
      for (let tentativa = 0; tentativa < 200; tentativa++) {
        const nome = tentativa === 0 ? `${stem}.pdf` : `${stem}-${tentativa + 1}.pdf`;
        const caminho = `${dirCurso}/Materiais da Mesa/${nome}`;
        if (!disco.arquivosCurso.has(caminho)) {
          disco.arquivosCurso.set(caminho, origem);
          return {nome, caminho, relativo: `Materiais da Mesa/${nome}`, bytes: origem.length, sha256: shaDe(origem)};
        }
      }
      throw new Error('sem nome livre');
    },
    sha256Hex: async (bytes) => shaDe(Buffer.from(bytes)),
    novoId: () => 'abcdef0123456789abcdef0123456789',
    agoraIso: relogioFalso(),
    registrarReal: () => {},
    registrarChamada: () => {},
    registrarLogFiel: (/** @type {string} */ area, /** @type {string} */ level, /** @type {string} */ msg) => {
      disco.logs.push({area, level, msg});
    },
    gerarPdf: async () => ({ok: true, pdfBase64: b64De(PDF_AULA), modelo: 'livre', opcoes: null}),
    resolverCursoSalvar: async () => ({id: 'curso-existente', nome: 'Curso existente', name: 'Curso existente', path: '/cursos/existente'}),
    listarCursos: async () => [{id: 'curso-existente', nome: 'Curso existente', name: 'Curso existente', path: '/cursos/existente'}],
    lerConfigJson: async () => clonar(disco.config),
    gravarConfigJson: async (config) => { disco.ordem.push('config'); disco.config = clonar(config); },
    lerDesk: () => clonar(disco.desk),
    gravarDesk: async (desk) => { disco.ordem.push('desk'); disco.desk = clonar(desk); },
    limparRascunhoCurso: async (draftId) => { disco.rascunhoLimpo = draftId; },
    lembrarModeloPdf: async (escolha) => { disco.modeloLembrado = escolha; },
    aoMaterialLivreGerado: () => {},
    dadosCorrentes: async () => ({courses: clonar(disco.config.courses), courseId: disco.desk.courseId}),
    escolherPastaPromocao: async () => '/pai-escolhido',
    tokenPromocao: () => 'a'.repeat(32),
    novoCursoId: () => 'curso-novo-1',
    caminhosDiario: () => ({config: '/casca-d2d3/config.json', desk: '/casca-d2d3/estado.json', descritor: ''}),
    prepararPromocao: async ({parentDir, nomePastaBase, token, materiais}) => {
      const nomePasta = disco.pastas.has(`${parentDir}/${nomePastaBase}`) ? `${nomePastaBase}-2` : nomePastaBase;
      const plano = {
        status: 'prepared', token, folderName: nomePasta,
        folderPath: `${parentDir}/${nomePasta}`, parentDir,
        stagingPath: `${parentDir}/.mesa-free-staging-${token}`,
        materials: clonar(materiais), at: '2026-01-01T12:00:00.000Z', courseId: '', courseName: '',
      };
      disco.palcos.set(plano.stagingPath, clonar(materiais));
      disco.ordem.push('preparar');
      return plano;
    },
    commitPromocao: async (plano) => {
      if (!disco.palcos.has(plano.stagingPath) && !disco.pastas.has(plano.folderPath)) {
        throw new Error('palco e pasta ausentes');
      }
      disco.pastas.set(plano.folderPath, clonar(plano.materials));
      disco.palcos.delete(plano.stagingPath);
      disco.ordem.push('commit');
      return plano;
    },
    desfazerPromocaoDisco: async (plano) => {
      disco.ordem.push('desfazer');
      disco.pastas.delete(plano.folderPath);
      disco.palcos.delete(plano.stagingPath);
    },
    abrirDiario: async ({token, arquivos, registro}) => {
      disco.diario = {
        token, fase: 'prepared', registro: clonar(registro),
        backups: arquivos.map((arquivo) => ({
          rotulo: arquivo.rotulo,
          conteudo: arquivo.rotulo === 'config' ? clonar(disco.config) : clonar(disco.desk),
        })),
      };
      disco.ordem.push('diario:prepared');
    },
    marcarDiario: async (token, fase) => {
      disco.diario.fase = fase;
      disco.ordem.push(`diario:${fase}`);
    },
    restaurarDiario: async () => {
      for (const backup of disco.diario.backups) {
        if (backup.rotulo === 'config') disco.config = clonar(backup.conteudo);
        if (backup.rotulo === 'desk') disco.desk = clonar(backup.conteudo);
      }
      disco.ordem.push('diario:restaurar');
    },
    concluirDiario: async () => { disco.diario = null; disco.ordem.push('diario:concluir'); },
    listarDiarios: async () => (disco.diario
      ? [{token: disco.diario.token, journal: {fase: disco.diario.fase, registro: clonar(disco.diario.registro)}}]
      : []),
    adotarPromocao: async (alvo) => { disco.adotado = clonar(alvo); },
  };
  return {disco, deps};
}

function montarD2D3({patchRegistro = {}, ativo = true, sobrescreverDeps = {}} = {}) {
  let sequencia = 0;
  const {disco, deps: depsDisco} = discoFalsoD2D3();
  let ultimoBruto = null;
  const depsSessoes = {
    gravarEstado: async (bruto) => { ultimoBruto = bruto; },
    agoraIso: relogioFalso(),
    novoId: () => `sessao-d2d3-${++sequencia}`,
    novoCaminhoNativo: async (_engine, sessionId) => `free-session:${sessionId}`,
    enginePadrao: () => 'opencode',
    enginesVisiveis: () => ['opencode'],
    registrarReal: () => {},
    registrarChamada: () => {},
  };
  const sessoes = criarSessoesLivres(depsSessoes);
  const deps = {...depsDisco, ...sobrescreverDeps};
  deps.atualizarTitulo = async (nome) => { await sessoes.renomear(nome); };
  const materiais = criarMateriaisLivres(sessoes, deps);
  sessoes.restaurar(ativo
    ? {activeId: 's1', sessions: {}, workspaces: {s1: registroBruto('s1', patchRegistro)}}
    : {activeId: null, sessions: {}, workspaces: {}});
  return {sessoes, materiais, disco, deps, ultimoBruto: () => ultimoBruto};
}

test('D2: gerar PDF na sessão livre grava, registra com sha e limpa o rascunho', async () => {
  const {materiais, sessoes, disco} = montarD2D3({
    patchRegistro: {pdfDraft: {id: 'd1', title: 'Aula', markdown: MD_AULA}},
  });
  const salvo = await materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA, draftId: 'd1', model: 'livre'});
  assert.equal(salvo.saved, true);
  assert.equal(salvo.material.name, 'Aula.pdf');
  assert.equal(salvo.material.id, 'materials/Aula.pdf');
  assert.equal(salvo.material.bytes, Buffer.byteLength(PDF_AULA));
  assert.equal(salvo.material.sha256, shaDe(Buffer.from(PDF_AULA)));
  assert.equal(disco.arquivosLoja.get('/casca-d2d3/free/s1/materials/Aula.pdf').toString(), PDF_AULA);
  const registro = sessoes.ativo();
  assert.equal(registro.materials.length, 1);
  assert.equal(registro.pdfDraft, null);
  assert.deepEqual(disco.modeloLembrado, {model: 'livre', options: null});
});

test('D2: bloqueios da geração (MATH, OVERFLOW, bytes) recusam sem gravar nem registrar', async () => {
  const math = montarD2D3({
    sobrescreverDeps: {gerarPdf: async () => ({ok: false, codigo: 'MATH', mensagem: 'fórmula inválida de mentira'})},
  });
  await assert.rejects(
    math.materiais.salvarMaterial({title: 'Aula', markdown: '$x^$'}),
    (erro) => erro.code === 'MATH' && erro.message === 'fórmula inválida de mentira',
  );
  assert.equal(math.disco.arquivosLoja.size, 0);
  assert.equal(math.sessoes.ativo().materials.length, 0);

  const overflow = montarD2D3({
    sobrescreverDeps: {gerarPdf: async () => ({ok: false, codigo: 'OVERFLOW', transbordos: [{scale: 0.5}]})},
  });
  await assert.rejects(
    overflow.materiais.salvarMaterial({title: 'Aula', markdown: '$x$'}),
    (erro) => erro.code === 'OVERFLOW',
  );
  assert.equal(overflow.disco.arquivosLoja.size, 0);

  const gigante = montarD2D3({
    sobrescreverDeps: {gerarPdf: async () => ({ok: false, codigo: 'TOO_BIG'})},
  });
  await assert.rejects(
    gigante.materiais.salvarMaterial({title: 'Aula', markdown: 'oi'}),
    (erro) => erro.code === 'TOO_BIG',
  );
  assert.equal(gigante.disco.arquivosLoja.size, 0);
});

test('D2: um PDF válido pode ocupar mais que quatro vezes o Markdown', async () => {
  const {materiais, disco} = montarD2D3();
  const salvo = await materiais.salvarMaterial({title: 'Aula', markdown: 'oi'});
  assert.equal(salvo.saved, true);
  assert.ok(salvo.material.bytes > 8);
  assert.equal(disco.arquivosLoja.get(salvo.material.path).toString(), PDF_AULA);
});

test('D2: salvar na matéria grava em Materiais da Mesa, registra no estado e numera o repetido', async () => {
  const {materiais, disco} = montarD2D3({ativo: false});
  const salvo = await materiais.salvarMaterialCurso({title: 'Aula', markdown: MD_AULA, draftId: 'd9'});
  assert.equal(salvo.saved, true);
  assert.equal(salvo.material.name, 'Aula.pdf');
  assert.equal(salvo.material.courseName, 'Curso existente');
  assert.ok(disco.arquivosCurso.has('/cursos/existente/Materiais da Mesa/Aula.pdf'));
  assert.deepEqual(
    disco.desk.courseStates['curso-existente'].pdfs,
    [{id: 'Materiais da Mesa/Aula.pdf', path: 'Materiais da Mesa/Aula.pdf', page: 1, zoom: 1}],
  );
  assert.equal(disco.rascunhoLimpo, 'd9');
  const repetido = await materiais.salvarMaterialCurso({title: 'Aula', markdown: MD_AULA});
  assert.equal(repetido.material.name, 'Aula-2.pdf');
  assert.equal(disco.desk.courseStates['curso-existente'].pdfs.length, 2);
});

test('D2: salvar na matéria com a sessão livre ativa recusa como o fiel', async () => {
  const {materiais, disco} = montarD2D3({ativo: true});
  await assert.rejects(
    materiais.salvarMaterialCurso({title: 'Aula', markdown: MD_AULA}),
    (erro) => erro.code === 'err.free.pickCourseToSave',
  );
  assert.equal(disco.arquivosCurso.size, 0);
});

test('D3: promover cria a pasta, a config, o desk e o recibo, e adota a matéria', async () => {
  const {materiais, sessoes, disco} = montarD2D3();
  await materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  const resultado = await materiais.promover('Física Nova');
  assert.equal(resultado.created, true);
  assert.deepEqual(resultado.course, {id: 'curso-novo-1', name: 'Física Nova'});
  assert.deepEqual(disco.config.courses.map((curso) => curso.id), ['curso-existente', 'curso-novo-1']);
  assert.equal(disco.config.courses.length, 2);
  assert.equal(disco.config.courses[1].path, '/pai-escolhido/Física-Nova');
  assert.equal(disco.config.courses[0].id, 'curso-existente');
  assert.equal(disco.desk.courseId, 'curso-novo-1');
  assert.ok(Object.hasOwn(disco.desk.courseStates, 'curso-novo-1'));
  assert.deepEqual(disco.pastas.get('/pai-escolhido/Física-Nova').map((m) => m.name), ['Aula.pdf']);
  assert.equal(disco.palcos.size, 0);
  assert.equal(disco.diario, null);
  assert.equal(disco.adotado.cursoId, 'curso-novo-1');
  const registro = sessoes.buscar('s1');
  assert.equal(registro.promotion.status, 'promoted');
  assert.equal(registro.promotion.courseId, 'curso-novo-1');
  assert.equal(registro.promotion.folderName, 'Física-Nova');
  assert.equal(registro.title, 'Física Nova');
  assert.ok(disco.ordem.indexOf('diario:applying') < disco.ordem.indexOf('commit'), disco.ordem.join(','));
});

test('D3: promover grava as matérias ocultas só no formato {id, path} da 1.5.3', async () => {
  const {materiais, disco} = montarD2D3();
  disco.config.hiddenCourses = ['Fisica Legada', {id: 'Logica', path: '/v/Logica'}];
  await materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  await materiais.promover('Física Nova');
  assert.deepEqual(disco.config.hiddenCourses, [{id: 'Fisica Legada', path: ''}, {id: 'Logica', path: '/v/Logica'}]);
});

test('D3: falha no commit desfaz config, desk, pasta e registro (rollback fiel)', async () => {
  const {materiais, sessoes, disco} = montarD2D3({
    sobrescreverDeps: {
      commitPromocao: async () => { throw new Error('rename falhou de mentira'); },
    },
  });
  await materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  await assert.rejects(materiais.promover('Física Nova'), /rename falhou/);
  assert.deepEqual(disco.config.courses.map((curso) => curso.id), ['curso-existente']);
  assert.equal(disco.desk.courseId, 'mesa-free');
  assert.equal(disco.pastas.size, 0);
  assert.equal(disco.palcos.size, 0);
  assert.equal(disco.diario, null);
  assert.equal(sessoes.buscar('s1').promotion, null);
});

test('D3: promover sessão já promovida recusa antes do diálogo', async () => {
  let abriuPasta = false;
  const {materiais, sessoes} = montarD2D3({
    sobrescreverDeps: {escolherPastaPromocao: async () => { abriuPasta = true; return '/pai'; }},
  });
  sessoes.gravarRegistro(sessoes.ativo(), {
    promotion: {
      status: 'promoted', token: 'a'.repeat(32), folderName: 'Física Nova',
      folderPath: '/pai/Física Nova', parentDir: '/pai', stagingPath: '',
      materials: [], at: '2026-01-01T12:00:00.000Z', courseId: 'curso-novo-1', courseName: 'Física Nova',
    },
  });
  await assert.rejects(
    materiais.promover('Outra matéria'),
    (erro) => erro.code === 'err.promote.contentChanged',
  );
  assert.equal(abriuPasta, false);
});

test('D3: copiar material para o curso grava na pasta do curso e registra no estado', async () => {
  const {materiais, disco} = montarD2D3();
  const salvo = await materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  const resultado = await materiais.adicionarMaterialCurso({materialId: salvo.material.id, courseId: 'curso-existente'});
  assert.equal(resultado.added, true);
  assert.equal(resultado.material.name, 'Aula.pdf');
  assert.equal(resultado.material.courseName, 'Curso existente');
  assert.ok(disco.arquivosCurso.has('/cursos/existente/Materiais da Mesa/Aula.pdf'));
  assert.deepEqual(
    disco.desk.courseStates['curso-existente'].pdfs,
    [{id: 'Materiais da Mesa/Aula.pdf', path: 'Materiais da Mesa/Aula.pdf', page: 1, zoom: 1}],
  );
  await assert.rejects(
    materiais.adicionarMaterialCurso({materialId: 'materials/inexistente.pdf', courseId: 'curso-existente'}),
    (erro) => erro.code === 'MATERIAL_NOT_FOUND',
  );
  await assert.rejects(
    materiais.adicionarMaterialCurso({materialId: salvo.material.id, courseId: 'curso-que-nao-existe'}),
    (erro) => erro.code === 'err.course.notFound',
  );
});

test('D3: recuperação desfaz diário em applying e conclui diário em committing', async () => {
  const aplicando = montarD2D3();
  const salvoA = await aplicando.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  const planoA = await aplicando.deps.prepararPromocao({
    parentDir: '/pai-escolhido', nomePastaBase: 'Física Nova', token: 'b'.repeat(32),
    materiais: aplicando.sessoes.ativo().materials.map((m) => ({name: m.name, path: m.path, bytes: m.bytes, sha256: m.sha256})),
  });
  aplicando.sessoes.gravarRegistro(aplicando.sessoes.ativo(), {promotion: planoA});
  await aplicando.sessoes.persistir();
  await aplicando.deps.abrirDiario({
    token: 'b'.repeat(32),
    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
    registro: {courseId: 'curso-novo-1', plano: planoA, sessaoId: 's1'},
  });
  await aplicando.deps.marcarDiario('b'.repeat(32), 'applying');
  aplicando.disco.config.courses.unshift({id: 'curso-novo-1', name: 'Física Nova', path: planoA.caminhoPasta});
  aplicando.disco.desk.courseId = 'curso-novo-1';
  assert.equal(await aplicando.materiais.recuperarPromocoes(), 1);
  assert.deepEqual(aplicando.disco.config.courses.map((curso) => curso.id), ['curso-existente']);
  assert.equal(aplicando.disco.desk.courseId, 'mesa-free');
  assert.equal(aplicando.disco.palcos.size, 0);
  assert.equal(aplicando.disco.diario, null);
  assert.equal(aplicando.sessoes.buscar('s1').promotion, null);
  void salvoA;

  const cometendo = montarD2D3();
  await cometendo.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  const planoC = await cometendo.deps.prepararPromocao({
    parentDir: '/pai-escolhido', nomePastaBase: 'Física Nova', token: 'c'.repeat(32),
    materiais: cometendo.sessoes.ativo().materials.map((m) => ({name: m.name, path: m.path, bytes: m.bytes, sha256: m.sha256})),
  });
  await cometendo.deps.abrirDiario({
    token: 'c'.repeat(32),
    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
    registro: {
      courseId: 'curso-novo-1', courseName: 'Física Nova', courseState: {},
      plano: planoC, sessaoId: 's1', nativePath: 'tutor/ses_local_s1',
    },
  });
  await cometendo.deps.marcarDiario('c'.repeat(32), 'committing');
  assert.equal(await cometendo.materiais.recuperarPromocoes(), 1);
  assert.deepEqual(cometendo.disco.config.courses.map((curso) => curso.id), ['curso-existente', 'curso-novo-1']);
  assert.equal(cometendo.disco.desk.courseId, 'curso-novo-1');
  assert.ok(cometendo.disco.pastas.has('/pai-escolhido/Física Nova'));
  assert.equal(cometendo.disco.diario, null);
  assert.equal(cometendo.sessoes.buscar('s1').promotion.status, 'promoted');
  assert.equal(cometendo.disco.adotado.cursoId, 'curso-novo-1');
});


/** Depois do commit nada volta atrás (`free-promotion-host.cjs:140-147`): o
 * rollback apagaria a pasta da matéria recém-criada.
 * @param {any} cena @param {any} feito */
function conferirPromocaoDePe(cena, feito) {
  assert.equal(feito.created, true);
  assert.equal(cena.sessoes.ativo().promotion.status, 'promoted', 'o recibo continua gravado');
  assert.equal(cena.disco.ordem.includes('diario:restaurar'), false, 'não restaura os backups depois do commit');
  assert.equal(cena.disco.ordem.includes('desfazer'), false, 'não apaga a pasta da matéria');
}

test('promoção: adoção que falha depois do commit não desfaz a matéria e grava free/info (free-promotion-host.cjs:169-171)', async () => {
  const cena = montarD2D3();
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  cena.deps.adotarPromocao = async () => { throw new Error('estado preso'); };
  const feito = await cena.materiais.promover('Física Nova');
  conferirPromocaoDePe(cena, feito);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: 'promoção concluída; adoção parcial: estado preso'},
  ]);
});

test('logs 1.5.3 promoção: diário que não avança depois do commit grava free/info (free-promotion-host.cjs:146)', async () => {
  const cena = montarD2D3();
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  cena.deps.marcarDiario = async (token, fase) => {
    if (fase === 'committed') throw new Error('diário travado');
    cena.disco.diario.fase = fase;
    cena.disco.ordem.push(`diario:${fase}`);
  };
  const feito = await cena.materiais.promover('Física Nova');
  conferirPromocaoDePe(cena, feito);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: `diário da promoção ${'a'.repeat(32)} não avançou: diário travado`},
  ]);
});

test('logs 1.5.3 promoção: diário que não é removido depois do commit grava free/info (free-promotion-host.cjs:147)', async () => {
  const cena = montarD2D3();
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  cena.deps.concluirDiario = async () => { throw new Error('arquivo preso'); };
  const feito = await cena.materiais.promover('Física Nova');
  conferirPromocaoDePe(cena, feito);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: `diário da promoção ${'a'.repeat(32)} não foi removido: arquivo preso`},
  ]);
});

test('logs 1.5.3 promoção: rollback que falha ao restaurar o diário grava free/info (free-promotion-host.cjs:150)', async () => {
  const cena = montarD2D3({
    sobrescreverDeps: {
      commitPromocao: async () => { throw new Error('rename falhou'); },
      restaurarDiario: async () => { throw new Error('backup sumiu'); },
    },
  });
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  await assert.rejects(cena.materiais.promover('Física Nova'), /rename falhou/);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: 'rollback da promoção falhou: backup sumiu'},
  ]);
});

test('logs 1.5.3 promoção: rollback que falha ao desfazer o disco grava free/info (free-promotion-host.cjs:151)', async () => {
  const cena = montarD2D3({
    sobrescreverDeps: {
      commitPromocao: async () => { throw new Error('rename falhou'); },
      desfazerPromocaoDisco: async () => { throw new Error('disco travou'); },
    },
  });
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  await assert.rejects(cena.materiais.promover('Física Nova'), /rename falhou/);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: 'rollback da promoção falhou: disco travou'},
  ]);
});

test('logs 1.5.3 promoção: diário e disco falhando no mesmo rollback gravam só a primeira falha e os passos continuam (free-promotion-host.cjs:149-152)', async () => {
  let desfezDisco = 0;
  let concluiuDiario = 0;
  const cena = montarD2D3({
    sobrescreverDeps: {
      commitPromocao: async () => { throw new Error('rename falhou'); },
      restaurarDiario: async () => { throw new Error('backup sumiu'); },
      desfazerPromocaoDisco: async () => { desfezDisco += 1; throw new Error('disco travou'); },
      concluirDiario: async () => { concluiuDiario += 1; },
    },
  });
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  await assert.rejects(cena.materiais.promover('Física Nova'), /rename falhou/);
  assert.equal(desfezDisco, 1, 'o passo do disco continua rodando mesmo com a falha do diário');
  assert.equal(concluiuDiario, 1, 'a limpeza/conclusão do diário segue depois das falhas');
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: 'rollback da promoção falhou: backup sumiu'},
  ]);
});

test('logs 1.5.3 promoção: promoção bem-sucedida não grava linhas de falha do diário', async () => {
  const cena = montarD2D3();
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  await cena.materiais.promover('Física Nova');
  assert.deepEqual(cena.disco.logs, []);
});

test('logs 1.5.3 boot: recuperação de diário em applying grava free/info desfeita e action', async () => {
  const cena = montarD2D3();
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  const plano = await cena.deps.prepararPromocao({
    parentDir: '/pai-escolhido', nomePastaBase: 'Física Nova', token: 'b'.repeat(32),
    materiais: cena.sessoes.ativo().materials.map((m) => ({name: m.name, path: m.path, bytes: m.bytes, sha256: m.sha256})),
  });
  cena.sessoes.gravarRegistro(cena.sessoes.ativo(), {promotion: plano});
  await cena.sessoes.persistir();
  await cena.deps.abrirDiario({
    token: 'b'.repeat(32),
    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
    registro: {courseId: 'curso-novo-1', plano, sessaoId: 's1'},
  });
  await cena.deps.marcarDiario('b'.repeat(32), 'applying');
  assert.equal(await cena.materiais.recuperarPromocoes(), 1);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: `promoção ${'b'.repeat(32)} desfeita (s1)`},
    {area: 'free', level: 'info', msg: JSON.stringify({token: 'b'.repeat(32), sessionId: 's1', action: 'rolled-back'})},
  ]);
});

test('logs 1.5.3 boot: recuperação em committing sem matéria no diário desfaz e grava free/info', async () => {
  const cena = montarD2D3();
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  await cena.deps.abrirDiario({
    token: 'd'.repeat(32),
    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
    registro: {plano: {folderPath: '/pai/Física Nova', stagingPath: '/pai/.mesa-free-staging-x', materials: []}, sessaoId: 's1'},
  });
  await cena.deps.marcarDiario('d'.repeat(32), 'committing');
  assert.equal(await cena.materiais.recuperarPromocoes(), 1);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: `promoção ${'d'.repeat(32)} desfeita (s1)`},
    {area: 'free', level: 'info', msg: JSON.stringify({token: 'd'.repeat(32), sessionId: 's1', action: 'rolled-back'})},
  ]);
});

test('logs 1.5.3 boot: recuperação em committing concluída com sucesso não grava linha free', async () => {
  const cena = montarD2D3();
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  const plano = await cena.deps.prepararPromocao({
    parentDir: '/pai-escolhido', nomePastaBase: 'Física Nova', token: 'e'.repeat(32),
    materiais: cena.sessoes.ativo().materials.map((m) => ({name: m.name, path: m.path, bytes: m.bytes, sha256: m.sha256})),
  });
  await cena.deps.abrirDiario({
    token: 'e'.repeat(32),
    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
    registro: {
      courseId: 'curso-novo-1', courseName: 'Física Nova', courseState: {},
      plano, sessaoId: 's1', nativePath: 'tutor/ses_local_s1',
    },
  });
  await cena.deps.marcarDiario('e'.repeat(32), 'committing');
  assert.equal(await cena.materiais.recuperarPromocoes(), 1);
  assert.deepEqual(cena.disco.logs, []);
});

test('logs 1.5.3 boot: conclusão de diário recusada pelo store grava free/info (free-promotion.cjs:334)', async () => {
  const token = 'f'.repeat(32);
  const cena = montarD2D3({
    sobrescreverDeps: {
      commitPromocao: async () => { throw new Error('store recusou'); },
    },
  });
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  const plano = await cena.deps.prepararPromocao({
    parentDir: '/pai-escolhido', nomePastaBase: 'Física Nova', token,
    materiais: cena.sessoes.ativo().materials.map((m) => ({name: m.name, path: m.path, bytes: m.bytes, sha256: m.sha256})),
  });
  await cena.deps.abrirDiario({
    token,
    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
    registro: {
      courseId: 'curso-novo-1', courseName: 'Física Nova', courseState: {},
      plano, sessaoId: 's1', nativePath: 'tutor/ses_local_s1',
    },
  });
  await cena.deps.marcarDiario(token, 'committing');
  await assert.rejects(cena.materiais.recuperarPromocoes(), /store recusou/);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: `conclusão do diário ${token} recusada pelo store: store recusou`},
  ]);
});

test('logs 1.5.3 boot: falha na recuperação do diário grava free/info (free-promotion.cjs:348)', async () => {
  const token = '1'.repeat(32);
  const cena = montarD2D3({
    sobrescreverDeps: {
      lerDesk: () => { throw new Error('desk travado'); },
    },
  });
  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
  const plano = await cena.deps.prepararPromocao({
    parentDir: '/pai-escolhido', nomePastaBase: 'Física Nova', token,
    materiais: cena.sessoes.ativo().materials.map((m) => ({name: m.name, path: m.path, bytes: m.bytes, sha256: m.sha256})),
  });
  await cena.deps.abrirDiario({
    token,
    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
    registro: {
      courseId: 'curso-novo-1', courseName: 'Física Nova', courseState: {},
      plano, sessaoId: 's1', nativePath: 'tutor/ses_local_s1',
    },
  });
  await cena.deps.marcarDiario(token, 'committing');
  await assert.rejects(cena.materiais.recuperarPromocoes(), /desk travado/);
  assert.deepEqual(cena.disco.logs, [
    {area: 'free', level: 'info', msg: `recuperação do diário ${token} falhou: desk travado`},
  ]);
});
