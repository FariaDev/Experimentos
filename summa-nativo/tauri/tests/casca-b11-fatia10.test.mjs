// @ts-check
/* B.11 fatia 10 (DECISÃOs nº 27 e nº 28):
   - nº 27: o contrato do shim de passividade com o mtime real do caderno
     — os fatos levam o valor do stat (fake determinístico em memória) e
     a mudança de mtime entre turnos liquidados conta como tentativa no
     tracker do renderer (zera a sequência e limpa o aviso).
   - nº 28: a superfície `roundsLocked` — o núcleo Bend gerado decide
     (`rodadasemdicas.recusaMensagem`), o estudo-shim expõe
     `rodadaTravada`/`recusaRodada`, o lateral recusa o prompt com o
     texto visível e o prompt principal lança o mesmo texto antes de
     tocar o tutor; destravado, os dois passam. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {criarPassividade} from '../casca-real/passividade-shim.mjs';
import {criarLateral} from '../casca-real/sidechat-shim.mjs';
import {criarMetodosTutor} from '../casca-real/apoio-shim.mjs';
import {criarMetodosEstudo, sha1Hex} from '../casca-real/estudo-shim.mjs';
import {nucleos} from '../casca-real/nucleos-casca.mjs';
import {createPassivityTracker} from '../casca-real/src/chat/passivity.mjs';

const TEXTO_SEM_DICAS = 'Sem dicas até você entregar';

/* ---------- nº 27: mtime real conta tentativa ---------- */

test('fatia 10 nº 27: fatos levam o mtime do stat e null quando ausente', async () => {
  /** @type {number | null} */
  let mtimeAtual = 1700000000000;
  const passividade = criarPassividade({
    tutorLigado: () => true,
    estado: () => ({
      avisoDesligado: false, contextoDesligado: false, titulo: 'Lista 1',
      xopp: '/curso/caderno.xopp', cursoId: 'curso-b1', sessao: 's1', dispensacoes: {},
    }),
    mtimeXopp: async () => mtimeAtual,
    gravarDispensacoes: async () => {},
  });
  assert.deepEqual(await passividade.fatosPassividade(false), {mtime: 1700000000000, limit: 4});
  mtimeAtual = null;
  assert.deepEqual(await passividade.fatosPassividade(false), {mtime: null, limit: 4});
});

test('fatia 10 nº 27: mudança de mtime zera a sequência no tracker do renderer', async () => {
  /** @type {number | null} */
  let mtimeAtual = 1000;
  const passividade = criarPassividade({
    tutorLigado: () => true,
    estado: () => ({
      avisoDesligado: false, contextoDesligado: false, titulo: 'Lista 1',
      xopp: '/curso/caderno.xopp', cursoId: 'curso-b1', sessao: 's1', dispensacoes: {},
    }),
    mtimeXopp: async () => mtimeAtual,
    gravarDispensacoes: async () => {},
  });
  const tracker = createPassivityTracker(() => {});
  const chave = JSON.stringify(['curso-b1', 's1']);
  /** Um turno "e agora?" liquidado com os fatos correntes do shim. */
  async function turno() {
    const resolver = tracker.start({
      text: 'e agora?', key: chave, question: 'Lista 1', notebook: '/curso/caderno.xopp', redo: false,
    });
    resolver(await passividade.fatosPassividade(false));
    tracker.settle(true);
  }
  for (let vez = 0; vez < 5; vez += 1) await turno();
  assert.deepEqual(
    tracker.notice(chave, 'Lista 1'),
    {question: 'Lista 1', redo: false, limit: 4},
    '5 respostas sem tentativa disparam o aviso (limite 4)',
  );
  /* O caderno mudou entre as respostas: a virada seguinte conta como
     tentativa e limpa o aviso exibido. */
  mtimeAtual = 2000;
  await turno();
  assert.equal(tracker.notice(chave, 'Lista 1'), null);
  /* O `warned` fiel é por contexto: tracker novo, 3 viradas (limite 4
     ainda não atingido), toque no caderno — a virada seguinte NÃO
     dispara porque contou como tentativa e zerou a sequência. */
  const tracker2 = createPassivityTracker(() => {});
  const turno2 = async () => {
    const resolver = tracker2.start({
      text: 'e agora?', key: chave, question: 'Lista 1', notebook: '/curso/caderno.xopp', redo: false,
    });
    resolver(await passividade.fatosPassividade(false));
    tracker2.settle(true);
  };
  mtimeAtual = 3000;
  for (let vez = 0; vez < 3; vez += 1) await turno2();
  assert.equal(tracker2.notice(chave, 'Lista 1'), null);
  mtimeAtual = 4000;
  await turno2();
  assert.equal(tracker2.notice(chave, 'Lista 1'), null, 'a virada do toque conta como tentativa');
  for (let vez = 0; vez < 3; vez += 1) await turno2();
  assert.equal(tracker2.notice(chave, 'Lista 1'), null, 'a sequência recomeçou do zero');
  await turno2();
  assert.deepEqual(tracker2.notice(chave, 'Lista 1'), {question: 'Lista 1', redo: false, limit: 4});
});
