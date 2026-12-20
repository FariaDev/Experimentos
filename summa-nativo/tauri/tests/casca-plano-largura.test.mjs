// @ts-check
/* Popover do Plano (`#study-plan-pop`, fatia plano-estudo-largura-pop,
   20/12): quando as ofertas renderizam o popover transborda
   `max-height:min(600px,75vh)` e a barra clássica `scrollbar-width:thin`
   ocupa 13px na WKWebView contra 11px no Chromium da fiel — `#study-plan-pop`
   (`casca-real/src/study/study-plan.css:14-18`) tem
   `width:var(--plan-pop-width); box-sizing:border-box; padding:0` e a borda
   de 1px por lado do `.nav-pop` (`casca-real/src/header.css:109-114`), então
   o conteúdo cai de 427px (440 − 2 de borda − 11) para 425px e os filhos
   diretos encolhem 2px (76 CAIXA nos dois temas). Mesmo padrão dinâmico de
   `ajustarLarguraCorpoConfig`/`ajustarLarguraCorpoBackup`
   (`shim-boot.mjs`), com gate `plataformaUsaCorrecoesWebKit`:
   - `win32` (WebView2/Chromium): não lê layout, não escreve inline e não liga
     observadores;
   - só a barra MEDIDA decide: `larguraBarra = offsetWidth - clientWidth -
     bordas`; `excesso = larguraBarra - 11` só com transbordo real e
     `larguraBarra > 11`; `darwin` e `linux` seguem o mesmo critério (o
     `win32` fica de fora pelo gate);
   - como o padding horizontal do popover é 0 e alargar o border-box mudaria
     a caixa do próprio popover (440×425 na fiel), cada filho direto recebe
     `marginRight = margemBase - excesso` (base do estilo computado antes do
     inline: 0 nas seções, 8px em `.study-plan-add`), restaurando os 427px de
     conteúdo sem tocar o border box; `overflowX:hidden` enquanto ativo evita
     a barra horizontal de 2px fora do scrollport;
   - barra <= 11 (inclusive 11px do Chromium e overlay 0), sem transbordo ou
     fechado (display:none: métricas 0) limpam o inline, sem vazamento;
   - observadores: MutationObserver no pop (conteúdo/classe/oculto) e no
     `#study-plan-menu` (`class`/`hidden`), ResizeObserver no pop e nos filhos
     diretos (campo `field-sizing:content` cresce/encolhe sem mutação) e
     resize da janela; idempotente por `dataset.shimPlanoPopLargura`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plataformaUsaCorrecoesWebKit} from '../casca-real/pre-mono-shim.mjs';

const RAIZ = new URL('../', import.meta.url);
const ler = (/** @type {string} */ rel) => readFileSync(new URL(rel, RAIZ), 'utf8');
const shim = ler('casca-real/shim-boot.mjs');
const casca = ler('casca.html');
const planoCss = ler('casca-real/src/study/study-plan.css');

/** Extrai o mapa de base e as duas funções reais do shim. */
function fontes() {
  const mapa = shim.match(/const MARGEM_BASE_FILHO_PLANO_POP = new WeakMap\(\);/);
  const fnAjustar = shim.match(/function ajustarLarguraPlanoPop\(pop, plataforma\) \{[\s\S]*?\n\}/);
  const fnAplicar = shim.match(/function aplicarAjusteLarguraPlanoPop\(plataforma\) \{[\s\S]*?\n\}/);
  assert.ok(mapa, 'MARGEM_BASE_FILHO_PLANO_POP localizada no shim');
  assert.ok(fnAjustar, 'fonte de ajustarLarguraPlanoPop localizada no shim');
  assert.ok(fnAplicar, 'fonte de aplicarAjusteLarguraPlanoPop localizada no shim');
  return {mapa: /** @type {RegExpExecArray} */ (mapa)[0], ajustar: /** @type {RegExpExecArray} */ (fnAjustar)[0], aplicar: /** @type {RegExpExecArray} */ (fnAplicar)[0]};
}

/** Monta um filho falso com a base de `margin-right` da folha e contador de escritas. */
function criarFilho({baseMargin = '0px', marginRight = ''} = {}) {
  const escritas = {marginRight: 0};
  let atual = marginRight;
  const style = {};
  Object.defineProperty(style, 'marginRight', {
    get() { return atual; },
    set(v) { escritas.marginRight += 1; atual = v; },
  });
  return {style, escritas, _baseMargin: baseMargin, dataset: {}};
}

/** Monta um popover falso com métricas clássicas (13px) ou overlay (0). */
function criarPop({
  offsetWidth = 440,
  clientWidth = 425,
  scrollHeight = 600,
  clientHeight = 525,
  borderLeft = '1px',
  borderRight = '1px',
  filhos = [],
} = {}) {
  const escritas = {overflowX: 0};
  let overflowX = '';
  const style = {};
  Object.defineProperty(style, 'overflowX', {
    get() { return overflowX; },
    set(v) { escritas.overflowX += 1; overflowX = v; },
  });
  return {
    style, escritas, dataset: {}, children: filhos,
    offsetWidth, clientWidth, scrollHeight, clientHeight,
    _borders: {left: borderLeft, right: borderRight},
  };
}

/** Janela falsa com `getComputedStyle` das bordas do pop e das margens (inline ou folha). */
function janelaFalsa() {
  return {
    getComputedStyle(el) {
      if (el._borders) return {borderLeftWidth: el._borders.left, borderRightWidth: el._borders.right};
      return {marginRight: (el.style && el.style.marginRight) || el._baseMargin || '0px'};
    },
  };
}

/** Executa `ajustarLarguraPlanoPop` real do shim com o `window` dado. */
function extrairAjustar(janela) {
  const {mapa, ajustar} = fontes();
  return new Function(
    'plataformaUsaCorrecoesWebKit', 'window',
    `${mapa}\n${ajustar}\nreturn ajustarLarguraPlanoPop;`,
  )(plataformaUsaCorrecoesWebKit, janela);
}

/** Executa `aplicarAjusteLarguraPlanoPop` real do shim em ambiente falso. */
function extrairAplicar({documento, janela, ObservadorMutacoes, ObservadorTamanho, eventos}) {
  const {mapa, ajustar, aplicar} = fontes();
  return new Function(
    'document', 'window', 'MutationObserver', 'ResizeObserver', 'plataformaUsaCorrecoesWebKit', 'registrarReal',
    `${mapa}\n${ajustar}\n${aplicar}\nreturn {aplicarAjusteLarguraPlanoPop, ajustarLarguraPlanoPop};`,
  )(documento, janela, ObservadorMutacoes, ObservadorTamanho, plataformaUsaCorrecoesWebKit, (/** @type {string} */ m) => eventos.push(m));
}

test('ajuste existe no shim com gate de plataforma e é chamado no boot; casca.html regenerado o carrega', () => {
  assert.ok(shim.includes('function ajustarLarguraPlanoPop(pop, plataforma)'), 'ajuste definido');
  assert.ok(shim.includes('function aplicarAjusteLarguraPlanoPop(plataforma)'), 'ligação dos observadores definida');
  assert.ok(shim.includes('plataformaUsaCorrecoesWebKit(plataforma)'), 'gate de plataforma presente');
  assert.ok(shim.includes('aplicarAjusteLarguraPlanoPop(plataformaAtual());'), 'ajuste chamado no boot com plataformaAtual()');
  assert.ok(shim.includes('larguraBarra - 11'), 'fórmula do excesso nomeada no shim');
  assert.ok(casca.includes('function ajustarLarguraPlanoPop(pop, plataforma)'), 'casca.html regenerado contém o ajuste');
  assert.ok(casca.includes('aplicarAjusteLarguraPlanoPop'), 'casca.html regenerado contém a ligação dos observadores');
});

test('barra clássica 13px compensa +2px (margemBase − excesso) sem alargar o border box; linux segue o mesmo gate', () => {
  const janela = janelaFalsa();
  const ajustar = extrairAjustar(janela);

  const normal = criarFilho({baseMargin: '0px'});
  const add = criarFilho({baseMargin: '8px'});
  const pop = criarPop({filhos: [normal, add]});
  assert.equal(ajustar(pop, 'darwin'), 2, 'respiro 13px − 11px = excesso 2px');
  assert.equal(normal.style.marginRight, '-2px', 'seção: margem 0px→−2px eleva a largura esticada de 425px para 427px');
  assert.equal(add.style.marginRight, '6px', '.study-plan-add: margem 8px→6px (427 − 8 − 6 = 411px, como na fiel)');
  assert.equal(pop.style.overflowX, 'hidden', 'overflow-x:hidden evita barra horizontal de 2px fora do scrollport');
  assert.equal(pop.offsetWidth, 440, 'border box do popover segue 440px');

  // Idempotência: com o inline aplicado, a base guardada evita acumular desconto.
  const antes = {normal: normal.escritas.marginRight, add: add.escritas.marginRight, overflow: pop.escritas.overflowX};
  assert.equal(ajustar(pop, 'darwin'), 2, 'segunda chamada devolve o mesmo excesso');
  assert.deepEqual(
    {normal: normal.escritas.marginRight, add: add.escritas.marginRight, overflow: pop.escritas.overflowX},
    antes,
    'valores já aplicados não são reescritos (sem laço com os observadores)',
  );

  // Barra 15px (linux clássico/outro regime): excesso 4px, sem acumular sobre o inline anterior.
  pop.clientWidth = 423;
  assert.equal(ajustar(pop, 'linux'), 4, 'linux clássico 15px compensa 4px (mesmo critério do Backup)');
  assert.equal(normal.style.marginRight, '-4px', 'base 0px−4px');
  assert.equal(add.style.marginRight, '4px', 'base 8px−4px');

  // linux com 13px (WebKitGTK) também compensa +2px.
  const normalLinux = criarFilho({baseMargin: '0px'});
  const addLinux = criarFilho({baseMargin: '8px'});
  const popLinux = criarPop({filhos: [normalLinux, addLinux]});
  assert.equal(ajustar(popLinux, 'linux'), 2, 'linux respiro 13px compensa 2px');
  assert.equal(normalLinux.style.marginRight, '-2px');
  assert.equal(addLinux.style.marginRight, '6px');
});

test('barra 11px, overlay 0px, sem transbordo ou fechado limpam o inline sem deixar resíduo', () => {
  const janela = janelaFalsa();
  const ajustar = extrairAjustar(janela);

  // Barra 11px (Chromium da fiel): não aplica e limpa resíduo anterior.
  const normal11 = criarFilho({baseMargin: '0px', marginRight: '18px'});
  const add11 = criarFilho({baseMargin: '8px', marginRight: '6px'});
  const pop11 = criarPop({clientWidth: 427, filhos: [normal11, add11]});
  pop11.style.overflowX = 'hidden';
  assert.equal(ajustar(pop11, 'darwin'), 0, 'barra 11px: sem excesso');
  assert.equal(normal11.style.marginRight, '', 'limpa inline da margem direita');
  assert.equal(add11.style.marginRight, '', 'restaura os 8px do CSS');
  assert.equal(pop11.style.overflowX, '', 'limpa overflowX inline');

  // Overlay (0px nos dois motores): não escreve nada num pop limpo.
  const normalOverlay = criarFilho({baseMargin: '0px'});
  const addOverlay = criarFilho({baseMargin: '8px'});
  const popOverlay = criarPop({clientWidth: 438, filhos: [normalOverlay, addOverlay]});
  assert.equal(ajustar(popOverlay, 'darwin'), 0, 'overlay: respiro 0');
  assert.equal(normalOverlay.escritas.marginRight + addOverlay.escritas.marginRight + popOverlay.escritas.overflowX, 0, 'overlay não escreve inline');
  assert.equal(normalOverlay.style.marginRight, '');
  assert.equal(popOverlay.style.overflowX, '');
  // Overlay com resíduo anterior também limpa.
  const popOverlaySujo = criarPop({clientWidth: 438, filhos: [criarFilho({marginRight: '-2px'}), criarFilho({baseMargin: '8px', marginRight: '6px'})]});
  popOverlaySujo.style.overflowX = 'hidden';
  assert.equal(ajustar(popOverlaySujo, 'darwin'), 0);
  assert.equal(popOverlaySujo.children[0].style.marginRight, '', 'overlay limpa resíduo');
  assert.equal(popOverlaySujo.children[1].style.marginRight, '', 'overlay limpa resíduo do add');
  assert.equal(popOverlaySujo.style.overflowX, '');

  // Sem transbordo (scrollHeight <= clientHeight): limpa mesmo com barra 13px.
  const normalCurto = criarFilho({marginRight: '-2px'});
  const popCurto = criarPop({scrollHeight: 500, clientHeight: 525, filhos: [normalCurto]});
  popCurto.style.overflowX = 'hidden';
  assert.equal(ajustar(popCurto, 'darwin'), 0, 'sem transbordo: não compensa');
  assert.equal(normalCurto.style.marginRight, '', 'sem transbordo limpa inline');
  assert.equal(popCurto.style.overflowX, '');

  // Fechado (display:none): métricas zeras → limpa e não deixa estilo residual.
  const normalFechado = criarFilho({marginRight: '-2px'});
  const addFechado = criarFilho({baseMargin: '8px', marginRight: '6px'});
  const popFechado = criarPop({offsetWidth: 0, clientWidth: 0, scrollHeight: 0, clientHeight: 0, filhos: [normalFechado, addFechado]});
  popFechado.style.overflowX = 'hidden';
  assert.equal(ajustar(popFechado, 'darwin'), 0, 'fechado: sem layout');
  assert.equal(normalFechado.style.marginRight, '', 'fechado limpa inline');
  assert.equal(addFechado.style.marginRight, '', 'fechado limpa inline do add');
  assert.equal(popFechado.style.overflowX, '', 'fechado limpa overflowX');
});

test('win32 é no-op (sem escritas nem leituras de estilo); pop nulo é seguro', () => {
  const janela = janelaFalsa();
  const ajustar = extrairAjustar(janela);

  const normal = criarFilho({baseMargin: '0px'});
  const add = criarFilho({baseMargin: '8px', marginRight: '6px'});
  const pop = criarPop({filhos: [normal, add]});
  assert.equal(ajustar(pop, 'win32'), 0, 'win32 retorna 0');
  assert.equal(normal.escritas.marginRight, 0, 'win32 não escreve marginRight');
  assert.equal(add.escritas.marginRight, 0, 'win32 não toca no add');
  assert.equal(pop.escritas.overflowX, 0, 'win32 não escreve overflowX');
  assert.equal(normal.style.marginRight, '', 'win32 mantém o estado');
  assert.equal(add.style.marginRight, '6px', 'win32 mantém o estado');
  assert.equal(pop.style.overflowX, '');
  assert.doesNotThrow(() => ajustar(null, 'darwin'), 'sem pop na página: retorno silencioso');
  assert.equal(ajustar(null, 'darwin'), 0);
});

test('observadores reagem a abrir/fechar, repintar conteúdo, redimensionar e não ligam no win32', () => {
  /** @type {Array<{alvo: any, opcoes: any, cb: () => void}>} */
  const mutacoes = [];
  /** @type {Array<{alvo: any, cb: () => void}>} */
  const resizes = [];
  /** @type {Array<() => void>} */
  const ouvintesResize = [];
  /** @type {string[]} */
  const eventos = [];
  /** @type {Array<{alvo: any}>} */
  const observados = [];
  /** @type {Array<{alvo: any}>} */
  const desobservados = [];

  class MutationObserverFalso {
    constructor(cb) { this.cb = cb; }
    observe(alvo, opcoes) { mutacoes.push({alvo, opcoes, cb: this.cb}); }
    disconnect() {}
  }
  class ResizeObserverFalso {
    constructor(cb) {
      this.cb = cb;
      this.entrada = {alvo: null, cb};
      resizes.push(this.entrada);
    }
    observe(alvo) { observados.push({alvo}); if (!this.entrada.alvo) this.entrada.alvo = alvo; }
    unobserve(alvo) { desobservados.push({alvo}); }
    disconnect() {}
  }

  const menu = {dataset: {}};
  const pop = criarPop({offsetWidth: 0, clientWidth: 0, scrollHeight: 0, clientHeight: 0, filhos: []});
  pop.closest = (/** @type {string} */ sel) => (sel === '#study-plan-menu' ? menu : null);
  const body = {dataset: {}};
  const doc = {
    body,
    querySelector(sel) { return sel === '#study-plan-pop' ? pop : null; },
  };
  const win = {
    getComputedStyle: janelaFalsa().getComputedStyle,
    addEventListener(/** @type {string} */ tipo, /** @type {Function} */ fn) { if (tipo === 'resize') ouvintesResize.push(fn); },
  };

  // win32 não liga nenhum observador nem ouvinte.
  const aplicarWin = extrairAplicar({documento: doc, janela: win, ObservadorMutacoes: MutationObserverFalso, ObservadorTamanho: ResizeObserverFalso, eventos});
  assert.equal(aplicarWin.aplicarAjusteLarguraPlanoPop('win32'), false, 'win32 retorna false');
  assert.equal(mutacoes.length, 0, 'win32 não cria MutationObserver');
  assert.equal(resizes.length, 0, 'win32 não cria ResizeObserver');
  assert.equal(ouvintesResize.length, 0, 'win32 não registra resize');
  assert.deepEqual(eventos, [], 'win32 não registra planoPopLargura');
  assert.equal(body.dataset.shimPlanoPopLargura, undefined, 'win32 não marca dataset');

  // darwin liga observadores no body/pop/menu + ResizeObserver + resize; idempotente.
  const aplicarMac = extrairAplicar({documento: doc, janela: win, ObservadorMutacoes: MutationObserverFalso, ObservadorTamanho: ResizeObserverFalso, eventos});
  assert.equal(aplicarMac.aplicarAjusteLarguraPlanoPop('darwin'), true, 'darwin retorna true');
  assert.equal(aplicarMac.aplicarAjusteLarguraPlanoPop('darwin'), true, 'segunda chamada é idempotente');
  assert.equal(mutacoes.length, 3, 'um MutationObserver no body, um no pop e um no menu');
  assert.equal(ouvintesResize.length, 1, 'um listener de resize em window');
  assert.deepEqual(eventos, ['planoPopLargura'], 'registra planoPopLargura uma vez');
  assert.equal(body.dataset.shimPlanoPopLargura, '1');
  assert.equal(pop.dataset.shimPlanoPop, '1');
  assert.equal(menu.dataset.shimPlanoPopMenu, '1');
  const obsPop = mutacoes.find((m) => m.alvo === pop);
  const obsMenu = mutacoes.find((m) => m.alvo === menu);
  assert.ok(obsPop, 'MutationObserver ligado em #study-plan-pop');
  assert.ok(obsPop.opcoes.subtree && obsPop.opcoes.childList, 'observa repintura do conteúdo');
  assert.ok(!obsPop.opcoes.attributeFilter.includes('style'), 'não observa style (sem laço com o próprio inline)');
  assert.ok(obsMenu, 'MutationObserver ligado em #study-plan-menu');
  assert.deepEqual(obsMenu.opcoes.attributeFilter, ['class', 'hidden'], 'observa abertura/fechamento e ocultação do menu');
  assert.ok(resizes[0].alvo === pop, 'ResizeObserver ligado no pop');
  assert.ok(observados.some((o) => o.alvo === pop), 'observa o pop');

  // Abrir com conteúdo e transbordo clássico (13px): compensa os filhos diretos.
  const head = criarFilho({baseMargin: '0px'});
  const add = criarFilho({baseMargin: '8px'});
  pop.children = [head, add];
  pop.offsetWidth = 440; pop.clientWidth = 425; pop.scrollHeight = 600; pop.clientHeight = 525;
  obsMenu.cb();
  assert.equal(head.style.marginRight, '-2px', 'abertura com transbordo aplica −2px na seção');
  assert.equal(add.style.marginRight, '6px', 'abertura aplica 6px no .study-plan-add');
  assert.equal(pop.style.overflowX, 'hidden');
  assert.ok(observados.some((o) => o.alvo === head) && observados.some((o) => o.alvo === add), 'ResizeObserver também nos filhos diretos');
  const escritasAposAbrir = {head: head.escritas.marginRight, add: add.escritas.marginRight, overflow: pop.escritas.overflowX};
  resizes[0].cb();
  assert.deepEqual(
    {head: head.escritas.marginRight, add: add.escritas.marginRight, overflow: pop.escritas.overflowX},
    escritasAposAbrir,
    'ResizeObserver com o mesmo valor não reescreve inline',
  );

  // Repintar o conteúdo (renderPop): filhos novos são observados e compensados; antigos desobservados.
  const head2 = criarFilho({baseMargin: '0px'});
  const add2 = criarFilho({baseMargin: '8px'});
  pop.children = [head2, add2];
  obsPop.cb();
  assert.equal(head2.style.marginRight, '-2px', 'filho novo da repintura compensado');
  assert.equal(add2.style.marginRight, '6px', 'add novo da repintura compensado');
  assert.ok(desobservados.some((o) => o.alvo === head) && desobservados.some((o) => o.alvo === add), 'filhos removidos são desobservados');
  assert.ok(observados.some((o) => o.alvo === head2) && observados.some((o) => o.alvo === add2), 'filhos novos são observados');

  // Encoger o conteúdo (sem transbordo, ex.: editar tarefa): limpa o inline.
  pop.scrollHeight = 400;
  resizes[0].cb();
  assert.equal(head2.style.marginRight, '', 'sem transbordo limpa inline');
  assert.equal(add2.style.marginRight, '', 'sem transbordo limpa inline do add');
  assert.equal(pop.style.overflowX, '', 'sem transbordo limpa overflowX');

  // Fechar o menu (display:none → métricas 0): limpa sem vazamento.
  pop.scrollHeight = 600;
  ouvintesResize[0]();
  assert.equal(head2.style.marginRight, '-2px', 'resize da janela com transbordo reaplica');
  assert.equal(add2.style.marginRight, '6px');
  pop.offsetWidth = 0; pop.clientWidth = 0; pop.scrollHeight = 0; pop.clientHeight = 0;
  obsMenu.cb();
  assert.equal(head2.style.marginRight, '', 'fechar o popover limpa a margem inline');
  assert.equal(add2.style.marginRight, '', 'fechar o popover limpa a margem do add');
  assert.equal(pop.style.overflowX, '', 'fechar o popover limpa overflowX');
});

test('CSS do Plano segue intocado (sem gutter nem barra estilizada no shim)', () => {
  assert.ok(!planoCss.includes('scrollbar-gutter'), 'study-plan.css sem scrollbar-gutter');
  assert.ok(!planoCss.includes('::-webkit-scrollbar'), 'study-plan.css sem ::-webkit-scrollbar');
  assert.ok(planoCss.includes('#study-plan-pop{'), 'regra do popover localizada');
  assert.ok(planoCss.includes('width:var(--plan-pop-width)'), 'largura fixa do popover intacta');
  assert.ok(planoCss.includes('max-height:min(600px,75vh)'), 'teto de altura do popover intacto');
});
