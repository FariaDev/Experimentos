# RESULTADO B.11 — par visual do openImage (capturas fiel × porte, dois temas)

Veredito (registrado, sem virar caixa nesta fatia): **provado com um
limite do chrome do Preview** — o `openImage` real abriu o PNG sintético
no Preview dos dois lados, nos dois temas, e as quatro fotos do Preview
são **byte a byte idênticas** (mesmo MD5). O tema escuro vale para a
janela do **app** nos dois lados; a barra do Preview ficou **clara
também no tema escuro** nos dois lados (o Preview é app do sistema, e
nenhuma das três alavancas testadas o escureceu nesta máquina — causas
com log real na seção de limites). A caixa do MID-01 segue `[~]` no
PARIDADE; a virada é do orquestrador no merge, se aceitar o limite.

Branch `t3/b11-capturas-openimage` (worktree `/Volumes/Hd
1tb/summa-worktrees/openimage-par`, base `21defa6`), 12/12/2026. O
método `desk.openImage` já estava mesclado (`a958ce4`, merge
`a837481`); esta fatia só produz a prova visual que faltava e a sonda
que destrava o gesto no porte. Nada de `~/Developer/summa`, nada do
repo da Summa, nada de dado real do Lucas (guarda de isolamento abaixo).

## Contrato fiel × porte (caminho completo, os dois lados)

| Etapa | Fiel 1.5.3 (`/tmp/summa-nativo-ref/desk`) | Porte (`summa-nativo/tauri`) |
|---|---|---|
| Superfície pública | `preload.cjs:431` — `openImage: p => invoke('open-image', p)` | `casca-real/midia-shim.mjs:250` — `openImage` real (não o stub do Proxy), registrado em `:254` |
| Chamador UI | `src/chat/chat-assets.mjs:119` — botão Abrir (`ImageOpen`) chama `desk.openImage(imagem.dataset.path)` | o mesmo renderer vendorizado chama o método do shim |
| Host do canal | `pdf-host.cjs:95` — `open-image`: `readableImage` → erro localizado ou `shell.openPath` | `src-tauri/src/midia.rs:422` — `casca_midia_imagem_abrir` → `abrir_imagem` |
| Resolução/leitura | `prompt-images.cjs:66-89` (`createPromptImages`/`readableImage`); candidatos em `lib.cjs:17` (`imageCandidates`); raiz `learning` em `src/boot-host.mts:74`, fiação em `:226` | `midia.rs:225` (`imagens_legiveis`, espelho de `imageCandidates`, ordem R8-D1); raiz = `dirCasca` (`midia.rs:405`, DECISÃO R8-D1) |
| Abertura no SO | `shell.openPath(caminho)` → app padrão (Preview) | `Command::new("/usr/bin/open")` no caminho canônico → Preview |
| Recusas localizadas | `imageGone`/`svgOnly` de `prompt-images.cjs:17-24` relançadas como toast | `TEXTOS_ABERTURA` em `midia.rs` (pt/en pelo `uiLanguage`), `Result` até o shim |

## O que esta fatia acrescentou

- **Sonda `openimagepar`** (`casca-real/shim-boot.mjs:4494`, dispatch
  `:4531`): com `SUMMA_NATIVO_LADO_PROVA=openimagepar`, depois de
  provar a matéria sintética visível (`Estudo (B.1)`), chama o método
  público real `desk.openImage(<dirCasca>/saida/figura-openimage.png)`
  e registra `abriu caminho=…` no `desk.log`. Em produção não roda.
- **Allowlist Rust do modo** (`src-tauri/src/janela.rs:42` +
  `"openimagepar"` na lista de `src-tauri/src/lib.rs:1614`): sem isto
  `lado_prova_de` devolve `""` e a sonda nunca roda (foi a causa real
  da primeira rodada do porte, EXIT:1 com timeout da guarda).
- **PNG sintético por script** (`scripts/gerar-png-openimage.py`,
  stdlib pura, determinístico): 1100×700, gradiente azul→rosa com o
  texto `OPENIMAGE PAR / SINTETICO B11`. Os dois lados abrem **o mesmo
  arquivo** (bytes iguais; só muda a raiz isolada).
- **Roteiros do par** (`scripts/capturar-153-openimage.mjs` fiel via
  CDP; `scripts/provar-tauri-openimage.mjs` porte via sonda, **sem**
  `SUMMA_NATIVO_CASCA_MIDIA_SEM_ABRIR`): cada um fotografa a janela do
  Preview (janela nova identificada por id entre antes/depois,
  `screencapture -l`) e a janela do app, nos dois temas, com tamanhos
  provados iguais (abaixo).
- **Testes**: +1 em `tests/casca-b11-openimage.test.mjs` (allowlist +
  dispatch + artefato); regexes de allowlist de
  `tests/casca-b11-exportwhere.test.mjs` e
  `tests/casca-b11-fatia15.test.mjs` estendidas com o modo novo (a
  suíte quebrou 2/539 na primeira rodada por causa disto).
- **Builds**: dois, sempre `scripts/build-macos-assinado.sh` **direto**
  (nunca embrulhado em `pesado.sh`; o `pesado.sh` interno do script é
  o desenho da casa): 11:35 (sonda JS) e 11:42 (allowlist Rust),
  ambos EXIT:0, bundle em
  `~/Library/Caches/summa-nativo/target-tauri/release/bundle/macos/`.

## Isolamento (guarda obrigatória, `scripts/isolamento-captura.mjs`)

Tudo roda em base temporária própria (`criarBaseIsolada`):
`--user-data-dir`/HOME/TMPDIR temporários, cofre sintético
(`Estudo (B.1)`), sessão tutor falsa, PNG gerado sob a raiz isolada.
A semente é conferida antes do spawn (`conferirSementeSintetica`) e o
DOM/log é exigido sintético antes de qualquer chamada ou foto
(`exigirMateriaSintetica`). Nenhuma foto mostra pasta real: o curso é
sempre o sintético e a mesa é a vazia/semeada.

Desvio registrado: a Summa **instalada** em `/Applications/Summa.app`
é a **1.5.2** (`CFBundleShortVersionString`), então o lado fiel **não**
é cópia dela. É cópia temporária via `ditto` de
`/tmp/summa-nativo-ref/desk` (v1.5.3, `package.json:3`) para dentro da
base isolada, com `npm ci` + Electron ali dentro — nunca a instalada,
nunca a consulta (só leitura).

## Saídas reais (logs dos roteiros)

Fiel (ambos os temas): guarda sintética OK no DOM →
`desk.openImage(<runtime>/learning/saida/figura-openimage.png) ->
"abriu"` → janela do Preview `1100×759pt` → fotos 2200×1518 (Preview)
e 2380×1526 (app). Porte (ambos): log da sonda
`guarda sintetica visivel=sim` →
`SUMMA_CASCA REAL desk.sondaOpenImagePar "abriu caminho=<runtime>/saida/figura-openimage.png"`
→ mesma janela do Preview → fotos 2200×1518 e 2380×1526.

Prova de tamanho e identidade (medida com `sips`/`md5` sobre os
arquivos finais, conferidos olhando um a um):

| Foto | Fiel | Porte |
|---|---|---|
| Preview claro | 2200×1518 | 2200×1518 |
| Preview escuro | 2200×1518 | 2200×1518 |
| App claro | 2380×1526 | 2380×1526 |
| App escuro | 2380×1526 | 2380×1526 |

MD5 das quatro fotos do Preview (os quatro lados/temas):
`14d7365ce205a4c196f70ca98283d482` — **idênticas byte a byte**: mesmo
PNG aberto pelo mesmo Preview, sem redimensionamento forçado (a
janela nasce 1100×759pt dos dois lados).

Arquivos (em `summa-nativo/tauri/capturas-prova-b11openimage/`):
`153-{claro,escuro}-openimage-preview.png`,
`153-{claro,escuro}-openimage-app.png`,
`tauri-{claro,escuro}-openimage-preview.png`,
`tauri-{claro,escuro}-openimage-app.png`.

## Divergências observadas nas fotos do app (fora do openImage)

1. **Barra de título no escuro**: fiel com barra nativa branca;
   porte com barra nativa cinza-escura. Diferença pré-existente de
   chrome Electron×Tauri (não nasce nesta fatia nem é do método).
2. **Relógio da sessão**: fiel `12/12, 11:36` (rótulo do instante);
   porte `12/12, 05:57` (rótulo semeado da mesa limpa). Artefato de
   semente dos dois roteiros, não comportamento de produto.

## Limites honestos

- **Preview claro no tema escuro (os dois lados)**: três rotas
  testadas e negadas nesta máquina (macOS 27.2.1): `defaults write -g
  AppleInterfaceStyle Dark` executa e restaura (logs dos roteiros),
  mas o Preview lançado em seguida segue claro (as fotos claras e
  escuras do Preview são o mesmo MD5); `osascript` para o System
  Events devolve `execution error: Not authorized to send Apple
  events to System Events. (-1743)`; `defaults write
  com.apple.Preview AppleInterfaceStyle Dark` devolve `Error: Could
  not write domain …/Containers/com.apple.Preview/...; exiting`. O
  tema do par é o do **produto** (provado nas fotos do app); o chrome
  do Preview é do sistema e ficou igual dos dois lados — por isso o
  par sustenta a igualdade, com este limite escrito.
- **Chamador real não clicado**: o gesto fotografado é a chamada ao
  método público `desk.openImage` (CDP no fiel; sonda no porte), não
  o clique no botão Abrir do diálogo (`chat-assets.mjs:119`). O
  caminho de UI (diálogo → botão → método) está provado por teste
  (`RESULTADO-B11-OPENIMAGE.md`, `RESULTADO-B11-RECHECK-GGB-MIDIA.md`
  R12); esta fatia prova a metade que faltava: método → SO → Preview.
- **Recusas sem foto**: os erros transcritos da 1.5.3 (ausente, SVG,
  fora da raiz) seguem provados só por teste unitário, como antes.
- **Sem custo de reabrir**: cada roteiro apaga a base isolada no fim;
  reexecutar refaz `npm ci`/cópia do bundle (minutos, com a trava).

## Reexecução

```
cd summa-nativo/tauri
node scripts/capturar-153-openimage.mjs ambos   # fiel 1.5.3 isolada (ditto da consulta)
node scripts/provar-tauri-openimage.mjs ambos   # porte do bundle (sem a costura SEM_ABRIR)
```

## Verificação

- `npm test`: **540/540** (539 + 1 da sonda; primeira rodada 537/539
  pelas duas regexes da allowlist, corrigidas).
- `npm run verify:fidelidade`: ok — 673 arquivos conferem com
  `desk/src` v1.5.3.
- `npm run check`: sintaxe ok em 233 arquivos.
- `cargo test lado_prova` (via `comum/pesado.sh`, target compartilhado):
  1 passed (`test_costuras_inertes::lado_prova_…`), EXIT:0. Rust
  tocado só na allowlist + lista do teste.
