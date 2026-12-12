// @ts-check
/* B.11 phone (DECISÃO D23 da R12-followup: o host de celular é função da
   1.5.3 e o porte 1:1 precisa dele): `desk.phoneStart/phoneStop/phoneStatus/
   onPhoneEvent` de `casca-real/phone-shim.mjs` sobre os comandos
   `casca_phone_*` do Rust (`src-tauri/src/phone.rs`, provado em cargo test
   com HTTP real em 127.0.0.1). Aqui só a fiação do shim: o fake nomeado do
   invoke guarda a máquina de estados como o Rust (off → waiting → stopped)
   e os eventos `phone-event` chegam ao ouvinte do renderer como no preload
   fiel (`desk/preload.cjs:554-555` da 1.5.3). Antes da fatia, o Proxy do
   boot resolvia `phoneStart` para stub que devolvia `undefined` e o
   popover nascia morto — este arquivo era vermelho nesse estado. */
import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Fake nomeado do invoke para os comandos do host de celular: implementa o
 * contrato do `phone.rs` (snapshot `{state,count,seen,url,address,
 * candidates,qr}`) com token e porta sintéticos fixos.
 */
const invokePhoneFalso = {
  /** @type {Array<[string, any]>} */
  comandos: [],
  /** @type {Record<string, (carga: any) => void>} */
  ouvintesTauri: {},
  ligado: false,
  /** @type {string} */
  ultimoAddress: '__nenhum__',
  /** @returns {any} snapshot no formato do Rust */
  snapshot() {
    const base = {
      state: this.ligado ? 'waiting' : 'off', count: 0, seen: false,
      url: this.ligado ? 'http://127.0.0.1:54321/token-de-teste' : '',
      address: this.ligado ? '127.0.0.1' : '',
      candidates: [{name: 'test', address: '127.0.0.1'}],
      qr: this.ligado ? {size: 29, version: 3, mask: 2, rows: ['1111111']} : null,
    };
    if (!this.ligado && this.ultimoAddress !== '__nenhum__') base.state = 'stopped';
    return base;
  },
  /** @param {string} comando @param {any} args */
  async invoke(comando, args) {
    this.comandos.push([comando, args]);
    if (comando === 'casca_config') {
      return {dir: '/tmp/casca-teste-phone', estadoJson: null, pdf: null, medir: false, tutorFake: false, tutorBinario: '', capturarDisponivel: true};
    }
    if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
    if (comando === 'casca_phone_start') {
      this.ultimoAddress = typeof args?.address === 'string' ? args.address : '';
      this.ligado = true;
      return this.snapshot();
    }
    if (comando === 'casca_phone_stop') {
      if (this.ligado) this.ultimoAddress = 'parou';
      this.ligado = false;
      return this.snapshot();
    }
    if (comando === 'casca_phone_status') return this.snapshot();
    return undefined;
  },
  /** Dispara um evento Tauri como o Rust faria (`phone-event` com payload). @param {string} canal @param {any} carga */
  dispararEvento(canal, carga) {
    this.ouvintesTauri[canal]?.(carga);
  },
  contarChamadas(/** @type {string} */ comando) {
    return this.comandos.filter(([nome]) => nome === comando).length;
  },
};

globalThis.window = globalThis;
globalThis.location = {search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'};
globalThis.__TAURI_INTERNALS__ = {invoke: (/** @type {string} */ comando, /** @type {any} */ args) => invokePhoneFalso.invoke(comando, args)};
globalThis.__TAURI__ = {
  event: {
    /** @param {string} canal @param {(evento: any) => void} cb */
    listen: async (canal, cb) => {
      invokePhoneFalso.ouvintesTauri[canal] = (/** @type {any} */ carga) => cb({payload: carga});
      return () => {};
    },
  },
};

await import('../casca-real/shim-boot.mjs');
const desk = globalThis.window.desk;

test('phone: o boot desliga o host ao carregar (equivalente ao did-start-loading fiel)', () => {
  assert.ok(invokePhoneFalso.contarChamadas('casca_phone_stop') >= 1, 'o shim chamou casca_phone_stop no boot');
});

test('phoneStatus inicial é desligado e phoneStart devolve o snapshot waiting com QR', async () => {
  invokePhoneFalso.ligado = false;
  invokePhoneFalso.ultimoAddress = '__nenhum__';
  const antes = await desk.phoneStatus();
  assert.equal(antes.state, 'off');
  assert.equal(antes.qr, null);
  const ligado = await desk.phoneStart({address: '127.0.0.1'});
  assert.equal(ligado.state, 'waiting');
  assert.equal(ligado.address, '127.0.0.1');
  assert.match(ligado.url, /^http:\/\/127\.0\.0\.1:\d+\//);
  assert.equal(ligado.qr.size, 29);
  assert.deepEqual(ligado.candidates, [{name: 'test', address: '127.0.0.1'}]);
  const chamada = invokePhoneFalso.comandos.find(([nome]) => nome === 'casca_phone_start');
  assert.ok(chamada, 'o shim chamou casca_phone_start');
  assert.equal(chamada[1].address, '127.0.0.1');
  // O idioma inicial do boot segue o locale do sistema (en ou pt-BR).
  assert.match(chamada[1].lang, /^(pt-BR|en)$/);
});

test('phoneStart valida o endereço como o preload fiel (não-string vira vazio; longo rejeita)', async () => {
  await desk.phoneStart({address: 42});
  const ultima = [...invokePhoneFalso.comandos].reverse().find(([nome]) => nome === 'casca_phone_start');
  assert.equal(ultima[1].address, '');
  await assert.rejects(() => desk.phoneStart({address: 'x'.repeat(65)}), /64/);
  const volta = await desk.phoneStart();
  assert.equal(volta.state, 'waiting');
});

test('onPhoneEvent recebe status e foto do evento phone-event do Rust', async () => {
  /** @type {any[]} */
  const recebidos = [];
  desk.onPhoneEvent((/** @type {any} */ evento) => recebidos.push(evento));
  const status = {...invokePhoneFalso.snapshot(), state: 'received', count: 1, seen: true};
  invokePhoneFalso.dispararEvento('phone-event', {status});
  const foto = {bytes: [0xff, 0xd8, 0xff, 0xe0], mimeType: 'image/jpeg', name: 'foto do celular 1', orientation: 6};
  invokePhoneFalso.dispararEvento('phone-event', {photo: foto});
  assert.equal(recebidos.length, 2);
  assert.equal(recebidos[0].status.state, 'received');
  assert.deepEqual(recebidos[1].photo, foto);
});

test('phoneStop desliga e é idempotente (segunda chamada segue parada, sem erro)', async () => {
  const parado = await desk.phoneStop();
  assert.equal(parado.state, 'stopped');
  assert.equal(parado.qr, null);
  const deNovo = await desk.phoneStop();
  assert.equal(deNovo.state, 'stopped');
  const status = await desk.phoneStatus();
  assert.equal(status.state, 'stopped');
  assert.equal(status.url, '');
});
