// @ts-check
/* Ordem do WebKit no boot (CI 50091256664): o shim clássico
   (`casca-real/shim-boot.mjs`) executa antes do módulo do renderer
   (`casca-real/nucleos-casca.mjs`), e o `DOMContentLoaded` pode disparar
   ANTES de `globalThis.__summaB7` existir. O ciclo de estudo só pode gravar
   `show` depois que os núcleos reais são publicados (`summa:nucleos-prontos`),
   e o batimento de 15 s não pode criar `estudoB7` vazio nesse intervalo.
   Sem a correção, o Caderno fica com 0 itens (núcleos vazios) e o `show`
   não sai. Usa o harness de boot dos testes casca-* (`semearLojasBoot`,
   `montarEstadoTravado` via `testes-janela/lojas-boot.mjs`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {INSTANTE_CONGELADO_MS} from '../scripts/semente-estado-travado.mjs';
import {bytesLojasBoot, semearLojasBoot} from '../testes-janela/lojas-boot.mjs';

/** Documento fake nomeado com a ordem de eventos do WebKit (DCL antes do módulo). */
class DocumentoFakeWebKit {
  constructor() {
    this.visibilityState = 'visible';
    this.hidden = false;
    this.readyState = 'loading';
    /** @type {Map<string, {fn: Function, once: boolean}[]>} */
    this.ouvintes = new Map();
    /** @type {string[]} */
    this.eventosDisparados = [];
  }

  /** @param {string} tipo @param {Function} fn @param {{once?: boolean}} [opcoes] */
  addEventListener(tipo, fn, opcoes = {}) {
    const lista = this.ouvintes.get(tipo) || [];
    lista.push({fn, once: opcoes.once === true});
    this.ouvintes.set(tipo, lista);
  }

  /** @param {string} tipo @param {Function} fn */
  removeEventListener(tipo, fn) {
    const lista = this.ouvintes.get(tipo) || [];
    this.ouvintes.set(tipo, lista.filter((ouvinte) => ouvinte.fn !== fn));
  }

  /** @param {string} tipo */
  disparar(tipo) {
    this.eventosDisparados.push(tipo);
    const lista = [...(this.ouvintes.get(tipo) || [])];
    for (const ouvinte of lista) {
      if (ouvinte.once) this.removeEventListener(tipo, ouvinte.fn);
      ouvinte.fn({type: tipo});
    }
  }

  /** @param {Event} evento */
  dispatchEvent(evento) {
    this.disparar(evento.type);
    return true;
  }
}

/** Invoke fake nomeado do boot isolado (lê/grava as lojas do preset em disco). */
class InvokeFakeBootEstudo {
  /** @param {string} raiz */
  constructor(raiz) {
    this.raiz = raiz;
    this.estudoDir = path.join(raiz, 'estudo');
    /** @type {[string, any][]} */
    this.chamadas = [];
  }

  /** @param {string} comando @param {any} [args] */
  async invoke(comando, args = {}) {
    this.chamadas.push([comando, args]);
    if (comando === 'casca_estudo_ler') {
      try { return readFileSync(path.join(this.estudoDir, args.nome), 'utf8'); } catch { return null; }
    }
    if (comando === 'casca_estudo_gravar') {
      writeFileSync(path.join(this.estudoDir, args.nome), args.texto);
      return null;
    }
    if (comando === 'casca_livros_listar') return [];
    if (comando === 'casca_relogio_prova') return INSTANTE_CONGELADO_MS;
    if (comando === 'casca_config') {
      return {
        dir: this.raiz, estadoJson: readFileSync(path.join(this.raiz, 'estado.json'), 'utf8'),
        pdf: null, medir: false, tutorFake: false, tutorReal: false, tutorBinario: '',
      };
    }
    if (comando === 'casca_barra_modo') return 'system';
    return undefined;
  }
}

/** Timers fake nomeados: captura o batimento de 15 s sem deixá-lo rodando. */
class TimersFakeShim {
  constructor() {
    /** @type {Function[]} */
    this.intervalos15000 = [];
  }

  /** @param {Function} fn @param {number} atraso */
  setInterval(fn, atraso) {
    if (atraso === 15000) this.intervalos15000.push(fn);
    return {unref() {}};
  }
}

/** Espera assíncrona até `condicao()` virar verdadeira (ou falha com rótulo). */
async function esperarAte(condicao, rotulo, limite = 3000) {
  const fim = Date.now() + limite;
  while (!condicao()) {
    if (Date.now() > fim) throw new Error(`tempo esgotado esperando ${rotulo}`);
    await new Promise((resolver) => setTimeout(resolver, 10));
  }
}

const GLOBAIS_DO_SHIM = ['window', 'document', 'location', '__TAURI__', '__TAURI_INTERNALS__'];

test('WebKit: DOMContentLoaded antes de __summaB7; batimento não cria estudoB7 vazio e show grava com núcleos reais', async () => {
  const raiz = mkdtempSync(path.join(tmpdir(), 'boot-nucleos-prontos-'));
  const salvos = Object.fromEntries(GLOBAIS_DO_SHIM.map((nome) => [nome, Object.getOwnPropertyDescriptor(globalThis, nome)]));
  const setIntervalReal = globalThis.setInterval;
  const invokeFake = new InvokeFakeBootEstudo(raiz);
  const documento = new DocumentoFakeWebKit();
  const timers = new TimersFakeShim();
  try {
    const antes = semearLojasBoot(raiz);
    delete globalThis.__summaB7;
    Object.assign(globalThis, {
      window: globalThis,
      document: documento,
      location: {search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'},
      __TAURI__: {event: {listen: async () => () => {}}},
      __TAURI_INTERNALS__: {
        metadata: {currentWindow: {label: 'principal'}},
        invoke: invokeFake.invoke.bind(invokeFake),
      },
    });
    globalThis.setInterval = timers.setInterval.bind(timers);

    /* 1. Shim clássico sobe com readyState=loading e __summaB7 ainda ausente. */
    await import('../casca-real/shim-boot.mjs?boot-nucleos-prontos-webkit');
    assert.equal(globalThis.__summaB7, undefined, 'shim clássico roda antes do módulo do renderer');

    /* 2. WebKit: DOMContentLoaded dispara ANTES de o módulo publicar os núcleos. */
    documento.disparar('DOMContentLoaded');
    assert.equal(globalThis.__summaB7, undefined, 'DOMContentLoaded antes de __summaB7');
    assert.equal(timers.intervalos15000.length, 1, 'shim-boot instala o batimento de 15 s');

    /* 3. Batimento antes da publicação: não pode criar estudoB7 com núcleos vazios. */
    timers.intervalos15000[0]();
    await new Promise((resolver) => setTimeout(resolver, 20));
    assert.equal(bytesLojasBoot(raiz)['study-stats.json'], antes['study-stats.json'],
      'antes da publicação nem ciclo nem batimento gravam study-stats');

    /* 4. Só então o módulo do renderer publica __summaB7 e dispara o evento. */
    await import('../casca-real/nucleos-casca.mjs?boot-nucleos-prontos-webkit');
    assert.ok(globalThis.__summaB7?.nucleos?.review, 'módulo publicou os núcleos reais em __summaB7');
    assert.ok(documento.eventosDisparados.includes('summa:nucleos-prontos'),
      'módulo disparou summa:nucleos-prontos ao publicar __summaB7');

    /* 5. Ciclo de estudo grava show com os núcleos reais. */
    const lerStats = () => JSON.parse(readFileSync(path.join(raiz, 'estudo', 'study-stats.json'), 'utf8'));
    await esperarAte(() => lerStats().meta.lifecycle?.kind === 'show', 'show do boot depois da publicação');
    const aposShow = lerStats();
    assert.equal(aposShow.meta.frozen, false, 'show do boot grava meta.frozen:false como a fiel');
    assert.equal(aposShow.meta.seen.length, 1, 'show do boot grava o 1º id em meta.seen');
    assert.equal(bytesLojasBoot(raiz)['review-schedule.json'], antes['review-schedule.json'],
      'review-schedule intacto no boot');

    /* 6. Caderno lê os itens semeados (4 no total, 2 vencendo hoje), não 0. */
    const hoje = await globalThis.window.desk.studyReviewToday();
    assert.equal(hoje.all.length, 4, 'Caderno lê os 4 itens semeados (não 0)');
    assert.equal(hoje.items.length, 2, 'Caderno lê os 2 itens vencendo no dia congelado');
    assert.equal(hoje.summary.total, 4);
    assert.equal(hoje.summary.due, 2);

    /* 7. Batimento depois da publicação funciona normalmente e grava o 2º id. */
    const antesBeat = readFileSync(path.join(raiz, 'estudo', 'study-stats.json'), 'utf8');
    timers.intervalos15000[0]();
    await esperarAte(() => readFileSync(path.join(raiz, 'estudo', 'study-stats.json'), 'utf8') !== antesBeat,
      'batimento depois da publicação gravar study-stats');
    const aposBeat = lerStats();
    assert.equal(aposBeat.meta.seen.length, 2, 'batimento acrescenta o 2º id em meta.seen');
    assert.equal(aposBeat.meta.frozen, false, 'batimento preserva frozen:false');
    assert.equal(bytesLojasBoot(raiz)['review-schedule.json'], antes['review-schedule.json'],
      'review-schedule intacto no batimento');
  } finally {
    globalThis.setInterval = setIntervalReal;
    for (const nome of GLOBAIS_DO_SHIM) {
      const descritor = salvos[nome];
      if (descritor) Object.defineProperty(globalThis, nome, descritor);
      else delete globalThis[nome];
    }
    delete globalThis.__summaB7;
    rmSync(raiz, {recursive: true, force: true});
  }
});
