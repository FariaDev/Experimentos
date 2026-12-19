# Resultado — navegacao-guarda-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/navegacao-guarda-fiel` criado de `89d6d9c6` (`t3/ggb-livre-restante`), sem
mesclar. Sem subagentes, sem stash, sem push, sem trailer, sem build, sem
app/fiel, sem rede real, sem dados reais. `ESTADO.md`, `PARIDADE.md`,
`casca-real/src`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e `testes-janela/` intocados. `node_modules` segue
como estava (sem `npm install`/`ci`); `package.json`/lock intocados. Rust não
mudou; `cargo test` não rodado. Fiel só leitura em `~/Developer/summa/desk`.

## Premissa que não bateu com a fiel (registrada antes do porte)

O pedido dizia `assertNoNav` em `save-state`/atalhos. Na fiel v1.5.3:

- `desk/desk-state-host.cjs:54` registra `save-state` **sem** `assertNoNav`:
  `registrar.handle('save-state',(_e,value)=>save(value));`. O único guard no
  arquivo é em `layout-presets-save` (`:63-64`).
- `desk/preload.cjs` (remap de teclas) e `desk/src/keys.mjs`/`src/main.mjs`
  (atalhos do renderer) não chamam `assertNoNav`; os atalhos que navegam ou
  gravam caem nos canais IPC guardados abaixo.
- Por isso o porte **não** ganhou guarda em `save-state` nem em `atalhos-shim`:
  o teste comportamental prova que `save-state` continua gravando durante a
  navegação, como a fiel. `layout-presets-save` (o canal de presets/atalho de
  layout) recebeu `assertNoFreeMutation` + `assertNoNav`.

## Linhas da fiel

### Guardas (`desk/desk-guards-host.cjs`)

- `:21` `assertNoFreeMutation()`: se `live.freeMutation`, lança
  `err.busy.operation` — pt-BR `Aguarde a operação em andamento terminar.` /
  en `Wait for the operation in progress to finish.`.
- `:22` `assertNoNav()`: se `live.navInFlight`, lança `err.busy.switch` —
  pt-BR `Aguarde a troca de sessão terminar.` / en
  `Wait for the session switch to finish.`.
- `:23-28` `beginFreeMutation()`: se `freeMutation || navInFlight`, lança
  `err.busy.operation` (mesmo texto de operação, inclusive para navegação em
  voo).
- `:29-33` `endFreeMutation()`: roda o `persist()` adiado e libera a espera.
- `:42-44` `activityMutate()`: espera `freeMutation` terminar e então chama
  `freeMutate` (que recusa navegação com `err.busy.operation`).
- `:46-52` `withHostNav(fn)`: chama `assertNoFreeMutation()` (`err.busy.operation`),
  recusa `navInFlight` com `err.busy.switch`, marca `navInFlight=true` e limpa
  no `finally`.

### Pontos que chamam `assertNoNav` / `assertNoFreeMutation` / `withHostNav`

| Fiel (arquivo:linha) | Ponto | Recusa / espera |
|---|---|---|
| `desk/desk-state-host.cjs:63-64` | `layout-presets-save` | `assertNoFreeMutation();assertNoNav();` antes de validar/gravar (`err.busy.operation` / `err.busy.switch`) |
| `desk/study-host.cjs:30` | `study-search-open` | `withHostNav` envolve o handler inteiro |
| `desk/study-host.cjs:93-94` | `study-notes-save` | `assertNoFreeMutation();assertNoNav();` antes do escopo |
| `desk/study-host.cjs:99-100` | `study-notes-undo` | `assertNoFreeMutation();assertNoNav();` |
| `desk/study-records-host.cjs:107-120` | `review-save` | se não for livro (`:119`) `assertNoFreeMutation`; sempre `assertNoNav` (`:120`); livro (`livro:<64hex>`) pula só a guarda de mutação Livre |
| `desk/study-records-host.cjs:130-133` | `review-undo` | se `payload.courseId` não é livro (`:132`) `assertNoFreeMutation`; sempre `assertNoNav` (`:133`) |
| `desk/pdf-host.cjs:42-46` | `open-dropped-pdf` | valida índice do painel (`:45`) e então `assertNoFreeMutation();assertNoNav();` (`:46`), antes de validar o caminho e do `freeMutate` Livre |
| `desk/pdf-host.cjs:68-69` | `pdf-page-labels-save` | `assertNoFreeMutation();assertNoNav();` antes de validar o PDF |
| `desk/tutor-prompt-host.cjs:64-65` | `pi-prompt` | `assertNoFreeMutation();assertNoNav();` antes de qualquer validação/contato com o tutor |
| `desk/tutor-prompt-host.cjs:138-144` | `sendText` (resultado de cartão) | `try{assertNoFreeMutation();assertNoNav();}catch(error){return {sent:false,retryable:true,error:causeArg(error)};}` (`:143-144`) |
| `desk/src/boot-ipc-host.mts:98-100` | `chat-attach-pdf` | só `assertNoNav()` (`:99`), antes de `chatPdfHost.attach` |
| `desk/src/boot-ipc-host.mts:90-94` | `switch-course` | `withHostNav` |
| `desk/src/boot-ipc-host.mts:127-...` | `save-config` | `withHostNav` |
| `desk/session-library-host.cjs:96-101` | `library-chat-open` | `withHostNav` (envolve resolver + abrir) |
| `desk/session-library-host.cjs:102-120` | `new-session` | `withHostNav` |
| `desk/session-library-host.cjs:121` | `open-session` | `withHostNav(()=>openSessionWithinNav(file))` |
| `desk/quadro-open-host.cjs:159-162` | `quadro-open-from-course` | `withHostNav` (sem esperar mutação antes da guarda) |

### Equivalentes de escopo (checam `!navInFlight`)

- `desk/src/boot-host.mts:261` `activityScopeIsCurrent`: falso durante
  `live.navInFlight`; usado pelo host de atividades e pela proposta de revisão
  (`:274,277`).
- `desk/src/boot-host.mts:384` `scopeIsCurrent` do host de prévia de material:
  falso durante `live.navInFlight`.
- `desk/main.cjs:287` o timer de backup só roda fora de `freeMutation` e
  `navInFlight` (não lança erro; apenas pula).

## O que mudou no porte

- **`casca-real/livre-metodos.mjs`**:
  - `textosOcupado` (`:160`) fornece os textos fiéis `err.busy.operation`/
    `err.busy.switch` no idioma corrente (injetados pelo shim-boot).
  - `navegacaoAtiva` (`:174`), `afirmarSemMutacao` (`:179`, mensagem de
    operação) e `afirmarSemNavegacao` (`:184`, mensagem de troca) espelham
    `assertNoFreeMutation`/`assertNoNav`.
  - `comMutacao` (`:210`) usa a mensagem de operação (recusa mutação e
    navegação, como `beginFreeMutation`).
  - `comNavegacao` (`:230`) usa `afirmarSemMutacao` (operação) e
    `afirmarSemNavegacao` (troca), depois marca `navEmCurso`, como
    `withHostNav`.
- **`casca-real/shim-boot.mjs`**:
  - injeta as guardas em `criarSessoesLivres` (`textosOcupado` em `:2152`),
    `criarMetodosConfig` (`:2812-2814`), `criarMetodosEstudo` (`:3107-3109`),
    `criarHostRevisao` (`emNavegacao` em `:3289`), `criarBiblioteca` (`:4433`)
    e `criarMetodosTutor` (`:4996-4997`).
  - `layout-presets-save`/`save-config` ficam em `config-metodos.mjs`;
    `study-notes-*`/`study-search-open`/`review-*` em `estudo-shim.mjs`;
    `pi-prompt` em `apoio-shim.mjs`; `library-chat-open` em
    `biblioteca-shim.mjs` (todos com injeção opcional para fakes antigos).
  - `pdfPageLabelsSave` (`:4663`): `assertNoFreeMutation` + `assertNoNav` antes
    de `garantirPdfLeitor`.
  - `openDroppedPDF` (`:4905`): guardas depois da validação do índice do painel
    e antes de resolver/validar o caminho, como a fiel.
  - `attachChatPDF` (`:4935`): só `assertNoNav`, antes do picker/validação.
  - `enviarTextoTutor` do cartão (`:4061-4062`): devolve
    `{sent:false,retryable:true,error:<mensagem>}` quando há mutação/nav em
    voo, como `sendText` fiel.
  - `newSession`/`openSession`/`switchCourse` públicos ganham `comNavegacao` no
    fim da fiação (`:5757-5770`); `biblioteca.abrirEntrada` e `abrirLegado`
    usam as versões internas sem reentrar na guarda (`abrirCursoDentroDeNavegacao`/
    `abrirSessaoDentroDeNavegacao`). Removidos os `esperarMutacao()` internos
    de `trocarCursoLivre`/`newSession` Livre/`openSession` Livre, que agora
    seriam autobloqueio dentro de `comNavegacao` (a fiel recusa, não espera,
    dentro de `withHostNav`).
- **`casca-real/config-metodos.mjs`**: `saveConfig` embrulhado em
  `comNavegacao` (`:418`); `layoutPresetsSave` chama `afirmarSemMutacao();
  afirmarSemNavegacao();` (`:480`).
- **`casca-real/estudo-shim.mjs`**: guardas em `studyNotesSave` (`:441`),
  `studyNotesUndo` (`:490`), `reviewSave` (`:2046-2047`, com a exceção do
  caderno do livro como a fiel), `reviewUndo` (`:2068-2069`, idem) e
  `studySearchOpen` envolvido em `comNavegacao` (`:1188`).
- **`casca-real/apoio-shim.mjs`**: `prompt` (`pi-prompt`) chama
  `afirmarSemMutacao`/`afirmarSemNavegacao` antes de `tutorLigado` (`:653-654`).
- **`casca-real/biblioteca-shim.mjs`**: `libraryChatOpen` embrulhado em
  `comNavegacao` (`:262`), antes de `resolver`.
- **`casca-real/quadro-abrir-shim.mjs`**: removido o `await
  deps.livre.esperarMutacao()` anterior ao `comNavegacao` (fazia o
  `quadro-open` esperar a navegação em vez de recusar com `err.busy.switch`).
- **`casca-real/revisao-shim.mjs`**: `escopoVigente` consulta `emNavegacao`
  (`:208`), espelhando `scopeIsCurrent` fiel com `!live.navInFlight`.
- **`tests/casca-navegacao-guarda-fiel.test.mjs`** (novo, 411 linhas): 12
  testes comportamentais no shim real em Node com invoke fake:
  1. `save-state` durante navegação grava (fiel sem `assertNoNav`);
  2. gravações/envio durante navegação recusam `err.busy.switch`
     (`layout-presets-save`, `study-notes-save`, `study-notes-undo`,
     `review-save`, `review-undo`, `pdf-page-labels-save`, `open-dropped-pdf`,
     `pi-prompt`, `chat-attach-pdf`) e voltam a funcionar depois;
  3. outra navegação durante navegação recusa `err.busy.switch`
     (`new-session`, `open-session`, `switch-course`, `library-chat-open`,
     `study-search-open`, `quadro-open-from-course`);
  4. `switch-course` em voo segura a navegação;
  5. `new-session` em voo segura a navegação;
  6. `open-session` em voo segura a navegação;
  7. `library-chat-open` em voo segura a navegação;
  8. `study-search-open` em voo segura a navegação;
  9. mutação Livre em voo recusa gravações e navegação com
     `err.busy.operation`;
  10. `sendText` do cartão durante navegação devolve `retryable:true` com
      `err.busy.switch`;
  11. proposta de revisão durante navegação é recusada como sessão mudada;
  12. `chat-attach-pdf` e `review-save`/`review-undo` do caderno do livro não
      são barrados pela mutação Livre (como a fiel).
- **`casca.html`** regenerado 2× pelo gerador oficial. 1ª:
  `gerar-shim-casca: CSP sha256-rvXo6C9X0HMtxHGRqwguh050I7GsvcJVxdMfjr+9rh4= ->
  sha256-crrJKtkG+bU1Q+SfLHJVeZhHYjYw63j8ml2v9cXCLLQ= (3 ocorrências)`; 2ª:
  `gerar-shim-casca: shim inalterado
  (sha256-crrJKtkG+bU1Q+SfLHJVeZhHYjYw63j8ml2v9cXCLLQ=)`. Arquivo
  `sha256 2c68bc19227bc12c89959d6146f2c20e5291d694f0d795982cd49cde1a3685c6`.

## Vermelho / verde

Logs em `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`:

- **Vermelho** (`navegacao-guarda-fiel-vermelho.log`, 17/12 08:06, shim do
  HEAD `89d6d9c6` em cópia temporária apagada no fim, com o arquivo final de
  testes): exit 1; `ℹ tests 12`, `ℹ pass 2`, `ℹ fail 10`, `ℹ cancelled 0`,
  `ℹ skipped 0`, `duration_ms 3176.919`. Passaram só os 2 testes de
  caracterização (save-state durante navegação e exceções da mutação Livre);
  falharam todos os 10 de guarda (mensagens/ausência de recusa e timeouts dos
  canais que antes esperavam em vez de recusar).
- **Verde** (`navegacao-guarda-fiel-verde.log`, 17/12 08:07): exit 0;
  `ℹ tests 12`, `ℹ pass 12`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `ℹ todo 0`, `duration_ms 327.242083`.
- **Relacionados** (`navegacao-guarda-fiel-relacionados.log`, 17/12 08:02):
  `casca-ggb-livre-restante`, `casca-b11-r9-quadro`, `casca-b11-r2-biblioteca`,
  `casca-b11-biblioteca-restante`, `casca-b11-fatia19`, `casca-b11-fatia10`,
  `casca-b11-editor-p0-pdf-grants`, `casca-b11-editor-p1`, `casca-b11-editor-p2`,
  `casca-b11-r4-chatpdf`, `casca-b11-r10`, `casca-config`, `casca-estudo`,
  `casca-notas-args`, `casca-b11-menus-conferir`, `casca-b11-i18n-p1`,
  `casca-b11-r5`, `casca-b11-r16-defaults`, `casca-b9`,
  `casca-b11-r11-notecard`: exit 0; `ℹ tests 258`, `ℹ pass 258`, `ℹ fail 0`.
  (A suíte inteira abaixo roda depois da última mudança em `revisao-shim`.)

## Gates

- **`npm test` inteiro em bash** (`navegacao-guarda-fiel-npm-test.log`,
  17/12 08:05): exit 0; `ℹ tests 1089`, `ℹ suites 9`, `ℹ pass 1086`,
  `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `duration_ms 57989.108208` (1077 anteriores + 12 novos).
- **`npm run check`** (`navegacao-guarda-fiel-check.log`): exit 0;
  `check: sintaxe ok em 410 arquivos.` (409 anteriores + 1 teste novo).
- **`npm run verify:fidelidade`** (`navegacao-guarda-fiel-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×** (`navegacao-guarda-fiel-gerador1.log` e `…-gerador2.log`):
  saídas acima, exit 0 em ambas.
- **`git diff --check`**: exit 0. Rust não mudou; `cargo test` não rodado.
  Disco `/` ao fim: `df -k /` 23.890.132 KiB livres (~22,78 GiB); `uptime`
  com carga 1 min 2,65. Nenhum diretório temporário criado pelos testes ficou
  (a cópia temporária do vermelho foi apagada).

## Lacunas / observações

- **Sem app/fiel/build/rede por regra**: a prova é o shim real em Node com
  invoke fake e estado/atividades sintéticos; WKWebView, applet GeoGebra real,
  diálogo nativo e o app da fiel não foram exercitados.
- **Premissa `save-state`/atalhos**: como acima, a fiel v1.5.3 não tem
  `assertNoNav` em `save-state` (`desk-state-host.cjs:54`) nem no remap de
  teclas (`desk/preload.cjs`, `desk/src/keys.mjs`); o porte ficou igual à
  fiel. O `save-state` do porte continua com o `esperarMutacao()` da fatia
  anterior quando há mutação Livre ativa (não é guarda de navegação; a fiel
  adia o persist em vez de esperar).
- **Escopos equivalentes**: `revisao-shim` passou a consultar `emNavegacao`
  (`scopeIsCurrent` fiel). O `activityScopeIsCurrent` fiel
  (`boot-host.mts:261`) e o `scopeIsCurrent` do `materialPreviewHost`
  (`:384`) não têm hosts correspondentes completos no porte
  (`cartao-atividades-shim` não inclui flag de navegação no escopo), e o
  timer de backup fiel que pula durante `navInFlight` (`main.cjs:287`) não
  foi portado — lacunas de equivalência registradas, fora dos canais
  `assertNoNav` diretos.
- **`review-save` do livro**: a fiel também valida
  `review.bookReferenceExists` antes das guardas (`study-records-host.cjs:117`);
  o porte não tinha essa checagem antes da fatia e ela não foi acrescentada
  aqui (fora do escopo de navegação).
- **`sendText`**: o `error` devolvido é a mensagem plana do erro de guarda;
  para `err.busy.operation`/`err.busy.switch` coincide com `causeArg` fiel
  (texto curto sem marca).
- **`casca.html`**: alteração é só o shim embutido regenerado (CSP novo);
  nenhum outro arquivo do renderer mudou.

## Progresso datado

- 17/12/2026 07:54 BRT — regras, skills, fiel e porte anterior lidos; branch
  `t3/navegacao-guarda-fiel` criado de `89d6d9c6`.
- 17/12/2026 08:02 BRT — 12 testes comportamentais escritos; vermelho real
  10/12 no shim do HEAD; guardas e canais portados; verde 12/12.
- 17/12/2026 08:05 BRT — `npm test` 1089/1086/0/3; `check` 410;
  `verify:fidelidade` 673; `casca.html` regenerado 2× (2ª inalterada).
- 17/12/2026 08:08 BRT — relatório e commit local sem push.
