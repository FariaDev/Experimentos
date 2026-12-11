# B.11 fatia 19 — aba Livre funcional × equivalência verify:flow → test:janela

Duas entregas: (1) a aba Livre (workspace `mesa-free`) deixa de ser
caminho morto no porte Tauri — loja de sessões, importação de PDF e
as recusas nomeadas D2/D3; (2) a tabela de equivalência passo a
passo do `verify:flow` fiel (8 fluxos) contra o `test:janela` e os
testes npm do porte, com dois casos novos de janela (`casca-livre`,
`casca-curso`) implementados e rodados uma vez.

## 1. Recon fiel da aba Livre (1.5.3, arquivo:linha)

Workspace virtual `mesa-free` (`freeCourseId`), um curso a menos:
sessões avulsas sem matéria, cada uma com título, rascunho e
materiais PDF próprios.

- **Comandos do renderer** (`desk/preload.cjs:451-507`):
  `freeOpenPdf` (`:454`), `freeAddMaterial` (`:504`),
  `freeSaveMaterial` (`:505`), `freePromote` (`:506`),
  `freeRename` (`:507`), além de `switchCourse`/`newSession`/
  `openSession` reaproveitados com o id virtual.
- **Loja** (`desk/free-workspace-store.cjs`): `createWorkspace`
  (`:30`), `ensureWorkspace` (`:41`), `listWorkspaces` (`:67`),
  `updateWorkspace` com `expectRev` (`:84`), `renameWorkspace`
  (`:107`), `captureScope`/`scopeIsCurrent`/`assertScope`
  (`:144,154,166`). Registro normalizado e tetos em
  `desk/free-workspace-record.cjs` (`normalizeRecord:151`,
  `writeRecord:198`), espelhos do núcleo `core/freeworkspaces.bend`.
- **Host de sessões** (`desk/free-session-host.cjs`):
  `createFreeSessionHost` (`:46`), `ensureFreeRecord` (`:86`),
  `hydrateFreeRecord` (`:104`), `persistFreeSession` (`:135`),
  `freeSessionList` (`:157`, rótulo = título mostrado ou
  `formatSessionLabel`, título padrão vira o placeholder
  localizado `free.title.placeholder`), `freeWorkspacePayload`
  (`:174`). Token `free-session:<id>` resolve a sessão
  (`freeRecordForToken:48`).
- **Materiais** (`desk/free-workspace-materials.cjs`):
  `importPdf` (`:72`, copia para a pasta gerenciada com nome
  candidato e sha256, rollback se o metadata falha),
  `saveMaterial` (`:150`, gera o PDF do markdown via
  `desk/material-pdf.cjs` — `BrowserWindow` oculta + `printToPDF`,
  `:212,297`, assinatura `%PDF-` conferida, `:39`).
- **Promoção a matéria** (`desk/free-promotion-host.cjs`):
  transação com plano (`:74`), staging + diário com backups,
  config + descritor Claude + `desk.json`, commit por rename
  (`:20-22`). Copiar material para um curso (`freeAddMaterial`)
  usa a mesma transação em modo cópia.
- **Trava de mutação** (`desk/desk-guards-host.cjs`):
  `freeMutate` (`:34`) recusa mutação livre concorrente;
  `activityMutate` (`:42`) delega nela; navegação (`withHostNav`,
  `:46`) espera a mutação terminar.
- **Persistência fiel**: `workspace.json` por sessão em
  `<runtime>/free/<id>/` (record) + PDFs em `materials/`;
  o `desk.json` guarda o `free:{activeId,sessions,workspaces}`
  do estado vivo e o quadro hidratado por sessão.

## 2. O que foi portado (só arquivos novos/editados do shim)

Nunca `casca-real/src/` (byte-fiel, 673 arquivos conferidos).

- `casca-real/livre-shim.mjs` — espelhos puros do núcleo
  `freeworkspaces` (tetos via `__summaB7.nucleos.freeworkspaces`
  publicado em `nucleos-casca.mjs`, com fallback literal fiel),
  `normalizarRegistroLivre`, `payloadWorkspaceLivre`, stem/slug.
- `casca-real/livre-metodos.mjs` — `criarSessoesLivres(deps)`:
  restaurar/listar/buscar/garantirAtivo/criarRegistro/
  garantirCaminho/registrarPorToken/hidratar/persistirSessao/
  indice/payloadAtivo/renomear, com guarda de escopo (rev) e de
  mutação concorrente (BUSY/esperarMutacao, espelho do
  `desk-guards-host.cjs:34,42`).
- `casca-real/livre-materiais.mjs` — `criarMateriaisLivres`:
  importarPdf (candidato + sha256 + rollback), salvarMaterial/
  salvarMaterialCurso/promover/adicionarMaterialCurso com as
  validações fiéis antes das recusas D2/D3.
- `tauri/src-tauri/src/livre.rs` — `casca_free_material_gravar`
  (criação exclusiva em `<casca>/free/<id>/materials/`, teto de
  64 MiB, assinatura `%PDF-`, erro nomeado de duplicado) e
  `casca_free_material_apagar` (só caminho canônico dentro da
  área gerenciada); registrados no handler; env
  `SUMMA_NATIVO_CASCA_LIVRE=1` em `ConfigCasca.livre`.
- `shim-boot.mjs` — fiação: boot hidrata a loja do `free` salvo,
  `SUMMA_NATIVO_CASCA_LIVRE=1`/curso salvo abre direto na Livre,
  guarda de save preserva o `free` do host (espelho do guard
  `ggbBase64`), intercepta `newSession`/`openSession`/
  `switchCourse` em modo livre e expõe `freeOpenPdf`,
  `freeRename`, `freeSaveMaterial`, `courseSaveMaterial`,
  `freePromote`, `freeAddMaterial` em `deskReal`.
- `config-metodos.mjs` — injeção `ehLivre` no `initialData`
  (workspace free, courses/library/sessions do payload livre).
- `scripts/gerar-shim-casca.mjs` — os três módulos novos no
  embed; `casca.html` regerado (hash CSP atualizado).

**Achado das capturas (corrigido nesta fatia):** o padrão desk do
porte publicava `refsToggle:false`
([config-shim.mjs:38](/Users/would/.t3/worktrees/Experimentos/t3-2f71bb83-183f1827f9f778ae/summa-nativo/tauri/casca-real/config-shim.mjs:38)),
escondendo o botão de referências do composer; o Desk fiel nasce
com `true` (`desk/src/generated/config.core.js:123` na cópia de
referência). Corrigido para `true` com teste de regressão
(`tests/casca-b11-fatia19.test.mjs`, `f19: padrão desk…`).

## 3. Equivalência verify:flow → test:janela, passo a passo

### 3.1 O esqueleto dos dois harnesses

Fiel (`desk/scripts/verify-flow.mts:394-434`): `prepare` semeia o
runtime isolado → Playwright lança o Electron real → janela
900×650 → `freezeMotion` → `run` do fluxo (gestos Playwright) →
capturas claro/escuro → fecha com ledger → reprova se o
`desk.log` tiver linha error/fatal (`flowOutcome:387-392`).

Porte (`testes-janela/executar.mjs`): cada caso sobe o `.app`
release por processo, dirige por env de partida (sem driver no
macOS — prova em `testes-janela/TENTATIVA-DRIVER.md`), sonda o
observável até o prazo, fotografa a janela e mede pixel por
região; sai 0 só se todos passarem. Os casos novos da casca
provam o boot pela linha `SUMMA_CASCA REAL desk.livre.boot` no
stderr (o espelho `SUMMA_TESTE_ESTADO` só existe na fatia) +
pixel da mesa — o análogo do gate de log do fiel.

Fiel `FLOWS` (`verify-flow.mts:284-338`): primeira-abertura,
configuracoes, livros, chat, modelo-recusado, conta-recusada,
erro-generico, compactacao-falha. Não há fluxo `livre` no fiel;
o par novo cobre o boot da aba que esta fatia implementou.

### 3.2 Fluxo a fluxo

| Fluxo fiel | Passos fiéis | Equivalente no porte | Veredito |
|---|---|---|---|
| primeira-abertura | wizard: cliques, nome, dialog mock, `step=ready`, pasta `~/Documents/Summa`, cofre Obsidian (`:192-211`) | B.6 setup funcional, par `capturas/setup-par-virgem.png` (PARIDADE B.1); sem gesto/dialog no harness | parcial |
| configuracoes | `statusOnline`, Ctrl+,, aba avisos (`:158-164`) | capturas da fatia 16 (diálogo nos dois lados/temas); testes npm de config | parcial |
| livros | aba Livros, picker fake, importar, card, leitor (`:166-179`) | janela lê PDF semeado (`boot-eventos`, `primeira-pagina`); sem gesto de importação | parcial |
| chat | enviar e afirmar texto exato da resposta (`:213-223`) | janela `chat-formulas` (stream completo + KaTeX + pixel; sem assert do texto exato) | parcial |
| modelo-recusado | turno com modelo recusado, frase no diário (`:226-240,312-317`) | npm `casca-tutor-b8.test.mjs:182` (recusa → texto do catálogo) | parcial |
| conta-recusada | idem, conta xAI (`:319-324`) | idem (npm); sem env de falha na janela | parcial |
| erro-generico | falha sem classe, sem texto cru (`:326-330`) | npm `casca-tutor.test.mjs:43` (erro não fatal) + b8 `:182` | parcial |
| compactacao-falha | turno bom + compactação falha: frase só no diário, sem toast (`:244-282`) | `tutor-fake.mjs:26` (mensagem fiel) via apoio-shim; npm `casca-tutor-b8.test.mjs:69` (compactação manual falha em PT) | parcial |
| casca-livre (novo) | — (sem fluxo fiel) | janela `casca-livre`: boot livre por env, linha REAL + pixel | coberto |
| casca-curso (novo) | — | janela `casca-curso`: contraste sem boot livre | coberto |

Todos os parciais acima têm a mesma causa-raiz: sem driver
de gestos no macOS, o harness dirige por env de partida
(`testes-janela/README.md`, limites). Nenhum assert existente foi
enfraquecido; os passos sem equivalente de gesto ficam no
PARIDADE (nº 4) com dono.

## 4. Saídas reais (máquina local, macOS)

```
$ npm test
ℹ tests 332 / pass 332 / fail 0

$ npm run check
check: sintaxe ok em 179 arquivos.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferidos (nenhum byte divergiu).

$ npm run test:parity
test:parity: 3 verificadores de paridade ok.

$ npm run test:proof
test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).

$ PATH="$HOME/.bun/bin:$PATH" npm run test:tear
PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)

$ cargo test (pela trava, CARGO_TARGET_DIR compartilhado)
test result: ok. 101 passed; 0 failed; 1 ignored
  (inclui livre::testes::grava_material_e_recusa_o_mesmo_nome)

$ SUMMA_TESTE_SO=casca-livre,casca-curso npm run test:janela
✓ casca-livre (2.9 s) SUMMA_CASCA REAL desk.livre.boot "… tutor/ses_local_1" livre_px media=254 desvio=17 barra media=255
✓ casca-curso (2.1 s) linhas casca=116 livre_px media=254 desvio=14 barra media=251
2/2 casos passaram em 9.6 s
```

Suíte completa de `test:janela` não rodada aqui (instrução da
fatia: o orquestrador roda no merge); só os dois casos novos,
uma vez cada no bundle anterior e uma no bundle final.

Capturas lado a lado (olhadas antes de aceitar):
`capturas-prova-b11f19/{153,tauri}-{claro,escuro}-livre.png` +
`.log` de cada lado. Scripts:
`scripts/capturar-153-b11f19.mjs` (cópia própria da 1.5.3 em
/tmp, clique real na aba `mesa-free` por CDP) e
`scripts/provar-tauri-b11f19.mjs` (boot por
`SUMMA_NATIVO_CASCA_LIVRE=1`).

Diferenças visíveis no par, nos dois temas (todas da coluna do
tutor/semente, não da superfície livre): cabeçalho do tutor
fiel `Sessão` × porte `Conversa 1` (a lista de sessões do boot
livre vem do apoio; ver Limites); selo `Caderno 1` no porte ×
`Caderno` no fiel (contagem de revisão da semente); barra de
título do sistema. A superfície livre confere elemento a
elemento: aba Livre ativa, `Sessão livre`, `O que você quer
estudar?`, botões Abrir PDF / PDF pelo tutor / Criar matéria,
composer com Conferir + referências e `automático`.

## 5. DECISÕES numeradas

1. **D1 — persistência dividida.** Os registros vivem no
   `estado.json` (`free:{activeId,sessions,workspaces}`), único
   caminho de escrita do shim; os bytes dos materiais vão para o
   layout fiel `<casca>/free/<id>/materials/` pelos comandos
   Rust novos (criação exclusiva, teto e assinatura conferidos
   no Rust). Nome candidato, sha256 e tetos ficam no JS sobre o
   núcleo Bend publicado, como no fiel.
2. **D2 — gerar PDF de material não portado.**
   `freeSaveMaterial`/`courseSaveMaterial` rodam as validações
   fiéis e recusam com `DECISAO_F19_D2`: o fiel imprime com
   `printToPDF` de janela Electron oculta
   (`material-pdf.cjs:212,297`); o WKWebView do Tauri não expõe
   impressão para PDF ao JS. Fica `[~]` no PARIDADE com dono.
3. **D3 — promoção/cópia para curso não portada.**
   `freePromote`/`freeAddMaterial` validam e recusam com
   `DECISAO_F19_D3`: a transação fiel mexe em config, descritor
   e `desk.json` de cursos reais (`free-promotion-host.cjs:20-22`);
   o porte tem um único curso sintético
   (`dadosIniciais`/`curso-b1`). Fica `[~]` com dono.
4. **D4 — sem filtro `usableNativePath`.** Todo caminho do porte
   é utilizável (absoluto, token `free-session:<id>`,
   `tutor/ses_local_N` da loja do tutor fake); o host fiel filtra
   porque lê descritores de disco de vários motores
   (`free-session-host.cjs:68`). Navegação espera mutação
   (`esperarMutacao`, espelho do `activityMutate`
   em `desk-guards-host.cjs:42`) enquanto a mutação livre recusa
   concorrente com BUSY (`freeMutate:34`).

## 6. Limites honestos

- Modo livre multi-curso: o porte tem um único curso sintético;
  o caminho exato é o de um curso + aba Livre. Promover para um
  curso real é a recusa D3.
- O cabeçalho do tutor no boot livre mostra o rótulo da sessão
  do apoio (`Conversa 1`) em vez do placeholder livre (`Sessão`):
  a função fiel lê `S.sessions`/`S.currentSession`, e o boot do
  porte preenche a lista pela conexão do apoio. Corrigir exige
  interceptar a resposta de conexão em modo livre — fora do
  escopo mínimo desta fatia; registrado no PARIDADE como
  diferença do par. A lista do menu de sessões (`indice()`)
  está fiel e testada.
- Os casos de janela novos provam boot + pintura; gestos dentro
  da aba (clique em Abrir PDF, renomear pelo menu) seguem sem
  driver no macOS — prova é dos testes npm da loja/materiais.
- `test:janela` completo e `test:atualizador` ficam para o
  merge (orquestrador), como manda a fatia.

## 7. Fechamento desta fatia

- `df -k /` na escrita: 30.635.836 KiB livres (piso de
  26.214.400 KiB respeitado; a limpeza das bases de prova em
  /tmp libera mais).
- Nenhum processo desta fatia vivo ao fim; trava de build livre
  (`pesado.sh true`); sem push, sem tag, sem Co-Authored-By.
- Pendente do merge (orquestrador): suíte `test:janela` cheia
  (10 casos) e `test:atualizador` no CI.
