# Resultado B.2 — Leitor PDF real sobre a casca (renderer 1.5.3 no Tauri)

## O que funciona (provado)

- A casca real (`SUMMA_NATIVO_CASCA=1`) abre o PDF sintético de 1000 páginas
  pelo caminho real do leitor da Summa 1.5.3 (`casca-real/src/pdf/pdf.mjs` e
  irmãos, pdf.js `pdfjs-dist` 6.5.438 como na Summa) e pinta a primeira
  página com glifos: captura do boot claro em `capturas/casca-pdf700-claro.png`
  (página impressa `i`, pager físico `1 / 1000`) e log `REAL desk.readPDF`.
- Salto para a impressa **700** (= física **710**) pela linha de numeração
  impressa real (Configurações → Leitores → "Numeração impressa" → campo →
  Enter): status "Impressa 700 → página 710.", pager `710 / 1000`, conteúdo
  "Capitulo 15 - pagina impressa 700". Capturas claro e escuro conferidas.
- Busca `quaterniao` real (varredura `getTextContent` + Bend `find.core`):
  contador **1/2**, ocorrência destacada na página impressa 3 (física 13).
  Capturas claro e escuro conferidas. O total é 2, não 3 — ver paridade.
- Rolagem com virtualização real (gestos de roda): a vista anda, páginas
  novas pintam sob demanda e o estado salvo registra a posição
  (`estado.json` da rodada clara: `pdfs[0].page=11, scrollY=11954` após a
  rolagem; contador da busca vira "2 ocorrências", forma `All` do Bend).
- Zoom pelo menu "Mais opções" (+): texto amplia, barra horizontal aparece e
  `estado.json` grava `zoom=1.2`. Seleção por arrasto: texto selecionado +
  botão flutuante "Citar" do `reader-selection.mjs` real. Dois painéis:
  faixa "Formulário & apoio" expande o segundo leitor lado a lado.
- Tudo dirigido pela UI real com gestos de sistema (CGEvent, `scripts/gestos.swift`):
  o `cua-driver` desta máquina é um symlink quebrado para
  `/Applications/CuaDriver.app` (ausente) — DECISÃO PARA O DUET nº 8.

## Caminho real seguido (arquivo:linha da cópia fiel 1.5.3 + evidência)

1. Boot B.1 até `window.desk.init()`; o shim B.2 devolve `library`,
   `preferred=[pdf, null]` e `state.pdfs[0]` semeado quando há PDF de partida
   (`SUMMA_NATIVO_CASCA_PDF` ou `--pdf`, resolvido no Rust em `casca_config`).
2. `loadCourse` (`casca-real/src/state.mjs:601-608`) escolhe
   `saved?.path || preferred[i]` e chama `panel.load(path, saved)`.
3. `load` (`pdf.mjs:597-603`) → `cachedPdf` (`pdf.mjs:45`):
   `window.desk.readPDF(file)` em paralelo com `loadPdfjs()`
   (`pdfjs-loader.mjs:30`, import dinâmico de `pdfjs-dist/build/pdf.mjs`);
   `getDocument({data, cMapPacked:true, worker: sharedPdfWorker})` (`pdf.mjs:50`).
   Log do boot claro/escuro: `REAL desk.readPDF "<sintético>"` (1× por rodada),
   `REAL desk.pdfjsWorker` (1× por rodada).
4. `loadPageOffset` (`pdf.mjs:422-430`) consulta `desk.pdfPageLabelsGet(path)`
   → `REAL desk.pdfPageLabelsGet` no log; `capturePageLabels` lê os
   `/PageLabels` do próprio PDF via pdf.js (`pdf-labels.mjs:49-60`) — o
   sintético tem rótulos `i–x, 1..990`, então o editor de deslocamento nasce
   desabilitado, igual à 1.5.3 com este arquivo.
5. Renderização: `render`/`renderVisible`/`renderPage` (`pdf.mjs:703-789`),
   canvas + `makeTextLayer` (`pdf-find.mjs:76-83`). Marca
   `summa:pdf-page-rendered` ao instalar o canvas (`pdf.mjs:782`).
6. Salto impresso: `goPrinted` (`pdf.mjs:381-396`) → `pdfPage.resolvePrinted`
   (Bend `pdfpageview.core`) sobre os rótulos do PDF → `goto(710)`. O status
   "Impressa 700 → página 710." é `printedFoundText` do aplicador real.
7. Busca: `find` (`pdf.mjs:499-536`) varre `pageText` página a página
   (teto de 400, `pdf.mjs:508`), conta com `findPattern` (`pdf-find.mjs:39-44`)
   e decide contador/alvo no Bend `find.core` (`activeCount`/`findTarget`/
   `occAt`, `pdf-find.mjs:119-135`): contador "1/2" é `Shown{1,2}`;
   após rolar para fora da página, "2 ocorrências" é `All{2}`.
8. Persistência: `save()` do renderer grava o snapshot completo (pdfs com
   página/zoom/scroll/rótulos por painel) no `estado.json` isolado via
   `casca_gravar_estado` — conferido no disco após rolagem e zoom.

## Chamadas `desk.*` do leitor: reais vs stub (dos logs das rodadas claro+escuro)

Reais no shim B.2 (prefixo `REAL` no log; contagem nas duas rodadas):

| Chamada | Comando Rust | Exercício provado |
|---|---|---|
| `readPDF(path)` | `ler_pdf` (base64 → `Uint8Array` no shim) | 2× (boot claro, boot escuro) |
| `pdfPageLabelsGet(path)` | `casca_rotulos_get` | 3× (carga dos dois painéis/boot) |
| `openPDF()` | `casca_abrir_pdf` | 1× (paleta "Abrir PDF no leitor em foco") |
| `pdfPageLabelsSave({path,offset})` | `casca_rotulos_save` | 0× na UI (editor desabilitado: rótulos próprios); roundtrip em teste |
| `courseLibrary()` | (cache da config no shim) | 0× (nenhum leitor em folha esperando foco) |
| `revealCourseFolder()` | — stub nomeado `{ok:true}` | não clicado |

Stub nomeado e logado (Proxy, resolve `undefined`; nunca erro opaco): todo o
resto exercitado no caminho — ouvintes `on*` do boot (44 linhas na B.1);
`connect`, `tutorWarm`, `opencodeProviders`, `opencodeStatus` (Configurações/
paleta exercitam o caminho do tutor: a coluna mostra o erro pintado pelo
renderer, "O tutor não atendeu · undefined is not an object (evaluating
'r.models')" — ver DECISÃO nº 5); `setUiScale`, `ggbBoard`, `examRound`,
`studyReviewToday`, `updateResult/ProgressState` e demais do boot.
`openDroppedPDF` e `studyNotesRead/Save` (anotações) não foram exercitados
por gesto; cairiam no mesmo stub nomeado — DECISÕES nº 3 e nº 4.

O subconjunto real foi implementado em `casca-real/shim-boot.mjs` (funções
`readPDF`, `openPDF`, `pdfPageLabelsGet/Save`, `courseLibrary`,
`revealCourseFolder`) com comandos `casca_abrir_pdf`, `casca_rotulos_get/save`
e `pdf`/`medir` no `casca_config` (`src-tauri/src/lib.rs`), espelhando os
contratos de `desk/pdf-host.cjs:16,64-93` da cópia de consulta (bytes como
`Uint8Array`, rótulos `{offset}` com teto ±1_000_000, `open-pdf` →
`{name,path}`). Testes: `tests/casca-pdf.test.mjs` (5 casos).

## Paridade com o leitor da 1.5.3 no recorte

| Item | Na 1.5.3 (Electron) | No porte B.2 (Tauri) | Evidência |
|---|---|---|---|
| Abrir material (boot) | `loadCourse` por `preferred`/snapshot | igual, mesma árvore | log `REAL readPDF`; captura boot |
| Abrir material (diálogo) | `open-pdf` com `showOpenDialog` | `openPDF` devolve o sintético configurado; sem diálogo nativo | log `REAL openPDF`; DECISÃO nº 1 |
| 1ª página pintada | pdf.js + canvas/textLayer | igual (mesmo renderer e pdf.js) | captura; marca `pdf-page-rendered` |
| Paginação impressa/física | pager físico + status impresso (`pdfview`/`pdfpageview` Bend) | igual | "Impressa: i/3", "700 → 710" nas capturas |
| Ir para impressa | `resolvePrinted` sobre `/PageLabels` ou deslocamento | igual sobre os `/PageLabels` do sintético | captura 700 claro/escuro |
| Deslocamento pessoal | `pdfPageLabelsSave` grava no estado do main | comando real em `rotulos-pagina.json` isolado; UI desabilitada com rótulos próprios (igual) | teste do shim; DECISÃO nº 9 |
| Busca + próximo | varre até 400 pp.; contador Bend `FindCount` | **idêntico, inclusive o teto**: "1/2" (a 3ª ocorrência, impressa 700, está além da página física 400 e nunca entra na varredura — nas duas) | capturas busca claro/escuro |
| Rolagem/virtualização | banda ±1/+2, retenção com orçamento | igual (mesmo código) | captura rolagem + `estado.json` |
| Zoom | −/+/Largura no menu; Ctrl+roda; atalhos | igual no menu (provado, 120%); Ctrl+roda e atalhos são o mesmo código, não gestuados aqui | captura zoom; `zoom=1.2` salvo |
| Seleção + Citar | textLayer + botão de citação | seleção provada; "Citar" aparece (enviar ao tutor é a etapa de chat, stub) | captura seleção |
| Página escura (invert) | alterna no menu Mais | mesmo código; item visível no menu, não alternado nesta prova | captura do menu Mais |
| Girar / Sumário / Capturar página | menu Mais / nav | mesmo código presente; não exercitados nesta prova (capturar página deriva para anexos do chat) | captura do menu Mais |
| Anotações (tinta) | `studyNotesRead/Save` no host | **stub nomeado** (Proxy); não exercitado | DECISÃO nº 4 |
| PDF solto (drop) | `openDroppedPDF` via `webUtils.getPathForFile` | **stub nomeado**; WKWebView não expõe caminho de `File` | DECISÃO nº 3 |
| Dois painéis | Enunciado + Formulário (apoio) | igual: 2 `PdfPanel`, o 2º recolhido na faixa e expansível | captura dois-leitores |
| Tema claro/escuro | `state.theme` + `light-dark()` | igual via `SUMMA_NATIVO_TEMA` → `?tema=` | 2+2 capturas |
| Folha "Lista 0" / vazio | sem material na matéria | igual (boot B.1 sem PDF: 44 linhas, 0 erros) | capturas B.1 + boot B.1 refeito |

Nada do renderer foi alterado: `casca-real/src/**` segue a cópia fiel da
1.5.3; as adaptações vivem no shim (antes dos módulos), nos comandos Rust e
nos caminhos do pdf.js (abaixo). A casca embutida em `casca.html` passou a
ser gerada por `scripts/gerar-shim-casca.mjs` (hash do CSP recalculado;
idempotente, ligado ao `prebuild`/`predev`).

## Medição (espírito das Etapas A)

O contrato coube em parte, com a mesma ferramenta/base (`SUMMA_NATIVO_MEDIR=1`
+ comando `emitir_evento`, o mesmo da fatia): o shim observa as marcas
`summa:*` do renderer real via `PerformanceObserver` e emite
`primeira_pintura` (de `summa:first-paint`, `main.mjs:784`) e
`primeira_pagina_pdf` (primeira `summa:pdf-page-rendered`, `pdf.mjs:782`).

| Rodada | `primeira_pintura` (epoch_ms) | `primeira_pagina_pdf` (epoch_ms) | Δ página−pintura |
|---|---|---|---|
| claro, n=1, morna | 1796948717849 | 1796948717878 | +29 ms |
| escuro, n=1, morna | 1796948878494 | 1796948878629 | +135 ms |

Limites honestos: n=1 por tema (sem dispersão mensurável), máquina
compartilhada (carga 3–5 durante as rodadas; a outra thread compilava), e o
Δ não é comparável ao Δ da Etapa A (101 ms na fatia, 36 ms na Summa 1.5.3)
pelos mesmos motivos registrados lá: os relógios de spawn seriam comparáveis,
o delta intermediário não (a fatia pinta antes de abrir o PDF; na casca real o
`first-paint` sai no fim do boot e a página pode pintar antes/depois conforme
o agendamento). Não medimos spawn→pintura aqui porque o epoch de spawn do
processo não é conhecido do renderer; as marcas `tempoMark` com `relMs`
existem no renderer (`startup-marks.mjs`) para uma rodada dedicada futura.
`rolagem_fim` **não** foi emitido: o contrato pede rolagem automática dirigida
pelo harness, e o shim não fabrica gestos no leitor real — a rolagem foi
provada por gesto de sistema com captura e estado salvo (acima). DECISÃO nº 7.

## Capturas (abertas e conferidas por mim)

- `capturas/casca-pdf700-claro.png` — impressa 700 (física 710), tema claro.
- `capturas/casca-pdf700-escuro.png` — idem, tema escuro.
- `capturas/casca-busca-claro.png` — busca `quaterniao`, contador 1/2, claro.
- `capturas/casca-busca-escuro.png` — idem, escuro.
- `capturas/casca-dois-leitores.png` — dois painéis lado a lado.
- `capturas/casca-rolagem-claro.png`, `casca-zoom-escuro.png`,
  `casca-selecao-escuro.png` — rolagem, zoom 120% e seleção com "Citar".

Lado a lado 1.5.3 × Tauri (esquerda = Tauri, direita = Summa 1.5.3 real em
cópia isolada, mesma semente de matéria/painéis/tema/idioma dos dois lados):

- `capturas/par-pdf700-claro.png` — impressa 700 (física 710), tema claro.
- `capturas/par-pdf700-escuro.png` — idem, tema escuro.
- `capturas/par-busca-claro.png` — busca `quaterniao` 1/2 com destaque, claro.
- `capturas/par-busca-escuro.png` — idem, escuro.

Crus da 1.5.3 em `capturas/summa153-pdf700-claro.png`,
`summa153-pdf700-escuro.png`, `summa153-busca-claro.png`,
`summa153-busca-escuro.png` (conferidas antes da montagem; os pares foram
abertos e conferidos depois). Como a 1.5.3 foi obtida: cópia de
`/tmp/summa-nativo-ref/desk` para `~/Library/Caches/summa-nativo/ref153-b2/`
(só leitura na origem; `npm ci` + binário do Electron baixado na cópia),
rodada com `HOME`/`LEARNING_DESK_RUNTIME`/`XDG_*` isolados sob essa pasta e
semente no formato da Etapa A (`config.json` com a matéria `Estudo (B.1)` e
os dois painéis `Enunciado`/`Formulário & apoio` da casca; `desk.json` com
`theme` claro/escuro e `uiLanguage=pt-BR`). O lançamento direto pelo binário
falhou duas vezes com `protocol` indefinido porque a sessão vazava
`ELECTRON_RUN_AS_NODE=1`; removida a variável, subiu. Não se usou a
`/Applications/Summa.app` instalada (é a 1.5.2). A cópia isolada fica fora do
commit e pode ser apagada (regenerável a partir da cópia de consulta).

Diferenças visíveis nos pares que **não** são do leitor: o título da janela
(`Summa Nativo (Tauri) — protótipo` × `Summa — Estudo (B.1) — p. 710/13`), o
nome do arquivo (semente `sintetico-1000.pdf` × `Sintetico1000.pdf`) e a
coluna do tutor (real conectada na 1.5.3 × stub desligado/erro no Tauri —
DECISÃO nº 5, agora fotografada dos dois lados). Dentro do leitor — pager,
status impresso, página, busca e contador — os estados são os mesmos.

## DECISÃO PARA O DUET (diferenças nomeadas, nunca corte aceito)

1. **`openPDF` sem diálogo nativo de arquivo.** Pergunta: o porte ganha o
   plugin de diálogo do Tauri, ou o "Abrir PDF…" segue resolvendo só o
   material configurado? Motivo: não há plugin de diálogo no porte e o recorte
   é o sintético; o formato `{name,path}` do host real foi preservado.
   Evidência: log `REAL desk.openPDF "sem diálogo nativo no porte B.2: …"`;
   fluxo exercitado pela paleta ("Abrir PDF no leitor em foco").
2. **Caminhos do pdf.js reescritos pelo shim.** Pergunta: manter o rewrite no
   shim ou empacotar os dados por outra via (resources do bundle)? Motivo: o
   loader real aponta para `node_modules/pdfjs-dist/...` (`pdfjs-loader.mjs:8,16-19`),
   mas o Tauri recusa `node_modules/` no `frontendDist` — erro de build medido
   ("The configured frontendDist includes the `[\"node_modules\"]` folder").
   O build entrega o worker em `pdfjs-worker/` e os dados em `pdfjs-dist/`
   (`scripts/copiar-pdfjs.mjs`); o shim reescreve a URL do worker (log
   `REAL desk.pdfjsWorker`, 1×/rodada) e, por precaução, buscas de dados sob
   `node_modules/pdfjs-dist/` (0 disparos nos logs: os glifos pintaram sem
   rewrite de fontes — o caminho exato do download das fontes do pdf.js nesta
   versão não foi isolado, só o resultado visual). Renderer intocado.
3. **Drop de PDF não entra.** Pergunta: o porte recebe o arquivo solto via
   plugin/diálogo nativo do SO? Motivo: `openDroppedPDF` na 1.5.3 usa
   `webUtils.getPathForFile` (preload), inexistente no WKWebView; sem esse
   caminho o drop cairia no stub nomeado do Proxy (não gestuado nesta prova).
   Evidência: `pdf.mjs:453-481` + ausência da API no WebKit.
4. **Anotações (tinta) são stub.** Pergunta: o host `studyNotesRead/Save`
   entra na etapa dona das anotações? Motivo: o recorte B.2 é abrir/ler;
   o módulo de notas (`pdf-notes.mjs:12-13`) pede esse IPC ao host.
   Evidência: nenhuma chamada exercitada por gesto; o Proxy logaria
   `STUB desk.studyNotes*` se o painel de notas fosse aberto.
5. **Coluna do tutor muda de estado quando Configurações/paleta são usados.**
   Pergunta: a etapa de chat assume o `connect` (e o formato de
   `opencodeProviders/Status`) antes de qualquer captura de paridade?
   Motivo: com os stubs atuais o renderer pinta "O tutor não atendeu ·
   undefined is not an object (evaluating 'r.models')" nas capturas claras
   (nas escuras, sem o gesto da paleta, ficou "Tutor desligado") — diferença
   visível fora do recorte do leitor, causada por stub, não pelo leitor.
   Evidência: log `STUB desk.opencodeProviders/Status`, `connect`, `tutorWarm`.
6. **Capturas lado a lado 1.5.3 × Tauri: produzidas na revisão desta etapa**
   (ver "Capturas" acima). Fica o registro do caminho para o duet conferir:
   cópia isolada do `desk` 1.5.3 com `npm ci` próprio (nunca na cópia de
   consulta), Electron 45.6.1 baixado na cópia, dados isolados por
   `HOME`/`LEARNING_DESK_RUNTIME` e semente da Etapa A com os dois painéis da
   casca. Armadilhas medidas: a Summa.app instalada é a **1.5.2** (não serve
   de fonte) e `ELECTRON_RUN_AS_NODE=1` vazado da sessão faz o binário rodar
   como Node puro (`protocol` indefinido em `main.cjs:69`). Pergunta que
   resta ao duet: o título da janela do porte (`Summa Nativo (Tauri) —
   protótipo` × `Summa — <matéria> — p. <n>`) entra na paridade de telas para
   ser alinhado na etapa dona da janela? Evidência: pares
   `capturas/par-*.png` conferidos nos dois temas.
7. **`rolagem_fim` do contrato não é emitido no caminho da casca.** Pergunta:
   o driver de rolagem do harness passa a dirigir o leitor real (scrollTop em
   passos, como na fatia), ou a medição de rolagem segue só na fatia?
   Motivo: dirigir o scroll de dentro do shim fabricaria o gesto que se quer
   medir; a rolagem real foi provada por gesto de sistema + captura + estado.
   Evidência: seção de medição acima; `casca-rolagem-claro.png`.
8. **Gestos de prova via CGEvent, não via cua-driver.** Pergunta: vale
   reinstalar o CuaDriver.app para as próximas etapas dirigirem a GUI?
   Motivo: o binário está ausente (symlink quebrado); os gestos CGEvent
   (`scripts/gestos.swift`) são gestos reais de sistema sobre a janela.
   Evidência: `~/.local/bin/cua-driver → /Applications/CuaDriver.app/...` quebrado.
9. **Busca com total 2 (não 3) é comportamento herdado, não divergência.**
   Pergunta: o teto de 400 páginas da varredura (`pdf.mjs:508`) muda no porte?
   Motivo: não mudei — é o mesmo código da 1.5.3; a ocorrência da impressa 700
   (física 710) está fora da varredura nas duas. Evidência: capturas "1/2";
   a mesma página aparece destacada no salto manual (700).
10. **O binário do cache compartilhado foi sobrescrito por outra worktree.**
    Pergunta: cada branch/etapa deve ter seu `CARGO_TARGET_DIR`? Motivo: às
    21:27 um build de outra worktree (mesmo cache `target-tauri`) substituiu
    `release/summa-nativo-tauri`; boots seguintes rodaram a casca B.1 sem B.2
    (44 linhas, nenhuma `REAL`) até o diagnóstico por `strings`/mtime.
    Reconstruí pela trava e copiei o binário para
    `~/Library/Caches/summa-nativo/casca-b2-prova/bin-b2/` para as provas.
    Evidência: mtime 21:27 no binário alheio; provas refeitas com a cópia.

## Regressão (tudo verde ao fim)

- `npm test` — 17 (B.1/fatia) + 5 (B.2) = **22 pass**, 0 fail.
- `cargo test` (pela trava) — **3 pass** (2 base64 + 1 rótulos), 0 fail.
- `npm run test:janela` — **8/8** em 38,4 s (inalterado; alvo é a fatia).
- `npm run test:atualizador` — **3/3 PASS**.
- Boot B.1 sem PDF (`SUMMA_NATIVO_CASCA=1`, pasta limpa): 44 linhas
  `SUMMA_CASCA`, **0** `SUMMA_CASCA_ERRO`, 0 `REAL` — caminho B.1 intacto.
- Builds pela trava: 2× `tauri build` EXIT=0 (`.app` 15,75 MiB + dmg) — o
  primeiro expôs a recusa do Tauri a `node_modules/` no `frontendDist`.

## Como reproduzir

```sh
python3 -I summa-nativo/comum/gerar_pdf.py ~/Library/Caches/summa-nativo/casca-b2-prova/sintetico-1000.pdf
cd summa-nativo/tauri && npm ci   # só na primeira vez
export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri
../comum/pesado.sh npm run tauri build
env SUMMA_NATIVO_CASCA=1 SUMMA_NATIVO_TEMA=claro SUMMA_NATIVO_MEDIR=1 \
  SUMMA_NATIVO_CASCA_PDF=$HOME/Library/Caches/summa-nativo/casca-b2-prova/sintetico-1000.pdf \
  SUMMA_NATIVO_CASCA_DIR=$HOME/Library/Caches/summa-nativo/casca-b2-prova/claro-1 \
  "$CARGO_TARGET_DIR/release/summa-nativo-tauri" 2>/tmp/boot-b2.log
# log: REAL desk.readPDF/pdfPageLabelsGet/pdfjsWorker; eventos de medição no stdout
# gestos/capturas: scripts/gestos.swift + scripts/janela.swift (ver capturas/)
```

## Limites honestos

- `pdfPageLabelsSave` e `courseLibrary` estão implementados e testados, mas
  não exercitados pela UI nesta prova (motivos na tabela de chamadas).
- Zoom por Ctrl+roda/atalhos, página escura, girar, sumário e capturar página
  são o código real intacto, mas não foram gestuados aqui — só zoom por menu e
  seleção por arrasto foram.
- A busca varre no máximo 400 páginas físicas (herdado): o total "1/2" é o
  comportamento fiel, não um defeito do porte.
- Medição com n=1 por tema e máquina compartilhada: serve como prova de
  caminho e ordem de grandeza do Δ, não como número de manchete.
- Disco ao fim: ~25 GB livres em `/` (limite de 25 GB atingido; nenhum build
  novo iniciado a partir daí).
