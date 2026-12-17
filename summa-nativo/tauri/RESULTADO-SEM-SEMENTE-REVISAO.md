# RESULTADO — sem semente de revisão/cards (sem-semente-revisao)

16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/sem-semente-revisao`,
branch `t3/sem-semente-revisao`, base `5787f815` (fase-1 com `opencode-catalogo`).

## Progresso

- 16/12 21:10 — fiel 1.5.3 conferida (só leitura): NÃO semeia revisões nem
  cards num perfil virgem; evidência abaixo. Seguindo para a remoção no porte.
- 16/12 21:15 — teste comportamental novo escrito e rodado VERMELHO em
  `tests/casca-sem-semente-revisao.test.mjs` (2/2 falham: o shim semeia item
  sintético no Caderno e grava `review.json` no boot virgem).
- 16/12 21:18 — `semearRevisao` e `enriquecerB7` (partes `review`/`cards`)
  removidos; teste novo VERDE (2/2); teste que afirmava a semente ajustado
  para salvar o item pelo fluxo real (`reviewSave`).
- 16/12 21:31 — `npm test` inteiro em bash: 1005 testes, 1002 pass, 0 fail,
  3 skipped (exit 0).
- 16/12 22:00 — build `.app` pela trava (`pesado.sh`, `--bundles app`,
  identidade "Learning Canvas Code Signing") concluído; `.app` copiado para
  `/tmp/sem-semente-revisao-app/Summa.app` (25.73 MiB).
- 16/12 22:04 — `npm run test:janela` com o `.app` copiado: 10/10 (exit 0;
  primeira tentativa 9/10 por timeout de boot a frio em `boot-eventos`,
  registrada em `test-janela-tentativa1-9de10.txt`).

## 1. Evidência da fiel 1.5.3 (`~/Developer/summa/desk`, versão 1.5.3, só leitura)

A fiel **não** gera dados de exemplo/seed/demo de revisão (`review`) nem de
cards de estudo no boot nem no estado inicial de um perfil virgem.

- **Revisão é leitura pura do disco, vazia sem `review.json`**:
  - `review.cjs:37` — `FILENAME = 'review.json'`.
  - `review.cjs:119-128` — `readStore`: `statSync`/`readFileSync` e, em
    qualquer erro (inclusive `ENOENT`), devolve `{}`; nunca cria arquivo.
  - `review.cjs:135-138` — `readItems(runtime, courseId)` devolve
    `normalizeList(store[keyOf(courseId)])` (lista vazia sem arquivo).
  - `review.cjs:145-148` — `bookGroups(runtime)` idem para livros.
- **Escritas de revisão só entram por ação do usuário/ferramenta**:
  - `study-records-host.cjs:107-127` — handler IPC `review-save` chama
    `review.reviewSave` quando o renderer envia um item salvo/editado.
  - `src/boot-host.mts:272-284` (chamada em `:278`) — `review.reviewSave`
    só dentro do callback de aceite de proposta de revisão
    (`reviewProposalHost`, decisão do aluno), não no boot.
  - `src/livros/exercicio-host.cjs:42-45` — gravação a partir de exercício
    respondido pelo aluno.
- **Agenda (`review-schedule.json`) não escreve nem semeia com lista vazia**:
  - `src/study-data/review-schedule.cjs:275-323` — `sync` só marca
    `changed = true` ao inserir item de `options.items` ou alterar item
    existente; com `items: []` e loja vazia, `changed` fica falso e
    `writeStore` (`:312-317`) não roda.
  - `src/study-data/services.cjs:58` e `:121-139` — `reviewToday` chama
    `syncReview` com `items: review.readItems(runtime, courseId)` (fonte
    única: `review.json`).
- **Cards de estudo também são leitura pura/só ferramenta do tutor**:
  - `card-store.cjs:128-145` — `readAll`: `readFileSync` do arquivo da
    sessão e `return []` em `ENOENT`/inválido; nada é criado na leitura.
  - `card-store.cjs:185-211` — `createCard` só é chamado por
    `card-session.cjs:47-56` (`show`, ferramenta do tutor) e
    `card-session.cjs:66-76` (`suggestNote`, sugestão do tutor); o boot não
    chama nenhum dos dois.
- **Boot e estado inicial**:
  - `src/boot-host.mts:61-68` — `loadBootState` só cria `configDir` e
    `runtime` (`mkdirSync`); não cria `review.json`, `review-schedule.json`
    nem `cards/`.
  - `config.cjs:330-337` — `seedConfig` semeia só `config.json` (vault,
    runtime, caminhos, `courses: []`); nada de revisão/cards.
  - `course-state-host.cjs:191-196` — `reviewPayload()` lê
    `review.readItems` + `review.bookGroups` (vazio em perfil virgem) e
    `:263` (`initialData`) devolve `review: reviewPayload()`.
  - `src/study-data/annotations.cjs` / `card-host.cjs` — sem chamada de
    escrita no boot; `cardHost.list` só lê `cardStore.listCards`.
  - Renderer: `src/state.mjs:44` nasce com `reviewItems: []` e `:564` aplica
    `data.review` (lista vazia do host).
- **Prova executada com os módulos reais da fiel** (runtime temporário
  vazio em `.../T/opencode/fiel-virgem.*`, removido ao fim):
  - `review.readItems(rt, 'curso-b1')` → `[]`
  - `review.bookGroups(rt)` → `[]`
  - `cards.listCards(rt, 'sessao-virgem')` → `[]`
  - `schedule.sync(rt, {courseId:'curso-b1', items: [], today: 20000})` →
    `{"items":[],"added":0,"kept":0}`
  - arquivos no runtime depois: `[]` (nenhum `review.json`,
    `review-schedule.json` ou `cards/` criado).

Conclusão: a fiel não semeia → prossegue a remoção do porte/shim conforme o
pedido.

## 2. O que saiu (diff resumido)

- `casca-real/estudo-shim.mjs`:
  - removida a função `semearRevisao()` (que criava 3 itens sintéticos de
    Caderno sob `sementeDeProvaAtiva()` — tutor fake/medir — e gravava
    `review.json` + `review-schedule.json` com graus hoje/amanhã/+3 dias) e
    sua chamada no início de `studyReviewToday()`.
  - comentário da guarda da aba Livre atualizado (não fala mais de semente
    de demos).
  - mantidos `sementeDeProvaAtiva`/`sementeDeProva` (ainda usados por
    `semearNotas` e `semearStats`, fora desta fatia), `lerItensReview` e
    `reviewSaveOp` (API real do Caderno).
- `casca-real/shim-boot.mjs`:
  - removida `enriquecerB7(dados)` (as duas partes `review`/`cards`) e os
    dois chamadores (`dadosMesaCorrente` e `api.init`), que passam a usar
    direto `metodosConfig.construirDadosIniciais()`; `construirDadosIniciais`
    já nasce com `review: []` e `cards: []` (estado inicial vazio da fiel em
    perfil virgem).
  - mantidos `obterEstudoB7`, `obterCartaoB7`, `delegadosCartaoB7` e
    `NOMES_CARTAO_B7` (métodos reais de IPC expostos ao renderer).
- `casca.html`: regenerado pelo gerador (2ª rodada "shim inalterado"; hash
  abaixo).
- testes:
  - **novo** `tests/casca-sem-semente-revisao.test.mjs`: (1) `studyReviewToday`
    com `sementeDeProva: true` em loja virgem devolve vazio e não grava
    `review.json`/`review-schedule.json`; (2) boot real do shim com
    `tutorFake: true` em runtime virgem devolve `review: []` e `cards: []`,
    `studyReviewToday()` e `cardList()` vazios e não grava lojas de Caderno
    ou cartões.
  - `tests/casca-estudo.test.mjs`: o teste "revisão: item semeado entra na
    fila, graduar agenda a próxima data" vira "revisão: item salvo entra na
    fila, graduar agenda a próxima data" — agora salva o item pelo fluxo
    real (`reviewSave`) em vez de depender de `depsEstudo(mundo, true)` +
    `semearRevisao`; o restante (fila, `nextLabel`, graduar, `nextDue`)
    continua igual.
  - `tests/casca-b11-exportwhere.test.mjs` e comentários de
    `scripts/semente-mesa-limpa.mjs` / `scripts/semente-b11f3.mjs`: texto
    atualizado para não citar `semearRevisao`/`semearPlanoSeVazio` (a
    semente do harness continua sendo gravada pelos próprios scripts, sem
    tocar no produto).

## 3. Scripts/pares afetados (vão para a recaptura da parte 1)

Nenhuma semente nova foi criada. Scripts de harness que montavam o par
dependendo da semente do shim (ou de runtime/template copiado com ela):

| Script(s) | Par afetado | Motivo (arquivo:linha) |
|---|---|---|
| `scripts/provar-tauri-b11sel.mjs` × `scripts/capturar-153-b11sel.mjs` | `capturas-prova-b11sel/*` (seleção/tinta) | porte sobe com `SUMMA_NATIVO_TUTOR_FAKE=1` (`provar-tauri-b11sel.mjs:281`) e `estudo/` sem `review.json` (`:45-71`): o selo `Caderno 1` na foto do porte vinha de `semearRevisao` (já registrado em `RESULTADO-PLANO-SEMENTE.md`). Recapturar. |
| `scripts/provar-tauri-b11r5menu.mjs` × `scripts/capturar-153-b11r5menu.mjs` | `capturas-prova-b11r5menu/*` (menu nativo/atalhos) | mesmo caso: `SUMMA_NATIVO_TUTOR_FAKE=1` (`provar-tauri-b11r5menu.mjs:167`) e `estudo/pdf-notes.json` sem `review.json` (`:57-83`); o "selo 1 no Notebook" era a semente de revisão (`RESULTADO-PLANO-SEMENTE.md`). Recapturar. |
| `scripts/provar-tauri-b11f5.mjs` × `scripts/capturar-153-b11f5.mjs` | `capturas-prova-b11f5/*` (sidechat/passividade) | porte copia `virgem` da B.7 (`provar-tauri-b11f5.mjs:88-105`) e sobe com `SUMMA_NATIVO_TUTOR_FAKE=1` (`:154`); a foto do porte trazia `Caderno 1` (semente de revisão) além do plano. Recapturar. |
| `scripts/provar-tauri-b11f8.mjs` × `scripts/capturar-153-b11f8.mjs` | `capturas-prova-b11f8/*` / template `casca-b11f8-prova/casca-lado-claro` | runtime nasce com `estudo/` vazio (`provar-tauri-b11f8.mjs:100-127`) e `SUMMA_NATIVO_TUTOR_FAKE=1` (`:135`): `semearRevisao` gravava `review.json`/`review-schedule.json` no boot, que viravam o template de `b11f10`/`b11f12`. Recapturar os pares derivados. |
| `scripts/provar-tauri-b11f10.mjs` × `scripts/capturar-153-b11f10.mjs` | `capturas-prova-b11f10/*` (rodada/passividade) | copia `TEMPLATE` de `casca-b11f8-prova/casca-lado-claro` (`provar-tauri-b11f10.mjs:33,60`) com `SUMMA_NATIVO_TUTOR_FAKE=1` (`:82`); a foto/Contexto do porte mostrava `1 revisão vencida` (semente de revisão). Recapturar. |
| `scripts/provar-tauri-b11f4.mjs` (`fullscreen`) × `scripts/capturar-153-fullscreen.mjs` | `capturas/par-fullscreen-{claro,escuro}.png`, `capturas/casca-b11f4-fullscreen-*` | porte copia `VIRGEM` (`provar-tauri-b11f4.mjs:37,97-99`) e a fiel copia `review.json`/`review-schedule.json` do runtime da prova Tauri (`capturar-153-fullscreen.mjs:65-68`); o `virgem/estudo` da cache tinha `review.json` de 945 B e `review-schedule.json` da semente antiga. Recapturar com o runtime limpo. |
| `scripts/provar-tauri-b11f3.mjs` × `scripts/capturar-153-b11f3.mjs` | `capturas/153-b11f3-*` × `capturas/casca-b11f3-*` (B7#2/B7a) | a revisão é semente própria do harness (`semente-b11f3.mjs`, igual dos dois lados; não depende de `semearRevisao`), mas o porte copia `livros/` de `VIRGEM` (`provar-tauri-b11f3.mjs:88`) e a fiel recebe `planoSemeado` (`capturar-153-b11f3.mjs:46-63`); o par já estava marcado para recaptura pela semente do plano (`RESULTADO-PLANO-SEMENTE.md`, B7#2/B7a). Não depende desta fatia para rodar; recapturar junto na parte 1. |
| `scripts/provar-tauri-b7.mjs` × `scripts/capturar-153-b7.mjs` | `capturas-aba-livros/*`, `capturas/par-livros-*`, `capturas/153-b7-plano-*` × `casca-b7-plano-*` | `capturar-153-b7.mjs:30,67-70` copia `review.json`/`review-schedule.json` de `PROVA_TAURI/estudo` (o `virgem/estudo` semeado pelo shim antigo); o par já cai em recaptura pela semente do plano. Recapturar com `virgem/estudo` limpo. |
| `scripts/provar-tauri-b11f12.mjs` × `scripts/capturar-153-b11f12.mjs` | `capturas-prova-b11f12/*` | copia `TEMPLATE` de b11f8 (`provar-tauri-b11f12.mjs:28,55`); a peça é sintética própria e a foto em tela cheia não depende de Caderno/Plano, mas o template carrega o `review.json` antigo — regenerar o template limpo antes da recaptura da parte 1. |
| `scripts/provar-tauri-tutormesa.mjs`, `scripts/provar-tauri-tutorreal.mjs` | pares do tutor (`capturas-tutor-mesa-correcao/*`, `capturas-tutor-real-tela-inteira/*`) | copiam `VIRGEM` (`provar-tauri-tutormesa.mjs:32,73`; `provar-tauri-tutorreal.mjs:37,78`) e rodam com tutor fake (`:118` / `:135`); o runtime herda o `review.json` do `virgem/estudo` antigo. Recapturar com `virgem/estudo` limpo. |

Não dependem desta semente (seed própria igual dos dois lados ou escopo sem
Plano/Caderno visível): `scripts/semente-mesa-limpa.mjs` usada por
`provar-tauri-b11attach.mjs`, `provar-tauri-exportwhere.mjs`,
`provar-tauri-b11d23phone.mjs`, `provar-tauri-phone-sonda-fonte.mjs`,
`provar-tauri-phonepar.mjs`, `provar-tauri-r3par.mjs`,
`provar-tauri-openimage.mjs`; `scripts/semente-b11f3.mjs` usada por
`capturar-par-estatisticas-relogio.mjs`, `capturar-par-plano-checkbox.mjs` e
`capturar-par-plano-lacunas.mjs`; `provar-tauri-b11f19.mjs` (aba Livre:
`semearRevisao` já era barrada por `ehCursoLivreEstudo`, e a própria fatia
19 fica sem Caderno de curso).

## 4. Vermelho / verde

- Vermelho (antes da remoção): `node --test tests/casca-sem-semente-revisao.test.mjs`
  em `capturas-sem-semente-revisao/vermelho-fatia.txt` — 2/2 falham:
  - `studyReviewToday` com `sementeDeProva: true` devolveu 1 item vencendo
    hoje (`"Qual é a derivada de x^2?"`, id `6dd10a210fbbfecd`) e gravou
    `review.json` + `review-schedule.json`; esperado `[]`/sem arquivo.
  - boot virgem com `tutorFake: true`: `studyReviewToday` devolveu o item
    semeado `Qual é a derivada de x^2?` (id `6dd10a210fbbfecd`); esperado
    `[]` e nenhuma loja de Caderno/cartões gravada (o `semearRevisao`
    grava `review.json` a cada `reviewSaveOp` e a agenda no fim).
- Verde (depois da remoção): `node --test tests/casca-sem-semente-revisao.test.mjs`
  em `capturas-sem-semente-revisao/verde-fatia.txt` — `tests 2 / pass 2 /
  fail 0` (exit 0).
- Fatia + adjacentes (casca-estudo, casca-b11-exportwhere,
  casca-b11-fatia3, casca-b11-r11-notecard, casca-boot-catalogo,
  casca-sem-semente-revisao) em
  `capturas-sem-semente-revisao/verde-fatia-adjacentes.txt` — `tests 75 /
  pass 75 / fail 0` (exit 0).

## 5. Gates

- **Gerador 2×** (`node scripts/gerar-shim-casca.mjs`, log
  `capturas-sem-semente-revisao/gerador-check-fidelidade.txt`):
  - 1ª: `CSP sha256-iv7VqzhL2yXkqbduirv0AamUbTcppMdz1DyRlAuTQxo= -> sha256-S714IgbXvaa00OomgcoS9Ss7BW+TRaK80fBM5RObBdc= (3 ocorrências)`;
    `casca.html` sha256 `a08708ec7a78e9112a7a9f2160e14e15a8816d6c4294799e00612a3e0e254b59`.
  - 2ª: `gerar-shim-casca: shim inalterado (sha256-S714IgbXvaa00OomgcoS9Ss7BW+TRaK80fBM5RObBdc=)`;
    mesmo sha256 `a08708ec7a78e9112a7a9f2160e14e15a8816d6c4294799e00612a3e0e254b59`.
- **`npm run check`**: `check: sintaxe ok em 392 arquivos.` (exit 0).
- **`npm run verify:fidelidade`**: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0).
- **`npm test` inteiro em bash** (`capturas-sem-semente-revisao/npm-test.txt`,
  `node --test tests/*.test.mjs`, exit 0): `tests 1005 / suites 9 / pass 1002
  / fail 0 / cancelled 0 / skipped 3 / todo 0`, `duration_ms 139424.34475`.
- **Build `.app` pela trava** (`capturas-sem-semente-revisao/build-app.txt`):
  `../comum/pesado.sh ./node_modules/.bin/tauri build --config
  '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}'
  --bundles app` com `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `df -k /` pré 45571424 KiB livres (45.5 GB-equivalentes > piso
  14648438 KiB), `uptime` 1.89; `build_exit=0`; bundle 25.73 MiB assinado
  como "Learning Canvas Code Signing"; copiado para
  `/tmp/sem-semente-revisao-app/Summa.app` (binário 26.909.600 B).
- **`npm run test:janela` com o `.app` copiado**
  (`capturas-sem-semente-revisao/test-janela.txt`, exit 0): **10/10 casos**
  passaram em 42.0 s (`SUMMA_TESTE_BIN=/tmp/sem-semente-revisao-app/Summa.app/Contents/MacOS/summa-nativo-tauri`,
  `SUMMA_TESTE_SAIDA=/tmp/sem-semente-revisao-janela-saida2`). A primeira
  tentativa deu 9/10 por timeout de 30 s no boot a frio de `boot-eventos`
  (guardada em `test-janela-tentativa1-9de10.txt`); a reexecução passou
  10/10 com `boot-eventos (2.9 s)`.

## 6. Lacunas

- `casca-real/src` intocada; `ESTADO.md`/`PARIDADE.md` intocados; `casca.html`
  só via gerador; nenhum push/tag/trailer.
- A remoção de `enriquecerB7` deixa `review`/`cards` do `init` sempre `[]` em
  qualquer perfil (como `construirDadosIniciais` já declarava em
  `casca-real/config-metodos.mjs:288`); o renderer carrega o Caderno real por
  `studyReviewToday()` (`header-tabs.mjs:73`, `review.mjs:126`) e os cartões
  por `connect`/`openSession` (`apoio-shim.mjs:613,853,879` via
  `capasDeSessao`) — em perfil virgem é o mesmo vazio da fiel. Não foi feita
  verificação visual de um perfil não-virgem com Caderno/cartões persistidos
  no app empacotado (fora do objetivo da fatia; coberto pelos testes de
  `cardList`/`studyReviewToday` e pela suíte inteira).
- A semente de notas (`semearNotas`), estatísticas (`semearStats`) e livros
  (`livros-shim.mjs`) sob `sementeDeProva` ficou como estava (fora desta
  fatia; o pedido restringe a revisão/cards).
- Pares visuais citados na seção 3 não foram recapturados aqui (vão para a
  recaptura da parte 1, por instrução).
- O `npm test` inteiro foi rodado neste Mac conforme o pedido (1005/1002
  pass/3 skipped); o teste novo e os adjacentes foram também rodados
  isoladamente (`verde-fatia.txt`, `verde-fatia-adjacentes.txt`).

## Revisão da orquestradora (16/12 ~21:45 BRT)

O `enriquecerB7` **não era semente**: ele lia o Caderno persistido (`lerItensReview` sobre `review.json`) e a lista de cartões
(`cardList`) para o `init`, como o `review: reviewPayload()` da fiel (`desk/course-state-host.cjs:191-196,263`). A semente era só a
`semearRevisao()` (que gravava um item sintético quando o balde estava vazio), já removida. Removê-lo fazia o `init` devolver sempre
`review: []` mesmo com Caderno salvo pelo aluno (regressão em relação à fiel). `shim-boot.mjs` voltou ao conteúdo da fase-1 (com o
`enriquecerB7`); sem a `semearRevisao`, ele devolve `[]` no perfil virgem, como a fiel.

Teste de regressão em `tests/casca-sem-semente-revisao.test.mjs`: item salvo por `reviewSave` volta no `init` seguinte.
Vermelho com o `shim-boot.mjs` sem `enriquecerB7`: `pass 1, fail 1`; verde com ele: `pass 2, fail 0`.
