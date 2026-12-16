// @ts-check
/* Par Caderno/composer: a bandeja guardada (pending) chaveia pela sessão
   da conversa. No boot, o `pendingInit` lia com o descritor inicial da
   B.3 ANTES de o connect adotar a sessão corrente da loja
   (`tutor-sessoes.json`): o cartão de caderno gravado pelo `traySave`
   pós-connect (`tutor/ses_local_1`) nunca voltava na reabertura.
   A correção adota a sessão corrente da loja antes de ler o pending.
   O invoke do Tauri é fakeado pelo __TAURI_INTERNALS__ (harness r12). */
import test from 'node:test';
import assert from 'node:assert/strict';

const LOJA = {
  counter: 2, current: 'ses_local_1',
  sessions: [{
    id: 'ses_local_1', path: 'tutor/ses_local_1', label: 'Conversa sintética',
    preview: '', started: 1700000000000, engine: 'opencode', origin: 'mesa', model: '',
  }],
};
const CADERNO = {caminho: '/tmp/caderno-sintetico.xopp', pagina: 2, nome: 'Caderno sintético', thumb: ''};

/** @type {string[]} sessões pedidas ao casca_pending_ler, em ordem */
const sessoesLidas = [];

globalThis.window = globalThis;
globalThis.location = {search: '', href: 'tauri://localhost/casca.html'};
globalThis.__TAURI_INTERNALS__ = {
  invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
    switch (comando) {
      case 'casca_config':
        return {dir: '/tmp/casca-caderno-par', estadoJson: null, platform: 'darwin', tutorFake: true};
      case 'casca_estudo_ler':
        return args?.nome === 'tutor-sessoes.json' ? JSON.stringify(LOJA) : undefined;
      case 'casca_pending_ler': {
        sessoesLidas.push(String(args?.sessao || ''));
        const achado = args?.sessao === 'tutor/ses_local_1';
        return {items: [], attachments: [], notebooks: achado ? [CADERNO] : []};
      }
      case 'casca_xopp_canonico':
      case 'casca_caminho_real':
        return args?.caminho;
      default:
        return undefined;
    }
  },
};

await import('../casca-real/shim-boot.mjs');
const desk = globalThis.window.desk;

test('pendingInit: lê a bandeja pela sessão corrente da loja e o caderno volta', async () => {
  const dados = await desk.init();
  assert.equal(sessoesLidas[0], 'tutor/ses_local_1',
    'a primeira leitura do pending usa a sessão adotada da loja, não o descritor inicial');
  assert.deepEqual(dados.pending?.notebooks, [CADERNO]);
});
