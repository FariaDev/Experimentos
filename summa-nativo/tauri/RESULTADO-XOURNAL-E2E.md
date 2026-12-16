# RESULTADO — Xournal++ ponta a ponta até provedor real (xournal-e2e)

Data: 16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/xournal-e2e`,
branch `t3/xournal-e2e`, base `3d483af`. Prova local no Mac (fora do CI:
rede + login copiado; o CI segue com fakes). Nenhum segredo, login ou
conteúdo de `auth.json` neste arquivo ou em `capturas-xournal-e2e/`.

## Estado do Xournal++ e método de captura

- Xournal++ **instalado** em `/Applications/Xournal++.app` (versão 1.3.4,
  lida só do `Info.plist`), usado em execução isolada: `HOME`, `XDG_CONFIG_HOME`,
  `XDG_DATA_HOME`, `TMPDIR`/`TEMP`/`TMP` próprios sob a base temporária da
  prova, perfil GTK vazio. Nunca os dados reais do Lucas.
- Caderno sintético `.xopp` (XML do Xournal++ v4 compactado em gzip) gerado
  por `scripts/xournal-sintetico.mjs`, com o texto-token `QUATERNIAO 7429`
  em página A4 (só existe dentro da janela capturada). `*xournal.png` é a
  foto real da janela do Xournal++ isolado.
- **Porte**: o fluxo é o do app real — clique no botão `#check` (Conferir)
  → `conferir()` → `captureReady` do host `conferir-*` → listar/capturar
  janela pelo Rust (`src-tauri/src/conferir.rs`, ScreenCaptureKit) → chip
  `xournal.png` na bandeja (`#attachments`) → pergunta no composer → Enviar.
  O log da sonda registra `desk.captureReady "real: listar e capturar a
  janela do Conferir"` e `chip visivel=sim`. Caminho nativo provado.
- **Fiel 1.5.3**: referência `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`
  (`summa` 1.5.3, Electron 45.6.1), lançada por `lancarAppIsolado` com
  `--user-data-dir` temporário, `HOME`/`TMPDIR` temporários, runtime próprio
  e `XDG_DATA_HOME`/`XDG_CONFIG_HOME` na mesma cópia do login; dirigida por
  CDP: connect → settings no modelo grátis → clique no `#check` real →
  chip na bandeja → pergunta no composer → Enviar → resposta. **Limite
  declarado**: a árvore-fonte 1.5.3 não traz o helper empacotado
  `visual-check/windows` (só o app instalado o tem), então
  `windowCaptureAvailable()` é falso no macOS nessa árvore; a prova usa a
  costura de teste do próprio produto (`DESK_TEST=1` +
  `LEARNING_DESK_CAPTURE_FIXTURE`) alimentada com a **foto real** da janela
  do Xournal++ isolado (`screencapture -l`), não com PNG sintético. O
  caminho nativo de listagem/captura da fiel não foi exercitado nesta
  máquina; captura→bandeja→envio→resposta foi.

## Modelo grátis (custo zero + imagem) — nunca pago

Antes de qualquer prompt, cada uma das 4 provas sobe um `opencode serve`
efêmero isolado sobre a cópia (`criarBaseIsolada`/`lancarAppIsolado`),
lê `GET /api/model` e imprime os modelos qualificados. As quatro corridas
provaram os mesmos 7 modelos com `cost.input=0`, `cost.output=0` e
`capabilities.input` contendo `image`:

- `opencode/deepseek-v4.1-flash-free`
- `opencode/muse-ember-1.1-free`
- `opencode-go/subq-savant-1.4-free`
- `opencode/subq-savant-1.4-free`
- `opencode/hy4-flash-free`
- `opencode/nemotron-3.5-super-vl-free`
- `opencode/mimo-v2.6-flash-free`

- **Porte (claro e escuro)**: `opencode/nemotron-3.5-super-vl-free`.
  Log da sonda: `connect modelo=opencode/nemotron-3.5-super-vl-free
  gratis=true custoZero=true imagem=true modelos=92`.
- **Fiel (claro e escuro)**: a fiel recusou os três primeiros candidatos
  da cadeia com `opencode.controls.modelUnavailable`
  (`opencode/nemotron-3.5-super-vl-free`,
  `opencode/deepseek-v4.1-flash-free`, `opencode/muse-ember-1.1-free`)
  e aceitou `opencode-go/subq-savant-1.4-free`, que está na lista acima
  provada custo zero + imagem. Custo zero foi provado antes do prompt;
  nenhum modelo pago foi selecionado.

## Fluxo ponta a ponta — resultados por tema

Todos os comandos rodaram na worktree, com o app do porte construído pela
trava e copiado para a pasta temporária da cópia (nunca em `/Applications`),
Xournal++ real isolado e `opencode serve` filho com XDG na cópia:

```sh
node scripts/provar-tauri-xournal-e2e.mjs \
  --binario <copia>/app/Summa.app/Contents/MacOS/summa-nativo-tauri \
  --copia <copia> --saida capturas-xournal-e2e --tema claro|escuro \
  --base <copia>/provas/final-porte-claro|final-porte-escuro \
  --modelo opencode/nemotron-3.5-super-vl-free

node scripts/provar-fiel-xournal-e2e.mjs \
  --copia <copia> --saida capturas-xournal-e2e --tema claro|escuro \
  --base <copia>/provas/final-fiel-claro|final-fiel-escuro
```

- **Porte claro** (exit 0; `app=0 e nenhum serve da base vivo`):
  `#check` habilitado com título "Anexar a captura do Xournal++ à mensagem
  (⌘⇧C)"; chip `xournal.png` visível; resposta final liquidada
  (`ocupado=não`) ecoa `QUATERNIAO 7429`. Capturas:
  `capturas-xournal-e2e/porte-claro-{xournal,inicial,chip,resposta}.png`;
  texto: `porte-claro-{ax.txt,sonda.txt,log}`.
- **Porte escuro** (exit 0): mesmo caminho nativo, chip `xournal.png`,
  resposta final ecoa `QUATERNIAO 7429` (`O texto principal visível na
  página é: QUATERNIAO 7429 ...`). Capturas:
  `capturas-xournal-e2e/porte-escuro-{xournal,inicial,chip,resposta}.png`;
  texto: `porte-escuro-{ax.txt,sonda.txt,log}`.
- **Fiel clara** (exit 0; `Electron encerrado e nenhum serve da base vivo`):
  connect 126 modelos; settings aceitou `opencode-go/subq-savant-1.4-free`;
  `#check` habilitado; chip `xournal.png`; prompt enviado; resposta final
  com o token (`... Página principal (fundo ciano) QUATERNIAO 7429 ...`).
  Capturas: `capturas-xournal-e2e/fiel-claro-{xournal,inicial,chip,resposta}.png`;
  texto: `fiel-claro-{resumo.txt,log}`.
- **Fiel escura** (exit 0): mesmo modelo grátis aceito, mesmo fluxo;
  resposta final com o token (`... QUATERNIAO 7429 ...`). Capturas:
  `capturas-xournal-e2e/fiel-escuro-{xournal,inicial,chip,resposta}.png`;
  texto: `fiel-escuro-{resumo.txt,log}`.

Os oito PNGs foram abertos e conferidos: Xournal++ mostra `QUATERNIAO
7429`; o chip é a miniatura `×`; as respostas finais exibem o texto da
página/barra de título (e a miniatura), nos dois temas e nos dois lados.
Despejos AX/logs foram sanitizados (`~` no lugar da casa real).

## Divergências e correções (vermelho → verde)

1. **Anexo de imagem recusado pelo serve real (`files[].url` → `uri`)**:
   o `opencode serve` real respondia HTTP 400 `Missing key at files[0][uri]`.
   Corrigido em `casca-real/apoio-shim.mjs`, `casca-real/sidechat-shim.mjs`
   e `casca-real/shim-boot.mjs` para enviar `{type:'file', mime, uri}`.
   Teste: `tests/casca-xournal-id-fio.test.mjs`.
2. **Id do fio de mensagem (`msg_…`)**: o serve real respondia HTTP 400
   `Expected a string starting with msg_` para UUID do renderer. Criado
   `idDoFioDeMensagem`/`cunharIdFioMensagem` em `casca-real/tutor-fake.mjs`;
   o id do fio é cunhado no corpo do prompt e o `attemptId`/`promptId`
   continua sendo a chave interna (runId/estatísticas). Teste:
   `tests/casca-xournal-id-fio.test.mjs`.
3. **Conferir desabilitava após o connect**: os payloads de
   connect/openSession/newSession do porte devolviam `captureAvailable:
   false` fixo; o `connect-flight` do renderer aplicava o valor e o `#check`
   ficava "Conferir Xournal++ indisponível neste computador". Corrigido no
   shim (`capturarDisponivel` → `configCasca.capturarDisponivel === true ||
   ponteAmbitus.linked()`), nos três payloads. Teste de comportamento:
   `tests/casca-xournal-e2e-sonda.test.mjs` (verdadeiro e falso).
4. **Connect concorrente criava duas sessões no serve**: renderer e sonda
   chamavam `desk.connect()` em paralelo; dois `POST /api/session`
   nasciam, e `S.currentSession` (renderer) vs `sessaoAtualVar` (eventos)
   ficavam com ids diferentes — todos os eventos do turno eram descartados
   por `conversationId` e a tela ficava "O tutor está pensando…" com Parar,
   sem resposta. Corrigido em `criarMetodosTutor` compartilhando o voo
   `connectEmVoo` (um `POST /api/session`, mesma carga e mesma sessão para
   os dois chamadores). Teste: `casca-xournal-e2e-sonda.test.mjs`
   (concurrente, asserta uma sessão só).
5. **Sonda de resposta não podia casar raciocínio**: a espera antiga olhava
   `#messages.textContent` e casava `7429` no diário de raciocínio antes de
   o turno liquidar (a captura escura antiga mostrava "Pensando…"). Agora
   a sonda exige `#stop` oculto (`!turnoOcupado()`) e o token no corpo da
   bolha final `article.message.assistant .body`; a fiel tem a mesma espera.
   Teste: `tests/casca-xournal-e2e-sonda.test.mjs`.
6. **Isolamento do serve de prova**: `modelosGratisComImagemDaCopia`
   (em `scripts/xournal-sintetico.mjs`) passou a usar
   `criarBaseIsolada`/`ambienteIsolado`/`lancarAppIsolado`, com base própria
   sob a cópia e limpeza no fim; o porte também prova `/api/model` direto
   antes de abrir o app (aquece a cópia e registra custo zero/imagem).
   Limpeza de imports mortos em `scripts/provar-fiel-xournal-e2e.mjs`.

Observação de execução: numa primeira tentativa com a cópia fria no HD
externo, o connect estourou o timeout de leitura de 30 s do transporte
Rust antes de qualquer prompt; com o portão direto `/api/model` rodando
antes do app (exigido para custo zero), as quatro corridas finais
passaram.

## Gates (saídas reais)

- Testes novos: `node --test tests/casca-xournal-e2e-sonda.test.mjs
  tests/casca-xournal-id-fio.test.mjs` → `tests 6, pass 6, fail 0`.
- Testes da fatia + adjacentes (conferir/disponibilidade/menus/ambitus/
  chatpdf/pdf/guardas/isolamento e os 8 testes de allowlist ajustados):
  `node --test ...` → `tests 150, pass 149, fail 0, skipped 1` (o
  skip é o caso Linux-only de `isolamento-captura.test.mjs`);
  `node --test tests/guardas-ci.test.mjs` com os novos arquivos
  rastreados → `tests 27, pass 27, fail 0`.
- `npm run check` → `check: sintaxe ok em 345 arquivos.`
- `npm run verify:fidelidade` → `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `hash da casca 3×` (gerador executado 3 vezes):
  `gerar-shim-casca: shim inalterado (sha256-hfSxoI6o6HnT7zGoGhr5BPQoJEW8j71sEGSDLJzWeuE=)`
  nas 3; `sha256(casca.html) =
  61f040ebcc3f3c1b515fbd4051d8c6b5ff6c677c169fe7bcdd99bb6544f76288`
  nas 3.
- Rust pela trava (`../comum/pesado.sh`, `HOME` temporário,
  `RUSTUP_HOME` real, `CARGO_HOME`/`CARGO_TARGET_DIR` compartilhados):
  `cargo test --manifest-path src-tauri/Cargo.toml lado_prova` →
  `test result: ok. 1 passed; 0 failed; ... 345 filtered out` (lib) e
  `0 passed` no binário principal.
- Build do porte pela trava (`scripts/build-macos-assinado.sh`, com
  `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home"` e
  `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`):
  exit 0; `Summa.app` copiado para a pasta temporária da cópia (nunca em
  `/Applications`).
- Varredura de segredos no diff staged antes do commit: 0 ocorrências de
  chave/token/Bearer/chave privada, 0 caminho da casa real, 0 conteúdo de
  `auth.json`, 0 caminho da cópia nos artefatos; `git diff --cached --check`
  limpo. `casca-real/src` sem alteração (o hash de fidelidade acima cobre).

## Integridade dos dados reais e cópia

- `auth.json` real conferido **só por `stat`** (nunca lido/impresso):
  antes `2316` bytes / `mtime_ns 1789229617905086667`;
  depois **idêntico** `2316` / `1789229617905086667`.
- Snapshot de metadados (só `lstat`, sem conteúdo):
  - antes: `~/.local/share/opencode` 13.444 arquivos / 1.219.500.707 bytes
    (max mtime_ns 1797409559212824145); `~/.config/opencode` 3.739
    arquivos / 70.054.371 bytes (max mtime_ns 1795915256319398880).
  - depois: data 14.020 arquivos / 1.222.868.803 bytes (max mtime_ns
    1797418729697309240 — escrita dos serves vivos do Lucas sobre os
    dados reais); config 3.739 arquivos / mesmos 70.054.371 bytes (max
    mtime_ns inalterado). Nenhuma prova desta fatia escreveu nos reais.
- Serves do Lucas intocados: PIDs `27840`, `76726` (--service) e `90596`
  com os mesmos `lstart` antes/depois (`Mon Dec 7 20:02:39 2026`,
  `Tue Dec 8 16:03:38 2026`, `Mon Dec 7 21:00:17 2026`).
- Cópia temporária única usada pelas 4 provas:
  `xournal-e2e-copia-BzISoj` sob `/Volumes/Hd 1tb/summa-slices/` (criada por
  `mktemp -d`; `rsync -a` de `~/.local/share/opencode` →
  `xdg-data/opencode` e `~/.config/opencode` → `xdg-config/opencode`;
  `ditto` do `Summa.app` para `app/Summa.app`; 1.5 GB medidos antes de
  apagar, incluindo bases das provas). Foi **apagada** com `rm -rf`:
  `[ -e <copia> ]` falso, `ls /Volumes/Hd 1tb/summa-slices/xournal-e2e-copia*`
  → `No such file or directory`, `find` por `*HX7pMY*` /
  `xournal-e2e-copia*` em `/Volumes/Hd 1tb/summa-slices`,
  `/private/tmp`, `TMPDIR` e `~/Library/Caches/summa-nativo` sem
  resultado. A cópia `xournal-e2e-copia-HX7pMY` da passagem anterior
  também não existe mais (mesma busca vazia).
- Limpeza total: bases temporárias das provas (estavam sob a cópia e
  sumiram com ela), `TMPHOME` do cargo, pasta `xournal-diag-cSOure` do
  `TMPDIR` e logs temporários `/private/tmp/xournal-e2e-*` /
  `xournal-sse-diag.mjs` removidos. `ps` final não mostra nenhum
  `xournalpp`, `Summa.app` da cópia, script ou `opencode serve` desta
  fatia; os únicos `opencode serve` vivos são os do Lucas
  (27840/76726/90596) e processos alheios (T3 Code 86105).
- Disco no fim: `df -k /` = **35.666.396 KiB livres** (≥ 28.311.896);
  carga ~2–3 (< 8). `git status` limpo ao fim.

## Lacunas e decisões

- **Fiel**: lista/captura nativa do `visual-check/windows` não rodou (helper
  ausente na árvore-fonte 1.5.3); usou fixture de teste com foto real da
  janela do Xournal++ isolado. O restante (Conferir→bandeja→envio→resposta
  com imagem) foi provado. Para fechar esse trecho seria necessário o
  helper empacotado da 1.5.3 ou o app instalado em execução isolada — não
  feito aqui para não tocar nos dados reais nem em `/Applications`.
- **Xournal++ 1.3.4** real foi exercitado com `.xopp` sintético e token
  simples, não com caderno real do Lucas (regra da fatia).
- **Catálogo/roteamento grátis**: a fiel recusou três modelos grátis antes
  de aceitar `opencode-go/subq-savant-1.4-free`; o conjunto de 7 modelos
  grátis+imagem foi o mesmo em `GET /api/model` nas quatro provas. Nenhum
  custo foi gerado.
- **`~/.local/share/opencode` real mudou** durante a janela (serves vivos
  do Lucas); `auth.json` e `~/.config/opencode` ficaram idênticos ao
  snapshot. A cópia usada era descartável e foi apagada.
- `ESTADO.md`, `PARIDADE.md` e `DEVIN.md` não foram tocados; o item 6 da
  PARIDADE segue `[~]` até revisão/merge do Duet.

## Commit local

- Implementação + capturas (sem trailer, sem push):
  `483949a5eb58b8ac1d2b69549b5b842571e49d39`
  ("xournal-e2e: fluxo Conferir ponta a ponta com Xournal++ real e OpenCode
  grátis (porte e fiel, claro/escuro)").
- Este `RESULTADO-XOURNAL-E2E.md` vai no commit seguinte da mesma branch.
