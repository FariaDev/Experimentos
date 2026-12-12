# Resultado B.11 — R10 + R17 + S2 (escritas fora do watchdog, stubs mortos, `expect` de trava)

Fatia dos três achados da revisão geral (`REVISAO-GERAL-B11.md`): **R10**
(P1, escritas que engoliam erro com `.catch(() => {})`), **R17** (P3,
stubs literais mortos no `deskReal`) e **S2** (suspeita: `.lock().expect`
em `conferir.rs`). Renderer byte-fiel intocado (`casca-real/src/` sem
edição); código de produto em `casca-real/shim-boot.mjs`,
`casca-real/apoio-shim.mjs` e `src-tauri/src/conferir.rs`; `casca.html`
regenerado.

## Semântica fiel (o contrato)

- Toda escrita do estado passa pelo `persist` → `persistDeskPayload`
  (`/tmp/summa-nativo-ref/desk/course-state-host.cjs:82,99`): escrita
  atômica; falha só loga (`appendLog`) e conta `deskSaveFailures`
  (`:97,111`); na **3ª falha seguida** (`DESK_SAVE_FAILURES_BEFORE_NOTICE=3`,
  `:30`) dispara `onDeskSaveStuck(true)` **uma vez** (`:112`); o sucesso
  zera o contador e, se avisou, dispara `onDeskSaveStuck(false)` (`:116`).
  `persist` **não lança** — quem chama nunca recebe a falha de disco.
- O renderer assina o aviso em `desk/preload.cjs:439`
  (`onDeskSaveStuck` ← canal `desk-save-stuck`) e pinta o item persistente
  `desk.save.stuck` (`desk/src/context-dock.mjs:43,448`).
- Patches de preferência fiéis são `patchState` → `persist(true)` na hora
  (`desk/main.cjs:328,354` — idioma e OpenCode).
- Limites/estado/always-on-top do sidechat fiel são `savePatch` →
  `saveState` = `persist()` (`desk/sidechat-window-host.cjs:171,175,200,209,242`;
  fiação em `desk/main.cjs:209`).
- A sessão da biblioteca fiel persiste pelo mesmo caminho
  (`desk/session-library-host.cjs:38` recebe `persist`).

## R10 — o que mudou (porte)

O watchdog que já existia no `save` principal (`falhasSaveSeguidas` +
`avisoSaveStuckAtivo`) virou contador **compartilhado**, extraído em três
ajudantes em `casca-real/shim-boot.mjs:138-172` (`registrarFalhaGravacao`,
`registrarGravacaoOk`, `gravarEstadoComAviso` — este nunca lança, como o
`persist` fiel). O `save` passou a usá-los sem mudar comportamento
(`shim-boot.mjs:2333`). As quatro escritas engolidas agora roteiam por ele:

| # | Escrita | Antes | Depois |
|---|---|---|---|
| 1 | patch de preferência (`aplicarPatchEstado`, usado por `languageSet`/`layoutPresetsSave`/preferências via `config-metodos.mjs`) | `shim-boot.mjs:748` `void invoke(...).catch(() => {})` | `shim-boot.mjs:786` `await gravarEstadoComAviso('aplicarPatchEstado')` |
| 2 | loja de sessões `tutor-sessoes.json` (`gravarLojaSessoes`) | `apoio-shim.mjs:294` `.catch(() => {})` | `apoio-shim.mjs:298-310`: sucesso chama `registrarGravacaoOk`, falha chama `registrarFalhaGravacao('tutorSessoes.gravar', …)` (deps novas, fiação em `shim-boot.mjs:2403`); sem a dependência, loga nomeado em vez de engolir |
| 3 | flag `sidechatAlwaysOnTop` | `shim-boot.mjs:2517` (numeração da revisão) `.catch(() => {})` | `shim-boot.mjs:2544` `gravarEstadoComAviso('sidechatAlwaysOnTop')` |
| 4 | estado/limites do sidechat solto: soltar (`sidechatDetached:true`), limites debounce (`sidechatDetachedBounds`), fechou (`sidechatDetached:false`) | `shim-boot.mjs:3682,3715,3721` (numeração da revisão) `.catch(() => {})` ×3 | `shim-boot.mjs:3705,3738,3744` `gravarEstadoComAviso('sidechatSoltar.estado'/'sidechatLimites'/'sidechatFechou.estado')` |

Caminho de sucesso inalterado em todos: o patch/flag/limites são aplicados
em memória antes da escrita (como antes), os retornos dos métodos não
mudam, e nenhuma escrita passa a lançar — a falha de disco só fica visível
no log nomeado e, na 3ª seguida, no aviso `onDeskSaveStuck` que o renderer
já pinta. Fora do escopo (não são escritas de estado engolidas): os
`casca_titulo`, `casca_sidechat_soltar/fechar/sempre_topo` e `registrar_log`
seguem com `.catch(() => {})` — são comandos de janela/log, não persistência.

## R17 — stubs mortos removidos

Do literal do `deskReal` saíram `saveConfig`, `languageSet`,
`layoutPresetsGet`, `layoutPresetsSave`, `firstRunDefaults` — e, pela mesma
classe (mortos pelo mesmo spread), `languageGet` e `languageRelink`
(`shim-boot.mjs:2336-2342`, com o comentário do ponto). Os reais são os de
`config-metodos.mjs:326,353,354,369,375,379,414`, aplicados pelo spread
`...metodosConfig.metodos`. A função `stubPrimeiraAbertura` (só servia ao
literal morto) foi apagada. Comentário/mensagens falsos corrigidos: o bloco
"ouvintes on*" (`shim-boot.mjs:2647-2655`), a mensagem do `registrarOuvinte`
(`:110`, "ouvindo (sem produtor no porte)") e o registro do `onEvent`
(`:2757`, agora "ouvindo o turno do tutor (B.3)" — era real desde a B.3).

## S2 — `expect` de trava em `conferir.rs`

Os três `.lock().expect("trava do atalho global íntegra")` (`conferir.rs:224,241,271`
na numeração da revisão) viraram um único `travar()` (`conferir.rs:221-229`):
trava envenenada recupera o interior com `unwrap_or_else(|e| e.into_inner())`
— o padrão de `desklog.rs:34`/`pending.rs:417` — porque `aplicar`/`status`
devolvem `StatusGlobal`, não `Result` como o `mesa.rs:83` (que nomeia a
trava envenenada num `Err`). Panic de quem segurou a trava não derruba mais
a thread do comando nem a do atalho Carbon. `aplicar` (`:234`), `status`
(`:251`) e `disparar_atalho_global` (`:281`) usam o mesmo `travar()`.

## Testes (saídas reais)

Novo `tests/casca-b11-r10.test.mjs` (6 testes, fake de invoke no padrão do
`casca-b11`/`casca-b10`), todos com **falha injetada** e prova do aviso:

- patch (`languageSet`): 2 falhas → `avisos == []`; 3ª → `[true]`; 4ª falha
  não repete; sucesso → `[true, false]`; idioma aplicado em memória vale
  igual com disco falhando (sucesso inalterado).
- `sidechatAlwaysOnTop`: mesma coreografia dos 3 avisos; retorno `true/false`
  intacto com e sem falha.
- limites (evento `casca-sidechat-limites`, debounce de 600 ms): 3 rodadas
  falhando → `[true]`; sucesso → `[true, false]`.
- fechou (evento `casca-sidechat-fechou`): idem.
- loja (fábrica `criarMetodosTutor` com deps-espião): 3 `newSession` com
  `casca_estudo_gravar` rejeitando → 3× `registrarFalhaGravacao('tutorSessoes.gravar')`,
  0 sucessos, **sem lançar**; sucesso → 1× `registrarGravacaoOk` e a sessão
  persiste de verdade. (A fiação real das deps está em `shim-boot.mjs:2403`;
  o soltar do sidechat, que precisa de DOM/clique, usa o mesmo
  `gravarEstadoComAviso` provado pelos outros três pontos.)
- R17: `desk.firstRunDefaults()` devolve o formato real
  (`{dataFolder: '/tmp/casca-teste-r10/Documents/Summa'}`), não o
  `{name/folder/tools}` do literal morto.

Saída real (`node --test tests/casca-b11-r10.test.mjs`): **6 pass, 0 fail**.

Suíte completa (`npm test`): **367 pass, 0 fail** (era 361 sem os 6 novos).
`npm run verify:fidelidade`: **ok — 673 arquivos conferem com desk/src
v1.5.3**. `node scripts/gerar-shim-casca.mjs` regenerou o `casca.html`
(hash CSP novo, 3 ocorrências).

Rust (`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri ../../comum/pesado.sh cargo test conferir`):
teste novo `trava_envenenada_recupera_sem_panic` (`conferir.rs:350`) —
envenena o mutex com um panic em thread e prova `status()` lendo e
`travar()` escrevendo sem panic. Saída real: `test result: ok. 4 passed;
0 failed; 0 ignored; 0 measured; 106 filtered out` — incluindo
`conferir::test_conferir::trava_envenenada_recupera_sem_panic ... ok`.

## Nada visível mudou — prova

Nenhum pixel muda: sucesso é byte-idêntico ao de antes (mesmo invoke, mesmo
payload, mesmos retornos — provado pelos asserts de retorno/estado nos
testes acima e pela suíte verde). A única diferença visível é a **correta**:
com o disco falhando 3× seguidas, o item `desk.save.stuck` do renderer
(bottom dock) aparece — o mesmo aviso que o save principal já disparava e
que 1.5.3 pinta (`context-dock.mjs:43`). Sem foto: não há superfície nova
para fotografar nos dois temas; o comportamento novo é o canal
`onDeskSaveStuck` já existente, exercitado nos dois sentidos (true/false)
pelos testes. Caixas do PARIDADE não foram tocadas (nenhum item nomeia
R10/R17/S2).

## Fora desta fatia

- `gravarEstadoImediato19` (aba Livre) já logava nomeado mas não conta no
  watchdog — vizinho do R10, não nomeado; fica para quem dono da Livre.
- Os `.catch(() => {})` de comandos de janela/log (título, fechar/soltar,
  `registrar_log`) seguem como estão: não são persistência de estado.
