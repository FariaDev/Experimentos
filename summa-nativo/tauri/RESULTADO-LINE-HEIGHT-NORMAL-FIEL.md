# RESULTADO — line-height `normal` fiel no porte (fatia line-height-normal-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/fix-pastas-2`,
branch `t3/line-height-normal-fiel`, base fase-1 `93fc7629`. Fatia de
implementação da **opção A** do `RESULTADO-LINE-HEIGHT-NORMAL.md`
(branch `t3/sobre-par`, `ef8c6be0`): no porte, regras explícitas de
`line-height` no shim (nunca `casca-real/src`) que reproduzem a altura
`normal` da fiel para cada tamanho da escala usado no diálogo Sobre,
seguindo o padrão da fatia altura-linha
(`aplicarEstilo*LineHeight` em `casca-real/shim-boot.mjs`, override
escopado, idempotente, com log `REAL`; regras da fatia em
`RESULTADO-ALTURA-LINHA.md`, shim:1787–1977). Nada de inline por
elemento (opção B rejeitada); o KaTeX (`.katex` com `line-height:1.2`)
e as regras da fiel que já declaram `line-height` ficam fora. Só o
shim e `casca.html` (pelo gerador) mudaram; `casca-real/src`,
`ESTADO.md`, `PARIDADE.md` e sementes intocados; `~/Developer/summa`
só foi lido (fiel de consulta); todo lançamento de app/fiel usou
`scripts/isolamento-captura.mjs` com base temporária, 1 tela
(`NSScreen.screens.count = 1` conferido), sem rede real e sem dados
reais; sem subagentes, sem `git stash`, sem push, sem trailer.

## Progresso (linhas datadas)

- 2026-12-17 13:25 — Arquivos trazidos de `origin/t3/sobre-par`
  (`ef8c6be0`, só roteiro e dependências, citados no commit):
  `scripts/capturar-par-sobre.mjs` (roteiro do par do Sobre, r2 =
  fiel em modo instalado/oficial) e o que ele importa e não existia
  aqui: `scripts/sobre-par-apoio.mjs`, `scripts/sobre-par-recorte.mjs`
  (`captura-cdp.mjs`, `estrutural.mjs`, `isolamento-captura.mjs`,
  `semente-estado-travado.mjs` já vinham na base); o analisador
  `scripts/analisar-line-height-normal.mjs` e as duas tabelas medidas
  que ele lê (e o teste confere):
  `capturas-line-height-normal/fiel.json` (Chromium da fiel) e
  `porte-webkit.json` (WKWebView).
- 2026-12-17 13:27 — Override `aplicarEstiloSobreLineHeight` no shim
  (`casca-real/shim-boot.mjs:1998`, chamada no boot em `:4296`), com
  as regras da seção "Regras aplicadas"; `casca.html` regenerado pelo
  gerador (CSP `sha256-HXZrW3ic5YDbQPZCRXP0ooDpxFfU56Bk8YRdc9V8o4A=`),
  2ª execução `shim inalterado`.
- 2026-12-17 13:29 — Teste novo `tests/casca-sobre-line-height-normal.test.mjs`:
  vermelho sem o override (3 falhas com o bloco removido do shim e
  `casca.html` regenerado), verde com ele (4/4) — mesmo arquivo de
  antes/depois, sem `git stash`.
- 2026-12-17 13:29 — Ambiente para o build: `uptime` load 2.73 (< 8);
  disco `/` 47.897.288 KiB livres (≥ piso de 25 GB do
  `build-macos-assinado.sh`); `CARGO_TARGET_DIR` compartilhado em
  `~/Library/Caches/summa-nativo/target-tauri`. Build iniciado pela
  trava `./scripts/build-macos-assinado.sh` (log em
  `~/Library/Caches/summa-nativo/line-height-fiel/build.log`).

## Regras aplicadas (só no shim, escopadas em `#about-dialog`)

Valores da tabela medida (`capturas-line-height-normal/fiel.json` ×
`porte-webkit.json`, Plex Sans/Mono: asc 1,025·s + desc 0,275·s, o
Chromium arredonda cada um ao meio px mais próximo e soma, o WebKit ao
inteiro): **12px → 16px na fiel × 15px no porte; 11px → 14,5px × 14px;
13px → 17px nos dois (sem regra)**. Só seletores do Sobre cujo
computado na fiel é `normal` — cada um é a regra de
`casca-real/src/help-about.css` que declara o `font-size` sem
`line-height` no mesmo bloco:

- 12px (`--fs-sm`): `.about-lead` (`help-about.css:123`),
  `.about-update .update-text` (`:137`), `.about-notice .update-text`
  (`:192`), `.about-notice .notice-btn` (`:193`),
  `.about-installer-switch button` (`:186`), `.about-section-head h3`
  (`:208`), `.component-head` (`:214`), `.component-link,`
  `.component-update` (`:225`), `.run-line` (`:233`),
  `.about-credits h3` (`:244`), `.about-by` (`:250`).
- 11px (`--fs-xs`): `.component-ahead` (`:227`), `.component-wait`
  (`:228`), `.run-command` (`:234`, mono), `.update-notes` (`:187`),
  `.about-repo` (`:246`).

Fora (computado na fiel não é `normal`): `.about-name` (22px/1.2,
`:122`), `.about-origin` (11px/1.5, `:126`), `.update-icon`
(12px/1, `:132`), `.component-hint` (11px/1.45, `:223`), `.run-warn`
(11px/1.45, `:235`), `.about-credits ul` (12px/1.6, `:245`),
`.about-license` (11px/1.5, `:248`), `.run-output`
(`var(--fs-xs)/1.5`, `:238`); os botões `.guide-link` do rodapé
herdam 13px do diálogo (17px nos dois motores). Fora do diálogo:
`#update-panel` (`:172`) e `#update-panel-actions button` (`:184`)
são o popover do atualizador e os avisos do cabeçalho — donos
próprios, intocados aqui.

**Escopo em `#about-dialog`** (a diferença do relatório, que listava
`.component-head` etc. sem escopo): `.component-*`, `.update-text`,
`.update-notes` e `.about-notice` também existem nos avisos de
atualização do cabeçalho e no painel do atualizador
(`updatenotice.core.js`/`settingsview.core.js`); o prefixo com id
garante que só a tela Sobre muda nesta fatia e não invade os donos
próprios das outras.

- 2026-12-17 13:31 — Build pela trava concluído
  (`./scripts/build-macos-assinado.sh` → `comum/pesado.sh`; `.app`
  25,70 MiB + `.dmg`, sem notarização por falta de credenciais);
  `.app` copiado logo após o build para
  `~/Library/Caches/summa-nativo/line-height-fiel/Summa.app` (md5 do
  binário `c63fc384bbbeb2dcae7f47717800ebfe`, Info.plist
  2026-12-17T16:31:38.351Z); `dist/casca.html` embutido carrega
  `shim-sobre-line-height`. Disco em `/` após o build:
  46.848.180 KiB livres.
- 2026-12-17 13:33 — Recaptura do par do Sobre r2, tema claro, pelo
  roteiro trazido (`SUMMA_PORTE_APP=…/line-height-fiel/Summa.app node
  scripts/capturar-par-sobre.mjs claro depois`; fiel em modo
  instalado/oficial pelo marcador em cache do ref153; 1 tela;
  `NSScreen.screens.count = 1`; sem rede real). Estado travado
  `plano-congelado` com `hashDeclarado = hashFiel = hashPorte =
  1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568`
  (`valido=true`). Resultado na seção "Prova antes/depois".
- 2026-12-17 13:34 — `node scripts/analisar-line-height-normal.mjs`
  rodado antes e depois da recaptura (seção "Análise dh").
- 2026-12-17 13:35 — Gates: gerador 2× (`shim inalterado`), `npm
  test` 1151/1154 (0 falhas, 3 pulados), `npm run check` (434
  arquivos; guarda-sementes ok), `npm run verify:fidelidade` (673
  arquivos). Nenhum processo do app/fiel ficou de pé; `target-tauri`
  só tem `release` (não havia `debug` para apagar; `release`
  intocado).

## Prova antes/depois (par do Sobre r2, tema claro)

**Antes** (versionado no branch `origin/t3/sobre-par`,
`capturas-par-sobre/r2-claro-*`, fiel e porte sem a correção):
- `r2-claro-estrutural.txt`: **18 falhas** — 17 `CAIXA` + 1 `ESTILO`
  (oklab do ícone `warn`); diálogo `fiel=[280,153,540,362]` ×
  `porte=[280,155,540,358]` (−4px: `.about-head` 99×98, `.about-body`
  165×162, linhas de componente 58×57 e 59×58, `p.update-text`
  16×15); `p.about-lead` 16×15, `h3` 16×15, `.component-head` e os 6
  spans 16×15, `.about-by` 16×15.
- `r2-claro-pixel.json` (recorte do diálogo): **35.121 px diferentes
  (4,492%)** de 781.920.
- Análise: `r2-claro-lado.json` — 193 pareadas, **18 caixas normais,
  18 com dh −1** (9 no diálogo + 9 no fundo), 36 com qualquer dh≠0.

**Depois** (esta fatia, `capturas-par-sobre/depois-claro-*`, app md5
`c63fc384bbbeb2dcae7f47717800ebfe`):
- `depois-claro-estrutural.txt` (escopo `body>dialog:nth-of-type(9)`):
  **1 falha** — só o `ESTILO` oklab do fundo do ícone `warn`
  (`fiel=oklab(0.665845 0.0827062 0.133972 / 0.22)` ×
  `porte=oklab(0.66584 0.082678 0.133963 / 0.22)`), a mesma cor
  efetiva já classificada como `serializacao` no
  `RESULTADO-SOBRE-PAR.md` (deltas sRGB 0). **Zero `CAIXA`**, zero
  avisos de métrica. Diálogo **`fiel=[280,153,540,362]` ×
  `porte=[280,153,540,362]`** — os 4px voltaram (`.about-head` 99px,
  `.about-body` 165px).
- Caixas `normal` dentro do diálogo: **0** (eram 9 folhas + o
  `p.update-text` em cascata). Conferido com o classificador de
  `analisar-line-height-normal.mjs` sobre o par novo: `dentro: 0`.
  As 9 caixas normais que sobram no par são todas do fundo, fora do
  recorte (cabeçalho: "Estudo (B.1)", GeoGebra, Livros, Plano,
  "· agora…", "Buscar…", "Sessão de 14/12, 12:00", "Conferir", "RAD")
  — donos próprios de outras fatias, intocadas.
- `depois-claro-pixel.json` (recorte do diálogo): **1.013 px
  diferentes (0,130%)** de 781.920 — 34× menos que o antes; o resíduo
  não foi inspecionado pixel a pixel (esperado: antialiasing de fonte
  entre motores + o ícone `warn`).
- PNGs lidos: `depois-claro-recorte-fiel.png` e
  `depois-claro-recorte-porte.png` — diálogo idêntico no conteúdo,
  linhas e rodapé nas mesmas posições (só o tom do fundo do `!` muda
  pela serialização oklab).

## Análise dh (`scripts/analisar-line-height-normal.mjs`)

- Relatório do branch `t3/sobre-par` (150 telas com despejo
  estrutural, incluindo os 4 pares do Sobre): 108.084 linhas
  pareadas, 2.192 caixas normais puras, **1.752 com dh≠0 (todas −1)**,
  440 sem dh.
- Base desta worktree sem os pares do Sobre (rodado antes da
  recaptura): 146 telas, 107.320 pareadas, 2.120 normais, **1.680 com
  dh≠0**, 440 sem dh.
- Depois da recaptura (147 telas; saída em
  `capturas-line-height-normal/analise-telas.{json,txt}`): 107.513
  pareadas, 2.129 normais, 1.689 com dh≠0, 440 sem dh. Linha do par
  novo: `capturas-par-sobre depois-claro-<lado>.json 193 9 9 0 13` —
  as 9 normais/9 com dh são as do fundo; **0 dentro do diálogo**.
  Observação de leitura: o classificador só conta como "normal" a
  caixa que casa a previsão dos dois motores (16×15); depois da
  correção as caixas do diálogo medem 16 nos dois lados e saem da
  classe (como qualquer elemento com `line-height` explícito), em vez
  de virarem "sem dh".

## Gates (saídas reais)

- Gerador 2× (`node scripts/gerar-shim-casca.mjs`): 1ª
  `CSP sha256-+hdoGmHvux/iW8AYWhJCPKwY4tXHUpGfcCUxNzrBjUo= ->
  sha256-HXZrW3ic5YDbQPZCRXP0ooDpxFfU56Bk8YRdc9V8o4A= (3 ocorrências)`;
  2ª e seguintes `gerar-shim-casca: shim inalterado
  (sha256-HXZrW3ic5YDbQPZCRXP0ooDpxFfU56Bk8YRdc9V8o4A=)`.
- Teste novo `node --test tests/casca-sobre-line-height-normal.test.mjs`:
  vermelho sem o override (bloco removido do shim e casca regenerado:
  3 falhas — override ausente, regra contra a tabela, casca sem as
  regras; o 4º, que confere o CSS da fiel intocado, segue verde);
  verde com o override: **4/4**. Também
  `tests/casca-altura-linha.test.mjs` 5/5.
- `npm test`: `tests 1154 / pass 1151 / fail 0 / skipped 3`.
- `npm run check`: `check: sintaxe ok em 434 arquivos`;
  `guarda-sementes: ok — … 62 entrada(s) na allowlist conferem; 148
  declarações no módulo travado`.
- `bash -c 'npm run verify:fidelidade'`: `verify:fidelidade: ok — 673
  arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.

## Telas que mudam e precisam de recaptura

- **Muda só a tela Sobre** (diálogo `#about-dialog`), nos dois temas:
  as regras estão escopadas em `#about-dialog` porque `.component-*`,
  `.update-text`, `.update-notes` e `.about-notice` também existem nos
  avisos de atualização do cabeçalho e no painel do atualizador; o
  prefixo com id impede vazamento. Nenhuma das outras 146 telas
  versionadas tem `#about-dialog` aberto nos despejos estruturais.
- Recapturada aqui: **Sobre r2 claro** (`capturas-par-sobre/depois-claro-*`).
- Pendente de recaptura: **Sobre escuro** (mesmas regras de CSS;
  esperado `[280,153,540,362]`, 0 `CAIXA`, 1 `ESTILO` oklab) e, se a
  suíte do Mac quiser fechar os pares antigos do branch `sobre-par`,
  `capturas-par-sobre/{claro,escuro,r2-escuro}-*`.
- As demais telas com dh −1 por `line-height: normal` continuam como
  estavam (a lista completa por tela é a seção 2 do
  `RESULTADO-LINE-HEIGHT-NORMAL.md` do branch `t3/sobre-par`); cada
  fatia de tela fecha a sua lista, ou abre a fatia B (passe global por
  elemento, rejeitada aqui).

## Lacunas / o que não foi verificado

- Tema escuro não foi recapturado nesta fatia (a regra CSS não depende
  de tema; o par claro prova o mecanismo).
- `#update-panel` (`help-about.css:172`) e `#update-panel-actions
  button` (`:184`) — popover do atualizador, fora de `#about-dialog` —
  também computam `normal` na fiel (12px → 16px) e ficaram fora;
  idem os avisos `.about-notice` do cabeçalho/Configurações. Donos
  próprios.
- STIX não entrou: no Sobre só aparece no `.about-name` (22px/1.2
  explícito); KaTeX fora (1.2 explícito).
- O classificador do `analisar-line-height-normal.mjs` não marca as
  caixas corrigidas como "sem dh" (ver seção "Análise dh"); a prova
  dentro do diálogo é a contagem `dentro: 0` e o `estrutural` com 0
  `CAIXA`.
- O resíduo de pixel do recorte (1.013 px, 0,130%) não foi
  inspecionado pixel a pixel.
- `target-tauri/debug` não existia (o `CARGO_TARGET_DIR` compartilhado
  só tinha `release`); nada foi apagado e o `release` ficou intocado.
- `npm test`/`check`/`verify:fidelidade` rodaram nesta worktree com o
  symlink de `node_modules` do fase-1 (sem `npm install`); o build
  Vite/Tauri resolveu o symlink sem problema.

- 2026-12-17 13:50 — Gerador `scripts/gerar-line-height-normal.mjs` (`@ts-check`, funções puras
  + casca CLI) lê `casca-real/src/**/*.css` (46 folhas; cópia fiel 1.5.3 intocada),
  tokens `--fs-*` de `casca-real/style.css` e a tabela medida
  (`capturas-line-height-normal/fiel.json` × `porte-webkit.json`); saída
  versionada `casca-real/line-height-normal-gerado.mjs` (323 regras em 30
  arquivos). Shim aplica em `#shim-line-height-normal` (`aplicarEstiloLineHeightNormal`,
  log `lineHeightNormal`); o bloco à mão do Sobre foi removido (as 17 regras
  do Sobre saem do gerador). Testes novos `tests/gerar-line-height-normal.test.mjs`
  (8) e `tests/casca-sobre-line-height-normal.test.mjs` atualizado (4); vermelho
  real intermediário de `casca.html desatualizado` ao regenerar o módulo antes
  do shim, verde 13/13 depois; `gerar-shim-casca` 2× (`shim inalterado`,
  CSP `sha256-+SlwqjjdFMZNe03Elr6lrOsTYATXtza4UE8Wo3EefGs=`).
- 2026-12-17 13:53 — Build pela trava (`./node_modules/.bin/tauri build … --bundles app`
  via `comum/pesado.sh`, 1m09s, log `line-height-gerador/build.log`): `.app`
  25,72 MiB, binário md5 `e87723f08df6753556b3d67248ebea0e` (2ª build 14:09
  após a correção de cascata abaixo, `build2.log`), copiado para
  `~/Library/Caches/summa-nativo/line-height-gerador/Summa.app`; sem `.dmg`,
  `release` preservado, `target-tauri/debug` não existia.
- 2026-12-17 14:05 — Primeira prova de Plano mostrou regressão real do gerador
  (global `h2{line-height:18.5px}` vazava para `.review-head h2` de 13px,
  +2px de CAIXA em “Caderno de revisão”); parei, acrescentei ao gerador a
  poda de vazamento por especificidade/refino de seletor (regra mais específica
  que não emite protege/derruba a de baixo) e a heurística de tag por sufixo
  (`-label` etc.), regenerei o módulo e rebuildei (`build2.log`, md5 final
  `e87723f08df6753556b3d67248ebea0e`). Também backportei ao roteiro existente
  `capturar-par-plano-checkbox.mjs` o argumento `-AppleShowScrollBars
  WhenScrolling` (de `1b887720`), porque o mouse conectado dá calha clássica
  11×13px e 77 CAIXA falsos de 2px; com overlay os dois lados medem igual.
- 2026-12-17 14:16 — Recapturas finais isoladas (1 tela conferida, sem rede real,
  `isolamento-captura.mjs`, estado travado hash `1b5ce580…57568` válido nos dois
  lados): Plano checkbox claro (`capturar-par-plano-checkbox.mjs claro gerador`),
  Estatísticas claro (`capturar-par-estatisticas-relogio.mjs claro`, pair novo em
  `capturas-line-height-normal-gerador/`), Sobre claro e escuro
  (`capturar-par-sobre.mjs claro|escuro gerador`). Sem CAIXA nova em nenhuma;
  `analisar-line-height-normal.mjs` rodado depois (151 telas; pares novos
  zeraram os dh −1 das três famílias e do Sobre). Gates finais verdes abaixo.

## Gerador 17/12

### Heurística (pura em `scripts/gerar-line-height-normal.mjs`)

- Lê as 46 folhas de `casca-real/src/**/*.css` (idênticas à 1.5.3) em ordem
  determinística de caminho, com recursão em `@media`, `@container`,
  `@supports`, `@layer`, `@starting-style` e `@scope` (contexto preservado no
  CSS gerado); `@font-face`, `@keyframes` e `@page` ficam fora.
- Tamanho: última declaração `font-size` literal `Npx` ou `var(--fs-*)`
  resolvida pelos tokens do `:root` de `casca-real/style.css` (também aceita
  `font` shorthand sem `/` que traga `Npx`/`--fs-*`, ex. `kbd`; `!important`
  no valor é aceito). Família pela declaração própria: `--font-mono`/IBM Plex
  Mono/`monospace` → `mono`; `--serif`/STIX Two Text/Georgia → `serif`; padrão
  `sans`. Tabela de `capturas-line-height-normal/fiel.json` ×
  `porte-webkit.json`, peso 400 não itálico (os três pesos medidos têm a mesma
  métrica). Emite `<seletor>{line-height:<fiel>px}` **só** quando
  `fiel.caixaAltura !== webkit.caixaAltura` (12px→16, 11px→14,5, 14px→18,5,
  15px→19,5, 18px→23,5, 16px→21, 22px→28,5, 30px→38,5…); tamanho fora da
  tabela lança erro com `recebido <N>px (<família>)` e `esperados: <lista da
  sonda> px`; token `--fs-*` desconhecido lança erro com recebido e tokens
  esperados.
- Ficam fora: regra com `line-height` próprio ou `font` com `/`; `.katex*`;
  tamanhos relativos (`em`, `pt`, `calc`, `clamp`, `var(--reading-*)`,
  `var(--qr-*)`, `var(--fs-speech,…)`, `font:inherit`, `0`); e regra que casa
  (mesmo elemento ou ancestral, por sequência de compostos, prefixo de
  classe/id da família `x`/`x-filho`, ou tag por sufixo de classe `-label` etc.)
  um seletor com `line-height` explícito. Arquivo cuja regra top-level de
  `body`/`html`/`:root` declara `line-height` fica inteiro fora
  (`phone/phone-page.css` e `setup/first-run.css`, onde os descendentes herdam
  `1.45`/`1.5`).
- Poda de vazamento de cascata (iterativa): a regra emitida S é retirada se
  uma regra T mais específica (ou posterior de mesma especificidade) que
  refina o seletor de S muda o `font-size` e não emite line-height nem tem
  `line-height` explícito de especificidade maior; evita o caso global `h2`
  (14px) contaminar `.review-head h2` (13px empatado) — caso real que apareceu
  na 1ª captura do Plano e foi corrigido.

### Regras geradas por arquivo (323 regras, 30 arquivos)

`activity.css` 2 · `calculator.css` 11 · `composer/composer.css` 26 ·
`composer/slash-menu.css` 4 · `conversations-dividers.css` 11 ·
`dialogs.css` 19 · `header.css` 12 · `help-about.css` 24 (Sobre + Guia +
painel do atualizador) · `livros-estante.css` 7 · `livros/leitor.css` 20 ·
`mascote/trio.css` 2 · `material-picker.css` 4 · `mini-mode.css` 1 ·
`model-picker.css` 6 · `notebook-notes.css` 5 · `notices.css` 1 ·
`opencode-providers.css` 19 · `pdf/pdf-reader-qol.css` 4 · `readers.css` 20 ·
`release-notes.css` 5 · `review-notebook.css` 12 · `settings/settings.css` 23 ·
`study/free-study.css` 14 · `study/study-plan.css` 11 · `study/study-tools.css` 4 ·
`summa-qol.css` 5 · `support-sidechat.css` 12 · `tutor/tutor-chat.css` 34 ·
`tutor/tutor-work.css` 1 · `undo-notice.css` 4. Sem regra (16 folhas):
`desk-areas`, `fonts`, `icon-motion`, `motion`, `settings/density`,
`setup/first-run`, `phone/phone-page`, `quadro/kit-roteiro/roteiro`,
`materials/print` e os 7 `materials/pdf-model*` (em/pt/calc/line-height
explícito). Sobre: as 17 regras do diálogo seguem presentes (12px→16px,
11px→14,5px) mais `.guide-*`, `#update-panel` e `#update-panel-actions button`;
`.about-name`/`.about-credits ul`/`.component-hint`/`.run-warn` ficam fora.

### Prova (claro nas 3 famílias + Sobre escuro)

- Método comum: capturas isoladas pelos roteiros existentes
  (`capturar-par-plano-checkbox.mjs`, `capturar-par-estatisticas-relogio.mjs`,
  `capturar-par-sobre.mjs`); fiel 1.5.3 de `ref153` e porte
  `line-height-gerador/Summa.app` (md5 `e87723f08df6753556b3d67248ebea0e`);
  `NSScreen.screens.count = 1` conferido antes de cada lançamento; sem dados
  reais; sem rede real; `SUMMA_NATIVO_SEM_REDE=1`/fetch bloqueado do harness;
  par travado com hash `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568`
  `valido=true` nos dois lados em todas as provas.
- **Plano (popover, claro)** — `capturar-par-plano-checkbox.mjs claro gerador`
  (par em `capturas-plano-checkbox/gerador-{fiel,porte}-claro.json`; roteiro
  com overlay `-AppleShowScrollBars WhenScrolling` nas duas pontas). Antes
  versionado `antes-{fiel,porte}-claro.json`: 266 pareadas, **33 normais, 19
  dh −1**, 14 sem dh; CAIXA 0 (`antes-claro-estrutural.txt`). Depois:
  266 pareadas, **14 normais, 0 dh −1**, 14 sem dh; CAIXA **0** (44 falhas =
  43 `ESTILO` + 1 `ATTR` pré-existentes do fundo/controles, sem CAIXA e sem
  diferença de altura `dh` em nenhum elemento; `gerador-claro-estrutural.txt`).
  As alturas de `.study-plan-head`, `.study-plan-count`, limite de tarefas,
  `.study-plan-notes .study-plan-label` (15×14 → 15×15), `.study-plan-exams h3`
  e formulário fecham iguais; “Caderno de revisão” não sofre mais o vazamento
  do `h2`.
- **Estatísticas (diálogo + fundo Caderno, claro)** —
  `capturar-par-estatisticas-relogio.mjs claro` (relógio congelado nos dois
  lados; textos de tempo iguais; pós-conferência `timer=120`, `hoje=1800`;
  par novo em `capturas-line-height-normal-gerador/estatisticas-claro-*` com
  estado `estado.json` válido e relatório escopado no diálogo). Antes
  versionado `capturas-prova-estatisticas-relogio/estatisticas-claro-*`:
  261 pareadas, **31 normais, 17 dh −1**, 14 sem dh; CAIXA 0. Depois:
  258 pareadas, **14 normais, 0 dh −1**, 14 sem dh; CAIXA **0**; restam só
  4 `ESTILO` de `border-radius` do marcador (`999px` fiel × `2px` no porte,
  override pré-existente de `estatisticas-restantes`; o despejo antigo não
  media radius — fora do line-height). A folha inline `.study-stats-*` em
  `.mjs` não entra no gerador; a queda de 17→0 vem do fundo Caderno/header
  gerados por CSS e o diálogo já estava sem CAIXA pelo override anterior.
- **Sobre claro** — `capturar-par-sobre.mjs claro gerador` (par
  `capturas-par-sobre/gerador-claro-{fiel,porte}.json`). Antes
  (`depois-claro` da fatia anterior): 193 pareadas, **9 normais, 9 dh −1**,
  0 sem dh; CAIXA 0 no diálogo (362px). Depois: 193 pareadas, **0 normais,
  0 dh**, 0 sem dh; CAIXA **0**, 1 `ESTILO` oklab do ícone `warn`
  (serialização já conhecida), diálogo **`[280,153,540,362]` nos dois lados**;
  recorte do diálogo 1.013 px diferentes (0,130%) de 781.920, igual ao antes.
- **Sobre escuro (pedido)** — `capturar-par-sobre.mjs escuro gerador` (par
  `capturas-par-sobre/gerador-escuro-{fiel,porte}.json`; estado válido).
  Resultado: 193 pareadas, **0 normais, 0 dh**; no escopo do diálogo
  (`body>dialog:nth-of-type(9)`): **0 CAIXA**, 1 `ESTILO` oklab do fundo do
  ícone `warn`; diálogo **`[280,153,540,362]`** nos dois lados (era 358px no
  antes do r2 de referência). O roteiro atual só fotografa PNG no tema claro;
  o escuro fica provado pelo par estrutural (sem PNG escuro nesta rodada).
  PNGs do claro (`gerador-claro-{fiel,porte,recorte-*}.png`) gerados e
  conferidos pelo pixel/recorte (1.013 px, 0,130%, igual ao `depois-claro`).
- **Análise dh** (`node scripts/analisar-line-height-normal.mjs`, saída em
  `capturas-line-height-normal/analise-telas.{json,txt}`):
  - base (147 telas): 107.513 pareadas, 2.129 normais, 1.689 com dh≠0, 440 sem dh;
  - após os 4 pares novos (151 telas; os pares antigos de “antes” permanecem
    versionados como referência): 108.423 pareadas, 2.157 normais, 1.689 com
    dh≠0, 468 sem dh. Linhas novas: `capturas-plano-checkbox gerador-<lado>-claro`
    266/14/0/14/0 (antes 266/33/19/14/27); `capturas-line-height-normal-gerador
    estatisticas-claro` 258/14/0/14/4 (antes 261/31/17/14/23);
    `capturas-par-sobre gerador-claro` e `gerador-escuro` 193/0/0/0/2
    (`depois-claro` anterior 193/9/9/0/13). Nenhuma CAIXA nova em nenhuma
    prova depois da correção do vazamento do `h2`; a 1ª tentativa do Plano
    com o gerador anterior tinha +2px em “Caderno de revisão” (relatado acima)
    e foi corrigida antes das recapturas finais.

### Gates (saídas reais, bash)

- `node scripts/gerar-shim-casca.mjs` 2×:
  `gerar-shim-casca: shim inalterado (sha256-+SlwqjjdFMZNe03Elr6lrOsTYATXtza4UE8Wo3EefGs=)`
  (2ª; 1ª idem após a última regeneração; `gerar-line-height-normal` dentro
  dele: `inalterado (323 regras em 30 arquivos)`).
- `npm test`: `tests 1162 / pass 1159 / fail 0 / skipped 3` (inclui
  `tests/gerar-line-height-normal.test.mjs` 8/8 e
  `tests/casca-sobre-line-height-normal.test.mjs` 4/4); vermelho real
  intermediário: `casca.html desatualizado: rode node scripts/gerar-shim-casca.mjs`
  (módulo novo antes do shim), verde 13/13 depois.
- `npm run check`: `check: sintaxe ok em 437 arquivos`; `guarda-sementes: ok
  — … 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado`.
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu)` (`casca-real/src` intocado).

### Lacunas do gerador

- Heurística estática, não um motor de cascata/DOM: herança por ancestral cujo
  seletor não compartilha nome (DOM montado em JS), `:is()`/atributos/estado,
  ordem entre arquivos (uso caminho ordenado; só colisão cross-file observada
  `.cfg-course-head` tem o mesmo valor), pseudo-elementos e `--reading-*`
  alterado por atributo não são modelados. `font-family` herdada de ancestral
  não é resolvida (padrão `sans`); o arquivo de primeira abertura
  (`body[data-first-run] #setup`, tokens `--fs-*` trocados) fica inteiro fora
  junto com `setup/first-run.css`; `phone-page.css` idem.
- Regras inline em `.mjs` (`.study-stats.mjs`, `study-search.mjs`,
  `layout-settings.mjs`, `backup-panel-style.mjs`, `pdf-notes.mjs` etc.) e
  estilos inline por elemento não entram: Estatísticas fecha o diálogo pelo
  override existente, não pelo gerador; tamanhos `em/pt/calc/clamp/var(...)`
  não são gerados (45 declarações); tamanho fora da tabela é erro.
- Sobre continua com os 17 seletores do bloco anterior, agora sem
  `#about-dialog` (globais nos seletores das folhas) mais os do Guia e
  `#update-panel`/avisos do painel do atualizador; esses dois últimos não foram
  recapturados à parte.
- **Telas que precisam de recaptura** (fora as 3 famílias + Sobre claro/escuro
  fechadas aqui): as demais telas com dh −1 da seção 2 do
  `RESULTADO-LINE-HEIGHT-NORMAL.md` — por pasta versionada no analisador:
  `capturas-aba-livros` (12), `capturas-altura-linha` (144),
  `capturas-caderno-anotacoes` (76), `capturas-comparador-caixa` (18),
  `capturas-config-g4-layout` (82), `capturas-config-scroll-dx` (81),
  `capturas-opencode-paridade-estrutural` (36),
  `capturas-opencode-popover-rolagem` (330), `capturas-paleta-caixa` (16),
  `capturas-phone-par-estrutural` (16), `capturas-plano-inteiro` (86),
  `capturas-pre-linha-derivada` (36), `capturas-recaptura-config-final` (82),
  `capturas-recaptura-isolada` (100), `capturas-tutor-bolhas` (20),
  `capturas-tutor-mesa-correcao` (72), `capturas-tutor-pre-mono` (108),
  `capturas-tutor-real-tela-inteira` (181), `capturas-webkit-controls` (74)
  (contagens de caixas `dh≠0` por pasta, somando temas/lados; incluem as
  variantes antigas de Plano/Estatísticas/Sobre mantidas como “antes”).
- Disco livre em `/` no fecho: ver abaixo; `target-tauri/debug` não existia e
  `release` não foi apagado; app/fiel encerrados, sem `iso-*` deste turno
  deixado rodando.

## Fecho (gerador 17/12)

- 2026-12-17 14:22 — Gerador, shim, CSS gerado versionado, testes, artefatos
  de prova e relatório prontos; commit local a seguir (sem trailer). Disco
  livre em `/`: 44.057.304 KiB (43 GB); `target-tauri` só com `release`;
  nenhum processo do app/fiel desta rodada vivo.
