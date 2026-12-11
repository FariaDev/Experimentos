# RESULTADO B.11 — Fatia 11: DECISÃOs nº 6 (PNG do executor), nº 8 (figura do plot) e nº 9 (diálogo de revisão)

Fecha três DECISÃOs do `RESULTADO-B11-FATIA2.md` §4 devolvidas pelo Duet
como trabalho de porte (item B8#9 do `fase-1/PARIDADE.md`), incorporando
as 17 divergências de comportamento (B1–B17) apontadas pela revisão
read-only do diff parcial (`REVISAO-B11-FATIA11-PARCIAL.md`), respondidas
item a item na §5:

- **nº 6** — o executor da janela devolve PNG de verdade (prévia de
  atividade e figura) imprimindo numa janela escondida separada do
  medidor, com o mesmo contrato da 1.5.3; texto fiel sem imagem só nos
  casos em que a 1.5.3 também não tem print.
- **nº 8** — `ver_figura` de `plot` é desenhado e impresso pelo executor
  como a 1.5.3 desenha (markup fiel da cerca `plot` na página escondida
  da figura), inclusive o relatório de avisos e nomes removidos.
- **nº 9** — `propor_revisao` abre o diálogo de revisão do host: confirmar
  grava o pendente de verdade, cancelar/timeout não grava nada.

Fora desta fatia (fatia 12): nº 7 (runtime de peças — o aviso bloqueante
sem screenshot segue fiel) e nº 10 (`ler_pdf`/`ler_caderno`/`ler_livro`
completos). Por isso o B8#9 segue `[~]` no PARIDADE (§7).

Commits locais desta fatia (sem push, sem trailer), hashes no relatório
ao orquestrador: (1) Rust da impressão e prazos; (2) shims
impressao/figura/previsao/cartao/revisao + casca.html regenerado;
(3) shim-boot; (4) testes e scripts de prova/captura; (5) capturas;
(6) este RESULTADO + PARIDADE.

## 1. Diagnóstico fiel × porte

### Nº 6 — quem imprime o PNG no fiel

- Prévia de atividade: `desk/activity-preview.cjs:205` e `:254` —
  `capturePage` da janela escondida de medição; `:209` e `:265` — o
  screenshot `{mimeType: 'image/png', data: base64, width, height}` que
  entra no payload do executor; retorno completo em `:241`/`:265`.
- Figura: `desk/figure-preview.cjs:103` — janela escondida
  (`show: false, paintWhenInitiallyHidden: true`); `:140-168` — `draw`
  carrega a página da figura, espera `window.mesaFigure`, renderiza,
  ajusta a altura ao conteúdo e captura a janela inteira com
  `captureWithRetry` (`:64`).
- O wry 0.58.2/Tauri 2 não expõe API de captura da WebView ao JS, e
  capturar a tela exigiria a permissão TCC de gravação de tela que o
  host Electron não pede. Medido na sonda desta fatia: rasterizar em
  JS um SVG com `foreignObject` contamina o canvas no WebKit
  ("operation is insecure") — e o documento impresso é sempre um
  foreignObject de página inteira. A impressão é portanto nativa:
  janela WKWebView escondida do Rust + `takeSnapshot`, fora do medidor,
  como indica a DECISÃO nº 6. O JS só normaliza a escala (o snapshot
  sai em 2× numa tela Retina; o contrato fiel é em CSS px) redesenhando
  o PNG limpo — nunca o SVG — no canvas.

No porte, antes desta fatia: o medidor (`previsao-shim.mjs`) media altura
e erros mas nunca imprimia; o executor caía para o texto fiel sem imagem
nos três caminhos (prévia, figura, peça).

### Nº 8 — quem desenha o plot no fiel

- `desk/src/figures/figure-page.mjs:31-56` — `window.mesaFigure.render`:
  `markup(figureMarkdown(kind, source))` na raiz da página, conta
  `.plot-figure svg` (plots desenhados), recolhe `.plot-warning`,
  avisos de linha em branco/texto empilhado (svg), `removedNames` do
  HTML de saída × HTML renderizado e `contentHeight` do conteúdo + 24.
- `desk/figure-preview.cjs:119-126` — `cleanRequest`: rejeita `kind`
  fora de `plot`/`svg` e `source` vazio ou acima do teto, com os erros
  nomeados do host; `:134` — `createFigurePreview({createWindow})`.
- CSS da página fiel: `style.css` + `tutor/tutor-chat.css` inteiros
  (`desk/src/figures/figure.html:12`); variáveis `--plot-1..6`/`--plot-bg`
  em `style.css:84-85`; `.plot-figure` com margem `var(--space-3) 0` e
  svg capado em `min(100%,720px)` em `tutor/tutor-chat.css:300-301`.

No porte, antes desta fatia: `ver_figura` de `plot` devolvia só o aviso
fiel de "nada desenhado" e o SVG inline era apenas medido (nunca
impresso nem desenhado pelo executor).

### Nº 9 — quem abre o diálogo e grava no fiel

- Host: `desk/review-proposal-host.cjs:19` — `DEFAULT_TIMEOUT_MS =
  120000`; `:128` — `createReviewProposalHost`; `propose` (`:176`,
  registra o job, valida turno do aluno/dificuldade, manda o payload
  público sem caminho); `respond` (`:214`); `commit` (`:240`, grava o
  pendente aprovado/editado e devolve `{...agent, items}` — `:193`);
  `cancelAll` (`:256`); entrega recusada desanexa com `pending/window`
  (`:203`).
- Ponte: `desk/preload.cjs:557-575` — `reviewProposalRespond` +
  `onReviewProposal`/`onReviewProposalCancel` nos canais
  `review-proposal`/`review-proposal-cancel`; o `AbortSignal` do cliente
  vira `pending/cancelled` na ponte (`desk/activity-bridge.cjs:282`).
- Renderer: `desk/src/review-loader.mjs:50-53` — `openProposal` chama o
  `showProposal` fiel (`desk/src/review-proposal.mjs:31`), que abre o
  `<dialog id="review-dialog">` em modo proposta; o fechamento vira
  decisão em `proposalDecision` (`:16`) e resposta ao host em
  `finishProposal` (`:80`): `ok` sem edição aprova, `ok` editado edita,
  o resto descarta sem gravar; sem `result.items` a lista não refresca
  (`:85`).

No porte, antes desta fatia: o executor devolvia o pendente fiel
(`pending`/`timeout`) sem abrir diálogo nenhum, e a resposta do diálogo
do estudo (B.7) era um fake `accepted`/`rejected` que não gravava.

### Achado medido: CSP do shell e filho `srcdoc`

Documento filho via `srcdoc` (e `blob:`) herda a CSP do shell
(`script-src` só hashes, sem `'unsafe-inline'`): no WebKit real nenhum
script inline do filho executa — o lockdown nunca instala (setter
nativo de `innerHTML` permanece, sem `mesa-activity-policy`, raiz
vazia). Medido na sonda: `titles=Figura` mas `htmlTam=0`, `polMesa`
ausente. Trusted Types existe no filho, mas nenhum script chega para
usá-lo. Consequência de desenho (sem tocar texto fiel nenhum):

- **Prévia mede viva pelo protocolo**: o medidor grava o documento em
  `mesa-activity://` (comando `casca_atividade_doc_gravar` já existente
  em `estudo.rs`) e monta o quadro por essa URL — o mesmo desenho do
  fiel (`activity-preview.cjs` monta num iframe `sandbox` e fala com o
  runtime por mensagens; o documento da atividade em
  `desk/activity-document.cjs:51,75-77` carrega lockdown + bootstrap).
  Só mensagens `ready`/`size-changed`/console fazem a medição.
- **Figura mede e imprime estática**: variante construtora do shim
  (`estatico`) põe o `spec.html` inline na raiz, sem scripts de
  inserção — leituras de DOM funcionam sem executar script nenhum. A
  página fiel da figura (`figure.html` + `mesaFigure.render`) também
  mede sem o lockdown de atividade; mecanismos diferentes, mesmas
  saídas (markup, contagens, altura). A impressão serializa esse DOM
  estático; o snapshot nativo roda a página embrulho própria, onde os
  scripts inertes não fazem falta.
- `activity-lockdown-script.mjs` e `CSP_ATIVIDADE` intocados
  (byte-fiéis); a flag `estatico` é só do construtor do shim.

## 2. O que mudou

Renderer fiel intacto: nenhuma linha de `casca-real/src/` foi tocada
(`git status` sobre `casca-real/src/` vazio). Tudo entra por shims
novos/alterados e pelo Rust; `casca.html` regenerado via
`npm run prebuild` a cada mudança de shim.

### Nº 6 — impressora escondida nativa (`src-tauri/src/impressao.rs`, novo)

- `:20` `ROTULO_JANELA`; `:23` `validar` (SVG começando em `<?xml`/`<svg`,
  dimensões 1–4096, ≤ 8 MiB — erro nomeia o recebido e o esperado);
  `:50` `pagina_para_snapshot` (base64 `<img data:image/svg+xml>`,
  tamanho exato em px); `:63` `casca_mesa_imprimir` (macOS real;
  fora do macOS, erro nomeado). Janela WKWebView escondida, poll de
  `isLoading` (50 ms, teto 10 s), `takeSnapshotWithConfiguration` com
  `setAfterScreenUpdates(true)`, PNG validado por `conferir::validar_png`.
- `src-tauri/src/lib.rs:1084` — retorno antecipado no handler de
  fechamento para a janela de impressão: sem ele, fechar a janela
  escondida disparava o flush de saída do app no meio da impressão e o
  invoke nunca voltava (medido). `:1166` registra o comando.
- `casca-real/impressao-shim.mjs:210` `imprimir(documentoHtml, alvo)`:
  monta o documento num iframe escondido próprio (fora do medidor),
  serializa a página **inteira** em foreignObject com estilos
  computados embutidos (`:46`), bitmaps de canvas convertidos (`:73`)
  e `blob:` resolvidos para `data:` buscando na view externa (`:102`)
  — vale para prévia **e** figura. `:139` `serializarParaImagem`;
  `:167` `capturarPngNativo` normaliza a escala Retina e devolve
  base64 sem prefixo. Falha de impressão lança erro nomeado — nunca
  cai em silêncio para o texto sem imagem.
- `shim-boot.mjs:987` `obterImpressora` com `capturar` →
  `invoke('casca_mesa_imprimir')` (`:993`).

### Nº 8 — figura desenhada e impressa (`casca-real/figura-shim.mjs`, novo)

- `:20` `descreverRecebido` (espelho exato de `describeReceived`,
  `desk/src/error-detail.mjs:30`: chaves com máscara `?` para
  `/`/`~`/`[`/`]`, teto de 6 chaves com `, +N`); `:45`
  `validarPedidoFigura`, espelho do `cleanRequest` fiel (erros
  nomeados com valor recebido e formato esperado); `:76` `CSS_FIGURA`
  com as variáveis fiéis (`--plot-1..6`/`--plot-bg` light-dark de
  `style.css:84-85`, `--space-*`, teto do svg do plot em
  `min(100%,720px)`, margem `var(--space-3) 0`, svg solto com teto
  `min(100%,480px)` e altura `min(78vh,600px)` — `tutor-chat.css:300-302`);
  `:96` `montarCorpoFigura` (markup da cerca `plot`/`svg` pelo
  `figureMarkdown`/`markup` fiéis); `:113` `montarDocumentoFigura`
  (documento próprio da figura, sem os tetos de cartão);
  `:132` `contagensDoCorpo` (fallback quando a medição falha);
  `:158` `nomesDeHtml`; `:197` `montarAvisosFigura` (plots, avisos de
  cerca, nomes removidos, sobreposições).
- `casca-real/figura-publicar.mjs:11-13` publica `globalThis.__summaFigura`
  a partir do `markup` de `src/markdown.mjs`, importado em
  `renderer.mjs` (o `markup` não entra em `nucleos-casca.mjs` porque a
  resolução dos imports relativos de `markdown.mjs` só funciona no vite
  do build — medido).
- `previsao-shim.mjs:159` — `medirDocumento(html, {largura,
  sobreposicoes})` devolve plots/svgs/avisos/sobreposições/altura no
  formato do `render` fiel; `nucleos-casca.mjs` soma os ajudantes de
  figura (`plotFigure`, `figureMarkdown`, `blankLineWarning`,
  `stackedTextWarning`, `removedNames`, `overlapReport`).
- `shim-boot.mjs:1198` monta o documento da figura (variante estática)
  e `:1237` imprime; o tipo vem de `pedido.cardKind` (o Rust põe a
  rota em `kind` e o subtipo do modelo em `cardKind`). Falha de
  impressão vira `printError` no resultado preservando
  `warnings`/`removed` — nunca exceção crua ao tutor.

### Nº 6 (prévia) — medidor fiel ao pedido (`casca-real/previsao-shim.mjs`)

- `:68` `medir(spec, tema, largura)`: largura do pedido com clamp
  240–1600 e padrão 360 (a coluna do chat) — a mesma largura mede e
  imprime; `:15-16` assentamento quieto de 300 ms com teto de 3.000 ms
  (espelho do `settle` de `activity-preview.cjs:137`); `:17-18` console
  completo com os tetos fiéis (200 mensagens × 2.000 caracteres —
  `consoleOf` em `activity-preview.cjs:159-167`), nível preservado.
- `:45` `urlDoProtocolo`: monta a prévia **viva** por
  `mesa-activity://` (grava via `casca_atividade_doc_gravar`; falha de
  gravação é erro nomeado com retorno cedo, nunca medição muda) e só
  então lê `ready`/`size-changed`/console por mensagem — desenho do
  fiel, não leitura de DOM cruzada.
- `:159` `medirDocumento`: documento estático sob `srcdoc`, com espera
  de evento `load` registrada antes de pôr o `srcdoc` (o documento em
  branco já nasce `complete`) e poll de altura assentada (leituras a
  cada 60 ms, estável ≥ 120 ms, prazo nomeado).
- `cartao-atividades-shim.mjs:146` — `montarDocumentoAtividade` ganha a
  opção `{estatico: true}` (`:153-155`): `spec.html` inline na raiz,
  sem scripts de inserção; o caminho padrão (bootstrap fiel) não muda.
  `CSP_ATIVIDADE` e `activity-lockdown-script.mjs` intocados.
- `shim-boot.mjs:968` liga `gravarDocumento` (invoke) e
  `montarDocumentoEstatico`; `:1114` a largura útil do pedido vale para
  medir (`:1118`) e imprimir (`:1127`, documento estático); `:1132` o
  payload ganha `capturedHeight` e o screenshot `{width, height}`.

### Nº 9 — diálogo de revisão do host (`casca-real/revisao-shim.mjs`, novo)

- `:24` `TEXTOS_REVISAO` pt-BR/en (espelho do `message()` fiel:
  `review.error.*` e `err.bridge.badPayload` via `descreverRecebido`);
  `:127` `idioma()` escolhe o catálogo da UI.
- `:111` `criarHostRevisao`: `propor`/`responder`/`cancelarTudo`, espelho
  do host fiel (busy/pending-timeout/session, recusas de sessão livre,
  turno sem tentativa e dificuldade fora da lista, `itemPublico` sem
  caminho — `:88`). Os turnos do aluno são buscados **antes** de
  registrar o job (`:238`); falha vira log nomeado
  `turnos do aluno indisponíveis: …`, nunca `[]` silencioso.
- `:231` `propor(bruto, {signal})`: o timer do diálogo e o
  `watchAbort` só ligam **depois** da entrega (sem diálogo fantasma);
  zero entrega desanexa na hora com `pending/window`; abort desanexa
  `cancelled` com o diálogo aberto, como o fiel. `:287` `responder`
  devolve `{...agente, items}` (`salvarItem(escopo, item)` retorna a
  lista — o renderer refresca). `:327` `cancelarTudo(motivo)`.
- `shim-boot.mjs:827-833` — escopo real `{cursoId, conversaId, geracao}`
  (`cursoAtualB7()` + `sessaoB7()` + contador `geracaoRevisao`, que
  incrementa nas voltas de sessão — `:333`, `:1907`); `:1005`
  `obterHostRevisao` com `escopoAtual`, `turnosDoAluno` escopados pela
  sessão do serve e `salvarItem` do estudo; `:1050` mapa
  `controladoresRevisao` (um `AbortController` por pedido) +
  `:1975` ouvinte de `casca-mesa-cancelar` que aborta; `:1923`
  `reviewProposalRespond` roteia para o host de verdade (substitui o
  fake `accepted`/`rejected` do estudo B.7).
- `src-tauri/src/mesa.rs:26` `PRAZO_IMAGEM` de 35 s (o cliente fiel
  espera 30 s); `:32` `PRAZO_REVISAO` de 130 s (o diálogo espera 120 s;
  o cliente MCP, 135 s); `:40` `prazo_do_pedido`; `:285/:304` — a
  espera em fatias de 250 ms observa a queda do socket do cliente e
  emite `casca-mesa-cancelar`, fechando o caminho `cancelled` (B10).
- `estudo-shim.mjs:425` — `normalizarItemReview` exportado na fábrica
  para o host reusar a normalização existente.
- `src-tauri/src/janela.rs:32` — a whitelist de lados de prova ganha
  `figura11`/`revisao11` (as sondas de captura desta fatia seguem o
  padrão dos demais lados; os blocos TEMP da sonda saíram do boot ao
  fim das capturas — §3).

## 3. Sondas e saídas reais

### Lado 1.5.3 (`scripts/capturar-153-b11f11.mjs`, Electron do cache 45.6.1)

O harness usa o `createFigurePreview` fiel (`figure-preview.cjs:134`) da
cópia isolada do desk (o tarball não traz `node_modules`: `marked` e
`dompurify` **fixados nas versões exatas** do `package.json` fiel —
mesmo o lock resolvido read-only quando alcançável — entram só na
cópia, já sem o resto da árvore) e o diálogo montado com DOM/CSS fiéis +
`renderReview`/`showProposal` fiéis. Saída real:

```
figura153 tema=claro plots=1 avisos=0 removidos=0 -> capturas/casca-b11f11-figura-153-claro.png (560x324)
figura153 tema=escuro plots=1 avisos=0 removidos=0 -> capturas/casca-b11f11-figura-153-escuro.png (560x324)
dialogo153 tema=claro aberto=true -> capturas/casca-b11f11-revisao-153-claro.png
dialogo153 tema=escuro aberto=true -> capturas/casca-b11f11-revisao-153-escuro.png
```

### Lado porte (`scripts/provar-tauri-b11f11.mjs figura11|revisao11 claro|escuro`)

Bundle isolado com HOME/TMPDIR/sessão sintéticos, tema por env
(`SUMMA_NATIVO_TEMA`), `desk.log` limpo antes de cada rodada. A sonda
TEMP do boot executava o executor real (`figure-inspect` plot 560 px,
`activity-preview` 480 px com `<img>` anexado, `review-proposal` com
clique no Aprovar real `#review-form button[value="ok"]` — o seletor
do fiel, não `#review-ok`). Saídas reais (marcos do harness + log):

```
marco figura-ok: true                                  (claro e escuro)
atividadeFigura largura=560 plots=1 svgs=0 altura=300  (antes da correção srcdoc: 0/36)
previa altura=36 console=0 temPng=3856 publicada=nao   (claro; escuro temPng=3808)
marco revisao-aberta: true; marco revisao-ok: true     (claro e escuro)
revisao status=approved saved=true item=Quanto é 7 × 8?
```

O item aprovado está em disco na sessão isolada
(`estudo/review.json` e `estudo/review-schedule.json`, com
`7 × 8?`) — confirmar grava de verdade, pelo diálogo real. Os blocos
TEMP das sondas (`sondaF11` no boot, `mesaImpressaoTemp` na impressora,
`[impressao-temp]` no Rust) foram removidos depois das fotos; o script
`provar-tauri-b11f11.mjs` fica como registro de como as capturas foram
tiradas. `publicada=nao`: a publicação da prévia
(`activityPublishPreview`) falha no ambiente fake da sonda — efeito
colateral só; o PNG sai no payload (causa não diagnosticada, §6).

### Capturas (todas olhadas antes do commit)

Porte (WKWebView real, bundle da fatia):

- `capturas/casca-b11f11-figura-claro.png` — plot impresso (x²−1,
  título "Sonda fatia 11", eixos/grade) + `<img>` da prévia impressa
  ("Texto da prévia sonda") sobre o onboarding. Confere com a fiel.
- `capturas/casca-b11f11-figura-escuro.png` — idem escuro: curva clara
  sobre preto, idêntico à fiel escura. (A faixa branca abaixo do plot
  é o fundo da sonda TEMP sobre o onboarding — removido com ela; o PNG
  em si é o desenho escuro da foto fiel.)
- `capturas/casca-b11f11-revisao-claro.png` /
  `capturas/casca-b11f11-revisao-escuro.png` — diálogo "Guardar para
  revisar" aberto pelo executor, campos e chips fiéis nos dois temas.
- `capturas/casca-b11f11-revisao-aprovada-claro.png` /
  `capturas/casca-b11f11-revisao-aprovada-escuro.png` — diálogo fechado
  com o toast real "Guardado no Caderno de revisão." após o clique.

1.5.3 isolada:

- `capturas/casca-b11f11-figura-153-claro.png` /
  `capturas/casca-b11f11-figura-153-escuro.png` — PNG do
  `createFigurePreview` fiel (560×324).
- `capturas/casca-b11f11-revisao-153-claro.png` /
  `capturas/casca-b11f11-revisao-153-escuro.png` — diálogo fiel aberto.

Divergência visível nomeada: o diálogo do porte mostra o seletor
"Referência / Escolher material", ausente nas capturas fiéis — nos dois
temas. O renderer é byte-fiel, então a diferença vem do estado
alimentado (materiais/curso sintético do porte), não do markup; não
foi investigada além disso nesta fatia.

## 4. Testes

`tests/casca-impressao-b11.test.mjs` (novo, 35 testes): prévia imprime
PNG com o tema do pedido; falha de impressão lança erro nomeado e não
devolve screenshot; figura `plot` é desenhada (plots=1) e impressa
(documento inteiro, com avisos preservados quando a impressão falha);
figura `svg` sai com os nomes removidos (`<script>`, `atributo onclick`)
e impressa; `kind` inválido devolve o erro fiel sem tocar a impressora;
peça segue bloqueante sem screenshot; prévia mede na largura do pedido
e devolve console completo com níveis; assentamento quieto respeita
o settle; revisão aprovada grava no store falso (`review.json`) e
despacha pelo diálogo real (shim + estudo) devolvendo `items`;
descartada não grava; timeout do host fica `pending`/`timeout` sem
gravar e com o diálogo aberto; sessão cancela (`pending/session`) e a
resposta velha é `stale`; abort do cliente vira `pending/cancelled`
com o diálogo aberto; entrega sem ouvinte vira `pending/window`;
segundo `propor` é `busy`; sessão livre recusa; turno sem tentativa e
dificuldade inválida são descartados; escopo troca invalida a proposta;
erros em inglês saem em inglês; validação de figura e nomes removidos
unitários; `descreverRecebido` cobre os casos do fiel.

Saída real do `npm test` (depois do strip TEMP, com `casca.html`
regenerado):

```
ℹ tests 220
ℹ pass 220
ℹ fail 0
ℹ duration_ms 11837.455791
```

(185 da baseline + 35 novos.)

Saída real do `cargo test` pela trava
(`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri ../../comum/pesado.sh cargo test`, depois do strip TEMP):

```
test result: ok. 86 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 0.07s
```

(83 da baseline + 3 novos: `prazo_da_revisao_espera_o_dialogo_e_o_resto_espera_a_janela`
em `mesa.rs:404` e os dois testes de `validar` em `impressao.rs:269`.)

## 5. Resposta à revisão parcial (B1–B17, C1–C5, O1–O7)

### Figura (nº 8)

- **B1 — corrigido.** A figura imprime o documento inteiro (mesmo
  foreignObject da prévia, estilos computados embutidos) em vez de só
  o primeiro `<svg>`; plot com erro (sem svg, só `.plot-warning`)
  imprime o aviso como a janela fiel (`captureWithRetry`,
  `figure-preview.cjs:64`), e falha de impressão vira `printError`
  preservando `warnings`/`removed` no resultado em vez de exceção crua
  (`shim-boot.mjs:1237`). Teste cobre o ramo (impressora que lança).
- **B2 — corrigido.** Estilos computados embutidos no clone inteiro
  (`impressao-shim.mjs:46`): `currentColor` e `var(--plot-N)` saem
  resolvidos nos dois temas — as fotos escuras dos dois lados mostram
  eixos/textos claros e legenda sem caixa branca.
- **B3 — corrigido.** `CSS_FIGURA` (`figura-shim.mjs:76`) com as
  variáveis fiéis de `style.css:84-85`, teto `min(100%,720px)` e margem
  `var(--space-3) 0` de `tutor-chat.css:300-301`, e as regras do svg
  solto (`max-width:min(100%,480px)`, `max-height:min(78vh,600px)`).
- **B4 — corrigido.** `montarDocumentoFigura` (`figura-shim.mjs:113`)
  não passa pelos tetos de cartão (51200/65536 bytes, html vazio): o
  fiel renderiza o vazio e devolve `removed`/`contentHeight` 24. Erro
  de medição cai para `contagensDoCorpo` (`:132`) em vez de relatório
  zerado que contradiz o print.

### Prévia (nº 6)

- **B5 — corrigido.** `medir(spec, tema, largura)` (`previsao-shim.mjs:68`)
  usa a largura do pedido (clamp 240–1600, padrão 360 = coluna do chat,
  `cleanWidth` em `activity-preview.cjs:246`); medir e imprimir usam a
  mesma largura (`shim-boot.mjs:1114`).
- **B6 — corrigido.** Assentamento quieto 300 ms / teto 3.000 ms
  (`previsao-shim.mjs:15-16`), espelho do `settle`
  (`activity-preview.cjs:137`).
- **B7 — corrigido.** `consoleMessages` completo com nível certo e os
  tetos fiéis 200 × 2.000 (`previsao-shim.mjs:17-18`, `consoleOf` em
  `activity-preview.cjs:159-167`); `errors` separados, sem
  reetiquetar aviso como erro.
- **B8 — corrigido.** `blob:` vira `data:` buscando o recurso na view
  externa antes de serializar (`impressao-shim.mjs:102`) — o fiel
  resolve tudo o que a página resolveu via `capturePage`.
- **B9 — corrigido.** `PRAZO_IMAGEM` de 35 s (`mesa.rs:26`), acima dos
  30 s do cliente fiel (`mesa-activity/client.mjs:72`); medir + imprimir
  cabe no teto nos dois caminhos.

### Revisão (nº 9)

- **B10 — corrigido.** Caminho `cancelled` real: `AbortController` por
  pedido no executor (`shim-boot.mjs:1050`), o ouvinte
  `casca-mesa-cancelar` (`:1975`) aborta o job, e o Rust observa a
  queda do socket em fatias de 250 ms e emite o evento (`mesa.rs:304`).
  O tutor recebe `pending/cancelled` na hora com o diálogo aberto,
  como em `activity-bridge.cjs:282`.
- **B11 — corrigido.** `responder` devolve `{...agente, items}`
  (`revisao-shim.mjs:287`; `salvarItem` retorna a lista), espelho de
  `review-proposal-host.cjs:193` — a lista do renderer refresca ao
  salvar pelo diálogo.
- **B12 — corrigido.** Timer e watchAbort só ligam depois da entrega
  efetiva; busca de turnos lenta não abre diálogo fantasma pós-timeout
  (recheques de signal/escopo/busy antes de registrar).
- **B13 — corrigido.** Zero entrega (nenhum ouvinte) desanexa na hora
  com `pending/window`, espelho de `review-proposal-host.cjs:203`.
- **B14 — corrigido.** Escopo vivo `{cursoId, conversaId, geracao}`
  (`shim-boot.mjs:832-833`); troca de sessão incrementa a geração e a
  resposta tardia cai `stale`/`session`. `cursoId` é constante por
  desenho do porte de curso único — nomeado, não acidental.
- **B15 — corrigido.** A prova do porte refeita com o seletor real do
  fiel, `#review-form button[value="ok"]`: `revisao-aberta` +
  `revisao-ok` nos dois temas, `status=approved saved=true` e o item
  em disco (§3). O `#review-ok` não existe na 1.5.3.
- **B16 — parcial honesto.** Falha de busca não é mais engolida:
  log nomeado `turnos do aluno indisponíveis: …` e busca escopada pela
  sessão atual do serve (`revisao-shim.mjs:238`). Mas não há o store
  em memória dos últimos turnos aceitos (`student-turn.mts` fiel,
  últimos 5 por `conversationId`, sem modo de falha) — limite nomeado
  na §6: sem ele, tentativa/dificuldade reais dependem da busca, e a
  falha degrada com log em vez de sumir em silêncio.
- **B17 — corrigido.** Catálogo pt-BR/en (`TEXTOS_REVISAO`,
  `revisao-shim.mjs:24`) escolhido por `idioma()` (`:127`), espelho do
  `message()` do fiel; erro e toast no idioma da UI, com teste em en.

### Cosméticos e observações

- **C1 — corrigido.** `descreverRecebido` (`figura-shim.mjs:20`) é o
  `describeReceived` completo (`error-detail.mjs:30`), com testes dos
  casos do fiel (string longa, array, objeto com >6 chaves, máscara).
- **C2 — corrigido.** Payload inválido da revisão sai pelo
  `err.bridge.badPayload` do catálogo via `descreverRecebido`.
- **C3 — corrigido.** Screenshot com `{width, height}` e
  `capturedHeight` no payload (`shim-boot.mjs:1132`), como
  `activity-preview.cjs:265`.
- **C4 — limite nomeado.** Logs de diagnóstico do porte
  (`registrarReal impressao-*/revisao-*`) têm texto próprio, não as
  linhas `#536` do host fiel. Só observável em log, nunca ao tutor.
- **C5 — corrigido.** `capturar-153-b11f11.mjs` fixa `marked`/
  `dompurify` nas versões exatas do `package.json` fiel.
- **O1 — limite nomeado.** Postura pré-existente do medidor (B.7/B.8)
  mantida: iframes de medição sem `sandbox`. Na impressora, o
  atributo `sandbox` saiu por medida — com origem opaca o pai não lê
  `contentDocument` e a impressão nunca fica pronta; o documento já
  nasce com o lockdown da atividade. `reviewProposalRespond` não tem
  `allowSender`: mitigado pelo id opaco da proposta, fronteira de uma
  webview só (diferente do Electron, registrado).
- **O2 — registrado.** Corpo não-objeto é descartado pelo Rust e vira
  pedido vazio (erro de validação do executor) onde o fiel fecha 400
  `BAD_INPUT` na ponte. Diferença de forma; nenhum caminho novo abre
  acesso sem a trava do fiel.
- **O3 — limite nomeado.** Sem fila serial como no fiel; cada pedido
  tem iframe/mapa próprios. Diferença de desenho, corrida observável
  improvável.
- **O4 — corrigido.** Tema `dark`/`light` aceito na prévia
  (`shim-boot.mjs`, `temaPrevia`), além de `escuro`/`claro`.
- **O5 — limite nomeado.** `ehSessaoLivre` segue heurística parcial:
  na prática só `studyContext === false` bloqueia; os campos
  `freeChat`/`guestProfile`/`::free` não são produzidos pelo porte
  (segunda perna morta, como a revisão notou).
- **O6 — corrigido.** `fotografarJanela` do `provar-tauri-b11f11.mjs`
  usa o id da janela do helper (`janela.swift`), como nas fatias
  anteriores.
- **O7 — mitigado nesta fatia.** Impressora real, medidor real (via
  protocolo) e clique no diálogo real foram exercitados pelas sondas
  em WKWebView (§3) — não só pelos fakes da suíte. A suíte continua
  fake-based por desenho; a prova de comportamento real é a §3.

## 6. Limites honestos

- **Print da prévia é estático; a medição é viva.** O PNG sai do
  documento estático (`montarDocumentoEstatico`): mutações de DOM do
  `spec.js` pós-init não entram no print, onde o fiel captura a janela
  viva já inicializada. A altura/erros/console medidos vêm da prévia
  viva pelo protocolo (mesmo desenho do fiel); só o raster é pré-JS.
  Atividade cuja pintura depende de JS pós-init pode sair diferente no
  PNG — desvio nomeado, nunca silêncio: se o estático não pintar, erro
  nomeado.
- **Figura medida/impressa estática.** Sob `srcdoc` nenhum script do
  filho executa no WebKit (CSP herdada do shell, medido na §1) — por
  isso a figura usa a variante estática. `<script>` eventual no html
  da figura (gerado pelo host/renderer, nunca pelo modelo direto)
  parseia inerte e não passa pela limpeza do lockdown nesse caminho; a
  página fiel da figura também não carrega o lockdown de atividade
  (`figure.html` + `mesaFigure.render`).
- **Snapshot nativo, não `capturePage`.** O wry não expõe captura ao
  JS e a via ScreenCaptureKit exigiria TCC de gravação de tela que o
  Electron não pede — desenho consciente: janela escondida própria +
  `takeSnapshot`, escala normalizada redesenhando o PNG limpo. Fora do
  macOS o comando devolve erro nomeado.
- **Pseudo-elementos.** O snapshot nativo pinta a página embrulho
  real, então `::before`/`::after` entram como o WebKit pinta; o clone
  foreignObject é só o transporte — texto gerado por pseudo-elemento
  com recurso externo não resolvido pode faltar. Limite menor, medido
  como risco, não observado nas capturas desta fatia.
- **Turnos do aluno sem store em memória (B16).** Ver §5/B16.
- **Sessão livre heurística (O5).** Ver §5/O5.
- **`publicada=nao` na sonda.** A publicação da prévia falha no
  ambiente fake da prova; o PNG sai no payload mesmo assim. Causa não
  diagnosticada nesta fatia (efeito colateral só).
- **Seletor "Referência" no diálogo do porte.** Ver §3 — diferença
  visível entre as capturas dos dois lados, de estado alimentado, não
  investigada além do nomeado.
- **Peça (`criar_peca`)**: segue o aviso bloqueante fiel sem screenshot —
  é a DECISÃO nº 7 (runtime de peças), fatia 12. A impressora é genérica
  e já imprime qualquer documento/figura; falta o runtime, não o print.

## 7. Marca no PARIDADE

B8#9 **segue `[~]`**: as DECISÃOs nº 6, nº 8 e nº 9 ganham executor real
com teste e par de capturas citado na §3; faltam nº 7 (runtime de
peças) e nº 10 (`ler_pdf`/`ler_caderno`/`ler_livro` completos) — fatia
12. Nenhum `[x]` novo; contagem final do cabeçalho segue
**45 `[x]`, 15 `[~]`, 0 `[ ]`**. O orquestrador confere as fotos antes do
merge e pode reverter a marca.


