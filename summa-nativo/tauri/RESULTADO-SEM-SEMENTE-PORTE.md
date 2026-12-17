# RESULTADO — porte sem semente (sem-semente-porte)

16–17/12/2026 (execução iniciada em 16/12; gates finais na virada de
17/12 ~00:54–01:06). Worktree
`/Volumes/Hd 1tb/summa-slices/prova-sem-semente`, branch
`t3/sem-semente-porte`, base `d925c5a8` (`t3/sem-semente-revisao`).

## Progresso

- 16/12 23:05 — fiel 1.5.3 conferida (só leitura): NÃO injeta prévia de
  atividade, nota sintética, estatísticas de exemplo nem livro sintético em
  perfil virgem; evidência abaixo. Seguindo para a remoção no porte.
- 16/12 23:09 — teste comportamental novo escrito e rodado VERMELHO em
  `tests/casca-sem-semente-porte.test.mjs` (`tests 10 / pass 3 / fail 7`,
  exit 1): os quatro seeds do porte aparecem/falham antes da remoção
  (`capturas-sem-semente-porte/vermelho-fatia.txt`).
- 16/12 23:17 — remoção das quatro sementes no porte/shim/Rust e ajuste dos
  testes que afirmavam semente; teste novo VERDE (10/10) e suíte ajustada
  verde.
- 16/12 23:24 — `npm test` inteiro em bash: 1015 testes, 1012 pass, 0 fail,
  3 skipped (exit 0).
- 16/12 23:25 — gerador 2× (`casca.html` sha256
  `bf8326cbb3835320f03e38852d6253f6466117068ccbe44c4cec8c37abdd5653`),
  `npm run check` (393 arquivos) e `npm run verify:fidelidade` (673 arquivos)
  verdes.
- 17/12 00:54–01:04 — Rust e build `.app` pela trava (fila da trava
  compartilhada com as outras fatias): `cargo test --offline --release` exit 0
  (lib 355: 354 pass/1 ignorado; 3 testes de alvos bin pass) e
  `tauri build --bundles app` exit 0 (25.70 MiB assinado "Learning Canvas Code
  Signing"), copiado para `/tmp/sem-semente-porte-app/Summa.app`.
- 17/12 01:05–01:06 — `test:janela` com `SUMMA_TESTE_BIN` do `.app` copiado e
  `SUMMA_TESTE_SAIDA=$TMPDIR/sem-semente-porte-janela-saida` (SSD interno):
  **10/10** em 44.4 s (exit 0).
- 17/12 01:11 — commit local (sem push), árvore limpa conferida; hash
  relatado na entrega.

## 1. Evidência da fiel 1.5.3 (`~/Developer/summa/desk`, só leitura)

A fiel não semeia nenhum dos quatro itens num perfil virgem. Além das linhas
abaixo, busca em `~/Developer/summa/desk` (fora de `node_modules`) por
`previa-b7-1|nota-semeada-b7|semente-b7|semearNotas|semearStats|semearPrevia|casca_livro_pdf_sintetico|pdf_livro_sintetico`
não encontra nada (exit 1). Boot só cria `configDir` e `runtime`
(`src/boot-host.mts:63-68`); `seedConfig` só monta `config.json` vazio
(`config.cjs:330-337`, normalizado em `config.cjs:192-213`).

1. **Prévia/atividade (`previa-b7-1`, `SPEC_CONTADOR_B7`)** — a fiel não tem
   loja de prévias persistida nem item sintético de atividade:
   - `activity-store.cjs:334-340`: sem `index.json`, `loadIndex` devolve
     `emptyIndex(...)` (lista vazia), sem criar arquivo; `:427-434` `list()`
     só lê `loadIndex`.
   - `activity-host.cjs:167`: `list()` é `{items: store.list(captured)}`,
     leitura pura.
   - `activity-host.cjs:141-147`: `publishPreview` resolve a prévia no rascunho
     em memória (`draftFor`), não injeta prévia sintética no store nem no
     boot.
2. **Nota sintética (`nota-semeada-b7`, `pdf-notes.json`)**:
   - `src/study-data/annotations.cjs:165-181`: `readStore` lê
     `pdf-notes.json`; em `ENOENT` devolve `{store: {}, corrupt: false}` sem
     escrever; `:211-217` `readNotes` só chama `readStore` e normaliza a lista
     do escopo.
   - `src/study-data/services.cjs:117`: `notesRead` é `readNotes` direto;
     gravação só em `notesSave` (`:118`) e ações de remoção/desfazer
     (`:119-120`).
3. **Estatísticas sintéticas (`semente-b7-*`, `study-stats.json`)**:
   - `src/study-data/statistics.cjs:151-162`: `readStore` devolve
     `freshStore()` vazio em arquivo ausente/erro, sem gravar;
   - `:601-603` `summary()` só lê `readStore`; `services.cjs:147-154`
     `statsSummary` chama `stats.summary` (escrita só em eventos/controle,
     p.ex. `recordActivity`/`recordPrompt`, fora do boot).
4. **Livro sintético (PDF/capa/índice)**:
   - `livros-host.cjs:40-45`: `listarLivros` lê a pasta `livros/`; em `ENOENT`
     devolve `[]`; sem escrever pastas ou gerar PDF/capa/índice;
   - `livros-host.cjs:157`: o handler `livros-listar` só chama
     `listarLivros(pasta)` e `confirmacaoPendente()`;
   - `src/livros/leitura-host.cjs:123-135`: `abrir` só lê livros já
     importados (`livro.pdf` + `indice.json`), sem criar livro.
5. **`config-shim.mjs:262-267` `sementeConfig` — NÃO removido, equivalente
   confirmado**: como `seedConfig` da fiel (`config.cjs:330-337` +
   normalização `config.cjs:192-213`), é a semente de `config.json` vazio
   (`vaultPath`, `runtimePath`, `piPath`, `claudePath`, `xournalPath`,
   `opencodePath`, `courses: []`, `hiddenCourses: []`, `desk` padrão), sem
   nenhum dado de estudo (notas, estatísticas, atividades, revisões, livros).
   A fiel detecta `xournalPath` no boot (`config.cjs:335`); o porte mantém o
   campo vazio/default como já estava nesta fatia — a forma da config é a
   mesma e nada de conteúdo de aluno é semeado.

## 2. O que saiu (diff resumido)

- `casca-real/cartao-atividades-shim.mjs`:
  - removidos `SPEC_CONTADOR_B7` (constante da prévia sintética) e
    `semearPrevia(store)` (que, sem guarda, injetava `previa-b7-1` em
    `activities.json` e gravava a loja);
  - removido o armazenamento de `previews` do store
    (`storeAtividadesVazio`/`normalizarStoreAtividades`) e sua resolução em
    `activityList`/`activityPublishPreview`; `activityList` agora só lê a
    loja; `activityPublishPreview` publica o `spec` recebido e mantém o erro
    nomeado de prévia desconhecida (`não existe mais...`);
  - comentários de limite atualizados (não falam mais de prévia semeada).
- `casca-real/estudo-shim.mjs`:
  - removidos `sementeDeProvaAtiva()`, `semearNotas()` (e a chamada em
    `studyNotesRead`, que agora só lê `pdf-notes.json`) e `semearStats()`
    (e a chamada em `studyStatsSummary`, que agora só lê
    `study-stats.json` pela fila);
  - comentário de quarentena atualizado (quarentena só no persistir real).
- `casca-real/livros-shim.mjs`:
  - removidos `FRASES`, `gerarCapaPngB64()`, `indiceSementeLivro()`, o estado
    `semeando` e `garantirLivroSemeado()`; `livrosListar()` lista direto o
    `casca_livros_listar` (a estante nasce vazia, como a fiel); removidas as
    exportações `indiceSementeLivro`/`FRASES`.
- `casca-real/shim-boot.mjs`:
  - removidos `sementeDeProvaB7()` e a propriedade `sementeDeProva` das fichas
    de estudo e livros; criado `idsDosLivrosB7()` (só
    `invoke('casca_livros_listar')`, atualizando `caminhosLivroB7`) usado por
    `livrosIds`/`lerIndiceLivroTexto`; `materials-list` lê
    `casca_livros_listar` direto.
- `src-tauri/src/estudo.rs` e `src-tauri/src/lib.rs`:
  - removidos `FRASES_LIVRO_SINTETICO`, `escapar_pdf()`,
    `pdf_livro_sintetico()`, o comando `casca_livro_pdf_sintetico` (e sua
    inscrição no `invoke_handler` em `lib.rs:1925`), e o teste
    `pdf_sintetico_deterministico`; nada mais no Rust usava esses itens.
- `scripts/`:
  - `semente-estatisticas-congelada.mjs`: comentário atualizado (a semente
    congelada é do harness, gravada igual nos dois lados; não depende do
    porte);
  - `provar-fix-livros-progresso.mjs` e `provar-tauri-anotacao-remover.mjs`:
    apenas comentários marcando que dependiam das sementes removidas e vão
    para a semente própria do harness na recaptura da parte 1 (nenhuma
    semente nova foi criada).
- `casca.html`: gerado só pelo gerador (2×), sha256
  `bf8326cbb3835320f03e38852d6253f6466117068ccbe44c4cec8c37abdd5653`.
- Testes ajustados (e por quê):
  - **novo** `tests/casca-sem-semente-porte.test.mjs`: (1) perfil virgem com
    `sementeDeProva: () => true` não injeta prévia/nota/estatística/livro
    sintéticos (incluindo o item 1 sem guarda) nem grava as lojas; (2) dado
    salvo pelo usuário continua sendo lido: atividade publicada com spec
    explícito, nota salva, estatística registrada por controle/evento e livro
    importado.
  - `tests/casca-estudo.test.mjs`: removidos helpers de seed do teste;
    `depsEstudo`/`depsLivros` não passam mais `sementeDeProva`; os testes de
    livros passaram a publicar um **livro de teste persistido** no mundo fake
    (`indiceLivroDeTeste`/`publicarLivroDeTeste`) antes de listar/abrir (o
    índice de teste mantém os 12 páginas/blocos/exercícios para cobrir os
    mesmos comportamentos de leitura/correção/marcas/quiz); os testes de
    estatísticas passaram a gravar uma **loja de teste persistida**
    (`gravarStatsDeTeste`, mesmos 6 dias/4 prompts para os tetos e tentativas)
    em vez de pedir ao shim que semeasse; o teste de atividade agora publica
    um `spec` explícito no lugar de `previa-b7-1`; teste "runtime limpo..."
    renomeado (não fala mais em flag de prova); comentários atualizados.
  - `tests/casca-b11-editor-p1.test.mjs`: teste que afirmava a semente sob a
    costura virou regressão de perfil virgem vazio (leitura vazia e sem gravar
    `pdf-notes.json`); mensagem do teste P1-3 ajustada.
  - `tests/casca-b11-editor-p1-recheck.test.mjs`: o teste de quarentena da
    semente virou "costura de prova não semeia nem quarentena na leitura;
    salvar real quarentena a loja corrompida" (leitura devolve `[]`, não toca
    o arquivo; `studyNotesSave` faz a quarentena e grava a nota do aluno).
  - `tests/casca-b11-fatia3.test.mjs`: removido o fake do comando Rust
    `casca_livro_pdf_sintetico` (não existe mais).
  - `tests/casca-leitor-conversas.test.mjs`: removido `previews: [{previaId:
    'previa-b7-1', ...}]` do fixture de `activities.json` (campo que só
    existia para a semente).
  - `tests/migracao-pasta-e2e.test.mjs`, `tests/migracao-pasta-shims.test.mjs`,
    `tests/relogio-estatisticas.test.mjs`, `tests/casca-b11-editor-p2.test.mjs`,
    `tests/casca-sem-semente-revisao.test.mjs`: continuam verdes sem usar
    semente (os `sementeDeProva: () => false` remanescentes são só dep inerte
    nos fakes).

## 3. Scripts/pares do harness afetados (recaptura da parte 1)

Nenhuma semente nova foi criada no porte. Dependências das sementes removidas:

| Semente | Script(s) / par | Evidência (arquivo:linha) / motivo |
|---|---|---|
| Prévia de atividade (`previa-b7-1`) | Nenhum script citava `previa-b7-1` diretamente; scripts que publicam atividade/peça pelo porte faziam `activities.json` ganhar `previews` via `semearPrevia`: `scripts/provar-tauri-b11f12.mjs`, `scripts/provar-tauri-b11pend.mjs`, `scripts/provar-tauri-b11porte.mjs` (rotas `piece-publish`; respectivos pares `capturar-153-b11f12.mjs`/`capturar-153-b11pend.mjs`) | `provar-tauri-b11f12.mjs:5`, `provar-tauri-b11pend.mjs:7`, `provar-tauri-b11porte.mjs:15`; sem dependência visual encontrada (a prévia não aparece em tela), mas o estado/loja de atividades perdia a escrita sintética; recapturar/verificar os pares que comparam estado. |
| Nota (`nota-semeada-b7`) | `scripts/provar-tauri-anotacao-remover.mjs` | `:6-7` e `:22` dependem explicitamente da anotação semeada por `semearNotas`; agora precisa de semente própria do harness. |
| Nota (via cópia do runtime do porte sob `TUTOR_FAKE`) | `scripts/provar-tauri-b11f3.mjs` × `scripts/capturar-153-b11f3.mjs` | `capturar-153-b11f3.mjs:76-81` copia `pdf-notes.json` do runtime do porte (`casca-<tema>`), que era semeado sob `TUTOR_FAKE=1` (`provar-tauri-b11f3.mjs:114`); sem a semente, o arquivo copiado passa a ser `{}` (mesmo vazio dos dois lados). |
| Nota/estatísticas (runtime/template herdado) | `provar-tauri-b7.mjs` × `capturar-153-b7.mjs`; e pares que copiam o `virgem`/template B7 com `TUTOR_FAKE=1`: `provar-tauri-b11f5.mjs` × `capturar-153-b11f5.mjs`, `provar-tauri-b11f8.mjs` × `capturar-153-b11f8.mjs`, `provar-tauri-b11f10.mjs` × `capturar-153-b11f10.mjs`, `provar-tauri-b11f12.mjs` × `capturar-153-b11f12.mjs`, `provar-tauri-b11f4.mjs` × `capturar-153-fullscreen.mjs`, `provar-tauri-tutormesa.mjs`, `provar-tauri-tutorreal.mjs` | `capturar-153-b7.mjs:67-68` copia `pdf-notes.json`/`study-stats.json` de `PROVA_TAURI/estudo` se existirem; `provar-tauri-b11f5.mjs:103,154`, `provar-tauri-b11f8.mjs:135`, `provar-tauri-b11f10.mjs:33,60,82`, `provar-tauri-b11f12.mjs:28,55,69`, `provar-tauri-b11f4.mjs:37,98`, `provar-tauri-tutormesa.mjs:32,73,118`, `provar-tauri-tutorreal.mjs:37,78,135` herdam o runtime/template antigo com `TUTOR_FAKE=1`; recapturar com runtime limpo. |
| Estatísticas (`semente-b7-*`) | `provar-tauri-b7.mjs` × `capturar-153-b7.mjs` (cenário `estatisticas`, quando roda com `TUTOR_FAKE`/`estrutura`) | `provar-tauri-b7.mjs:122` liga `TUTOR_FAKE` em `estrutura` e `capturar-153-b7.mjs:65-68` copia `study-stats.json` do runtime do porte; antes o resumo mostrava a semente de 6 dias/4 prompts. `scripts/semente-estatisticas-congelada.mjs` NÃO dependia do porte (escreve o próprio `study-stats.json` congelado igual dos dois lados); `capturar-par-estatisticas-relogio.mjs:112-113` e `capturar-par-plano-checkbox.mjs:112-113` usam essa semente própria e `pdf-notes.json` `{}`, sem depender de `semearStats`/`semearNotas`. |
| Livro (`Cálculo sintético` / PDF/capa/índice) | `provar-tauri-b7.mjs` × `capturar-153-b7.mjs` | `capturar-153-b7.mjs:36,64` exige e copia `PROVA_TAURI/livros` gerado pela semente do porte; `provar-tauri-b7.mjs:245-308` (livros/plano/tinta) abre o livro sintético. Recapturar com livro importado/semente do harness. |
| Livro | `scripts/provar-fix-livros-progresso.mjs` | `:4,93-94,121` abre o livro sintético semeado sob `TUTOR_FAKE=1` e exige 1 livro no runtime; precisa de semente própria do harness. |
| Livro (cópia de `livros/` do `virgem`) | `provar-tauri-b11f3.mjs` × `capturar-153-b11f3.mjs` | `provar-tauri-b11f3.mjs:88` copia `VIRGEM/livros` (continha o livro sintético antigo); `capturar-153-b11f3.mjs:72` copia `LIVROS_PORTE` da importação real. Sem o seed, a estante inicial nasce vazia e o par deve ser recapturado (já estava na recaptura por outras sementes). |
| Livro (herdado de `virgem`/template) | `provar-tauri-b11f5.mjs`, `provar-tauri-b11f8.mjs`, `provar-tauri-b11f10.mjs`, `provar-tauri-b11f12.mjs`, `provar-tauri-b11f4.mjs`, `provar-tauri-tutormesa.mjs`, `provar-tauri-tutorreal.mjs` (e respectivos `capturar-153-*`) | mesmas cópias de runtime/template acima (`b11f5:103`, `b11f4:98`, `tutormesa:73`, `tutorreal:78`, templates `b11f10:60`/`b11f12:55` a partir do `b11f8`), com `TUTOR_FAKE=1`: herdavam `livros/` se existisse no template; recapturar com runtime limpo. |

Não dependem das sementes removidas (verificação de leitura): `scripts/semente-mesa-limpa.mjs`
e `scripts/semente-b11f3.mjs` (sementes próprias do harness), `scripts/capturar-par-*.mjs`
(usam `semente-estatisticas-congelada` e `pdf-notes.json` vazio próprio),
`scripts/provar-tauri-b11editor.mjs`, `provar-tauri-b11sel.mjs`,
`provar-tauri-b11r5menu.mjs` (pré-gravam `pdf-notes.json` `{"curso-b1":[]}` para
não herdar nota semeada).

## 4. Vermelho / verde

- **Vermelho (antes da remoção)**: `node --test tests/casca-sem-semente-porte.test.mjs`
  em `capturas-sem-semente-porte/vermelho-fatia.txt` — `tests 10 / pass 3 /
  fail 7` (exit 1):
  - `activityList()` no perfil virgem gravou `activities.json` (semente
    `previa-b7-1`);
  - `studyNotesRead()` com `sementeDeProva: () => true` devolveu
    `[{id:'nota-semeada-b7', note:'Anotação sintética da prova B.7: rever o enunciado do teorema.'...}]`;
  - `studyStatsSummary()` devolveu totais `[12600, 12, 4]` (6 dias sintéticos
    + 4 prompts `semente-b7-*`);
  - `livrosListar()` devolveu `{livros:[{titulo:'Cálculo sintético — funções e limites', ...}]}`;
  - o teste de "nota salva pelo aluno continua na leitura" recebeu 2 itens
    (nota salva + `nota-semeada-b7`) em vez de 1.
- **Verde (depois da remoção)**: `node --test tests/casca-sem-semente-porte.test.mjs`
  em `capturas-sem-semente-porte/verde-fatia.txt` — `tests 10 / pass 10 /
  fail 0` (exit 0).
- **Suíte ajustada + full `npm test`** (bash, `node --test tests/*.test.mjs`,
  `capturas-sem-semente-porte/npm-test.txt`, exit 0): `tests 1015 / suites 9
  / pass 1012 / fail 0 / cancelled 0 / skipped 3 / todo 0`, `duration_ms
  129632.8285`. (Antes: 1005 testes; +10 do arquivo novo.)

## 5. Gates

- **Gerador 2×** (`capturas-sem-semente-porte/gerador-check-fidelidade.txt`):
  - 1ª: `gerar-shim-casca: CSP sha256-0Ym3X1xVPfaz0+5vnfx0ftihXrrJok3RiurWRW6JGAA= -> sha256-cTsg7C9HlMqK2YarJRrbl9/afgTsKTEKVfbEwEVvAJI= (3 ocorrências)`;
    `casca.html` sha256 `bf8326cbb3835320f03e38852d6253f6466117068ccbe44c4cec8c37abdd5653`.
  - 2ª: `gerar-shim-casca: shim inalterado (sha256-cTsg7C9HlMqK2YarJRrbl9/afgTsKTEKVfbEwEVvAJI=)`;
    mesmo sha256.
- **`npm run check`** (`capturas-sem-semente-porte/check.txt`):
  `check: sintaxe ok em 393 arquivos.` (exit 0).
- **`npm run verify:fidelidade`** (`capturas-sem-semente-porte/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0).
- **Rust pela trava** (`capturas-sem-semente-porte/rust-test.txt`):
  `../comum/pesado.sh cargo test --offline --release --manifest-path
  src-tauri/Cargo.toml` com `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_PROFILE_DEV_DEBUG=line-tables-only`, exit 0: `running 355 tests` na
  lib → `354 passed; 0 failed; 1 ignored`; 3 alvos bin com 1 teste cada
  (`1 passed; 0 failed`) e 0 doctests. O teste removido
  `pdf_sintetico_deterministico` não aparece mais.
- **Build `.app` pela trava** (`capturas-sem-semente-porte/build-app.txt`):
  `../comum/pesado.sh ./node_modules/.bin/tauri build --config
  '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}'
  --bundles app` com o mesmo `CARGO_HOME`/`CARGO_TARGET_DIR` e
  `CARGO_PROFILE_DEV_DEBUG=line-tables-only`; data 17/12 00:54:16, `uptime`
  0:54 (load 5.23), `df -k /` pré 41124996 KiB livres (> piso 14648438 KiB);
  `build_exit=0`; prebuild `copiar-pdfjs` + `gerar-shim-casca` (shim
  inalterado, sha256 `sha256-cTsg7C9HlMqK2YarJRrbl9/afgTsKTEKVfbEwEVvAJI=`),
  `vite build`, bundle 25.70 MiB assinado "Learning Canvas Code Signing";
  copiado para `/tmp/sem-semente-porte-app/Summa.app` (binário 26.881.216 B,
  `codesign` Authority "Learning Canvas Code Signing").
- **`npm run test:janela`** (`capturas-sem-semente-porte/test-janela.txt`,
  exit 0): **10/10 casos** passaram em 44.4 s com
  `SUMMA_TESTE_BIN=/tmp/sem-semente-porte-app/Summa.app/Contents/MacOS/summa-nativo-tauri`
  e `SUMMA_TESTE_SAIDA=/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/sem-semente-porte-janela-saida`
  (SSD interno). Casos: `boot-eventos`, `primeira-pagina`,
  `salto-impressa-700`, `busca-contador`, `chat-formulas`,
  `geogebra-carregado`, `tema-claro`, `casca-livre`, `casca-curso`,
  `tema-escuro`.

## 6. Lacunas

- `casca-real/src` intocada; `ESTADO.md`/`PARIDADE.md` intocados;
  `casca.html` só via gerador; nenhum push/tag/trailer e config do T3 não
  alterada.
- Os scripts/pares da seção 3 não foram recapturados aqui (por instrução vão
  para a recaptura da parte 1); alguns ainda citam comentário/fixture da
  semente antiga no lado do harness e precisam de semente própria do harness
  (nunca nova semente no porte).
- O porte não tinha resolução de prévia em memória; com a remoção,
  `activityPublishPreview` só publica com `spec` completo e devolve o erro
  nomeado de prévia inexistente quando recebe só `previaId` (como antes sem o
  seed). O fluxo real de prévia do shim-boot (`activity-preview`/
  `activity-publish`) já passa o spec completo. Não foi feita verificação
  visual de prévia/atividade no app empacotado (fora do objetivo; coberto
  pelos testes de shim e pela suíte).
- `sementeConfig` permaneceu e foi confirmado como equivalente de `config.json`
  vazio (seção 1.5), com a diferença já existente de detecção de
  `xournalPath` no boot do porte; não semeia dados de estudo.
- O `test:janela` e o build foram feitos no Mac compartilhado; carga/df no
  momento da build estão no log (`capturas-sem-semente-porte/build-app.txt`).
