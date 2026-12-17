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

## Fecho

- 2026-12-17 13:36 — Relatório, artefatos e gates prontos; commit
  local a seguir (sem trailer). Disco livre em `/` no fim:
  46.452.596 KiB (46 GB).
