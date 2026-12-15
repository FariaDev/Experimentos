# Resultado — fatia sobre-componentes (components do Sobre, item 14)

2026-12-15 — Veredito: o produtor das rows **já está portado** e **não há
stub ativo** no caminho de produção. **Sem mudança de produto**: a entrega é
prova — 10 testes comportamentais novos do contrato fiel, suíte da área
verde, verificações do projeto verdes e prova real isolada do app (diálogo
bloqueado pelo limite AX já conhecido, declarado abaixo com o fallback
executado).

## Progresso (linhas datadas)

- 2026-12-15 — Leitura da fiel 1.5.3 e do porte; comparação função a função.
- 2026-12-15 — Suíte existente verde (18/18) após `npm ci` local (sem deps o
  import de `@tauri-apps/api` falha no ambiente, não no produto).
- 2026-12-15 — 10 testes novos de contrato em `tests/casca-b11-componentes-fiel.test.mjs`, verdes sem tocar produto.
- 2026-12-15 — Área + guardas 55/55; `npm run check` ok (335 arquivos);
  `npm run verify:fidelidade` ok (673 arquivos, nenhum byte divergiu).
- 2026-12-15 — Prova real isolada com bundle coerente copiado para base
  própria: app subiu isolado nos dois caminhos tentados; abertura do Sobre
  por AX falhou (limite abaixo); fallback por integração + Rust real.
- 2026-12-15 — `cargo test sobre::` pela trava: 14 passed, 0 failed (320 filtrados).

## O que a fiel 1.5.3 faz (fontes e linhas)

Fonte de consulta (só leitura): `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153/`
(árvore plana do tarball; os caminhos `desk/…` dos comentários do porte
correspondem à raiz desta árvore).

- `components.cjs:42` `parseVersion`: primeiro `x.y(.z)` do texto ou `''`.
- `components.cjs:51` `systemNodeVersion`: mede `node --version` do SISTEMA;
  sem resposta cai no embutido (`process.versions.node`), rotulado.
- `components.cjs:68` `xournalTarget`: `xournalPath` da config ou o `.app`
  padrão no macOS; fora dele, vazio.
- `components.cjs:74` `xournalVersion`: macOS lê `CFBundleShortVersionString`
  (PlistBuddy, reserva `plutil`); demais plataformas rodam `<alvo> --version`.
- `components.cjs:96` `rowState`: sem instalada `CompUnknown`; sem última,
  `CompOffline` só com `offline`, senão `CompUnknown`; `isNewer` →
  `CompOutdated`; resto `CompOk`.
- `components.cjs:109` `collect`: Mesa calculada mas filtrada fora —
  `src/generated/dialogsview.core.js:1386` `componentIds` = opencode, node,
  xournal; OpenCode do fato injetado (1.x avisa o corte 2.x); Node só com
  `systemNode` (#148: instalador não mostra nem mede); Xournal++ informativo,
  última só sob clique manual (`updater.xournalLatest`), sem clique vale o
  cache do arquivo sem olhar o TTL na exibição.
- `dialogsview.core.js:1412` `nodeTooOld`: `major < 22 || (major === 22 &&
  minor < 19)` — o corte 22.19 do núcleo.
- `updater-check.cjs:257` `xournalLatest`: cache fresco (24 h) e sem clique →
  cache sem rede; página `releases/latest` manda a tag no redirect (validada
  origem+repo+`vX.Y.Z` estrita); API é a reserva (`tag_name` sem `v` vale);
  sucesso grava o cache. `updater-check.cjs:150` `sharedFetchJson`: dedup dos
  GETs em voo por URL. `updater-check.cjs:30` `defaultFetchJson`: 10 s, uma
  retentativa em falha transitória (≤ 3 s de espera).
- `updater-core.cjs:21` `CHECK_TTL=24h`; `:42` `semverParse` estrito
  `v?X.Y.Z`; `:52` `isNewer`; `:81` `fresh` (`at` numérico, 0 ≤ idade < TTL).
- Textos do produtor nos locales `src/locales/pt-BR.json:503-517` e
  `en.json:503-517` (`component.*`); os 8 que o host resolve estão espelhados
  no porte. Os demais (`ok`, `unknown`, `outdated`, `checking`, `desc.*`) são
  do renderer fiel, que o porte reutiliza byte a byte.
- Consumo: `src/about-update.mjs:156-157` `refreshComponents` faz
  `(await window.desk.components({manual}))?.rows || []` e chama `showRows`;
  `src/dialogs.mjs:215` `componentFacts` consome `id/label/version/state/
  latest/note/hint/link/linkLabel` de cada row.

## Estado real encontrado no porte (base 227def5)

Já portado (DECISÃO D29 + recheck R1–R3), sem stub em nenhum caminho:

- `casca-real/atualizador-componentes-shim.mjs` — espelho do produtor fiel:
  `mensagemComponente:36`, `parseVersaoComponente:42`,
  `semverEstritoComponente:48`, `ehVersaoMaisNovaComponente:54`,
  `versaoCacheComponenteFresca:67` (TTL 24 h), `alvoXournalComponente:77`,
  `tagDaUltimaPaginaXournal:90`, `ultimaVersaoXournalConhecida:120`,
  `estadoLinhaComponente:153`, `estadoNodeComponente:161`,
  `coletarComponentes:183` (ordem opencode→node→xournal, Mesa nem computada),
  `criarComponentesAtualizador:287` (fatos dos comandos Rust + dedup do GET
  JSON em voo).
- `src-tauri/src/sobre.rs` — fatos/host: `casca_xournal_versao:258`
  (plist XML/binário no macOS, `--version` fora dele),
  `casca_opencode_fatos:284` (PATH + `opencode --version`, 3 s),
  `casca_xournal_ultima_pagina:575` (Location cru, redirect manual, 10 s),
  `casca_xournal_ultima_json:581` (API com retentativa única transitória,
  espelho do `defaultFetchJson` fiel). Comandos registrados em
  `src-tauri/src/lib.rs:1852-1855`.
- Fiação: `casca-real/shim-boot.mjs:80` importa a fábrica, `:3684` a
  instancia (idioma da UI, `xournalPath` executor, cache em memória +
  `localStorage`, `systemNode: false` pela regra #148), `:4209`
  `components: componentesAtualizador.components`; `:608` e `:3882`
  `usesSystemNode: false` nos payloads. Busca por `{rows: []}`/stub em
  `casca-real/` fora de `src/` (renderer fiel intocado): nenhum — só o
  fallback `?.rows||[]` da fiel em `about-update.mjs:157` (idêntico, provado
  por `diff` e pela fidelidade 673).
- Renderer: `casca-real/src/about-update.mjs` byte a byte igual ao da fiel
  (`diff -q` limpo nesta sessão); `casca.html` sai do gerador e não foi
  tocado porque não houve mudança de produto.

### Divergências encontradas (nenhuma ativa no bundle)

1. **Node embutido sem versão na falha da medição.** A fiel cai no embutido
   com a versão do runtime (`process.versions.node`); o porte, sem esse
   runtime na webview, devolve versão `''` (linha `unknown` rotulada quando
   `systemNode: true` em teste). Inerte em produção: o bundle roda com
   `systemNode: false` (#148) e a linha nem existe. Não inventei versão —
   diferença de plataforma registrada para decisão da orquestradora.
2. **`tag_name` da API com espaços.** A fiel remove o `v` antes do `trim`;
   um `" v1.2.3 "` manteria o `v` no campo `latest`. O porte faz
   `trim`→strip e devolve `1.2.3`. Só ocorre com tag acolchoada de espaços,
   que o GitHub não emite; sem efeito em rows reais.
3. **Cache com outro dono.** A fiel lê/grava `runtime/update.json`
   compartilhado com o updater da Mesa; o porte guarda a última do Xournal++
   em memória + `localStorage` (escopo dos componentes). Como a Mesa é
   filtrada fora das rows, as linhas são iguais; a persistência entre
   sessões se mantém pelo `localStorage`.
4. **OpenCode medido a cada abertura.** A fiel lê o fato do prime do boot
   (cache por mtime no host); o porte roda `opencode --version` a cada
   `desk.components` via `casca_opencode_fatos`. Mesmas rows, custo de um
   spawn por abertura do Sobre.
5. **Dedup mais estreito.** A fiel deduplica por URL em todo o updater; o
   porte deduplica só o GET JSON do Xournal++ na instância do coletor — que
   é a única consulta JSON desse caminho. Rede observável do painel igual.

Nenhuma das cinco muda label, estado, hint, note, link ou versão das rows
no bundle; por isso **não houve correção de produto** — corrigir 1 exigiria
inventar um fato que o Tauri não tem, e 2–5 são equivalência observável.

## Testes (saídas reais desta sessão)

Novos — `tests/casca-b11-componentes-fiel.test.mjs` (10/10 verdes sem
mudança de produto; provam o contrato fiel nos pontos não cobertos):

1. Sem clique, cache velho (>24 h) segue exibido como última conhecida, sem
   rede — o TTL não filtra a exibição no `collect` fiel.
2. Clique manual refaz a rede mesmo com cache fresco e regrava a última.
3. Xournal++ instalada na última ou à frente dela → `ok`, `latest` preservada.
4. Manual com rede boa e instalada vazia → cache gravado, estado `unknown`.
5. Node embutido antigo junta rótulo embutido + dica + aviso do corte 22.19.
6. Forma completa da linha (`deepEqual` nos 10 campos) de opencode `ok` e
   xournal `outdated` — o contrato que `componentFacts`/núcleo consomem.
7. Fronteiras do `fresh`: agora e TTL−1ms frescos; 24 h exatas, futuro e
   `at` não numérico não frescos.
8. Redirect só vale na mesma origem/repo: barra final e query toleradas;
   segmento extra, repo incompleto e outra origem rejeitados.
9. Versão lida do OpenCode manda na dica mesmo com `found: false`.
10. `testMode` derruba a rede do clique sem derrubar a instalada nem o painel.

Existentes e verificações (mesma sessão, Mac local):

- `node --test tests/casca-b11-updater-componentes.test.mjs` — 18/18 (inclui
  o `shim-boot` inteiro sobre invoke falso nomeado espelhando `sobre.rs`:
  rows do bundle sem Node, clique manual buscando a última, cache em memória
  dispensando a rede seguinte, dedup de GETs concorrentes).
- Área + guardas: `casca-b11-updater-componentes` +
  `casca-b11-componentes-fiel` + `guardas-ci` — 55/55.
- `npm run check` — "sintaxe ok em 335 arquivos".
- `npm run verify:fidelidade` — "ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu)".
- Rust real: `cargo test --manifest-path src-tauri/Cargo.toml sobre::` pela
  trava (`../comum/pesado.sh`, `CARGO_HOME`/`CARGO_TARGET_DIR` da fatia):
  `test result: ok. 14 passed; 0 failed; 0 ignored; 0 measured; 320 filtered
  out` (plist XML/binário, redirect+JSON em fixture HTTP local, retry único
  transitório e tetos do `Retry-After`).

Sem `node_modules` local a suíte do `shim-boot` falha por import de
`@tauri-apps/api` (ambiente); com `npm ci` local (pasta ignorada pelo git)
executa inteira. A suíte completa e o cargo de todos os módulos rodam no CI.

## Prova real isolada e limites

Bundle coerente reusado (build novo pela trava foi arquivado pela
orquestradora por não sobreviver entre turnos): 
`suite-config-g4-layout-e284511.log.app/Summa.app`, commit `e284511`
ancestral da base `227def5` com **diff vazio** em `casca.html`,
`atualizador-componentes-shim.mjs`, `sobre.rs`, `lib.rs` e `shim-boot.mjs`
(verificado com `git diff --stat e284511 227def5 -- <paths>`). Binário
md5 `c26c95f4547ccf4f87183630c555aeda`, copiado para base própria
`~/Library/Caches/summa-nativo/sobre-comp-prova/SummaTauriB6.app` (nunca
`/Applications`), semente sintética pt-BR via `isolamento-captura.mjs`.

- `provar-tauri-g4.mjs sobre claro` (semente `runtime153-b6-claro-pt`,
  sonda `estrutura`): o app subiu isolado, a janela apareceu e o processo
  foi morto ao fim; a abertura do diálogo **não** aconteceu —
  `clicar-menu-ax.swift` devolveu "submenu Ajuda sem menu apos AXPress
  (abrir=0)". Sem foto do Sobre.
- Harness próprio `/tmp/provar-sobre-componentes.mjs` (mesmo isolamento,
  com ativação do app antes do clique): mesma recusa AX no menu Ajuda e,
  em segunda tentativa, no menu do app `Summa` (onde `menu.rs:348`
  registra "Sobre a Summa", sem acelerador). Três tentativas, mesmo limite.
- **Limite declarado:** nesta sessão o AXPress não abre submenu da barra de
  menus do app — o mesmo LIMITE já registrado em outras fatias. Não houve
  foto do diálogo nos dois temas nem despejo das rows renderizadas.
- **Fallback executado (o do pedido):** rows provadas pela integração com
  o `shim-boot` real sobre invoke nomeado que espelha os comandos Rust
  (teste existente verde) + Rust real pela suíte `sobre::` do `sobre.rs`
  (plist binário/XML, redirect, retry transitório) + bundle real subindo
  isolado. Nenhum processo do app restou (`pgrep summa-nativo-tauri`
  vazio ao fim de cada tentativa); nada em `/Applications`.

## Recomendação para a PARIDADE (item 14, sem editar o arquivo)

O texto do item ainda diz "stub nomeado `{rows:[]}`", mas as notas R12 e do
recheck já registram o porte — o item está internamente contraditório.
Recomendo trocar o corpo do item por:

> - [~] `components` do Sobre (linhas de versão): produtor portado do
>   `components.cjs` fiel (`atualizador-componentes-shim.mjs` + comandos
>   `casca_*` em `sobre.rs`, DECISÃO D29 e recheck R1–R3), **sem stub** —
>   rows `opencode`/`xournal` no bundle (Node fora pela regra #148),
>   última do Xournal++ só sob clique/cache 24 h, provado por testes de
>   contrato e integração. O `[~]` restante é só o atualizador da Mesa em
>   produção (endpoint/chave/default-on do Lucas, D29.7) e o par visual do
>   diálogo Sobre na verificação final — dono: Lucas/verificação.

## Entrega

- Produto: **sem mudança** (nenhum arquivo de `casca-real/src`, shim, Rust
  ou `casca.html` tocado).
- Novo: `tests/casca-b11-componentes-fiel.test.mjs` (10 testes) e este
  `RESULTADO-SOBRE-COMPONENTES.md`.
- Commits locais (sem push, sem trailer): testes `5d712de` ("Sobre
  components: testes de contrato fiel das rows/cache (10 casos)"); este
  resultado vai no commit seguinte (HEAD da branch: `git log -1`).
- Lacunas: foto/diálogo Sobre nos dois temas (limite AX acima); cargo
  completo fora do módulo `sobre::` (CI); divergência 1 (Node embutido) sem
  correção por não haver fato equivalente no Tauri.
- Disco ao fim: 52.455.760 KiB livres em `/` (df -k, acima do piso).
