// @ts-check
/* Projeção legado (projecao-legado): free, activities, sidechats, conversations
   (descritores + .turn), mesa-backup e ggb/<id>.b64 nos dois layouts. Mesmo dado
   lógico dá o mesmo hash, alterar só um lado muda o hash e reprova o par, ordem
   de chaves não muda e os voláteis/campos de boot declarados se comportam como
   a lista explícita manda. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {
  CAMPOS_DE_BOOT, CAMPOS_VOLATEIS_POR_PROCESSO, INSTANTE_CONGELADO_MS,
  conferirEstadoTravado, hashEstadoAtual, metadadoDoPar, montarEstadoTravado,
} from '../scripts/semente-estado-travado.mjs';

const RAIZ_TAURI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const COMPARADOR = path.join(RAIZ_TAURI, 'scripts', 'estrutural-comparar.mjs');
const NOME = 'mesa-limpa';
const INSTANTE = INSTANTE_CONGELADO_MS;

function comBase(usar) {
  const base = mkdtempSync(path.join(tmpdir(), 'projecao-legado-'));
  try { return usar(base); } finally { rmSync(base, {recursive: true, force: true}); }
}
function escrever(caminho, conteudo) {
  mkdirSync(path.dirname(caminho), {recursive: true});
  writeFileSync(caminho, conteudo);
}
function lerJson(caminho) { return JSON.parse(readFileSync(caminho, 'utf8')); }
function salvarJson(caminho, valor) { escrever(caminho, `${JSON.stringify(valor, null, 2)}\n`); }
function parBase(base) {
  const fiel = path.join(base, 'fiel'), porte = path.join(base, 'porte');
  const opcoes = {instanteMs: INSTANTE, tema: 'claro'};
  montarEstadoTravado(NOME, {...opcoes, lado: 'fiel', raiz: fiel});
  montarEstadoTravado(NOME, {...opcoes, lado: 'porte', raiz: porte});
  return {fiel, porte};
}
function hashDe(lado, raiz) { return hashEstadoAtual({nome: NOME, lado, raiz}); }
function conferir(fiel, porte, declarado) {
  const ladoFiel = {hashDeclarado: declarado, conferencia: conferirEstadoTravado({nome: NOME, lado: 'fiel', raiz: fiel, hashDeclarado: declarado})};
  const ladoPorte = {conferencia: conferirEstadoTravado({nome: NOME, lado: 'porte', raiz: porte, hashDeclarado: declarado})};
  return {ladoFiel, ladoPorte, meta: metadadoDoPar(NOME, ladoFiel, ladoPorte)};
}
function comparadorRecusa(base, meta, ...trechos) {
  assert.equal(meta.valido, false);
  const despejo = path.join(base, 'despejo.json'), estado = path.join(base, 'estado-par.json'), relatorio = path.join(base, 'resultado.txt');
  escrever(despejo, JSON.stringify({locale: 'pt-BR', linhas: []}));
  salvarJson(estado, meta);
  const r = spawnSync(process.execPath, [COMPARADOR, despejo, despejo, relatorio, '', '', estado], {encoding: 'utf8'});
  assert.equal(r.status, 1);
  assert.match(r.stderr, /ERRO_ESTADO_TRAVADO/);
  for (const trecho of trechos) assert.ok(r.stderr.includes(trecho) || new RegExp(trecho).test(r.stderr), r.stderr);
  assert.equal(existsSync(relatorio), false);
}
function parReprovado(base, meta, hashFiel, hashPorte) {
  assert.notEqual(hashFiel, hashPorte);
  comparadorRecusa(base, meta, hashFiel, hashPorte);
}
function inverterChaves(valor) {
  if (Array.isArray(valor)) return valor.map(inverterChaves);
  if (!valor || typeof valor !== 'object') return valor;
  return Object.fromEntries(Object.entries(valor).reverse().map(([chave, item]) => [chave, inverterChaves(item)]));
}
function correspondencias(raiz, nomeArquivo) {
  return readdirSync(raiz, {recursive: true}).map(String).filter((rel) => path.basename(rel) === nomeArquivo).map((rel) => path.join(raiz, rel));
}

test('free: workspace/materiais/sessão convergem; dado alterado num lado muda hash e reprova par', () => {
  comBase((base) => {
    const {fiel, porte} = parBase(base);
    const bytes = Buffer.from('%PDF-1.7 material sintetico da sessao livre\n');
    const arquivoFiel = path.join(fiel, 'free', 's1', 'materials', 'Aula.pdf');
    const arquivoPorte = path.join(porte, 'free', 's1', 'materials', 'Aula.pdf');
    escrever(arquivoFiel, bytes); escrever(arquivoPorte, bytes);
    const sha = createHash('sha256').update(bytes).digest('hex');
    const registro = (arquivo) => ({version: 2, id: 's1', title: 'Sessão livre', draft: 'rascunho',
      nativePath: 'tutor/ses_local_s1', materials: [{id: 'm1', name: 'Aula.pdf', path: arquivo, kind: 'generated',
        bytes: bytes.length, sha256: sha, addedAt: '2026-12-14T15:00:00.000Z'}], promotion: null, rev: 2,
      createdAt: '2026-12-14T15:00:00.000Z', updatedAt: '2026-12-14T15:00:00.000Z'});
    salvarJson(path.join(fiel, 'free', 's1', 'workspace.json'), registro(arquivoFiel));
    const desk = lerJson(path.join(fiel, 'desk.json'));
    desk.free = {activeId: 's1', sessions: {s1: {nativePath: 'tutor/ses_local_s1', engine: 'opencode', draft: 'rascunho',
      study: {title: 'Lista', xopp: ''}, pdfs: [{path: arquivoFiel, page: 1, zoom: 1, rotation: 0, scrollX: 0, scrollY: 0, invert: false}],
      pdfRotations: {[arquivoFiel]: 90}, referenceVisible: true, chatWidth: 390, calcHeight: 220, pdfSplit: 0.5, ggbBase64: 'QUJD'}}};
    salvarJson(path.join(fiel, 'desk.json'), desk);
    const estado = lerJson(path.join(porte, 'estado.json'));
    estado.free = {activeId: 's1', workspaces: {s1: registro(arquivoPorte)}, sessions: {s1: {
      nativePath: 'tutor/ses_local_s1', engine: 'opencode', draft: 'rascunho', study: {title: 'Lista', xopp: ''},
      pdfs: [{path: arquivoPorte, page: 1, zoom: 1, rotation: 0, scrollX: 0, scrollY: 0, invert: false}],
      pdfRotations: {[arquivoPorte]: 90}, referenceVisible: true, chatWidth: 390, calcHeight: 220, pdfSplit: 0.5, ggbBase64: 'QUJD'}}};
    salvarJson(path.join(porte, 'estado.json'), estado);
    const declarado = hashDe('fiel', fiel);
    assert.equal(hashDe('porte', porte), declarado);
    assert.equal(conferir(fiel, porte, declarado).meta.valido, true);
    // ordem de chaves não muda o hash
    salvarJson(path.join(fiel, 'free', 's1', 'workspace.json'), inverterChaves(lerJson(path.join(fiel, 'free', 's1', 'workspace.json'))));
    salvarJson(path.join(fiel, 'desk.json'), inverterChaves(lerJson(path.join(fiel, 'desk.json'))));
    assert.equal(hashDe('fiel', fiel), declarado);
    // voláteis listados não mudam o hash
    const vol = lerJson(path.join(fiel, 'free', 's1', 'workspace.json'));
    vol.createdAt = 'outro'; vol.materials[0].id = 'm9'; vol.materials[0].addedAt = 'outro';
    salvarJson(path.join(fiel, 'free', 's1', 'workspace.json'), vol);
    const deskVol = lerJson(path.join(fiel, 'desk.json'));
    deskVol.free.sessions.s1.nativePath = 'free-session:s1';
    salvarJson(path.join(fiel, 'desk.json'), deskVol);
    assert.equal(hashDe('fiel', fiel), declarado);
    // boot: nativePath/rev/updatedAt do workspace ficam em CAMPOS_DE_BOOT (fiel × porte)
    const wFiel = lerJson(path.join(fiel, 'free', 's1', 'workspace.json'));
    Object.assign(wFiel, {nativePath: 'conversations/opencode-x.json', rev: 3, updatedAt: '2026-12-15T00:00:00.000Z'});
    salvarJson(path.join(fiel, 'free', 's1', 'workspace.json'), wFiel);
    const estadoBoot = lerJson(path.join(porte, 'estado.json'));
    Object.assign(estadoBoot.free.workspaces.s1, {nativePath: 'conversations/opencode-x.json', rev: 3, updatedAt: '2026-12-15T00:00:00.000Z'});
    salvarJson(path.join(porte, 'estado.json'), estadoBoot);
    assert.equal(hashDe('fiel', fiel), declarado);
    assert.equal(conferir(fiel, porte, declarado).meta.valido, true);
    estadoBoot.free.workspaces.s1.nativePath = 'tutor/outro';
    salvarJson(path.join(porte, 'estado.json'), estadoBoot);
    const boot = conferir(fiel, porte, declarado);
    assert.equal(boot.ladoPorte.conferencia.hash, declarado);
    assert.equal(boot.meta.valido, false);
    assert.ok(boot.meta.divergenciaBoot.some((d) => d.startsWith('free.workspaces[].nativePath')), JSON.stringify(boot.meta.divergenciaBoot));
    comparadorRecusa(base, boot.meta, 'free.workspaces\\[\\]\\.nativePath');
    // título alterado só no porte muda hash e reprova o par
    estadoBoot.free.workspaces.s1.nativePath = 'conversations/opencode-x.json';
    estadoBoot.free.workspaces.s1.title = 'Outro';
    salvarJson(path.join(porte, 'estado.json'), estadoBoot);
    const mudado = conferir(fiel, porte, declarado);
    assert.notEqual(mudado.ladoPorte.conferencia.hash, declarado);
    parReprovado(base, mudado.meta, declarado, mudado.ladoPorte.conferencia.hash);
  });
});

test('activities: activities/ (fiel) x estudo/activities.json (porte) convergem; mudar spec/estado muda hash e reprova par', () => {
  comBase((base) => {
    const {fiel, porte} = parBase(base);
    const spec = {title: 'Busca linear', objective: 'Achar a raiz', html: '<p>oi</p>', css: '', js: 'return 1;'};
    const hash = 'a'.repeat(32);
    const chave = `act-busca-1@1@${hash}`;
    const itemFiel = {id: 'act-busca-1', version: 1, hash, conversationId: '/fiel/conversations/opencode-x.json',
      generation: 1, toolCallId: 'call-1', createdAt: 111, title: spec.title, objective: spec.objective, bytes: 10, katex: false};
    escrever(path.join(fiel, 'activities', 'dir1', 'index.json'), JSON.stringify({schema: 1, conversationId: itemFiel.conversationId,
      portableId: 'rel:conversations/opencode-x.json', items: [itemFiel]}));
    escrever(path.join(fiel, 'activities', 'dir1', 'docs', 'act-busca-1-v1.json'), JSON.stringify({schema: 1, hash, spec}));
    escrever(path.join(fiel, 'activities', 'dir1', 'state.json'), JSON.stringify({schema: 1, items: {[chave]: {state: {values: {passo: 2}, attempt: null}, updatedAt: 111}}}));
    salvarJson(path.join(porte, 'estudo', 'activities.json'), {items: [{id: 'act-busca-1', version: 1, hash,
      conversationId: 'tutor/ses_local_1', generation: 1, courseId: 'curso-b1', toolCallId: 'call-1', scopeRef: 'ref-porte',
      createdAt: 222, spec}], states: {[chave]: {values: {passo: 2}, attempt: null, updatedAt: 222}}, generations: {'tutor/ses_local_1': 1}});
    const declarado = hashDe('fiel', fiel);
    assert.equal(hashDe('porte', porte), declarado);
    assert.equal(conferir(fiel, porte, declarado).meta.valido, true);
    // ordem de chaves não muda
    salvarJson(path.join(porte, 'estudo', 'activities.json'), inverterChaves(lerJson(path.join(porte, 'estudo', 'activities.json'))));
    assert.equal(hashDe('porte', porte), declarado);
    // voláteis listados não mudam
    const loja = lerJson(path.join(porte, 'estudo', 'activities.json'));
    loja.items[0].createdAt = 999; loja.items[0].conversationId = 'outra'; loja.items[0].scopeRef = 'outro'; loja.items[0].courseId = 'outro';
    loja.states[chave].updatedAt = 999;
    salvarJson(path.join(porte, 'estudo', 'activities.json'), loja);
    const indexFiel = lerJson(path.join(fiel, 'activities', 'dir1', 'index.json'));
    indexFiel.conversationId = '/outro'; indexFiel.portableId = 'rel:outro';
    salvarJson(path.join(fiel, 'activities', 'dir1', 'index.json'), indexFiel);
    assert.equal(hashDe('fiel', fiel), declarado);
    assert.equal(hashDe('porte', porte), declarado);
    // estado alterado só no porte muda hash e reprova par
    loja.states[chave].values.passo = 3;
    salvarJson(path.join(porte, 'estudo', 'activities.json'), loja);
    const mudado = conferir(fiel, porte, declarado);
    assert.notEqual(mudado.ladoPorte.conferencia.hash, declarado);
    parReprovado(base, mudado.meta, declarado, mudado.ladoPorte.conferencia.hash);
  });
});

test('sidechats: sidechats/ + index.json (fiel) x estudo/sidechats.json (porte) convergem; mensagem alterada muda hash', () => {
  comBase((base) => {
    const {fiel, porte} = parBase(base);
    const id = 'sc-11111111-2222-4333-8444-555555555555';
    const pdfFiel = path.join(fiel, 'livro-sintetico.pdf'), pdfPorte = path.join(porte, 'livro-sintetico.pdf');
    escrever(pdfFiel, '%PDF-1.4 lateral\n'); escrever(pdfPorte, '%PDF-1.4 lateral\n');
    const baseDescriptor = (pdf) => ({schemaVersion: 1, id, engine: 'opencode', courseId: 'curso-b1', createdAt: 10, updatedAt: 20,
      draft: 'rascunho lateral', messages: [{role: 'user', content: [{type: 'text', text: 'Oi'}]}],
      delivery: {id: 'd1', status: 'accepted', at: 30}, contextDeliveredKey: 'k',
      context: {mainSession: '/fiel/main.json', refs: [{path: pdf, page: 2}], study: {title: 'Lista', xopp: ''}, at: 40, digest: 'dig', key: 'ctx'}});
    salvarJson(path.join(fiel, 'sidechats', `${id}.json`), {...baseDescriptor(pdfFiel), claude: '/fiel/conversations/opencode-y.json', session: null});
    salvarJson(path.join(fiel, 'sidechats', 'index.json'), {version: 1, mapping: {'/fiel/main.json': id}});
    const lateralPorte = baseDescriptor(pdfPorte);
    salvarJson(path.join(porte, 'estudo', 'sidechats.json'), {mapping: {'tutor/ses_local_1': id}, counter: 1, descriptors: {
      [id]: {...lateralPorte, context: {...lateralPorte.context, mainSession: 'tutor/ses_local_1'}, nativePath: 'tutor/ses_local_2'}}});
    const declarado = hashDe('fiel', fiel);
    assert.equal(hashDe('porte', porte), declarado);
    assert.equal(conferir(fiel, porte, declarado).meta.valido, true);
    // ordem de chaves não muda
    salvarJson(path.join(fiel, 'sidechats', `${id}.json`), inverterChaves(lerJson(path.join(fiel, 'sidechats', `${id}.json`))));
    salvarJson(path.join(fiel, 'sidechats', 'index.json'), inverterChaves(lerJson(path.join(fiel, 'sidechats', 'index.json'))));
    assert.equal(hashDe('fiel', fiel), declarado);
    // voláteis listados não mudam
    const dFiel = lerJson(path.join(fiel, 'sidechats', `${id}.json`));
    dFiel.createdAt = 1; dFiel.updatedAt = 2; dFiel.mainSession = '/outro'; dFiel.delivery = {id: 'd9', status: 'accepted', at: 99};
    dFiel.context.at = 99; dFiel.context.mainSession = '/outro'; dFiel.claude = '/outro.json';
    salvarJson(path.join(fiel, 'sidechats', `${id}.json`), dFiel);
    salvarJson(path.join(fiel, 'sidechats', 'index.json'), {version: 1, mapping: {'/outro': id}});
    assert.equal(hashDe('fiel', fiel), declarado);
    // mensagem alterada só no porte muda hash e reprova par
    const loja = lerJson(path.join(porte, 'estudo', 'sidechats.json'));
    loja.descriptors[id].messages[0].content[0].text = 'Outra fala';
    salvarJson(path.join(porte, 'estudo', 'sidechats.json'), loja);
    const mudado = conferir(fiel, porte, declarado);
    assert.notEqual(mudado.ladoPorte.conferencia.hash, declarado);
    parReprovado(base, mudado.meta, declarado, mudado.ladoPorte.conferencia.hash);
  });
});

test('conversations/.turn: descritor + .turn (fiel) x tutor-sessoes (porte) convergem; .turn alterado e boot em CAMPOS_DE_BOOT', () => {
  comBase((base) => {
    const {fiel, porte} = parBase(base);
    const [descritor] = correspondencias(path.join(fiel, 'conversations'), 'opencode-' + '00000000-0000-4000-8000-000000000001.json');
    assert.ok(descritor, 'descritor da semente ausente');
    const pendente = {role: 'user', content: [{type: 'text', text: 'pergunta pendente'}]};
    const turno = {delivery: {id: 'd1', status: 'accepted'}, nativeEstablished: true,
      nativeTurns: [{user: 'u1', messageId: 'msg_1'}], pendingMessages: [pendente]};
    salvarJson(`${descritor}.turn`, turno);
    const lojaFiel = path.join(porte, 'estudo', 'tutor-sessoes.json');
    const loja = lerJson(lojaFiel);
    Object.assign(loja.sessions[0], {delivery: {id: 'd9', status: 'accepted'}, nativeEstablished: true,
      nativeTurns: [{user: 'u1', messageId: 'msg_9'}], turn: {pendingMessages: [pendente]}});
    salvarJson(lojaFiel, loja);
    const declarado = hashDe('fiel', fiel);
    assert.equal(hashDe('porte', porte), declarado);
    assert.equal(conferir(fiel, porte, declarado).meta.valido, true);
    // ordem de chaves do .turn não muda o hash
    salvarJson(`${descritor}.turn`, inverterChaves(lerJson(`${descritor}.turn`)));
    assert.equal(hashDe('fiel', fiel), declarado);
    // voláteis listados não mudam o hash
    const d = lerJson(descritor);
    d.id = '99999999-9999-4999-8999-999999999999'; d.nativeSessionId = 'ses_mudou'; d.started = 123;
    salvarJson(descritor, d);
    const t = lerJson(`${descritor}.turn`);
    t.delivery.id = 'd-troca'; t.nativeTurns[0].messageId = 'msg-troca';
    salvarJson(`${descritor}.turn`, t);
    const lojaVol = lerJson(lojaFiel);
    Object.assign(lojaVol.sessions[0], {id: 'ses_outro', path: 'tutor/outro', label: 'Outro rótulo', instruida: true, serverId: 'ses_x', legadoRaiz: 'legado:x'});
    salvarJson(lojaFiel, lojaVol);
    assert.equal(hashDe('fiel', fiel), declarado);
    assert.equal(hashDe('porte', porte), declarado);
    // .turn alterado só num lado: campo de boot messages diverge e reprova o par (hash não muda por ser CAMPOS_DE_BOOT)
    const tOutro = lerJson(`${descritor}.turn`);
    tOutro.pendingMessages[0].content[0].text = 'mudou no .turn';
    salvarJson(`${descritor}.turn`, tOutro);
    const turnMudado = conferir(fiel, porte, declarado);
    assert.equal(turnMudado.ladoFiel.conferencia.hash, declarado);
    assert.equal(turnMudado.meta.valido, false);
    assert.ok(turnMudado.meta.divergenciaBoot.some((x) => x.startsWith('conversations[].messages')), JSON.stringify(turnMudado.meta.divergenciaBoot));
    comparadorRecusa(base, turnMudado.meta, 'conversations\\[\\]\\.messages');
    salvarJson(`${descritor}.turn`, t);
    // dado fora de CAMPOS_DE_BOOT alterado só num lado muda o hash e reprova o par
    const fdPreview = lerJson(descritor);
    fdPreview.preview = 'Outro título';
    salvarJson(descritor, fdPreview);
    const previewMudado = conferir(fiel, porte, declarado);
    assert.notEqual(previewMudado.ladoFiel.conferencia.hash, declarado);
    parReprovado(base, previewMudado.meta, declarado, previewMudado.ladoFiel.conferencia.hash);
    salvarJson(descritor, d);
    // boot simulado: .turn fundido no descritor e delivery uncertain nos dois lados (hash não muda; valores de boot conferem)
    const fd = lerJson(descritor);
    Object.assign(fd, {messages: [pendente], nativeEstablished: true, nativeTurns: [{user: 'u1', messageId: 'msg_1'}], delivery: {id: 'd1', status: 'uncertain'}});
    salvarJson(descritor, fd);
    unlinkSync(`${descritor}.turn`);
    const lb = lerJson(lojaFiel);
    delete lb.sessions[0].turn;
    Object.assign(lb.sessions[0], {mensagensLegadas: [pendente], nativeEstablished: true, nativeTurns: [{user: 'u1', messageId: 'msg_1'}],
      delivery: {id: 'd9', status: 'uncertain'}});
    salvarJson(lojaFiel, lb);
    assert.equal(hashDe('fiel', fiel), declarado);
    assert.equal(hashDe('porte', porte), declarado);
    assert.equal(conferir(fiel, porte, declarado).meta.valido, true);
    // delivery divergente depois do boot: hash não muda, par inválido nomeando o campo de boot
    const lbOutro = lerJson(lojaFiel);
    lbOutro.sessions[0].delivery = {id: 'd9', status: 'accepted'};
    salvarJson(lojaFiel, lbOutro);
    const boot = conferir(fiel, porte, declarado);
    assert.equal(boot.ladoPorte.conferencia.hash, declarado);
    assert.equal(boot.meta.valido, false);
    assert.ok(boot.meta.divergenciaBoot.some((x) => x.startsWith('conversations[].delivery')), JSON.stringify(boot.meta.divergenciaBoot));
    comparadorRecusa(base, boot.meta, 'conversations\\[\\]\\.delivery');
  });
});

test('mesa-backup e ggb/<id>.b64: formatos dos dois layouts convergem; chave/valor alterado muda hash e reprova par', () => {
  comBase((base) => {
    const {fiel, porte} = parBase(base);
    salvarJson(path.join(fiel, 'mesa-backup.json'), {destination: '/backup/sintetico', auto: true, keep: 4, binaries: 'exclude'});
    salvarJson(path.join(porte, 'mesa-backup.json'), {binaries: 'exclude', keep: 4, auto: true, destination: '/backup/sintetico'});
    escrever(path.join(fiel, 'ggb', 'curso-b1.b64'), 'QUJDREVGRw==\n');
    const estado = lerJson(path.join(porte, 'estado.json'));
    estado.courseId = 'curso-b1'; estado.ggbBase64 = 'QUJDREVGRw==';
    salvarJson(path.join(porte, 'estado.json'), estado);
    const declarado = hashDe('fiel', fiel);
    assert.equal(hashDe('porte', porte), declarado);
    assert.equal(conferir(fiel, porte, declarado).meta.valido, true);
    // ordem de chaves não muda
    salvarJson(path.join(fiel, 'mesa-backup.json'), inverterChaves(lerJson(path.join(fiel, 'mesa-backup.json'))));
    salvarJson(path.join(porte, 'estado.json'), inverterChaves(lerJson(path.join(porte, 'estado.json'))));
    assert.equal(hashDe('fiel', fiel), declarado);
    assert.equal(hashDe('porte', porte), declarado);
    // backup alterado só no porte
    salvarJson(path.join(porte, 'mesa-backup.json'), {binaries: 'exclude', keep: 7, auto: true, destination: '/backup/sintetico'});
    const bkp = conferir(fiel, porte, declarado);
    assert.notEqual(bkp.ladoPorte.conferencia.hash, declarado);
    parReprovado(base, bkp.meta, declarado, bkp.ladoPorte.conferencia.hash);
    // restaura backup e altera bytes do ggb só no porte
    salvarJson(path.join(porte, 'mesa-backup.json'), {binaries: 'exclude', keep: 4, auto: true, destination: '/backup/sintetico'});
    const est2 = lerJson(path.join(porte, 'estado.json'));
    est2.ggbBase64 = 'QUJDRA==';
    salvarJson(path.join(porte, 'estado.json'), est2);
    const ggb = conferir(fiel, porte, declarado);
    assert.notEqual(ggb.ladoPorte.conferencia.hash, declarado);
    parReprovado(base, ggb.meta, declarado, ggb.ladoPorte.conferencia.hash);
  });
});

test('listas explícitas: CAMPOS_VOLATEIS_POR_PROCESSO cobre os seis dados legados e não há campo de boot solto', () => {
  assert.deepEqual(Object.keys(CAMPOS_VOLATEIS_POR_PROCESSO).sort(), ['activities', 'conversations', 'free', 'ggb', 'mesaBackup', 'sidechats']);
  for (const lista of Object.values(CAMPOS_VOLATEIS_POR_PROCESSO)) assert.equal(Object.isFrozen(lista), true);
  for (const lista of Object.values(CAMPOS_VOLATEIS_POR_PROCESSO)) {
    for (const campo of lista) assert.equal(typeof campo, 'string');
  }
  for (const campo of ['conversations[].delivery', 'conversations[].messages', 'conversations[].nativeEstablished',
    'conversations[].nativeTurns', 'free.workspaces[].nativePath', 'free.workspaces[].rev', 'free.workspaces[].updatedAt']) {
    assert.ok(CAMPOS_DE_BOOT.includes(campo), campo);
  }
});
