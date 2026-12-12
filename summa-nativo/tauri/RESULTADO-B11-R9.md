# B.11 R9 — "Abrir no quadro" a partir da peça da matéria

## Problema (REVISAO-GERAL-B11.md, R9, P1)

No porte, `quadroOpenFromCourse` não existia: o `load` do renderer fiel
navegava para a aba Livre resolvendo `undefined` e a peça aberta nunca
chegava ao quadro. Abrir a aba Livre e usar o quadro por outros caminhos
já funcionava; só esta porta falhava.

## Papel fiel × porte (arquivo:linha)

| Peça | Fiel (Summa 1.5.3, `/tmp/summa-nativo-ref`) | Porte (esta fatia) |
|---|---|---|
| Entrada do renderer | `desk/src/study/quadro/quadro-open.mjs:16` — `navigate(FREE, {load: () => desk.quadroOpenFromCourse(pieceId, pendingState?)})` | intocado (`casca-real/src/`, fidelidade 673) |
| Corte do preload | `desk/preload.cjs:484` (id `asString` ≤80; `activityStateArg` em `:35`, tetos 21.504/16.384/4.096) | dobrado no método: `idPecaQuadroAbrir`/`validarEstadoPendenteQuadro` em `casca-real/quadro-abrir-shim.mjs:42,65` |
| Host | `desk/quadro-open-host.cjs` — `createQuadroOpenHost:103`, `openFromCourse:159` | `criarAbridorQuadro` em `casca-real/quadro-abrir-shim.mjs:174`, chamado por `deskReal.quadroOpenFromCourse` em `casca-real/shim-boot.mjs:2801` |
| Leitura da fonte | `quadro-open-host.cjs:45` (`readCoursePiece`): matéria ≠ Livre, sessão presente, item mais novo com `pieceCallId` | `lerPecaDaMateria` em `quadro-abrir-shim.mjs:176` sobre a loja interna do cartao |
| Loja de atividades | `desk/activity-store.cjs` (`list`/`read`/`stateGet`/`stateSave`/`publish` por conversa, com revisão e carimbo) | `lojaAtividades` interna em `casca-real/cartao-atividades-shim.mjs:910` (`listar`/`estadoDe`/`gravarEstado`/`publicarCopia:534`), sobre `activities.json` como antes |
| Cópia ligada | `findCopySession` (`:59`) + `publishCopy` (`:134`): `toolCallId` `quadro-open:<id>` (revisão `<id>@v<n>`), mesmo hash reaproveita | `acharCopia`/`publicarCopia` em `quadro-abrir-shim.mjs` + `publicarCopiaAtividade` no cartao |
| Sessão livre | `hydrateFreeRecord`/`createFreeSession` + `initialData()` (`desk/main.cjs:305`, wiring) | `aplicarHidratacaoLivre`/`criarRegistro` do boot via `obterAbridorQuadro9` (`shim-boot.mjs:982`); `dadosIniciais` = `dadosMesaCorrente()` |
| Ligação + aba | `selectCopy` (`:151`): `linked` na sessão + `state.quadro[free:<id>] = {tabs, open}`; payload lê `quadroOpen` (`free-session-host.cjs:173`) | `vincularSessao`/`ligadasDe` em `casca-real/livre-metodos.mjs:376,386` (o `linked` do layout `free`) + registro `quadro` do estado; `payloadAtivo(quadroAberto)` em `livre-metodos.mjs:401` alimentado por `quadroOpenDaSessaoAtiva` (`shim-boot.mjs:970`) nos dois payloads da Livre (`:410`, `:1122`) |
| Guarda de navegação | `withHostNav` (desk-guards-host) + `assertIdle(err.idle.switchSession)` | `esperarMutacao` + `comMutacao('quadro-open')` das sessões livres; a recusa com turno aberto já é do `switchCourse` byte-fiel do renderer, antes do `load` (ver DECISÕES) |

## Semântica do estado pendente (`pendingState`) nos dois lados

Fiel (`quadro-open-host.cjs:45-57,142-157` + `preload.cjs:35,484`):

1. O preload valida o estado recebido (objeto simples; envelope ≤
   21.504 bytes; `values` ≤ 16.384; `attempt` ≤ 4.096) e o host extrai
   `payload.state` quando é objeto simples (`pendingStateOf`).
2. Com pendente, a **leitura da fonte** passa a ser
   `{...disco, state: pendente, updatedAt: agora}`; sem pendente, usa o
   estado do disco com o carimbo dele.
3. `carryState`: copia à cópia **só** se a cópia tem o mesmo hash da
   fonte e o estado dela está mais velho (ou não existe) que o da fonte;
   o carimbo gravado na cópia é o da fonte (ou agora). A fonte (matéria)
   nunca é escrita.
4. O pendente **não fica guardado**: a próxima abertura sem pendente lê
   o disco de novo e só copia se ele for mais novo que a cópia.

Porte (`quadro-abrir-shim.mjs:244-258`, `carregarEstado:223`): idêntico,
com as costuras do porte — o pendente chega como segundo argumento (não
há payload IPC), é validado pelos mesmos tetos, vale como leitura da
fonte com `updatedAt = agora()`, e `carregarEstado` aplica a mesma
comparação de carimbos. Para o carimbo existir, `activityStateSave`
passa a gravar `updatedAt` interno na entrada do estado
(`cartao-atividades-shim.mjs:427`); o `activityStateGet` do renderer
continua vendo só `{values, attempt}` (`estadoSemCarimbo:409`).

Erros fiéis (textos pt-BR de `desk/src/locales/pt-BR.json:18,19,53,830-832,658`):

- id não-texto ou >80: `Peça inválida.` (corte do preload)
- id fora de `act-[\w-]{1,64}`: `Peça inválida: recebi "<id>"; esperado act-… .`
- já na Livre ou sem sessão: `Abrir no quadro só vale para uma peça de uma matéria.`
- peça sem item com `pieceCallId` nesta conversa: `A peça <id> não está nesta sessão.`
- pendente não-objeto: `Estado da atividade inválido.`; acima do teto:
  `Estado da atividade acima do limite.`

## DECISÕES

- **D1 — Sem comando Rust novo.** A loja `activities.json`, o documento
  no protocolo `mesa-activity` e o estado persistido já têm comandos
  (`casca_estudo_*`, `casca_atividade_doc_gravar`, `casca_gravar_estado`);
  a fatia é só shim. `cargo test` não se aplica (nada em `src-tauri/`).
- **D2 — Textos planos, não `MARK`+i18n.** Convenção das fatias R (R4):
  a mensagem pt-BR vai igual à do locale fiel; a troca por idioma fica
  para a fatia de i18n do menu (R5), como nos demais erros do porte.
- **D3 — `pieceCallId` na publicação do tutor.** O porte publicava peça
  sem `pieceCallId`, e o renderer fiel só reconhece peça com ele (foi
  por isso que o quadro "por outros caminhos" dependia de caminhos que
  não passam pela lista). `activityPublishPreview` agora carimba
  `pieceCallId = toolCallId` quando o spec tem `peca` (como o store
  fiel com `recordPiece`), e o normalizador preserva o campo. Sem
  `heights`: o porte não mede alturas na publicação; o renderer usa a
  reserva dele.
- **D4 — Cópia: id derivado, `toolCallId` como identidade.** A cópia nova
  nasce pelo mesmo derivation determinístico do `activityPublishPreview`
  (conversa+chamada+hash) em vez do id aleatório fiel; o contrato externo
  é o `toolCallId` `quadro-open:<id>[@v<n>]`, igual ao fiel. Revisão
  (hash da fonte mudou) mantém o id da cópia, como lá, com o erro fiel
  `atividade de revisão não encontrada nesta sessão.` quando ela sumiu.
- **D5 — Sem `stopBridge`/`assertIdle`/`linkedConversationBlock`.** No
  porte a troca de matéria→Livre já acontece sem parar ponte (a sessão
  do tutor troca na hidratação) e quem recusa turno aberto é o
  `switchCourse` fiel do renderer. O bloco ao tutor com as conversas
  ligadas (`linkedConversationBlock`, usado no prompt da Livre fiel) não
  é portado nesta fatia: a ligação é gravada (`linked`), mas o texto ao
  tutor segue pendente com a fatia das instruções da Livre.
- **D6 — `findCopy` varre os registros, não as chaves do layout.** O fiel
  itera `live.state.free.sessions`; no porte o layout mora dentro de
  `criarSessoesLivres`, então a varredura usa `listar()` (registros) +
  `ligadasDe(id)` por sessão — mesmo resultado enquanto todo layout tem
  registro.

## Teste e saídas reais

`tests/casca-b11-r9-quadro.test.mjs` (7 testes): helpers fiéis;
abertura da peça sintética (cópia ligada na aba, passo do disco, matéria
intacta, `activityList` com `pieceCallId`); pendente vale sobre o disco
e não vaza (disco mais novo vence depois); reabertura reusa sessão/aba;
erros fiéis; e o shim-boot inteiro pelo `window.desk` real (pendente 9
sobre disco 8, `workspace.quadroOpen` = cópia, documento gravado).

```
$ node --test tests/casca-b11-r9-quadro.test.mjs (em summa-nativo/tauri)
ℹ tests 7 · pass 7 · fail 0

$ npm test
ℹ tests 395 · pass 395 · fail 0

$ npm run check
check: sintaxe ok em 195 arquivos.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
```

`casca.html` regenerado pelo gerador (módulo novo embutido; CSP
atualizada pelo próprio script) e commitado junto.

## Limites honestos

- **Par visual do fluxo pendente** (fiel × porte abrindo a peça do
  quadro): não fotografei nesta fatia — dono: fatia de capturas/sonda
  GUI. O contrato provado é o do `initialData` (Livre aberta, peça na
  aba via `workspace.quadroOpen` + `activityList` com `pieceCallId`).
- O bloco ao tutor da Livre com as conversas ligadas (D5) segue ausente.
- Disco: 40.622.804 KiB livres no fim (piso 26.214.400 KiB cumprido,
  sem `tmutil`); carga ≈ 2,5 — nenhum build pesado foi necessário
  (sem Rust), então `pesado.sh` não foi acionado.
