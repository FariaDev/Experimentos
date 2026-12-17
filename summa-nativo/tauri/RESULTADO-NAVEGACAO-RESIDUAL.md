# Resultado — navegacao-residual (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/navegacao-residual`, branch
`t3/navegacao-residual` criado de `1590baf2` (`t3/restauro-curso-completo`,
que contém `85ced392`), sem mesclar. Sem subagentes, sem stash, sem push, sem
trailer, sem build, sem app/fiel, sem rede real, sem dados reais. `ESTADO.md`,
`PARIDADE.md`, `casca-real/src`, `scripts/semente-*`,
`scripts/guarda-sementes*`, `scripts/estado-travado/` e `testes-janela/`
intocados. `node_modules` segue symlink (sem `npm install`/`ci`);
`package.json`/lock intocados. Rust mudou (comando novo de `lstat`): `cargo
test` rodado só no filtro da função nova pela trava `../comum/pesado.sh`, e
`~/Library/Caches/summa-nativo/target-tauri/debug` apagado pela mesma trava.

## Tabela fiel × porte

| Resíduo | Fiel (arquivo:linha) | Porte (arquivo:linha) | Situação |
|---|---|---|---|
| `live.quitting` | `desk/src/boot-host.mts:261` (`activityScopeIsCurrent`), `:384` (`scopeIsCurrent` da prévia), `desk/main.cjs:287` (timer de backup), `desk/main.cjs:445` (`before-quit` marca `quitting=true`) | `casca-real/shim-boot.mjs:4216-4218,5859` (`fechamentoEmCurso` no `casca-save-flush`, equivalente ao `before-quit`), `:4048,3283` (injeção `emEncerramento`), `:6095` (timer), `:6125` (prévia); `casca-real/cartao-atividades-shim.mjs:222-223`; `casca-real/revisao-shim.mjs:208-212` | Portado: encerramento invalida escopo de atividade/prévia/proposta de revisão e faz o timer de backup pular em silêncio. |
| `freeSessionId` no escopo de atividade | `desk/src/boot-host.mts:260-261` (`captureActivityScope`/`activityScopeIsCurrent`: compara `freeSessionId` só na Livre), `desk/free-session-host.cjs:129` (`live.freeSessionId=record.id`) | `casca-real/cartao-atividades-shim.mjs:412-427` (escopo com `freeSessionId`, entra no `scopeRef` só com `courseId==='mesa-free'`); `casca-real/shim-boot.mjs:4054-4059` (`cursoAtual` via `cursoAtualB7()` e `freeSessionId` da loja livre), `:3040-3045` (mesmo escopo na proposta de revisão); `casca-real/revisao-shim.mjs:202,214-215` | Portado: trocar a sessão Livre ativa muda o `scopeRef` e vence a captura; fora da Livre não entra na identidade. |
| `publish` durante navegação | `desk/activity-host.cjs:105-137` (`guard()` lança `err.activity.sessionChangedNotPublished`; peça `resolved?.peca` não passa pelo `activityMutate`, só o `commitPiece`; spec comum passa e recebe `err.busy.operation` do `beginFreeMutation`) | `casca-real/cartao-atividades-shim.mjs:227-232,558-615` (`guarda()` antes do mutate para peça; comum pelo `mutacaoDeAtividade`; texto pt/en de `err.activity.sessionChangedNotPublished`) | Portado: peça durante navegação → `A sessão mudou; a atividade não foi publicada.`; spec comum durante navegação → `err.busy.operation`. |
| Mutação + navegação ao mesmo tempo (`while(freeMutation)`) | `desk/desk-guards-host.cjs:23-33,42-44` (`activityMutate` espera `live.freeMutationIdle` até `endFreeMutation`, depois `freeMutate` recusa `navInFlight` com `err.busy.operation`) | `casca-real/cartao-atividades-shim.mjs:241-247` (`while(mutacaoAtivaPorta()) await esperarMutacaoPorta()`); `casca-real/livre-metodos.mjs:194-198,211-224,231-243` (`esperarMutacao` só espera mutação; `comNavegacao` não acorda mais a espera de mutação) | Portado: espera toda a mutação Livre mesmo com navegação em voo e só então recusa `err.busy.operation`; despertar não libera enquanto a mutação continua ativa. |
| `templateHash` | `desk/material-pdf.cjs:121,365` (`checkMaterial`/`renderPdf` devolvem `template.materialTemplateHash()`), `desk/src/materials/template.mjs:35-42` (`MATERIAL_TEMPLATE_VERSION`) | `casca-real/material-print.mjs:20,22,141-144` (publica `templateHash: materialTemplateHash()`); `casca-real/material-relatorio.mjs:10-12`; `casca-real/shim-boot.mjs:6130` (repassa o `templateHash` do relatório) | Portado: a prévia devolve `material-2026-11-05.1` em vez de `null`. |
| `allowSender` / `err.ipc.senderDenied` | `desk/activity-host.cjs:193`, `desk/material-preview-host.cjs:55,74`, `desk/src/ipc-registrar.mts:61`, catálogo `desk/src/locales/pt-BR.json:834` | **Sem equivalente possível no porte** | Não portado: o porte não tem `ipcMain.handle`/evento com janela remetente; `window.desk` é o próprio shim JS na única webview principal e os comandos Tauri não carregam identidade de remetente. Não se inventou guarda sobre valor inexistente. |
| `bookReferenceExists` com `lstat` | `desk/review.cjs:150-158` (`lstatSync` em `livros/<id>`, `livro.pdf`, `indice.json`; link simbólico não conta), `desk/study-records-host.cjs:117` (antes das guardas) | `casca-real/shim-boot.mjs:3107-3111` (chama `casca_livro_referencia_existe`); `src-tauri/src/estudo.rs:439-455` (`symlink_metadata` nos três; comando registrado em `src-tauri/src/lib.rs:1929`) | Portado: link em pasta, `livro.pdf` ou `indice.json` é recusado com o texto fiel de livro sumido; regular aceita. |
| `save-state` adiando persist com mutação Livre | `desk/course-state-host.cjs:82-83` (`if(live.freeMutation&&!force){live.deferredPersist=true;return;}`), `desk/desk-state-host.cjs:33-52` (`save` atualiza `live.state` e chama `persist()`), `desk/desk-guards-host.cjs:29-33` (`endFreeMutation` roda o persist adiado) | `casca-real/shim-boot.mjs:4843-4851` (`save`: sem `esperarMutacao`; com mutação ativa marca `persistirAdiadoLivre` e retorna; senão atualiza/persiste), `:2613-2614,2622-2631` (`persistirMesa`/`encerrarMutacaoLivre`) | Portado: `save` durante mutação Livre resolve na hora, não grava no disco ainda, e o persist adiado grava o estado mais novo no fim da mutação. |
| `sendText` com `causeArg` | `desk/tutor-prompt-host.cjs:138-144` (`catch(error){return {sent:false,retryable:true,error:causeArg(error)}}`), `desk/src/error-detail.mjs:68-87` (`causeText`/`causeArg`) | `casca-real/erro-detalhe.mjs:12-21` (`causaTexto`/`causaArg`, marca U+E000 intacta, caminho absoluto → `…/`, marcas achatadas); `casca-real/shim-boot.mjs:38,4068-4072` (usado no catch de `enviarTextoTutor`); `scripts/gerar-shim-casca.mjs` embute o módulo | Portado: a causa do envio do cartão passa por `causeArg`; para `err.busy.operation`/`err.busy.switch` o texto plano do catálogo continua igual. |

Textos de erro usados são os do catálogo fiel (pt-BR/en):
`err.activity.sessionChangedNotPublished`, `err.busy.operation`,
`err.busy.switch`, `review.error.bookMissing`, `err.session.changed`,
`err.activity.sessionChangedReopen`, `err.activity.sessionChangedNotSaved`.

## O que mudou no porte

- **`casca-real/cartao-atividades-shim.mjs`**: `emEncerramento` entra no
  `sessaoMudou` (com `emNavegacao`), `freeSessionId` entra no escopo e no
  `scopeRef` só na Livre, `mutacaoDeAtividade` vira `while(mutacaoAtiva)`
  esperando `esperarMutacao`, e `publicarAtividade` separa peça (guarda antes
  do mutate, texto `err.activity.sessionChangedNotPublished`) de spec comum
  (mutate inteiro, `err.busy.operation` na navegação).
- **`casca-real/livre-metodos.mjs`**: `esperarMutacao` só espera
  `rotuloMutacao` (o `freeMutationIdle` fiel); `comNavegacao` não acorda mais
  esperas de mutação.
- **`casca-real/shim-boot.mjs`**: `fechamentoEmCurso` (setado no
  `casca-save-flush`) injetado em cartão, revisão, timer de backup e prévia de
  material; `cursoAtual` do cartão passa a usar `cursoAtualB7()` (antes fixo em
  `curso-b1`, o que impedia a identidade Livre); `freeSessionId` injetado no
  cartão e no escopo de revisão; `livroReferenciaExiste` usa o comando Rust de
  `lstat`; `save` adia o persist na mutação Livre; `sendText` usa `causaArg`.
- **`casca-real/revisao-shim.mjs`**: `escopoVigente` consulta
  `emEncerramento` e compara `freeSessionId` na Livre, como
  `activityScopeIsCurrent`.
- **`casca-real/material-print.mjs` + `casca-real/material-relatorio.mjs`**:
  a página de impressão publica `templateHash: materialTemplateHash()`.
- **`casca-real/erro-detalhe.mjs`** (novo, 22 linhas): recorte fiel de
  `causeText`/`causeArg`.
- **`scripts/gerar-shim-casca.mjs`**: `erro-detalhe.mjs` na lista de módulos
  embutidos e no regex de remoção de import.
- **`src-tauri/src/estudo.rs` + `src-tauri/src/lib.rs`**: função pura
  `livro_referencia_existe` com `symlink_metadata` nos três caminhos, comando
  `casca_livro_referencia_existe` registrado, e teste unitário Rust
  `livro_referencia_existe_usa_lstat_sem_seguir_link` (regular aceita, link em
  pasta/`livro.pdf`/`indice.json` recusa, id inválido recusa).
- **`casca.html`**: regenerado 2× pelo gerador oficial. 1ª:
  `gerar-shim-casca: CSP sha256-h3bzdiF73AtbxWj5PYeEmsoj/R9E5hpYFsDNG+7flnQ= ->
  sha256-m3Rx0omGYYWNvn8Fv9AtIFc+IXi7iFMIS0oxrPAJSA4= (3 ocorrências)`; 2ª:
  `gerar-shim-casca: shim inalterado
  (sha256-m3Rx0omGYYWNvn8Fv9AtIFc+IXi7iFMIS0oxrPAJSA4=)`. Arquivo
  `sha256 422d564508d2f08392df08b73496fed3ab01949187b2d250f9c7051adb0be7d1`;
  bloco embutido conferido com `node -e "new Function(...)"` (1.755.018 bytes).
- **`tests/casca-navegacao-residual.test.mjs`** (novo, 498 linhas): 8 testes
  comportamentais (um por ponto com equivalente; o de `live.quitting` também
  exercita a proposta de revisão, e o de `freeSessionId` também a proposta de
  revisão na Livre). `allowSender` não tem teste porque não tem equivalente.
- **Testes existentes alterados**: só os fakes de
  `tests/casca-navegacao-escopo-fiel.test.mjs:123` e
  `tests/casca-navegacao-guarda-fiel.test.mjs:125` ganharam o retorno do
  comando novo `casca_livro_referencia_existe` (uma linha cada); **nenhuma
  asserção mudou**. O motivo é fiel: `bookReferenceExists` usa `lstat` em
  `desk/review.cjs:150-158` e é chamado antes das guardas em
  `desk/study-records-host.cjs:117`.

## Vermelho / verde

Logs em `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`:

- **Vermelho JS** (`navegacao-residual-vermelho.log`, cópia temporária do
  HEAD `1590baf2` em `mktemp` do SSD apagada no fim, com o arquivo final de
  testes): exit 1; `ℹ tests 8`, `ℹ pass 0`, `ℹ fail 8`, `ℹ cancelled 0`,
  `ℹ skipped 0`, `duration_ms 3226.958542`. Falhas reais por ponto:
  `activityScope encerrando` não recusou; escopo sem `freeSessionId`; peça
  durante navegação devolveu outra mensagem; mutação+navegação não esperou a
  mutação; `material-relatorio.mjs` ausente; livro em link simbólico foi
  aceito; `save-state` durante mutação estourou 500 ms; `erro-detalhe.mjs`
  ausente.
- **Verde JS** (`navegacao-residual-verde.log`, 17/12 09:57): exit 0;
  `ℹ tests 8`, `ℹ pass 8`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `ℹ todo 0`, `duration_ms 5444.776208`.
- **Relacionados** (`navegacao-residual-relacionados.log`, 7 arquivos:
  residual, escopo-fiel, guarda-fiel, r9-quadro, fatia19, d2d3, estudo):
  exit 0; `ℹ tests 118`, `ℹ pass 118`, `ℹ fail 0`, `ℹ skipped 0`,
  `duration_ms 3416.2755`.
- **Vermelho Rust** (`navegacao-residual-rust-vermelho.log`, 17/12 09:50,
  versão temporária com `std::fs::metadata` seguindo link): exit 101;
  `test result: FAILED. 0 passed; 1 failed; ... 358 filtered out`;
  `panicked at src/estudo.rs:1582:13: link em livro.pdf não conta`.
- **Verde Rust** (`navegacao-residual-rust-verde.log`, 17/12 09:51, com
  `symlink_metadata`): exit 0; `test estudo::testes::livro_referencia_existe_usa_lstat_sem_seguir_link ... ok`;
  `test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 358 filtered out`.
  Depois: `../comum/pesado.sh rm -rf "$HOME/Library/Caches/summa-nativo/target-tauri/debug"`.

## Gates

- **`npm test` inteiro em bash** (`navegacao-residual-npm-test.log`, 17/12
  09:57): exit 0; `ℹ tests 1104`, `ℹ suites 9`, `ℹ pass 1101`,
  `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `duration_ms 64280.527583` (1096 anteriores + 8 novos).
- **`npm run check`** (`navegacao-residual-check.log`): exit 0;
  `check: sintaxe ok em 416 arquivos.`
- **`npm run verify:fidelidade`** (`navegacao-residual-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×** (`navegacao-residual-gerador1.log` e `…-gerador2.log`):
  saídas acima, exit 0 em ambas.
- **`git diff --check`**: exit 0. Nenhum diretório temporário ficou.

## Lacunas / observações

- **Sem app/fiel/build/rede por regra**: a prova é o shim real em Node com
  invoke fake, as fábricas em Node e o teste unitário Rust; WKWebView real,
  janela escondida de impressão, diálogo de revisão nativo e app da fiel não
  foram exercitados.
- **`allowSender`/`err.ipc.senderDenied`**: sem equivalente no porte (não há
  IPC do Electron com janela remetente; `window.desk` é o shim na mesma
  webview). Registrado como lacuna estrutural, não inventado.
- **`templateHash`**: o helper `montarRelatorioMaterial` e o repasse pelo
  shim foram testados; a página `material-print.mjs` não roda em Node (importa
  CSS e `node_modules` por caminho relativo), então a ligação
  `templateHash: materialTemplateHash()` é conferida por leitura do fonte no
  teste e fica provada de fato só no build/app real (fora da fatia).
- **`causeArg`**: a função portada é testada com caminho absoluto, causa
  marcada intacta e separador achatado; pelo `desk.cardConclude` público as
  guardas atuais só lançam texto plano de catálogo (`err.busy.operation`/
  `err.busy.switch`), que `causeArg` deixa igual — o teste existente de
  `sendText` durante navegação continua passando com `TROCA`.
- **Mutação + navegação simultâneas**: as guardas públicas
  (`beginFreeMutation`/`withHostNav`) se recusam mutuamente, então o teste
  exercita a fábrica do cartão com as duas flags simuladas (como o `live` da
  fiel); o `while` e a espera só de mutação ficam cobertos nesse cenário.
- **`publish` de peça**: a ordem fiel guarda-fora-do-mutate/mutate-na-gravação
  foi alinhada e o erro de navegação é o de `sessionChangedNotPublished`; o
  porte continua sem os passos `checkPiece`/`inspect` do host fiel (lacuna
  anterior, fora deste resíduo).
- **Rust**: só o teste unitário filtrado da função nova rodou pela trava;
  a suíte Rust completa fica para o CI. `target-tauri/debug` apagado; só
  `release` permanece no cache.

## Progresso datado

- 17/12/2026 09:44 BRT — regras, skills, fiel e porte lidos; worktree
  conferida em `1590baf2`.
- 17/12/2026 09:47 BRT — 8 testes comportamentais escritos; vermelho real
  0/8 na cópia do HEAD; portes aplicados.
- 17/12/2026 09:50 BRT — Rust vermelho real (metadata segue link) e verde com
  `symlink_metadata`; debug apagado.
- 17/12/2026 09:53 BRT — relacionados 118/118; `casca.html` regenerado 2×;
  `check` 416; `verify:fidelidade` 673.
- 17/12/2026 09:57 BRT — `npm test` 1104/1101/0/3; relatório e commit local
  sem push.
