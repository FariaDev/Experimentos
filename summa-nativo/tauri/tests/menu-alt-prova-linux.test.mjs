// @ts-check
/* B.11 N36: prova ao vivo do menu Alt no Linux/Xvfb. Aqui fixa-se a parte
   pura (interpretação do xwininfo, geometria do conteúdo × barra visível e
   clique no conteúdo) e confere-se que o script de CI já roda os seis passos
   (autoHideMenuBar fiel: `desk-menu.cjs:122`, `main.cjs:181`,
   `sidechat-window-host.cjs:121,198`) na principal e na lateral solta. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {
  ALTURA_MINIMA_BARRA, PASSOS_MENU_ALT, coordenadaCliqueConteudo,
  descreverMedida, escolherConteudo, interpretarGeometriaXwininfo,
  interpretarIdsXwininfoTree, mesmaGeometria, normalizarIdX11,
  validarBarraVisivel,
} from '../scripts/menu-alt-prova-linux.mjs';

const RAIZ_PORT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const SAIDA_XWININFO = [
  '',
  'xwininfo: Window id: 0x3e00003 "Summa"',
  '',
  '  Absolute upper-left X:  1940',
  '  Absolute upper-left Y:  20',
  '  Relative upper-left X:  0',
  '  Relative upper-left Y:  0',
  '  Width:  1000',
  '  Height:  700',
  '  Depth:  24',
  '  Visual Class: TrueColor',
  '  Map State: IsViewable',
  '  Override Redirect State: no',
  '',
].join('\n');

const ARVORE_XWININFO = [
  'xwininfo: Window id: 0x3e00003 "Summa"',
  '',
  '  Root window id: 0x7a3 (the root window) (has no name)',
  '  Parent window id: 0x7a3 (the root window) (has no name)',
  '  2 children:',
  '  0x3e00004 (has no name): ()  1000x674+0+26  +1940+46',
  '     1 child:',
  '     0x3e00006 (has no name): ()  4x4+0+0  +1940+46',
  '  0x3e00005 (has no name): ()  1x1+0+0  +1940+20',
  '',
].join('\n');

test('menu-alt: normalizarIdX11 iguala o decimal do xdotool ao hex do xwininfo', () => {
  assert.equal(normalizarIdX11('0x3E00003'), '0x3e00003');
  assert.equal(normalizarIdX11('65011715'), '0x3e00003');
  assert.equal(normalizarIdX11(String(0x3e00003)), '0x3e00003');
  assert.equal(normalizarIdX11('0x0003e00003'), '0x3e00003');
  assert.equal(normalizarIdX11('nome-qualquer'), 'nome-qualquer');
});

test('menu-alt: xwininfo -id vira geometria absoluta e Map State, com erro nomeado', () => {
  assert.deepEqual(interpretarGeometriaXwininfo(SAIDA_XWININFO, '0x3e00003'), {
    x: 1940, y: 20, width: 1000, height: 700, mapState: 'IsViewable',
  });
  assert.throws(
    () => interpretarGeometriaXwininfo('xwininfo: Window id: 0x1', '0x1'),
    /xwininfo -id 0x1 recebido sem Absolute upper-left X.*esperado saída completa do xwininfo/,
  );
});

test('menu-alt: xwininfo -tree devolve os descendentes sem repetir a raiz nem o Parent window id', () => {
  assert.deepEqual(interpretarIdsXwininfoTree(ARVORE_XWININFO, '0x3e00003'), [
    '0x3e00004', '0x3e00006', '0x3e00005',
  ]);
  assert.deepEqual(interpretarIdsXwininfoTree(ARVORE_XWININFO, '65011715'), [
    '0x3e00004', '0x3e00006', '0x3e00005',
  ]);
});

test('menu-alt: escolherConteudo pega o filho WebKit de maior área e ignora auxiliar e não visível', () => {
  const janela = {id: '0x3e00003', x: 1940, y: 20, width: 1000, height: 700, mapState: 'IsViewable'};
  const candidatos = [
    {id: '0x3e00005', x: 1940, y: 20, width: 1, height: 1, mapState: 'IsViewable'},
    {id: '0x3e00004', x: 1940, y: 46, width: 1000, height: 674, mapState: 'IsViewable'},
    {id: '0x3e00006', x: 1940, y: 46, width: 4, height: 4, mapState: 'IsViewable'},
    {id: '0x3e00007', x: 1940, y: 20, width: 1000, height: 700, mapState: 'IsUnmapped'},
    {id: '0x3e00003', x: 1940, y: 20, width: 1000, height: 700, mapState: 'IsViewable'},
  ];
  assert.deepEqual(escolherConteudo(janela, candidatos), {
    id: '0x3e00004', x: 1940, y: 46, width: 1000, height: 674,
    topoRelativo: 26, altura: 674, largura: 1000, area: 674000,
  });
  assert.equal(escolherConteudo(janela, candidatos).topoRelativo, 26, 'barra de 26 px acima do conteúdo');
  assert.throws(
    () => escolherConteudo(janela, [candidatos[0]]),
    /xwininfo -tree da janela 0x3e00003 recebido .*esperado um filho de conteúdo visível/,
  );
});

test('menu-alt: validarBarraVisivel exige encolher e descer a mesma altura mantendo a base', () => {
  const oculta = {topoRelativo: 0, altura: 700, largura: 1000};
  const visivel = {topoRelativo: 26, altura: 674, largura: 1000};
  assert.deepEqual(validarBarraVisivel(oculta, visivel), {
    deltaAltura: 26, deltaTopo: 26, alturaBarra: 26,
  });
  assert.equal(ALTURA_MINIMA_BARRA, 8);
  assert.equal(mesmaGeometria(oculta, {topoRelativo: 1, altura: 699, largura: 1000}), true, 'tolerância de 1 px');
  assert.equal(mesmaGeometria(oculta, visivel), false);

  /* Sem a barra (oculta → oculta) reprova. */
  assert.throws(() => validarBarraVisivel(oculta, oculta), /encolheu 0 px \(esperado >= 8 px/);
  /* Barra visível mas conteúdo só encolhendo sem descer (ou o contrário) reprova. */
  assert.throws(
    () => validarBarraVisivel(oculta, {topoRelativo: 0, altura: 674, largura: 1000}),
    /desceu 0 px.*deslocamento 0 px difere do encolhimento 26 px/,
  );
  assert.throws(
    () => validarBarraVisivel(oculta, {topoRelativo: 26, altura: 700, largura: 1000}),
    /encolheu 0 px.*difere/,
  );
  /* Base mudou (como se a janela tivesse mudado de tamanho) reprova. */
  assert.throws(
    () => validarBarraVisivel(oculta, {topoRelativo: 26, altura: 650, largura: 1000}),
    /base do conteúdo mudou de 700 px para 676 px/,
  );
});

test('menu-alt: coordenadaCliqueConteudo mira o meio do conteúdo visível e recusa ponto fora', () => {
  const janela = {x: 80, y: 60, width: 1000, height: 700};
  assert.deepEqual(
    coordenadaCliqueConteudo(janela, {x: 80, y: 86, width: 1000, height: 674}),
    {x: 500, y: 363},
  );
  assert.deepEqual(
    coordenadaCliqueConteudo({x: 1940, y: 20, width: 400, height: 800},
      {x: 1940, y: 46, width: 400, height: 774}),
    {x: 200, y: 413},
  );
  assert.throws(
    () => coordenadaCliqueConteudo(janela, {x: 1080, y: 86, width: 100, height: 100}),
    /esperado ponto dentro do conteúdo visível e da janela/,
  );
});

test('menu-alt: descreverMedida traz topo, altura, largura e janela de conteúdo', () => {
  assert.equal(
    descreverMedida({id: '0x3e00004', x: 1940, y: 46, width: 1000, height: 674, topoRelativo: 26, altura: 674, largura: 1000, area: 674000}),
    'topo=26 altura=674 largura=1000 janelaConteudo=0x3e00004',
  );
});

test('menu-alt: PASSOS_MENU_ALT lista os seis passos exigidos do autoHideMenuBar', () => {
  assert.deepEqual([...PASSOS_MENU_ALT], [
    'barra oculta ao nascer',
    'Alt solto mostra',
    'Alt de novo esconde',
    'Alt+outra tecla não mostra',
    'com a barra visível, clique no conteúdo esconde',
    'com a barra visível, perda de foco esconde',
  ]);
});

test('menu-alt: o script de CI prova os seis passos com xdotool nos dois papéis (principal e sidechat)', () => {
  const script = readFileSync(path.join(RAIZ_PORT, 'scripts/prova-dois-monitores-linux.mjs'), 'utf8');
  for (const frase of [
    'passo="barra oculta ao nascer"',
    'passo="Alt solto mostra"',
    'passo="Alt de novo esconde"',
    'passo="Alt+outra tecla não mostra"',
    'passo="clique no conteúdo esconde"',
    'passo="perda de foco esconde"',
  ]) {
    assert.ok(script.includes(frase), `o script de CI contém ${frase}`);
  }
  assert.match(script, /provarMenuAltJanelaPrincipal\(/);
  assert.match(script, /provarMenuAltJanelaSidechat\(/);
  assert.match(script, /SUMMA_NATIVO_LADO_PROVA:\s*'detach'/, 'a lateral solta abre pela sonda detach, sem novo workflow');
  assert.match(script, /execFileSync\('xdotool', \['search', '--onlyvisible', '--pid'/, 'xdotool é filtrado pelo pid lançado');
  assert.match(script, /getwindowfocus recebido .*esperado a janela/, 'confere o foco na janela provada');
  assert.match(script, /mousemove', '--window', idJanela/, 'o clique é relativo à janela provada');
  assert.match(script, /xwininfo', \['-id', hex, '-tree'/, 'mede a geometria do conteúdo no X11, não só o log');
  assert.match(script, /await provarMenuAltLinux\(binario\)/, 'o caso roda no script que o workflow já chama');
});
